/**
 * Realistic demo data for development, demos and screenshots.
 *
 * Every car gets a simulated life: delivered on some date, a first service one
 * month later, then roughly every six months (with real-world jitter), until
 * today. Some owners stop coming back, so their cars become overdue. Upcoming
 * and overdue cars may have an open booking. The cars' current state (odometer,
 * last and next service) matches their history, exactly as `recordService`
 * would leave it.
 *
 * Output is deterministic for a given seed and "today".
 */
import { sql } from "drizzle-orm";
import { addDays, addMonths, daysBetween, FIRST_SERVICE_MONTHS, SERVICE_INTERVAL_MONTHS } from "@/lib/dates";
import { normalizePhone } from "@/lib/phone";
import type { Executor } from "../db/client";
import { bookings, customers, serviceRecords, vehicles } from "../db/schema";

export type DemoOptions = {
  /** Number of customers to create (cars are 1–3 per customer). */
  customers: number;
  /** Random seed; the same seed and today give the same data. */
  seed: number;
  /** Business date to build the data around (YYYY-MM-DD). */
  today: string;
  /** Users credited as creators of bookings and service records. */
  staffIds: number[];
};

export type DemoSummary = {
  customers: number;
  vehicles: number;
  serviceRecords: number;
  bookings: { scheduled: number; completed: number; cancelled: number };
  dueToday: number;
  dueNext7Days: number;
  overdue: number;
};

// ---------------------------------------------------------------- random

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = ReturnType<typeof makeRng>;
function makeRng(seed: number) {
  const next = mulberry32(seed);
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  return {
    next,
    int,
    chance: (p: number) => next() < p,
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)],
    /** Picks by weight: [[value, weight], ...]. */
    weighted: <T>(items: readonly (readonly [T, number])[]): T => {
      let r = next() * items.reduce((s, [, w]) => s + w, 0);
      for (const [v, w] of items) if ((r -= w) < 0) return v;
      return items[items.length - 1][0];
    },
  };
}

// ---------------------------------------------------------------- vocabulary

const FIRST_NAMES = [
  "Yohanes", "Maria", "Agustinus", "Yuliana", "Petrus", "Fransina", "Markus", "Yosina", "Daniel", "Ruth",
  "Budi", "Siti", "Agus", "Dewi", "Rudi", "Sri", "Hendra", "Wulan", "Andi", "Nur", "Ahmad", "Rina", "Joko",
  "Fitri", "Irfan", "Lestari", "Made", "Ketut", "Ferdinand", "Elisabeth", "Simon", "Novita", "Yakob", "Ester",
  "Bambang", "Ratna", "Arnold", "Sefnat", "Theresia", "Hasan", "Yanti", "Michael", "Grace", "Imanuel", "Debora",
];
const LAST_NAMES = [
  "Wenda", "Kogoya", "Wonda", "Rumbiak", "Mandowen", "Ayomi", "Itaar", "Kambu", "Rumere", "Sawaki",
  "Wambrauw", "Hamadi", "Ohee", "Youwe", "Mebri", "Rumbewas", "Krey", "Sanggenafa", "Fonataba", "Waromi",
  "Santoso", "Wijaya", "Saputra", "Pratama", "Hidayat", "Siregar", "Simanjuntak", "Pangaribuan", "Lumban Tobing",
  "Tanjung", "Nasution", "Harahap", "Situmorang", "Rahman", "Gunawan", "Setiawan", "Tamba", "Manuputty", "Latuheru",
  "Pattiasina", "Mahuze", "Gebze", "Kaize",
];
const COMPANIES = [
  "PT Papua Bangun Sejahtera", "CV Cenderawasih Jaya", "PT Sentani Logistik", "Dinas Perhubungan Kota Jayapura",
  "Dinas Kesehatan Kab. Jayapura", "PT Tanah Papua Konstruksi", "CV Teluk Youtefa Mandiri", "RSUD Abepura",
  "PT Hamadi Transport", "Koperasi Karyawan Waena", "PT Cycloop Energi", "Yayasan Pendidikan Kristen Jayapura",
  "CV Mitra Entrop", "PT Port Numbay Distribusi", "Bank Papua Cabang Sentani",
];
const STREETS = [
  "Jl. Raya Abepura", "Jl. Raya Sentani", "Jl. Ahmad Yani", "Jl. Percetakan", "Jl. Koti", "Jl. Baru Kotaraja",
  "Jl. Kamp Wolker", "Jl. Raya Waena", "Jl. Pasifik Permai", "Jl. Sam Ratulangi", "Jl. Trikora", "Jl. Padang Bulan",
  "Jl. Entrop", "Jl. Hamadi Rawa", "Jl. Argapura", "Jl. Tanah Hitam", "Jl. Skyline", "Jl. Youtefa",
];
const AREAS = ["Abepura", "Sentani", "Waena", "Kotaraja", "Entrop", "Hamadi", "Dok II", "Argapura", "Heram", "Jayapura Utara", "Doyo Baru"];
const MODELS = [
  ["Avanza 1.5 G", 18],
  ["Innova Zenix 2.0 V", 10],
  ["Kijang Innova 2.4 G", 9],
  ["Fortuner 2.4 VRZ", 8],
  ["Rush 1.5 S", 8],
  ["Hilux D-Cab 2.4 V", 9],
  ["Hilux S-Cab 2.4", 6],
  ["Calya 1.2 G", 7],
  ["Agya 1.2 GR", 6],
  ["Veloz 1.5 Q", 6],
  ["Raize 1.0 Turbo", 5],
  ["Yaris Cross 1.5 S", 3],
  ["HiAce Premio", 3],
  ["Land Cruiser 300", 1],
] as const;
const ENGINE_PREFIX: Record<string, string> = {
  Avanza: "2NR", "Innova Zenix": "M20A", "Kijang Innova": "2GD", Fortuner: "2GD", Rush: "2NR", Hilux: "2GD",
  Calya: "3NR", Agya: "1KR", Veloz: "2NR", Raize: "1KR", "Yaris Cross": "2NR", HiAce: "1GD", "Land Cruiser": "F33A",
};
const SERVICE_NOTES = [
  "Ganti oli mesin + filter oli", "Servis berkala, ganti filter udara", "Ganti oli + kampas rem depan",
  "Spooring & balancing", "Ganti aki", "Tune up, bersihkan throttle body", "Ganti oli + filter solar",
  "Cek AC, tambah freon", "Rotasi ban", "Ganti wiper & air radiator",
];
const VIN_CHARS = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789";
const TIMES = ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "13:00", "13:30", "14:00", "14:30", "15:00"];

function personName(r: Rng) {
  return `${r.pick(FIRST_NAMES)} ${r.pick(LAST_NAMES)}`;
}
function phone(r: Rng) {
  const prefix = r.pick(["0811", "0812", "0813", "0821", "0822", "0852", "0853", "0857", "0878"]);
  return normalizePhone(`${prefix}${r.int(1000000, 99999999)}`)!;
}
function plate(r: Rng, used: Set<string>) {
  for (;;) {
    const letters = Array.from({ length: r.int(1, 2) }, () => r.pick("ABCDEFGHJKLMNPRSTUVWXYZ".split(""))).join("");
    const p = `PA ${r.int(1, 9999)} ${letters}`;
    if (!used.has(p)) return used.add(p), p;
  }
}
function vin(r: Rng, used: Set<string>) {
  for (;;) {
    const v = `MHF${Array.from({ length: 14 }, () => r.pick(VIN_CHARS.split(""))).join("")}`;
    if (!used.has(v)) return used.add(v), v;
  }
}
function engineNumber(r: Rng, model: string) {
  const key = Object.keys(ENGINE_PREFIX).find((k) => model.startsWith(k)) ?? "2NR";
  return `${ENGINE_PREFIX[key]}${r.pick(["", "-", "X"])}${r.int(100000, 999999)}`;
}

// ---------------------------------------------------------------- simulation

type PlannedService = { date: string; km: number; booked: boolean; time: string; notes: string | null };
type PlannedVehicle = {
  vin: string;
  plate: string | null;
  model: string;
  engine: string | null;
  delivery: string;
  services: PlannedService[];
  cancelled: string[];
  odometer: number;
  lastService: string | null;
  nextService: string;
  openBooking: { date: string; time: string; contactName: string; contactPhone: string; notes: string | null } | null;
};

function planVehicle(r: Rng, today: string, owner: { name: string; phone: string; company: boolean }, used: { vins: Set<string>; plates: Set<string> }): PlannedVehicle {
  const model = r.weighted(MODELS);
  // Most cars are a few years old; some were delivered only weeks ago.
  const ageDays = r.weighted([
    [r.int(10, 60), 1],
    [r.int(61, 400), 3],
    [r.int(401, 1500), 5],
    [r.int(1501, 2900), 2],
  ] as const);
  const delivery = addDays(today, -ageDays);
  const kmPerMonth = owner.company ? r.int(1500, 3500) : r.int(600, 1800);
  // Roughly one in six owners stops servicing at the dealer at some point.
  const dropsOutAfter = r.chance(0.17) ? r.int(0, 6) : Infinity;

  const services: PlannedService[] = [];
  const cancelled: string[] = [];
  let due = addMonths(delivery, FIRST_SERVICE_MONTHS);
  let km = r.int(5, 60);
  let last = delivery;
  for (let i = 0; i < 40; i++) {
    // Owners come in a bit early or (more often) late.
    const actual = addDays(due, r.weighted([[r.int(-14, -1), 2], [r.int(0, 10), 5], [r.int(11, 60), 3]] as const));
    if (daysBetween(actual, today) <= 0 || i >= dropsOutAfter) break;
    km += Math.max(300, Math.round((daysBetween(last, actual) / 30.4) * kmPerMonth * (0.8 + r.next() * 0.4)));
    const booked = r.chance(0.6);
    if (r.chance(0.05)) cancelled.push(addDays(actual, -r.int(3, 20)));
    services.push({
      date: actual,
      km,
      booked,
      time: r.pick(TIMES),
      notes: r.chance(0.45) ? r.pick(SERVICE_NOTES) : null,
    });
    last = actual;
    due = addMonths(actual, SERVICE_INTERVAL_MONTHS);
  }

  const lastService = services.at(-1)?.date ?? null;
  const nextService = lastService ? addMonths(lastService, SERVICE_INTERVAL_MONTHS) : addMonths(delivery, FIRST_SERVICE_MONTHS);
  const untilDue = daysBetween(today, nextService);

  // Cars due soon (or recently overdue) often have a booking.
  let openBooking: PlannedVehicle["openBooking"] = null;
  if (untilDue >= -10 && untilDue <= 30 && r.chance(0.55)) {
    // Some land on today, so the "Booking hari ini" view has something to show.
    const date = Math.abs(untilDue) <= 10 && r.chance(0.25) ? today : addDays(nextService, r.int(-3, 4));
    const driver = owner.company || r.chance(0.15);
    openBooking = {
      // A booking slightly in the past is a no-show: it shows as "Terlewat".
      date: daysBetween(today, date) < -7 ? addDays(today, -r.int(1, 7)) : date,
      time: r.pick(TIMES),
      contactName: driver ? `${personName(r)}${owner.company ? "" : " (sopir)"}` : owner.name,
      contactPhone: driver ? phone(r) : owner.phone,
      notes: r.chance(0.3) ? r.pick(["Minta dijemput", "Sekalian cek AC", "Tunggu di dealer", "Ada bunyi di kaki-kaki"]) : null,
    };
  }

  return {
    vin: vin(r, used.vins),
    // A few brand-new cars are still waiting for their plates.
    plate: ageDays < 45 && r.chance(0.4) ? null : plate(r, used.plates),
    model,
    engine: r.chance(0.9) ? engineNumber(r, model) : null,
    delivery,
    services,
    cancelled,
    odometer: services.at(-1)?.km ?? km,
    lastService,
    nextService,
    openBooking,
  };
}

// ---------------------------------------------------------------- insert

/**
 * Inserts the demo data in one transaction. The caller decides whether the
 * database may be written to (see scripts/seed-demo.ts).
 */
export async function seedDemoData(db: Executor, opts: DemoOptions): Promise<DemoSummary> {
  if (opts.staffIds.length === 0) throw new Error("seedDemoData needs at least one user id");
  const r = makeRng(opts.seed);
  const used = { vins: new Set<string>(), plates: new Set<string>() };
  const summary: DemoSummary = {
    customers: 0,
    vehicles: 0,
    serviceRecords: 0,
    bookings: { scheduled: 0, completed: 0, cancelled: 0 },
    dueToday: 0,
    dueNext7Days: 0,
    overdue: 0,
  };
  const staff = () => r.pick(opts.staffIds);

  await db.transaction(async (tx) => {
    for (let c = 0; c < opts.customers; c++) {
      const company = r.chance(0.08);
      const owner = { name: company ? r.pick(COMPANIES) : personName(r), phone: phone(r), company };
      const [{ id: customerId }] = await tx
        .insert(customers)
        .values({
          name: owner.name,
          phone: owner.phone,
          address: r.chance(0.85) ? `${r.pick(STREETS)} No. ${r.int(1, 220)}, ${r.pick(AREAS)}` : null,
        })
        .$returningId();
      summary.customers++;

      const carCount = company ? r.int(2, 5) : r.weighted([[1, 85], [2, 12], [3, 3]] as const);
      for (let v = 0; v < carCount; v++) {
        const plan = planVehicle(r, opts.today, owner, used);
        const [{ id: vehicleId }] = await tx
          .insert(vehicles)
          .values({
            customerId,
            vin: plan.vin,
            plateNumber: plan.plate,
            model: plan.model,
            engineNumber: plan.engine,
            deliveryDate: plan.delivery,
            odometerKm: plan.odometer,
            lastServiceDate: plan.lastService,
            nextServiceDate: plan.nextService,
          })
          .$returningId();
        summary.vehicles++;
        const until = daysBetween(opts.today, plan.nextService);
        if (until === 0) summary.dueToday++;
        if (until >= 0 && until <= 7) summary.dueNext7Days++;
        if (until < 0) summary.overdue++;

        for (const date of plan.cancelled) {
          await tx.insert(bookings).values({
            vehicleId,
            contactName: owner.name,
            contactPhone: owner.phone,
            scheduledDate: date,
            scheduledTime: r.pick(TIMES),
            status: "cancelled",
            createdById: staff(),
          });
          summary.bookings.cancelled++;
        }

        const records: (typeof serviceRecords.$inferInsert)[] = [];
        for (const s of plan.services) {
          let bookingId: number | null = null;
          if (s.booked) {
            [{ id: bookingId }] = await tx
              .insert(bookings)
              .values({
                vehicleId,
                contactName: owner.name,
                contactPhone: owner.phone,
                scheduledDate: s.date,
                scheduledTime: s.time,
                status: "completed",
                createdById: staff(),
              })
              .$returningId();
            summary.bookings.completed++;
          }
          records.push({
            vehicleId,
            bookingId,
            type: s.booked ? "booked" : "walk_in",
            serviceDate: s.date,
            odometerKm: s.km,
            notes: s.notes,
            createdById: staff(),
          });
        }
        if (records.length) await tx.insert(serviceRecords).values(records);
        summary.serviceRecords += records.length;

        if (plan.openBooking) {
          const b = plan.openBooking;
          await tx.insert(bookings).values({
            vehicleId,
            contactName: b.contactName,
            contactPhone: b.contactPhone,
            scheduledDate: b.date,
            scheduledTime: b.time,
            notes: b.notes,
            status: "scheduled",
            createdById: staff(),
          });
          summary.bookings.scheduled++;
        }
      }
    }
  });
  return summary;
}

/** Number of rows in the business tables (customers, vehicles, bookings, service records). */
export async function countBusinessRows(db: Executor): Promise<number> {
  const [rows] = (await db.execute(
    sql`select (select count(*) from customers) + (select count(*) from vehicles) + (select count(*) from bookings) + (select count(*) from service_records) as n`,
  )) as unknown as [{ n: number | string }[]];
  return Number(rows[0].n);
}
