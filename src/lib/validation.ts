import { z } from "zod";
import { isIsoDate } from "./dates";

export const requiredText = (label: string, max = 250) =>
  z.string().trim().min(1, `${label} wajib diisi`).max(max, `${label} terlalu panjang`);

export const optionalText = (max = 250) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));

export const requiredDate = (label: string) =>
  z.string().trim().refine(isIsoDate, `${label} tidak valid`);

export const optionalDate = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || isIsoDate(v), `${label} tidak valid`)
    .transform((v) => (v === "" ? null : v));

export const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s-]{6,20}$/, "Nomor telepon tidak valid (contoh: +6281381669200)");

export const time = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Jam tidak valid");

/** Accepts '12,345', '12.345 KM' etc. and returns an integer. */
export const kilometer = z
  .string()
  .trim()
  .transform((v) => v.replace(/[^\d]/g, ""))
  .refine((v) => v !== "", "Kilometer wajib diisi")
  .transform(Number)
  .refine((v) => Number.isSafeInteger(v) && v >= 0 && v <= 9_999_999, "Kilometer tidak valid");

export const optionalKilometer = z
  .string()
  .trim()
  .transform((v) => v.replace(/[^\d]/g, ""))
  .transform((v) => (v === "" ? null : Number(v)))
  .refine((v) => v === null || (Number.isSafeInteger(v) && v <= 9_999_999), "Kilometer tidak valid");

/** Reads the given keys from FormData as strings (missing -> ''). */
export function formFields<K extends string>(formData: FormData, keys: readonly K[]): Record<K, string> {
  const out = {} as Record<K, string>;
  for (const k of keys) {
    const v = formData.get(k);
    out[k] = typeof v === "string" ? v : "";
  }
  return out;
}

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Input tidak valid";
}
