import type { Metadata } from "next";
import { TopAppBar } from "@/components/Navigation";
import { requireUser } from "@/server/auth/session";
import { NewVehicleForm } from "./NewVehicleForm";

export const metadata: Metadata = { title: "Input baru" };

export default async function NewVehiclePage() {
  await requireUser();
  return (
    <>
      <TopAppBar title="Pelanggan & mobil baru" back="/" />
      <p className="page-subtitle">Jika nama dan telepon sudah terdaftar, mobil akan ditambahkan ke pelanggan tersebut.</p>
      <NewVehicleForm />
    </>
  );
}
