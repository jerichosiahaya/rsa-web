import { z } from "zod";
import { isIsoDate } from "@/lib/dates";
import { normalizePhone } from "@/lib/phone";
import { validationError } from "./errors";

export const requiredText = (label: string, max = 150) =>
  z.string().trim().min(1, `${label} wajib diisi`).max(max, `${label} maksimal ${max} karakter`);

export const optionalText = (label: string, max = 255) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter`)
    .optional()
    .transform((v) => (v ? v : null));

export const requiredDate = (label: string) => z.string().trim().refine(isIsoDate, `${label} tidak valid`);

export const optionalDate = (label: string) =>
  z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || isIsoDate(v), `${label} tidak valid`)
    .transform((v) => (v ? v : null));

/** Accepts any common format and stores digits with the country code. */
export const phone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Nomor telepon tidak valid (contoh: +6281381669200)" });
      return z.NEVER;
    }
    return n;
  });

export const time = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Jam tidak valid")
  .transform((v) => (v.length === 5 ? `${v}:00` : v));

const kmString = z
  .union([z.string(), z.number()])
  .transform((v) => (typeof v === "number" ? String(v) : v.replace(/[^\d]/g, "")));

/** Accepts '12,345', '12.345 KM' or a number. */
export const kilometer = kmString
  .refine((v) => v !== "", "Kilometer wajib diisi")
  .transform(Number)
  .refine((v) => Number.isSafeInteger(v) && v >= 0 && v <= 9_999_999, "Kilometer tidak valid");

export const optionalKilometer = kmString
  .optional()
  .transform((v) => (v ? Number(v) : null))
  .refine((v) => v === null || (Number.isSafeInteger(v) && v <= 9_999_999), "Kilometer tidak valid");

export const idSchema = z.coerce.number().int().positive();

/** Parses input with a schema, throwing a user-facing validation error. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) throw validationError(result.error.issues[0]?.message ?? "Input tidak valid");
  return result.data;
}
