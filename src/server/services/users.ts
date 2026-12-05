import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { Executor } from "../db/client";
import { USER_ROLES, users, type User } from "../db/schema";
import { conflict, isDuplicateKey, notFound, validationError } from "../errors";
import { getDummyHash, hashPassword, PASSWORD_MIN_LENGTH, verifyPassword } from "../auth/password";
import type { SessionClaims } from "../auth/token";
import { parse, requiredText } from "../validation";
import { assertAdmin, type Actor } from "./actor";

export type PublicUser = Omit<User, "passwordHash">;

const publicColumns = {
  id: users.id,
  username: users.username,
  name: users.name,
  role: users.role,
  isActive: users.isActive,
  sessionVersion: users.sessionVersion,
  lastLoginAt: users.lastLoginAt,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

const password = z.string().min(PASSWORD_MIN_LENGTH, `Password minimal ${PASSWORD_MIN_LENGTH} karakter`).max(200);

const newUserSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]{3,50}$/, "Username 3-50 karakter: huruf kecil, angka, titik, garis bawah, strip"),
  name: requiredText("Nama"),
  role: z.enum(USER_ROLES),
  password,
});

/** Creates a user without permission checks (used by the bootstrap CLI). */
export async function insertUser(db: Executor, input: unknown): Promise<number> {
  const v = parse(newUserSchema, input);
  try {
    const [row] = await db
      .insert(users)
      .values({ username: v.username, name: v.name, role: v.role, passwordHash: await hashPassword(v.password) })
      .$returningId();
    return row.id;
  } catch (err) {
    if (isDuplicateKey(err, "users_username_uq")) throw conflict(`Username ${v.username} sudah dipakai`);
    throw err;
  }
}

export async function createUser(db: Executor, actor: Actor, input: unknown) {
  assertAdmin(actor);
  return insertUser(db, input);
}

export async function listUsers(db: Executor, actor: Actor): Promise<PublicUser[]> {
  assertAdmin(actor);
  return db.select(publicColumns).from(users).orderBy(asc(users.username));
}

/** Checks credentials. Returns the user only when active and the password matches. */
export async function authenticate(db: Executor, username: string, pw: string): Promise<PublicUser | null> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.username, username.trim().toLowerCase()))
    .limit(1);
  // Always run a hash comparison so unknown usernames take as long as known ones.
  const ok = await verifyPassword(pw, user?.passwordHash ?? (await getDummyHash()));
  if (!user || !ok || !user.isActive) return null;
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  const { passwordHash: _omit, ...rest } = user;
  return rest;
}

/** Resolves a session to its user; null when the user is gone, inactive or the session was revoked. */
export async function getSessionUser(db: Executor, claims: SessionClaims): Promise<PublicUser | null> {
  const [user] = await db.select(publicColumns).from(users).where(eq(users.id, claims.userId)).limit(1);
  if (!user || !user.isActive || user.sessionVersion !== claims.version) return null;
  return user;
}

/** Activates/deactivates a user. Deactivating also ends their sessions. */
export async function setUserActive(db: Executor, actor: Actor, userId: number, isActive: boolean) {
  assertAdmin(actor);
  if (userId === actor.id && !isActive) throw validationError("Tidak bisa menonaktifkan akun sendiri");
  const [res] = await db
    .update(users)
    .set({ isActive, sessionVersion: sql`${users.sessionVersion} + 1` })
    .where(eq(users.id, userId));
  if (res.affectedRows === 0) throw notFound("Pengguna");
}

/** Admin password reset. Ends the user's existing sessions. */
export async function resetPassword(db: Executor, actor: Actor, userId: number, newPassword: unknown) {
  assertAdmin(actor);
  const pw = parse(password, newPassword);
  const [res] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(pw), sessionVersion: sql`${users.sessionVersion} + 1` })
    .where(eq(users.id, userId));
  if (res.affectedRows === 0) throw notFound("Pengguna");
}

/** Lets a user change their own password. Ends their other sessions. Returns the new session version. */
export async function changeOwnPassword(db: Executor, actor: Actor, current: string, next: unknown): Promise<number> {
  const pw = parse(password, next);
  const [user] = await db.select().from(users).where(eq(users.id, actor.id)).limit(1);
  if (!user) throw notFound("Pengguna");
  if (!(await verifyPassword(current, user.passwordHash))) throw validationError("Password saat ini salah");
  const version = user.sessionVersion + 1;
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(pw), sessionVersion: version })
    .where(eq(users.id, actor.id));
  return version;
}
