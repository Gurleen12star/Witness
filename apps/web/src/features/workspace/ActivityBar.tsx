import type { ReactNode } from "react";
import type { Layout } from "./layout";

type Props = {
  layout: Layout;
  onChange: (patch: Partial<Layout>) => void;
  onReset: () => void;
  /** Opens the course map, or in practice the problem list. */
  onMap: () => void;
  mapOpen: boolean;
  mapLabel: string;
  /** What the left panel holds: "Lesson", "Task" or "Problem". */
  problemLabel: string;
  /** Whether this lesson or task has a flowchart to show. */
  hasFlow: boolean;
  onShortcuts: () => void;
  dashboard: string;
};

/**
 * The strip of icons down the left edge, as in an editor. Each opens or closes a panel; the open
 * ones are lit. Only on wide screens: phones switch panels with the tabs at the bottom.
 */
export function ActivityBar({
  layout,
  onChange,
  onReset,
  onMap,
  mapOpen,
  mapLabel,
  problemLabel,
  hasFlow,
  onShortcuts,
  dashboard,
}: Props) {
  return (
    <nav
      aria-label="Panels"
      className="hidden w-12 shrink-0 flex-col items-center gap-1 border-r border-line bg-surface py-2 lg:flex"
    >
      <Item label={mapLabel} pressed={mapOpen} onClick={onMap}>
        <path d="M4 6h12M4 10h12M4 14h8" />
      </Item>
      <Item
        label={`${problemLabel} panel`}
        pressed={layout.problem}
        onClick={() => onChange({ problem: !layout.problem })}
      >
        <rect x="3.5" y="3.5" width="13" height="13" rx="2" />
        <path d="M8 3.5v13" />
      </Item>
      <Item
        label="Flowchart"
        pressed={hasFlow && layout.flow}
        disabled={!hasFlow}
        onClick={() => onChange({ flow: !layout.flow })}
      >
        <rect x="7" y="2.5" width="6" height="4" rx="1" />
        <path d="M10 6.5v3M10 9.5 5 13M10 9.5l5 3.5" />
        <rect x="2.5" y="13" width="5" height="4" rx="1" />
        <rect x="12.5" y="13" width="5" height="4" rx="1" />
      </Item>
      <Item
        label="Output"
        pressed={layout.output}
        onClick={() => onChange({ output: !layout.output })}
      >
        <rect x="3" y="3.5" width="14" height="13" rx="2" />
        <path d="M3 11.5h14M6 14h4" />
      </Item>
      <Item label="Witty" pressed={layout.coach} onClick={() => onChange({ coach: !layout.coach })}>
        <circle cx="10" cy="10" r="6.5" />
        <circle cx="7.8" cy="9" r="0.6" fill="currentColor" />
        <circle cx="12.2" cy="9" r="0.6" fill="currentColor" />
        <path d="M7.8 12.3q2.2 1.6 4.4 0" />
      </Item>
      <span className="flex-1" />
      <Item label="Keyboard shortcuts" onClick={onShortcuts}>
        <rect x="2.5" y="5.5" width="15" height="9" rx="1.5" />
        <path d="M5.5 8.5h1M9.5 8.5h1M13.5 8.5h1M6.5 11.5h7" />
      </Item>
      <Item label="Reset the panels" onClick={onReset}>
        <path d="M4.5 10a5.5 5.5 0 1 0 1.6-3.9" />
        <path d="M4.5 3.5v3h3" />
      </Item>
      <a
        href={dashboard}
        aria-label="Dashboard"
        title="Dashboard"
        className="grid size-10 place-items-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="5.5" height="5.5" rx="1.2" />
          <rect x="11.5" y="3" width="5.5" height="5.5" rx="1.2" />
          <rect x="3" y="11.5" width="5.5" height="5.5" rx="1.2" />
          <rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.2" />
        </svg>
      </a>
    </nav>
  );
}

function Item({
  label,
  pressed,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="relative grid size-10 place-items-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink disabled:pointer-events-none disabled:opacity-35 aria-pressed:text-ink"
    >
      {pressed && (
        <span
          aria-hidden="true"
          className="activity-mark absolute top-2 bottom-2 -left-1 w-0.5 rounded-full bg-signal"
        />
      )}
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </button>
  );
}
