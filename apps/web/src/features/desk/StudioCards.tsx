import type { DeskTrackId } from "@witness/shared";
import type { CSSProperties } from "react";
import { coverOf, studiosFor } from "../labs/studio/registry";
import { Cover } from "./Cover";
import { plainClick, searchFor, type DeskRoute } from "./model";
import { Arrow } from "./parts";

type Card = { key: string; title: string; hook: string; cover: string; go: string; to: DeskRoute };

/** The whiteboard for systems is a set in Practice; it belongs among the labs as well. */
const DESIGN: Card = {
  key: "design",
  title: "System Design Room",
  hook: "The problem on the left, your whiteboard in the middle, your steps on the right. Press Run and watch a request go through your drawing.",
  cover: "lab-design",
  go: "Choose a system",
  to: { tab: "practice", set: "sys_design", view: "design" },
};

/** The studios of a track: the places where a student brings their own data. */
export function StudioCards({
  track,
  onNavigate,
}: {
  track: DeskTrackId;
  onNavigate: (route: DeskRoute) => void;
}) {
  const cards: Card[] = [
    ...studiosFor(track).map((studio) => ({
      key: studio.id,
      title: studio.title,
      hook: studio.hook,
      cover: coverOf(studio),
      go: studio.tracks ? "Open the lab" : "Open the studio",
      to: { tab: "lab", lab: `studio-${studio.id}` } satisfies DeskRoute,
    })),
    ...(track === "fundamentals" ? [DESIGN] : []),
  ];
  const few = cards.length <= 4;
  return (
    <ul className={`grid min-w-0 gap-4 sm:grid-cols-2 lg:gap-5 ${few ? "" : "lg:grid-cols-4"}`}>
      {cards.map((card, i) => (
        <li key={card.key} className={`min-w-0 ${!few && i < 2 ? "lg:col-span-2" : ""}`}>
          <a
            href={searchFor(card.to)}
            onClick={(event) => {
              if (!plainClick(event)) return;
              event.preventDefault();
              onNavigate(card.to);
            }}
            className="dash-rise dash-lift cover-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-canvas"
            style={{ "--dash-delay": `${String((i + 1) * 55)}ms` } as CSSProperties}
          >
            <Cover name={card.cover} className="border-b border-line" />
            <span className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
              <span
                className={`leading-snug font-semibold ${few || i < 2 ? "text-[1.25rem]" : "text-[1.0625rem]"}`}
              >
                {card.title}
              </span>
              <span className="mt-1.5 text-[0.875rem] leading-snug text-pretty text-muted">
                {card.hook}
              </span>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[0.875rem] font-medium text-signal">
                {card.go}
                <Arrow />
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
