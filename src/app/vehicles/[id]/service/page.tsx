import { ActionForm } from "@/components/ActionForm";
import { Field, Info, TextArea } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { addMonths, displayDate, SERVICE_INTERVAL_MONTHS, today } from "@/lib/dates";
import { hhmm, km } from "@/lib/format";
import { recordServiceAction } from "@/server/actions/bookings";
import { loadVehicle } from "../load";

/** Records a completed service (completes the open booking when there is one). */
export default async function RecordServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { vehicle, customer, openBooking } = await loadVehicle(params);
  const now = today();
  // A booked service defaults to its booked date unless that is in the future.
  const serviceDate = openBooking && openBooking.scheduledDate <= now ? openBooking.scheduledDate : now;

  return (
    <>
      <PageHeader title="Servis selesai" back={{ href: `/vehicles/${vehicle.id}`, label: vehicle.plateNumber ?? vehicle.vin }} />
      <ActionForm action={recordServiceAction.bind(null, vehicle.id)} submitLabel="Simpan" confirm="Tandai servis selesai?">
        <Info label="Pemilik" value={customer.name} />
        <Info label="No Rangka" value={vehicle.vin} />
        <Info
          label="Booking"
          value={
            openBooking
              ? `${displayDate(openBooking.scheduledDate)} ${hhmm(openBooking.scheduledTime)} (${openBooking.contactName})`
              : "Tanpa booking (servis langsung)"
          }
        />
        <Info label="Kilometer sebelumnya" value={km(vehicle.odometerKm)} />
        <Field label="Pembacaan kilometer" name="odometerKm" inputMode="numeric" required autoFocus />
        <Field label="Tanggal servis" name="serviceDate" type="date" max={now} defaultValue={serviceDate} required />
        <Field
          label="Servis selanjutnya"
          name="nextServiceDate"
          type="date"
          defaultValue={addMonths(serviceDate, SERVICE_INTERVAL_MONTHS)}
          required
          hint={`Default: ${SERVICE_INTERVAL_MONTHS} bulan setelah tanggal servis`}
        />
        <TextArea label="Catatan" name="notes" />
      </ActionForm>
    </>
  );
}
