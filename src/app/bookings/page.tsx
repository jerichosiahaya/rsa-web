import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/Button";
import { Notice } from "@/components/Notice";
import { Banner, Chip, DueChip, EmptyState } from "@/components/Display";
import { PageTitle } from "@/components/Navigation";
import { Pagination } from "@/components/Pagination";
import { SearchBar } from "@/components/SearchBar";
import { Tabs } from "@/components/Tabs";
import { displayDate } from "@/lib/dates";
import { hhmm, km, parseIntParam } from "@/lib/format";
import { pageRequest } from "@/lib/pagination";
import { formatPhone } from "@/lib/phone";
import { requireUser } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import {
  listBookings,
  type BookingListItem,
  type BookingTab,
} from "@/server/services/bookings";

export const metadata: Metadata = { title: "Booking" };

type Search = {
  tab?: string;
  q?: string;
  days?: string;
  page?: string;
  notice?: string;
};

const TABS: Record<string, BookingTab> = {
  upcoming: "upcoming",
  overdue: "overdue",
  completed: "completed",
  cancelled: "cancelled",
  search: "days",
};

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  await requireUser();
  const sp = await searchParams;
  const tab = sp.tab && sp.tab in TABS ? sp.tab : "upcoming";
  const days = parseIntParam(sp.days);
  const page = await listBookings(
    getDb(),
    { tab: TABS[tab], q: sp.q, days },
    pageRequest(sp.page),
  );
  const isOpen = tab === "upcoming" || tab === "overdue" || tab === "search";

  return (
    <>
      <PageTitle
        title="Booking servis"
        subtitle="Jadwal servis yang dipesan pelanggan"
      />
      <Notice code={sp.notice} />
      <Tabs
        basePath="/bookings"
        active={tab}
        tabs={[
          { key: "upcoming", label: "Akan datang", icon: "event" },
          { key: "overdue", label: "Terlewat", icon: "warning" },
          { key: "completed", label: "Selesai", icon: "check_circle" },
          { key: "cancelled", label: "Dibatalkan", icon: "event_busy" },
          { key: "search", label: "Cari tanggal", icon: "search" },
        ]}
      />
      <SearchBar
        basePath="/bookings"
        tab={tab}
        q={sp.q}
        days={sp.days}
        showDays={tab === "search"}
        placeholder="Cari pemesan, pemilik, no polisi"
      />
      {tab === "search" && days === undefined ? (
        <Banner>
          Pilih tanggal di atas (misalnya &ldquo;Besok&rdquo;) untuk melihat
          booking pada hari itu.
        </Banner>
      ) : (
        <div className="table-card">
          <BookingTable
            rows={page.items}
            isOpen={isOpen}
            showKm={tab === "completed"}
          />
          <Pagination page={page} params={{ tab, q: sp.q, days: sp.days }} />
        </div>
      )}
    </>
  );
}

function BookingTable({
  rows,
  isOpen,
  showKm,
}: {
  rows: BookingListItem[];
  isOpen: boolean;
  showKm: boolean;
}) {
  if (rows.length === 0)
    return <EmptyState icon="event" title="Tidak ada booking" />;
  return (
    <div className="table-scroll">
      <table className="table stack">
        <thead>
          <tr>
            <th>Jadwal</th>
            <th>Pemesan</th>
            <th>Kendaraan</th>
            {isOpen && <th>Status</th>}
            {showKm && <th className="num">Kilometer</th>}
            {!isOpen && !showKm && <th>Status</th>}
            {isOpen && <th>Aksi</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const href = `/vehicles/${r.vehicleId}`;
            return (
              <tr key={r.id}>
                <td>
                  <Link href={href} className="row-link strong">
                    {displayDate(r.scheduledDate, { weekday: true })}
                  </Link>
                  <div className="muted">{hhmm(r.scheduledTime)}</div>
                </td>
                <td data-label="Pemesan">
                  {r.contactName}
                  <div className="muted">{formatPhone(r.contactPhone)}</div>
                </td>
                <td data-label="Kendaraan">
                  {r.plateNumber ?? "-"}
                  <div className="muted">{r.customerName}</div>
                </td>
                {isOpen && (
                  <td>
                    <DueChip due={r.due} />
                  </td>
                )}
                {showKm && (
                  <td className="num" data-label="Kilometer">
                    {km(r.odometerKm)}
                  </td>
                )}
                {!isOpen && !showKm && (
                  <td>
                    <Chip>Dibatalkan</Chip>
                  </td>
                )}
                {isOpen && (
                  <td>
                    <div className="row-actions">
                      <>
                        <Button
                          size="small"
                          variant="tonal"
                          icon="build"
                          href={`${href}/service`}
                        >
                          Servis selesai
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          icon="edit"
                          href={`${href}/booking`}
                        >
                          Ubah / batalkan
                        </Button>
                      </>
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
