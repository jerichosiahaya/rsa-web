import { toCsv } from "@/lib/csv";
import { isIsoDate, today } from "@/lib/dates";
import { formatPhone } from "@/lib/phone";
import { getCurrentUser } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { iterateServiceRecords } from "@/server/services/service-records";

const HEADER = ["Tanggal Servis", "Pemilik", "Telepon", "Pemesan", "Telepon Pemesan", "No Polisi", "No Rangka", "Model", "Jenis", "Kilometer", "Catatan"];

/** Streams the completed-service report as CSV, in batches. */
export async function GET(request: Request) {
  if (!(await getCurrentUser())) return new Response("Unauthorized", { status: 401 });

  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const records = iterateServiceRecords(getDb(), {
    from: isIsoDate(from) ? from : undefined,
    to: isIsoDate(to) ? to : undefined,
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(encoder.encode(toCsv([HEADER], { bom: true })));
        for await (const batch of records) {
          const rows = batch.map((r) => [
            r.serviceDate,
            r.customerName,
            formatPhone(r.customerPhone),
            r.contactName,
            r.contactPhone ? formatPhone(r.contactPhone) : null,
            r.plateNumber,
            r.vin,
            r.model,
            r.type === "booked" ? "Booking" : "Langsung",
            r.odometerKm,
            r.notes,
          ]);
          controller.enqueue(encoder.encode(toCsv(rows)));
        }
        controller.close();
      } catch (err) {
        console.error("[export] failed", err);
        controller.error(err);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-servis-${today()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
