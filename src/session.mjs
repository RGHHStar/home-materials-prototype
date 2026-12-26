import { planSystems } from "../shared/catalog.mjs";
import { price, estimate, installedRange } from "../shared/units.mjs";
import { copy } from "./translations.mjs";

// Set up by i18n.js, which loads first.
const i18n = window.EverDwellI18n;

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
  lang: i18n.known(storedLanguage) ? storedLanguage : "en",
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
const t = (key) => i18n.pick(copy.en[key], copy.fr[key]);
// Text stored as { en, fr }, and as [en, fr].
const m = (entry) => i18n.pick(entry.en, entry.fr);
const pair = (entry) => i18n.pick(entry[0], entry[1]);
const itemPrice = (item) =>
  i18n.code === "fr"
    ? item.priceFr
    : i18n.code === "en"
      ? item.priceEn
      : price(item, i18n.code, i18n.tr);
const itemEstimate = (item) =>
  estimate(item, i18n.code, i18n.tr);
const installedCost = (material) =>
  i18n.code === "en" || i18n.code === "fr"
    ? m(material).cost
    : installedRange(material.installedCentsPerSqFt, i18n.code);
// Ratings such as 4.5, with the decimal sign of the language.
const decimal = (value) =>
  value.toLocaleString(i18n.locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

export {
  i18n,
  writePreference,
  state,
  qs,
  qsa,
  t,
  m,
  pair,
  itemPrice,
  itemEstimate,
  installedCost,
  decimal,
};
