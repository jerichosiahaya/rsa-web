import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ActionForm";
import { Field } from "@/components/Field";
import { login } from "@/server/actions/auth";
import { getCurrentUser } from "@/server/auth/session";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="login">
      <h1>RSA</h1>
      <p className="muted">Reminder Servis Application</p>
      <ActionForm action={login} submitLabel="Masuk">
        <Field label="Username" name="username" autoComplete="username" required autoFocus />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      </ActionForm>
    </div>
  );
}
