import { PageHeader } from "@/components/PageHeader";
import { displayDate } from "@/lib/dates";
import { hhmm, km } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { getDb } from "@/server/db/client";
import { getVehicleHistory } from "@/server/services/vehicles";
import { loadVehicle } from "../load";

const STATUS_LABEL = { scheduled: "Terjadwal", completed: "Selesai", cancelled: "Dibatalkan" } as const;

export default async function HistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { vehicle } = await loadVehicle(params);
  const history = await getVehicleHistory(getDb(), vehicle.id);
  return (
    <>
      <PageHeader title={`Riwayat ${vehicle.plateNumber ?? vehicle.vin}`} back={{ href: `/vehicles/${vehicle.id}`, label: "Detail" }} />
      <h2>Servis</h2>
      {history.services.length === 0 ? (
        <p className="empty">Belum ada servis tercatat.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Jenis</th>
                <th>Kilometer</th>
                <th>Catatan</th>
              </tr>
            </thead>
            <tbody>
              {history.services.map((s) => (
                <tr key={s.id}>
                  <td>{displayDate(s.serviceDate)}</td>
                  <td>{s.type === "booked" ? "Booking" : "Langsung"}</td>
                  <td>{km(s.odometerKm)}</td>
                  <td>{s.notes ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h2>Booking</h2>
      {history.bookings.length === 0 ? (
        <p className="empty">Belum ada booking.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Jam</th>
                <th>Status</th>
                <th>Nama Pemesan</th>
                <th>Telepon Pemesan</th>
              </tr>
            </thead>
            <tbody>
              {history.bookings.map((b) => (
                <tr key={b.id}>
                  <td>{displayDate(b.scheduledDate)}</td>
                  <td>{hhmm(b.scheduledTime)}</td>
                  <td>{STATUS_LABEL[b.status]}</td>
                  <td>{b.contactName}</td>
                  <td>{formatPhone(b.contactPhone)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
