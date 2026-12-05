"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Field } from "@/components/Field";
import { displayDate, isIsoDate, suggestNextService } from "@/lib/dates";
import { registerVehicleAction } from "@/server/actions/vehicles";

export function NewVehicleForm() {
  const [deliveryDate, setDeliveryDate] = useState("");
  const [lastServiceDate, setLastServiceDate] = useState("");
  const [nextServiceDate, setNextServiceDate] = useState("");

  // Suggest the next service whenever the delivery / last service date changes.
  function update(delivery: string, last: string) {
    setDeliveryDate(delivery);
    setLastServiceDate(last);
    if (isIsoDate(delivery) && (last === "" || isIsoDate(last))) {
      setNextServiceDate(suggestNextService(delivery, last || null));
    }
  }

  return (
    <ActionForm action={registerVehicleAction} submitLabel="Simpan" confirm="Simpan data pelanggan dan mobil?">
      <fieldset>
        <legend>Pelanggan</legend>
        <Field label="Nama" name="customerName" required />
        <Field label="Telepon" name="customerPhone" type="tel" placeholder="+6281381669200" required />
        <Field label="Alamat" name="customerAddress" />
      </fieldset>
      <fieldset>
        <legend>Mobil</legend>
        <Field label="No Polisi" name="plateNumber" placeholder="PA 1963 AU" required />
        <Field label="Model Kendaraan" name="model" required />
        <Field label="No Rangka (VIN)" name="vin" required />
        <Field label="No Mesin" name="engineNumber" />
        <Field label="Kilometer" name="odometerKm" inputMode="numeric" placeholder="0" />
        <Field
          label="Tanggal Beli"
          name="deliveryDate"
          type="date"
          required
          value={deliveryDate}
          onChange={(e) => update(e.target.value, lastServiceDate)}
          hint={isIsoDate(deliveryDate) ? `Servis 1.000 KM: ${displayDate(suggestNextService(deliveryDate, null))}` : undefined}
        />
      </fieldset>
      <fieldset>
        <legend>Servis</legend>
        <Field
          label="Tanggal Servis Terakhir"
          name="lastServiceDate"
          type="date"
          min={deliveryDate || undefined}
          value={lastServiceDate}
          onChange={(e) => update(deliveryDate, e.target.value)}
          hint="Kosongkan jika belum pernah servis"
        />
        <Field
          label="Tanggal Servis Selanjutnya"
          name="nextServiceDate"
          type="date"
          value={nextServiceDate}
          onChange={(e) => setNextServiceDate(e.target.value)}
          hint="Terisi otomatis, bisa diubah"
        />
      </fieldset>
    </ActionForm>
  );
}
