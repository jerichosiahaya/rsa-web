import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Executor } from "../db/client";
import { customers } from "../db/schema";
import { notFound } from "../errors";
import { optionalText, parse, phone, requiredText } from "../validation";
import type { Actor } from "./actor";

export const customerInput = z.object({
  name: requiredText("Nama"),
  phone,
  address: optionalText("Alamat"),
});
export type CustomerInput = z.output<typeof customerInput>;

/** Reuses the customer with the same name and phone, or creates one. */
export async function findOrCreateCustomer(db: Executor, input: CustomerInput): Promise<number> {
  const [existing] = await db
    .select({ id: customers.id })
    .from(customers)
    .where(and(eq(customers.phone, input.phone), eq(customers.name, input.name)))
    .limit(1);
  if (existing) return existing.id;
  const [row] = await db.insert(customers).values(input).$returningId();
  return row.id;
}

export async function updateCustomer(db: Executor, _actor: Actor, customerId: number, input: unknown) {
  const v = parse(customerInput, input);
  const [res] = await db.update(customers).set(v).where(eq(customers.id, customerId));
  if (res.affectedRows === 0) throw notFound("Pelanggan");
}
