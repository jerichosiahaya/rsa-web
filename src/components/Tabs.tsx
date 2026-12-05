import Link from "next/link";

type Tab = { key: string; label: string; count?: number };

/** Tabs driven by the `tab` query parameter, so every tab is linkable. */
export function Tabs({ tabs, active, basePath }: { tabs: Tab[]; active: string; basePath: string }) {
  return (
    <nav className="tabs" aria-label="Tabs">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={`${basePath}?tab=${t.key}`}
          className={t.key === active ? "tab active" : "tab"}
          aria-current={t.key === active ? "page" : undefined}
        >
          {t.label}
          {t.count !== undefined && <span className="badge">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
