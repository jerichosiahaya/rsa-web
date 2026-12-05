import "server-only";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { getCar } from "@/lib/queries";

/** Shared loader for /cars/[noRangka]/* pages: auth + 404 handling. */
export async function loadCar(params: Promise<{ noRangka: string }>) {
  await requireSession();
  const { noRangka } = await params;
  const car = await getCar(decodeURIComponent(noRangka));
  if (!car) notFound();
  return car;
}

export const carHref = (noRangka: string) => `/cars/${encodeURIComponent(noRangka)}`;
