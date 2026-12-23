import test from "node:test";
import assert from "node:assert/strict";
import {
  buildMessages,
  answerWithWorkersAI,
  validateGroundedAnswer,
} from "../functions/_advisor/workers-ai.mjs";
const history = (...h) => h.map((content) => ({ role: "user", content }));
const compare = "Compare cellulose and mineral wool";
const input = (question, previous = [], ctx = {}) =>
  JSON.parse(buildMessages(question, history(...previous), ctx)[1].content);
const names = (...args) => input(...args).references.map((r) => r.material);
const guide = (question, previous = [], context = {}) =>
  answerWithWorkersAI(
    null,
    {},
    { question, history: history(...previous), context },
  );
test("two distinct sources for two insulation options, with extra detail merged", () => {
  const refs = input(compare).references;
  assert.deepEqual(
    refs.map((r) => r.material),
    ["Cellulose", "Mineral Wool"],
  );
  assert.ok(refs.every((r) => r.safety));
  assert.doesNotMatch(
    buildMessages(compare, [], {})[0].content,
    /FIVE short sentences/,
  );
});
test("ordinal follow-ups keep the comparison order across turns", () => {
  assert.deepEqual(names("And the latter?", [compare]), ["Mineral Wool"]);
  assert.deepEqual(
    names("What about the first one?", [compare, "And the latter?"]),
    ["Cellulose"],
  );
  assert.deepEqual(names("Compare the latter with cork", [compare]), [
    "Mineral Wool",
    "Cork",
  ]);
});
test("short questions and French follow-ups keep subjects", () => {
  assert.deepEqual(names("Installation?", [compare]), [
    "Cellulose",
    "Mineral Wool",
  ]);
  assert.deepEqual(
    names("Et la première ?", ["Comparer la cellulose et la laine minérale"], {
      language: "fr",
    }),
    ["Cellulose"],
  );
  assert.deepEqual(names("那后者呢？", ["比较纤维素和矿棉"]), ["Mineral Wool"]);
});
test("pair clarification accepts a one-word answer", async () => {
  assert.match((await guide("Compare cork")).answer, /Which other/);
  assert.deepEqual(names("Bamboo", ["Compare cork"]), ["Cork", "Bamboo"]);
  assert.deepEqual(names("Explain bamboo", ["Compare cork"]), ["Bamboo"]);
});
test("assessment switches away from old materials and selects real tips", () => {
  const ctx = {
    assessment: { energy: 85, water: 50, indoor: 25, private: 98 },
    email: "personal@example.test",
  };
  const prompt = input("What about my results?", [compare], ctx);
  assert.deepEqual(
    prompt.references.map((r) => r.category),
    ["energy", "water", "indoor"],
  );
  assert.match(prompt.references[0].description, /thermostat/);
  assert.doesNotMatch(JSON.stringify(prompt), /85|personal|private|Cellulose/);
  assert.deepEqual(
    names("Tell me more", ["Explain my assessment"], ctx),
    prompt.references.map((r) => r.material),
  );
});
test("design requests only use actually selected materials for the requested system", async () => {
  const ctx = {
    selections: [
      { system_id: "flooring", material: "Bamboo" },
      { system_id: "insulation", material: "Cellulose" },
    ],
  };
  const q = "Tell me about my chosen flooring";
  assert.deepEqual(names(q, [compare], ctx), ["Bamboo"]);
  const result = await guide(q, [compare], ctx);
  assert.match(result.answer, /Bamboo/);
  assert.doesNotMatch(result.answer, /Hardwood|Cellulose/);
  assert.deepEqual(names("Explain my current design", [], {}), []);
});
test("catalogue mode distinguishes documented facts from missing evidence", async () => {
  const r = await guide("What about moisture?", [compare]);
  assert.match(r.answer, /Moisture control/);
  assert.match(r.answer, /not covered/);
  assert.doesNotMatch(r.answer, /strong thermal/);
  const p = await guide("How much does cellulose cost?");
  assert.equal(p.reason, "catalogue_pricing");
  assert.match(p.answer, /Material Explorer/);
});
test("no raw previous messages and no unrelated site context in the model prompt", () => {
  const payload = input("What is cellulose?", ["Discuss PRIVATE_MESSAGE"], {
    assessment: { energy: 99 },
    selections: [{ system_id: "flooring", material: "Bamboo" }],
  });
  assert.doesNotMatch(
    JSON.stringify(payload),
    /PRIVATE_MESSAGE|Bamboo|needs attention/,
  );
});
test("citation validation permits introductory words but rejects invented brands", () => {
  const m = buildMessages(compare, [], {});
  assert.match(
    validateGroundedAnswer(
      "For Mineral Wool, fire performance is strong. [2]",
      m,
      "en",
    ),
    /Mineral Wool/,
  );
  assert.throws(
    () =>
      validateGroundedAnswer(
        "For Fake Product, fire performance is strong. [2]",
        m,
        "en",
      ),
    /unsupported_name/,
  );
});
