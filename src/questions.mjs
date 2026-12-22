import { areaLabel, roundedArea } from "../shared/units.mjs";

const assessmentCategories = {
  profile: { en: { name: "Your home" }, fr: { name: "Votre logement" } },
  energy: {
    en: {
      name: "Heating and energy",
      review:
        "Review heating and cooling controls, equipment age, lighting, and appliance efficiency.",
    },
    fr: {
      name: "Chauffage et énergie",
      review:
        "Examinez les réglages de chauffage et de climatisation, l’âge des appareils, l’éclairage et leur efficacité.",
    },
  },
  envelope: {
    en: {
      name: "Insulation and envelope",
      review:
        "Air sealing, balanced room temperatures, effective insulation, and efficient windows can reduce energy loss.",
    },
    fr: {
      name: "Isolation et enveloppe",
      review:
        "L’étanchéité à l’air, des températures équilibrées, une bonne isolation et des fenêtres efficaces peuvent réduire les pertes d’énergie.",
    },
  },
  materials: {
    en: {
      name: "Building materials",
      review:
        "When renovating, favour durable, low-emission products and consider reuse or recycling at end of life.",
    },
    fr: {
      name: "Matériaux de construction",
      review:
        "En rénovation, privilégiez les produits durables et à faibles émissions, puis pensez au réemploi ou au recyclage en fin de vie.",
    },
  },
  indoor: {
    en: {
      name: "Indoor environment",
      review:
        "Ventilation and early attention to dampness or mould help protect both the home and its occupants.",
    },
    fr: {
      name: "Environnement intérieur",
      review:
        "La ventilation et une intervention rapide en cas d’humidité ou de moisissure protègent la maison et ses occupants.",
    },
  },
  water: {
    en: {
      name: "Water use",
      review:
        "Water-saving fixtures, prompt leak repairs, shorter showers, and full appliance loads can reduce water and energy use.",
    },
    fr: {
      name: "Utilisation de l’eau",
      review:
        "Les appareils économes, la réparation rapide des fuites, les douches plus courtes et les charges pleines réduisent l’eau et l’énergie utilisées.",
    },
  },
  circularity: {
    en: {
      name: "Waste and renewable energy",
      review:
        "Regular recycling, composting, renewable energy, and reuse can lower household waste and resource demand.",
    },
    fr: {
      name: "Déchets et énergie renouvelable",
      review:
        "Le recyclage, le compostage, l’énergie renouvelable et le réemploi réduisent les déchets et la demande en ressources.",
    },
  },
  motivation: {
    en: { name: "Your priorities" },
    fr: { name: "Vos priorités" },
  },
};

const frequencyOptions = (direction) => {
  const scores =
    direction === "lower-is-better" ? [0, 0.5, 1, 1.5, 2] : [2, 1.5, 1, 0.5, 0];
  return [
    ["Never", "Jamais"],
    ["Rarely", "Rarement"],
    ["Sometimes", "Parfois"],
    ["Often", "Souvent"],
    ["Always", "Toujours"],
  ].map((option, index) => [...option, scores[index]]);
};
const interestOptions = [
  ["Not at all interested", "Pas du tout intéressé", null],
  ["Slightly interested", "Peu intéressé", null],
  ["Moderately interested", "Moyennement intéressé", null],
  ["Very interested", "Très intéressé", null],
  ["Extremely interested", "Extrêmement intéressé", null],
];
const assessmentQuestions = [
  {
    id: "home-type",
    category: "profile",
    type: "choice",
    en: "What type of home do you live in?",
    fr: "Dans quel type de logement vivez-vous ?",
    options: [
      ["Detached house", "Maison individuelle", null],
      ["Townhouse / Semi-detached", "Maison en rangée / jumelée", null],
      ["Apartment / Condo", "Appartement / copropriété", null],
      ["Other", "Autre", null],
    ],
  },
  {
    id: "home-age",
    category: "profile",
    type: "choice",
    en: "Approximately when was your home built?",
    fr: "Environ quand votre logement a-t-il été construit ?",
    options: [
      ["Before 1980", "Avant 1980", null],
      ["1980–1999", "1980–1999", null],
      ["2000–2019", "2000–2019", null],
      ["2020 or later", "2020 ou après", null],
      ["I’m not sure", "Je ne sais pas", null],
    ],
  },
  {
    id: "home-size",
    category: "profile",
    type: "choice",
    en: "How large is your home?",
    fr: "Quelle est la superficie de votre logement ?",
    options: [
      [
        `Under 1,000 sq. ft. (< ${areaLabel(1000)})`,
        `Moins de 1 000 pi² (< ${areaLabel(1000)})`,
        null,
      ],
      [
        `1,000–2,000 sq. ft. (≈ ${roundedArea(1000)}–${areaLabel(2000)})`,
        `1 000 à 2 000 pi² (≈ ${roundedArea(1000)}–${areaLabel(2000)})`,
        null,
      ],
      [
        `2,000–3,000 sq. ft. (≈ ${roundedArea(2000)}–${areaLabel(3000)})`,
        `2 000 à 3 000 pi² (≈ ${roundedArea(2000)}–${areaLabel(3000)})`,
        null,
      ],
      [
        `Over 3,000 sq. ft. (> ${areaLabel(3000)})`,
        `Plus de 3 000 pi² (> ${areaLabel(3000)})`,
        null,
      ],
      ["I’m not sure", "Je ne sais pas", null],
    ],
  },
  {
    id: "household-size",
    category: "profile",
    type: "choice",
    en: "How many people live in your home?",
    fr: "Combien de personnes vivent dans votre logement ?",
    options: [
      ["1–2", "1 à 2", null],
      ["3–4", "3 à 4", null],
      ["5 or more", "5 ou plus", null],
    ],
  },
  {
    id: "heating-type",
    category: "energy",
    type: "choice",
    en: "What is your main heating system?",
    fr: "Quel est votre principal système de chauffage ?",
    options: [
      ["Natural gas", "Gaz naturel", 2],
      ["Electric heating", "Chauffage électrique", 1],
      ["Heat pump", "Thermopompe", 0],
      ["Other", "Autre", 1],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "cooling-type",
    category: "energy",
    type: "choice",
    en: "What is your main cooling system?",
    fr: "Quel est votre principal système de climatisation ?",
    options: [
      ["Central air conditioning", "Climatisation centrale", 2],
      ["Heat pump", "Thermopompe", 1],
      ["Portable / Window AC", "Climatiseur portatif / de fenêtre", 2],
      ["No cooling system", "Aucun système de climatisation", 0],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "heating-age",
    category: "energy",
    type: "choice",
    en: "How old is your main heating system?",
    fr: "Quel âge a votre principal système de chauffage ?",
    options: [
      ["Under 10 years", "Moins de 10 ans", 0],
      ["10–20 years", "10 à 20 ans", 1],
      ["Over 20 years", "Plus de 20 ans", 2],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "smart-thermostat",
    category: "energy",
    type: "choice",
    en: "Do you use a smart or programmable thermostat?",
    fr: "Utilisez-vous un thermostat intelligent ou programmable ?",
    options: [
      ["Yes", "Oui", 0],
      ["No", "Non", 2],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "setback",
    category: "energy",
    type: "scale",
    en: "Do you reduce heating or cooling when nobody is home?",
    fr: "Réduisez-vous le chauffage ou la climatisation lorsque personne n’est à la maison ?",
    options: frequencyOptions("higher-is-better"),
  },
  {
    id: "lighting",
    category: "energy",
    type: "choice",
    en: "What type of lighting is mainly used in your home?",
    fr: "Quel type d’éclairage utilisez-vous principalement ?",
    options: [
      ["LED", "DEL", 0],
      ["Older bulbs", "Ampoules anciennes", 2],
      ["Mixed", "Mélange", 1],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "efficient-appliances",
    category: "energy",
    type: "scale",
    en: "Do you consider energy efficiency when buying appliances?",
    fr: "Tenez-vous compte de l’efficacité énergétique lors de l’achat d’appareils ?",
    options: frequencyOptions("higher-is-better"),
  },
  {
    id: "wall-insulation",
    category: "envelope",
    type: "choice",
    en: "Do you know what insulation is used in your walls?",
    fr: "Savez-vous quel isolant est utilisé dans vos murs ?",
    options: [
      ["Fibreglass", "Fibre de verre", 1],
      ["Foam", "Mousse", 1],
      ["Other insulation", "Autre isolant", 1],
      ["I’m not sure", "Je ne sais pas", 2],
    ],
  },
  {
    id: "attic-insulation",
    category: "envelope",
    type: "choice",
    en: "Do you know what insulation is used in your attic or roof?",
    fr: "Savez-vous quel isolant est utilisé dans votre grenier ou votre toiture ?",
    options: [
      ["Fibreglass", "Fibre de verre", 1],
      ["Foam / Cellulose", "Mousse / cellulose", 1],
      ["Other insulation", "Autre isolant", 1],
      ["I’m not sure", "Je ne sais pas", 2],
    ],
  },
  {
    id: "insulation-upgrade",
    category: "envelope",
    type: "choice",
    en: "Has your insulation ever been upgraded?",
    fr: "Votre isolation a-t-elle déjà été améliorée ?",
    options: [
      ["Yes", "Oui", 0],
      ["No", "Non", 2],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "uneven-rooms",
    category: "envelope",
    type: "scale",
    en: "Do some rooms feel much colder or hotter than others?",
    fr: "Certaines pièces sont-elles beaucoup plus froides ou plus chaudes que les autres ?",
    options: frequencyOptions("lower-is-better"),
  },
  {
    id: "drafts",
    category: "envelope",
    type: "scale",
    en: "Can you feel drafts around windows or doors?",
    fr: "Sentez-vous des courants d’air autour des fenêtres ou des portes ?",
    options: frequencyOptions("lower-is-better"),
  },
  {
    id: "visible-gaps",
    category: "envelope",
    type: "choice",
    en: "Are there visible gaps around windows or doors?",
    fr: "Y a-t-il des espaces visibles autour des fenêtres ou des portes ?",
    options: [
      ["Yes", "Oui", 2],
      ["A few", "Quelques-uns", 1],
      ["No", "Non", 0],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "window-type",
    category: "envelope",
    type: "choice",
    en: "What type of windows does your home mainly have?",
    fr: "Quel type de fenêtres votre logement possède-t-il principalement ?",
    options: [
      ["Single-pane", "Simple vitrage", 2],
      ["Double-pane", "Double vitrage", 1],
      ["Triple-pane", "Triple vitrage", 0],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "door-seal",
    category: "envelope",
    type: "choice",
    en: "Do your exterior doors seal tightly?",
    fr: "Vos portes extérieures sont-elles bien étanches ?",
    options: [
      ["Yes", "Oui", 0],
      ["Mostly", "En grande partie", 1],
      ["No", "Non", 2],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "exterior-wall",
    category: "materials",
    type: "choice",
    en: "What is your main exterior wall material?",
    fr: "Quel est le principal matériau de vos murs extérieurs ?",
    options: [
      ["Brick / Concrete", "Brique / béton", null],
      ["Wood / Siding", "Bois / revêtement", null],
      ["Other", "Autre", null],
      ["I’m not sure", "Je ne sais pas", null],
    ],
  },
  {
    id: "interior-wall",
    category: "materials",
    type: "choice",
    en: "What is your main interior wall material?",
    fr: "Quel est le principal matériau de vos murs intérieurs ?",
    options: [
      ["Drywall", "Plaques de plâtre", null],
      ["Wood / Plaster", "Bois / plâtre", null],
      ["Other", "Autre", null],
      ["I’m not sure", "Je ne sais pas", null],
    ],
  },
  {
    id: "flooring",
    category: "materials",
    type: "choice",
    en: "What type of flooring is most common in your home?",
    fr: "Quel type de revêtement de sol est le plus courant chez vous ?",
    options: [
      ["Wood", "Bois", null],
      ["Carpet", "Tapis", null],
      ["Vinyl / Laminate", "Vinyle / stratifié", null],
      ["Tile / Concrete", "Carrelage / béton", null],
      ["Mixed", "Mélange", null],
    ],
  },
  {
    id: "eco-renovation",
    category: "materials",
    type: "choice",
    en: "When renovating, do you check whether materials are environmentally friendly?",
    fr: "Lors de rénovations, vérifiez-vous si les matériaux sont écologiques ?",
    options: [
      ["Usually", "Habituellement", 0],
      ["Sometimes", "Parfois", 1],
      ["Rarely / Never", "Rarement / jamais", 2],
      ["I have never renovated", "Je n’ai jamais rénové", null],
    ],
  },
  {
    id: "recyclable-materials",
    category: "materials",
    type: "scale",
    en: "Do you consider whether building materials can be recycled?",
    fr: "Tenez-vous compte de la recyclabilité des matériaux de construction ?",
    options: frequencyOptions("higher-is-better"),
  },
  {
    id: "sustainable-choice",
    category: "materials",
    type: "choice",
    en: "Have you ever chosen a material because it was more sustainable?",
    fr: "Avez-vous déjà choisi un matériau parce qu’il était plus durable ?",
    options: [
      ["Yes", "Oui", 0],
      ["Maybe / Not sure", "Peut-être / je ne sais pas", 1],
      ["No", "Non", 2],
    ],
  },
  {
    id: "low-voc",
    category: "materials",
    type: "choice",
    en: "Do you know whether your paint is low-VOC?",
    fr: "Savez-vous si votre peinture est à faible teneur en COV ?",
    options: [
      ["Yes", "Oui", 0],
      ["No", "Non", 2],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "ventilation-frequency",
    category: "indoor",
    type: "scale",
    en: "How often do you ventilate your home?",
    fr: "À quelle fréquence aérez-vous votre logement ?",
    options: frequencyOptions("higher-is-better"),
  },
  {
    id: "mechanical-ventilation",
    category: "indoor",
    type: "choice",
    en: "Does your home have a mechanical ventilation system?",
    fr: "Votre logement possède-t-il un système de ventilation mécanique ?",
    options: [
      ["Yes", "Oui", 0],
      ["No", "Non", 2],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "dampness",
    category: "indoor",
    type: "scale",
    en: "Have you noticed damp or humid areas in your home?",
    fr: "Avez-vous remarqué des zones humides dans votre logement ?",
    options: frequencyOptions("lower-is-better"),
  },
  {
    id: "mould",
    category: "indoor",
    type: "choice",
    en: "Have you noticed mould or mildew?",
    fr: "Avez-vous remarqué de la moisissure ?",
    options: [
      ["Yes", "Oui", 2],
      ["Maybe", "Peut-être", 1],
      ["No", "Non", 0],
    ],
  },
  {
    id: "saving-showerheads",
    category: "water",
    type: "choice",
    en: "Do you have water-saving showerheads?",
    fr: "Avez-vous des pommes de douche économes en eau ?",
    options: [
      ["Yes", "Oui", 0],
      ["Some", "Quelques-unes", 1],
      ["No", "Non", 2],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "saving-toilets",
    category: "water",
    type: "choice",
    en: "Do you have water-saving toilets?",
    fr: "Avez-vous des toilettes économes en eau ?",
    options: [
      ["Yes", "Oui", 0],
      ["Some", "Certaines", 1],
      ["No", "Non", 2],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "leaking-faucets",
    category: "water",
    type: "choice",
    en: "Do you currently have any leaking faucets?",
    fr: "Avez-vous actuellement des robinets qui fuient ?",
    options: [
      ["Yes", "Oui", 2],
      ["No", "Non", 0],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "shower-length",
    category: "water",
    type: "choice",
    en: "How long is a typical shower in your household?",
    fr: "Quelle est la durée habituelle d’une douche dans votre foyer ?",
    options: [
      ["Under 5 minutes", "Moins de 5 minutes", 0],
      ["5–10 minutes", "5 à 10 minutes", 1],
      ["Over 10 minutes", "Plus de 10 minutes", 2],
      ["It varies", "Cela varie", 1],
    ],
  },
  {
    id: "full-loads",
    category: "water",
    type: "scale",
    en: "Do you only run the dishwasher or washing machine when it is full?",
    fr: "Utilisez-vous le lave-vaisselle ou la laveuse seulement lorsqu’ils sont pleins ?",
    options: frequencyOptions("higher-is-better"),
  },
  {
    id: "recycling",
    category: "circularity",
    type: "scale",
    en: "Does your household regularly recycle?",
    fr: "Votre foyer recycle-t-il régulièrement ?",
    options: frequencyOptions("higher-is-better"),
  },
  {
    id: "compost",
    category: "circularity",
    type: "choice",
    en: "Does your household compost food waste?",
    fr: "Votre foyer composte-t-il les déchets alimentaires ?",
    options: [
      ["Usually", "Habituellement", 0],
      ["Sometimes", "Parfois", 1],
      ["No / Not available", "Non / service non disponible", 2],
    ],
  },
  {
    id: "renewable-energy",
    category: "circularity",
    type: "choice",
    en: "Does your home use renewable energy?",
    fr: "Votre logement utilise-t-il de l’énergie renouvelable ?",
    options: [
      ["Yes", "Oui", 0],
      ["Partly", "En partie", 1],
      ["No", "Non", 2],
      ["I’m not sure", "Je ne sais pas", 1],
    ],
  },
  {
    id: "reuse-items",
    category: "circularity",
    type: "scale",
    en: "When replacing furniture or materials, do you reuse, donate, or recycle old items?",
    fr: "Lorsque vous remplacez des meubles ou des matériaux, réutilisez-vous, donnez-vous ou recyclez-vous les anciens ?",
    options: frequencyOptions("higher-is-better"),
  },
  {
    id: "interest",
    category: "motivation",
    type: "scale",
    en: "How interested are you in improving your home’s sustainability?",
    fr: "Dans quelle mesure souhaitez-vous améliorer la durabilité de votre logement ?",
    options: interestOptions,
  },
];

export { assessmentCategories, assessmentQuestions };
