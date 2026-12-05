import type { Metadata } from "next";
import { ActionForm } from "@/components/ActionForm";
import { Avatar, Card, Chip } from "@/components/Display";
import { PageTitle } from "@/components/Navigation";
import { TextField } from "@/components/TextField";
import { Button } from "@/components/Button";
import { changePasswordAction, logout } from "@/server/actions/auth";
import { PASSWORD_MIN_LENGTH } from "@/server/auth/password";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Akun" };

export default async function AccountPage() {
  const actor = await requireUser();
  return (
    <>
      <PageTitle title="Akun saya" />
      <div className="grid" style={{ maxWidth: 960 }}>
        <Card variant="filled">
          <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
            <Avatar name={actor.name} />
            <div>
              <div style={{ font: "var(--md-title-large)" }}>{actor.name}</div>
              <Chip tone={actor.role === "admin" ? "primary" : "neutral"}>{actor.role === "admin" ? "Admin" : "Staf"}</Chip>
            </div>
          </div>
          <form action={logout} className="card-actions">
            <Button type="submit" variant="outlined" icon="logout">
              Keluar
            </Button>
          </form>
        </Card>
        <Card title="Ubah password" icon="lock_reset">
          <ActionForm action={changePasswordAction} submitLabel="Ubah password">
            <TextField label="Password saat ini" name="currentPassword" type="password" autoComplete="current-password" required />
            <TextField
              label="Password baru"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
              required
              supporting={`Minimal ${PASSWORD_MIN_LENGTH} karakter. Sesi di perangkat lain akan keluar.`}
            />
            <TextField label="Ulangi password baru" name="confirmPassword" type="password" autoComplete="new-password" required />
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
