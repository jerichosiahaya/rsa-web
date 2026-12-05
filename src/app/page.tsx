import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Pagination } from "@/components/Pagination";
import { SearchForm } from "@/components/SearchForm";
import { Tabs } from "@/components/Tabs";
import { displayDate } from "@/lib/dates";
import { parseIntParam } from "@/lib/format";
import { pageRequest } from "@/lib/pagination";
import { formatPhone } from "@/lib/phone";
import { whatsappReminderUrl } from "@/lib/whatsapp";
import { requireUser } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { listReminders, type ReminderFilter, type ReminderRow } from "@/server/services/vehicles";

type Search = { tab?: string; q?: string; days?: string; page?: string };

function rowClass(due: number | null) {
  if (due === null) return "";
  if (due < 0) return "row-past";
  if (due === 0) return "row-warning";
  if (due <= 3) return "row-danger";
  return "";
}

const TABS = { incoming: "incoming", overdue: "overdue", search: "days" } as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<Search> }) {
  await requireUser();
  const sp = await searchParams;
  const tab = (sp.tab && sp.tab in TABS ? sp.tab : "incoming") as keyof typeof TABS;
  const filter: ReminderFilter = { tab: TABS[tab], q: sp.q, days: parseIntParam(sp.days) };
  const page = await listReminders(getDb(), filter, pageRequest(sp.page));
  const dealerName = process.env.DEALER_NAME || "CV Kombos Toyota Jayapura";

  return (
    <>
      <PageHeader
        title="Beranda"
        actions={
          <Link href="/vehicles/new" className="btn btn-primary">
            + Input baru
          </Link>
        }
      />
      <Tabs
        basePath="/"
        active={tab}
        tabs={[
          { key: "incoming", label: "Incoming" },
          { key: "overdue", label: "Overdue" },
          { key: "search", label: "Cari due" },
        ]}
      />
      <SearchForm tab={tab} q={sp.q} days={sp.days} showDays={tab === "search"} />
      {tab === "search" && (
        <p className="alert alert-info">
          Cari berdasarkan <b>due</b> (sisa hari). Misalkan besok = 1, kemarin = -1, seminggu ke depan = 7.
        </p>
      )}
      <ReminderTable rows={page.items} dealerName={dealerName} />
      <Pagination page={page} params={{ tab, q: sp.q, days: sp.days }} />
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
            const href = `/vehicles/${r.vehicleId}`;
            const wa = whatsappReminderUrl({
              phone: r.customerPhone,
              name: r.customerName,
              plateNumber: r.plateNumber,
              dealerName,
            });
            return (
              <tr key={r.vehicleId} className={rowClass(r.due)}>
                <td>{r.customerName}</td>
                <td>{formatPhone(r.customerPhone)}</td>
                <td>{r.plateNumber}</td>
                <td>{displayDate(r.nextServiceDate)}</td>
                <td>{r.due ?? "-"}</td>
                <td>
                  <b>{displayDate(r.bookingDate)}</b>
                </td>
                <td className="actions">
                  <Link href={`${href}/service`} className="btn btn-sm btn-primary">
                    Servis selesai
                  </Link>
                  <Link href={`${href}/booking`} className="btn btn-sm">
                    {r.bookingId ? "Ubah booking" : "Booking"}
                  </Link>
                  <Link href={href} className="btn btn-sm">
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
