import { sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";

/** Liveness + database check for load balancers / uptime monitors. */
export async function GET() {
  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "error", database: "unreachable" }, { status: 503 });
  }
}
