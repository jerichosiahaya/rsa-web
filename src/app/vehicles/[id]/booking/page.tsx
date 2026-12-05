import { ActionForm } from "@/components/ActionForm";
import { Field, Info, TextArea } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { daysBetween, displayDate, today } from "@/lib/dates";
import { hhmm } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { cancelBookingAction, createBookingAction, rescheduleBookingAction } from "@/server/actions/bookings";
import { loadVehicle } from "../load";

/** Creates a booking, or reschedules / cancels the open one. */
export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { vehicle, customer, openBooking } = await loadVehicle(params);
  const now = today();
  const due = vehicle.nextServiceDate ? daysBetween(now, vehicle.nextServiceDate) : null;

  return (
    <>
      <PageHeader
        title={openBooking ? "Ubah booking servis" : "Booking servis"}
        back={{ href: `/vehicles/${vehicle.id}`, label: vehicle.plateNumber ?? vehicle.vin }}
      />
      <div className="grid">
        <section className="card">
          {openBooking ? (
            <>
              <Info label="Nama pemesan" value={openBooking.contactName} />
              <Info label="Telepon pemesan" value={formatPhone(openBooking.contactPhone)} />
              <ActionForm
                action={rescheduleBookingAction.bind(null, openBooking.id)}
                submitLabel="Simpan perubahan"
                confirm="Ubah jadwal booking?"
              >
                <Field label="Tanggal Servis" name="scheduledDate" type="date" min={now} defaultValue={openBooking.scheduledDate} required />
                <Field label="Jam Servis" name="scheduledTime" type="time" defaultValue={hhmm(openBooking.scheduledTime)} required />
              </ActionForm>
              <h2>Batalkan</h2>
              <ActionForm
                action={cancelBookingAction.bind(null, openBooking.id)}
                submitLabel="Batalkan booking"
                variant="danger"
                confirm="Batalkan booking ini?"
              />
            </>
          ) : (
            <ActionForm action={createBookingAction.bind(null, vehicle.id)} submitLabel="Booking" confirm="Buat booking servis?">
              <Field label="Nama pemesan" name="contactName" defaultValue={customer.name} required />
              <Field label="Telepon pemesan" name="contactPhone" type="tel" defaultValue={formatPhone(customer.phone)} required />
              <Field label="Tanggal Servis" name="scheduledDate" type="date" min={now} required />
              <Field label="Jam Servis" name="scheduledTime" type="time" required />
              <TextArea label="Catatan" name="notes" />
            </ActionForm>
          )}
        </section>
        <section className="card">
          <h2>Data kendaraan</h2>
          <Info label="Pemilik" value={customer.name} />
          <Info label="Telepon" value={formatPhone(customer.phone)} />
          <Info label="Alamat" value={customer.address} />
          <Info label="No Polisi" value={vehicle.plateNumber} />
          <Info label="No Rangka" value={vehicle.vin} />
          <Info label="Tanggal beli" value={displayDate(vehicle.deliveryDate)} />
          <Info label="Servis terakhir" value={displayDate(vehicle.lastServiceDate)} />
          <Info label="Servis selanjutnya" value={displayDate(vehicle.nextServiceDate)} />
          <Info label="Due" value={due === null ? null : `${due} hari`} />
        </section>
      </div>
    </>
  );
}
