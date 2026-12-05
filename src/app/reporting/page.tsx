import { PageHeader } from "@/components/PageHeader";
import { Pagination } from "@/components/Pagination";
import { PrintButton } from "@/components/PrintButton";
import { displayDate, isIsoDate } from "@/lib/dates";
import { km } from "@/lib/format";
import { pageRequest } from "@/lib/pagination";
import { formatPhone } from "@/lib/phone";
import { requireUser } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { listServiceRecords } from "@/server/services/service-records";

type Search = { from?: string; to?: string; page?: string };

export default async function ReportingPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireUser();
  const sp = await searchParams;
  const from = sp.from && isIsoDate(sp.from) ? sp.from : undefined;
  const to = sp.to && isIsoDate(sp.to) ? sp.to : undefined;
  const page = await listServiceRecords(getDb(), { from, to }, pageRequest(sp.page));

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
      {page.items.length === 0 ? (
        <p className="empty">Tidak ada data.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tanggal Servis</th>
                <th>Pemilik</th>
                <th>Telepon</th>
                <th>No Polisi</th>
                <th>No Rangka</th>
                <th>Model</th>
                <th>Jenis</th>
                <th>Kilometer</th>
              </tr>
            </thead>
            <tbody>
              {page.items.map((r) => (
                <tr key={r.id}>
                  <td>{displayDate(r.serviceDate)}</td>
                  <td>{r.customerName}</td>
                  <td>{formatPhone(r.customerPhone)}</td>
                  <td>{r.plateNumber}</td>
                  <td>{r.vin}</td>
                  <td>{r.model}</td>
                  <td>{r.type === "booked" ? "Booking" : "Langsung"}</td>
                  <td>{km(r.odometerKm)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} params={{ from, to }} />
    </>
  );
}
