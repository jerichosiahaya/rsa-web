"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";
import type { NavDestination } from "./Navigation";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/" || pathname.startsWith("/vehicles");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ destinations }: { destinations: NavDestination[] }) {
  const pathname = usePathname();
  return (
    <>
      {destinations.map((d) => (
        <Link key={d.href} href={d.href} className="nav-item" aria-current={isActive(pathname, d.href) ? "page" : undefined}>
          <span className="indicator">
            <Icon name={d.icon} />
          </span>
          {d.label}
        </Link>
      ))}
    </>
  );
}
