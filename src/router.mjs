import { planSystems } from "../shared/catalog.mjs";
import { i18n, writePreference, state, qs, qsa, t } from "./session.mjs";
import { renderAssessment } from "./assessment.mjs";
import { renderBuilder } from "./builder.mjs";
import {
  renderLocations,
  matchMaterials,
  renderResults,
  renderCompareTray,
} from "./identify.mjs";
import { renderPlan } from "./explorer.mjs";
const articleRoutes = {
  "carbon-article": [
    "carbon-article.js",
    () => renderCarbonArticle(state.lang),
  ],
  "sustainable-housing": [
    "learning-article.js",
    () => renderSustainableHousingArticle(state.lang),
  ],
  "indoor-air": [
    "indoor-air-article.js",
    () => renderIndoorAirArticle(state.lang),
  ],
  "sustainable-materials": [
    "sustainable-materials-article.js",
    () => renderSustainableMaterialsArticle(state.lang),
  ],
};
const scripts = new Map();
function loadScript(src) {
  if (!scripts.has(src)) {
    const script = document.createElement("script");
    script.src = src;
    scripts.set(
      src,
      new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = () => {
          scripts.delete(src);
          script.remove();
          reject(new Error(src));
        };
      }),
    );
    document.head.append(script);
  }
  return scripts.get(src);
}

async function renderArticle(route) {
  const target = qs("#" + route + "-content");
  const lang = state.lang;
  // The language can change while the files load. That change starts its own render.
  const outdated = () => route !== state.route || lang !== state.lang;
  if (target.dataset.rendered === lang) return;
  delete target.dataset.rendered;
  const [source, draw] = articleRoutes[route];
  target.setAttribute("aria-busy", "true");
  target.textContent = i18n.pick("Loading…", "Chargement…");
  try {
    await Promise.all([
      loadScript("article-common.js"),
      loadScript(source),
      i18n.loadArticles(lang),
    ]);
    if (outdated() || target.dataset.rendered === lang) return;
    draw();
    target.dataset.rendered = lang;
  } catch {
    if (outdated()) return;
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "back-link";
    retry.textContent = i18n.pick("Try again", "Réessayer");
    retry.onclick = () => renderArticle(route);
    target.replaceChildren(
      i18n.pick("Could not load this article.", "Article indisponible.") + " ",
      retry,
    );
  } finally {
    if (lang === state.lang) target.removeAttribute("aria-busy");
  }
}

const renderedLanguage = new Map();
function renderPage(route) {
  if (Object.hasOwn(articleRoutes, route)) return renderArticle(route);
  if (route === "build") return renderPlan();
  if (renderedLanguage.get(route) === state.lang) return;
  if (route === "home") renderHomeManifesto(state.lang);
  if (route === "house") renderBuilder();
  if (route === "assessment") renderAssessment();
  if (route === "identify") {
    renderLocations();
    const query = qs("#material-query").value.trim();
    if (!qs("#identify-results").hidden && query)
      renderResults(matchMaterials(query));
  }
  renderedLanguage.set(route, state.lang);
}

let requestedLanguage;
// Every language except English and French is fetched the first time it is chosen.
function chooseLanguage(lang) {
  requestedLanguage = lang;
  if (i18n.ready(lang)) return applyLanguage(lang);
  i18n.busy(true);
  return i18n
    .load(lang)
    .then(
      () => requestedLanguage === lang && applyLanguage(lang),
      () => requestedLanguage === lang && i18n.fail(),
    )
    .finally(() => i18n.busy(false));
}

function applyLanguage(lang, initial = false) {
  if (!initial && lang === state.lang) return;
  state.lang = i18n.known(lang) ? lang : "en";
  if (!initial) writePreference("everdwell-language", state.lang);
  i18n.use(state.lang);
  document.title = t("pageTitle");
  qsa("[data-i18n]").forEach((element) => {
    const value = t(element.dataset.i18n);
    if (typeof value === "string") element.innerHTML = value;
  });
  qsa("[data-i18n-placeholder]").forEach(
    (element) => (element.placeholder = t(element.dataset.i18nPlaceholder)),
  );
  qsa("[data-i18n-alt]").forEach(
    (element) => (element.alt = t(element.dataset.i18nAlt)),
  );
  qsa("[data-i18n-aria-label]").forEach((element) =>
    element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel)),
  );
  if (!initial) {
    renderCompareTray();
    renderPage(state.route);
  }
  document.dispatchEvent(new CustomEvent("everdwell:language"));
}

function routeHash(route) {
  return route === "build" && state.planSystem
    ? `#build/${state.planSystem}`
    : `#${route}`;
}

function routeTo(route, historyMode = "push", options = {}) {
  if (route === "build" && !options.preservePlan) state.planSystem = null;
  state.route = route;
  renderCompareTray();
  qsa(".view").forEach((view) =>
    view.classList.toggle("active", view.dataset.view === route),
  );
  qsa(".top-nav button").forEach((button) =>
    button.classList.toggle("active", button.dataset.route === route),
  );
  const targetHash = routeHash(route);
  const historyState = {
    route,
    planSystem: route === "build" ? state.planSystem : null,
  };
  if (historyMode === "replace")
    history.replaceState(historyState, "", targetHash);
  else if (historyMode === "push" && location.hash !== targetHash)
    history.pushState(historyState, "", targetHash);
  window.scrollTo({ top: 0, behavior: "smooth" });
  qs("#app").focus({ preventScroll: true });
  return renderPage(route);
}

function locationFromHash(hash = location.hash) {
  const [routeName, nestedId] = (
    typeof hash === "string" && hash.startsWith("#") ? hash.slice(1) : ""
  ).split("/");
  const validRoutes = [
    "home",
    "assessment",
    "identify",
    "build",
    "house",
    "carbon-article",
    "indoor-air",
    "sustainable-materials",
    "sustainable-housing",
    "feedback",
  ];
  const route = validRoutes.includes(routeName) ? routeName : "home";
  const planSystem =
    route === "build" && planSystems.some((system) => system.id === nestedId)
      ? nestedId
      : null;
  return { route, planSystem };
}

export { applyLanguage, chooseLanguage, routeHash, routeTo, locationFromHash };
