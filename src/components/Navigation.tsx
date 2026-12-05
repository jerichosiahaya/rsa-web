import Link from "next/link";
import { Icon, type IconName } from "./Icon";
import { Button } from "./Button";
import type { ReactNode } from "react";
import { LogoMark } from "./Logo";
import { NavLinks } from "./NavLinks";

export type NavDestination = { href: string; label: string; icon: IconName };

/** App shell: navigation rail on large screens, navigation bar on compact screens. */
export function AppShell({ destinations, footer, children }: { destinations: NavDestination[]; footer: ReactNode; children: ReactNode }) {
  return (
    <div className="shell">
      <nav className="nav-rail" aria-label="Navigasi utama">
        <Link href="/" className="brand" aria-label="RSA beranda">
          <LogoMark size={48} />
        </Link>
        <NavLinks destinations={destinations} />
        <span className="spacer" />
        {footer}
      </nav>
      <main className="shell-content">
        <div className="shell-inner">{children}</div>
      </main>
    </div>
  );
}

/** Small top app bar with an optional back button and trailing actions. */
export function TopAppBar({ title, back, actions }: { title: string; back?: string; actions?: ReactNode }) {
  return (
    <header className="top-app-bar">
      {back && (
        <span className="back">
          <Button variant="text" icon="arrow_back" href={back}>
            Kembali
          </Button>
        </span>
      )}
      <h1>{title}</h1>
      {actions && <div className="actions">{actions}</div>}
    </header>
  );
}

export function PageTitle({ title, subtitle, icon }: { title: string; subtitle?: string; icon?: IconName }) {
  return (
    <>
      <h1 className="page-title">
        {icon && <Icon name={icon} />} {title}
      </h1>
      {subtitle && <p className="page-subtitle">{subtitle}</p>}
    </>
  );
}
