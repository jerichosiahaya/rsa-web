import { ActionForm } from "@/components/ActionForm";
import { Button } from "@/components/Button";
import { Notice } from "@/components/Notice";
import { Card, DetailItem, DetailList, DueChip } from "@/components/Display";
import { TopAppBar } from "@/components/Navigation";
import { TextField } from "@/components/TextField";
import { addMonths, daysBetween, displayDate, SERVICE_INTERVAL_MONTHS, today } from "@/lib/dates";
import { hhmm, km } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { whatsappReminderUrl } from "@/lib/whatsapp";
import { updateCustomerAction, updateVehicleAction } from "@/server/actions/vehicles";
import { loadVehicle } from "./load";

/** Upcoming service plan: every 6 months, at the next 10,000 KM milestone. */
function servicePlan(lastService: string, odometer: number) {
  const plan: { date: string; km: number }[] = [];
  let date = lastService;
  let reading = odometer;
  for (let i = 1; i <= 10; i++) {
    date = addMonths(date, SERVICE_INTERVAL_MONTHS);
    reading = (Math.floor(reading / 10_000) + 1) * 10_000;
    plan.push({ date, km: reading });
  }
  return plan;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { vehicle } = await loadVehicle(params);
  return { title: vehicle.plateNumber ?? vehicle.vin };
}

export default async function VehiclePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { vehicle, customer, openBooking } = await loadVehicle(params);
  const { notice } = await searchParams;
  const href = `/vehicles/${vehicle.id}`;
  const due = vehicle.nextServiceDate ? daysBetween(today(), vehicle.nextServiceDate) : null;
  const wa = whatsappReminderUrl({
    phone: customer.phone,
    name: customer.name,
    plateNumber: vehicle.plateNumber,
    dealerName: process.env.DEALER_NAME || "CV Kombos Toyota Jayapura",
  });

  return (
    <>
      <TopAppBar
        title={`${vehicle.plateNumber ?? vehicle.vin} · ${customer.name}`}
        back="/"
        actions={
          <>
            {wa && (
              <Button variant="outlined" icon="chat" href={wa} external>
                WhatsApp
              </Button>
            )}
            <Button variant="outlined" icon="history" href={`${href}/history`}>
              Riwayat
            </Button>
            <Button variant="tonal" icon={openBooking ? "edit" : "event"} href={`${href}/booking`}>
              {openBooking ? "Ubah booking" : "Booking"}
            </Button>
            <Button icon="build" href={`${href}/service`}>
              Servis selesai
            </Button>
          </>
        }
      />
      <Notice code={notice} />

      <div className="grid">
        <Card
          title="Jadwal servis"
          icon="calendar_month"
          variant="filled"
          actions={
            <Button variant="text" icon="edit" href={`${href}/edit`}>
              Ubah tanggal
            </Button>
          }
        >
          <div style={{ marginBottom: 8 }}>
            <DueChip due={openBooking ? daysBetween(today(), openBooking.scheduledDate) : due} />
          </div>
          <DetailList>
            <DetailItem icon="event_available" label="Servis selanjutnya" value={displayDate(vehicle.nextServiceDate)} />
            <DetailItem icon="history" label="Servis terakhir" value={displayDate(vehicle.lastServiceDate)} />
            <DetailItem icon="speed" label="Kilometer" value={km(vehicle.odometerKm)} />
            <DetailItem
              icon="event"
              label="Booking"
              value={openBooking ? `${displayDate(openBooking.scheduledDate, { weekday: true })}, ${hhmm(openBooking.scheduledTime)} · ${openBooking.contactName}` : null}
            />
          </DetailList>
        </Card>

        <Card title="Pelanggan" icon="person">
          <ActionForm action={updateCustomerAction.bind(null, customer.id)} submitLabel="Simpan" variant="tonal">
            <TextField label="Nama" name="name" id="c-name" defaultValue={customer.name} required />
            <TextField label="Telepon" name="phone" id="c-phone" type="tel" defaultValue={formatPhone(customer.phone)} required />
            <TextField label="Alamat" name="address" id="c-address" defaultValue={customer.address ?? ""} />
          </ActionForm>
        </Card>

        <Card title="Mobil" icon="directions_car">
          <ActionForm action={updateVehicleAction.bind(null, vehicle.id)} submitLabel="Simpan" variant="tonal">
            <TextField label="No rangka (VIN)" name="vin" id="v-vin" defaultValue={vehicle.vin} readOnly supporting="Tidak bisa diubah" />
            <div className="form-row">
              <TextField label="No polisi" name="plateNumber" id="v-plate" defaultValue={vehicle.plateNumber ?? ""} required />
              <TextField label="Model" name="model" id="v-model" defaultValue={vehicle.model} required />
            </div>
            <div className="form-row">
              <TextField label="No mesin" name="engineNumber" id="v-engine" defaultValue={vehicle.engineNumber ?? ""} />
              <TextField label="Tanggal beli" name="deliveryDate" id="v-delivery" type="date" defaultValue={vehicle.deliveryDate ?? ""} />
            </div>
          </ActionForm>
        </Card>
      </div>

      <h2 className="section-title">Rencana servis berkala</h2>
      {vehicle.odometerKm === null || !vehicle.lastServiceDate ? (
        <p className="text-secondary">Rencana muncul setelah ada data kilometer dan servis terakhir.</p>
      ) : (
        <div className="table-card">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Perkiraan tanggal</th>
                <th className="num">Servis kilometer</th>
              </tr>
            </thead>
            <tbody>
              {servicePlan(vehicle.lastServiceDate, vehicle.odometerKm).map((p, i) => (
                <tr key={p.date}>
                  <td className="muted">{i + 1}</td>
                  <td>{displayDate(p.date)}</td>
                  <td className="num">{km(p.km)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
