"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { checkCredentials, createSession, deleteSession, requireSession } from "./auth";
import { addMonths, nowTime, SERVICE_INTERVAL_MONTHS, today } from "./dates";
import { db, detailServis, mobil, pelanggan, riwayat, RiwayatStatus } from "./db";
import {
  firstError,
  formFields,
  kilometer,
  optionalDate,
  optionalKilometer,
  optionalText,
  phone,
  requiredDate,
  requiredText,
  time,
} from "./validation";

export type ActionState = { error?: string; success?: string } | undefined;

const carPath = (noRangka: string) => `/cars/${encodeURIComponent(noRangka)}`;

// ---------------------------------------------------------------------------
// Auth

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { username, password } = formFields(formData, ["username", "password"] as const);
  if (!checkCredentials(username, password)) {
    return { error: "Username atau password salah" };
  }
  await createSession(username);
  redirect("/");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

// ---------------------------------------------------------------------------
// Customers & cars

const newCustomerSchema = z
  .object({
    nama: requiredText("Nama"),
    alamat: requiredText("Alamat"),
    telepon: phone,
    noPolisi: requiredText("No polisi", 20),
    model: requiredText("Model"),
    noMesin: requiredText("No mesin"),
    noRangka: requiredText("No rangka").transform((v) => v.toUpperCase()),
    kilometer: optionalKilometer,
    tglBeli: requiredDate("Tanggal beli"),
    tglServisTerakhir: optionalDate("Tanggal servis terakhir"),
    tglServisSelanjutnya: optionalDate("Tanggal servis selanjutnya"),
  })
  .refine((v) => !v.tglServisTerakhir || v.tglServisTerakhir >= v.tglBeli, {
    message: "Tanggal servis tidak boleh sebelum tanggal beli",
  });

/** Registers a car, reusing the customer when name + phone already exist. */
export async function createCustomerWithCar(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const parsed = newCustomerSchema.safeParse(
    formFields(formData, [
      "nama", "alamat", "telepon", "noPolisi", "model", "noMesin", "noRangka",
      "kilometer", "tglBeli", "tglServisTerakhir", "tglServisSelanjutnya",
    ] as const),
  );
  if (!parsed.success) return { error: firstError(parsed.error) };
  const v = parsed.data;

  // Without a recorded service, assume first service one month after delivery.
  const nextService =
    v.tglServisSelanjutnya ??
    (v.tglServisTerakhir && v.tglServisTerakhir !== v.tglBeli
      ? addMonths(v.tglServisTerakhir, SERVICE_INTERVAL_MONTHS)
      : addMonths(v.tglServisTerakhir ?? v.tglBeli, 1));

  const result = await db.transaction(async (tx) => {
    const [existingCar] = await tx
      .select({ noRangka: mobil.noRangka })
      .from(mobil)
      .where(eq(mobil.noRangka, v.noRangka))
      .limit(1);
    if (existingCar) return { error: `Mobil dengan no rangka ${v.noRangka} sudah terdaftar` } as const;

    const [existingCustomer] = await tx
      .select({ id: pelanggan.id })
      .from(pelanggan)
      .where(and(eq(pelanggan.nama, v.nama), eq(pelanggan.telepon, v.telepon)))
      .limit(1);

    let customerId = existingCustomer?.id;
    if (customerId === undefined) {
      const [inserted] = await tx
        .insert(pelanggan)
        .values({ nama: v.nama, alamat: v.alamat, telepon: v.telepon })
        .$returningId();
      customerId = inserted.id;
    }

    await tx.insert(mobil).values({
      noRangka: v.noRangka,
      noMesin: v.noMesin,
      model: v.model,
      noPolisi: v.noPolisi,
      deliveryDate: v.tglBeli,
      id: customerId,
    });
    await tx.insert(detailServis).values({
      noRangka: v.noRangka,
      kilometer: v.kilometer === null ? null : String(v.kilometer),
      tglServisTerakhir: v.tglServisTerakhir,
      tglServisSelanjutnya: nextService,
    });
    return { ok: true } as const;
  });

  if ("error" in result) return { error: result.error };
  revalidatePath("/");
  redirect(carPath(v.noRangka));
}

const customerSchema = z.object({
  nama: requiredText("Nama"),
  alamat: requiredText("Alamat"),
  telepon: phone,
});

export async function updateCustomer(
  customerId: number,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireSession();
  if (!Number.isSafeInteger(customerId)) return { error: "Pelanggan tidak valid" };
  const parsed = customerSchema.safeParse(formFields(formData, ["nama", "alamat", "telepon"] as const));
  if (!parsed.success) return { error: firstError(parsed.error) };

  await db.update(pelanggan).set(parsed.data).where(eq(pelanggan.id, customerId));
  revalidatePath("/", "layout");
  return { success: "Data pelanggan disimpan" };
}

const carSchema = z.object({
  model: requiredText("Model"),
  noMesin: optionalText(),
  noPolisi: requiredText("No polisi", 20),
  deliveryDate: optionalDate("Tanggal beli"),
});

export async function updateCar(noRangka: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const parsed = carSchema.safeParse(formFields(formData, ["model", "noMesin", "noPolisi", "deliveryDate"] as const));
  if (!parsed.success) return { error: firstError(parsed.error) };

  await db.update(mobil).set(parsed.data).where(eq(mobil.noRangka, noRangka));
  revalidatePath("/", "layout");
  return { success: "Data mobil disimpan" };
}

const serviceDatesSchema = z.object({
  tglServisTerakhir: optionalDate("Tanggal servis terakhir"),
  tglServisSelanjutnya: requiredDate("Tanggal servis selanjutnya"),
});

export async function updateServiceDates(
  noRangka: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireSession();
  const parsed = serviceDatesSchema.safeParse(
    formFields(formData, ["tglServisTerakhir", "tglServisSelanjutnya"] as const),
  );
  if (!parsed.success) return { error: firstError(parsed.error) };

  await db.update(detailServis).set(parsed.data).where(eq(detailServis.noRangka, noRangka));
  revalidatePath("/", "layout");
  redirect(carPath(noRangka));
}

// ---------------------------------------------------------------------------
// Bookings & services

const bookingSchema = z.object({
  namaBooking: requiredText("Nama pemesan"),
  noTeleponBooking: phone,
  tanggalServis: requiredDate("Tanggal servis"),
  jamBooking: time,
});

export async function createBooking(noRangka: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const parsed = bookingSchema.safeParse(
    formFields(formData, ["namaBooking", "noTeleponBooking", "tanggalServis", "jamBooking"] as const),
  );
  if (!parsed.success) return { error: firstError(parsed.error) };
  if (parsed.data.tanggalServis < today()) return { error: "Tanggal servis tidak boleh di masa lalu" };

  const [open] = await db
    .select({ id: riwayat.idRiwayatBooking })
    .from(riwayat)
    .where(and(eq(riwayat.noRangka, noRangka), eq(riwayat.status, RiwayatStatus.BOOKED), eq(riwayat.done, 0)))
    .limit(1);
  if (open) return { error: "Mobil ini sudah memiliki booking yang belum selesai" };

  await db.insert(riwayat).values({
    noRangka,
    ...parsed.data,
    kilometer: null,
    status: RiwayatStatus.BOOKED,
    done: 0,
  });
  revalidatePath("/", "layout");
  redirect("/bookings");
}

const bookingUpdateSchema = bookingSchema.pick({ tanggalServis: true, jamBooking: true });

export async function updateBooking(bookingId: number, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const parsed = bookingUpdateSchema.safeParse(formFields(formData, ["tanggalServis", "jamBooking"] as const));
  if (!parsed.success) return { error: firstError(parsed.error) };

  await db
    .update(riwayat)
    .set(parsed.data)
    .where(and(eq(riwayat.idRiwayatBooking, bookingId), eq(riwayat.done, 0)));
  revalidatePath("/", "layout");
  redirect("/bookings");
}

const recordServiceSchema = z
  .object({
    kilometer,
    tanggalServis: requiredDate("Tanggal servis"),
    tanggalServisSelanjutnya: requiredDate("Tanggal servis selanjutnya"),
  })
  .refine((v) => v.tanggalServisSelanjutnya > v.tanggalServis, {
    message: "Servis selanjutnya harus setelah tanggal servis",
  });

/**
 * Marks a service as done. Completes the open booking when there is one,
 * otherwise records a walk-in service. Also moves the car's service dates on.
 */
export async function recordService(noRangka: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const parsed = recordServiceSchema.safeParse(
    formFields(formData, ["kilometer", "tanggalServis", "tanggalServisSelanjutnya"] as const),
  );
  if (!parsed.success) return { error: firstError(parsed.error) };
  const v = parsed.data;
  if (v.tanggalServis > today()) return { error: "Tanggal servis tidak boleh di masa depan" };

  const result = await db.transaction(async (tx) => {
    const [car] = await tx
      .select({ kilometer: detailServis.kilometer, nama: pelanggan.nama, telepon: pelanggan.telepon })
      .from(mobil)
      .innerJoin(pelanggan, eq(pelanggan.id, mobil.id))
      .leftJoin(detailServis, eq(detailServis.noRangka, mobil.noRangka))
      .where(eq(mobil.noRangka, noRangka))
      .limit(1);
    if (!car) return { error: "Mobil tidak ditemukan" } as const;

    const previousKm = Number(car.kilometer ?? "") || 0;
    if (v.kilometer <= previousKm) {
      return { error: `Kilometer harus lebih besar dari pembacaan sebelumnya (${previousKm.toLocaleString("id-ID")} KM)` } as const;
    }

    const [open] = await tx
      .select({ id: riwayat.idRiwayatBooking })
      .from(riwayat)
      .where(and(eq(riwayat.noRangka, noRangka), eq(riwayat.status, RiwayatStatus.BOOKED), eq(riwayat.done, 0)))
      .limit(1);

    if (open) {
      await tx
        .update(riwayat)
        .set({ kilometer: v.kilometer, tanggalServis: v.tanggalServis, done: 1 })
        .where(eq(riwayat.idRiwayatBooking, open.id));
    } else {
      await tx.insert(riwayat).values({
        noRangka,
        tanggalServis: v.tanggalServis,
        kilometer: v.kilometer,
        namaBooking: car.nama,
        noTeleponBooking: car.telepon,
        jamBooking: nowTime(),
        status: RiwayatStatus.WALK_IN,
        done: 1,
      });
    }

    const values = {
      tglServisTerakhir: v.tanggalServis,
      tglServisSelanjutnya: v.tanggalServisSelanjutnya,
      kilometer: String(v.kilometer),
    };
    await tx
      .insert(detailServis)
      .values({ noRangka, ...values })
      .onDuplicateKeyUpdate({ set: values });
    return { ok: true } as const;
  });

  if ("error" in result) return { error: result.error };
  revalidatePath("/", "layout");
  redirect(carPath(noRangka));
}
