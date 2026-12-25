import type { ReactNode } from "react";

/** Simple line icons in the site's drawing style: 24-unit grid, round joins, current colour. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const ICONS: Record<string, ReactNode> = {
  // What you're here for
  learn: (
    <Icon>
      <path d="M3 5.5c2.5-1 5.5-1 9 1v13c-3.5-2-6.5-2-9-1z" />
      <path d="M21 5.5c-2.5-1-5.5-1-9 1v13c3.5-2 6.5-2 9-1z" />
    </Icon>
  ),
  practicals: (
    <Icon>
      <path d="M9 3h6M10 3v6l-5.2 9a1.6 1.6 0 0 0 1.4 2.4h11.6a1.6 1.6 0 0 0 1.4-2.4L14 9V3" />
      <path d="M7.2 15h9.6" />
    </Icon>
  ),
  exams: (
    <Icon>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </Icon>
  ),
  placements: (
    <Icon>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18" />
    </Icon>
  ),
  projects: (
    <Icon>
      <path d="m12 3 8 4.5-8 4.5-8-4.5z" />
      <path d="m4 12 8 4.5 8-4.5M4 16.5 12 21l8-4.5" />
    </Icon>
  ),
  // Tracks
  full_stack: (
    <Icon>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 8.5h18M10 12.5 8 14.5l2 2M14 12.5l2 2-2 2" />
    </Icon>
  ),
  data_analytics: (
    <Icon>
      <path d="M4 20V4M4 20h16" />
      <path d="M8 16v-4M12 16V8M16 16v-6" />
    </Icon>
  ),
  ai_ml: (
    <Icon>
      <circle cx="6" cy="7" r="2" />
      <circle cx="6" cy="17" r="2" />
      <circle cx="18" cy="12" r="2" />
      <path d="m8 7.8 8 3.4M8 16.2l8-3.4M6 9v6" />
    </Icon>
  ),
  dsa: (
    <Icon>
      <circle cx="12" cy="5" r="2" />
      <circle cx="6" cy="12" r="2" />
      <circle cx="18" cy="12" r="2" />
      <circle cx="10" cy="19" r="2" />
      <path d="m10.7 6.6-3.4 3.8M13.3 6.6l3.4 3.8M7 13.8l2.1 3.5" />
    </Icon>
  ),
  system_design: (
    <Icon>
      <rect x="4" y="3" width="16" height="5" rx="1.5" />
      <rect x="4" y="10" width="16" height="5" rx="1.5" />
      <path d="M12 15v3M7 21h10M12 18v3M7.5 5.5h.01M7.5 12.5h.01" />
    </Icon>
  ),
  hft: (
    <Icon>
      <path d="M6 3v4M6 15v6M12 6v3M12 17v4M18 3v3M18 12v9" />
      <rect x="4.5" y="7" width="3" height="8" rx=".5" />
      <rect x="10.5" y="9" width="3" height="8" rx=".5" />
      <rect x="16.5" y="6" width="3" height="6" rx=".5" />
    </Icon>
  ),
};

/** The icon for an option, or nothing if it has none. */
export function OptionIcon({ id }: { id: string }) {
  return ICONS[id] ?? null;
}
