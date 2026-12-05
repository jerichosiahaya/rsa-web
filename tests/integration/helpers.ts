import { afterAll, beforeEach } from "vitest";
import { createDb, createPool } from "../../src/server/db/client";
import type { Actor } from "../../src/server/services/actor";
import { insertUser } from "../../src/server/services/users";
import { registerVehicle } from "../../src/server/services/vehicles";

const pool = createPool(process.env.TEST_DATABASE_URL);
export const db = createDb(pool);

const TABLES = ["service_records", "bookings", "vehicles", "customers", "users"];

/** Empties every table before each test and closes the pool afterwards. */
export function useCleanDatabase() {
  beforeEach(async () => {
    await pool.query("set foreign_key_checks = 0");
    for (const t of TABLES) await pool.query(`truncate table \`${t}\``);
    await pool.query("set foreign_key_checks = 1");
  });
  afterAll(() => pool.end());
}

let seq = 0;

export async function makeActor(role: "admin" | "staff" = "staff"): Promise<Actor> {
  const username = `user${++seq}`;
  const id = await insertUser(db, { username, name: username, role, password: "password-123" });
  return { id, role, name: username };
}

export async function makeVehicle(actor: Actor, overrides: { vin?: string; phone?: string; name?: string; odometerKm?: string; nextServiceDate?: string } = {}) {
  return registerVehicle(db, actor, {
    customer: { name: overrides.name ?? "Budi", phone: overrides.phone ?? "081200000001", address: "Jayapura" },
    vehicle: {
      vin: overrides.vin ?? `VIN${++seq}`,
      plateNumber: "PA 1 AB",
      model: "Avanza",
      deliveryDate: "2024-01-10",
      odometerKm: overrides.odometerKm ?? "1000",
      lastServiceDate: "2024-02-10",
      nextServiceDate: overrides.nextServiceDate ?? "2024-08-10",
    },
  });
}
