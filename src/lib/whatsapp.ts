import { normalizePhone } from "./phone";

/** Builds a wa.me link with a service reminder message. */
export function whatsappReminderUrl(opts: {
  phone: string | null;
  name: string | null;
  plateNumber: string | null;
  dealerName: string;
}): string | null {
  const phone = normalizePhone(opts.phone);
  if (!phone) return null;
  const text =
    `Halo Sdr/i ${opts.name ?? ""}, kami dari ${opts.dealerName} ingin mengingatkan ` +
    `bahwa mobil Anda dengan no polisi ${opts.plateNumber ?? "-"} sudah harus diservis.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
