import type { Metadata } from "next";
import { ActionForm } from "@/components/ActionForm";
import { DialogForm } from "@/components/DialogForm";
import { PasswordField } from "@/components/PasswordField";
import { Avatar, Card, Chip } from "@/components/Display";
import { PageTitle } from "@/components/Navigation";
import { SelectField, TextField } from "@/components/TextField";
import { createUserAction, resetPasswordAction, setUserActiveAction } from "@/server/actions/users";
import { PASSWORD_MIN_LENGTH } from "@/server/auth/password";
import { requireAdmin } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { listUsers } from "@/server/services/users";

export const metadata: Metadata = { title: "Pengguna" };

export default async function UsersPage() {
  const actor = await requireAdmin();
  const users = await listUsers(getDb(), actor);
  const tz = process.env.APP_TIMEZONE || "Asia/Jayapura";

  return (
    <>
      <PageTitle title="Pengguna" subtitle="Akun staf yang bisa masuk ke RSA" />
      <div className="grid main-side">
        <div className="table-card">
          <div className="table-scroll">
            <table className="table stack">
              <thead>
                <tr>
                  <th>Pengguna</th>
                  <th>Peran</th>
                  <th>Login terakhir</th>
                  <th>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                        <Avatar name={u.name} />
                        <div>
                          <div className="strong">{u.name}</div>
                          <div className="muted">@{u.username}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="Peran">
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        <Chip tone={u.role === "admin" ? "primary" : "neutral"}>{u.role === "admin" ? "Admin" : "Staf"}</Chip>
                        {!u.isActive && <Chip tone="error">Nonaktif</Chip>}
                      </div>
                    </td>
                    <td className="muted" data-label="Login terakhir">
                      {u.lastLoginAt ? u.lastLoginAt.toLocaleString("id-ID", { timeZone: tz, dateStyle: "medium", timeStyle: "short" }) : "-"}
                    </td>
                    <td>
                      <div className="row-actions">
                        <DialogForm
                          trigger="Ganti password"
                          triggerIcon="lock_reset"
                          title={`Ganti password ${u.username}`}
                          action={resetPasswordAction.bind(null, u.id)}
                          submitLabel="Simpan password"
                        >
                          <PasswordField
                            label="Password baru"
                            name="password"
                            id={`pw-${u.id}`}
                            minLength={PASSWORD_MIN_LENGTH}
                            required
                            supporting={`Minimal ${PASSWORD_MIN_LENGTH} karakter`}
                          />
                        </DialogForm>
                        {u.id !== actor.id && (
                          <ActionForm
                            className="inline-form"
                            action={setUserActiveAction.bind(null, u.id, !u.isActive)}
                            submitLabel={u.isActive ? "Nonaktifkan" : "Aktifkan"}
                            submitIcon={u.isActive ? "block" : "how_to_reg"}
                            variant={u.isActive ? "danger" : "tonal"}
                            confirm={
                              u.isActive
                                ? { title: `Nonaktifkan ${u.username}?`, body: "Pengguna akan langsung keluar dan tidak bisa masuk lagi.", confirmLabel: "Nonaktifkan", icon: "block" }
                                : undefined
                            }
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Card title="Tambah pengguna" icon="person" variant="outlined">
          <ActionForm action={createUserAction} submitLabel="Tambah pengguna" submitIcon="add">
            <p className="required-note">Tanda * wajib diisi</p>
            <TextField label="Username" name="username" required supporting="Huruf kecil, angka, titik, garis bawah, strip" />
            <TextField label="Nama" name="name" required />
            <SelectField
              label="Peran"
              name="role"
              defaultValue="staff"
              options={[
                { value: "staff", label: "Staf" },
                { value: "admin", label: "Admin" },
              ]}
            />
            <PasswordField label="Password" name="password" minLength={PASSWORD_MIN_LENGTH} required supporting={`Minimal ${PASSWORD_MIN_LENGTH} karakter`} />
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
