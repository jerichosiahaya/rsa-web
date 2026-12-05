import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Pagination } from "@/components/Pagination";
import { SearchForm } from "@/components/SearchForm";
import { Tabs } from "@/components/Tabs";
import { displayDate } from "@/lib/dates";
import { hhmm, km, parseIntParam } from "@/lib/format";
import { pageRequest } from "@/lib/pagination";
import { formatPhone } from "@/lib/phone";
import { requireUser } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { listBookings, type BookingListItem, type BookingTab } from "@/server/services/bookings";

type Search = { tab?: string; q?: string; days?: string; page?: string };

const TABS: Record<string, BookingTab> = {
  upcoming: "upcoming",
  overdue: "overdue",
  completed: "completed",
  cancelled: "cancelled",
  search: "days",
};

export default async function BookingsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireUser();
  const sp = await searchParams;
  const tab = sp.tab && sp.tab in TABS ? sp.tab : "upcoming";
  const page = await listBookings(getDb(), { tab: TABS[tab], q: sp.q, days: parseIntParam(sp.days) }, pageRequest(sp.page));
  const isOpen = tab === "upcoming" || tab === "overdue" || tab === "search";

  return (
    <>
      <PageHeader title="Booking servis" />
      <Tabs
        basePath="/bookings"
        active={tab}
        tabs={[
          { key: "upcoming", label: "Incoming" },
          { key: "overdue", label: "Overdue" },
          { key: "completed", label: "Selesai" },
          { key: "cancelled", label: "Dibatalkan" },
          { key: "search", label: "Cari due" },
        ]}
      />
      <SearchForm tab={tab} q={sp.q} days={sp.days} showDays={tab === "search"} />
      <BookingTable rows={page.items} isOpen={isOpen} showKm={tab === "completed"} />
      <Pagination page={page} params={{ tab, q: sp.q, days: sp.days }} />
    </>
  );
}

function BookingTable({ rows, isOpen, showKm }: { rows: BookingListItem[]; isOpen: boolean; showKm: boolean }) {
  if (rows.length === 0) return <p className="empty">Tidak ada data.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nama Pemesan</th>
            <th>Telepon Pemesan</th>
            <th>Pemilik</th>
            <th>No Polisi</th>
            <th>Tanggal Servis</th>
            <th>Jam</th>
            {isOpen && <th>Due (hari)</th>}
            {showKm && <th>Kilometer</th>}
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const href = `/vehicles/${r.vehicleId}`;
            return (
              <tr key={r.id} className={isOpen && r.due < 0 ? "row-past" : ""}>
                <td>{r.contactName}</td>
                <td>{formatPhone(r.contactPhone)}</td>
                <td>{r.customerName}</td>
                <td>{r.plateNumber}</td>
                <td>{displayDate(r.scheduledDate)}</td>
                <td>{hhmm(r.scheduledTime)}</td>
                {isOpen && <td>{r.due}</td>}
                {showKm && <td>{km(r.odometerKm)}</td>}
                <td className="actions">
                  {isOpen && (
                    <>
                      <Link href={`${href}/service`} className="btn btn-sm btn-primary">
                        Servis selesai
                      </Link>
                      <Link href={`${href}/booking`} className="btn btn-sm">
                        Ubah
                      </Link>
                    </>
                  )}
                  <Link href={href} className="btn btn-sm">
                    Detail
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
