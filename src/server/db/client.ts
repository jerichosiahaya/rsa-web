import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

export type Database = MySql2Database<typeof schema>;
/** A database handle or an open transaction. Services accept either. */
export type Executor = Database | Parameters<Parameters<Database["transaction"]>[0]>[0];

export function createPool(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is not set");
  return mysql.createPool({
    uri: url,
    connectionLimit: Number(process.env.DATABASE_POOL_SIZE ?? 10),
    // Keep DATE columns as 'YYYY-MM-DD' strings; timestamps are UTC.
    dateStrings: ["DATE"],
    timezone: "Z",
  });
}

export function createDb(pool: mysql.Pool): Database {
  return drizzle(pool, { schema, mode: "default" });
}

const globalForDb = globalThis as unknown as { rsaPool?: mysql.Pool };
let cached: Database | undefined;

/** Shared database handle (one pool per process, reused across hot reloads). */
export function getDb(): Database {
  if (!cached) {
    const pool = globalForDb.rsaPool ?? createPool();
    if (process.env.NODE_ENV !== "production") globalForDb.rsaPool = pool;
    cached = createDb(pool);
  }
  return cached;
}
