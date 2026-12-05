import { PageHeader } from "@/components/PageHeader";
import { requireUser } from "@/server/auth/session";
import { NewVehicleForm } from "./NewVehicleForm";

export default async function NewVehiclePage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Input pelanggan & mobil baru" back={{ href: "/", label: "Beranda" }} />
      <p className="muted">Jika nama dan telepon sudah terdaftar, mobil akan ditambahkan ke pelanggan tersebut.</p>
      <NewVehicleForm />
    </>
  );
}
