/**
 * Database schema (v2).
 *
 * Conventions:
 * - snake_case table/column names, plural table names, surrogate BIGINT ids.
 * - Every table has created_at / updated_at.
 * - Natural keys (VIN, username) get UNIQUE indexes; every foreign key and
 *   every column used for filtering or sorting is indexed.
 * - Business dates are DATE strings ('YYYY-MM-DD') in the business timezone.
 *   Timestamps are stored in UTC.
 *
 * Change this file, then run `npm run db:generate` to create a migration.
 */
import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  date,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  time,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

const id = () => bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey();
const fk = (name: string) => bigint(name, { mode: "number", unsigned: true });
const timestamps = {
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
};

// ---------------------------------------------------------------------------
// Users (staff accounts)

export const USER_ROLES = ["admin", "staff"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const users = mysqlTable(
  "users",
  {
    id: id(),
    username: varchar("username", { length: 50 }).notNull(),
    name: varchar("name", { length: 150 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    role: mysqlEnum("role", USER_ROLES).notNull().default("staff"),
    isActive: boolean("is_active").notNull().default(true),
    /** Bumped to invalidate all existing sessions of the user. */
    sessionVersion: int("session_version", { unsigned: true }).notNull().default(1),
    lastLoginAt: timestamp("last_login_at"),
    ...timestamps,
  },
  (t) => [uniqueIndex("users_username_uq").on(t.username)],
);

// ---------------------------------------------------------------------------
// Customers

export const customers = mysqlTable(
  "customers",
  {
    id: id(),
    name: varchar("name", { length: 150 }).notNull(),
    /** Normalised to digits with country code, e.g. 6281234567890. */
    phone: varchar("phone", { length: 20 }).notNull(),
    address: varchar("address", { length: 255 }),
    ...timestamps,
  },
  (t) => [index("customers_phone_idx").on(t.phone), index("customers_name_idx").on(t.name)],
);

// ---------------------------------------------------------------------------
// Vehicles (also holds the current service state, formerly detail_servis)

export const vehicles = mysqlTable(
  "vehicles",
  {
    id: id(),
    customerId: fk("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    /** Chassis number, upper-case. */
    vin: varchar("vin", { length: 32 }).notNull(),
    engineNumber: varchar("engine_number", { length: 50 }),
    plateNumber: varchar("plate_number", { length: 20 }),
    model: varchar("model", { length: 100 }).notNull(),
    deliveryDate: date("delivery_date", { mode: "string" }),
    /** Latest known odometer reading. */
    odometerKm: int("odometer_km", { unsigned: true }),
    lastServiceDate: date("last_service_date", { mode: "string" }),
    nextServiceDate: date("next_service_date", { mode: "string" }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("vehicles_vin_uq").on(t.vin),
    index("vehicles_customer_idx").on(t.customerId),
    index("vehicles_plate_idx").on(t.plateNumber),
    index("vehicles_next_service_idx").on(t.nextServiceDate),
  ],
);

// ---------------------------------------------------------------------------
// Bookings (scheduled service appointments)

export const BOOKING_STATUSES = ["scheduled", "completed", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const bookings = mysqlTable(
  "bookings",
  {
    id: id(),
    vehicleId: fk("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "restrict" }),
    contactName: varchar("contact_name", { length: 150 }).notNull(),
    contactPhone: varchar("contact_phone", { length: 20 }).notNull(),
    scheduledDate: date("scheduled_date", { mode: "string" }).notNull(),
    scheduledTime: time("scheduled_time"),
    status: mysqlEnum("status", BOOKING_STATUSES).notNull().default("scheduled"),
    notes: text("notes"),
    createdById: fk("created_by_id").references(() => users.id, { onDelete: "set null" }),
    /**
     * Equals vehicle_id while the booking is open, NULL otherwise. Its unique
     * index guarantees at most one open booking per vehicle.
     */
    openVehicleId: bigint("open_vehicle_id", { mode: "number", unsigned: true }).generatedAlwaysAs(
      sql`(case when \`status\` = 'scheduled' then \`vehicle_id\` else null end)`,
      { mode: "stored" },
    ),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("bookings_open_vehicle_uq").on(t.openVehicleId),
    index("bookings_vehicle_idx").on(t.vehicleId),
    index("bookings_status_date_idx").on(t.status, t.scheduledDate),
  ],
);

// ---------------------------------------------------------------------------
// Service records (completed services)

export const SERVICE_TYPES = ["booked", "walk_in"] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export const serviceRecords = mysqlTable(
  "service_records",
  {
    id: id(),
    vehicleId: fk("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "restrict" }),
    /** The booking this service fulfilled (NULL for walk-ins). */
    bookingId: fk("booking_id").references(() => bookings.id, { onDelete: "set null" }),
    type: mysqlEnum("type", SERVICE_TYPES).notNull(),
    serviceDate: date("service_date", { mode: "string" }).notNull(),
    odometerKm: int("odometer_km", { unsigned: true }).notNull(),
    notes: text("notes"),
    createdById: fk("created_by_id").references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("service_records_booking_uq").on(t.bookingId),
    index("service_records_vehicle_date_idx").on(t.vehicleId, t.serviceDate),
    index("service_records_date_idx").on(t.serviceDate),
  ],
);

// ---------------------------------------------------------------------------
// Relations (for db.query.* with `with`)

export const customersRelations = relations(customers, ({ many }) => ({ vehicles: many(vehicles) }));

export const vehiclesRelations = relations(vehicles, ({ one, many }) => ({
  customer: one(customers, { fields: [vehicles.customerId], references: [customers.id] }),
  bookings: many(bookings),
  serviceRecords: many(serviceRecords),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  vehicle: one(vehicles, { fields: [bookings.vehicleId], references: [vehicles.id] }),
  createdBy: one(users, { fields: [bookings.createdById], references: [users.id] }),
}));

export const serviceRecordsRelations = relations(serviceRecords, ({ one }) => ({
  vehicle: one(vehicles, { fields: [serviceRecords.vehicleId], references: [vehicles.id] }),
  booking: one(bookings, { fields: [serviceRecords.bookingId], references: [bookings.id] }),
  createdBy: one(users, { fields: [serviceRecords.createdById], references: [users.id] }),
}));

export type Customer = typeof customers.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type ServiceRecord = typeof serviceRecords.$inferSelect;
export type User = typeof users.$inferSelect;
