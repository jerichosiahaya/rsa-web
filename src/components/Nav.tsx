import Link from "next/link";
import { logout } from "@/server/actions/auth";

export function Nav({ name, isAdmin }: { name: string; isAdmin: boolean }) {
  return (
    <header className="nav">
      <Link href="/" className="brand">
        RSA
      </Link>
      <nav>
        <Link href="/">Beranda</Link>
        <Link href="/bookings">Booking</Link>
        <Link href="/reporting">Laporan</Link>
        {isAdmin && <Link href="/users">Pengguna</Link>}
      </nav>
      <Link href="/account" className="user">
        {name}
      </Link>
      <form action={logout}>
        <button type="submit" className="btn btn-link">
          Keluar
        </button>
      </form>
    </header>
  );
}
