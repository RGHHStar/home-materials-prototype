import { recognizeQuestion, normalize } from "./recognition.mjs";
import catalog from "./catalog.mjs";

// Keep subjects in the order the user named them, independent of evidence ranking.
const systemsByName = new Map(
  catalog.systems.flatMap((s) => s.items.map((i) => [i.en, s.id])),
);
const followup =
  /\b(it|its|they|them|their|these|those|which|what about|how about|compared to|compare that|tell me more|more detail|cela|ca|celui|celle|ceux|celles|lequel|laquelle|lesquels|lesquelles|leur|leurs|et pour|et concernant|plus de details)\b|它|他们|这些|那种|哪种|哪个|其中|那.*呢|呢$|再详细/;
const continuation = /^(and|also|et)\b|^(那|还有)/;
const personal = (r) => ["assessment", "design"].includes(r.recognized.intent);
const hasSubject = (r) =>
  r.materials.length > 0 || r.systems.length > 0 || personal(r);
const positions = [
  /\b(former|first one|first option|first material|premier|premiere)\b|前者|第一个|第一种/,
  /\b(second one|second option|second material|deuxieme|seconde?)\b|第二个|第二种/,
  /\b(third one|third option|third material|troisieme)\b|第三个|第三种/,
  /\b(latter|last one|last option|dernier|derniere)\b|后者|最后一个/,
];
function advance(question, previous) {
  const recognized = recognizeQuestion(question),
    q = normalize(question);
  const fresh = {
    materials: recognized.materials,
    systems: recognized.systems,
    followUp: false,
    recognized,
  };
  if (!previous || ["assessment", "design"].includes(recognized.intent))
    return fresh;
  const quantity = question
    .trim()
    .match(/^([1-9]\d{0,2})(?:\s*(?:windows?|fenêtres?|扇窗户?))?[.!]?$/iu);
  if (
    quantity &&
    previous.systems.includes("windows") &&
    previous.group?.length === 2 &&
    previous.group.every((name) => systemsByName.get(name) === "windows")
  ) {
    return {
      ...previous,
      recognized,
      materials: previous.group,
      windowCount: Number(quantity[1]),
      followUp: true,
    };
  }
  const order = positions.findIndex((re) => re.test(q));
  const completesPair =
    previous.recognized.intent === "compare" &&
    previous.materials.length === 1 &&
    recognized.materials.length === 1 &&
    q.split(" ").length <= 5 &&
    !/^(explain|tell|what is|describe|explique|介绍)/.test(q);
  const comparisonBack =
    completesPair ||
    (recognized.materials.length === 1 &&
      /\b(compare|versus|vs|comparer)\b|比较|对比/.test(q) &&
      (order >= 0 || /\b(it|that|celui|celle)\b|它/.test(q)));
  if (recognized.materials.length && !comparisonBack) return fresh;
  const property =
    (recognized.focus.length > 0 ||
      /^(price|cost|prix|cout|价格|预算)$/.test(q)) &&
    q.split(" ").length <= 4;
  if (
    !(
      comparisonBack ||
      property ||
      order >= 0 ||
      followup.test(q) ||
      continuation.test(q)
    )
  )
    return fresh;
  const systems = recognizeQuestion(
    q.replace(/\b(humidite|voc|cov)\b/g, ""),
  ).systems;
  if (!comparisonBack && systems.some((s) => !previous.systems.includes(s)))
    return fresh;
  if (personal(previous) && !systems.length && !recognized.materials.length) {
    return {
      ...previous,
      followUp: true,
      recognized: { ...recognized, intent: previous.recognized.intent },
    };
  }
  const group = previous.group || previous.materials;
  let carry = previous.materials;
  if (order >= 0) {
    const subject = group.at(order === 3 ? -1 : order);
    if (!subject) return fresh;
    carry = [subject];
  }
  const materials = [...new Set([...carry, ...recognized.materials])];
  return {
    materials,
    systems: materials.length
      ? [...new Set(materials.map((m) => systemsByName.get(m)))]
      : previous.systems,
    group: comparisonBack ? materials : group,
    followUp: true,
    recognized,
  };
}
export function resolveQuestion(question, history = []) {
  let previous;
  for (const message of (Array.isArray(history) ? history : [])
    .filter((m) => m?.role === "user" && typeof m.content === "string")
    .slice(-5)) {
    const next = advance(message.content.slice(0, 1500), previous);
    previous = hasSubject(next) ? next : undefined;
  }
  const resolved = advance(question, previous);
  if (resolved.followUp && personal(resolved)) {
    const key =
      resolved.recognized.intent === "assessment"
        ? "my assessment"
        : "my design";
    return {
      ...resolved,
      retrievalQuestion:
        question + "\n" + key + " " + resolved.systems.join(" "),
    };
  }
  return {
    ...resolved,
    retrievalQuestion:
      question +
      (resolved.followUp
        ? "\nSubjects: " +
          (resolved.materials.length
            ? resolved.materials
            : resolved.systems
          ).join(", ")
        : ""),
  };
}
