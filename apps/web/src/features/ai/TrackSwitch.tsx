import type { AiTrackId } from "@witness/shared";
import type { MouseEvent } from "react";
import { pageHref } from "@/config/site";

const plainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** The three tracks, side by side: full stack lives on the dashboard, the other two here. */
export function TrackSwitch({
  current,
  onPick,
  from,
}: {
  current: "full_stack" | AiTrackId;
  onPick?: (track: AiTrackId) => void;
  from: "ai" | "dashboard";
}) {
  const items: { id: "full_stack" | AiTrackId; label: string; short: string }[] = [
    { id: "full_stack", label: "Full stack", short: "Web" },
    { id: "data_science", label: "Data science", short: "Data" },
    { id: "ai_ml", label: "AI/ML", short: "AI" },
  ];
  return (
    <nav
      aria-label="Tracks"
      className="track-switch relative flex shrink-0 rounded-lg border border-line bg-surface p-0.5"
    >
      {items.map((item) => {
        const active = item.id === current;
        const href =
          item.id === "full_stack"
            ? pageHref("dashboard", { from })
            : `${pageHref("ai", { from })}${from === "ai" ? "" : `?track=${item.id}`}`;
        return (
          <a
            key={item.id}
            href={href}
            aria-current={active ? "true" : undefined}
            onClick={(event) => {
              if (item.id === "full_stack" || !onPick || !plainClick(event)) return;
              event.preventDefault();
              onPick(item.id);
            }}
            className={`relative z-10 inline-flex h-7 items-center rounded-md px-2 text-[0.78rem] font-medium whitespace-nowrap transition-colors sm:px-2.5 ${
              active
                ? "bg-canvas text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]"
                : "text-muted hover:text-ink"
            }`}
          >
            <span className="hidden sm:inline">{item.label}</span>
            <span className="sm:hidden">{item.short}</span>
          </a>
        );
      })}
    </nav>
  );
}
