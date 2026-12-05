import { ActionForm } from "@/components/ActionForm";
import { Card, DetailItem, DetailList, DueChip } from "@/components/Display";
import { TopAppBar } from "@/components/Navigation";
import { TextAreaField, TextField } from "@/components/TextField";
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
      <TopAppBar title={openBooking ? "Ubah booking" : "Booking servis"} back={`/vehicles/${vehicle.id}`} />
      <div className="grid">
        {openBooking ? (
          <Card title="Jadwal booking" icon="event">
            <DetailList>
              <DetailItem icon="person" label="Pemesan" value={`${openBooking.contactName} · ${formatPhone(openBooking.contactPhone)}`} />
              <DetailItem icon="schedule" label="Jadwal saat ini" value={`${displayDate(openBooking.scheduledDate)}, ${hhmm(openBooking.scheduledTime)}`} />
            </DetailList>
            <ActionForm
              action={rescheduleBookingAction.bind(null, openBooking.id)}
              submitLabel="Simpan jadwal"
              confirm={{ title: "Ubah jadwal booking?", confirmLabel: "Simpan", icon: "calendar_month" }}
            >
              <div className="form-row">
                <TextField label="Tanggal servis" name="scheduledDate" type="date" min={now} defaultValue={openBooking.scheduledDate} required />
                <TextField label="Jam servis" name="scheduledTime" type="time" defaultValue={hhmm(openBooking.scheduledTime)} required />
              </div>
            </ActionForm>
            <ActionForm
              action={cancelBookingAction.bind(null, openBooking.id)}
              submitLabel="Batalkan booking"
              submitIcon="event_busy"
              variant="text"
              confirm={{ title: "Batalkan booking ini?", body: "Booking akan ditandai dibatalkan dan tetap tercatat di riwayat.", confirmLabel: "Batalkan booking", icon: "event_busy" }}
            />
          </Card>
        ) : (
          <Card title="Booking baru" icon="event">
            <ActionForm
              action={createBookingAction.bind(null, vehicle.id)}
              submitLabel="Booking"
              submitIcon="event_available"
              confirm={{ title: "Buat booking servis?", confirmLabel: "Booking", icon: "event_available" }}
            >
              <TextField label="Nama pemesan" name="contactName" defaultValue={customer.name} required />
              <TextField label="Telepon pemesan" name="contactPhone" type="tel" defaultValue={formatPhone(customer.phone)} required />
              <div className="form-row">
                <TextField label="Tanggal servis" name="scheduledDate" type="date" min={now} required />
                <TextField label="Jam servis" name="scheduledTime" type="time" required />
              </div>
              <TextAreaField label="Catatan" name="notes" />
            </ActionForm>
          </Card>
        )}

        <Card title="Kendaraan" icon="directions_car" variant="filled">
          <div style={{ marginBottom: 8 }}>
            <DueChip due={due} />
          </div>
          <DetailList>
            <DetailItem icon="person" label="Pemilik" value={`${customer.name} · ${formatPhone(customer.phone)}`} />
            <DetailItem icon="directions_car" label="No polisi · Model" value={`${vehicle.plateNumber ?? "-"} · ${vehicle.model}`} />
            <DetailItem icon="history" label="Servis terakhir" value={displayDate(vehicle.lastServiceDate)} />
            <DetailItem icon="event_available" label="Servis selanjutnya" value={displayDate(vehicle.nextServiceDate)} />
          </DetailList>
        </Card>
      </div>
    </>
  );
}
