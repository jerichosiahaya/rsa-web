"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div>
      <h1>Terjadi kesalahan</h1>
      <p className="muted">Silakan coba lagi. Jika masalah berlanjut, hubungi admin.</p>
      <button type="button" className="btn" onClick={reset}>
        Coba lagi
      </button>
    </div>
  );
}
