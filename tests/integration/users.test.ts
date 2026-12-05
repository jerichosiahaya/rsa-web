import { describe, expect, it } from "vitest";
import { authenticate, changeOwnPassword, createUser, getSessionUser, insertUser, setUserActive } from "../../src/server/services/users";
import { db, makeActor, useCleanDatabase } from "./helpers";

useCleanDatabase();

describe("users", () => {
  it("authenticates with the right password only", async () => {
    await insertUser(db, { username: "Admin", name: "Admin", role: "admin", password: "password-123" });
    expect(await authenticate(db, "admin", "password-123")).toMatchObject({ username: "admin", role: "admin" });
    expect(await authenticate(db, "admin", "wrong-password")).toBeNull();
    expect(await authenticate(db, "nobody", "password-123")).toBeNull();
  });

  it("rejects duplicate usernames and short passwords", async () => {
    await insertUser(db, { username: "budi", name: "B", role: "staff", password: "password-123" });
    await expect(insertUser(db, { username: "budi", name: "B", role: "staff", password: "password-123" })).rejects.toThrow(/sudah dipakai/);
    await expect(insertUser(db, { username: "ani", name: "A", role: "staff", password: "short" })).rejects.toThrow(/minimal/);
  });

  it("only lets admins manage users", async () => {
    const staff = await makeActor("staff");
    await expect(createUser(db, staff, { username: "x1", name: "X", role: "staff", password: "password-123" })).rejects.toThrow(/akses/);
  });

  it("revokes sessions when deactivated or the password changes", async () => {
    const admin = await makeActor("admin");
    const staff = await makeActor("staff");
    expect(await getSessionUser(db, { userId: staff.id, version: 1 })).not.toBeNull();

    await setUserActive(db, admin, staff.id, false);
    expect(await getSessionUser(db, { userId: staff.id, version: 1 })).toBeNull();
    expect(await authenticate(db, staff.name, "password-123")).toBeNull();
    await setUserActive(db, admin, staff.id, true);

    const user = await authenticate(db, staff.name, "password-123");
    const version = await changeOwnPassword(db, staff, "password-123", "new-password-456");
    expect(version).toBe(user!.sessionVersion + 1);
    expect(await getSessionUser(db, { userId: staff.id, version: user!.sessionVersion })).toBeNull();
    expect(await getSessionUser(db, { userId: staff.id, version })).not.toBeNull();
    await expect(changeOwnPassword(db, staff, "wrong", "another-password")).rejects.toThrow(/salah/);
  });

  it("prevents admins from deactivating themselves", async () => {
    const admin = await makeActor("admin");
    await expect(setUserActive(db, admin, admin.id, false)).rejects.toThrow(/sendiri/);
  });
});
