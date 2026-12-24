import { planSystems } from "../shared/catalog.mjs";
import { state } from "./session.mjs";
function starRow(score) {
  const normalized = Math.max(
    0,
    Math.min(5, Math.round(Number(score) * 2) / 2),
  );
  const stars = [1, 2, 3, 4, 5]
    .map((position) => {
      const fill =
        normalized >= position ? 100 : normalized >= position - 0.5 ? 50 : 0;
      return `<i style="--star-fill:${fill}%" aria-hidden="true"></i>`;
    })
    .join("");
  const label =
    state.lang === "fr"
      ? `${normalized.toFixed(1)} sur 5`
      : `${normalized.toFixed(1)} out of 5`;
  return `<span class="stars" aria-label="${label}">${stars}<small>${normalized.toFixed(1)}</small></span>`;
}
const planSystemImages = {
  structural: "assets/plan/system-foundation.jpg",
  exterior: "assets/plan/system-exterior.jpg",
  insulation: "assets/plan/system-insulation.jpg",
  roofing: "assets/plan/system-roofing.jpg",
  windows: "assets/plan/system-windows.jpg",
  flooring: "assets/plan/system-flooring.jpg",
  paint: "assets/plan/system-paint.jpg",
  adhesives: "assets/plan/system-adhesives.jpg",
  sealants: "assets/plan/system-adhesives.jpg",
  waterproofing: "assets/plan/system-waterproofing.jpg",
  plumbing: "assets/plan/system-plumbing.jpg",
  lighting: "assets/plan/system-lighting.jpg",
  solar: "assets/plan/system-renewable.jpg",
};
const planRatingCategories = {
  structural: {
    en: [
      "Environmental Impact",
      "Material Health",
      "Structural Performance",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Santé du matériau",
      "Performance structurelle",
      "Durabilité",
    ],
  },
  exterior: {
    en: [
      "Environmental Impact",
      "Health & Emissions",
      "Weather Resistance",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Santé et émissions",
      "Résistance aux intempéries",
      "Durabilité",
    ],
  },
  insulation: {
    en: [
      "Environmental Impact",
      "Health & Indoor Air",
      "Thermal Performance",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Santé et air intérieur",
      "Performance thermique",
      "Durabilité",
    ],
  },
  roofing: {
    en: [
      "Environmental Impact",
      "Material Health",
      "Weather Protection",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Santé du matériau",
      "Protection contre les intempéries",
      "Durabilité",
    ],
  },
  windows: {
    en: [
      "Environmental Impact",
      "Indoor Comfort",
      "Energy Efficiency",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Confort intérieur",
      "Efficacité énergétique",
      "Durabilité",
    ],
  },
  flooring: {
    en: [
      "Environmental Impact",
      "Indoor Air Quality",
      "Maintenance & Repair",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Qualité de l’air intérieur",
      "Entretien et réparation",
      "Durabilité",
    ],
  },
  paint: {
    en: [
      "Environmental Impact",
      "Indoor Air Quality",
      "Coverage & Finish",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Qualité de l’air intérieur",
      "Pouvoir couvrant et finition",
      "Durabilité",
    ],
  },
  adhesives: {
    en: [
      "Environmental Impact",
      "Health & Indoor Air",
      "Bond Performance",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Santé et air intérieur",
      "Performance d’adhérence",
      "Durabilité",
    ],
  },
  sealants: {
    en: [
      "Environmental Impact",
      "Health & Indoor Air",
      "Flexibility & Sealing",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Santé et air intérieur",
      "Flexibilité et étanchéité",
      "Durabilité",
    ],
  },
  waterproofing: {
    en: [
      "Environmental Impact",
      "Health & Emissions",
      "Water Resistance",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Santé et émissions",
      "Résistance à l’eau",
      "Durabilité",
    ],
  },
  plumbing: {
    en: [
      "Environmental Impact",
      "Water Safety",
      "Material Efficiency",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Salubrité de l’eau",
      "Efficacité des matériaux",
      "Durabilité",
    ],
  },
  lighting: {
    en: [
      "Environmental Impact",
      "Health & Visual Comfort",
      "Energy Efficiency",
      "Service Life",
    ],
    fr: [
      "Impact environnemental",
      "Santé et confort visuel",
      "Efficacité énergétique",
      "Durée de vie",
    ],
  },
  solar: {
    en: [
      "Environmental Impact",
      "Safety & Materials",
      "Energy Performance",
      "Durability",
    ],
    fr: [
      "Impact environnemental",
      "Sécurité et matériaux",
      "Performance énergétique",
      "Durabilité",
    ],
  },
};
function planImageNumber(system, item) {
  let offset = 0;
  for (const currentSystem of planSystems) {
    if (currentSystem.id === system.id)
      return offset + currentSystem.items.indexOf(item) + 1;
    offset += currentSystem.items.length;
  }
  return 0;
}
function planImageFor(system, item) {
  const number = String(planImageNumber(system, item)).padStart(3, "0");
  return `assets/material-placeholders/${number}.jpg`;
}

// One recognisable material stands for each house system on the small cards.
const sampleItem = {
  structural: 4,
  exterior: 2,
  insulation: 1,
  roofing: 3,
  flooring: 1,
  paint: 1,
  adhesives: 1,
  sealants: 0,
  waterproofing: 4,
  plumbing: 0,
  lighting: 2,
  solar: 0,
};
function planSampleFor(system) {
  const item = system.items[sampleItem[system.id]];
  return item ? planImageFor(system, item) : planSystemImages[system.id];
}

export { starRow, planSampleFor, planSystemImages, planRatingCategories, planImageFor };
