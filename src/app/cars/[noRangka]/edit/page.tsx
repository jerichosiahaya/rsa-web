import { ActionForm } from "@/components/ActionForm";
import { Field } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";
import { updateServiceDates } from "@/lib/actions";
import { carHref, loadCar } from "../load";

export default async function EditServiceDatesPage({ params }: { params: Promise<{ noRangka: string }> }) {
  const car = await loadCar(params);
  return (
    <>
      <PageHeader title="Ubah tanggal servis" back={{ href: carHref(car.noRangka), label: car.noPolisi ?? car.noRangka }} />
      <ActionForm action={updateServiceDates.bind(null, car.noRangka)} submitLabel="Simpan">
        <Field label="Servis terakhir" name="tglServisTerakhir" type="date" defaultValue={car.tglServisTerakhir ?? ""} />
        <Field
          label="Servis selanjutnya"
          name="tglServisSelanjutnya"
          type="date"
          defaultValue={car.tglServisSelanjutnya ?? ""}
          required
        />
      </ActionForm>
    </>
  );
}
