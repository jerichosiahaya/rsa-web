import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Nav } from "@/components/Nav";
import { getSession } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "RSA - Reminder Servis Application",
  description: "Pengingat jadwal servis kendaraan",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  return (
    <html lang="id">
      <body>
        {session && <Nav />}
        <main>{children}</main>
      </body>
    </html>
  );
}
