import { ActionForm } from "@/components/ActionForm";
import { TopAppBar } from "@/components/Navigation";
import { TextField } from "@/components/TextField";
import { updateScheduleAction } from "@/server/actions/vehicles";
import { loadVehicle } from "../load";

export default async function EditSchedulePage({ params }: { params: Promise<{ id: string }> }) {
  const { vehicle } = await loadVehicle(params);
  return (
    <>
      <TopAppBar title="Ubah tanggal servis" back={`/vehicles/${vehicle.id}`} />
      <section className="card outlined" style={{ maxWidth: 560 }}>
        <ActionForm action={updateScheduleAction.bind(null, vehicle.id)} submitLabel="Simpan">
          <TextField label="Servis terakhir" name="lastServiceDate" type="date" defaultValue={vehicle.lastServiceDate ?? ""} />
          <TextField label="Servis selanjutnya" name="nextServiceDate" type="date" defaultValue={vehicle.nextServiceDate ?? ""} required />
        </ActionForm>
      </section>
    </>
  );
}
