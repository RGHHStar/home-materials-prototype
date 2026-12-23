// Never infer a missing source. Accept common citation styles only when they
// contain an explicit list of IDs. The caller verifies every ID against this turn.
const list = String.raw`\d+(?:\s*[,;]\s*\d+)*`;
const bracket = new RegExp(
  String.raw`\[\s*(?:(?:sources?|refs?|references?|références?)\s*:?\s*)?(` +
    list +
    String.raw`)\s*\]`,
  "gi",
);
const note = new RegExp(
  String.raw`\((?:sources?|refs?|references?|références?)\s*:?\s*(` +
    list +
    String.raw`)\)`,
  "gi",
);
const end = new RegExp(
  String.raw`(?:^|\s)(?:sources?|references?|références?)\s*:\s*(` +
    list +
    String.raw`)\.?\s*$`,
  "i",
);
function citations(_, ids) {
  return (
    " " +
    ids
      .split(/\s*[,;]\s*/)
      .map((id) => "[" + id + "]")
      .join(" ")
  );
}
export function normalizeCitations(answer) {
  return answer
    .replace(bracket, citations)
    .replace(note, citations)
    .replace(end, citations)
    .replace(/[ \t]+/g, " ")
    .trim();
}

// Qualitative cost terms are useful advice. Only the server attaches figures.
export function numericPolicy(answer) {
  const text = answer.replace(/\[\d+\]/g, "");
  if (
    /[$€£¥%]|\b(?:CAD|USD|EUR|dollars?|cents?|percent(?:age)?)\b|\bpour cent\b/i.test(
      text,
    )
  )
    return "money_or_percentage";
  if (
    /\d\s*\/\s*(?:100|10|5)\b|[★⭐]|\d\s*(?:out of 5|stars?|étoiles?)/i.test(
      text,
    )
  )
    return "rating";
  if (
    /\b(?:costs?|priced?|prices?|pay|save|savings?|premium|extra|budget|prix|co[uû]t\w*|supplément|économies?)\b[^\n.!?]{0,20}\b\d+|\b\d+(?:[.,]\d+)?\s*(?:more|less|extra|cheaper|de plus|de moins)\b/i.test(
      text,
    )
  )
    return "numeric_cost";
  return null;
}

// Capitalize English prose after validation, before appending catalogue prices.
export function formatEnglishAdvice(text, city) {
  const prose = text.replace(/(^|[.!?]\s+)([a-z])/g, (_, prefix, letter) => prefix + letter.toUpperCase())
    .replace(/\bi(?=['’](?:d|ll|m|ve)\b)/g, 'I');
  if (!city || !/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(city)) return prose;
  return prose.replace(new RegExp('\\b' + city + '\\b', 'gi'), () => city);
}
