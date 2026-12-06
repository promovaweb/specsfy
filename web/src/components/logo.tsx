/** Specsfy mark (brand/logo/icon.svg) drawn with theme colors. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Specsfy">
      <rect width="64" height="64" rx="14" fill="#201532" />
      <g strokeLinecap="round" strokeLinejoin="round">
        <path stroke="#F4EDFF" strokeWidth="4.5" d="M10 10h30" />
        <rect x="8" y="22" width="15" height="15" rx="3" fill="#B780FF" />
        <path fill="none" stroke="#201532" strokeWidth="2.8" d="m11.5 29 3 3 5-6" />
        <rect x="9.5" y="44" width="12" height="12" rx="2" fill="none" stroke="#F4EDFF" strokeWidth="3" />
        <path stroke="#F4EDFF" strokeWidth="4" d="M32 30h22M32 50h16" />
      </g>
    </svg>
  );
}
