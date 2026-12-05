"use client";

import { Button } from "@/components/Button";
import { EmptyState } from "@/components/Display";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <EmptyState icon="error" title="Terjadi kesalahan">
      <p>Silakan coba lagi. Jika masalah berlanjut, hubungi admin.</p>
      <Button variant="tonal" onClick={reset}>
        Coba lagi
      </Button>
    </EmptyState>
  );
}
