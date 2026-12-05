import "server-only";
import { notFound } from "next/navigation";
import { parseId } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { AppError } from "@/server/errors";
import { getVehicleDetail } from "@/server/services/vehicles";

/** Shared loader for /vehicles/[id]/* pages: auth + 404 handling. */
export async function loadVehicle(params: Promise<{ id: string }>) {
  const actor = await requireUser();
  const id = parseId((await params).id);
  if (id === null) notFound();
  try {
    return { actor, ...(await getVehicleDetail(getDb(), id)) };
  } catch (err) {
    if (err instanceof AppError && err.code === "not_found") notFound();
    throw err;
  }
}
