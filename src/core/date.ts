// Date helpers for the date components. Dates are handled as local calendar days and
// serialized as ISO `YYYY-MM-DD` strings (no time zone surprises).

export const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar day as `YYYY-MM-DD` (never shifted through UTC like `toISOString()`). */
export function toISODate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parses `YYYY-MM-DD` (or a full ISO string) into a local date at midnight. */
export function parseISODate(s: string | null | undefined): Date | null {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(+m[1]!, +m[2]! - 1, +m[3]!);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Compares two dates by their local calendar day, ignoring time and timezone offsets. */
export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/** Adds calendar days in local time so daylight-saving changes do not shift the date. */
export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Adds `n` months, clamping the day to the target month's length (Jan 31 + 1 → Feb 28/29). */
export function addMonths(d: Date, n: number) {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0,
  ).getDate();
  return new Date(
    target.getFullYear(),
    target.getMonth(),
    Math.min(d.getDate(), last),
  );
}

/** Returns local midnight on the first day of the date’s month. */
export const startOfMonth = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), 1);

/** 6 weeks × 7 days covering the month, starting on `firstDay` (0 = Sunday). */
export function monthMatrix(month: Date, firstDay = 1): Date[][] {
  const first = startOfMonth(month);
  const offset = (first.getDay() - firstDay + 7) % 7;
  let day = addDays(first, -offset);
  return Array.from({ length: 6 }, () =>
    Array.from({ length: 7 }, () => {
      const d = day;
      day = addDays(day, 1);
      return d;
    }),
  );
}

/** Locale used when a component sets none: the page `lang`, then the browser language. */
export const defaultLocale = () =>
  document.documentElement.lang || navigator.language || "en";

/** Weekday names starting on `firstDay`. */
export function weekdayNames(
  locale: string,
  firstDay = 1,
  format: "narrow" | "short" = "short",
) {
  const fmt = new Intl.DateTimeFormat(locale, { weekday: format });
  // 2024-01-07 is a Sunday.
  return Array.from({ length: 7 }, (_, i) =>
    fmt.format(new Date(2024, 0, 7 + ((firstDay + i) % 7))),
  );
}

/** Formats a date with the browser’s locale rules and the caller’s Intl options. */
export function formatDate(
  d: Date,
  locale: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
) {
  return new Intl.DateTimeFormat(locale, options).format(d);
}
