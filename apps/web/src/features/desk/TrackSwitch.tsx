import { DESK_TRACK_IDS, type DeskTrackId } from "@witness/shared";
import { use, useCallback, useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { pageHref } from "@/config/site";
import { DESK_PAGE } from "./desk-home";
import { DESKS } from "./desks";
import { OpenTrack } from "./open-track";

const plainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

type TrackChoice = "full_stack" | DeskTrackId;

const titleOf: Record<DeskTrackId, string> = {
  dsa: "DSA",
  fundamentals: "Fundamentals",
  data_science: "Data Science",
  ai_ml: "AI/ML",
  hft: "HFT",
};

const TRACK_ITEMS: { id: TrackChoice; label: string; short: string; line: string }[] = [
  {
    id: "full_stack",
    label: "Full Stack",
    short: "Full Stack",
    line: "Web apps, from the page to the database",
  },
  ...DESK_TRACK_IDS.map((id) => ({
    id,
    label: titleOf[id],
    short: titleOf[id],
    line: DESKS[id].line,
  })),
];

/**
 * The track dropdown on every top bar: a button naming the open track, and a menu of all of
 * them. Choosing one opens that track's own dashboard. Arrow keys move, Escape closes.
 */
export function TrackSwitch({ current, from }: { current: TrackChoice; from: "ai" | "dashboard" }) {
  const openTrack = use(OpenTrack);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const active = TRACK_ITEMS.find((item) => item.id === current) ?? TRACK_ITEMS[0];

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>("[data-track][aria-current='true']")?.focus();
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close(false);
    };
    const keys = (event: KeyboardEvent) => {
      if (event.key === "Escape") return close(true);
      const items = [...(root.current?.querySelectorAll<HTMLElement>("[data-track]") ?? [])];
      const at = items.indexOf(document.activeElement as HTMLElement);
      const to =
        event.key === "ArrowDown"
          ? (at + 1) % items.length
          : event.key === "ArrowUp"
            ? (at - 1 + items.length) % items.length
            : event.key === "Home"
              ? 0
              : event.key === "End"
                ? items.length - 1
                : -1;
      if (to < 0) return;
      event.preventDefault();
      items[to]?.focus();
    };
    const element = root.current;
    window.addEventListener("pointerdown", outside);
    element?.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("pointerdown", outside);
      element?.removeEventListener("keydown", keys);
    };
  }, [open, close]);

  return (
    <nav ref={root} aria-label="Tracks" className="relative shrink-0">
      <button
        ref={button}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Track: ${active?.label ?? ""}. Change track`}
        onClick={() => setOpen((value) => !value)}
        className="group inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-canvas pr-2 pl-2.5 text-[0.8125rem] font-semibold whitespace-nowrap text-ink transition-colors hover:border-ink aria-expanded:border-ink aria-expanded:bg-surface"
      >
        <TrackGlyph id={current} className="size-4 text-signal" />
        <span className="hidden min-[420px]:inline">{active?.short}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`size-4 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 8 4 4 4-4" />
        </svg>
      </button>
      <ul
        id={menuId}
        hidden={!open}
        className="courses-menu absolute top-full left-0 z-50 mt-2 w-[min(21rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-line bg-canvas p-1.5 shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45)] max-[420px]:-left-24"
      >
        {TRACK_ITEMS.map((item) => {
          const here = item.id === current;
          const href =
            item.id === "full_stack"
              ? pageHref("dashboard", { from })
              : pageHref(DESK_PAGE[item.id], { from });
          return (
            <li key={item.id}>
              <a
                data-track=""
                href={href}
                aria-current={here ? "true" : undefined}
                onClick={(event) => {
                  if (!plainClick(event)) return;
                  if (here) {
                    event.preventDefault();
                    close(true);
                  } else if (openTrack && item.id !== "full_stack") {
                    event.preventDefault();
                    openTrack(item.id, href);
                  }
                }}
                className="group/item flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-surface aria-[current=true]:bg-signal-soft"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-canvas text-signal transition-transform duration-200 group-hover/item:scale-105">
                  <TrackGlyph id={item.id} className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.9375rem] font-semibold">{item.label}</span>
                  <span className="block text-[0.78rem] leading-snug text-muted">{item.line}</span>
                </span>
                {here && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-4 shrink-0 text-signal"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m3.5 8.5 3 3 6-6.5" />
                  </svg>
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Each track's mark: a window, a tree, a chip, a chart, a small network, candles. */
function TrackGlyph({ id, className }: { id: TrackChoice; className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {id === "full_stack" ? (
        <>
          <rect x="2.5" y="4" width="15" height="12" rx="2" />
          <path d="M2.5 8h15M8 11l-2 1.5L8 14M12 11l2 1.5L12 14" />
        </>
      ) : id === "data_science" ? (
        <path d="M3 17h14M5.5 14v-4M10 14V6M14.5 14V9M4 7l4.5-3 4 2.5L16.5 3" />
      ) : id === "dsa" ? (
        <>
          <path d="M10 6v2.500M10 8.500 5.500 12M10 8.500 14.500 12" />
          <circle cx="10" cy="4" r="2" />
          <circle cx="5" cy="14.500" r="2.200" />
          <circle cx="15" cy="14.500" r="2.200" />
        </>
      ) : id === "fundamentals" ? (
        <>
          <rect x="6" y="6" width="8" height="8" rx="1.500" />
          <path d="M8 3v3M12 3v3M8 14v3M12 14v3M3 8h3M3 12h3M14 8h3M14 12h3" />
        </>
      ) : id === "hft" ? (
        <path d="M5 3v3M5 12v4M5 6h0M3.500 6h3v6h-3zM10 5v3M10 14v3M8.500 8h3v6h-3zM15 2.500V5M15 10v4M13.500 5h3v5h-3z" />
      ) : (
        <>
          <path d="M5.8 6.2 8.6 9M11.4 9l2.8-2.8M5.8 13.8 8.6 11M11.4 11l2.8 2.8" />
          <circle cx="4.5" cy="5" r="1.8" />
          <circle cx="15.5" cy="5" r="1.8" />
          <circle cx="10" cy="10" r="2" />
          <circle cx="4.5" cy="15" r="1.8" />
          <circle cx="15.5" cy="15" r="1.8" />
        </>
      )}
    </svg>
  );
}
