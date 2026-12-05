import { getSession } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { isIsoDate, today } from "@/lib/dates";
import { RiwayatStatus } from "@/lib/db/schema";
import { getCompletedServices } from "@/lib/queries";

export async function GET(request: Request) {
  if (!(await getSession())) return new Response("Unauthorized", { status: 401 });

  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const rows = await getCompletedServices(isIsoDate(from) ? from : undefined, isIsoDate(to) ? to : undefined);

  const csv = toCsv([
    ["Tanggal Servis", "Nama Pemesan", "Telepon Pemesan", "Pemilik", "No Polisi", "No Rangka", "Jenis", "Kilometer"],
    ...rows.map((r) => [
      r.tanggalServis,
      r.namaBooking,
      r.noTeleponBooking,
      r.nama,
      r.noPolisi,
      r.noRangka,
      r.status === RiwayatStatus.BOOKED ? "Booking" : "Langsung",
      r.kilometer,
    ]),
  ]);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-servis-${today()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
