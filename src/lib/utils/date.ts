/**
 * Zero-dependency date helpers.
 *
 * All calendar logic works on *local calendar days*. A day is identified by a
 * `DateKey` string (`YYYY-MM-DD`) built from local date parts, which avoids the
 * classic off-by-one bugs caused by `toISOString()` (UTC) and DST transitions.
 */

export type DateKey = string;

const MS_PER_DAY = 86_400_000;

/** Returns a new Date set to local midnight of the given date. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Adds (or subtracts) whole calendar days. DST-safe. */
export function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

/** Adds whole calendar months, clamping the day (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(date: Date, amount: number): Date {
  const target = new Date(date.getFullYear(), date.getMonth() + amount, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return target;
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

/** Start of the week containing `date`. `weekStartsOn`: 0 = Sunday … 6 = Saturday. */
export function startOfWeek(date: Date, weekStartsOn = 0): Date {
  const diff = (date.getDay() - weekStartsOn + 7) % 7;
  return addDays(startOfDay(date), -diff);
}

/** Number of calendar days from `from` to `to` (positive when `to` is later). DST-safe. */
export function differenceInDays(to: Date, from: Date): number {
  const a = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  const b = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  return Math.round((a - b) / MS_PER_DAY);
}

export function isSameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Formats a date as a local `YYYY-MM-DD` key. */
export function toDateKey(date: Date): DateKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Parses a `YYYY-MM-DD` key (or an ISO string starting with one) into a local Date. */
export function parseDateKey(key: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(key);
  if (!match) throw new Error(`[react-horizontal-calendar] Invalid date key: "${key}"`);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** Accepts a Date or a `YYYY-MM-DD` string and returns a local-midnight Date. */
export function toDate(value: Date | string): Date {
  return typeof value === 'string' ? parseDateKey(value) : startOfDay(value);
}

export function clampDate(date: Date, min: Date, max: Date): Date {
  if (date < min) return min;
  if (date > max) return max;
  return date;
}

/* ------------------------------------------------------------------ */
/* Intl formatting (cached formatters: creating them is expensive)      */
/* ------------------------------------------------------------------ */

const formatterCache = new Map<string, Intl.DateTimeFormat>();

export function getFormatter(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const cacheKey = `${locale ?? ''}|${JSON.stringify(options)}`;
  let formatter = formatterCache.get(cacheKey);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    formatterCache.set(cacheKey, formatter);
  }
  return formatter;
}

export function formatDate(
  date: Date,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
): string {
  return getFormatter(locale, options).format(date);
}
