import Link from "next/link";
import { logout } from "@/lib/actions";

export function Nav() {
  return (
    <header className="nav">
      <Link href="/" className="brand">
        RSA
      </Link>
      <nav>
        <Link href="/">Beranda</Link>
        <Link href="/bookings">Booking</Link>
        <Link href="/reporting">Laporan</Link>
      </nav>
      <form action={logout}>
        <button type="submit" className="btn btn-link">
          Keluar
        </button>
      </form>
    </header>
  );
}
