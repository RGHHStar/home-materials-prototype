import test from "node:test";
import assert from "node:assert/strict";
import {
  answerWithWorkersAI,
  buildMessages,
  validateGroundedAnswer,
} from "../functions/_advisor/workers-ai.mjs";
import { projectContext } from "../functions/_advisor/project.mjs";

const turns = [
  "Compare cellulose and mineral wool insulation.",
  "Which one is better for a cold Canadian winter?",
  "I'm building a house in Toronto with a limited budget. What materials would you recommend and why?",
  "What is the difference between double-pane and triple-pane windows?",
  "Is the latter really worth it?",
];
const history = (i) =>
  turns.slice(0, i).map((content) => ({ role: "user", content }));
const messages = (i) => buildMessages(turns[i], history(i), {});
const input = (i) => JSON.parse(messages(i)[1].content);
const guide = (i) =>
  answerWithWorkersAI(null, {}, { question: turns[i], history: history(i) });
test("insulation comparison works even when inference is unavailable", async () => {
  const result = await guide(0);
  assert.match(result.answer, /R-3\.8/);
  assert.match(result.answer, /R-4/);
  assert.match(result.answer, /overlap/);
  assert.doesNotMatch(result.answer, /not covered/);
});
test("winter follow-up preserves both subjects and rejects unsupported ranking", () => {
  assert.deepEqual(input(1).subjects.materials, ["Cellulose", "Mineral Wool"]);
  assert.match(input(1).comparisonNote, /overlap/);
  assert.throws(
    () =>
      validateGroundedAnswer(
        "Mineral Wool is slightly better due to its higher R-value and durability [2].",
        messages(1),
        "en",
      ),
    /overlap_ranking/,
  );
});
test("whole-house questions provide usable budget evidence and do not need material names", async () => {
  const data = input(2);
  assert.equal(data.references.length, 4);
  assert.equal(data.project.city, "Toronto");
  assert.equal(data.project.budget, "limited");
  assert.match(data.pricing, /installed/);
  assert.match((await guide(2)).answer, /Toronto/);
  assert.doesNotMatch(data.pricing, /bag/);
});
test("window upgrade retains target, baseline and project but not prior raw questions", async () => {
  assert.deepEqual(input(3).subjects.materials, [
    "Double-Pane Windows",
    "Triple-Pane Windows",
  ]);
  const data = input(4);
  assert.deepEqual(data.subjectOfFollowUp, ["Triple-Pane Windows"]);
  assert.deepEqual(data.subjects.materials, input(3).subjects.materials);
  assert.equal(data.project.budget, "limited");
  assert.equal(data.project.city, "Toronto");
  assert.doesNotMatch(JSON.stringify(data), /I'm building|Cellulose/);
  const result = await guide(4);
  for (const text of [
    "Toronto",
    "$400",
    "$550",
    "$150",
    "37.5%",
    "36×48",
    "payback",
  ])
    assert.ok(result.answer.includes(text), text);
});
test("grouped source IDs expand, invented references and names still fail", () => {
  assert.match(
    validateGroundedAnswer(
      "Both Cellulose and Mineral Wool Insulation provide thermal resistance [1, 2].",
      messages(0),
      "en",
    ),
    /\[1\] \[2\]/,
  );
  for (const text of [
    "Test [1, 8]",
    "Test [1] [ABC]",
    "Test [1, bogus]",
    "Try Fake Product [2]",
  ])
    assert.throws(() => validateGroundedAnswer(text, messages(0), "en"));
});
test("bounded memory accepts corrections and resets without retaining private text", () => {
  const previous = [
    ...history(3),
    { role: "assistant", content: "Ottawa" },
    { role: "user", content: "user@example.net 123 Private Drive" },
  ];
  const changed = projectContext("Vancouver, flexible budget", previous);
  assert.equal(changed.city, "Vancouver");
  assert.equal(changed.budget, "flexible");
  assert.doesNotMatch(JSON.stringify(changed), /Private|example/);
  assert.deepEqual(projectContext("New project", previous), {});
  assert.deepEqual(projectContext("Worth it?", []), {});
});
test("unlike purchase units do not get a percentage comparison", async () => {
  const x = await answerWithWorkersAI(
    null,
    {},
    { question: "Compare the cost of metal roofing and asphalt shingles" },
  );
  assert.doesNotMatch(x.answer, /%/);
});
test("French upgrade displays the localised price delta", async () => {
  const x = await answerWithWorkersAI(
    null,
    {},
    {
      question: "La dernière en vaut-elle la peine ?",
      history: history(4),
      context: { language: "fr" },
    },
  );
  assert.match(x.answer, /150 \$ CA/);
  assert.match(x.answer, /37,5 %/);
});
test("a bare window count only calculates a delta after a same-spec window comparison", async () => {
  for (const question of ["10", "10 windows", "10 fenêtres"]) {
    const r = await answerWithWorkersAI(
      null,
      {},
      { question, history: history(5) },
    );
    assert.equal(r.reason, "catalogue_calculation");
    assert.match(r.answer, /1,500/);
  }
  for (const question of ["-10", "10.5", "10 bags", "10 years"]) {
    const r = await answerWithWorkersAI(
      null,
      {},
      { question, history: history(5) },
    );
    assert.notEqual(r.reason, "catalogue_calculation");
  }
  assert.notEqual(
    (
      await answerWithWorkersAI(
        null,
        {},
        { question: "10", history: history(1) },
      )
    ).reason,
    "catalogue_calculation",
  );
});
