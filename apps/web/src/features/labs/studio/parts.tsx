import type { ReactNode } from "react";
import type { Tool } from "./Board";

/** A studio's layout: the drawing takes the room it can, controls and numbers beside it. */
export function Bench({
  tools,
  stage,
  side,
  below,
}: {
  tools?: ReactNode;
  stage: ReactNode;
  side: ReactNode;
  below?: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-4">
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start xl:gap-5">
        <div className="min-w-0 overflow-hidden rounded-2xl border border-line bg-canvas">
          {tools && (
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface px-3 py-2.5">
              {tools}
            </div>
          )}
          {stage}
        </div>
        <div className="grid min-w-0 content-start gap-4">{side}</div>
      </div>
      {below}
    </div>
  );
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="min-w-0 rounded-2xl border border-line bg-canvas p-4">
      <h3 className="mb-3 text-[0.9375rem] font-semibold">{title}</h3>
      <div className="grid min-w-0 gap-3">{children}</div>
    </section>
  );
}

/** Named numbers in two columns; the one that matters most can be made larger. */
export function Numbers({
  rows,
}: {
  rows: readonly { label: string; value: string; hint?: string; main?: boolean }[];
}) {
  return (
    <dl className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-3">
      {rows.map((row) => (
        <div key={row.label} className={`min-w-0 ${row.main ? "col-span-2" : ""}`} title={row.hint}>
          <dt className="text-[0.75rem] leading-tight text-muted">{row.label}</dt>
          <dd
            className={`mt-0.5 font-mono font-semibold break-words tabular-nums ${row.main ? "text-[1.375rem] text-signal" : "text-[1rem]"}`}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const button =
  "inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-canvas px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink disabled:opacity-50 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas";

export function Press({
  children,
  onClick,
  on,
  strong = false,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  on?: boolean;
  strong?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      {...(on === undefined ? {} : { "aria-pressed": on })}
      className={
        strong
          ? "inline-flex h-10 items-center gap-1.5 rounded-lg bg-signal px-4 text-[0.875rem] font-semibold text-on-signal transition-transform hover:-translate-y-px disabled:opacity-50"
          : button
      }
    >
      {children}
    </button>
  );
}

const TOOLS: { id: Tool; label: string }[] = [
  { id: "add", label: "Add" },
  { id: "move", label: "Move" },
  { id: "erase", label: "Erase" },
];

export function ToolPicker({ tool, onTool }: { tool: Tool; onTool: (tool: Tool) => void }) {
  return (
    <div role="group" aria-label="What a click does" className="flex gap-1.5">
      {TOOLS.map((entry) => (
        <Press key={entry.id} on={tool === entry.id} onClick={() => onTool(entry.id)}>
          {entry.label}
        </Press>
      ))}
    </div>
  );
}

export function Tick({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-[0.875rem]">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
        className="size-4 accent-[var(--signal)]"
      />
      {children}
    </label>
  );
}

export function Pick<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { id: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="flex min-w-0 items-center gap-2 text-[0.8125rem] text-muted">
      <span className="shrink-0">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.currentTarget.value as T)}
        className="h-9 min-w-0 rounded-lg border border-line-strong bg-canvas px-2 text-[0.8125rem] font-medium text-ink"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Strip({
  background,
  low,
  high,
}: {
  background: string;
  low: string;
  high: string;
}) {
  return (
    <div className="grid gap-1 text-[0.75rem] text-muted">
      <span aria-hidden="true" className="h-2.5 rounded-full" style={{ background }} />
      <span className="flex justify-between gap-3">
        <span>{low}</span>
        <span>{high}</span>
      </span>
    </div>
  );
}
