import { planSystems } from "../shared/catalog.mjs";
import { estimate } from "../shared/units.mjs";
import { state, qs, t } from "./session.mjs";
import {
  starRow,
  planSampleFor,
  planSystemImages,
  planImageFor,
} from "./material-view.mjs";
function builderSelectedEntries() {
  return planSystems.flatMap((system) => {
    const itemIndex = state.builderSelections[system.id];
    const item = Number.isInteger(itemIndex) ? system.items[itemIndex] : null;
    return item ? [{ system, item, itemIndex }] : [];
  });
}

function formatCad(value) {
  return new Intl.NumberFormat(state.lang === "fr" ? "fr-CA" : "en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(value);
}

function builderRiskLabel(value) {
  if (value <= 25) return t("lowLevel");
  if (value <= 50) return t("moderateLevel");
  return t("higherLevel");
}

function builderSummary() {
  const selected = builderSelectedEntries();
  if (!selected.length)
    return {
      selected,
      overall: null,
      environment: null,
      health: null,
      environmentRating: null,
      healthRating: null,
      efficiencyRating: null,
      durabilityRating: null,
      subtotal: 0,
    };
  const average = (key) =>
    selected.reduce((sum, entry) => sum + entry.item[key], 0) / selected.length;
  const halfStar = (value) => Math.round(value * 2) / 2;
  const environmentRating = halfStar(average("environment"));
  const healthRating = halfStar(average("health"));
  const efficiencyRating = halfStar(average("efficiency"));
  const durabilityRating = halfStar(average("durability"));
  const overall = Math.round(
    selected.reduce((sum, entry) => sum + entry.item.score, 0) /
      selected.length,
  );
  const environment = Math.round(((5 - environmentRating) / 4) * 100);
  const health = Math.round(((5 - healthRating) / 4) * 100);
  const subtotal = selected.reduce(
    (sum, entry) => sum + estimate(entry.item, state.lang).total,
    0,
  );
  return {
    selected,
    overall,
    environment,
    health,
    environmentRating,
    healthRating,
    efficiencyRating,
    durabilityRating,
    subtotal,
  };
}

function builderImprovementSuggestions(summary) {
  const metricLabels = {
    environment: t("summaryEnvironment"),
    health: t("summaryHealth"),
    efficiency: t("summaryEfficiency"),
    durability: t("summaryDurability"),
  };
  return summary.selected
    .map((entry) => {
      const metrics = ["environment", "health", "efficiency", "durability"];
      const weakest = [...metrics].sort(
        (a, b) => entry.item[a] - entry.item[b],
      )[0];
      const alternatives = entry.system.items
        .filter((item) => item !== entry.item)
        .map((item) => ({
          item,
          metricGain: item[weakest] - entry.item[weakest],
          scoreGain: item.score - entry.item.score,
        }))
        .filter((option) => option.metricGain > 0 || option.scoreGain >= 8)
        .sort(
          (a, b) =>
            b.metricGain * 12 + b.scoreGain - (a.metricGain * 12 + a.scoreGain),
        );
      const best = alternatives[0];
      if (!best || (entry.item.score >= 88 && best.metricGain < 1)) return null;
      return {
        entry,
        alternative: best.item,
        metric: weakest,
        metricLabel: metricLabels[weakest],
        metricGain: best.metricGain,
        scoreGain: Math.max(0, best.scoreGain),
        priority: best.metricGain * 12 + Math.max(0, best.scoreGain),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 3);
}

function renderBuilder() {
  const system =
    planSystems.find((item) => item.id === state.builderPart) || planSystems[0];
  const selectedIndex = state.builderSelections[system.id];
  const selectedItem = Number.isInteger(selectedIndex)
    ? system.items[selectedIndex]
    : null;
  const summary = builderSummary();
  const currentName = system[state.lang];
  qs("#builder-system-image").src = planSystemImages[system.id];
  qs("#builder-system-image").alt = currentName;
  qs("#builder-current-system").textContent = currentName;
  qs("#builder-current-selection").textContent = selectedItem
    ? `${t("selectedForSystem")}: ${selectedItem[state.lang]}`
    : t("notSelected");
  qs("#builder-material-title").textContent = currentName;
  qs("#builder-material-count").textContent = t("optionCount")(
    system.items.length,
  );
  qs("#builder-tabs").innerHTML = planSystems
    .map((item, index) => {
      const itemSelection = state.builderSelections[item.id];
      return `<button type="button" class="builder-system-card ${item.id === system.id ? "active" : ""} ${Number.isInteger(itemSelection) ? "configured" : ""}" data-builder-system="${item.id}"><img src="${planSampleFor(item)}" alt=""><span><small>${String(index + 1).padStart(2, "0")}</small><b>${item[state.lang]}</b></span><i aria-hidden="true">${Number.isInteger(itemSelection) ? '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>' : '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>'}</i></button>`;
    })
    .join("");
  qs("#builder-options").innerHTML = system.items
    .map((item, index) => {
      const active = selectedIndex === index;
      return `<button type="button" class="builder-material-card ${active ? "active" : ""}" aria-pressed="${active}" data-builder-material="${index}"><img src="${planImageFor(system, item)}" data-fallback-image="${planSystemImages[system.id]}" onerror="this.onerror=null;this.src=this.dataset.fallbackImage" alt="${item[state.lang]}"><span><b>${item[state.lang]}</b><small>${t("sustainabilityScore")} ${item.score}/100 · ${item[state.lang === "fr" ? "priceFr" : "priceEn"]}</small></span><i aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><use href="#icon-${active ? "check" : "plus"}"/></svg></i></button>`;
    })
    .join("");
  const count = summary.selected.length;
  qs("#builder-configured-count").textContent =
    `${count} / ${planSystems.length}`;
  qs("#builder-configured-bar").style.width =
    `${(count / planSystems.length) * 100}%`;
  qs("#builder-overall-score").textContent = summary.overall ?? "—";
  qs("#builder-overall-bar").style.width = `${summary.overall ?? 0}%`;
  qs("#builder-environment-impact").textContent =
    summary.environment === null
      ? "—"
      : `${summary.environment} · ${builderRiskLabel(summary.environment)}`;
  qs("#builder-environment-bar").style.width = `${summary.environment ?? 0}%`;
  qs("#builder-health-concern").textContent =
    summary.health === null
      ? "—"
      : `${summary.health} · ${builderRiskLabel(summary.health)}`;
  qs("#builder-health-bar").style.width = `${summary.health ?? 0}%`;
  qs("#builder-estimate-total").textContent = summary.selected.length
    ? formatCad(summary.subtotal)
    : "—";
  const billButton = qs("[data-builder-open-bill]");
  const remaining = planSystems.length - count;
  billButton.disabled = remaining > 0;
  billButton.title =
    remaining > 0 ? t("completeToUnlock")(remaining) : t("viewBill");
}

function openBuilderBill() {
  const summary = builderSummary();
  if (summary.selected.length !== planSystems.length) return;
  const ratings = [
    [t("summaryEnvironment"), summary.environmentRating, "environment"],
    [t("summaryHealth"), summary.healthRating, "health"],
    [t("summaryEfficiency"), summary.efficiencyRating, "efficiency"],
    [t("summaryDurability"), summary.durabilityRating, "durability"],
  ];
  const suggestions = builderImprovementSuggestions(summary);
  const suggestionsHtml = suggestions.length
    ? suggestions
        .map(
          (suggestion, index) =>
            `<article class="summary-suggestion"><span>${String(index + 1).padStart(2, "0")}</span><div><h4>${t("summaryConsider")(suggestion.alternative[state.lang], suggestion.entry.item[state.lang], suggestion.entry.system[state.lang])}</h4><p>${t("summaryImproves")(suggestion.metricLabel, suggestion.entry.item[suggestion.metric], suggestion.alternative[suggestion.metric], suggestion.scoreGain)}</p></div></article>`,
        )
        .join("")
    : `<p class="summary-no-advice">${t("summaryNoAdvice")}</p>`;
  qs("#detail-content").innerHTML =
    `<article class="builder-summary"><div class="modal-eyebrow">${t("summaryEyebrow")}</div><h2>${t("summaryTitle")}</h2><p class="builder-summary-intro">${t("summaryIntro")}</p><div class="summary-complete">✓ ${t("summaryComplete")}</div><section class="summary-score-section"><h3>${t("summaryScores")}</h3><div class="summary-score-layout"><div class="summary-overall-card"><span>${t("overallSustainability")}</span><div class="score-ring" style="--score:${summary.overall}"><div><strong>${summary.overall}</strong><small>/ 100</small></div></div></div><div class="summary-rating-grid">${ratings.map(([label, value, className]) => `<div class="summary-rating-card ${className}"><span>${label}</span>${starRow(value)}</div>`).join("")}</div></div></section><section class="summary-advice"><h3>${t("summaryAdvice")}</h3><p>${t("summaryAdviceIntro")}</p><div class="summary-suggestion-list">${suggestionsHtml}</div></section><details class="purchase-list"><summary>${state.lang === "fr" ? "Quantités et coûts estimés" : "Estimated quantities and costs"}</summary>${summary.selected
      .map(({ item }) => {
        const { basis, total } = estimate(item, state.lang);
        return `<div><span>${item[state.lang]}<small>${basis}</small></span><strong>${formatCad(total)}</strong></div>`;
      })
      .join(
        "",
      )}</details><section class="summary-total-price"><div><span>${t("summaryOverallPrice")}</span><small>${t("summaryPriceNote")}</small></div><strong>${formatCad(summary.subtotal)}</strong></section></article>`;
  qs("#detail-modal").showModal();
}

document.addEventListener("click", (event) => {
  const builderSystem = event.target.closest("[data-builder-system]");
  if (builderSystem) {
    state.builderPart = builderSystem.dataset.builderSystem;
    renderBuilder();
  }
  const builderMaterial = event.target.closest("[data-builder-material]");
  if (builderMaterial) {
    state.builderSelections[state.builderPart] = Number(
      builderMaterial.dataset.builderMaterial,
    );
    renderBuilder();
  }
  if (event.target.closest("[data-builder-open-bill]")) openBuilderBill();
});

export { builderSelectedEntries, renderBuilder };
