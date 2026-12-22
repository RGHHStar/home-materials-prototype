import { planSystems } from "../shared/catalog.mjs";

import { state } from "./session.mjs";
import { assessmentQuestions } from "./questions.mjs";

function collectContext() {
  const result = {
    language: state.lang,
    route: "home",
    planSystem: "",
    assessmentCount: 0,
    assessment: {},
    selections: [],
  };
  try {
    result.route = String(state.route || "home").slice(0, 50);
    result.planSystem = String(state.planSystem || "").slice(0, 50);
    result.assessmentCount = Object.keys(state.assessmentAnswers || {}).length;
    // Share high-level impact categories, not personal answers to 40 questions.
    {
      const categorySums = {};
      for (const q of assessmentQuestions) {
        const idx = state.assessmentAnswers && state.assessmentAnswers[q.id];
        const score =
          Number.isInteger(idx) && q.options && q.options[idx]
            ? q.options[idx][2]
            : null;
        if (typeof score === "number" && Number.isFinite(score)) {
          if (!categorySums[q.category])
            categorySums[q.category] = { sum: 0, count: 0 };
          categorySums[q.category].sum += score;
          categorySums[q.category].count++;
        }
      }
      for (const [category, values] of Object.entries(categorySums)) {
        result.assessment[category] = Math.round(
          (100 * values.sum) / (2 * values.count),
        );
      }
    }
    {
      Object.entries(state.builderSelections || {}).forEach(([id, idx]) => {
        if (!Number.isInteger(idx)) return;
        const sys = planSystems.find((s) => s.id === id);
        const mat = sys && sys.items[idx];
        if (mat)
          result.selections.push({
            system_id: id,
            system: sys.en,
            material: mat.en,
            score: mat.score,
          });
      });
    }
  } catch (_) {} // The main website must remain usable if the advisor is not.
  return result;
}

export { collectContext };
