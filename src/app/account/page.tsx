import { ActionForm } from "@/components/ActionForm";
import { Field, Info } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { changePasswordAction } from "@/server/actions/auth";
import { PASSWORD_MIN_LENGTH } from "@/server/auth/password";
import { requireUser } from "@/server/auth/session";

export default async function AccountPage() {
  const actor = await requireUser();
  return (
    <>
      <PageHeader title="Akun saya" />
      <Info label="Nama" value={actor.name} />
      <Info label="Peran" value={actor.role} />
      <h2>Ubah password</h2>
      <ActionForm action={changePasswordAction} submitLabel="Ubah password">
        <Field label="Password saat ini" name="currentPassword" type="password" autoComplete="current-password" required />
        <Field label="Password baru" name="newPassword" type="password" autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} required />
        <Field label="Ulangi password baru" name="confirmPassword" type="password" autoComplete="new-password" required />
      </ActionForm>
    </>
  );
}
