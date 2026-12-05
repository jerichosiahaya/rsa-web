"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "../db/client";
import { requireUser } from "../auth/session";
import { cancelBooking, createBooking, rescheduleBooking } from "../services/bookings";
import { recordService } from "../services/service-records";
import { fields, run, type ActionState } from "./run";

async function done(path: string): Promise<never> {
  revalidatePath("/", "layout");
  redirect(path);
}

export async function createBookingAction(vehicleId: number, _prev: ActionState, formData: FormData) {
  const result = await run(async () => {
    await createBooking(getDb(), await requireUser(), vehicleId, fields(formData));
  });
  return result ?? done("/bookings?notice=booking-created");
}

export async function rescheduleBookingAction(bookingId: number, _prev: ActionState, formData: FormData) {
  const result = await run(async () => {
    await rescheduleBooking(getDb(), await requireUser(), bookingId, fields(formData));
  });
  return result ?? done("/bookings?notice=booking-updated");
}

export async function cancelBookingAction(bookingId: number, _prev: ActionState, _formData: FormData) {
  const result = await run(async () => {
    await cancelBooking(getDb(), await requireUser(), bookingId);
  });
  return result ?? done("/bookings?tab=cancelled&notice=booking-cancelled");
}

export async function recordServiceAction(vehicleId: number, _prev: ActionState, formData: FormData) {
  const result = await run(async () => {
    await recordService(getDb(), await requireUser(), vehicleId, fields(formData));
  });
  return result ?? done(`/vehicles/${vehicleId}?notice=service-recorded`);
}
