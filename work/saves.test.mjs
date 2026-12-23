import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { accountSaves } from "../functions/_saves.mjs";
import { planSystems } from "../shared/catalog.mjs";
import { assessmentQuestions } from "../src/questions.mjs";
import { summarizeUsers, userList } from "../functions/_admin/user-stats.mjs";
const a = {
    id: crypto.randomUUID(),
    email: "one@example.invalid",
    email_confirmed_at: "2026-01-01",
  },
  b = { ...a, id: crypto.randomUUID(), email: "two@example.invalid" };
const sys = planSystems[0],
  design = (i) => ({ [sys.id]: sys.items[i].en }),
  answers = Object.fromEntries(assessmentQuestions.map((q) => [q.id, 0]));
function setup(t) {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  const migration = readFileSync("migrations/0006_account_saves.sql", "utf8");
  sql.exec(migration);
  sql.exec(migration);
  const db = {
    async query(s, p) {
      return sql.prepare(s).all(...p);
    },
  };
  return async (kind, user, body, headers = {}, verify = async () => user) => {
    const method = body ? (kind === "design" ? "PUT" : "POST") : "GET";
    const req = new Request("https://example.test/api/saves?kind=" + kind, {
      method,
      headers: {
        Authorization: "Bearer test",
        "Content-Type": "application/json",
        ...headers,
      },
      body: body && JSON.stringify(body),
    });
    const result = await accountSaves(req, db, verify);
    assert.match(result.headers.get("cache-control"), /no-store/);
    return { status: result.status, ...(await result.json()) };
  };
}
test("saved work needs a verified account and cannot accept another owner", async (t) => {
  const call = setup(t);
  for (const user of [
    null,
    { ...a, email_confirmed_at: null },
    { ...a, is_anonymous: true },
  ])
    assert.equal((await call("design", user)).status, 401);
  assert.equal(
    (await call("design", a, null, { Authorization: "" })).status,
    401,
  );
  assert.equal(
    (await call("design", a, null, { Origin: "https://elsewhere.test" }))
      .status,
    403,
  );
  assert.equal(
    (
      await call("design", a, null, {}, async () => {
        throw Error("private");
      })
    ).status,
    503,
  );
  for (const data of [
    {},
    { [sys.id]: 99 },
    { other: "unknown" },
    { ...design(0), x: 0 },
    { [sys.id]: "invalid" },
  ])
    assert.equal(
      (await call("design", a, { schema: 1, version: 0, data })).status,
      400,
    );
  for (const extra of [
    { schema: 2 },
    { user_id: b.id },
    { version: -1 },
    { version: 1.5 },
  ])
    assert.equal(
      (
        await call("design", a, {
          schema: 1,
          version: 0,
          data: design(0),
          ...extra,
        })
      ).status,
      400,
    );
  assert.equal(
    (await call("assessment", a, { data: "x".repeat(9000) })).status,
    413,
  );
});
test("two devices have atomic first save, stale updates cannot overwrite and retries are safe", async (t) => {
  const call = setup(t);
  const save = (version, i) =>
    call("design", a, { schema: 1, version, data: design(i) });
  const first = await Promise.all([save(0, 0), save(0, 1)]);
  assert.deepEqual(
    first.map((x) => x.status),
    [200, 409],
  );
  assert.equal((await save(0, 0)).design.version, 1);
  assert.equal((await save(1, 1)).design.version, 2);
  assert.equal((await save(1, 0)).status, 409);
  assert.deepEqual((await call("design", a)).design.data, design(1));
  assert.equal((await call("design", b)).design, null);
  assert.equal(
    (await call("design", b, { schema: 1, version: 2, data: design(1) }))
      .status,
    409,
  );
});
test("completed reports only, canonical deduplication, private paginated history", async (t) => {
  const call = setup(t),
    save = (data) => call("assessment", a, { schema: 1, data });
  for (const data of [
    {},
    { ...answers, interest: 50 },
    { ...answers, extra: 1 },
    { ...answers, interest: "1" },
  ])
    assert.equal((await save(data)).status, 400);
  const first = await save(answers);
  assert.equal(
    first.assessment.id,
    (await save(Object.fromEntries(Object.entries(answers).reverse())))
      .assessment.id,
  );
  for (let i = 1; i <= 10; i++)
    assert.equal(
      (
        await save({
          ...answers,
          "home-type": i % 4,
          "home-age": Math.floor(i / 4),
        })
      ).status,
      200,
    );
  const page = await call("assessment", a);
  assert.equal(page.history.length, 10);
  assert.deepEqual((await call("assessment&before=" + page.next, a)).history, [
    first.assessment,
  ]);
  assert.deepEqual((await call("assessment", b)).history, []);
});
test("directory and overview count a single account once across clients", () => {
  assert.equal(summarizeUsers([a, { ...a }]).total, 1);
  assert.equal(userList([a, { ...a }], [], new URLSearchParams()).total, 1);
});
