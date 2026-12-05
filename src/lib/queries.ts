import "server-only";
import { and, asc, between, eq, gte, lte, type SQL } from "drizzle-orm";
import { db, detailServis, mobil, pelanggan, riwayat, RiwayatStatus } from "./db";
import { daysBetween, today } from "./dates";

export type ReminderRow = {
  customerId: number;
  noRangka: string;
  nama: string | null;
  telepon: string | null;
  noPolisi: string | null;
  tglServisTerakhir: string | null;
  tglServisSelanjutnya: string | null;
  /** Open booking (status=2, done=0), if any. */
  bookingId: number | null;
  bookingDate: string | null;
  /** Days until the booking, or until the next due service when not booked. */
  due: number | null;
};

/** Every car with its next service and open booking, for the dashboard. */
export async function getReminderRows(): Promise<ReminderRow[]> {
  const rows = await db
    .select({
      customerId: pelanggan.id,
      noRangka: mobil.noRangka,
      nama: pelanggan.nama,
      telepon: pelanggan.telepon,
      noPolisi: mobil.noPolisi,
      tglServisTerakhir: detailServis.tglServisTerakhir,
      tglServisSelanjutnya: detailServis.tglServisSelanjutnya,
      bookingId: riwayat.idRiwayatBooking,
      bookingDate: riwayat.tanggalServis,
    })
    .from(mobil)
    .innerJoin(pelanggan, eq(pelanggan.id, mobil.id))
    .innerJoin(detailServis, eq(detailServis.noRangka, mobil.noRangka))
    .leftJoin(
      riwayat,
      and(eq(riwayat.noRangka, mobil.noRangka), eq(riwayat.status, RiwayatStatus.BOOKED), eq(riwayat.done, 0)),
    )
    .orderBy(asc(detailServis.tglServisSelanjutnya));

  const now = today();
  return rows.map((r) => {
    const target = r.bookingDate ?? r.tglServisSelanjutnya;
    return { ...r, due: target ? daysBetween(now, target) : null };
  });
}

export type CarDetail = NonNullable<Awaited<ReturnType<typeof getCar>>>;

export async function getCar(noRangka: string) {
  const [row] = await db
    .select({
      customerId: pelanggan.id,
      nama: pelanggan.nama,
      alamat: pelanggan.alamat,
      telepon: pelanggan.telepon,
      noRangka: mobil.noRangka,
      model: mobil.model,
      noMesin: mobil.noMesin,
      noPolisi: mobil.noPolisi,
      deliveryDate: mobil.deliveryDate,
      tglServisTerakhir: detailServis.tglServisTerakhir,
      tglServisSelanjutnya: detailServis.tglServisSelanjutnya,
      kilometer: detailServis.kilometer,
    })
    .from(mobil)
    .innerJoin(pelanggan, eq(pelanggan.id, mobil.id))
    .leftJoin(detailServis, eq(detailServis.noRangka, mobil.noRangka))
    .where(eq(mobil.noRangka, noRangka))
    .limit(1);
  return row ?? null;
}

/** The open (not yet serviced) booking of a car, if any. */
export async function getOpenBooking(noRangka: string) {
  const [row] = await db
    .select()
    .from(riwayat)
    .where(and(eq(riwayat.noRangka, noRangka), eq(riwayat.status, RiwayatStatus.BOOKED), eq(riwayat.done, 0)))
    .orderBy(asc(riwayat.tanggalServis))
    .limit(1);
  return row ?? null;
}

export async function getHistory(noRangka: string) {
  const rows = await db
    .select()
    .from(riwayat)
    .where(eq(riwayat.noRangka, noRangka))
    .orderBy(asc(riwayat.tanggalServis));
  return { ongoing: rows.filter((r) => r.done === 0), done: rows.filter((r) => r.done === 1) };
}

const bookingColumns = {
  idRiwayatBooking: riwayat.idRiwayatBooking,
  noRangka: riwayat.noRangka,
  tanggalServis: riwayat.tanggalServis,
  jamBooking: riwayat.jamBooking,
  namaBooking: riwayat.namaBooking,
  noTeleponBooking: riwayat.noTeleponBooking,
  kilometer: riwayat.kilometer,
  done: riwayat.done,
  status: riwayat.status,
  customerId: pelanggan.id,
  nama: pelanggan.nama,
  alamat: pelanggan.alamat,
  telepon: pelanggan.telepon,
  noPolisi: mobil.noPolisi,
  noMesin: mobil.noMesin,
};

export type BookingRow = Awaited<ReturnType<typeof getBookings>>[number];

/** Booked services (status=2), with the days remaining until each. */
export async function getBookings() {
  const rows = await db
    .select(bookingColumns)
    .from(riwayat)
    .innerJoin(mobil, eq(mobil.noRangka, riwayat.noRangka))
    .innerJoin(pelanggan, eq(pelanggan.id, mobil.id))
    .where(eq(riwayat.status, RiwayatStatus.BOOKED))
    .orderBy(asc(riwayat.tanggalServis));
  const now = today();
  return rows.map((r) => ({ ...r, due: r.tanggalServis ? daysBetween(now, r.tanggalServis) : null }));
}

/** Completed services, optionally limited to a date range (inclusive). */
export async function getCompletedServices(from?: string, to?: string) {
  const conditions: SQL[] = [eq(riwayat.done, 1)];
  if (from && to) conditions.push(between(riwayat.tanggalServis, from, to));
  else if (from) conditions.push(gte(riwayat.tanggalServis, from));
  else if (to) conditions.push(lte(riwayat.tanggalServis, to));
  return db
    .select(bookingColumns)
    .from(riwayat)
    .innerJoin(mobil, eq(mobil.noRangka, riwayat.noRangka))
    .innerJoin(pelanggan, eq(pelanggan.id, mobil.id))
    .where(and(...conditions))
    .orderBy(asc(riwayat.tanggalServis));
}

/** Case-insensitive text filter over the fields staff usually search by. */
export function matchesQuery(
  q: string | undefined,
  ...fields: (string | null | undefined)[]
): boolean {
  if (!q) return true;
  const needle = q.trim().toLowerCase();
  return fields.some((f) => f?.toLowerCase().includes(needle));
}
