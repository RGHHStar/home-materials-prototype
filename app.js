import { initSaves } from "./src/saves.mjs";
import { collectContext } from "./src/advisor-context.mjs";
import { i18n, state, qs, qsa } from "./src/session.mjs";
import { applyLanguage, chooseLanguage, routeTo, locationFromHash } from "./src/router.mjs";
import { captureJourney, restoreJourney } from "./src/auth-journey.mjs";
import { renderCredits } from "./src/credits.mjs";
window.everDwellAdvisorContext = collectContext;
document.addEventListener("click", (event) => {
  const languageButton = event.target.closest("[data-lang]");
  if (languageButton) chooseLanguage(languageButton.dataset.lang);
  const routeButton = event.target.closest("[data-route]");
  if (routeButton) routeTo(routeButton.dataset.route);
  if (event.target.closest("#credits-open")) {
    renderCredits();
    qs("#credits-modal").showModal();
  }
  if (event.target.closest("[data-close-modal]")) qs("#detail-modal").close();
  if (event.target.closest("[data-close-compare]"))
    qs("#compare-modal").close();
  if (event.target.closest("[data-close-credits]"))
    qs("#credits-modal").close();
});
qsa("dialog").forEach((dialog) =>
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  }),
);
const returned = window.EverDwellAuth?.connectJourney?.(captureJourney);
const initialLocation = locationFromHash(returned?.hash || location.hash);
restoreJourney(returned?.progress);
state.planSystem = initialLocation.planSystem;
const savedLanguage = state.lang;
applyLanguage(i18n.ready(savedLanguage) ? savedLanguage : "en", true);
// Hold the first paint for a moment while the saved language and its layout arrive, so English does not flash.
if (state.lang !== savedLanguage || savedLanguage === "fr") {
  const page = document.documentElement;
  const show = () => page.classList.remove("language-pending");
  page.classList.add("language-pending");
  setTimeout(show, 1500);
  Promise.resolve(
    savedLanguage === "fr"
      ? i18n.loadLayout(savedLanguage)
      : chooseLanguage(savedLanguage),
  ).finally(show);
}
const pageReady = routeTo(initialLocation.route, "replace", {
  preservePlan: true,
});
const returnScroll = returned?.progress?.scrollY;
if (
  Number.isSafeInteger(returnScroll) &&
  returnScroll > 0 &&
  returned.context !== "feedback"
) {
  Promise.resolve(pageReady).then(() =>
    requestAnimationFrame(() => {
      if (state.route === initialLocation.route)
        window.scrollTo({ top: returnScroll, behavior: "instant" });
    }),
  );
}
window.addEventListener("popstate", () => {
  const nextLocation = locationFromHash();
  state.planSystem = nextLocation.planSystem;
  routeTo(nextLocation.route, "none", { preservePlan: true });
});

initSaves();
