import type { Metadata } from "next";
import Link from "next/link";
import { Button, Fab } from "@/components/Button";
import { Banner, DueChip, EmptyState } from "@/components/Display";
import { Icon, type IconName } from "@/components/Icon";
import { PageTitle } from "@/components/Navigation";
import { Pagination } from "@/components/Pagination";
import { SearchBar } from "@/components/SearchBar";
import { Tabs } from "@/components/Tabs";
import { displayDate } from "@/lib/dates";
import { parseIntParam } from "@/lib/format";
import { pageRequest } from "@/lib/pagination";
import { formatPhone } from "@/lib/phone";
import { whatsappReminderUrl } from "@/lib/whatsapp";
import { requireUser } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { getReminderStats, listReminders, type ReminderFilter, type ReminderRow } from "@/server/services/vehicles";

export const metadata: Metadata = { title: "Beranda" };

type Search = { tab?: string; q?: string; days?: string; page?: string };

const TABS = { incoming: "incoming", overdue: "overdue", search: "days" } as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<Search> }) {
  const actor = await requireUser();
  const sp = await searchParams;
  const tab = (sp.tab && sp.tab in TABS ? sp.tab : "incoming") as keyof typeof TABS;
  const filter: ReminderFilter = { tab: TABS[tab], q: sp.q, days: parseIntParam(sp.days) };
  const db = getDb();
  const [page, stats] = await Promise.all([listReminders(db, filter, pageRequest(sp.page)), getReminderStats(db)]);
  const dealerName = process.env.DEALER_NAME || "CV Kombos Toyota Jayapura";

  return (
    <div className="has-fab">
      <PageTitle title={`Halo, ${actor.name.split(" ")[0]}`} subtitle="Pengingat servis kendaraan pelanggan" />
      <Fab href="/vehicles/new" icon="add">
        Input baru
      </Fab>

      <div className="stats">
        <Stat tone="tertiary" icon="schedule" label="Jatuh tempo hari ini" value={stats.dueToday} href="/?tab=search&days=0" />
        <Stat tone="primary" icon="calendar_month" label="7 hari ke depan" value={stats.dueThisWeek} href="/?tab=incoming" />
        <Stat tone="error" icon="warning" label="Terlambat" value={stats.overdue} href="/?tab=overdue" />
        <Stat tone="secondary" icon="event_available" label="Booking hari ini" value={stats.bookingsToday} href="/bookings" />
      </div>

      <Tabs
        basePath="/"
        active={tab}
        tabs={[
          { key: "incoming", label: "Akan datang", icon: "event" },
          { key: "overdue", label: "Terlambat", icon: "warning" },
          { key: "search", label: "Cari jatuh tempo", icon: "search" },
        ]}
      />
      <SearchBar basePath="/" tab={tab} q={sp.q} days={sp.days} showDays={tab === "search"} />
      {tab === "search" && filter.days === undefined ? (
        <Banner>Pilih tanggal jatuh tempo di atas (misalnya &ldquo;Besok&rdquo;) untuk melihat kendaraan yang harus servis pada hari itu.</Banner>
      ) : (
        <div className="table-card">
          <ReminderTable rows={page.items} dealerName={dealerName} />
          <Pagination page={page} params={{ tab, q: sp.q, days: sp.days }} />
        </div>
      )}

    </div>
  );
}

function Stat({ tone, icon, label, value, href }: { tone: string; icon: IconName; label: string; value: number; href: string }) {
  return (
    <Link href={href} className={`stat ${tone} state`}>
      <span className="label">
        <Icon name={icon} />
        {label}
      </span>
      <span className="value">{value.toLocaleString("id-ID")}</span>
    </Link>
  );
}

function ReminderTable({ rows, dealerName }: { rows: ReminderRow[]; dealerName: string }) {
  if (rows.length === 0) return <EmptyState icon="check_circle" title="Tidak ada kendaraan" >Tidak ada data yang cocok dengan filter ini.</EmptyState>;
  return (
    <div className="table-scroll">
      <table className="table stack">
        <thead>
          <tr>
            <th>Pemilik</th>
            <th>No Polisi</th>
            <th>Servis selanjutnya</th>
            <th>Booking</th>
            <th>Status</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const href = `/vehicles/${r.vehicleId}`;
            const wa = whatsappReminderUrl({ phone: r.customerPhone, name: r.customerName, plateNumber: r.plateNumber, dealerName });
            return (
              <tr key={r.vehicleId}>
                <td>
                  <Link href={href} className="row-link strong">
                    {r.customerName}
                  </Link>
                  <div className="muted">{formatPhone(r.customerPhone)}</div>
                </td>
                <td data-label="No polisi">
                  {r.plateNumber ?? "-"}
                  <div className="muted">{r.model}</div>
                </td>
                <td data-label="Servis selanjutnya">{displayDate(r.nextServiceDate)}</td>
                <td data-label="Booking">{r.bookingDate ? <b>{displayDate(r.bookingDate)}</b> : <span className="muted">-</span>}</td>
                <td>
                  <DueChip due={r.due} />
                </td>
                <td>
                  <div className="row-actions">
                    <Button size="small" variant="tonal" icon="build" href={`${href}/service`}>
                      Servis selesai
                    </Button>
                    <Button size="small" variant="outlined" icon={r.bookingId ? "edit" : "event"} href={`${href}/booking`}>
                      {r.bookingId ? "Ubah booking" : "Booking"}
                    </Button>
                    {wa && (
                      <Button size="small" variant="outlined" icon="chat" href={wa} external>
                        WhatsApp
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
