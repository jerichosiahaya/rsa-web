import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Nav } from "@/components/Nav";
import { getCurrentUser } from "@/server/auth/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "RSA - Reminder Servis Application",
  description: "Pengingat jadwal servis kendaraan",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="id">
      <body>
        {user && <Nav name={user.name} isAdmin={user.role === "admin"} />}
        <main>{children}</main>
      </body>
    </html>
  );
}
