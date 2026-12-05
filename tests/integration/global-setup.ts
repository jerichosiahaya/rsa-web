import { migrate } from "drizzle-orm/mysql2/migrator";
import { createDb, createPool } from "../../src/server/db/client";

/** Recreates the schema in the test database from the migrations. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL must be set for integration tests (it will be wiped)");
  const pool = createPool(url);
  try {
    const [tables] = (await pool.query("show tables")) as unknown as [Record<string, string>[]];
    await pool.query("set foreign_key_checks = 0");
    for (const t of tables) await pool.query(`drop table \`${Object.values(t)[0]}\``);
    await pool.query("set foreign_key_checks = 1");
    await migrate(createDb(pool), { migrationsFolder: "drizzle" });
  } finally {
    await pool.end();
  }
}
