/* Article content and chart data are deliberately separate from the planning catalogue.
   Data sources and qualifications are visible beside each chart and in the references. */
const housingLearningSources = {
  "energy": "https://energy-information.canada.ca/en/energy-facts/energy-efficiency",
  "envelope": "https://natural-resources.canada.ca/energy-efficiency/home-energy-efficiency/keeping-heat-section-2-your-house-works",
  "trial": "https://doi.org/10.1136/bmj.39070.573032.80",
  "health": "https://www.who.int/publications/i/item/9789241550376",
  "materials": "https://doi.org/10.1038/s41467-023-40302-0",
  "climate": "https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-9/",
  "lca": "https://publications.gc.ca/site/fra/9.908801/publication.html",
  "embodied": "https://www.tbs-sct.canada.ca/pol/doc-eng.aspx?id=32814"
};

function housingSource(key, label) {
  return `<a href="${housingLearningSources[key]}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

const housingLearningCopy = {
  "en": {
    "eyebrow": "Learning / Sustainable housing",
    "title": "Why is sustainable housing important?",
    "deck": "Sustainable housing uses materials, energy and design to support health, comfort and affordability over the life of a home.",
    "meta": "EverDwell editorial · 7 September 2026 · 6-minute read",
    "introduction": "<p>A home is not sustainable because it contains one product labelled “green.” Its performance emerges from a system: walls and windows influence heating demand; insulation and air sealing affect comfort and moisture; structural and finish materials shape repair and replacement. <a href=\"https://natural-resources.canada.ca/energy-efficiency/home-energy-efficiency/keeping-heat-section-2-your-house-works\" target=\"_blank\" rel=\"noopener noreferrer\">[2]</a> <a href=\"https://www.who.int/publications/i/item/9789241550376\" target=\"_blank\" rel=\"noopener noreferrer\">[3]</a> <a href=\"https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-9/\" target=\"_blank\" rel=\"noopener noreferrer\">[6]</a></p><p>Sustainable housing brings energy, health, material use, durability and affordability into the same decision. Meaningful comparisons must consider the job a product performs, how long it lasts and how it interacts with the home.</p>",
    "energyTitle": "Energy efficiency begins with material performance",
    "energyText": "<p>In Canada, space and water heating accounted for 79% of residential energy consumption in 2023. This is an energy-use statistic, not a carbon-emissions share, but it shows why the building envelope matters. Insulation slows heat transfer, air barriers reduce leakage, and windows connect thermal performance with daylight and ventilation. Together, the envelope influences how much energy a home needs for comfort. <a href=\"https://energy-information.canada.ca/en/energy-facts/energy-efficiency\" target=\"_blank\" rel=\"noopener noreferrer\">[1]</a> <a href=\"https://natural-resources.canada.ca/energy-efficiency/home-energy-efficiency/keeping-heat-section-2-your-house-works\" target=\"_blank\" rel=\"noopener noreferrer\">[2]</a></p>",
    "energyAfter": "<p>Lower demand can reduce purchased energy, but no material guarantees a particular saving. Climate, installation, equipment and household behaviour affect the result. Low-cost insulation that performs poorly after moisture damage may be less economical than a better-suited product.</p>",
    "energyChartTitle": "Where does home energy go?",
    "energyChartSub": "Canada · Residential energy consumption · 2023",
    "heating": "Space and water heating",
    "other": "All other uses",
    "heatingNote": "Warm rooms and hot water",
    "otherNote": "Appliances, lighting and cooling",
    "energyAlt": "Space and water heating: 79% of Canadian residential energy use. Other uses: 21%.",
    "energyCaption": "Figure 1. <a href=\"https://energy-information.canada.ca/en/energy-facts/energy-efficiency\" target=\"_blank\" rel=\"noopener noreferrer\">Canadian Centre for Energy Information, Energy Fact Book, Spring 2026</a>. Other uses = 100% − 79%. This is energy use, not the share of carbon emissions.",
    "healthTitle": "Healthy housing requires a balanced envelope",
    "healthText": "<p>Energy efficiency and health can improve together. The World Health Organization’s housing guidelines connect indoor temperature, air quality and other housing conditions with health and quality of life. <a href=\"https://www.who.int/publications/i/item/9789241550376\" target=\"_blank\" rel=\"noopener noreferrer\">[3]</a> A New Zealand cluster-randomised trial involving 1,350 households gives more specific evidence: homes receiving an insulation package used less energy and had slightly warmer winter bedrooms than comparison homes. <a href=\"https://pubmed.ncbi.nlm.nih.gov/17324975/\" target=\"_blank\" rel=\"noopener noreferrer\">[4]</a></p>",
    "trialChartTitle": "Less energy. Warmer bedrooms.",
    "trialChartSub": "New Zealand insulation trial · Published 2007",
    "trialControl": "Uninsulated comparison homes",
    "trialInsulated": "Homes receiving insulation",
    "trialAxis": "Relative household energy use · Comparison group = 100",
    "trialCallout": "+0.5°C",
    "trialCalloutLabel": "winter bedroom temperature",
    "trialAlt": "Comparison homes: energy index 100. Insulated homes: adjusted energy index 81, with a 95% confidence interval of 72 to 91. Winter bedrooms were 0.5 degrees Celsius warmer.",
    "trialCaption": "Figure 2. <a href=\"https://doi.org/10.1136/bmj.39070.573032.80\" target=\"_blank\" rel=\"noopener noreferrer\">Howden-Chapman and colleagues, BMJ (2007)</a>. Energy use is adjusted for baseline usage; the interval is 72–91. These are study results, not guaranteed savings for another home.",
    "healthAfter": "<p>The trial shows that envelope improvements can produce co-benefits, but its effect size should not be transferred directly to Canadian homes. It involved low-income New Zealand communities and uninsulated homes where at least one resident had respiratory symptoms or a history of them. It also tested a package rather than every insulation product. Airtightness needs ventilation and moisture control. Holding heat inside while allowing pollutants or humidity to accumulate would exchange one problem for another. <a href=\"https://natural-resources.canada.ca/energy-efficiency/home-energy-efficiency/keeping-heat-section-2-your-house-works\" target=\"_blank\" rel=\"noopener noreferrer\">[2]</a></p>",
    "materialsTitle": "Material impacts continue beyond the utility bill",
    "materialsText": "<p>A home’s environmental impact begins before occupancy. Concrete, timber, glass, insulation and finishes require raw materials, manufacturing and transport. Maintenance, replacement and disposal add further impacts. Under the scenarios modelled in a global concrete study, the amount used, structural design and service life all affected future demand and emissions. Durability alone does not prove that a product has the lowest footprint. <a href=\"https://doi.org/10.1038/s41467-023-40302-0\" target=\"_blank\" rel=\"noopener noreferrer\">[5]</a></p><p>The same reasoning applies to everyday choices. A floor should be judged by the quantity required, expected life, repairability and suitability for moisture and wear. Insulation should be compared at the same thermal performance. A window with higher manufacturing impacts may still reduce whole-life impacts if it delivers sufficient energy savings for long enough; the result depends on climate, orientation, installation and the local energy supply.</p><p>Canada’s whole-building life-cycle guidance aims to make these comparisons more consistent by aligning boundaries, material quantities and assumptions. <a href=\"https://publications.gc.ca/site/fra/9.908801/publication.html\" target=\"_blank\" rel=\"noopener noreferrer\">[7]</a> Environmental Product Declarations can disclose a product’s modelled impacts, and Canada’s federal embodied-carbon standard uses EPDs or project life-cycle assessment to document certain structural materials. <a href=\"https://www.tbs-sct.canada.ca/pol/doc-eng.aspx?id=32814\" target=\"_blank\" rel=\"noopener noreferrer\">[8]</a> An EPD is evidence, not a green award. Two products should be compared only when they provide equivalent service and their data cover compatible life-cycle stages.</p>",
    "futureTitle": "Affordability and access are part of sustainability",
    "futureText": "<p>Long-term performance changes the meaning of cost. Purchase price matters, but so do energy bills, maintenance, repair and replacement. Some improvements may lower operating costs; others may be worthwhile mainly because they improve comfort, resilience or health. Claims that every upgrade “pays for itself” hide differences in climate, financing, energy prices and the condition of the home.</p><p>Costs and benefits may also fall on different people. Tenants may pay energy bills without controlling upgrades; owners may pay for work while occupants receive the comfort benefit. Sustainable housing therefore includes access and distribution. The WHO and IPCC connect better housing with health, well-being and climate resilience while recognising that solutions must fit local conditions. <a href=\"https://www.who.int/publications/i/item/9789241550376\" target=\"_blank\" rel=\"noopener noreferrer\">[3]</a> <a href=\"https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-9/\" target=\"_blank\" rel=\"noopener noreferrer\">[6]</a></p>",
    "conclusionTitle": "What the evidence supports, and what it implies",
    "conclusion": "<p>The evidence directly supports several conclusions: envelope performance can reduce heating demand; housing conditions affect health; material quantity and service life influence environmental impacts; and fair comparisons require consistent functions and life-cycle boundaries. It does not identify one universally sustainable material or predict the outcome of a particular renovation.</p><p>A broader conclusion follows from combining these findings. The most sustainable choice is the material-and-design solution that meets the home’s safety, health and performance needs with the lowest credible whole-life burden at a cost people can carry. This is an evidence-based synthesis rather than a result reported by one source. Better local product data, realistic service-life estimates and clearer evidence about maintenance and occupant behaviour are still needed. Sustainable housing is important because it makes those relationships visible before a short-term choice becomes a decades-long consequence.</p>",
    "sourcesTitle": "Sources & further reading",
    "sourceLabels": [
      [
        "energy",
        "Canadian Centre for Energy Information (2026). Energy Fact Book, Spring 2026: Energy efficiency.",
        "Canadian data for Figure 1."
      ],
      [
        "envelope",
        "Natural Resources Canada. Keeping the Heat In: How your house works.",
        "Heat flow, the building envelope, moisture and ventilation."
      ],
      [
        "health",
        "World Health Organization (2018). WHO Housing and health guidelines.",
        "Evidence-based guidance on housing conditions and health."
      ],
      [
        "trial",
        "Howden-Chapman et al. (2007). Effect of insulating existing houses on health inequality. BMJ, 334, 460.",
        "Cluster-randomised community study; Figure 2 uses reported adjusted results."
      ],
      [
        "materials",
        "Olsson, Miller & Alexander (2023). Near-term pathways for decarbonizing global concrete production. Nature Communications, 14, 4574.",
        "Material efficiency, structural design and service-life modelling."
      ],
      [
        "climate",
        "IPCC (2022). Climate Change 2022: Mitigation of Climate Change, Chapter 9: Buildings.",
        "Long-term building decisions, well-being and climate mitigation."
      ],
      [
        "lca",
        "National Research Council Canada (2022). National guidelines for whole-building life cycle assessment.",
        "Consistent scope, quantities and assumptions for building life-cycle comparisons."
      ],
      [
        "embodied",
        "Treasury Board of Canada Secretariat. Standard on Embodied Carbon in Construction.",
        "Canadian federal requirements for verified embodied-carbon disclosure."
      ]
    ],
    "methods": "About this article: an educational synthesis of the sources above, not a new experiment or a home-specific assessment. Charts are redrawn from published data. Examples illustrate the reasoning; outcomes depend on the home and local conditions.",
    "back": "Back to home"
  },
  "fr": {
    "eyebrow": "Articles / Habitation durable",
    "title": "Pourquoi miser sur l’habitation durable?",
    "deck": "Bien choisir les matériaux, l’énergie et la conception, c’est favoriser la santé, le confort et l’abordabilité pendant toute la vie d’une habitation.",
    "meta": "Rédaction EverDwell · 7 septembre 2026 · Lecture de 7 minutes",
    "introduction": "<p>Une habitation n’est pas durable simplement parce qu’elle contient un produit étiqueté « vert ». Tout se tient : les murs et les fenêtres influencent les besoins de chauffage; l’isolation et l’étanchéité à l’air agissent sur le confort et l’humidité; les matériaux de structure et de finition déterminent les besoins de réparation et de remplacement. <a href=\"https://natural-resources.canada.ca/energy-efficiency/home-energy-efficiency/keeping-heat-section-2-your-house-works\" target=\"_blank\" rel=\"noopener noreferrer\">[2]</a> <a href=\"https://www.who.int/publications/i/item/9789241550376\" target=\"_blank\" rel=\"noopener noreferrer\">[3]</a> <a href=\"https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-9/\" target=\"_blank\" rel=\"noopener noreferrer\">[6]</a></p><p>L’habitation durable tient compte à la fois de l’énergie, de la santé, des matériaux, de la durabilité et de l’abordabilité. Pour bien comparer, il faut considérer la fonction d’un produit, sa durée de vie utile et ses interactions avec le reste de l’habitation.</p>",
    "energyTitle": "Économiser l’énergie, d’abord par l’enveloppe du bâtiment",
    "energyText": "<p>Au Canada, le chauffage des locaux et de l’eau représentait 79 % de la consommation énergétique résidentielle en 2023. Cette statistique porte sur l’énergie consommée, et non sur la part des émissions de carbone, mais elle montre l’importance de l’enveloppe du bâtiment. L’isolation ralentit les transferts de chaleur, les pare-air réduisent les fuites et les fenêtres jouent sur la chaleur, la lumière naturelle et la ventilation. Ensemble, les éléments de l’enveloppe influent sur la quantité d’énergie nécessaire au confort. <a href=\"https://energy-information.canada.ca/en/energy-facts/energy-efficiency\" target=\"_blank\" rel=\"noopener noreferrer\">[1]</a> <a href=\"https://natural-resources.canada.ca/energy-efficiency/home-energy-efficiency/keeping-heat-section-2-your-house-works\" target=\"_blank\" rel=\"noopener noreferrer\">[2]</a></p>",
    "energyAfter": "<p>Quand les besoins diminuent, on peut acheter moins d’énergie, mais aucun matériau ne garantit une économie précise. Le climat, la pose, les équipements et les habitudes du ménage influent sur le résultat. Un isolant peu coûteux dont la performance se dégrade sous l’effet de l’humidité peut être moins économique qu’un produit mieux adapté.</p>",
    "energyChartTitle": "À quoi sert l’énergie dans nos habitations?",
    "energyChartSub": "Canada · Consommation énergétique résidentielle · 2023",
    "heating": "Chauffage des locaux et de l’eau",
    "other": "Autres usages",
    "heatingNote": "Le confort des pièces et l’eau chaude",
    "otherNote": "Appareils, éclairage et climatisation",
    "energyAlt": "Chauffage des locaux et de l’eau : 79 % de l’énergie résidentielle au Canada. Autres usages : 21 %.",
    "energyCaption": "Figure 1. <a href=\"https://energy-information.canada.ca/en/energy-facts/energy-efficiency\" target=\"_blank\" rel=\"noopener noreferrer\">Centre canadien d’information sur l’énergie, Cahier d’information sur l’énergie, printemps 2026</a>. Autres usages = 100 % − 79 %. Il s’agit d’énergie consommée, et non de la part des émissions de carbone.",
    "healthTitle": "Une habitation saine : isoler, mais aussi ventiler",
    "healthText": "<p>On peut améliorer à la fois l’efficacité énergétique et la santé. Les lignes directrices de l’Organisation mondiale de la Santé sur le logement établissent un lien entre la température intérieure, la qualité de l’air et d’autres conditions de logement, d’une part, et la santé et la qualité de vie, d’autre part. <a href=\"https://www.who.int/publications/i/item/9789241550376\" target=\"_blank\" rel=\"noopener noreferrer\">[3]</a> Un essai néo-zélandais randomisé par grappes, portant sur 1 350 ménages, apporte des données plus précises : les logements ayant bénéficié d’un ensemble de travaux d’isolation consommaient moins d’énergie et leurs chambres étaient légèrement plus chaudes en hiver que celles des logements témoins. <a href=\"https://pubmed.ncbi.nlm.nih.gov/17324975/\" target=\"_blank\" rel=\"noopener noreferrer\">[4]</a></p>",
    "trialChartTitle": "Moins d’énergie, des chambres plus chaudes",
    "trialChartSub": "Étude sur l’isolation en Nouvelle-Zélande · Publication en 2007",
    "trialControl": "Logements témoins non isolés",
    "trialInsulated": "Logements ayant reçu une isolation",
    "trialAxis": "Consommation énergétique relative · Groupe témoin = 100",
    "trialCallout": "+0,5 °C",
    "trialCalloutLabel": "température des chambres en hiver",
    "trialAlt": "Logements témoins : indice énergétique 100. Logements isolés : indice ajusté 81, avec un intervalle de confiance à 95 % de 72 à 91. Les chambres étaient plus chaudes de 0,5 degré Celsius en hiver.",
    "trialCaption": "Figure 2. <a href=\"https://doi.org/10.1136/bmj.39070.573032.80\" target=\"_blank\" rel=\"noopener noreferrer\">Howden-Chapman et ses collègues, BMJ (2007)</a>. La consommation énergétique est ajustée selon l’usage initial; l’intervalle est de 72 à 91. Il s’agit de résultats d’étude, et non d’économies garanties pour un autre logement.",
    "healthAfter": "<p>L’essai montre que l’amélioration de l’enveloppe peut apporter plusieurs bénéfices, mais on ne peut pas transposer directement l’ampleur de ses effets aux habitations canadiennes. Il concernait des collectivités néo-zélandaises à faible revenu et des logements non isolés où au moins un occupant présentait des symptômes respiratoires ou en avait déjà présenté. Il évaluait également un ensemble de travaux, et non chaque produit isolant. L’étanchéité à l’air doit s’accompagner d’une ventilation et d’une maîtrise de l’humidité. Retenir la chaleur tout en laissant s’accumuler les polluants ou l’humidité ne ferait que remplacer un problème par un autre. <a href=\"https://natural-resources.canada.ca/energy-efficiency/home-energy-efficiency/keeping-heat-section-2-your-house-works\" target=\"_blank\" rel=\"noopener noreferrer\">[2]</a></p>",
    "materialsTitle": "Matériaux : regarder au-delà de la facture d’énergie",
    "materialsText": "<p>Une habitation a un impact sur l’environnement avant même qu’on y emménage. Il faut extraire les matières premières, puis fabriquer et transporter le béton, le bois, le verre, les isolants et les produits de finition. L’entretien, le remplacement et l’élimination s’ajoutent ensuite. Dans les scénarios modélisés par une étude mondiale sur le béton, les quantités utilisées, la conception des structures et leur durée de vie utile influençaient toutes la demande et les émissions futures. Qu’un produit dure longtemps ne prouve pas, à lui seul, qu’il a l’empreinte la plus faible. <a href=\"https://doi.org/10.1038/s41467-023-40302-0\" target=\"_blank\" rel=\"noopener noreferrer\">[5]</a></p><p>Le même raisonnement vaut pour les choix de tous les jours. On évalue un revêtement de sol selon la quantité nécessaire, sa durée de vie prévue, sa réparabilité et son adaptation à l’humidité et à l’usure. On compare les isolants à performance thermique égale. Une fenêtre dont la fabrication a davantage d’impacts peut néanmoins réduire les impacts sur l’ensemble du cycle de vie si elle permet des économies d’énergie suffisantes pendant assez longtemps; le résultat dépend du climat, de l’orientation, de la pose et de l’approvisionnement énergétique local.</p><p>Les lignes directrices canadiennes sur l’analyse du cycle de vie des bâtiments visent à rendre ces comparaisons plus cohérentes en harmonisant les limites du système, les quantités de matériaux et les hypothèses. <a href=\"https://publications.gc.ca/site/fra/9.908801/publication.html\" target=\"_blank\" rel=\"noopener noreferrer\">[7]</a> Les déclarations environnementales de produits peuvent présenter les impacts modélisés d’un produit, et la norme fédérale canadienne sur le carbone intrinsèque utilise ces déclarations ou une analyse du cycle de vie du projet pour documenter certains matériaux de structure. <a href=\"https://www.tbs-sct.canada.ca/pol/doc-eng.aspx?id=32814\" target=\"_blank\" rel=\"noopener noreferrer\">[8]</a> Une déclaration environnementale de produit est une source d’information, et non un écolabel. Deux produits ne devraient être comparés que s’ils rendent un service équivalent et si leurs données couvrent des étapes compatibles du cycle de vie.</p>",
    "futureTitle": "Une habitation durable doit aussi être abordable",
    "futureText": "<p>À long terme, les coûts ne se calculent plus de la même façon. Le prix d’achat compte, mais les factures d’énergie, l’entretien, les réparations et le remplacement comptent aussi. Certaines améliorations peuvent réduire les dépenses de fonctionnement; d’autres peuvent être utiles surtout parce qu’elles améliorent le confort, la résilience ou la santé. Dire que toute amélioration « s’autofinance » fait oublier les différences de climat, de financement, de prix de l’énergie et d’état du logement.</p><p>Ceux qui paient ne sont pas toujours ceux qui en profitent. Les locataires peuvent payer les factures d’énergie sans décider des améliorations; les propriétaires peuvent financer les travaux tandis que les occupants bénéficient d’un meilleur confort. L’habitation durable soulève donc aussi des questions d’accès et de répartition. L’OMS et le GIEC associent un meilleur logement à la santé, au bien-être et à la résilience climatique, tout en reconnaissant que les solutions doivent être adaptées aux conditions locales. <a href=\"https://www.who.int/publications/i/item/9789241550376\" target=\"_blank\" rel=\"noopener noreferrer\">[3]</a> <a href=\"https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-9/\" target=\"_blank\" rel=\"noopener noreferrer\">[6]</a></p>",
    "conclusionTitle": "Ce que l’on sait et ce que l’on peut en conclure",
    "conclusion": "<p>Les données appuient directement plusieurs conclusions : la performance de l’enveloppe peut réduire les besoins de chauffage; les conditions de logement influencent la santé; la quantité de matériaux et leur durée de vie utile influencent les impacts environnementaux; et une comparaison équitable exige une même fonction et les mêmes limites de cycle de vie. Elles ne désignent pas de matériau écologique en toutes circonstances et ne prédisent pas le résultat d’une rénovation particulière.</p><p>Mis ensemble, ces constats mènent à une conclusion plus générale. Le choix le plus écologique est la combinaison de matériaux et de conception qui répond aux besoins de sécurité, de santé et de performance de l’habitation, qui a le plus faible impact crédible sur l’ensemble du cycle de vie et dont le coût reste à la portée des gens. Il s’agit d’une synthèse fondée sur les données, et non d’un résultat rapporté par une seule source. De meilleures données locales sur les produits, des estimations réalistes de leur durée de vie utile et des connaissances plus précises sur l’entretien et le comportement des occupants restent nécessaires. Miser sur l’habitation durable, c’est voir ces liens avant qu’un choix à court terme n’ait des conséquences pendant des décennies.</p>",
    "sourcesTitle": "Sources et lectures complémentaires",
    "sourceLabels": [
      [
        "energy",
        "Centre canadien d’information sur l’énergie (2026). Cahier d’information sur l’énergie, printemps 2026 : efficacité énergétique.",
        "Données canadiennes utilisées pour la figure 1."
      ],
      [
        "envelope",
        "Ressources naturelles Canada. Emprisonnons la chaleur : le fonctionnement de votre maison.",
        "Transferts de chaleur, enveloppe du bâtiment, humidité et ventilation."
      ],
      [
        "health",
        "Organisation mondiale de la Santé (2018). Lignes directrices relatives au logement et à la santé.",
        "Recommandations fondées sur les données probantes."
      ],
      [
        "trial",
        "Howden-Chapman et ses collègues (2007). Effets de l’isolation des logements existants sur les inégalités de santé. BMJ, 334, 460.",
        "Étude communautaire randomisée par grappes; la figure 2 utilise les résultats ajustés publiés."
      ],
      [
        "materials",
        "Olsson, Miller et Alexander (2023). Voies de décarbonation à court terme de la production mondiale de béton. Nature Communications, 14, 4574.",
        "Efficacité matérielle, conception des structures et modélisation de la durée de vie utile."
      ],
      [
        "climate",
        "GIEC (2022). Changement climatique 2022 : atténuation du changement climatique, chapitre 9 : bâtiments.",
        "Choix à long terme, bien-être et atténuation."
      ],
      [
        "lca",
        "Conseil national de recherches du Canada (2022). Lignes directrices nationales en matière d’analyse du cycle de vie de l’ensemble du bâtiment.",
        "Cohérence des limites du système, des quantités et des hypothèses pour comparer les cycles de vie des bâtiments."
      ],
      [
        "embodied",
        "Secrétariat du Conseil du Trésor du Canada. Norme sur le carbone intrinsèque en construction.",
        "Exigences fédérales canadiennes de divulgation vérifiée du carbone intrinsèque."
      ]
    ],
    "methods": "À propos de cet article : il s’agit d’une synthèse éducative des sources ci-dessus, et non d’une nouvelle expérience ni de l’évaluation d’une habitation particulière. Graphiques réalisés à partir des données publiées. Les exemples illustrent le raisonnement; les résultats dépendent du logement et du contexte local. Les liens donnent accès aux publications originales, dont certaines sont en anglais.",
    "back": "Retour à l’accueil"
  }
};

function housingEnergyChart(c, lang) {
  return researchFigure('01', c.energyChartTitle, c.energyChartSub, lang === 'fr' ? 'energyFr' : 'energy', `${c.energyCaption}`);
}

function housingTrialChart(c, lang) {
  return researchFigure('02', c.trialChartTitle, c.trialChartSub, lang === 'fr' ? 'trialFr' : 'trial', `${c.trialCaption}`,
    c.trialAxis, `<div class="rf-temp"><b>${c.trialCallout}</b> ${c.trialCalloutLabel}</div>`);
}

function renderSustainableHousingArticle(lang) {
  const c = EverDwellI18n.pick(housingLearningCopy.en, housingLearningCopy.fr);
  const container = document.querySelector('#sustainable-housing-content');
  container.innerHTML = `<header class="learning-story-header"><span class="learning-eyebrow">${c.eyebrow}</span><h1 id="sustainable-housing-title">${c.title}</h1><p class="learning-deck">${c.deck}</p><p class="learning-meta">${c.meta}</p></header>
    <div class="learning-prose">${c.introduction}
      <section><h2>${c.energyTitle}</h2>${c.energyText}${housingEnergyChart(c, lang)}${c.energyAfter}</section>
      <section><h2>${c.healthTitle}</h2>${c.healthText}${housingTrialChart(c, lang)}${c.healthAfter}</section>
      <section><h2>${c.materialsTitle}</h2>${c.materialsText}</section>
      <section><h2>${c.futureTitle}</h2>${c.futureText}</section>
      <section><h2>${c.conclusionTitle}</h2>${c.conclusion}</section>
      <section class="learning-sources"><h2>${c.sourcesTitle}</h2><ol>${c.sourceLabels.map(([key, title, note]) => `<li>${housingSource(key, title)}<p>${note}</p></li>`).join('')}</ol><p class="learning-methods">${c.methods}</p></section>
      <button type="button" class="back-link" data-route="home">${c.back}</button>
    </div>`;
}
