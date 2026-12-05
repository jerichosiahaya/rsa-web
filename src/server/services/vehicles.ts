import { and, asc, desc, eq, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { addDays, suggestNextService, today } from "@/lib/dates";
import { offsetOf, toPage, type Page, type PageRequest } from "@/lib/pagination";
import type { Database, Executor } from "../db/client";
import { bookings, customers, serviceRecords, vehicles } from "../db/schema";
import { conflict, isDuplicateKey, notFound, validationError } from "../errors";
import { optionalDate, optionalKilometer, optionalText, parse, requiredDate, requiredText } from "../validation";
import type { Actor } from "./actor";
import { customerInput, findOrCreateCustomer } from "./customers";
import { contains, countAll } from "./sql";

const vehicleFields = {
  vin: requiredText("No rangka", 32).transform((v) => v.toUpperCase().replace(/\s+/g, "")),
  plateNumber: requiredText("No polisi", 20).transform((v) => v.toUpperCase()),
  model: requiredText("Model", 100),
  engineNumber: optionalText("No mesin", 50),
  deliveryDate: optionalDate("Tanggal beli"),
};

const registerSchema = z
  .object({
    customer: customerInput,
    vehicle: z.object({
      ...vehicleFields,
      deliveryDate: requiredDate("Tanggal beli"),
      odometerKm: optionalKilometer,
      lastServiceDate: optionalDate("Tanggal servis terakhir"),
      nextServiceDate: optionalDate("Tanggal servis selanjutnya"),
    }),
  })
  .refine((v) => !v.vehicle.lastServiceDate || v.vehicle.lastServiceDate >= v.vehicle.deliveryDate, {
    message: "Tanggal servis tidak boleh sebelum tanggal beli",
  });

/** Registers a vehicle, reusing the customer when name + phone already exist. */
export async function registerVehicle(db: Database, _actor: Actor, input: unknown): Promise<number> {
  const { customer, vehicle } = parse(registerSchema, input);
  const nextServiceDate =
    vehicle.nextServiceDate ?? suggestNextService(vehicle.deliveryDate, vehicle.lastServiceDate);
  try {
    return await db.transaction(async (tx) => {
      const customerId = await findOrCreateCustomer(tx, customer);
      const [row] = await tx
        .insert(vehicles)
        .values({ ...vehicle, nextServiceDate, customerId })
        .$returningId();
      return row.id;
    });
  } catch (err) {
    if (isDuplicateKey(err, "vehicles_vin_uq")) throw conflict(`Mobil dengan no rangka ${vehicle.vin} sudah terdaftar`);
    throw err;
  }
}

const updateSchema = z.object(vehicleFields).omit({ vin: true });

export async function updateVehicle(db: Executor, _actor: Actor, vehicleId: number, input: unknown) {
  const v = parse(updateSchema, input);
  const [res] = await db.update(vehicles).set(v).where(eq(vehicles.id, vehicleId));
  if (res.affectedRows === 0) throw notFound("Mobil");
}

const scheduleSchema = z.object({
  lastServiceDate: optionalDate("Tanggal servis terakhir"),
  nextServiceDate: requiredDate("Tanggal servis selanjutnya"),
});

/** Manual correction of the service dates. */
export async function updateServiceSchedule(db: Executor, _actor: Actor, vehicleId: number, input: unknown) {
  const v = parse(scheduleSchema, input);
  if (v.lastServiceDate && v.nextServiceDate <= v.lastServiceDate) {
    throw validationError("Servis selanjutnya harus setelah servis terakhir");
  }
  const [res] = await db.update(vehicles).set(v).where(eq(vehicles.id, vehicleId));
  if (res.affectedRows === 0) throw notFound("Mobil");
}

export async function getVehicleDetail(db: Executor, vehicleId: number) {
  const [row] = await db
    .select({ vehicle: vehicles, customer: customers, openBooking: bookings })
    .from(vehicles)
    .innerJoin(customers, eq(customers.id, vehicles.customerId))
    .leftJoin(bookings, eq(bookings.openVehicleId, vehicles.id))
    .where(eq(vehicles.id, vehicleId))
    .limit(1);
  if (!row) throw notFound("Mobil");
  return row;
}
export type VehicleDetail = Awaited<ReturnType<typeof getVehicleDetail>>;

export async function getVehicleHistory(db: Executor, vehicleId: number) {
  const [services, allBookings] = await Promise.all([
    db
      .select()
      .from(serviceRecords)
      .where(eq(serviceRecords.vehicleId, vehicleId))
      .orderBy(desc(serviceRecords.serviceDate), desc(serviceRecords.id)),
    db
      .select()
      .from(bookings)
      .where(eq(bookings.vehicleId, vehicleId))
      .orderBy(desc(bookings.scheduledDate), desc(bookings.id)),
  ]);
  return { services, bookings: allBookings };
}

// ---------------------------------------------------------------------------
// Reminders (dashboard)

export type ReminderFilter = {
  tab: "incoming" | "overdue" | "days";
  /** For tab 'days': days from today (e.g. 1 = tomorrow, -1 = yesterday). */
  days?: number;
  q?: string;
};

export type ReminderRow = {
  vehicleId: number;
  vin: string;
  plateNumber: string | null;
  model: string;
  nextServiceDate: string | null;
  customerId: number;
  customerName: string;
  customerPhone: string;
  bookingId: number | null;
  bookingDate: string | null;
  /** Days until the booking, or until the next service when not booked. */
  due: number | null;
};

/**
 * Vehicles ordered by when they are next expected: the open booking date,
 * otherwise the next service date.
 */
export async function listReminders(
  db: Executor,
  filter: ReminderFilter,
  page: PageRequest,
): Promise<Page<ReminderRow>> {
  const now = today();
  const target = sql<string | null>`coalesce(${bookings.scheduledDate}, ${vehicles.nextServiceDate})`;

  const where: SQL[] = [];
  if (filter.tab === "incoming") where.push(or(sql`${target} >= ${now}`, sql`${target} is null`)!);
  if (filter.tab === "overdue") where.push(sql`${target} < ${now}`);
  if (filter.tab === "days") {
    if (filter.days === undefined) return toPage([], 0, page);
    where.push(sql`${target} = ${addDays(now, filter.days)}`);
  }
  const q = filter.q?.trim();
  if (q) {
    where.push(
      or(
        contains(customers.name, q),
        contains(customers.phone, q.replace(/^0/, "62").replace(/\D/g, "") || q),
        contains(vehicles.plateNumber, q),
        contains(vehicles.vin, q),
      )!,
    );
  }

  const base = () =>
    db
      .select({
        vehicleId: vehicles.id,
        vin: vehicles.vin,
        plateNumber: vehicles.plateNumber,
        model: vehicles.model,
        nextServiceDate: vehicles.nextServiceDate,
        customerId: customers.id,
        customerName: customers.name,
        customerPhone: customers.phone,
        bookingId: bookings.id,
        bookingDate: bookings.scheduledDate,
        due: sql<number | null>`datediff(${target}, ${now})`.mapWith((v) => (v === null ? null : Number(v))),
      })
      .from(vehicles)
      .innerJoin(customers, eq(customers.id, vehicles.customerId))
      .leftJoin(bookings, eq(bookings.openVehicleId, vehicles.id))
      .where(and(...where));

  const [items, [{ total }]] = await Promise.all([
    base()
      .orderBy(filter.tab === "overdue" ? sql`${target} desc` : sql`${target} asc`, asc(vehicles.id))
      .limit(page.pageSize)
      .offset(offsetOf(page)),
    db
      .select({ total: countAll() })
      .from(vehicles)
      .innerJoin(customers, eq(customers.id, vehicles.customerId))
      .leftJoin(bookings, eq(bookings.openVehicleId, vehicles.id))
      .where(and(...where)),
  ]);
  return toPage(items, total, page);
}

export type ReminderStats = { dueToday: number; dueThisWeek: number; overdue: number; bookingsToday: number };

/** Counts for the dashboard summary cards (one query). */
export async function getReminderStats(db: Executor): Promise<ReminderStats> {
  const now = today();
  const weekEnd = addDays(now, 7);
  const target = sql`coalesce(${bookings.scheduledDate}, ${vehicles.nextServiceDate})`;
  const [row] = await db
    .select({
      dueToday: sql<number>`coalesce(sum(${target} = ${now}), 0)`.mapWith(Number),
      dueThisWeek: sql<number>`coalesce(sum(${target} > ${now} and ${target} <= ${weekEnd}), 0)`.mapWith(Number),
      overdue: sql<number>`coalesce(sum(${target} < ${now}), 0)`.mapWith(Number),
      bookingsToday: sql<number>`coalesce(sum(${bookings.scheduledDate} = ${now}), 0)`.mapWith(Number),
    })
    .from(vehicles)
    .leftJoin(bookings, eq(bookings.openVehicleId, vehicles.id));
  return row;
}
