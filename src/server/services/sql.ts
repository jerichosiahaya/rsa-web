import { sql, type SQL, type AnyColumn } from "drizzle-orm";

/** Case-insensitive "contains" match with LIKE wildcards escaped. */
export function contains(column: AnyColumn | SQL, term: string): SQL {
  const escaped = term.replace(/[\\%_]/g, (c) => `\\${c}`);
  return sql`${column} like ${`%${escaped}%`}`;
}

export const countAll = () => sql<number>`count(*)`.mapWith(Number);
