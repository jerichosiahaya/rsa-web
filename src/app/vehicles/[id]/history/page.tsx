import { Chip, EmptyState } from "@/components/Display";
import { TopAppBar } from "@/components/Navigation";
import { displayDate } from "@/lib/dates";
import { hhmm, km } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { getDb } from "@/server/db/client";
import { getVehicleHistory } from "@/server/services/vehicles";
import { loadVehicle } from "../load";

const STATUS = {
  scheduled: { label: "Terjadwal", tone: "primary" },
  completed: { label: "Selesai", tone: "secondary" },
  cancelled: { label: "Dibatalkan", tone: "neutral" },
} as const;

export default async function HistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { vehicle } = await loadVehicle(params);
  const history = await getVehicleHistory(getDb(), vehicle.id);
  return (
    <>
      <TopAppBar title={`Riwayat · ${vehicle.plateNumber ?? vehicle.vin}`} back={`/vehicles/${vehicle.id}`} />

      <h2 className="section-title">Servis</h2>
      <div className="table-card">
        {history.services.length === 0 ? (
          <EmptyState icon="build" title="Belum ada servis tercatat" />
        ) : (
          <div className="table-scroll">
            <table className="table stack">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Jenis</th>
                  <th className="num">Kilometer</th>
                  <th>Catatan</th>
                </tr>
              </thead>
              <tbody>
                {history.services.map((s) => (
                  <tr key={s.id}>
                    <td className="strong">{displayDate(s.serviceDate)}</td>
                    <td>
                      <Chip tone={s.type === "booked" ? "secondary" : "neutral"}>{s.type === "booked" ? "Booking" : "Langsung"}</Chip>
                    </td>
                    <td className="num" data-label="Kilometer">{km(s.odometerKm)}</td>
                    <td className="muted" data-label="Catatan">{s.notes ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <h2 className="section-title">Booking</h2>
      <div className="table-card">
        {history.bookings.length === 0 ? (
          <EmptyState icon="event" title="Belum ada booking" />
        ) : (
          <div className="table-scroll">
            <table className="table stack">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Jam</th>
                  <th>Pemesan</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="strong">{displayDate(b.scheduledDate)}</td>
                    <td data-label="Jam">{hhmm(b.scheduledTime)}</td>
                    <td>
                      {b.contactName}
                      <div className="muted">{formatPhone(b.contactPhone)}</div>
                    </td>
                    <td>
                      <Chip tone={STATUS[b.status].tone}>{STATUS[b.status].label}</Chip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
