import type { UserRole } from "../db/schema";
import { forbidden } from "../errors";

/** The signed-in user performing an operation. */
export type Actor = { id: number; role: UserRole; name: string };

export function assertAdmin(actor: Actor) {
  if (actor.role !== "admin") throw forbidden();
}
