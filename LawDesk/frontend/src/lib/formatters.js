export function resolveIntlLocale(locale) {
  return locale === "hi" ? "hi-IN" : "en-IN";
}

function toValidDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value, locale = "en", options) {
  const date = toValidDate(value);
  if (!date) return typeof value === "string" && value ? value : "—";

  return new Intl.DateTimeFormat(resolveIntlLocale(locale), options).format(
    date,
  );
}

export function formatTime(value, locale = "en", options) {
  const date = toValidDate(value);
  if (!date) return typeof value === "string" && value ? value : "—";

  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    hour: "numeric",
    minute: "2-digit",
    ...options,
  }).format(date);
}

export function formatDateTime(value, locale = "en", options) {
  const date = toValidDate(value);
  if (!date) return typeof value === "string" && value ? value : "—";

  return new Intl.DateTimeFormat(resolveIntlLocale(locale), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...options,
  })
    .format(date)
    .replace(", ", " ");
}

export function formatNumber(value, locale = "en", options) {
  if (value === null || value === undefined || value === "") return "0";
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return "0";

  return new Intl.NumberFormat(resolveIntlLocale(locale), options).format(
    numeric,
  );
}

export function formatCurrency(value, locale = "en", options) {
  if (value === null || value === undefined || value === "") return "—";
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return "—";

  return new Intl.NumberFormat(resolveIntlLocale(locale), {
    style: "currency",
    currency: "INR",
    ...options,
  }).format(numeric);
}
