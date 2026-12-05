/**
 * RSA logo mark: a service gauge whose needle points at the amber "service
 * due" marker. Source of truth: docs/brand/logo.svg (also src/app/icon.svg).
 */
export function LogoMark({ size = 48, title }: { size?: number; title?: string }) {
  return (
    <svg
      className="logo-mark"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <rect width="64" height="64" rx="15" fill="#1F5FAD" />
      <g fill="none" stroke="#fff" strokeLinecap="round">
        <path d="M16.41 46A18 18 0 0 1 41.27 21.57" strokeWidth="5.5" />
        <path d="M47.43 27.73A18 18 0 0 1 47.59 46" strokeWidth="5.5" />
        <path d="M32 37 38.7 30.3" strokeWidth="4.5" />
      </g>
      <circle cx="32" cy="37" r="4.5" fill="#fff" />
      <circle cx="44.73" cy="24.27" r="5.75" fill="#FFB340" />
    </svg>
  );
}
