import { ActionForm } from "@/components/ActionForm";
import { Card, DetailItem, DetailList } from "@/components/Display";
import { TopAppBar } from "@/components/Navigation";
import { TextAreaField, TextField } from "@/components/TextField";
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
      <TopAppBar title="Servis selesai" back={`/vehicles/${vehicle.id}`} />
      <div className="grid">
        <Card title="Catat servis" icon="build">
          <ActionForm
            action={recordServiceAction.bind(null, vehicle.id)}
            submitLabel="Simpan"
            submitIcon="check_circle"
            confirm={{ title: "Tandai servis selesai?", body: openBooking ? "Booking aktif akan ditandai selesai." : "Dicatat sebagai servis langsung.", confirmLabel: "Simpan", icon: "build" }}
          >
            <TextField
              label="Pembacaan kilometer"
              name="odometerKm"
              inputMode="numeric"
              required
              autoFocus
              supporting={`Sebelumnya: ${km(vehicle.odometerKm)}`}
            />
            <div className="form-row">
              <TextField label="Tanggal servis" name="serviceDate" type="date" max={now} defaultValue={serviceDate} required />
              <TextField
                label="Servis selanjutnya"
                name="nextServiceDate"
                type="date"
                defaultValue={addMonths(serviceDate, SERVICE_INTERVAL_MONTHS)}
                required
                supporting={`Default ${SERVICE_INTERVAL_MONTHS} bulan`}
              />
            </div>
            <TextAreaField label="Catatan" name="notes" />
          </ActionForm>
        </Card>
        <Card title="Kendaraan" icon="directions_car" variant="filled">
          <DetailList>
            <DetailItem icon="person" label="Pemilik" value={customer.name} />
            <DetailItem icon="directions_car" label="No polisi · No rangka" value={`${vehicle.plateNumber ?? "-"} · ${vehicle.vin}`} />
            <DetailItem
              icon="event"
              label="Booking"
              value={openBooking ? `${displayDate(openBooking.scheduledDate)}, ${hhmm(openBooking.scheduledTime)} · ${openBooking.contactName}` : "Tanpa booking (servis langsung)"}
            />
            <DetailItem icon="speed" label="Kilometer terakhir" value={km(vehicle.odometerKm)} />
          </DetailList>
        </Card>
      </div>
    </>
  );
}
