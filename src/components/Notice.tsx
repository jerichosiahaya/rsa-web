import { Banner } from "./Display";

/**
 * Confirmation shown after an action redirected here (?notice=code), so the
 * user always sees that their change was saved. Only known codes are shown.
 */
const MESSAGES: Record<string, string> = {
  registered: "Pelanggan dan mobil berhasil disimpan.",
  "service-recorded": "Servis berhasil dicatat. Jadwal servis berikutnya sudah diperbarui.",
  "schedule-updated": "Tanggal servis berhasil diubah.",
  "booking-created": "Booking berhasil dibuat.",
  "booking-updated": "Jadwal booking berhasil diubah.",
  "booking-cancelled": "Booking berhasil dibatalkan.",
};

export function Notice({ code }: { code: string | undefined }) {
  const message = code ? MESSAGES[code] : undefined;
  return message ? <Banner tone="success">{message}</Banner> : null;
}
