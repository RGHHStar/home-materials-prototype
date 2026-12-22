function carbonEscape(value) {
  return String(value).replace(/[&<>"']/g, character => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));
}

function carbonLink(url, label) {
  if (!/^https:\/\//.test(url)) return carbonEscape(label);
  return `<a href="${carbonEscape(url)}" target="_blank" rel="noopener noreferrer">${carbonEscape(label)}</a>`;
}

// Only the supplied inline links are converted; the source file never controls page styling.
function carbonParagraph(markdown) {
  let result = '', cursor = 0;
  for (const match of markdown.matchAll(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g)) {
    result += carbonEscape(markdown.slice(cursor, match.index)) + carbonLink(match[2], match[1]);
    cursor = match.index + match[0].length;
  }
  return `<p>${result + carbonEscape(markdown.slice(cursor))}</p>`;
}

function indoorAirInline(text) {
  return carbonParagraph(text).slice(3, -4)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}
