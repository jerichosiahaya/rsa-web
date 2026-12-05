import Link from "next/link";
import { Icon, type IconName } from "./Icon";

type Tab = { key: string; label: string; icon?: IconName };

/** M3 primary tabs driven by the `tab` query parameter (every tab is linkable). */
export function Tabs({ tabs, active, basePath }: { tabs: Tab[]; active: string; basePath: string }) {
  return (
    <nav className="tabs" aria-label="Tab">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={`${basePath}?tab=${t.key}`}
          className="tab state"
          aria-current={t.key === active ? "page" : undefined}
        >
          {t.icon && <Icon name={t.icon} />}
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
