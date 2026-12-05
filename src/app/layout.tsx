import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "@/styles/m3-theme.css";
import "@/styles/m3.css";

import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { AppShell, type NavDestination } from "@/components/Navigation";
import { logout } from "@/server/actions/auth";
import { getCurrentUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: { default: "RSA", template: "%s · RSA" },
  description: "Reminder Servis Application",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9f9ff" },
    { media: "(prefers-color-scheme: dark)", color: "#111318" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <html lang="id">
        <body>{children}</body>
      </html>
    );
  }

  const destinations: NavDestination[] = [
    { href: "/", label: "Beranda", icon: "home" },
    { href: "/bookings", label: "Booking", icon: "event" },
    { href: "/reporting", label: "Laporan", icon: "bar_chart" },
    ...(user.role === "admin" ? [{ href: "/users", label: "Pengguna", icon: "group" } as const] : []),
    { href: "/account", label: "Akun", icon: "account_circle" },
  ];

  return (
    <html lang="id">
      <body>
        <AppShell
          destinations={destinations}
          footer={
            <form action={logout} className="nav-logout">
              <button type="submit" className="nav-item" title={`Keluar (${user.name})`}>
                <span className="indicator">
                  <Icon name="logout" />
                </span>
                Keluar
              </button>
            </form>
          }
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
