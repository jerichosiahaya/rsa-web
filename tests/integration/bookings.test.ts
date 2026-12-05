import { describe, expect, it } from "vitest";
import { addDays, addMonths, today } from "@/lib/dates";
import { pageRequest } from "@/lib/pagination";
import { cancelBooking, createBooking, listBookings, rescheduleBooking } from "../../src/server/services/bookings";
import { iterateServiceRecords, listServiceRecords, recordService } from "../../src/server/services/service-records";
import { getVehicleDetail, getVehicleHistory } from "../../src/server/services/vehicles";
import { db, makeActor, makeVehicle, useCleanDatabase } from "./helpers";

useCleanDatabase();

const booking = (date: string) => ({ contactName: "Ani", contactPhone: "0812 3333 4444", scheduledDate: date, scheduledTime: "10:30" });

describe("bookings", () => {
  it("allows only one open booking per vehicle (database constraint)", async () => {
    const actor = await makeActor();
    const v = await makeVehicle(actor);
    const id = await createBooking(db, actor, v, booking(addDays(today(), 3)));
    await expect(createBooking(db, actor, v, booking(addDays(today(), 4)))).rejects.toThrow(/sudah memiliki booking/);

    await cancelBooking(db, actor, id);
    await expect(cancelBooking(db, actor, id)).rejects.toThrow(/tidak ditemukan/);
    await createBooking(db, actor, v, booking(addDays(today(), 5)));

    const history = await getVehicleHistory(db, v);
    expect(history.bookings.map((b) => b.status).sort()).toEqual(["cancelled", "scheduled"]);
  });

  it("rejects past dates and reschedules", async () => {
    const actor = await makeActor();
    const v = await makeVehicle(actor);
    await expect(createBooking(db, actor, v, booking(addDays(today(), -1)))).rejects.toThrow(/masa lalu/);
    const id = await createBooking(db, actor, v, booking(today()));
    await rescheduleBooking(db, actor, id, { scheduledDate: addDays(today(), 2), scheduledTime: "08:00" });
    const { openBooking } = await getVehicleDetail(db, v);
    expect(openBooking).toMatchObject({ scheduledDate: addDays(today(), 2), scheduledTime: "08:00:00", contactPhone: "6281233334444" });
  });

  it("lists bookings by tab", async () => {
    const actor = await makeActor();
    const a = await makeVehicle(actor, { name: "Alpha" });
    await makeVehicle(actor, { name: "Beta" });
    await createBooking(db, actor, a, booking(addDays(today(), 1)));
    expect((await listBookings(db, { tab: "upcoming" }, pageRequest())).items).toMatchObject([{ customerName: "Alpha", due: 1 }]);
    expect((await listBookings(db, { tab: "overdue" }, pageRequest())).total).toBe(0);
    expect((await listBookings(db, { tab: "days", days: 1 }, pageRequest())).total).toBe(1);
  });
});

describe("service records", () => {
  it("records a walk-in and advances the vehicle", async () => {
    const actor = await makeActor();
    const v = await makeVehicle(actor, { odometerKm: "1000" });
    await recordService(db, actor, v, { serviceDate: today(), odometerKm: "10,500 KM" });
    const { vehicle } = await getVehicleDetail(db, v);
    expect(vehicle).toMatchObject({ odometerKm: 10500, lastServiceDate: today(), nextServiceDate: addMonths(today(), 6) });
    const history = await getVehicleHistory(db, v);
    expect(history.services).toMatchObject([{ type: "walk_in", odometerKm: 10500, createdById: actor.id }]);
  });

  it("completes the open booking", async () => {
    const actor = await makeActor();
    const v = await makeVehicle(actor);
    const bookingId = await createBooking(db, actor, v, booking(today()));
    await recordService(db, actor, v, { serviceDate: today(), odometerKm: 5000 });
    const { openBooking } = await getVehicleDetail(db, v);
    expect(openBooking).toBeNull();
    const report = await listServiceRecords(db, {}, pageRequest());
    expect(report.items).toMatchObject([{ type: "booked", contactName: "Ani" }]);
    const history = await getVehicleHistory(db, v);
    expect(history.services[0].bookingId).toBe(bookingId);
    expect(history.bookings[0].status).toBe("completed");
  });

  it("requires the odometer to increase and rejects future dates", async () => {
    const actor = await makeActor();
    const v = await makeVehicle(actor, { odometerKm: "8000" });
    await expect(recordService(db, actor, v, { serviceDate: today(), odometerKm: 8000 })).rejects.toThrow(/lebih besar/);
    await expect(recordService(db, actor, v, { serviceDate: addDays(today(), 1), odometerKm: 9000 })).rejects.toThrow(/masa depan/);
  });

  it("does not move the schedule back for back-dated entries", async () => {
    const actor = await makeActor();
    const v = await makeVehicle(actor, { odometerKm: "0" });
    await recordService(db, actor, v, { serviceDate: today(), odometerKm: 5000 });
    await recordService(db, actor, v, { serviceDate: "2020-01-01", odometerKm: 6000 });
    expect((await getVehicleDetail(db, v)).vehicle).toMatchObject({ lastServiceDate: today(), odometerKm: 6000 });
  });

  it("serialises concurrent submissions for the same vehicle", async () => {
    const actor = await makeActor();
    const v = await makeVehicle(actor, { odometerKm: "0" });
    await createBooking(db, actor, v, booking(today()));
    const results = await Promise.allSettled([
      recordService(db, actor, v, { serviceDate: today(), odometerKm: 5000 }),
      recordService(db, actor, v, { serviceDate: today(), odometerKm: 5000 }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await getVehicleHistory(db, v)).services).toHaveLength(1);
  });

  it("iterates the report in batches", async () => {
    const actor = await makeActor();
    for (let i = 0; i < 5; i++) {
      const v = await makeVehicle(actor, { odometerKm: "0" });
      await recordService(db, actor, v, { serviceDate: today(), odometerKm: 100 + i });
    }
    const batches: number[] = [];
    for await (const batch of iterateServiceRecords(db, { from: today() }, 2)) batches.push(batch.length);
    expect(batches).toEqual([2, 2, 1]);
  });
});
