import { planSystems } from "../shared/catalog.mjs";
import { state } from "./session.mjs";
import { routeHash } from "./router.mjs";
import { assessmentQuestions } from "./questions.mjs";
import { builderSelectedEntries } from "./builder.mjs";
// Only transfer structured choices across the same-tab sign-in redirect.
// Resolve items by name so a catalog reorder cannot silently change a selection.
function captureJourney() {
  const selected = builderSelectedEntries().map(({ system, item }) => [
    system.id,
    item.en,
  ]);
  return {
    page: routeHash(state.route),
    lang: state.lang,
    planView: state.planView,
    builderPart: state.builderPart,
    builderSelections: Object.fromEntries(selected),
    assessmentStep: state.assessmentStep,
    assessmentAnswers: state.assessmentAnswers,
    assessmentComplete: !!state.assessmentComplete,
    scrollY: Math.round(window.scrollY),
  };
}

function restoreJourney(progress) {
  if (!progress || typeof progress !== "object") return;
  if (["en", "fr"].includes(progress.lang)) state.lang = progress.lang;
  if (["grid", "list"].includes(progress.planView))
    state.planView = progress.planView;
  for (const system of planSystems) {
    if (progress.builderPart === system.id) state.builderPart = system.id;
    const index = system.items.findIndex(
      (item) => item.en === progress.builderSelections?.[system.id],
    );
    if (index >= 0) state.builderSelections[system.id] = index;
  }
  for (const question of assessmentQuestions) {
    const answer = progress.assessmentAnswers?.[question.id];
    if (
      Number.isInteger(answer) &&
      answer >= 0 &&
      answer < question.options.length
    )
      state.assessmentAnswers[question.id] = answer;
  }
  const unanswered = assessmentQuestions.findIndex(
    (q) => state.assessmentAnswers[q.id] === undefined,
  );
  const step = progress.assessmentStep;
  if (
    Number.isInteger(step) &&
    step >= 0 &&
    step < assessmentQuestions.length
  ) {
    state.assessmentStep = unanswered < 0 ? step : Math.min(step, unanswered);
  }
  state.assessmentComplete =
    progress.assessmentComplete === true && unanswered < 0;
}

export { captureJourney, restoreJourney };
