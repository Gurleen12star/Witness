import { LAB_NEWER, labCard, type DeskState, type LabShelfId } from "@witness/content";
import type { DeskTrackId } from "@witness/shared";
import { useDeferredValue, useMemo, useState, type CSSProperties } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { Ring } from "@/features/dashboard/parts";
import { STUDIOS } from "../labs/studio/registry";
import { Cover } from "./Cover";
import { DESKS, labsFor, shelvesFor } from "./desks";
import { plainClick, searchFor, type DeskRoute } from "./model";
import { Arrow, ViewHead } from "./parts";
import { primaryButton } from "./styles";

/** Visualization: studios where the student brings the data, then shelves of small modules. */
export function LabTab({
  state,
  track,
  onNavigate,
}: {
  state: DeskState;
  track: DeskTrackId;
  onNavigate: (route: DeskRoute) => void;
}) {
  const cards = labsFor(track);
  const shelves = shelvesFor(track);
  const [shelf, setShelf] = useState<LabShelfId | "all">("all");
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim().toLowerCase());
  const done = useMemo(() => new Set(state.progress.labs), [state.progress.labs]);
  const seen = cards.filter((card) => done.has(card.id)).length;
  const next = cards.find((card) => !done.has(card.id));
  const shown = shelves
    .filter((entry) => shelf === "all" || entry.id === shelf)
    .map((entry) => ({
      ...entry,
      cards: cards.filter(
        (card) =>
          card.shelf === entry.id &&
          (!search || `${card.title} ${card.blurb} ${entry.title}`.toLowerCase().includes(search)),
      ),
    }))
    .filter((entry) => entry.cards.length > 0);

  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        title="Visualization"
        lead="See how machine learning works by touching it. Place the points, turn the landscape, train the network, and watch every number move with you."
        action={
          <div className="flex items-center gap-4">
            <Ring share={seen / cards.length} size={84} label="Modules finished" />
            <p className="text-[0.875rem] text-muted">
              <span className="block font-mono text-[1.25rem] font-semibold text-ink tabular-nums">
                {seen} of {cards.length}
              </span>
              modules finished
            </p>
          </div>
        }
      />

      {shelf === "all" && !search && <Studios onNavigate={onNavigate} />}

      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <label className="relative min-w-0 flex-1 basis-64 sm:max-w-sm">
          <span className="sr-only">Search visualizations</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <circle cx="9" cy="9" r="5.5" />
            <path d="m13.5 13.5 3.5 3.5" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder="Attention, drift, k-means…"
            className="h-11 w-full rounded-lg border border-line-strong bg-canvas pr-3 pl-9 text-[0.9375rem] placeholder:text-muted focus:border-ink"
          />
        </label>
        {next && (
          <button
            type="button"
            onClick={() => onNavigate({ tab: "lab", lab: next.id })}
            className={`group ${primaryButton} h-11`}
          >
            {done.size ? "Continue" : "Start"} with {next.title}
            <Arrow />
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label="Shelves"
        className="-mt-3 flex min-w-0 gap-2 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap"
      >
        {[{ id: "all" as const, title: "All" }, ...shelves].map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-pressed={shelf === entry.id}
            onClick={() => setShelf(entry.id)}
            className="h-9 shrink-0 rounded-full border border-line-strong px-3.5 text-[0.875rem] font-medium whitespace-nowrap text-muted transition-colors hover:border-ink hover:text-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
          >
            {entry.title}
          </button>
        ))}
      </div>

      <p role="status" className="sr-only">
        {shown.reduce((sum, entry) => sum + entry.cards.length, 0)} modules shown
      </p>
      {shown.length === 0 && (
        <p className="rounded-xl border border-dashed border-line-strong px-5 py-10 text-center text-muted">
          Nothing matches “{query.trim()}”. Try a shorter word, or pick another shelf.
        </p>
      )}
      {shelf === "all" && !search && !DESKS[track].shelves && (
        <Newer done={done} onNavigate={onNavigate} />
      )}
      {shown.map((entry) => (
        <section key={entry.id} aria-label={entry.title} className="grid min-w-0 gap-4">
          <div>
            <HoverHeading className="text-[1.25rem] font-semibold tracking-[-0.01em]">
              {entry.title}
            </HoverHeading>
            <p className="mt-1 text-[0.9375rem] text-muted">{entry.lead}</p>
          </div>
          <ul className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {entry.cards.map((card, i) => (
              <li key={card.id} className="min-w-0">
                <a
                  href={searchFor({ tab: "lab", lab: card.id })}
                  onClick={(event) => {
                    if (!plainClick(event)) return;
                    event.preventDefault();
                    onNavigate({ tab: "lab", lab: card.id });
                  }}
                  className="dash-rise dash-lift cover-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-canvas"
                  style={{ "--dash-delay": `${Math.min(i + 1, 10) * 45}ms` } as CSSProperties}
                >
                  <Cover name={card.sim} className="border-b border-line" />
                  <span className="flex min-w-0 flex-1 flex-col p-4">
                    <span className="text-[1.0625rem] leading-snug font-semibold break-words">
                      {card.title}
                    </span>
                    <span className="mt-1 text-[0.875rem] leading-snug text-pretty text-muted">
                      {card.blurb}
                    </span>
                    <span className="mt-auto flex items-center justify-between gap-2 pt-4 text-[0.8125rem] text-muted">
                      {card.minutes} minutes
                      {done.has(card.id) ? (
                        <span className="inline-flex items-center gap-1 font-medium text-success">
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            className="size-3.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="m3.5 8.5 3 3L12.5 5" />
                          </svg>
                          Finished
                        </span>
                      ) : (
                        <span className="font-medium text-signal opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                          Open
                        </span>
                      )}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The studios, first on the page: the places where a student brings their own data. */
function Studios({ onNavigate }: { onNavigate: (route: DeskRoute) => void }) {
  return (
    <section aria-label="Studios" className="grid min-w-0 gap-4">
      <div>
        <HoverHeading className="text-[1.375rem] font-semibold tracking-[-0.01em]">
          Studios
        </HoverHeading>
        <p className="mt-1 text-[0.9375rem] text-muted">
          Bring your own points, pictures and settings. Nothing is recorded; it all answers to you.
        </p>
      </div>
      <ul className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {STUDIOS.map((studio, i) => (
          <li key={studio.id} className={`min-w-0 ${i < 2 ? "lg:col-span-2" : ""}`}>
            <a
              href={searchFor({ tab: "lab", lab: `studio-${studio.id}` })}
              onClick={(event) => {
                if (!plainClick(event)) return;
                event.preventDefault();
                onNavigate({ tab: "lab", lab: `studio-${studio.id}` });
              }}
              className="dash-rise dash-lift cover-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-canvas"
              style={{ "--dash-delay": `${(i + 1) * 55}ms` } as CSSProperties}
            >
              <Cover name={`studio-${studio.id}`} className="border-b border-line" />
              <span className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
                <span
                  className={`leading-snug font-semibold ${i < 2 ? "text-[1.25rem]" : "text-[1.0625rem]"}`}
                >
                  {studio.title}
                </span>
                <span className="mt-1.5 text-[0.875rem] leading-snug text-pretty text-muted">
                  {studio.hook}
                </span>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[0.875rem] font-medium text-signal">
                  Open the studio
                  <Arrow />
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The newer ideas of the field, each with why it matters now. */
function Newer({
  done,
  onNavigate,
}: {
  done: ReadonlySet<string>;
  onNavigate: (route: DeskRoute) => void;
}) {
  return (
    <section
      aria-label="What's New in the Field"
      className="grid min-w-0 gap-5 rounded-2xl border border-signal/40 bg-signal-soft p-5 sm:p-6"
    >
      <div>
        <HoverHeading className="text-[1.25rem] font-semibold tracking-[-0.01em]">
          {"What's New in the Field"}
        </HoverHeading>
        <p className="mt-1 text-[0.9375rem]">
          Ideas from the last few years that changed how models are built and run.
        </p>
      </div>
      <ul className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {LAB_NEWER.map(({ id, why }) => {
          const card = labCard(id);
          return card ? (
            <li key={id} className="min-w-0">
              <a
                href={searchFor({ tab: "lab", lab: id })}
                onClick={(event) => {
                  if (!plainClick(event)) return;
                  event.preventDefault();
                  onNavigate({ tab: "lab", lab: id });
                }}
                className="dash-lift group flex h-full min-w-0 flex-col rounded-xl border border-line bg-canvas p-4"
              >
                <span className="font-semibold break-words">{card.title}</span>
                <span className="mt-1 text-[0.875rem] text-pretty text-muted">{why}</span>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[0.8125rem] font-medium text-signal">
                  {done.has(id) ? "See it again" : "See it move"}
                  <Arrow className="size-3.5" />
                </span>
              </a>
            </li>
          ) : null;
        })}
      </ul>
    </section>
  );
}
