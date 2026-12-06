/** The Witness mark: a recording indicator inside a lens. */
export function LogoMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" className="fill-signal" />
    </svg>
  );
}

export function Logo() {
  return (
    <a
      href="/"
      className="inline-flex items-center gap-2 text-[1.0625rem] font-semibold tracking-tight text-ink"
    >
      <LogoMark />
      <span>Witness</span>
    </a>
  );
}
