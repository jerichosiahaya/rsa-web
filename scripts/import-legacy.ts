/**
 * One-off import from the legacy PHP schema (pelanggan, mobil, detail_servis,
 * riwayat) into the v2 schema. The target database must already be migrated
 * and must not contain any vehicles yet.
 *
 *   LEGACY_DATABASE_URL=mysql://user:pass@host/tes_reminder npm run db:import-legacy
 *   (add -- --dry-run to roll back at the end and only print the report)
 *
 * Mapping:
 *   pelanggan               -> customers (ids preserved)
 *   mobil + detail_servis   -> vehicles
 *   riwayat status=2 done=0 -> bookings (scheduled)
 *   riwayat status=2 done=1 -> bookings (completed) + service_records (booked)
 *   riwayat status=1        -> service_records (walk_in)
 */
import mysql from "mysql2/promise";
import { parseArgs } from "node:util";
import { isIsoDate } from "../src/lib/dates";
import { normalizePhone } from "../src/lib/phone";
import { createDb, createPool } from "../src/server/db/client";
import { bookings, customers, serviceRecords, vehicles } from "../src/server/db/schema";

type LegacyCustomer = { id: number; nama: string | null; alamat: string | null; telepon: string | null };
type LegacyVehicle = {
  noRangka: string; model: string | null; noMesin: string | null; noPolisi: string | null;
  deliveryDate: string | null; id: number; tglServisTerakhir: string | null;
  tglServisSelanjutnya: string | null; kilometer: string | null;
};
type LegacyHistory = {
  idRiwayatBooking: number; noRangka: string | null; tanggalServis: string | null; kilometer: number | null;
  namaBooking: string | null; noTeleponBooking: string | null; jamBooking: string | null;
  status: number | null; done: number;
};

class DryRun extends Error {}

const clean = (v: string | null | undefined, max: number) => {
  const s = (v ?? "").trim();
  return s && s !== "-" ? s.slice(0, max) : null;
};
const date = (v: string | null) => (v && isIsoDate(v) ? v : null);
const km = (v: string | number | null) => {
  const n = Number(String(v ?? "").replace(/\D/g, ""));
  return String(v ?? "").replace(/\D/g, "") !== "" && Number.isSafeInteger(n) ? n : null;
};
/** Legacy fields sometimes hold several numbers ("0812-1, 0813-2"); keep the first valid one. */
const firstPhone = (v: string | null) => {
  for (const part of (v ?? "").split(/[,;/]|-(?=\s*[0+])/)) {
    const n = normalizePhone(part);
    if (n) return n;
  }
  return null;
};
const vinOf = (v: string | null) => (v ?? "").trim().toUpperCase().replace(/\s+/g, "");
const timeOf = (v: string | null) => {
  const m = /^(\d{1,2}):(\d{2})/.exec((v ?? "").trim());
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? `${m[1].padStart(2, "0")}:${m[2]}:00` : null;
};

async function chunked<T>(rows: T[], size: number, fn: (chunk: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += size) await fn(rows.slice(i, i + size));
}

async function main() {
  const { values } = parseArgs({ options: { "dry-run": { type: "boolean", default: false } } });
  const legacyUrl = process.env.LEGACY_DATABASE_URL;
  if (!legacyUrl) throw new Error("LEGACY_DATABASE_URL is not set");

  const legacy = await mysql.createConnection({ uri: legacyUrl, dateStrings: true });
  const pool = createPool();
  const db = createDb(pool);
  const warnings: string[] = [];
  const counts = { customers: 0, vehicles: 0, bookings: 0, serviceRecords: 0, skipped: 0 };

  try {
    const [[{ n }]] = (await pool.query("select count(*) as n from vehicles")) as unknown as [[{ n: number }]];
    if (Number(n) > 0) throw new Error("Target database already has vehicles; import aborted.");

    const [legacyCustomers] = await legacy.query<mysql.RowDataPacket[]>("select * from pelanggan order by id");
    const [legacyVehicles] = await legacy.query<mysql.RowDataPacket[]>(
      `select m.*, d.tglServisTerakhir, d.tglServisSelanjutnya, d.kilometer
       from mobil m left join detail_servis d on d.noRangka = m.noRangka order by m.noRangka`,
    );
    const [legacyHistory] = await legacy.query<mysql.RowDataPacket[]>(
      "select * from riwayat order by tanggalServis, idRiwayatBooking",
    );

    await db.transaction(async (tx) => {
      // Customers
      const customerRows = (legacyCustomers as LegacyCustomer[]).map((c) => {
        const phone = firstPhone(c.telepon);
        if (!phone) warnings.push(`customer #${c.id}: invalid phone "${c.telepon ?? ""}" stored as-is`);
        return {
          id: c.id,
          name: clean(c.nama, 150) ?? "(tanpa nama)",
          phone: phone ?? (c.telepon ?? "").replace(/\D/g, "").slice(0, 20),
          address: clean(c.alamat, 255),
        };
      });
      const customerById = new Map(customerRows.map((c) => [c.id, c]));
      await chunked(customerRows, 500, (chunk) => tx.insert(customers).values(chunk));
      counts.customers = customerRows.length;

      // Vehicles
      const vehicleIdByVin = new Map<string, number>();
      const customerIdByVin = new Map<string, number>();
      for (const v of legacyVehicles as LegacyVehicle[]) {
        const vin = vinOf(v.noRangka);
        if (!vin || vin.length > 32 || vehicleIdByVin.has(vin) || !customerById.has(v.id)) {
          warnings.push(`vehicle "${v.noRangka}": skipped (empty/duplicate VIN or unknown customer)`);
          counts.skipped++;
          continue;
        }
        const [row] = await tx
          .insert(vehicles)
          .values({
            customerId: v.id,
            vin,
            engineNumber: clean(v.noMesin, 50),
            plateNumber: clean(v.noPolisi, 20)?.toUpperCase() ?? null,
            model: clean(v.model, 100) ?? "-",
            deliveryDate: date(v.deliveryDate),
            odometerKm: km(v.kilometer),
            lastServiceDate: date(v.tglServisTerakhir),
            nextServiceDate: date(v.tglServisSelanjutnya),
          })
          .$returningId();
        vehicleIdByVin.set(vin, row.id);
        customerIdByVin.set(vin, v.id);
        counts.vehicles++;
      }

      // History
      const openBookingVehicles = new Set<number>();
      for (const h of legacyHistory as LegacyHistory[]) {
        const vehicleId = vehicleIdByVin.get(vinOf(h.noRangka));
        const serviceDate = date(h.tanggalServis);
        if (!vehicleId || !serviceDate) {
          warnings.push(`riwayat #${h.idRiwayatBooking}: skipped (unknown vehicle or missing date)`);
          counts.skipped++;
          continue;
        }
        const customer = customerById.get(customerIdByVin.get(vinOf(h.noRangka))!)!;
        const odometer = km(h.kilometer);

        if (h.status === 2) {
          let status: "scheduled" | "completed" | "cancelled" = h.done === 1 ? "completed" : "scheduled";
          if (status === "scheduled" && openBookingVehicles.has(vehicleId)) {
            warnings.push(`riwayat #${h.idRiwayatBooking}: second open booking for vehicle, imported as cancelled`);
            status = "cancelled";
          }
          if (status === "scheduled") openBookingVehicles.add(vehicleId);
          const [booking] = await tx
            .insert(bookings)
            .values({
              vehicleId,
              contactName: clean(h.namaBooking, 150) ?? customer.name,
              contactPhone: firstPhone(h.noTeleponBooking) ?? customer.phone,
              scheduledDate: serviceDate,
              scheduledTime: timeOf(h.jamBooking),
              status,
            })
            .$returningId();
          counts.bookings++;
          if (status === "completed") {
            await tx.insert(serviceRecords).values({
              vehicleId,
              bookingId: booking.id,
              type: "booked",
              serviceDate,
              odometerKm: odometer ?? 0,
              notes: odometer === null ? "Diimpor tanpa data kilometer" : null,
            });
            counts.serviceRecords++;
          }
        } else if (h.done === 1) {
          await tx.insert(serviceRecords).values({
            vehicleId,
            type: "walk_in",
            serviceDate,
            odometerKm: odometer ?? 0,
            notes: odometer === null ? "Diimpor tanpa data kilometer" : null,
          });
          counts.serviceRecords++;
        } else {
          warnings.push(`riwayat #${h.idRiwayatBooking}: unknown status ${h.status}/done ${h.done}, skipped`);
          counts.skipped++;
        }
      }

      if (values["dry-run"]) throw new DryRun();
    });
    console.log("Import committed.");
  } catch (err) {
    if (!(err instanceof DryRun)) throw err;
    console.log("Dry run: all changes rolled back.");
  } finally {
    console.log(counts);
    if (warnings.length) {
      console.log(`${warnings.length} warning(s):`);
      for (const w of warnings.slice(0, 50)) console.log(`  - ${w}`);
      if (warnings.length > 50) console.log(`  ... and ${warnings.length - 50} more`);
    }
    await legacy.end();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
