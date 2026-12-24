import { planSystems } from "../shared/catalog.mjs";
import { writePreference, state, qs, qsa, t } from "./session.mjs";
import {
  starRow,
  planSystemImages,
  planRatingCategories,
  planImageFor,
  planSampleFor,
} from "./material-view.mjs";
function renderPlan() {
  const systemsView = qs("#plan-systems-view");
  if (!systemsView) return;
  const itemsView = qs("#plan-items-view");
  const active = planSystems.find((system) => system.id === state.planSystem);
  systemsView.hidden = Boolean(active);
  itemsView.hidden = !active;
  qs("#plan-system-grid").classList.toggle(
    "list-view",
    state.planView === "list",
  );
  qs("#plan-item-grid").classList.toggle(
    "list-view",
    state.planView === "list",
  );
  qsa("[data-plan-view]").forEach((button) => {
    const selected = button.dataset.planView === state.planView;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  qs("#plan-breadcrumb").innerHTML =
    `<button type="button" data-plan-root>${t("planRoot")}</button>${active ? `<span class="breadcrumb-chevron" aria-hidden="true"></span><b>${active[state.lang]}</b>` : ""}`;
  qs("#plan-system-grid").innerHTML = planSystems
    .map(
      (system) =>
        `<button type="button" class="plan-system-card" data-plan-system="${system.id}"><img src="${planSampleFor(system)}" width="88" height="88" loading="lazy" decoding="async" alt=""><span><b>${system[state.lang]}</b><small>${t("optionCount")(system.items.length)}</small></span><i aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#icon-right"/></svg></i></button>`,
    )
    .join("");
  if (!active) return;
  qs("#plan-system-title").textContent = active[state.lang];
  qs("#plan-system-description").textContent =
    state.lang === "fr"
      ? `Explorez les options pour ${active.useFr}.`
      : `Explore options for ${active.useEn}.`;
  qs("#plan-item-grid").innerHTML = active.items
    .map(
      (item, index) =>
        `<button type="button" class="plan-item-card" data-plan-item="${index}"><span class="plan-item-index">${String(index + 1).padStart(2, "0")}</span><span><b>${item[state.lang]}</b><small>${t("openPlanDetail")}</small></span><i aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#icon-right"/></svg></i></button>`,
    )
    .join("");
}
function openPlanDetail(itemIndex) {
  const system = planSystems.find((value) => value.id === state.planSystem);
  const item = system?.items[itemIndex];
  if (!system || !item) return;
  const name = item[state.lang];
  const description =
    item[state.lang === "fr" ? "descriptionFr" : "descriptionEn"];
  const ratings = {
    score: item.score,
    environment: item.environment,
    health: item.health,
    efficiency: item.efficiency,
    durability: item.durability,
  };
  ratings.overall =
    Math.round(
      ((ratings.environment +
        ratings.health +
        ratings.efficiency +
        ratings.durability) /
        4) *
        2,
    ) / 2;
  const categoryLabels = planRatingCategories[system.id][state.lang];
  const fallbackImage = planSystemImages[system.id];
  qs("#detail-content").innerHTML =
    `<article class="plan-detail"><div class="modal-eyebrow">${system[state.lang]}</div><h2>${name}</h2><div class="plan-detail-intro"><img class="plan-detail-image" src="${planImageFor(system, item)}" data-fallback-image="${fallbackImage}" onerror="this.onerror=null;this.src=this.dataset.fallbackImage" alt="${name}"><p class="plan-short-description">${description}</p></div><div class="plan-score-layout"><section class="sustainability-panel"><span>${t("sustainabilityScore")}</span><div class="score-ring" style="--score:${ratings.score}"><div><strong>${ratings.score}</strong><small>/ 100</small></div></div></section><section class="overall-panel"><span>${t("overallRating")}</span><button type="button" class="overall-toggle" data-rating-toggle aria-expanded="false" aria-controls="plan-rating-breakdown"><span class="overall-toggle-main"><b>${starRow(ratings.overall)}</b><small>${t("ratingDetails")}</small></span><span class="rating-chevron" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="m5.5 7.5 4.5 4.5 4.5-4.5"/></svg></span></button><div class="rating-breakdown" id="plan-rating-breakdown" aria-hidden="true"><div><span>${categoryLabels[0]}</span>${starRow(ratings.environment)}</div><div><span>${categoryLabels[1]}</span>${starRow(ratings.health)}</div><div><span>${categoryLabels[2]}</span>${starRow(ratings.efficiency)}</div><div><span>${categoryLabels[3]}</span>${starRow(ratings.durability)}</div></div></section></div><section class="plan-price-box"><div><span>${t("planPrice")}</span><b>${t("canadianEstimate")}</b></div><strong>${item[state.lang === "fr" ? "priceFr" : "priceEn"]}</strong><small>${t("planPriceNote")}</small></section></article>`;
  qs("#detail-modal").showModal();
}

document.addEventListener("click", (event) => {
  const planSystem = event.target.closest("[data-plan-system]");
  if (planSystem) {
    state.planSystem = planSystem.dataset.planSystem;
    renderPlan();
    history.pushState(
      { route: "build", planSystem: state.planSystem },
      "",
      `#build/${state.planSystem}`,
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const planItem = event.target.closest("[data-plan-item]");
  if (planItem) openPlanDetail(Number(planItem.dataset.planItem));
  const planView = event.target.closest("[data-plan-view]");
  if (planView) {
    state.planView = planView.dataset.planView === "list" ? "list" : "grid";
    writePreference("everdwell-plan-view", state.planView);
    renderPlan();
  }
  if (event.target.closest("[data-plan-root], [data-plan-back]")) {
    state.planSystem = null;
    renderPlan();
    history.replaceState({ route: "build", planSystem: null }, "", "#build");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const ratingToggle = event.target.closest("[data-rating-toggle]");
  if (ratingToggle) {
    const breakdown = qs("#plan-rating-breakdown");
    const expanded = ratingToggle.getAttribute("aria-expanded") === "true";
    ratingToggle.setAttribute("aria-expanded", String(!expanded));
    breakdown.setAttribute("aria-hidden", String(expanded));
    breakdown.classList.toggle("open", !expanded);
    ratingToggle.classList.toggle("open", !expanded);
  }
});

export { renderPlan };
