import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { SearchForm } from "@/components/SearchForm";
import { Tabs } from "@/components/Tabs";
import { requireSession } from "@/lib/auth";
import { displayDate } from "@/lib/dates";
import { getReminderRows, matchesQuery, type ReminderRow } from "@/lib/queries";
import { whatsappReminderUrl } from "@/lib/whatsapp";

type Search = { tab?: string; q?: string; days?: string };

function rowClass(due: number | null) {
  if (due === null) return "";
  if (due < 0) return "row-past";
  if (due === 0) return "row-warning";
  if (due <= 3) return "row-danger";
  return "";
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<Search> }) {
  await requireSession();
  const { tab = "incoming", q, days } = await searchParams;
  const all = (await getReminderRows()).filter((r) => matchesQuery(q, r.nama, r.telepon, r.noPolisi, r.noRangka));

  const incoming = all.filter((r) => r.due === null || r.due >= 0);
  const overdue = all.filter((r) => r.due !== null && r.due < 0);
  const daysNum = days !== undefined && days !== "" ? Number(days) : null;
  const searched = daysNum === null || Number.isNaN(daysNum) ? [] : all.filter((r) => r.due === daysNum);

  const rows = tab === "overdue" ? overdue : tab === "search" ? searched : incoming;
  const dealerName = process.env.DEALER_NAME || "CV Kombos Toyota Jayapura";

  return (
    <>
      <PageHeader
        title="Beranda"
        actions={
          <Link href="/customers/new" className="btn btn-primary">
            + Input baru
          </Link>
        }
      />
      <Tabs
        basePath="/"
        active={tab}
        tabs={[
          { key: "incoming", label: "Incoming", count: incoming.length },
          { key: "overdue", label: "Overdue", count: overdue.length },
          { key: "search", label: "Cari due" },
        ]}
      />
      <SearchForm tab={tab} q={q} days={days} showDays={tab === "search"} />
      {tab === "search" && (
        <p className="alert alert-info">
          Cari berdasarkan <b>due</b> (sisa hari). Misalkan besok = 1, kemarin = -1, seminggu ke depan = 7.
        </p>
      )}
      <ReminderTable rows={rows} dealerName={dealerName} />
    </>
  );
}

function ReminderTable({ rows, dealerName }: { rows: ReminderRow[]; dealerName: string }) {
  if (rows.length === 0) return <p className="empty">Tidak ada data.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nama Pemilik</th>
            <th>Telepon</th>
            <th>No Polisi</th>
            <th>Servis Selanjutnya</th>
            <th>Due (hari)</th>
            <th>Booking</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const car = `/cars/${encodeURIComponent(r.noRangka)}`;
            const wa = whatsappReminderUrl({ ...r, dealerName });
            return (
              <tr key={`${r.noRangka}-${r.bookingId ?? "none"}`} className={rowClass(r.due)}>
                <td>{r.nama}</td>
                <td>{r.telepon}</td>
                <td>{r.noPolisi}</td>
                <td>{displayDate(r.tglServisSelanjutnya)}</td>
                <td>{r.due ?? "-"}</td>
                <td>
                  <b>{displayDate(r.bookingDate)}</b>
                </td>
                <td className="actions">
                  <Link href={`${car}/service`} className="btn btn-sm btn-primary">
                    Servis selesai
                  </Link>
                  <Link href={`${car}/booking`} className="btn btn-sm">
                    {r.bookingId ? "Ubah booking" : "Booking"}
                  </Link>
                  <Link href={car} className="btn btn-sm">
                    Detail
                  </Link>
                  {wa && (
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-sm">
                      WhatsApp
                    </a>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
