"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../db/client";
import { clearFailures, isRateLimited, recordFailure } from "../auth/rate-limit";
import { endSession, requireUser, startSession } from "../auth/session";
import { authenticate, changeOwnPassword } from "../services/users";
import { fields, run, type ActionState } from "./run";

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { username = "", password = "" } = fields(formData);
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${ip}:${username.toLowerCase()}`;
  if (isRateLimited(key)) return { error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." };

  const user = await authenticate(getDb(), username, password);
  if (!user) {
    recordFailure(key);
    return { error: "Username atau password salah" };
  }
  clearFailures(key);
  await startSession(user);
  redirect("/");
}

export async function logout() {
  await endSession();
  redirect("/login");
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return run(async () => {
    const actor = await requireUser();
    const f = fields(formData);
    if (f.newPassword !== f.confirmPassword) return { error: "Konfirmasi password tidak sama" };
    const version = await changeOwnPassword(getDb(), actor, f.currentPassword ?? "", f.newPassword);
    // Other sessions are revoked; keep this one.
    await startSession({ id: actor.id, sessionVersion: version });
    return { success: "Password diubah" };
  });
}
