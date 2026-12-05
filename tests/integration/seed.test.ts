import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { countBusinessRows, seedDemoData } from "../../src/server/seed/demo";
import { listReminders } from "../../src/server/services/vehicles";
import { db, makeActor, useCleanDatabase } from "./helpers";

useCleanDatabase();

async function scalar(query: ReturnType<typeof sql>) {
  const [rows] = (await db.execute(query)) as unknown as [{ n: number | string }[]];
  return Number(rows[0].n);
}

describe("demo seed", () => {
  it("creates consistent data around today", async () => {
    const actor = await makeActor();
    const summary = await seedDemoData(db, { customers: 40, seed: 1, today: "2026-12-05", staffIds: [actor.id] });

    expect(summary.customers).toBe(40);
    expect(summary.vehicles).toBeGreaterThanOrEqual(40);
    expect(await countBusinessRows(db)).toBeGreaterThan(summary.vehicles);

    // The cars' current state matches their service history.
    expect(
      await scalar(sql`select count(*) as n from vehicles v
        left join (select vehicle_id, max(service_date) d, max(odometer_km) km from service_records group by vehicle_id) s on s.vehicle_id = v.id
        where not (v.last_service_date <=> s.d) or (s.km is not null and v.odometer_km <> s.km)`),
    ).toBe(0);
    // Odometer readings only go up.
    expect(
      await scalar(sql`select count(*) as n from service_records a join service_records b
        on a.vehicle_id = b.vehicle_id and a.service_date < b.service_date and a.odometer_km >= b.odometer_km`),
    ).toBe(0);
    // No service is recorded after "today".
    expect(await scalar(sql`select count(*) as n from service_records where service_date > '2026-12-05'`)).toBe(0);
    // Booked services point at a completed booking on the same day.
    expect(
      await scalar(sql`select count(*) as n from service_records r left join bookings b on b.id = r.booking_id
        where r.type = 'booked' and (b.status is null or b.status <> 'completed' or b.scheduled_date <> r.service_date)`),
    ).toBe(0);

    // The app's own queries work on it.
    const overdue = await listReminders(db, { tab: "overdue" }, { page: 1, pageSize: 50 });
    expect(overdue.total).toBeGreaterThanOrEqual(0);
  });

  it("is deterministic for a seed", async () => {
    const actor = await makeActor();
    const opts = { customers: 15, seed: 7, today: "2026-12-05", staffIds: [actor.id] };
    const first = await seedDemoData(db, opts);
    const vins = await db.execute(sql`select vin from vehicles order by id`);
    for (const t of ["service_records", "bookings", "vehicles", "customers"]) await db.execute(sql.raw(`delete from ${t}`));
    expect(await seedDemoData(db, opts)).toEqual(first);
    expect(await db.execute(sql`select vin from vehicles order by id`)).toEqual(vins);
  });
});
