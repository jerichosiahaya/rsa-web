import { ActionForm } from "@/components/ActionForm";
import { Field } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { createUserAction, resetPasswordAction, setUserActiveAction } from "@/server/actions/users";
import { requireAdmin } from "@/server/auth/session";
import { PASSWORD_MIN_LENGTH } from "@/server/auth/password";
import { getDb } from "@/server/db/client";
import { listUsers } from "@/server/services/users";

export default async function UsersPage() {
  const actor = await requireAdmin();
  const users = await listUsers(getDb(), actor);

  return (
    <>
      <PageHeader title="Pengguna" />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Username</th>
              <th>Nama</th>
              <th>Peran</th>
              <th>Status</th>
              <th>Login terakhir</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={u.isActive ? "" : "row-past"}>
                <td>{u.username}</td>
                <td>{u.name}</td>
                <td>{u.role}</td>
                <td>{u.isActive ? "Aktif" : "Nonaktif"}</td>
                <td>{u.lastLoginAt ? u.lastLoginAt.toLocaleString("id-ID", { timeZone: process.env.APP_TIMEZONE || "Asia/Jayapura" }) : "-"}</td>
                <td className="inline-forms">
                  {u.id !== actor.id && (
                    <ActionForm
                      action={setUserActiveAction.bind(null, u.id, !u.isActive)}
                      submitLabel={u.isActive ? "Nonaktifkan" : "Aktifkan"}
                      variant={u.isActive ? "danger" : "default"}
                      confirm={u.isActive ? `Nonaktifkan ${u.username}?` : undefined}
                    />
                  )}
                  <ActionForm action={resetPasswordAction.bind(null, u.id)} submitLabel="Reset password" variant="default">
                    <Field label="Password baru" name="password" id={`pw-${u.id}`} type="password" minLength={PASSWORD_MIN_LENGTH} required />
                  </ActionForm>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Tambah pengguna</h2>
      <ActionForm action={createUserAction} submitLabel="Tambah">
        <Field label="Username" name="username" required />
        <Field label="Nama" name="name" required />
        <div className="field">
          <label htmlFor="role">Peran</label>
          <select id="role" name="role" defaultValue="staff">
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <Field label="Password" name="password" type="password" minLength={PASSWORD_MIN_LENGTH} required />
      </ActionForm>
    </>
  );
}
