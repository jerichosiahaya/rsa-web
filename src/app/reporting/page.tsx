import { PageHeader } from "@/components/PageHeader";
import { PrintButton } from "@/components/PrintButton";
import { requireSession } from "@/lib/auth";
import { displayDate, isIsoDate } from "@/lib/dates";
import { RiwayatStatus } from "@/lib/db/schema";
import { getCompletedServices } from "@/lib/queries";

type Search = { from?: string; to?: string };

export default async function ReportingPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireSession();
  const sp = await searchParams;
  const from = sp.from && isIsoDate(sp.from) ? sp.from : undefined;
  const to = sp.to && isIsoDate(sp.to) ? sp.to : undefined;
  const rows = await getCompletedServices(from, to);

  const exportParams = new URLSearchParams();
  if (from) exportParams.set("from", from);
  if (to) exportParams.set("to", to);

  return (
    <>
      <PageHeader
        title="Laporan servis selesai"
        actions={
          <>
            <a className="btn" href={`/reporting/export?${exportParams}`}>
              Export CSV
            </a>
            <PrintButton />
          </>
        }
      />
      <form className="search" method="get">
        <label>
          Dari <input type="date" name="from" defaultValue={from} />
        </label>
        <label>
          Sampai <input type="date" name="to" defaultValue={to} />
        </label>
        <button type="submit" className="btn">
          Tampilkan
        </button>
      </form>
      <p className="muted">{rows.length} servis</p>
      {rows.length === 0 ? (
        <p className="empty">Tidak ada data.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tanggal Servis</th>
                <th>Nama Pemesan</th>
                <th>Telepon Pemesan</th>
                <th>Pemilik</th>
                <th>No Polisi</th>
                <th>No Rangka</th>
                <th>Jenis</th>
                <th>Kilometer</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.idRiwayatBooking}>
                  <td>{displayDate(r.tanggalServis)}</td>
                  <td>{r.namaBooking}</td>
                  <td>{r.noTeleponBooking}</td>
                  <td>{r.nama}</td>
                  <td>{r.noPolisi}</td>
                  <td>{r.noRangka}</td>
                  <td>{r.status === RiwayatStatus.BOOKED ? "Booking" : "Langsung"}</td>
                  <td>{r.kilometer === null ? "-" : `${r.kilometer.toLocaleString("id-ID")} KM`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
