import type { Metadata } from "next";
import { Button } from "@/components/Button";
import { Chip, EmptyState } from "@/components/Display";
import { PageTitle } from "@/components/Navigation";
import { Pagination } from "@/components/Pagination";
import { PrintButton } from "@/components/PrintButton";
import { TextField } from "@/components/TextField";
import { displayDate, isIsoDate } from "@/lib/dates";
import { km } from "@/lib/format";
import { pageRequest } from "@/lib/pagination";
import { formatPhone } from "@/lib/phone";
import { requireUser } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { listServiceRecords } from "@/server/services/service-records";

export const metadata: Metadata = { title: "Laporan" };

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
      <PageTitle title="Laporan servis" subtitle="Servis yang sudah selesai" />
      <form className="toolbar" method="get">
        <div style={{ width: 200 }}>
          <TextField label="Dari tanggal" name="from" type="date" defaultValue={from} />
        </div>
        <div style={{ width: 200 }}>
          <TextField label="Sampai tanggal" name="to" type="date" defaultValue={to} />
        </div>
        <Button type="submit" variant="tonal" icon="search">
          Tampilkan
        </Button>
        <span style={{ flex: 1 }} />
        <Button variant="outlined" icon="download" href={`/reporting/export?${exportParams}`}>
          Unduh CSV (Excel)
        </Button>
        <PrintButton />
      </form>
      <div className="table-card">
        {page.items.length === 0 ? (
          <EmptyState icon="bar_chart" title="Belum ada servis pada periode ini" />
        ) : (
          <div className="table-scroll">
            <table className="table stack">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Pemilik</th>
                  <th>Kendaraan</th>
                  <th>No rangka</th>
                  <th>Jenis</th>
                  <th className="num">Kilometer</th>
                </tr>
              </thead>
              <tbody>
                {page.items.map((r) => (
                  <tr key={r.id}>
                    <td className="strong">{displayDate(r.serviceDate)}</td>
                    <td data-label="Pemilik">
                      {r.customerName}
                      <div className="muted">{formatPhone(r.customerPhone)}</div>
                    </td>
                    <td data-label="Kendaraan">
                      {r.plateNumber ?? "-"}
                      <div className="muted">{r.model}</div>
                    </td>
                    <td className="muted" data-label="No rangka">{r.vin}</td>
                    <td>
                      <Chip tone={r.type === "booked" ? "secondary" : "neutral"}>{r.type === "booked" ? "Booking" : "Langsung"}</Chip>
                    </td>
                    <td className="num" data-label="Kilometer">{km(r.odometerKm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} params={{ from, to }} />
      </div>
    </>
  );
}
