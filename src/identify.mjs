import { materials } from "../shared/catalog.mjs";
import { i18n, state, qs, t, m, installedCost } from "./session.mjs";
const identifyLocations = [
  { id: "wall", en: "Inside a wall", fr: "Dans un mur" },
  { id: "attic", en: "Attic / roof", fr: "Entretoit / toiture" },
  { id: "basement", en: "Basement", fr: "Sous-sol" },
  { id: "exterior", en: "Exterior wall", fr: "Mur extérieur" },
  { id: "underfloor", en: "Under the floor", fr: "Sous le plancher" },
  { id: "unsure", en: "Not sure", fr: "Je ne sais pas" },
];

const listSeparator = () =>
  ({ ar: "؛ ", fa: "؛ ", ur: "؛ ", zh: "；", "zh-Hant": "；", ja: "；" })[
    i18n.code
  ] || "; ";
function renderLocations() {
  qs("#identify-locations").innerHTML = identifyLocations
    .map(
      (location) =>
        `<button type="button" class="location-chip ${state.location === location.id ? "active" : ""}" data-location="${location.id}">${m(location)}</button>`,
    )
    .join("");
}
const rValue = (material) =>
  t("rPerInch")(material.rValue.replace(" per inch", ""));
function dots(score) {
  return `<span class="score-dots">${[1, 2, 3, 4, 5].map((number) => `<i class="${number <= score ? "on" : ""}"></i>`).join("")}</span>`;
}
function scoreLabel(score) {
  return t("scoreWords")[score];
}

function matchMaterials(query) {
  const normalized = query.trim().toLowerCase();
  const tokens = normalized.split(/[\s,.;]+/).filter(Boolean);
  return materials
    .map((material, index) => {
      let raw = 10 - index;
      const names = new Set([
        ...material.aliases,
        ...material.aliases.map(i18n.tr),
        m(material).name,
      ]);
      names.forEach((alias) => {
        const keyword = alias.toLowerCase();
        if (normalized.includes(keyword)) raw += keyword.length > 4 ? 34 : 24;
        tokens.forEach((token) => {
          if (keyword.includes(token) || token.includes(keyword)) raw += 15;
        });
      });
      if (
        state.location === "attic" &&
        ["fiberglass", "cellulose"].includes(material.id)
      )
        raw += 7;
      if (
        state.location === "basement" &&
        ["spray-foam", "mineral-wool"].includes(material.id)
      )
        raw += 6;
      return { material, raw };
    })
    .sort((a, b) => b.raw - a.raw)
    .slice(0, 3)
    .map((item, index, results) => {
      const highest = results[0].raw || 1;
      const confidence = Math.max(
        28,
        Math.min(94, Math.round(50 + (item.raw / highest) * 39 - index * 12)),
      );
      return { ...item.material, confidence };
    });
}

function showResults() {
  const query = qs("#material-query").value.trim();
  const error = qs("#search-error");
  if (!state.location) {
    error.textContent = t("selectLocationError");
    return;
  }
  if (query.length < 2) {
    error.textContent = t("shortQueryError");
    qs("#material-query").focus();
    return;
  }
  state.compare = [];
  renderCompareTray();
  error.textContent = "";
  renderResults(matchMaterials(query));
  qs("#identify-results").hidden = false;
  qs("#identify-results").scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}
function renderResults(results) {
  qs("#result-list").innerHTML = results
    .map(
      (material) =>
        `<div class="match-option"><button type="button" class="result-card" data-detail="${material.id}"><img class="swatch material-photo" src="${material.image}" alt="${m(material).name}"><span class="result-name">${m(material).name}<small>${m(material).type}</small></span><span class="match"><strong>${material.confidence}%</strong><span>${t("matchLabel")}</span></span></button><label><input type="checkbox" data-compare="${material.id}" ${state.compare.includes(material.id) ? "checked" : ""}> ${t("addCompare")} · ${m(material).name}</label></div>`,
    )
    .join("");
}

function renderCompareTray() {
  const tray = qs("#compare-tray");
  tray.hidden = state.route !== "identify" || !state.compare.length;
  qs("#compare-chips").innerHTML = state.compare
    .map(
      (id) =>
        `<span class="compare-chip">${m(materials.find((item) => item.id === id)).name}</span>`,
    )
    .join("");
  qs("#compare-count").textContent = t("selectedCount")(state.compare.length);
  qs("#compare-open").textContent =
    state.compare.length < 2 ? t("selectAnother") : t("startCompare");
  qs("#compare-open").disabled = state.compare.length < 2;
}

function openDetail(id) {
  const material = materials.find((item) => item.id === id);
  if (!material) return;
  const scores = [
    [t("environment"), material.scores.environment],
    [t("health"), material.scores.health],
    [t("thermal"), material.scores.thermal],
    [t("durability"), material.scores.durability],
    [t("fire"), material.scores.fire],
  ];
  qs("#detail-content").innerHTML =
    `<div class="modal-header"><img class="detail-swatch" src="${material.image}" alt="${m(material).name}"><div><div class="modal-kicker">${m(material).type}</div><h2>${m(material).name}</h2></div></div><div class="score-grid">${scores.map(([label, score]) => `<div class="score-box"><span>${label}</span><b>${score}/5</b>${dots(score)}</div>`).join("")}</div><div class="detail-summary">${m(material).summary}</div><div class="pros-cons"><section><h3>${t("detailAdvantages")}</h3><ul>${m(
      material,
    )
      .pros.map((item) => `<li>${item}</li>`)
      .join("")}</ul></section><section><h3>${t("detailConcerns")}</h3><ul>${m(
      material,
    )
      .cons.map((item) => `<li>${item}</li>`)
      .join(
        "",
      )}</ul></section></div><div class="cost-note"><div><div class="fact-label">${t("approximateCost")}</div><div class="fact-value">${installedCost(material)}</div></div><div><div class="fact-label">${t("typicalR")}</div><div class="fact-value">${rValue(material)}</div></div></div><p class="pricing-basis">${t("costBasis")}</p><div class="safety-note"><b>${t("safetyAdvice")}</b> ${m(material).safety}</div>`;
  qs("#detail-modal").showModal();
}
function openCompare() {
  if (state.compare.length < 2) return;
  const selected = state.compare.map((id) =>
    materials.find((item) => item.id === id),
  );
  const rows = [
    [t("priceLevel"), (x) => x.price],
    [
      t("priceReference"),
      (x) => `<span class="table-small">${installedCost(x)}</span>`,
    ],
    [
      t("environment"),
      (x) =>
        `<span class="table-score">${x.scores.environment}/5 · ${scoreLabel(x.scores.environment)}</span>`,
    ],
    [
      t("humanHealth"),
      (x) =>
        `<span class="table-score">${x.scores.health}/5 · ${scoreLabel(x.scores.health)}</span>`,
    ],
    [
      t("thermalPerformance"),
      (x) =>
        `<span class="table-score">${x.scores.thermal}/5</span><br><span class="table-small">${rValue(x)}</span>`,
    ],
    [
      t("durabilityFull"),
      (x) => `<span class="table-score">${x.scores.durability}/5</span>`,
    ],
    [
      t("firePerformance"),
      (x) => `<span class="table-score">${x.scores.fire}/5</span>`,
    ],
    [
      t("goodFor"),
      (x) =>
        `<span class="table-small">${m(x).pros.slice(0, 2).join(listSeparator())}</span>`,
    ],
    [
      t("tradeoffs"),
      (x) =>
        `<span class="table-small">${m(x).cons.slice(0, 2).join(listSeparator())}</span>`,
    ],
  ];
  qs("#compare-table").innerHTML =
    `<table class="compare-table"><thead><tr><th>${t("compareItem")}</th>${selected.map((x) => `<th>${m(x).name}</th>`).join("")}</tr></thead><tbody>${rows.map(([label, value]) => `<tr><td>${label}</td>${selected.map((x) => `<td data-material="${m(x).name}">${value(x)}</td>`).join("")}</tr>`).join("")}</tbody></table><p class="pricing-basis">${t("costBasis")}</p>`;
  qs("#compare-modal").showModal();
}

document.addEventListener("click", (event) => {
  const locationButton = event.target.closest("[data-location]");
  if (locationButton) {
    state.location = locationButton.dataset.location;
    renderLocations();
    qs("#search-error").textContent = "";
  }
  const example = event.target.closest("[data-example-key]");
  if (example) {
    qs("#material-query").value = t(example.dataset.exampleKey);
    qs("#material-query").focus();
  }
  const detail = event.target.closest("[data-detail]");
  if (detail) openDetail(detail.dataset.detail);
  if (event.target.closest("#identify-submit")) showResults();
  if (event.target.closest("#compare-open")) openCompare();
});
document.addEventListener("change", (event) => {
  const checkbox = event.target.closest("[data-compare]");
  if (!checkbox) return;
  const id = checkbox.dataset.compare;
  if (checkbox.checked) {
    if (state.compare.length >= 3) {
      checkbox.checked = false;
      qs("#search-error").textContent = t("maxCompare");
      return;
    }
    state.compare.push(id);
  } else state.compare = state.compare.filter((item) => item !== id);
  qs("#search-error").textContent = "";
  renderCompareTray();
});
qs("#material-query").addEventListener("keydown", (event) => {
  if (event.key === "Enter") showResults();
});

export { renderLocations, matchMaterials, renderResults, renderCompareTray };
