import Link from "next/link";

export default function NotFound() {
  return (
    <div>
      <h1>Data tidak ditemukan</h1>
      <p>
        <Link href="/">Kembali ke beranda</Link>
      </p>
    </div>
  );
}
