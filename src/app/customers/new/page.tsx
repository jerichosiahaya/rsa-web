import { PageHeader } from "@/components/PageHeader";
import { requireSession } from "@/lib/auth";
import { NewCustomerForm } from "./NewCustomerForm";

export default async function NewCustomerPage() {
  await requireSession();
  return (
    <>
      <PageHeader title="Input pelanggan & mobil baru" back={{ href: "/", label: "Beranda" }} />
      <p className="muted">Jika nama dan telepon sudah terdaftar, mobil akan ditambahkan ke pelanggan tersebut.</p>
      <NewCustomerForm />
    </>
  );
}
