import type { Choice } from "@witness/shared";
import { useRef } from "react";
import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { OptionIcon } from "./icons";

/** How an answer was picked: a pointer click moves on by itself; the keyboard waits for Enter. */
export type PickedBy = "pointer" | "keyboard";

type Props = {
  /** The group's name, and the id of the heading that labels it. */
  name: string;
  labelledBy: string;
  options: readonly Choice<string>[];
  /** The chosen id, or ids for a multi-choice question. */
  value: string | readonly string[] | undefined;
  onPick: (id: string, by: PickedBy) => void;
  multiple?: boolean;
  /** For multi-choice: once this many are chosen, the rest wait until one is cleared. */
  max?: number;
  layout: "list" | "grid" | "tiles" | "compact";
  icons?: boolean;
  /** Show each card's number key (1, 2, 3…) on wide screens. */
  numbered?: boolean;
};

/**
 * Columns follow the width of the panel the cards are in (a container query), not the window:
 * the same window can give the questions a wide panel or a narrow one beside the desk.
 */
const LAYOUTS = {
  list: "grid gap-3",
  grid: "grid gap-3 @[36rem]:grid-cols-2",
  tiles: "grid gap-3 @xs:grid-cols-2 @2xl:grid-cols-4",
  compact: "grid gap-2.5 @xl:grid-cols-3",
} as const;

function Tick({ on, round }: { on: boolean; round: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-6 shrink-0 place-items-center border-2 transition-colors duration-200 ${
        round ? "rounded-full" : "rounded-md"
      } ${on ? "border-signal bg-signal text-on-signal" : "border-line-strong text-transparent"}`}
    >
      <svg
        viewBox="0 0 16 16"
        className={`size-3.5 transition-transform duration-300 ${on ? "scale-100" : "scale-0"}`}
        fill="none"
      >
        <path
          d="m3.5 8.5 3 3 6-7"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/**
 * The answers to one question, as cards. Each card is a real radio button or checkbox inside its
 * label, so arrow keys, Space, screen readers and forms all work as they do anywhere else. The
 * cards light up like the landing page's, and a chosen card stays lit.
 */
export function OptionCards({
  name,
  labelledBy,
  options,
  value,
  onPick,
  multiple = false,
  max,
  layout,
  icons = false,
  numbered = false,
}: Props) {
  const chosen = new Set(Array.isArray(value) ? value : value ? [value] : []);
  // React reports a radio's change from its click event, so a click must not be counted twice.
  // A press noted here marks the next change as a pointer pick; arrow keys and Space aren't.
  const pressed = useRef(false);
  const full = multiple && max !== undefined && chosen.size >= max;

  return (
    // The cards' columns follow this box's width (see LAYOUTS).
    <div className="@container">
      <div
        role={multiple ? "group" : "radiogroup"}
        aria-labelledby={labelledBy}
        className={`glow-grid ${LAYOUTS[layout]}`}
      >
        {options.map((option, index) => {
          const selected = chosen.has(option.id);
          const soon = option.soon === true;
          const waiting = !selected && full;
          const inputId = `${name}-${option.id}`;
          const descriptionId = `${inputId}-description`;

          if (soon) {
            return (
              <div
                key={option.id}
                className="relative flex items-start gap-4 rounded-2xl border border-dashed border-line-strong bg-canvas/90 p-4 sm:p-5"
              >
                <input
                  id={inputId}
                  type={multiple ? "checkbox" : "radio"}
                  name={name}
                  value={option.id}
                  disabled
                  aria-describedby={descriptionId}
                  className="sr-only"
                />
                {icons && (
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-muted">
                    <OptionIcon id={option.id} />
                  </span>
                )}
                <label htmlFor={inputId} className="min-w-0 flex-1">
                  <span className="block text-[1rem] font-semibold text-muted">
                    {option.label}
                    <span className="sr-only"> (coming soon)</span>
                  </span>
                  <span id={descriptionId} className="mt-0.5 block text-[0.875rem] text-muted">
                    {option.description}
                  </span>
                </label>
                <span
                  aria-hidden="true"
                  className="shrink-0 rounded-full border border-line-strong px-2.5 py-0.5 text-[0.75rem] font-medium text-muted"
                >
                  Soon
                </span>
              </div>
            );
          }

          const tile = layout === "tiles";
          return (
            <GlowCard
              key={option.id}
              active={selected}
              className={`relative rounded-2xl border bg-canvas ${
                selected ? "border-signal" : "border-line hover:border-line-strong"
              } ${waiting ? "opacity-55" : ""}`}
            >
              <label
                htmlFor={inputId}
                onPointerDown={() => {
                  pressed.current = true;
                }}
                onPointerCancel={() => {
                  pressed.current = false;
                }}
                onPointerLeave={() => {
                  pressed.current = false;
                }}
                className={`flex h-full cursor-pointer gap-4 rounded-2xl p-4 sm:p-5 ${
                  tile ? "flex-col justify-between" : "items-start"
                } ${waiting ? "cursor-not-allowed" : ""}`}
              >
                <input
                  id={inputId}
                  type={multiple ? "checkbox" : "radio"}
                  name={name}
                  value={option.id}
                  checked={selected}
                  disabled={waiting}
                  aria-describedby={descriptionId}
                  // The card shows the choice; the input stays for keyboards and screen readers.
                  className="peer sr-only"
                  onChange={() => {
                    const by: PickedBy = pressed.current ? "pointer" : "keyboard";
                    pressed.current = false;
                    onPick(option.id, by);
                  }}
                  onClick={() => {
                    // Clicking the answer already chosen changes nothing, so no change event comes;
                    // it still means "this one", so move on.
                    if (selected && !multiple && pressed.current) {
                      pressed.current = false;
                      onPick(option.id, "pointer");
                    }
                  }}
                />
                {icons && (
                  <span
                    className={`grid size-11 shrink-0 place-items-center rounded-xl transition-colors duration-300 ${
                      selected ? "bg-signal-soft text-signal" : "bg-surface text-ink"
                    }`}
                  >
                    <OptionIcon id={option.id} />
                  </span>
                )}
                {/* The title's column: its hover growth stays clear of the number and tick. */}
                <span data-title-bounds="" className="relative min-w-0 flex-1">
                  <span
                    className={`block font-semibold text-ink ${tile ? "text-[1.25rem] leading-tight" : "text-[1rem]"}`}
                  >
                    <GlowTitle text={option.label} />
                  </span>
                  <span
                    id={descriptionId}
                    className="mt-1 block text-[0.875rem] leading-snug text-muted"
                  >
                    {option.description}
                  </span>
                </span>
                <span className={`flex shrink-0 items-center gap-2 ${tile ? "self-end" : ""}`}>
                  {numbered && index < 9 && (
                    <kbd
                      aria-hidden="true"
                      className="hidden rounded-md border border-line px-1.5 font-mono text-[0.75rem] text-muted md:inline"
                    >
                      {index + 1}
                    </kbd>
                  )}
                  <Tick on={selected} round={!multiple} />
                </span>
                {/* The keyboard focus ring sits on the whole card. */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl ring-signal ring-offset-2 ring-offset-canvas peer-focus-visible:ring-2"
                />
              </label>
            </GlowCard>
          );
        })}
      </div>
    </div>
  );
}
