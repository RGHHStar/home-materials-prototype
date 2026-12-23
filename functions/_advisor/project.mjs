import catalog from "./catalog.mjs";
import { normalize } from "./recognition.mjs";

// Keep only known categories, never arbitrary text or addresses from earlier messages.
const cities = [
  "Toronto",
  "Montréal",
  "Ottawa",
  "Vancouver",
  "Calgary",
  "Edmonton",
  "Winnipeg",
  "Halifax",
  "Québec",
  "Victoria",
  "Regina",
  "Saskatoon",
  "Hamilton",
  "Mississauga",
  "Waterloo",
  "Kingston",
  "Fredericton",
  "Charlottetown",
  "Whitehorse",
  "Yellowknife",
  "Iqaluit",
  "St. John’s",
  "多伦多",
  "蒙特利尔",
  "温哥华",
];
const byName = new Map(
  catalog.systems.flatMap((s) =>
    s.items.map((i) => [i.en, { ...i, system: s.id }]),
  ),
);
const installed = new Map(
  catalog.insulation.map((i) => [normalize(i.en.name), i]),
);
export function projectContext(question, history) {
  const prompts = (Array.isArray(history) ? history : [])
    .filter((m) => m?.role === "user" && typeof m.content === "string")
    .slice(-5)
    .map((m) => m.content.slice(0, 1500));
  let project = {};
  for (const prompt of [...prompts, question]) {
    const q = normalize(prompt);
    if (
      /\b(new project|different house|start over|nouveau projet|autre maison)\b|新项目|重新开始/.test(
        q,
      )
    )
      project = {};
    const city = cities
      .filter(
        (c) =>
          (" " + q + " ").includes(" " + normalize(c) + " ") ||
          (/[\u3400-\u9fff]/.test(c) && q.includes(c)),
      )
      .sort(
        (a, b) => q.lastIndexOf(normalize(b)) - q.lastIndexOf(normalize(a)),
      )[0];
    if (city) project.city = city;
    if (
      /\b(limited|tight|small|low|modest|strict|shoestring) budget\b|\bbudget (is limited|limite|serre|restreint)\b|on a budget|预算有限/.test(
        q,
      )
    )
      project.budget = "limited";
    if (
      /flexible budget|budget is flexible|budget flexible|no budget limit|budget is not (limited|a concern)|预算充足/.test(
        q,
      )
    )
      project.budget = "flexible";
    if (
      /cold (canadian )?(winter|climate)|hiver froid|climat froid|寒冷/.test(q)
    )
      project.climate = "cold winters";
    if (/warm climate|hot climate|climat chaud|炎热/.test(q))
      project.climate = "warm";
    if (
      /building a (new )?(house|home)|new build|construction neuve|新建/.test(q)
    )
      project.purpose = "new construction";
    if (/renovat|retrofit|remodel|翻新/.test(q)) project.purpose = "renovation";
  }
  return project;
}
// Use the same per-inch ranges as the plan cards. Do not mix them with
// the identification guide's broader product ranges.
function overlap(items) {
  if (items.length !== 2 || !items.every((i) => i.system === "insulation"))
    return false;
  const ranges = items.map((i) =>
    i.descriptionEn.match(/\bR-([\d.]+)\s+to\s+R-([\d.]+)\s+per inch/i),
  );
  return (
    ranges.every(Boolean) &&
    Math.max(...ranges.map((r) => Number(r[1]))) <=
      Math.min(...ranges.map((r) => Number(r[2])))
  );
}
export function thermalNote(lang) {
  return lang === "fr"
    ? "Les plages de résistance thermique par pouce se chevauchent. Comparez les devis à résistance thermique totale égale, en tenant compte de l’épaisseur disponible et de la pose."
    : "The R-value ranges per inch overlap. Compare installed quotes at the same target total R-value and check available thickness and installation requirements.";
}
const valueQuestion = (q) =>
  /\b(worth|pay more|extra|upgrade|payback|vaut|rentable|surcout|valent)\b|值得|划算/.test(
    q,
  );
export const asksPrice = (q) =>
  /\b(how much|price|prices|cost|costs|cheaper|cheapest|budget|prix|cout|combien|affordable)\b|多少钱|价格|预算/.test(
    normalize(q),
  );
export function advicePlan(question, history, resolved) {
  const q = normalize(question),
    project = projectContext(question, history);
  const value = valueQuestion(q);
  const general =
    !resolved.materials.length &&
    !resolved.systems.length &&
    !["design", "assessment"].includes(resolved.recognized.intent) &&
    /\b((building|build|renovating) (a |my |our )?(new )?(house|home)|home construction|house|home|maison|new build|building materials|house materials|construction materials|materiaux de construction|construis une maison|maison neuve)\b|建房|盖房|建材/.test(
      q,
    ) &&
    (resolved.recognized.intent === "recommend" ||
      asksPrice(q) ||
      /\b(materials|options|materiaux)\b/.test(q));
  let names = resolved.materials;
  if (general)
    names = [
      "Cellulose",
      "Fibreglass",
      "Double-Pane Windows",
      "Triple-Pane Windows",
    ];
  else if (
    (value || asksPrice(q)) &&
    resolved.followUp &&
    resolved.group?.length === 2
  )
    names = resolved.group;
  if (
    !names.length &&
    resolved.systems.length === 1 &&
    resolved.systems[0] === "windows" &&
    (value || asksPrice(q))
  )
    names = ["Double-Pane Windows", "Triple-Pane Windows"];
  const pricing =
    !!resolved.windowCount ||
    value ||
    asksPrice(q) ||
    (general && project.budget === "limited");
  const options = names.map((n) => byName.get(n)).filter(Boolean);
  const comparable =
    options.length === 2 &&
    options[0].system === options[1].system &&
    options[0].purchase.per[0] === options[1].purchase.per[0] &&
    options.every((i) => !installed.has(normalize(i.en)));
  const [low, high] = comparable
    ? [...options].sort((a, b) => a.purchase.cents - b.purchase.cents)
    : [];
  const difference = low && high.purchase.cents - low.purchase.cents;
  const premium = difference
    ? {
        base: low.en,
        upgrade: high.en,
        unit: low.purchase.per[0],
        extraCents: difference,
        percent: Math.round((1000 * difference) / low.purchase.cents) / 10,
      }
    : null;
  return {
    project,
    general,
    pricing,
    value,
    names,
    options,
    premium,
    windowCount: resolved.windowCount,
    overlap: overlap(options),
  };
}
export function pricingText(plan, lang) {
  if (!plan.pricing || !plan.options.length) return "";
  const fr = lang === "fr";
  const lines = plan.options.map((i) => {
    const detail = installed.get(normalize(i.en));
    const label = detail
      ? detail[lang].cost + (fr ? " (pose comprise)" : " (installed)")
      : fr
        ? i.priceFr
        : i.priceEn;
    return i[lang] + " — " + label;
  });
  if (plan.premium) {
    const { extraCents, percent, upgrade, base } = plan.premium;
    const fmt = (n) => n.toLocaleString(fr ? "fr-CA" : "en-CA");
    const delta = fr
      ? fmt(extraCents / 100) + " $ CA (" + fmt(percent) + " %)"
      : "CAD $" + fmt(extraCents / 100) + " (" + fmt(percent) + "%)";
    if (plan.windowCount) {
      const total = fmt((extraCents * plan.windowCount) / 100);
      lines.unshift(
        fr
          ? "Supplément estimé pour " +
              plan.windowCount +
              " fenêtres identiques, hors pose — " +
              total +
              " $ CA"
          : "Estimated extra for " +
              plan.windowCount +
              " identical windows before installation — CAD $" +
              total,
      );
    }
    lines.push(
      byName.get(upgrade)[lang] +
        " vs " +
        byName.get(base)[lang] +
        " — +" +
        delta,
    );
  }
  return (
    (fr
      ? "Repères EverDwell, hors devis local"
      : "EverDwell estimates, not local quotes") +
    "\n" +
    lines.join("\n")
  );
}
export function projectGuide(plan, lang) {
  const fr = lang === "fr",
    city = plan.project.city;
  const place = city ? (fr ? "À " : "In ") + city + ", " : "";
  if (plan.general)
    return (
      place +
      (fr
        ? "comparez les devis de pose de la cellulose et de la fibre de verre à résistance thermique égale. Pour les fenêtres, partez du double vitrage et demandez le supplément pour le triple vitrage. Quelle partie de la maison voulez-vous chiffrer en premier ?"
        : "compare installed bids for cellulose and fibreglass at the same target R-value. Start with double-pane windows as a baseline and request the extra cost for triple glazing. Which part of the house would you like to price first?")
    );
  if (
    plan.value &&
    plan.names.length === 2 &&
    plan.premium &&
    plan.options.every((i) => i.system === "windows") &&
    plan.premium.upgrade === "Triple-Pane Windows" &&
    plan.premium.base === "Double-Pane Windows"
  ) {
    const tight = plan.project.budget === "limited";
    const start = fr
      ? tight
        ? "je garderais le double vitrage comme point de départ vu votre budget. "
        : "le triple vitrage mérite une comparaison si le confort en hiver est prioritaire. "
      : tight
        ? "I’d start with double glazing given your limited budget. "
        : "I’d consider triple glazing if winter comfort is a priority. ";
    const next = fr
      ? "Le triple vitrage réduit davantage les transferts de chaleur. Comparez les performances de la fenêtre complète et les devis de pose avant de payer le supplément. Le délai de récupération reste inconnu. Combien de fenêtres prévoyez-vous ?"
      : "Triple glazing reduces heat transfer further. Compare whole-window performance and installed bids before paying the premium. The catalogue alone cannot establish a payback period. How many windows are you planning to install?";
    return (
      place + (!place ? start[0].toUpperCase() + start.slice(1) : start) + next
    );
  }
  return "";
}

// Build relative comparisons from matching catalogue units. Keep the actual
// prices in pricingText(), outside the generative model.
export function pricingEvidence(plan, lang) {
  const comparisons = [];
  for (let index = 0; index < plan.options.length; index++) {
    const a = plan.options[index];
    for (const b of plan.options.slice(index + 1)) {
      if (a.system !== b.system) continue;
      const first = installed.get(normalize(a.en))?.installedCentsPerSqFt;
      const second = installed.get(normalize(b.en))?.installedCentsPerSqFt;
      if (first && second) {
        const overlap =
          Math.max(first[0], second[0]) <= Math.min(first[1], second[1]);
        comparisons.push(
          a[lang] +
            " / " +
            b[lang] +
            (overlap
              ? ": installed ranges overlap. Compare bids at the same target R-value."
              : ": compare installed bids for the same area."),
        );
      } else if (
        !first &&
        !second &&
        a.purchase.per[0] === b.purchase.per[0] &&
        a.purchase.cents !== b.purchase.cents
      ) {
        const [base, upgrade] =
          a.purchase.cents < b.purchase.cents ? [a, b] : [b, a];
        comparisons.push(
          base[lang] +
            " has a lower reference purchase cost than " +
            upgrade[lang] +
            " for the same unit. No payback data.",
        );
      }
    }
  }
  if (comparisons.length) return comparisons.join(" ");
  if (plan.pricing)
    return "The site displays its own estimates. Do not compare unlike units.";
}
