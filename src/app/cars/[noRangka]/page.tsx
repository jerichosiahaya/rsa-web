import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { Field, Info } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { updateCar, updateCustomer } from "@/lib/actions";
import { addMonths, daysBetween, displayDate, SERVICE_INTERVAL_MONTHS, today } from "@/lib/dates";
import { getOpenBooking } from "@/lib/queries";
import { carHref, loadCar } from "./load";

/** Upcoming service plan: every 6 months / +10,000 KM (wrapping after 100,000 KM like the legacy app). */
function servicePlan(lastService: string, km: number) {
  const plan: { date: string; km: number }[] = [];
  let date = lastService;
  for (let i = 0; i < 10; i++) {
    plan.push({ date, km });
    date = addMonths(date, SERVICE_INTERVAL_MONTHS);
    km += 10_000;
    if (km > 100_000) km = 10_000;
  }
  return plan;
}

export default async function CarPage({ params }: { params: Promise<{ noRangka: string }> }) {
  const car = await loadCar(params);
  const booking = await getOpenBooking(car.noRangka);
  const href = carHref(car.noRangka);
  const due = car.tglServisSelanjutnya ? daysBetween(today(), car.tglServisSelanjutnya) : null;
  const km = car.kilometer ? Number(car.kilometer) : null;

  return (
    <>
      <PageHeader
        title={`${car.noPolisi ?? "-"} · ${car.nama ?? ""}`}
        back={{ href: "/", label: "Beranda" }}
        actions={
          <>
            <Link href={`${href}/service`} className="btn btn-primary">
              Servis selesai
            </Link>
            <Link href={`${href}/booking`} className="btn">
              {booking ? "Ubah booking" : "Booking"}
            </Link>
            <Link href={`${href}/history`} className="btn">
              Riwayat servis
            </Link>
          </>
        }
      />

      <div className="grid">
        <section className="card">
          <h2>Jadwal servis</h2>
          <Info label="Servis terakhir" value={displayDate(car.tglServisTerakhir)} />
          <Info label="Servis selanjutnya" value={displayDate(car.tglServisSelanjutnya)} />
          <Info label="Due" value={due === null ? null : `${due} hari`} />
          <Info label="Kilometer" value={km === null ? null : `${km.toLocaleString("id-ID")} KM`} />
          <Info
            label="Booking"
            value={booking ? `${displayDate(booking.tanggalServis)} ${booking.jamBooking ?? ""}` : null}
          />
          <p>
            <Link href={`${href}/edit`}>Ubah tanggal servis</Link>
          </p>
        </section>

        <section className="card">
          <h2>Pelanggan</h2>
          <ActionForm action={updateCustomer.bind(null, car.customerId)} submitLabel="Simpan pelanggan">
            <Field label="Nama" name="nama" defaultValue={car.nama ?? ""} required />
            <Field label="Alamat" name="alamat" defaultValue={car.alamat ?? ""} required />
            <Field label="Telepon" name="telepon" type="tel" defaultValue={car.telepon ?? ""} required />
          </ActionForm>
        </section>

        <section className="card">
          <h2>Mobil</h2>
          <Info label="No Rangka" value={car.noRangka} />
          <ActionForm action={updateCar.bind(null, car.noRangka)} submitLabel="Simpan mobil">
            <Field label="No Polisi" name="noPolisi" defaultValue={car.noPolisi ?? ""} required />
            <Field label="Model" name="model" defaultValue={car.model} required />
            <Field label="No Mesin" name="noMesin" defaultValue={car.noMesin ?? ""} />
            <Field label="Tanggal Beli" name="deliveryDate" type="date" defaultValue={car.deliveryDate ?? ""} />
          </ActionForm>
        </section>
      </div>

      <h2>Rencana servis berkala</h2>
      {km === null || !car.tglServisTerakhir ? (
        <p className="alert alert-info">Belum ada data kilometer / servis terakhir.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kilometer</th>
                <th>Tanggal Servis</th>
              </tr>
            </thead>
            <tbody>
              {servicePlan(car.tglServisTerakhir, km).map((p) => (
                <tr key={p.date}>
                  <td>{p.km.toLocaleString("id-ID")} KM</td>
                  <td>{displayDate(p.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
