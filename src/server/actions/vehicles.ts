"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "../db/client";
import { requireUser } from "../auth/session";
import { updateCustomer } from "../services/customers";
import { registerVehicle, updateServiceSchedule, updateVehicle } from "../services/vehicles";
import { fields, run, type ActionState } from "./run";

export async function registerVehicleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let vehicleId = 0;
  const result = await run(async () => {
    const actor = await requireUser();
    const f = fields(formData);
    vehicleId = await registerVehicle(getDb(), actor, {
      customer: { name: f.customerName, phone: f.customerPhone, address: f.customerAddress },
      vehicle: {
        vin: f.vin,
        plateNumber: f.plateNumber,
        model: f.model,
        engineNumber: f.engineNumber,
        deliveryDate: f.deliveryDate,
        odometerKm: f.odometerKm,
        lastServiceDate: f.lastServiceDate,
        nextServiceDate: f.nextServiceDate,
      },
    });
  });
  if (result) return result;
  revalidatePath("/");
  redirect(`/vehicles/${vehicleId}?notice=registered`);
}

export async function updateVehicleAction(vehicleId: number, _prev: ActionState, formData: FormData) {
  return run(async () => {
    const actor = await requireUser();
    await updateVehicle(getDb(), actor, vehicleId, fields(formData));
    revalidatePath("/", "layout");
    return { success: "Data mobil disimpan" };
  });
}

export async function updateCustomerAction(customerId: number, _prev: ActionState, formData: FormData) {
  return run(async () => {
    const actor = await requireUser();
    await updateCustomer(getDb(), actor, customerId, fields(formData));
    revalidatePath("/", "layout");
    return { success: "Data pelanggan disimpan" };
  });
}

export async function updateScheduleAction(vehicleId: number, _prev: ActionState, formData: FormData) {
  const result = await run(async () => {
    const actor = await requireUser();
    await updateServiceSchedule(getDb(), actor, vehicleId, fields(formData));
  });
  if (result) return result;
  revalidatePath("/", "layout");
  redirect(`/vehicles/${vehicleId}?notice=schedule-updated`);
}
