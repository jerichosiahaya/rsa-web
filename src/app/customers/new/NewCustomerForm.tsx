"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Field } from "@/components/Field";
import { createCustomerWithCar } from "@/lib/actions";
import { isIsoDate, suggestNextService } from "@/lib/dates";

export function NewCustomerForm() {
  const [tglBeli, setTglBeli] = useState("");
  const [tglServisTerakhir, setTglServisTerakhir] = useState("");
  const [tglServisSelanjutnya, setTglServisSelanjutnya] = useState("");

  // Suggest the next service whenever the purchase / last service date changes.
  function update(beli: string, terakhir: string) {
    setTglBeli(beli);
    setTglServisTerakhir(terakhir);
    if (isIsoDate(beli) && (terakhir === "" || isIsoDate(terakhir))) {
      setTglServisSelanjutnya(suggestNextService(beli, terakhir || null));
    }
  }

  return (
    <ActionForm action={createCustomerWithCar} submitLabel="Simpan" confirm="Simpan data pelanggan dan mobil?">
      <fieldset>
        <legend>Pelanggan</legend>
        <Field label="Nama" name="nama" required />
        <Field label="Alamat" name="alamat" required />
        <Field label="Telepon" name="telepon" type="tel" placeholder="+6281381669200" required />
      </fieldset>
      <fieldset>
        <legend>Mobil</legend>
        <Field label="No Polisi" name="noPolisi" placeholder="PA 1963 AU" required />
        <Field label="Model Kendaraan" name="model" required />
        <Field label="No Mesin" name="noMesin" required />
        <Field label="No Rangka (VIN)" name="noRangka" required />
        <Field label="Kilometer" name="kilometer" inputMode="numeric" placeholder="0" />
        <Field
          label="Tanggal Beli"
          name="tglBeli"
          type="date"
          required
          value={tglBeli}
          onChange={(e) => update(e.target.value, tglServisTerakhir)}
          hint={tglBeli ? `Servis 1.000 KM: ${suggestNextService(tglBeli, null)}` : undefined}
        />
      </fieldset>
      <fieldset>
        <legend>Servis</legend>
        <Field
          label="Tanggal Servis Terakhir"
          name="tglServisTerakhir"
          type="date"
          min={tglBeli || undefined}
          value={tglServisTerakhir}
          onChange={(e) => update(tglBeli, e.target.value)}
          hint="Kosongkan jika belum pernah servis"
        />
        <Field
          label="Tanggal Servis Selanjutnya"
          name="tglServisSelanjutnya"
          type="date"
          value={tglServisSelanjutnya}
          onChange={(e) => setTglServisSelanjutnya(e.target.value)}
          hint="Terisi otomatis, bisa diubah"
        />
      </fieldset>
    </ActionForm>
  );
}
