/**
 * Normalises an Indonesian phone number to international digits
 * ('0812-345' -> '62812345', '+62 812' -> '62812'). Returns null if invalid.
 */
export function normalizePhone(input: string | null | undefined): string | null {
  const digits = (input ?? "").replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return normalized.length >= 8 && normalized.length <= 15 ? normalized : null;
}

/** '6281234567890' -> '+62 812-3456-7890' style display. */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "-";
  if (!phone.startsWith("62")) return `+${phone}`;
  const rest = phone.slice(2);
  const parts = [rest.slice(0, 3), rest.slice(3, 7), rest.slice(7)].filter(Boolean);
  return `+62 ${parts.join("-")}`;
}
