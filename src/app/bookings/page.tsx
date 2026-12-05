import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { SearchForm } from "@/components/SearchForm";
import { Tabs } from "@/components/Tabs";
import { requireSession } from "@/lib/auth";
import { displayDate } from "@/lib/dates";
import { getBookings, matchesQuery, type BookingRow } from "@/lib/queries";

type Search = { tab?: string; q?: string; days?: string };

export default async function BookingsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireSession();
  const { tab = "incoming", q, days } = await searchParams;
  const all = (await getBookings()).filter((r) =>
    matchesQuery(q, r.nama, r.namaBooking, r.telepon, r.noTeleponBooking, r.noPolisi, r.noRangka),
  );

  const open = all.filter((r) => r.done === 0);
  const incoming = open.filter((r) => r.due === null || r.due >= 0);
  const overdue = open.filter((r) => r.due !== null && r.due < 0);
  const done = all.filter((r) => r.done === 1);
  const daysNum = days !== undefined && days !== "" ? Number(days) : null;
  const searched = daysNum === null || Number.isNaN(daysNum) ? [] : open.filter((r) => r.due === daysNum);

  const rows = { incoming, overdue, done, search: searched }[tab] ?? incoming;

  return (
    <>
      <PageHeader title="Booking servis" />
      <Tabs
        basePath="/bookings"
        active={tab}
        tabs={[
          { key: "incoming", label: "Incoming", count: incoming.length },
          { key: "overdue", label: "Overdue", count: overdue.length },
          { key: "done", label: "Selesai", count: done.length },
          { key: "search", label: "Cari due" },
        ]}
      />
      <SearchForm tab={tab} q={q} days={days} showDays={tab === "search"} />
      <BookingTable rows={rows} showActions={tab !== "done"} />
    </>
  );
}

function BookingTable({ rows, showActions }: { rows: BookingRow[]; showActions: boolean }) {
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
            {showActions ? <th>Due (hari)</th> : <th>Kilometer</th>}
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const car = `/cars/${encodeURIComponent(r.noRangka ?? "")}`;
            return (
              <tr key={r.idRiwayatBooking} className={showActions && r.due !== null && r.due < 0 ? "row-past" : ""}>
                <td>{r.namaBooking}</td>
                <td>{r.noTeleponBooking}</td>
                <td>{r.nama}</td>
                <td>{r.noPolisi}</td>
                <td>{displayDate(r.tanggalServis)}</td>
                <td>{r.jamBooking}</td>
                {showActions ? (
                  <td>{r.due ?? "-"}</td>
                ) : (
                  <td>{r.kilometer === null ? "-" : `${r.kilometer.toLocaleString("id-ID")} KM`}</td>
                )}
                <td className="actions">
                  {showActions && (
                    <>
                      <Link href={`${car}/service`} className="btn btn-sm btn-primary">
                        Servis selesai
                      </Link>
                      <Link href={`${car}/booking`} className="btn btn-sm">
                        Ubah
                      </Link>
                    </>
                  )}
                  <Link href={car} className="btn btn-sm">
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
