import { and, asc, desc, eq, gte, lt, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { addDays, today } from "@/lib/dates";
import { offsetOf, toPage, type PageRequest } from "@/lib/pagination";
import type { Executor } from "../db/client";
import { bookings, customers, serviceRecords, vehicles, type BookingStatus } from "../db/schema";
import { conflict, isDuplicateKey, notFound, validationError } from "../errors";
import { optionalText, parse, phone, requiredDate, requiredText, time } from "../validation";
import type { Actor } from "./actor";
import { contains, countAll } from "./sql";

const scheduleFields = {
  scheduledDate: requiredDate("Tanggal servis"),
  scheduledTime: time,
};

const createSchema = z.object({
  contactName: requiredText("Nama pemesan"),
  contactPhone: phone,
  ...scheduleFields,
  notes: optionalText("Catatan", 2000),
});

function assertNotPast(date: string) {
  if (date < today()) throw validationError("Tanggal servis tidak boleh di masa lalu");
}

export async function createBooking(db: Executor, actor: Actor, vehicleId: number, input: unknown): Promise<number> {
  const v = parse(createSchema, input);
  assertNotPast(v.scheduledDate);
  const [vehicle] = await db.select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1);
  if (!vehicle) throw notFound("Mobil");
  try {
    const [row] = await db
      .insert(bookings)
      .values({ ...v, vehicleId, status: "scheduled", createdById: actor.id })
      .$returningId();
    return row.id;
  } catch (err) {
    // Enforced by the unique index on open_vehicle_id.
    if (isDuplicateKey(err, "bookings_open_vehicle_uq")) {
      throw conflict("Mobil ini sudah memiliki booking yang belum selesai");
    }
    throw err;
  }
}

async function updateOpenBooking(db: Executor, bookingId: number, values: Partial<typeof bookings.$inferInsert>) {
  const [res] = await db
    .update(bookings)
    .set(values)
    .where(and(eq(bookings.id, bookingId), eq(bookings.status, "scheduled")));
  if (res.affectedRows === 0) throw notFound("Booking aktif");
}

export async function rescheduleBooking(db: Executor, _actor: Actor, bookingId: number, input: unknown) {
  const v = parse(z.object(scheduleFields), input);
  assertNotPast(v.scheduledDate);
  await updateOpenBooking(db, bookingId, v);
}

export async function cancelBooking(db: Executor, _actor: Actor, bookingId: number) {
  await updateOpenBooking(db, bookingId, { status: "cancelled" });
}

// ---------------------------------------------------------------------------
// Listing

export type BookingTab = "upcoming" | "overdue" | "completed" | "cancelled" | "days";
export type BookingFilter = { tab: BookingTab; days?: number; q?: string };

export async function listBookings(db: Executor, filter: BookingFilter, page: PageRequest) {
  const now = today();
  const where: SQL[] = [];
  const status: BookingStatus =
    filter.tab === "completed" ? "completed" : filter.tab === "cancelled" ? "cancelled" : "scheduled";
  where.push(eq(bookings.status, status));
  if (filter.tab === "upcoming") where.push(gte(bookings.scheduledDate, now));
  if (filter.tab === "overdue") where.push(lt(bookings.scheduledDate, now));
  if (filter.tab === "days") {
    if (filter.days === undefined) return toPage([], 0, page);
    where.push(eq(bookings.scheduledDate, addDays(now, filter.days)));
  }
  const q = filter.q?.trim();
  if (q) {
    where.push(
      or(
        contains(bookings.contactName, q),
        contains(customers.name, q),
        contains(vehicles.plateNumber, q),
        contains(vehicles.vin, q),
      )!,
    );
  }

  const newestFirst = filter.tab === "completed" || filter.tab === "cancelled" || filter.tab === "overdue";
  const [items, [{ total }]] = await Promise.all([
    db
      .select({
        id: bookings.id,
        vehicleId: vehicles.id,
        contactName: bookings.contactName,
        contactPhone: bookings.contactPhone,
        scheduledDate: bookings.scheduledDate,
        scheduledTime: bookings.scheduledTime,
        status: bookings.status,
        customerName: customers.name,
        plateNumber: vehicles.plateNumber,
        vin: vehicles.vin,
        odometerKm: serviceRecords.odometerKm,
        due: sql<number>`datediff(${bookings.scheduledDate}, ${now})`.mapWith(Number),
      })
      .from(bookings)
      .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
      .innerJoin(customers, eq(customers.id, vehicles.customerId))
      .leftJoin(serviceRecords, eq(serviceRecords.bookingId, bookings.id))
      .where(and(...where))
      .orderBy(newestFirst ? desc(bookings.scheduledDate) : asc(bookings.scheduledDate), asc(bookings.scheduledTime))
      .limit(page.pageSize)
      .offset(offsetOf(page)),
    db
      .select({ total: countAll() })
      .from(bookings)
      .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId))
      .innerJoin(customers, eq(customers.id, vehicles.customerId))
      .where(and(...where)),
  ]);
  return toPage(items, total, page);
}
export type BookingListItem = Awaited<ReturnType<typeof listBookings>>["items"][number];
