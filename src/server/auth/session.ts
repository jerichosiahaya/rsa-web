import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "../db/client";
import type { Actor } from "../services/actor";
import { getSessionUser, type PublicUser } from "../services/users";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSessionToken, verifySessionToken } from "./token";

export async function startSession(user: Pick<PublicUser, "id" | "sessionVersion">) {
  const token = await signSessionToken({ userId: user.id, version: user.sessionVersion });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "true",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in, active user for this request (memoised per request). */
export const getCurrentUser = cache(async (): Promise<PublicUser | null> => {
  const claims = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  return claims ? getSessionUser(getDb(), claims) : null;
});

const toActor = (u: PublicUser): Actor => ({ id: u.id, role: u.role, name: u.name });

/** For pages: redirects to /login when not signed in. */
export async function requireUser(): Promise<Actor> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return toActor(user);
}

/** For admin-only pages: non-admins are sent to the dashboard. */
export async function requireAdmin(): Promise<Actor> {
  const actor = await requireUser();
  if (actor.role !== "admin") redirect("/");
  return actor;
}
