import { Button } from "@/components/Button";
import { EmptyState } from "@/components/Display";

export default function NotFound() {
  return (
    <EmptyState icon="search" title="Data tidak ditemukan">
      <p>Halaman atau data yang Anda cari tidak ada.</p>
      <Button variant="tonal" icon="home" href="/">
        Ke beranda
      </Button>
    </EmptyState>
  );
}
