import { useRef, type KeyboardEvent } from "react";

export type TabItem<T extends string> = { id: T; label: string };

type Props<T extends string> = {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Accessible name for the group. */
  label: string;
  /** Id prefix used for tab ids, so panels can reference the active tab. */
  idPrefix: string;
  /** Id of the panel these tabs control. */
  controls: string;
  variant?: "pill" | "segment" | "underline";
  className?: string;
};

const styles = {
  pill: {
    list: "flex flex-wrap gap-2",
    tab: "h-9 rounded-full border px-3.5 text-[0.875rem] font-medium transition-colors",
    active: "border-ink bg-ink text-canvas",
    idle: "border-line-strong text-muted hover:border-ink hover:text-ink",
  },
  underline: {
    list: "flex gap-6 border-b border-line",
    tab: "-mb-px h-10 border-b-2 text-[0.9375rem] font-medium transition-colors",
    active: "border-ink text-ink",
    idle: "border-transparent text-muted hover:text-ink",
  },
  segment: {
    list: "grid auto-cols-fr grid-flow-col rounded-lg border border-line bg-surface p-1",
    tab: "h-9 rounded-md px-3 text-[0.875rem] font-medium transition-colors",
    active: "bg-canvas text-ink shadow-[0_1px_2px_rgb(0_0_0/0.12)] ring-1 ring-line",
    idle: "text-muted hover:text-ink",
  },
} as const;

/**
 * WAI-ARIA tabs with automatic activation: arrow keys, Home and End move focus and selection
 * together, and only the selected tab is in the tab order.
 */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  label,
  idPrefix,
  controls,
  variant = "pill",
  className = "",
}: Props<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const style = styles[variant];

  function select(index: number) {
    const item = items[(index + items.length) % items.length];
    if (!item) return;
    onChange(item.id);
    listRef.current?.querySelector<HTMLButtonElement>(`#${idPrefix}-${item.id}`)?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const current = items.findIndex((item) => item.id === value);
    const keys: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowDown: current + 1,
      ArrowLeft: current - 1,
      ArrowUp: current - 1,
      Home: 0,
      End: items.length - 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next);
  }

  return (
    <div ref={listRef} role="tablist" aria-label={label} className={`${style.list} ${className}`}>
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            id={`${idPrefix}-${item.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={controls}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={onKeyDown}
            className={`${style.tab} ${selected ? style.active : style.idle}`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
