import { ActionForm } from "@/components/ActionForm";
import { Field } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { updateScheduleAction } from "@/server/actions/vehicles";
import { loadVehicle } from "../load";

export default async function EditSchedulePage({ params }: { params: Promise<{ id: string }> }) {
  const { vehicle } = await loadVehicle(params);
  return (
    <>
      <PageHeader title="Ubah tanggal servis" back={{ href: `/vehicles/${vehicle.id}`, label: vehicle.plateNumber ?? vehicle.vin }} />
      <ActionForm action={updateScheduleAction.bind(null, vehicle.id)} submitLabel="Simpan">
        <Field label="Servis terakhir" name="lastServiceDate" type="date" defaultValue={vehicle.lastServiceDate ?? ""} />
        <Field label="Servis selanjutnya" name="nextServiceDate" type="date" defaultValue={vehicle.nextServiceDate ?? ""} required />
      </ActionForm>
    </>
  );
}
