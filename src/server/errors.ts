/**
 * Errors thrown by services. Their messages are safe to show to users;
 * any other error is treated as unexpected and logged.
 */
export class AppError extends Error {
  constructor(
    message: string,
    readonly code: "validation" | "not_found" | "conflict" | "forbidden" | "unauthorized",
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const validationError = (message: string) => new AppError(message, "validation");
export const notFound = (what: string) => new AppError(`${what} tidak ditemukan`, "not_found");
export const conflict = (message: string) => new AppError(message, "conflict");
export const forbidden = () => new AppError("Anda tidak memiliki akses", "forbidden");

/** MySQL duplicate-key error (ER_DUP_ENTRY), optionally for a specific index. */
export function isDuplicateKey(err: unknown, index?: string): boolean {
  // Drizzle wraps driver errors; look at the cause chain.
  for (let e: unknown = err; e && typeof e === "object"; e = (e as { cause?: unknown }).cause) {
    const { code, message } = e as { code?: string; message?: string };
    if (code === "ER_DUP_ENTRY") return !index || (message ?? "").includes(index);
  }
  return false;
}
