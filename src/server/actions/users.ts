"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "../db/client";
import { requireUser } from "../auth/session";
import { createUser, resetPassword, setUserActive } from "../services/users";
import { fields, run, type ActionState } from "./run";

export async function createUserAction(_prev: ActionState, formData: FormData) {
  return run(async () => {
    await createUser(getDb(), await requireUser(), fields(formData));
    revalidatePath("/users");
    return { success: "Pengguna dibuat" };
  });
}

export async function setUserActiveAction(userId: number, isActive: boolean, _prev: ActionState, _fd: FormData) {
  return run(async () => {
    await setUserActive(getDb(), await requireUser(), userId, isActive);
    revalidatePath("/users");
    return { success: isActive ? "Pengguna diaktifkan" : "Pengguna dinonaktifkan" };
  });
}

export async function resetPasswordAction(userId: number, _prev: ActionState, formData: FormData) {
  return run(async () => {
    await resetPassword(getDb(), await requireUser(), userId, fields(formData).password);
    return { success: "Password direset" };
  });
}
