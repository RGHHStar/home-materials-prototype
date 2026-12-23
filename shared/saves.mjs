import { planSystems } from "./catalog.mjs";
import { assessmentQuestions } from "../src/questions.mjs";

// v1 uses system IDs + English catalogue keys, and question IDs + zero-based option indices.
// A rename or a change in option meaning/order requires a new schema and a v1 reader.
export const schema = 1;
export function validateData(kind, data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const result = {};
  if (kind === "design") {
    for (const s of planSystems) {
      if (!Object.hasOwn(data, s.id)) continue;
      if (!s.items.some((item) => item.en === data[s.id])) return null;
      result[s.id] = data[s.id];
    }
  } else if (kind === "assessment") {
    for (const q of assessmentQuestions) {
      const i = data[q.id];
      if (!Number.isInteger(i) || i < 0 || i >= q.options.length) return null;
      result[q.id] = i;
    }
  } else return null;
  const size = Object.keys(result).length;
  return size > 0 && size === Object.keys(data).length ? result : null;
}
