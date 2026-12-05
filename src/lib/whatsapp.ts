/** Builds a wa.me link with a service reminder message. */
export function whatsappReminderUrl(opts: {
  telepon: string | null;
  nama: string | null;
  noPolisi: string | null;
  dealerName: string;
}): string | null {
  const digits = (opts.telepon ?? "").replace(/\D/g, "");
  if (!digits) return null;
  // Local numbers starting with 0 become +62 (Indonesia).
  const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  const text =
    `Halo Sdr/i ${opts.nama ?? ""}, kami dari ${opts.dealerName} ingin mengingatkan ` +
    `bahwa mobil Anda dengan no polisi ${opts.noPolisi ?? "-"} sudah harus diservis.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
