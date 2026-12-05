import { and, asc, eq, gt, gte, lte, type SQL } from "drizzle-orm";
import { z } from "zod";
import { addMonths, SERVICE_INTERVAL_MONTHS, today } from "@/lib/dates";
import { offsetOf, toPage, type PageRequest } from "@/lib/pagination";
import type { Database, Executor } from "../db/client";
import { bookings, customers, serviceRecords, vehicles } from "../db/schema";
import { notFound, validationError } from "../errors";
import { kilometer, optionalDate, optionalText, parse, requiredDate } from "../validation";
import type { Actor } from "./actor";
import { countAll } from "./sql";

const recordSchema = z.object({
  serviceDate: requiredDate("Tanggal servis"),
  odometerKm: kilometer,
  nextServiceDate: optionalDate("Tanggal servis selanjutnya"),
  notes: optionalText("Catatan", 2000),
});

/**
 * Records a completed service. Completes the vehicle's open booking when
 * there is one (otherwise it is a walk-in) and advances the vehicle's
 * odometer and service dates. Runs in one transaction with the vehicle
 * row locked, so concurrent submissions cannot interleave.
 */
export async function recordService(db: Database, actor: Actor, vehicleId: number, input: unknown): Promise<number> {
  const v = parse(recordSchema, input);
  if (v.serviceDate > today()) throw validationError("Tanggal servis tidak boleh di masa depan");
  const nextServiceDate = v.nextServiceDate ?? addMonths(v.serviceDate, SERVICE_INTERVAL_MONTHS);
  if (nextServiceDate <= v.serviceDate) throw validationError("Servis selanjutnya harus setelah tanggal servis");

  return db.transaction(async (tx) => {
    const [vehicle] = await tx
      .select({ id: vehicles.id, odometerKm: vehicles.odometerKm, lastServiceDate: vehicles.lastServiceDate })
      .from(vehicles)
      .where(eq(vehicles.id, vehicleId))
      .for("update");
    if (!vehicle) throw notFound("Mobil");

    const previousKm = vehicle.odometerKm ?? 0;
    if (v.odometerKm <= previousKm) {
      throw validationError(
        `Kilometer harus lebih besar dari pembacaan sebelumnya (${previousKm.toLocaleString("id-ID")} KM)`,
      );
    }

    const [open] = await tx
      .select({ id: bookings.id })
      .from(bookings)
      .where(eq(bookings.openVehicleId, vehicleId))
      .limit(1);
    if (open) await tx.update(bookings).set({ status: "completed" }).where(eq(bookings.id, open.id));

    const [row] = await tx
      .insert(serviceRecords)
      .values({
        vehicleId,
        bookingId: open?.id ?? null,
        type: open ? "booked" : "walk_in",
        serviceDate: v.serviceDate,
        odometerKm: v.odometerKm,
        notes: v.notes,
        createdById: actor.id,
      })
      .$returningId();

    // Only move the schedule forward; back-dated entries keep the newer dates.
    const isLatest = !vehicle.lastServiceDate || v.serviceDate >= vehicle.lastServiceDate;
    await tx
      .update(vehicles)
      .set({
        odometerKm: v.odometerKm,
        ...(isLatest ? { lastServiceDate: v.serviceDate, nextServiceDate } : {}),
      })
      .where(eq(vehicles.id, vehicleId));
    return row.id;
  });
}

// ---------------------------------------------------------------------------
// Reporting

export type ReportFilter = { from?: string; to?: string };

function reportWhere(filter: ReportFilter): SQL | undefined {
  const where: SQL[] = [];
  if (filter.from) where.push(gte(serviceRecords.serviceDate, filter.from));
  if (filter.to) where.push(lte(serviceRecords.serviceDate, filter.to));
  return where.length ? and(...where) : undefined;
}

const reportColumns = {
  id: serviceRecords.id,
  vehicleId: vehicles.id,
  serviceDate: serviceRecords.serviceDate,
  type: serviceRecords.type,
  odometerKm: serviceRecords.odometerKm,
  notes: serviceRecords.notes,
  contactName: bookings.contactName,
  contactPhone: bookings.contactPhone,
  customerName: customers.name,
  customerPhone: customers.phone,
  plateNumber: vehicles.plateNumber,
  vin: vehicles.vin,
  model: vehicles.model,
};

function reportQuery(db: Executor) {
  return db
    .select(reportColumns)
    .from(serviceRecords)
    .innerJoin(vehicles, eq(vehicles.id, serviceRecords.vehicleId))
    .innerJoin(customers, eq(customers.id, vehicles.customerId))
    .leftJoin(bookings, eq(bookings.id, serviceRecords.bookingId));
}

export async function listServiceRecords(db: Executor, filter: ReportFilter, page: PageRequest) {
  const where = reportWhere(filter);
  const [items, [{ total }]] = await Promise.all([
    reportQuery(db)
      .where(where)
      .orderBy(asc(serviceRecords.serviceDate), asc(serviceRecords.id))
      .limit(page.pageSize)
      .offset(offsetOf(page)),
    db.select({ total: countAll() }).from(serviceRecords).where(where),
  ]);
  return toPage(items, total, page);
}
export type ServiceRecordRow = Awaited<ReturnType<typeof listServiceRecords>>["items"][number];

/** Streams every matching record in id order, in batches (for exports). */
export async function* iterateServiceRecords(db: Executor, filter: ReportFilter, batchSize = 1000) {
  let lastId = 0;
  for (;;) {
    const batch = await reportQuery(db)
      .where(and(reportWhere(filter), gt(serviceRecords.id, lastId)))
      .orderBy(asc(serviceRecords.id))
      .limit(batchSize);
    if (batch.length === 0) return;
    yield batch;
    lastId = batch[batch.length - 1].id;
  }
}
