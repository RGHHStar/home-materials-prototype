import { verifyAccount } from "./_account.mjs";
import { schema, validateData } from "../shared/saves.mjs";
const reply = (status, body) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const fail = (status, error) => reply(status, { error });
const invalid = () => fail(400, "invalid_request");
const designRow =
  "version,schema_version AS schema,selections AS data,saved_at AS savedAt";
const assessmentRow =
  "id,schema_version AS schema,answers AS data,saved_at AS savedAt";
const decode = (row) => (row ? { ...row, data: JSON.parse(row.data) } : null);
async function read(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0,
    text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 8192) {
      await reader.cancel();
      throw new RangeError();
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}
export async function accountSaves(request, db, verify = verifyAccount) {
  const url = new URL(request.url),
    origin = request.headers.get("Origin");
  if (
    (origin && origin !== url.origin) ||
    request.headers.get("Sec-Fetch-Site") === "cross-site"
  )
    return fail(403, "forbidden");
  const kind = url.searchParams.get("kind"),
    get = request.method === "GET";
  if (!["design", "assessment"].includes(kind)) return invalid();
  if (!get && request.method !== (kind === "design" ? "PUT" : "POST"))
    return fail(405, "method_not_allowed");
  const token = request.headers.get("Authorization");
  if (!token || !/^Bearer [A-Za-z0-9._-]{1,8185}$/.test(token))
    return fail(401, "sign_in_required");
  try {
    const user = await verify(token);
    if (
      !user?.email_confirmed_at ||
      user.is_anonymous ||
      !user.email?.trim() ||
      !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(user.id)
    )
      return fail(401, "sign_in_required");
    const owner = user.id;
    if (get) {
      if (kind === "design") {
        const [row] = await db.query(
          "SELECT " + designRow + " FROM home_designs WHERE user_id=?",
          [owner],
        );
        return reply(200, { design: decode(row) });
      }
      const before = Number(
        url.searchParams.get("before") ?? Number.MAX_SAFE_INTEGER,
      );
      if (!Number.isSafeInteger(before) || before <= 0) return invalid();
      const rows = await db.query(
        "SELECT " +
          assessmentRow +
          " FROM home_assessments WHERE user_id=? AND id<? ORDER BY id DESC LIMIT 11",
        [owner, before],
      );
      return reply(200, {
        history: rows.slice(0, 10).map(decode),
        next: rows.length > 10 ? rows[9].id : null,
      });
    }
    if (
      request.headers.get("Content-Type")?.split(";")[0].trim() !==
      "application/json"
    )
      return fail(415, "json_required");
    let body;
    try {
      body = await read(request);
    } catch (e) {
      return e instanceof RangeError ? fail(413, "too_large") : invalid();
    }
    if (
      body?.schema !== schema ||
      Object.keys(body).some(
        (k) =>
          ![
            "schema",
            "data",
            ...(kind === "design" ? ["version"] : []),
          ].includes(k),
      )
    )
      return invalid();
    const data = validateData(kind, body.data);
    if (!data) return invalid();
    const encoded = JSON.stringify(data),
      now = new Date().toISOString();
    if (kind === "design") {
      const v = body.version;
      if (!Number.isSafeInteger(v) || v < 0) return invalid();
      // Each write is one atomic statement, including first save from competing clients.
      const [row] =
        v === 0
          ? await db.query(
              "INSERT INTO home_designs(user_id,version,schema_version,selections,saved_at) VALUES(?,1,?,?,?) ON CONFLICT(user_id) DO NOTHING RETURNING " +
                designRow,
              [owner, schema, encoded, now],
            )
          : await db.query(
              "UPDATE home_designs SET version=version+1,selections=?,saved_at=? WHERE user_id=? AND version=? AND schema_version=? RETURNING " +
                designRow,
              [encoded, now, owner, v, schema],
            );
      if (row) return reply(200, { design: decode(row) });
      const [current] = await db.query(
        "SELECT " + designRow + " FROM home_designs WHERE user_id=?",
        [owner],
      );
      if (current?.schema === schema && current.data === encoded)
        return reply(200, { design: decode(current) });
      return fail(409, "design_changed");
    }
    await db.query(
      "INSERT INTO home_assessments(user_id,schema_version,answers,saved_at) VALUES(?,?,?,?) ON CONFLICT(user_id,schema_version,answers) DO NOTHING",
      [owner, schema, encoded, now],
    );
    const [row] = await db.query(
      "SELECT " +
        assessmentRow +
        " FROM home_assessments WHERE user_id=? AND schema_version=? AND answers=?",
      [owner, schema, encoded],
    );
    return reply(200, { assessment: decode(row) });
  } catch {
    return fail(503, "unavailable");
  }
}
