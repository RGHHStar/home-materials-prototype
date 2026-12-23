import { entries, selectReferences, normalize } from "./core.mjs";
import { ASSESSMENT_TIPS } from "./reference.mjs";

const plan = entries.filter((e) => e.kind === "plan");
const details = new Map(
  entries
    .filter((e) => e.kind === "reference")
    .map((e) => [normalize(e.name_en), e]),
);
export const costTerms =
  /\b(?:cost\w*|pric\w*|affordab\w*|cheap\w*|expensive|budget\w*|prix|co[uû]t\w*|abordable\w*)\b/i;
const facts = (value) =>
  String(value || "")
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !costTerms.test(sentence))
    .join(" ");
export function assessmentEvidence(context) {
  const fr = context.language === "fr";
  return Object.entries(context.assessment)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([key], i) => {
      const description = ASSESSMENT_TIPS[key][fr ? 1 : 0];
      return {
        id: i + 1,
        kind: "website",
        category: key,
        material: description.split(":")[0].trim(),
        description,
      };
    });
}
export function selectedMaterials(systems, context) {
  return context.selections.filter(
    (s) => !systems.length || systems.includes(s.system_id),
  );
}
export function materialEvidence(resolved, context) {
  const lang = context.language;
  const explicit = resolved.materials.length > 0;
  const matches = explicit
    ? resolved.materials
        .map((name) => plan.find((e) => e.name_en === name))
        .filter(Boolean)
    : resolved.systems.length
      ? selectReferences(
          resolved.retrievalQuestion,
          context,
          entries.length,
        ).filter(
          (e) => e.kind === "plan" && resolved.systems.includes(e.system_id),
        )
      : [];
  return matches.slice(0, 4).map((e, i) => {
    const detail = details.get(normalize(e.name_en));
    const description = [e, detail]
      .filter(Boolean)
      .map((r) => facts(r["description_" + lang]))
      .join(" ")
      .trim();
    return {
      id: i + 1,
      kind: "website",
      material: e["name_" + lang],
      category: e["system_" + lang],
      description: description.slice(0, 580),
      safety: detail?.["safety_" + lang]?.slice(0, 220),
    };
  });
}
