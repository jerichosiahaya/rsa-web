import { ICON_PATHS, type IconName } from "./icons.generated";

export type { IconName };

/** Material Symbols (outlined) icon. Decorative unless a `label` is given. */
export function Icon({ name, size = 24, label }: { name: IconName; size?: number; label?: string }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 -960 960 960"
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
