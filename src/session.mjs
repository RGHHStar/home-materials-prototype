import { planSystems } from "../shared/catalog.mjs";
import { copy } from "./translations.mjs";

function readPreference(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writePreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* The active tab can still use the setting. */
  }
}
const storedLanguage = readPreference("everdwell-language");
const storedPlanView = readPreference("everdwell-plan-view");
const state = {
  route: "home",
  lang: storedLanguage === "fr" ? "fr" : "en",
  location: "",
  planSystem: null,
  planView: storedPlanView === "list" ? "list" : "grid",
  compare: [],
  assessmentStep: 0,
  assessmentAnswers: {},
  builderPart: "structural",
  builderSelections: Object.fromEntries(
    planSystems.map((system) => [system.id, null]),
  ),
};
const qs = (selector, root = document) => root.querySelector(selector);
const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];
const t = (key) => copy[state.lang][key];
const m = (material) => material[state.lang];

export { writePreference, state, qs, qsa, t, m };
