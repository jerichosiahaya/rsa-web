/**
 * Creates a user (use it to bootstrap the first admin).
 *   npm run user:create -- --username admin --name "Admin" --role admin
 * The password is read from RSA_NEW_PASSWORD, or generated and printed once.
 */
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { createDb, createPool } from "../src/server/db/client";
import { AppError } from "../src/server/errors";
import { insertUser } from "../src/server/services/users";

async function main() {
  const { values } = parseArgs({
    options: {
      username: { type: "string" },
      name: { type: "string" },
      role: { type: "string", default: "staff" },
    },
  });
  if (!values.username) throw new Error("--username is required");

  const generated = !process.env.RSA_NEW_PASSWORD;
  const password = process.env.RSA_NEW_PASSWORD ?? randomBytes(12).toString("base64url");

  const pool = createPool();
  try {
    const id = await insertUser(createDb(pool), {
      username: values.username,
      name: values.name ?? values.username,
      role: values.role,
      password,
    });
    console.log(`Created user #${id} (${values.username}, ${values.role}).`);
    if (generated) console.log(`Password: ${password}\nStore it safely; it will not be shown again.`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err instanceof AppError ? err.message : err);
  process.exit(1);
});
