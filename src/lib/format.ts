export const km = (v: number | null | undefined) => (v === null || v === undefined ? "-" : `${v.toLocaleString("id-ID")} KM`);

/** 'HH:mm:ss' -> 'HH:mm'. */
export const hhmm = (v: string | null | undefined) => (v ? v.slice(0, 5) : "-");

/** Reads a numeric route param; returns null when it is not a positive integer. */
export function parseId(value: string): number | null {
  return /^\d{1,15}$/.test(value) && Number(value) > 0 ? Number(value) : null;
}

/** Reads an optional integer query param (e.g. '-1', '7'). */
export function parseIntParam(value: string | undefined): number | undefined {
  return value !== undefined && /^-?\d{1,5}$/.test(value.trim()) ? Number(value) : undefined;
}
