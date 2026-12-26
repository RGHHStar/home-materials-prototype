// CAD cents and purchase quantities stay in the supplier's unit. Round for display only.
const foot = 0.3048;
const conversions = {
  ft2: [foot ** 2, "m²"],
  ft: [foot, "m"],
  yd3: [(3 * foot) ** 3, "m³"],
};
export function metric(quantity, unit) {
  if (
    !Object.hasOwn(conversions, unit) ||
    !Number.isFinite(quantity) ||
    quantity < 0
  )
    throw RangeError("Invalid measurement");
  return quantity * conversions[unit][0];
}
// Every language writes decimals and thousands its own way, with the digits 0-9.
const locales = { en: "en-CA", fr: "fr-CA", es: "es-MX", pt: "pt-BR" };
const number = (value, lang, digits = 2, min = 0) =>
  value
    .toLocaleString((locales[lang] || lang || "en-CA") + "-u-nu-latn", {
      maximumFractionDigits: digits,
      minimumFractionDigits: min,
    })
    .replace(/[\u00a0\u202f]/g, " ");
// Translated cards are narrower or wider than the English ones, so each amount stays on one line.
// Isolates keep its order inside text that reads from right to left.
function whole(text, lang) {
  if (lang === "en" || lang === "fr") return text;
  return text.replace(/(?:≈ )?(?:CAD |C)?\$[\d.,٫٬\u00a0–]+(?: \/ (?:ft²|m²))?/g, (amount) => {
    const joined = amount.replaceAll(" ", "\u00a0");
    return /^(?:ar|fa|ur)$/.test(lang) ? "\u2066" + joined + "\u2069" : joined;
  });
}
function money(cents, lang, fixed = false) {
  const amount = number(cents / 100, lang, 2, fixed || cents % 100 ? 2 : 0);
  return lang === "fr" ? amount + " $ CA" : "CAD $" + amount;
}
export function price({ purchase: p }, lang, translate = (text) => text) {
  const i = lang === "fr" ? 1 : 0;
  let text = "≈ " + money(p.cents, lang) + " / " + translate(p.per[i]);
  if (p.feet) {
    const rate = number(p.cents / 100 / p.feet, lang, 2, 2);
    text += " · " + (i ? rate + " $/pi" : "$" + rate + "/ft");
  }
  if (p.unit !== "package") {
    text +=
      " · ≈ " +
      money(p.cents / metric(1, p.unit), lang, true) +
      " / " +
      conversions[p.unit][1];
  }
  return whole(text, lang);
}
export function estimate(
  { purchase: p },
  lang,
  translate = (text) => text,
) {
  const label = p.basis[lang === "fr" ? 1 : 0];
  let basis =
    number(p.quantity, lang) + (/^\d/.test(label) ? " × " : " ") + translate(label);
  if (p.unit !== "package" || p.feet) {
    const unit = p.feet ? "ft" : p.unit;
    basis +=
      " (≈ " +
      number(metric(p.quantity * (p.feet || 1), unit), lang) +
      " " +
      conversions[unit][1] +
      ")";
  }
  return { basis, total: Math.round((p.quantity * p.cents) / 100) };
}

export function installedRange(cents, lang) {
  const fr = lang === "fr";
  function range(scale, symbol) {
    const values = cents
      .map((value) => number(value / 100 / scale, lang, 2, 2))
      .join("–");
    return (fr ? values + " $ CA" : "C$" + values) + " / " + symbol;
  }
  return whole(
    range(1, fr ? "pi²" : "ft²") + " · ≈ " + range(metric(1, "ft2"), "m²"),
    lang,
  );
}
export const roundedArea = (feet) => Math.round(metric(feet, "ft2"));
export function areaLabel(feet) {
  return roundedArea(feet) + " m²";
}
