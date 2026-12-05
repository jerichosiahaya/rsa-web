import "server-only";
import { unstable_rethrow } from "next/navigation";
import { AppError } from "../errors";

export type { ActionState } from "@/lib/action-state";
import type { ActionState } from "@/lib/action-state";

/**
 * Runs an action body and converts service errors into form state.
 * Unexpected errors are logged and reported generically.
 */
export async function run(body: () => Promise<ActionState | void>): Promise<ActionState> {
  try {
    return (await body()) ?? undefined;
  } catch (err) {
    unstable_rethrow(err); // let redirect()/notFound() through
    if (err instanceof AppError) return { error: err.message };
    console.error("[action] unexpected error", err);
    return { error: "Terjadi kesalahan. Silakan coba lagi." };
  }
}

/** FormData -> plain object of strings (files ignored). */
export function fields(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of formData) if (typeof v === "string") out[k] = v;
  return out;
}
