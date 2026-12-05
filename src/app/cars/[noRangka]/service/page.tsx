import { ActionForm } from "@/components/ActionForm";
import { Field, Info } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { recordService } from "@/lib/actions";
import { addMonths, displayDate, SERVICE_INTERVAL_MONTHS, today } from "@/lib/dates";
import { getOpenBooking } from "@/lib/queries";
import { carHref, loadCar } from "../load";

/** Records a completed service (closes the open booking when there is one). */
export default async function RecordServicePage({ params }: { params: Promise<{ noRangka: string }> }) {
  const car = await loadCar(params);
  const booking = await getOpenBooking(car.noRangka);
  const now = today();
  // A booked service keeps its booked date unless it is in the future.
  const serviceDate = booking?.tanggalServis && booking.tanggalServis <= now ? booking.tanggalServis : now;
  const previousKm = car.kilometer ? Number(car.kilometer) : null;

  return (
    <>
      <PageHeader title="Servis selesai" back={{ href: carHref(car.noRangka), label: car.noPolisi ?? car.noRangka }} />
      <ActionForm action={recordService.bind(null, car.noRangka)} submitLabel="Simpan" confirm="Tandai servis selesai?">
        <Info label="Pemilik" value={car.nama} />
        <Info label="No Rangka" value={car.noRangka} />
        <Info
          label="Booking"
          value={booking ? `${displayDate(booking.tanggalServis)} ${booking.jamBooking ?? ""} (${booking.namaBooking ?? ""})` : "Tanpa booking"}
        />
        <Info label="Kilometer sebelumnya" value={previousKm === null ? null : `${previousKm.toLocaleString("id-ID")} KM`} />
        <Field label="Pembacaan kilometer" name="kilometer" inputMode="numeric" required autoFocus />
        <Field label="Tanggal servis" name="tanggalServis" type="date" max={now} defaultValue={serviceDate} required />
        <Field
          label="Servis selanjutnya"
          name="tanggalServisSelanjutnya"
          type="date"
          defaultValue={addMonths(serviceDate, SERVICE_INTERVAL_MONTHS)}
          required
          hint={`Default: ${SERVICE_INTERVAL_MONTHS} bulan setelah tanggal servis`}
        />
      </ActionForm>
    </>
  );
}
