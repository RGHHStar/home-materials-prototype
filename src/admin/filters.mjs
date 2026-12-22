function dateBoundary($, id, next = false) {
  if (!$(id).value) return null;
  const value = new Date($(id).value + "T00:00:00");
  if (next) value.setDate(value.getDate() + 1);
  return Math.floor(value.getTime() / 1000);
}
export function readFilters($, t, filter) {
  const from = dateBoundary($, "feedback-from"),
    until = dateBoundary($, "feedback-to", true);
  if (from !== null && until !== null && from >= until) {
    $("filter-error").textContent = t("dateError");
    $("filter-error").hidden = false;
    return null;
  }
  $("filter-error").hidden = true;
  return {
    status: filter,
    mode: $("feedback-mode").value,
    q: $("search").value.trim(),
    from,
    until,
  };
}
export function matchesDemo(row, filters) {
  const when = Date.parse(row.date) / 1000;
  const value =
    filters.mode === "email"
      ? row.email
      : row.message.zh + " " + row.message.en;
  return (
    (filters.status === "all" || row.status === filters.status) &&
    (!filters.q || value.toLowerCase().includes(filters.q.toLowerCase())) &&
    (filters.from == null || when >= filters.from) &&
    (filters.until == null || when < filters.until)
  );
}
