/**
 * Applies pending migrations from ./drizzle. Safe to run on every deploy.
 *   npm run db:migrate
 */
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createDb, createPool } from "../src/server/db/client";

async function main() {
  const pool = createPool();
  try {
    await migrate(createDb(pool), { migrationsFolder: "drizzle" });
    console.log("Migrations applied.");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
