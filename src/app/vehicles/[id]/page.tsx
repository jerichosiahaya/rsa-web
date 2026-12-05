import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { Field, Info } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { addMonths, daysBetween, displayDate, SERVICE_INTERVAL_MONTHS, today } from "@/lib/dates";
import { hhmm, km } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { updateCustomerAction, updateVehicleAction } from "@/server/actions/vehicles";
import { loadVehicle } from "./load";

/** Upcoming service plan: every 6 months / +10,000 KM. */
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

export default async function VehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { vehicle, customer, openBooking } = await loadVehicle(params);
  const href = `/vehicles/${vehicle.id}`;
  const due = vehicle.nextServiceDate ? daysBetween(today(), vehicle.nextServiceDate) : null;

  return (
    <>
      <PageHeader
        title={`${vehicle.plateNumber ?? "-"} · ${customer.name}`}
        back={{ href: "/", label: "Beranda" }}
        actions={
          <>
            <Link href={`${href}/service`} className="btn btn-primary">
              Servis selesai
            </Link>
            <Link href={`${href}/booking`} className="btn">
              {openBooking ? "Ubah booking" : "Booking"}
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
          <Info label="Servis terakhir" value={displayDate(vehicle.lastServiceDate)} />
          <Info label="Servis selanjutnya" value={displayDate(vehicle.nextServiceDate)} />
          <Info label="Due" value={due === null ? null : `${due} hari`} />
          <Info label="Kilometer" value={km(vehicle.odometerKm)} />
          <Info
            label="Booking"
            value={openBooking ? `${displayDate(openBooking.scheduledDate)} ${hhmm(openBooking.scheduledTime)}` : null}
          />
          <p>
            <Link href={`${href}/edit`}>Ubah tanggal servis</Link>
          </p>
        </section>

        <section className="card">
          <h2>Pelanggan</h2>
          <ActionForm action={updateCustomerAction.bind(null, customer.id)} submitLabel="Simpan pelanggan">
            <Field label="Nama" name="name" defaultValue={customer.name} required />
            <Field label="Telepon" name="phone" type="tel" defaultValue={formatPhone(customer.phone)} required />
            <Field label="Alamat" name="address" defaultValue={customer.address ?? ""} />
          </ActionForm>
        </section>

        <section className="card">
          <h2>Mobil</h2>
          <Info label="No Rangka" value={vehicle.vin} />
          <ActionForm action={updateVehicleAction.bind(null, vehicle.id)} submitLabel="Simpan mobil">
            <Field label="No Polisi" name="plateNumber" defaultValue={vehicle.plateNumber ?? ""} required />
            <Field label="Model" name="model" defaultValue={vehicle.model} required />
            <Field label="No Mesin" name="engineNumber" defaultValue={vehicle.engineNumber ?? ""} />
            <Field label="Tanggal Beli" name="deliveryDate" type="date" defaultValue={vehicle.deliveryDate ?? ""} />
          </ActionForm>
        </section>
      </div>

      <h2>Rencana servis berkala</h2>
      {vehicle.odometerKm === null || !vehicle.lastServiceDate ? (
        <p className="alert alert-info">Belum ada data kilometer / servis terakhir.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Perkiraan Tanggal</th>
                <th>Servis Kilometer</th>
              </tr>
            </thead>
            <tbody>
              {servicePlan(vehicle.lastServiceDate, vehicle.odometerKm).map((p) => (
                <tr key={p.date}>
                  <td>{displayDate(p.date)}</td>
                  <td>{km(p.km)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
