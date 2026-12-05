// Dates are stored as "YYYY-MM-DD" strings. Build them from local time,
// not toISOString(), which is UTC and can be off by a day.
export function toDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key) {
  return new Date(key + "T00:00:00");
}

export function daysBetweenKeys(fromKey, toKey) {
  return Math.round((fromDateKey(toKey) - fromDateKey(fromKey)) / 86400000);
}

export function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

const LOCALE = "ar-u-nu-latn";

export function formatDateKey(key) {
  if (!key) return "--";
  return new Date(key + "T00:00:00").toLocaleDateString(LOCALE, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatDate(date) {
  if (!date) return "--";
  return date.toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatToday() {
  return new Date().toLocaleDateString(LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function tsToDate(timestamp) {
  return timestamp?.toDate ? timestamp.toDate() : null;
}

export function daysSince(date) {
  if (!date) return null;
  return Math.floor((Date.now() - date.getTime()) / 86400000);
}
