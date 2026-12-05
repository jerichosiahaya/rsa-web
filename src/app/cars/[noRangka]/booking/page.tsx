import { ActionForm } from "@/components/ActionForm";
import { Field, Info } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { createBooking, updateBooking } from "@/lib/actions";
import { daysBetween, displayDate, today } from "@/lib/dates";
import { getOpenBooking } from "@/lib/queries";
import { carHref, loadCar } from "../load";

/** Creates a booking, or reschedules the open one if it exists. */
export default async function BookingPage({ params }: { params: Promise<{ noRangka: string }> }) {
  const car = await loadCar(params);
  const booking = await getOpenBooking(car.noRangka);
  const now = today();
  const due = car.tglServisSelanjutnya ? daysBetween(now, car.tglServisSelanjutnya) : null;

  return (
    <>
      <PageHeader
        title={booking ? "Ubah booking servis" : "Booking servis"}
        back={{ href: carHref(car.noRangka), label: car.noPolisi ?? car.noRangka }}
      />
      <div className="grid">
        <section className="card">
          {booking ? (
            <ActionForm
              action={updateBooking.bind(null, booking.idRiwayatBooking)}
              submitLabel="Simpan perubahan"
              confirm="Ubah jadwal booking?"
            >
              <Info label="Nama pemesan" value={booking.namaBooking} />
              <Info label="Telepon pemesan" value={booking.noTeleponBooking} />
              <Field label="Tanggal Servis" name="tanggalServis" type="date" defaultValue={booking.tanggalServis ?? ""} required />
              <Field label="Jam Servis" name="jamBooking" type="time" defaultValue={booking.jamBooking ?? ""} required />
            </ActionForm>
          ) : (
            <ActionForm action={createBooking.bind(null, car.noRangka)} submitLabel="Booking" confirm="Buat booking servis?">
              <Field label="Nama pemesan" name="namaBooking" defaultValue={car.nama ?? ""} required />
              <Field label="Telepon pemesan" name="noTeleponBooking" type="tel" defaultValue={car.telepon ?? ""} required />
              <Field label="Tanggal Servis" name="tanggalServis" type="date" min={now} required />
              <Field label="Jam Servis" name="jamBooking" type="time" required />
            </ActionForm>
          )}
        </section>
        <section className="card">
          <h2>Data kendaraan</h2>
          <Info label="Pemilik" value={car.nama} />
          <Info label="Telepon" value={car.telepon} />
          <Info label="Alamat" value={car.alamat} />
          <Info label="No Polisi" value={car.noPolisi} />
          <Info label="No Rangka" value={car.noRangka} />
          <Info label="Tanggal beli" value={displayDate(car.deliveryDate)} />
          <Info label="Servis terakhir" value={displayDate(car.tglServisTerakhir)} />
          <Info label="Servis selanjutnya" value={displayDate(car.tglServisSelanjutnya)} />
          <Info label="Due" value={due === null ? null : `${due} hari`} />
        </section>
      </div>
    </>
  );
}
