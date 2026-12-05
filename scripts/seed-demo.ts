/**
 * Fills the database with realistic demo data (customers, cars, service
 * history, bookings) around today's date.
 *
 *   npm run db:seed                         # into an empty database
 *   npm run db:seed -- --reset              # wipe business data first
 *   npm run db:seed -- --customers 500 --seed 7
 *
 * Demo users (admin, siti, budi) are created when missing, with the password
 * from RSA_DEMO_PASSWORD (default "demo-password"). Existing users are kept.
 * Refuses to run when NODE_ENV=production.
 */
import { inArray } from "drizzle-orm";
import { parseArgs } from "node:util";
import { today } from "../src/lib/dates";
import { createDb, createPool } from "../src/server/db/client";
import { users } from "../src/server/db/schema";
import { AppError } from "../src/server/errors";
import { countBusinessRows, seedDemoData } from "../src/server/seed/demo";
import { insertUser } from "../src/server/services/users";

const DEMO_USERS = [
  { username: "admin", name: "Admin Servis", role: "admin" },
  { username: "siti", name: "Siti Rahmawati", role: "staff" },
  { username: "budi", name: "Budi Santoso", role: "staff" },
] as const;

async function main() {
  const { values } = parseArgs({
    options: {
      customers: { type: "string", default: "250" },
      seed: { type: "string", default: "20240601" },
      reset: { type: "boolean", default: false },
    },
  });
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed demo data with NODE_ENV=production.");
  const customerCount = Number(values.customers);
  const seed = Number(values.seed);
  if (!Number.isInteger(customerCount) || customerCount < 1 || customerCount > 20000) throw new Error("--customers must be 1..20000");
  if (!Number.isInteger(seed)) throw new Error("--seed must be an integer");

  const pool = createPool();
  const db = createDb(pool);
  try {
    const [[{ dbName }]] = (await pool.query("select database() as dbName")) as unknown as [[{ dbName: string }]];
    const existing = await countBusinessRows(db);
    if (existing > 0 && !values.reset) {
      throw new Error(
        `Database "${dbName}" already has ${existing} rows of customers/cars/bookings/services.\n` +
          `Re-run with --reset to DELETE them all and load demo data instead.`,
      );
    }
    if (existing > 0) {
      console.log(`Deleting ${existing} existing rows from "${dbName}"…`);
      const conn = await pool.getConnection();
      try {
        await conn.query("set foreign_key_checks = 0");
        for (const t of ["service_records", "bookings", "vehicles", "customers"]) await conn.query(`truncate table \`${t}\``);
        await conn.query("set foreign_key_checks = 1");
      } finally {
        conn.release();
      }
    }

    const password = process.env.RSA_DEMO_PASSWORD ?? "demo-password";
    const found = await db.select({ id: users.id, username: users.username }).from(users).where(inArray(users.username, DEMO_USERS.map((u) => u.username)));
    const created: string[] = [];
    for (const u of DEMO_USERS) {
      if (found.some((f) => f.username === u.username)) continue;
      const id = await insertUser(db, { ...u, password });
      found.push({ id, username: u.username });
      created.push(u.username);
    }

    const date = today();
    console.log(`Seeding "${dbName}" with ${customerCount} customers around ${date} (seed ${seed})…`);
    const s = await seedDemoData(db, { customers: customerCount, seed, today: date, staffIds: found.map((f) => f.id) });

    console.log(`
Done.
  Customers        ${s.customers}
  Cars             ${s.vehicles}
  Service records  ${s.serviceRecords}
  Bookings         ${s.bookings.scheduled} open, ${s.bookings.completed} completed, ${s.bookings.cancelled} cancelled
  Due today        ${s.dueToday}
  Due in 7 days    ${s.dueNext7Days}
  Overdue          ${s.overdue}`);
    if (created.length) {
      console.log(`\nCreated demo users ${created.join(", ")} with password "${password}". Change it before sharing this database.`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err instanceof AppError ? err.message : err instanceof Error ? err.message : err);
  process.exit(1);
});
