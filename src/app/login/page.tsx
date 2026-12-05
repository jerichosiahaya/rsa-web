import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { PasswordField } from "@/components/PasswordField";
import { TextField } from "@/components/TextField";
import { login } from "@/server/actions/auth";
import { getCurrentUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <main className="login-wrap">
      <div className="login-card">
        <div className="brand-mark">
          <Icon name="directions_car" />
        </div>
        <h1>Masuk ke RSA</h1>
        <p>Reminder Servis Application</p>
        <ActionForm action={login} submitLabel="Masuk">
          <TextField label="Username" name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required autoFocus />
          <PasswordField label="Password" name="password" autoComplete="current-password" required />
        </ActionForm>
      </div>
    </main>
  );
}
