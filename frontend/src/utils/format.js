const LOCALE = "en-NG";

export const formatNumber = (value, options) =>
  Number(value ?? 0).toLocaleString(LOCALE, options);

export const formatKg = (value) =>
  value == null || value === ""
    ? "—"
    : `${formatNumber(value, { maximumFractionDigits: 2 })} kg`;

export const formatDate = (isoDate) => {
  if (!isoDate) return "—";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/** `{ status: "Active", material: "" }` → `?status=Active` (blank values dropped). */
export const buildQuery = (params) => {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value !== "" && value != null) search.set(name, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
};

/** Populated refs arrive as objects, unpopulated ones as id strings. */
export const refId = (ref) => (ref && typeof ref === "object" ? ref._id : ref);

export const capitalize = (text = "") => text.charAt(0).toUpperCase() + text.slice(1);

/** `["a", "b"]` → `[{ value: "a", label: "a" }, …]` for <select> filters. */
export const toOptions = (values, label = (value) => value) =>
  values.map((value) => ({ value, label: label(value) }));
