import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export type ButtonVariant = "filled" | "tonal" | "outlined" | "text" | "danger";

type CommonProps = { variant?: ButtonVariant; icon?: IconName; size?: "small"; children: ReactNode };

/** M3 common button. Renders a link when `href` is set. */
export function Button({
  variant = "filled",
  icon,
  size,
  children,
  href,
  external,
  ...rest
}: CommonProps & { href?: string; external?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const className = `btn btn-${variant} state${size ? ` ${size}` : ""}`;
  const content = (
    <>
      {icon && <Icon name={icon} />}
      <span>{children}</span>
    </>
  );
  if (href) {
    return external ? (
      <a href={href} className={className} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    ) : (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={className} {...rest}>
      {content}
    </button>
  );
}

/** M3 icon button. `label` is required for accessibility and shown as a tooltip. */
export function IconButton({
  icon,
  label,
  href,
  external,
  tone,
  disabled,
  ...rest
}: {
  icon: IconName;
  label: string;
  href?: string;
  external?: boolean;
  tone?: "tonal" | "filled";
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const className = `icon-btn state ${tone ?? ""}`;
  if (href) {
    if (disabled) {
      return (
        <span className={className} aria-disabled="true" aria-label={label} title={label}>
          <Icon name={icon} />
        </span>
      );
    }
    return external ? (
      <a href={href} className={className} aria-label={label} title={label} target="_blank" rel="noopener noreferrer">
        <Icon name={icon} />
      </a>
    ) : (
      <Link href={href} className={className} aria-label={label} title={label}>
        <Icon name={icon} />
      </Link>
    );
  }
  return (
    <button type="button" className={className} aria-label={label} title={label} disabled={disabled} {...rest}>
      <Icon name={icon} />
    </button>
  );
}

/** Extended floating action button for the page's primary action. */
export function Fab({ href, icon, children }: { href: string; icon: IconName; children: ReactNode }) {
  return (
    <Link href={href} className="fab state">
      <Icon name={icon} />
      {children}
    </Link>
  );
}
