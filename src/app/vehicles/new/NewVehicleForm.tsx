"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { TextField } from "@/components/TextField";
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
    <ActionForm
      action={registerVehicleAction}
      submitLabel="Simpan"
      submitIcon="check_circle"
      className="form narrow"
      confirm={{ title: "Simpan data baru?", body: "Pelanggan dan mobil akan didaftarkan.", confirmLabel: "Simpan", icon: "directions_car" }}
    >
      <section className="card outlined">
        <fieldset>
          <legend>
            <Icon name="person" /> Pelanggan
          </legend>
          <TextField label="Nama" name="customerName" required autoComplete="off" />
          <TextField label="Telepon" name="customerPhone" type="tel" required supporting="Contoh: 0813 8166 9200 atau +62 813 8166 9200" />
          <TextField label="Alamat" name="customerAddress" />
        </fieldset>
      </section>
      <section className="card outlined">
        <fieldset>
          <legend>
            <Icon name="directions_car" /> Mobil
          </legend>
          <div className="form-row">
            <TextField label="No polisi" name="plateNumber" required supporting="Contoh: PA 1963 AU" />
            <TextField label="Model" name="model" required />
          </div>
          <TextField label="No rangka (VIN)" name="vin" required />
          <div className="form-row">
            <TextField label="No mesin" name="engineNumber" />
            <TextField label="Kilometer" name="odometerKm" inputMode="numeric" />
          </div>
          <TextField
            label="Tanggal beli"
            name="deliveryDate"
            type="date"
            required
            value={deliveryDate}
            onChange={(e) => update(e.target.value, lastServiceDate)}
            supporting={isIsoDate(deliveryDate) ? `Servis 1.000 KM: ${displayDate(suggestNextService(deliveryDate, null))}` : undefined}
          />
        </fieldset>
      </section>
      <section className="card outlined">
        <fieldset>
          <legend>
            <Icon name="build" /> Servis
          </legend>
          <TextField
            label="Servis terakhir"
            name="lastServiceDate"
            type="date"
            min={deliveryDate || undefined}
            value={lastServiceDate}
            onChange={(e) => update(deliveryDate, e.target.value)}
            supporting="Kosongkan jika belum pernah servis"
          />
          <TextField
            label="Servis selanjutnya"
            name="nextServiceDate"
            type="date"
            value={nextServiceDate}
            onChange={(e) => setNextServiceDate(e.target.value)}
            supporting="Terisi otomatis, bisa diubah"
          />
        </fieldset>
      </section>
    </ActionForm>
  );
}
