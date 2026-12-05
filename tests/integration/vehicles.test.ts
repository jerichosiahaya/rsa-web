import { describe, expect, it } from "vitest";
import { addDays, today } from "@/lib/dates";
import { pageRequest } from "@/lib/pagination";
import { createBooking } from "../../src/server/services/bookings";
import { getVehicleDetail, listReminders, registerVehicle, updateServiceSchedule } from "../../src/server/services/vehicles";
import { db, makeActor, makeVehicle, useCleanDatabase } from "./helpers";

useCleanDatabase();

describe("vehicles", () => {
  it("registers a vehicle and reuses an existing customer", async () => {
    const actor = await makeActor();
    const a = await makeVehicle(actor, { vin: "abc 123" });
    const b = await makeVehicle(actor, { vin: "DEF456", phone: "+62 812-0000-0001" });
    const da = await getVehicleDetail(db, a);
    const dbb = await getVehicleDetail(db, b);
    expect(da.vehicle.vin).toBe("ABC123");
    expect(da.customer.phone).toBe("6281200000001");
    expect(dbb.customer.id).toBe(da.customer.id);
  });

  it("rejects duplicate VINs and bad dates", async () => {
    const actor = await makeActor();
    await makeVehicle(actor, { vin: "DUP1" });
    await expect(makeVehicle(actor, { vin: "dup1" })).rejects.toThrow(/sudah terdaftar/);
    await expect(
      registerVehicle(db, actor, {
        customer: { name: "A", phone: "081200000009" },
        vehicle: { vin: "X1", plateNumber: "P", model: "M", deliveryDate: "2024-05-01", lastServiceDate: "2024-04-01" },
      }),
    ).rejects.toThrow(/sebelum tanggal beli/);
  });

  it("suggests the first service one month after delivery", async () => {
    const actor = await makeActor();
    const id = await registerVehicle(db, actor, {
      customer: { name: "A", phone: "081200000009" },
      vehicle: { vin: "NEW1", plateNumber: "P", model: "M", deliveryDate: "2024-05-31" },
    });
    expect((await getVehicleDetail(db, id)).vehicle.nextServiceDate).toBe("2024-06-30");
  });

  it("lists reminders by booking date, then next service date", async () => {
    const actor = await makeActor();
    const now = today();
    const soon = await makeVehicle(actor, { vin: "SOON", name: "Soon", nextServiceDate: addDays(now, 2) });
    const late = await makeVehicle(actor, { vin: "LATE", name: "Late", nextServiceDate: addDays(now, -5) });
    const booked = await makeVehicle(actor, { vin: "BOOKED", name: "Booked", nextServiceDate: addDays(now, -30) });
    await createBooking(db, actor, booked, { contactName: "X", contactPhone: "081211112222", scheduledDate: addDays(now, 7), scheduledTime: "09:00" });

    const incoming = await listReminders(db, { tab: "incoming" }, pageRequest());
    expect(incoming.items.map((r) => [r.vehicleId, r.due])).toEqual([[soon, 2], [booked, 7]]);
    const overdue = await listReminders(db, { tab: "overdue" }, pageRequest());
    expect(overdue.items.map((r) => [r.vehicleId, r.due])).toEqual([[late, -5]]);
    expect((await listReminders(db, { tab: "days", days: 7 }, pageRequest())).items[0].vehicleId).toBe(booked);
    expect((await listReminders(db, { tab: "incoming", q: "soo" }, pageRequest())).total).toBe(1);
    expect((await listReminders(db, { tab: "incoming", q: "100%" }, pageRequest())).total).toBe(0);
  });

  it("paginates", async () => {
    const actor = await makeActor();
    for (let i = 0; i < 5; i++) await makeVehicle(actor, { vin: `P${i}`, nextServiceDate: addDays(today(), i) });
    const page = await listReminders(db, { tab: "incoming" }, pageRequest(2, 2));
    expect(page).toMatchObject({ total: 5, page: 2, pageCount: 3 });
    expect(page.items).toHaveLength(2);
  });

  it("validates manual schedule changes", async () => {
    const actor = await makeActor();
    const id = await makeVehicle(actor);
    await expect(updateServiceSchedule(db, actor, id, { lastServiceDate: "2024-05-01", nextServiceDate: "2024-04-01" })).rejects.toThrow(/setelah/);
    await expect(updateServiceSchedule(db, actor, 999999, { nextServiceDate: "2024-04-01" })).rejects.toThrow(/tidak ditemukan/);
  });
});
