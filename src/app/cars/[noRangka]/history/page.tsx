import { PageHeader } from "@/components/PageHeader";
import { displayDate } from "@/lib/dates";
import { RiwayatStatus } from "@/lib/db/schema";
import { getHistory } from "@/lib/queries";
import { carHref, loadCar } from "../load";

type Row = Awaited<ReturnType<typeof getHistory>>["done"][number];

function HistoryTable({ rows }: { rows: Row[] }) {
  if (rows.length === 0) return <p className="empty">Tidak ada data.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Tanggal Servis</th>
            <th>Jam</th>
            <th>Jenis</th>
            <th>Nama Pemesan</th>
            <th>Telepon Pemesan</th>
            <th>Kilometer</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.idRiwayatBooking}>
              <td>{displayDate(r.tanggalServis)}</td>
              <td>{r.jamBooking ?? "-"}</td>
              <td>{r.status === RiwayatStatus.BOOKED ? "Booking" : "Langsung"}</td>
              <td>{r.namaBooking ?? "-"}</td>
              <td>{r.noTeleponBooking ?? "-"}</td>
              <td>{r.kilometer === null ? "-" : `${r.kilometer.toLocaleString("id-ID")} KM`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function HistoryPage({ params }: { params: Promise<{ noRangka: string }> }) {
  const car = await loadCar(params);
  const { ongoing, done } = await getHistory(car.noRangka);
  return (
    <>
      <PageHeader title={`Riwayat servis ${car.noPolisi ?? ""}`} back={{ href: carHref(car.noRangka), label: "Detail" }} />
      <h2>Terjadwal</h2>
      <HistoryTable rows={ongoing} />
      <h2>Selesai</h2>
      <HistoryTable rows={done} />
    </>
  );
}
