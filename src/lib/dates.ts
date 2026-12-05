// Date helpers that work on plain 'YYYY-MM-DD' strings, matching MySQL DATE columns.
// All arithmetic is done in UTC so the server's own timezone never matters.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function parse(value: string): Date {
  if (!isIsoDate(value)) throw new Error(`Invalid date: ${value}`);
  return new Date(`${value}T00:00:00Z`);
}

function format(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Today's date in the business timezone (default Asia/Jayapura). */
export function today(timeZone = process.env.APP_TIMEZONE || "Asia/Jayapura", now = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Current time HH:mm in the business timezone. */
export function nowTime(timeZone = process.env.APP_TIMEZONE || "Asia/Jayapura", now = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
}

/** Adds calendar months, clamping to the end of the month (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(value: string, months: number): string {
  const d = parse(value);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return format(d);
}

/** Whole days from `from` to `to` (negative when `to` is in the past). */
export function daysBetween(from: string, to: string): number {
  return Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000);
}

/** 'YYYY-MM-DD' -> 'DD-MM-YYYY' for display. Returns '-' for empty values. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const WEEKDAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/**
 * Readable Indonesian date, e.g. "5 Jul 2024" (or "Jumat, 5 Jul 2024" with
 * weekday). Month names avoid the day/month ambiguity of numeric formats.
 */
export function displayDate(value: string | null | undefined, opts: { weekday?: boolean } = {}): string {
  if (!value || !isIsoDate(value)) return "-";
  const [y, m, d] = value.split("-").map(Number);
  const text = `${d} ${MONTHS[m - 1]} ${y}`;
  if (!opts.weekday) return text;
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${text}`;
}

/** Interval between the default service cycles. */
export const SERVICE_INTERVAL_MONTHS = 6;
/** First service after delivery happens one month after purchase. */
export const FIRST_SERVICE_MONTHS = 1;

/**
 * Next service date for a newly registered car: one month after the last
 * service when that service was the delivery itself, otherwise six months.
 */
export function suggestNextService(deliveryDate: string, lastService: string | null): string {
  if (!lastService || lastService === deliveryDate) {
    return addMonths(lastService || deliveryDate, FIRST_SERVICE_MONTHS);
  }
  return addMonths(lastService, SERVICE_INTERVAL_MONTHS);
}

/** Adds (or subtracts) whole days. */
export function addDays(value: string, days: number): string {
  const d = parse(value);
  d.setUTCDate(d.getUTCDate() + days);
  return format(d);
}
