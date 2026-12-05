import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

/** One-line list item with an overline label (read-only detail). */
export function DetailItem({ icon, label, value }: { icon?: IconName; label: string; value: ReactNode }) {
  const empty = value === null || value === undefined || value === "";
  return (
    <li className="list-item">
      {icon && (
        <span className="leading">
          <Icon name={icon} />
        </span>
      )}
      <span className="text">
        <span className="overline">{label}</span>
        <span className="headline">{empty ? "Belum ada" : value}</span>
      </span>
    </li>
  );
}

export function DetailList({ children }: { children: ReactNode }) {
  return <ul className="list">{children}</ul>;
}

export type ChipTone = "neutral" | "primary" | "secondary" | "tertiary" | "error";

export function Chip({ tone = "neutral", icon, children }: { tone?: ChipTone; icon?: IconName; children: ReactNode }) {
  return (
    <span className={`chip ${tone === "neutral" ? "" : tone}`}>
      {icon && <Icon name={icon} />}
      {children}
    </span>
  );
}

/** Days-until chip: overdue = error, within 3 days = tertiary, otherwise neutral. */
export function DueChip({ due }: { due: number | null }) {
  if (due === null) return <Chip>Belum dijadwalkan</Chip>;
  if (due < 0)
    return (
      <Chip tone="error" icon="warning">
        Terlambat {Math.abs(due)} hari
      </Chip>
    );
  if (due === 0)
    return (
      <Chip tone="tertiary" icon="schedule">
        Hari ini
      </Chip>
    );
  if (due <= 3) return <Chip tone="tertiary">{due} hari lagi</Chip>;
  return <Chip>{due} hari lagi</Chip>;
}

export function EmptyState({ icon = "search", title, children }: { icon?: IconName; title: string; children?: ReactNode }) {
  return (
    <div className="empty-state">
      <Icon name={icon} />
      <strong>{title}</strong>
      {children}
    </div>
  );
}

export function Card({
  title,
  icon,
  variant = "elevated",
  children,
  actions,
}: {
  title?: string;
  icon?: IconName;
  variant?: "elevated" | "filled" | "outlined";
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className={`card ${variant === "elevated" ? "" : variant}`}>
      {title && (
        <h2 className="card-title">
          {icon && <Icon name={icon} />}
          {title}
        </h2>
      )}
      {children}
      {actions && <div className="card-actions">{actions}</div>}
    </section>
  );
}

export function Banner({ tone = "info", children }: { tone?: "info" | "error" | "success"; children: ReactNode }) {
  const icon = tone === "error" ? "error" : tone === "success" ? "check_circle" : "info";
  return (
    <div className={`banner ${tone}`} role={tone === "error" ? "alert" : tone === "success" ? "status" : undefined}>
      <Icon name={icon} size={24} />
      <div>{children}</div>
    </div>
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span className="avatar" aria-hidden="true">
      {initials || "?"}
    </span>
  );
}
