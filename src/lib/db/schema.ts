// Drizzle mapping of the existing MySQL schema (see db/db.sql).
// Table and column names are kept as-is so existing data keeps working.
import { date, int, mysqlTable, varchar } from "drizzle-orm/mysql-core";

/** Customers. */
export const pelanggan = mysqlTable("pelanggan", {
  id: int("id").autoincrement().primaryKey(),
  nama: varchar("nama", { length: 250 }),
  alamat: varchar("alamat", { length: 250 }),
  telepon: varchar("telepon", { length: 250 }),
});

/** Cars, keyed by chassis number (VIN). `id` references the owning customer. */
export const mobil = mysqlTable("mobil", {
  noRangka: varchar("noRangka", { length: 250 }).primaryKey(),
  model: varchar("model", { length: 250 }).notNull(),
  noMesin: varchar("noMesin", { length: 250 }),
  noPolisi: varchar("noPolisi", { length: 250 }),
  deliveryDate: date("deliveryDate", { mode: "string" }),
  id: int("id")
    .notNull()
    .references(() => pelanggan.id),
});

/** Current service state of a car (one row per car). */
export const detailServis = mysqlTable("detail_servis", {
  noRangka: varchar("noRangka", { length: 250 })
    .primaryKey()
    .references(() => mobil.noRangka),
  tglServisTerakhir: date("tglServisTerakhir", { mode: "string" }),
  tglServisSelanjutnya: date("tglServisSelanjutnya", { mode: "string" }),
  // Stored as varchar in the legacy schema.
  kilometer: varchar("kilometer", { length: 250 }),
});

/** Booking and service history. */
export const riwayat = mysqlTable("riwayat", {
  idRiwayatBooking: int("idRiwayatBooking").autoincrement().primaryKey(),
  noRangka: varchar("noRangka", { length: 250 }).references(() => mobil.noRangka),
  tanggalServis: date("tanggalServis", { mode: "string" }),
  kilometer: int("kilometer"),
  namaBooking: varchar("namaBooking", { length: 250 }),
  noTeleponBooking: varchar("noTeleponBooking", { length: 250 }),
  jamBooking: varchar("jamBooking", { length: 250 }),
  /** 1 = walk-in service, 2 = booked in advance. */
  status: int("status"),
  /** 0 = open, 1 = service completed. */
  done: int("done").notNull().default(0),
});

export const RiwayatStatus = { WALK_IN: 1, BOOKED: 2 } as const;
