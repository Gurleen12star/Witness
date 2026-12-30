import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import "@/styles/road.css";
import { IsoModel, type ModelId } from "./models";

export type RoadItem = {
  id: string;
  title: string;
  /** Easy, Lesson, Project … and how it's coloured. */
  tag: string;
  tone?: "easy" | "medium" | "hard" | undefined;
  done: boolean;
  href: string;
  onOpen?: (() => void) | undefined;
};
export type RoadStop = {
  id: string;
  title: string;
  note: string;
  model: ModelId;
  items: RoadItem[];
};
export type RoadLayer = { title: string; stops: RoadStop[] };

const TONE = {
  easy: "text-success",
  medium: "text-[#a16207] dark:text-[#facc15]",
  hard: "text-[#b91c1c] dark:text-[#f87171]",
};
const doneIn = (stop: RoadStop) => stop.items.filter((item) => item.done).length;

function opens(event: MouseEvent, go: (() => void) | undefined) {
  if (!go || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  go();
}

/** Whether there's room for the panel beside the road. */
function useWide() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const read = () => setWide(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return wide;
}

/**
 * A roadmap as a winding road: a small model for each stop, a dotted path between them, and beside
 * it what's inside the stop that's nearest. Scrolling, the keyboard and a click all choose a stop;
 * on a phone the panel opens under the stop that's tapped.
 */
export function WindingRoad({
  label,
  layers,
  modes,
  mode,
  onMode,
  about,
}: {
  label: string;
  layers: RoadLayer[];
  modes?: { id: string; label: string }[];
  mode?: string;
  onMode?: (id: string) => void;
  about?: ReactNode;
}) {
  const stops = layers.flatMap((layer, at) =>
    layer.stops.map((stop, i) => ({ ...stop, layer: at, first: i === 0 })),
  );
  const here = stops.find((stop) => doneIn(stop) < stop.items.length)?.id ?? stops[0]?.id ?? "";
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = stops.some((stop) => stop.id === picked) ? (picked as string) : here;
  const wide = useWide();
  const list = useRef<HTMLOListElement>(null);
  const held = useRef(0);
  const total = stops.length;

  // The stop in the middle of the screen is the chosen one, until a click says otherwise.
  useEffect(() => {
    if (!wide || !list.current) return;
    const seen = new IntersectionObserver(
      (entries) => {
        if (Date.now() < held.current) return;
        const now = entries.find((entry) => entry.isIntersecting);
        const id = (now?.target as HTMLElement | undefined)?.dataset.stop;
        if (id && window.scrollY > 40) setPicked(id);
      },
      { rootMargin: "-38% 0px -52% 0px" },
    );
    for (const stop of list.current.querySelectorAll("[data-stop]")) seen.observe(stop);
    return () => seen.disconnect();
  }, [wide, mode, total]);

  const at = stops.findIndex((stop) => stop.id === chosen);
  const stop = stops[at];
  if (!stop) return null;
  const panel = (
    <Panel
      stop={stop}
      layer={`Layer ${String(stop.layer + 1)}: ${layers[stop.layer]?.title ?? ""}`}
      place={`${String(at + 1)} of ${String(total)}`}
      about={about}
    />
  );

  return (
    <section
      aria-label={label}
      className="road-world grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_23rem]"
    >
      <div className="min-w-0">
        {modes && onMode && (
          <div className="z-10 mb-2 flex justify-center lg:sticky lg:top-16">
            <div
              role="group"
              aria-label="How much to show"
              className="inline-flex rounded-xl border border-line bg-canvas p-1 shadow-sm"
            >
              {modes.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={mode === entry.id}
                  onClick={() => {
                    setPicked(null);
                    onMode(entry.id);
                  }}
                  className="min-h-9 rounded-lg px-4 text-[0.875rem] font-medium text-muted transition-colors hover:text-ink aria-pressed:bg-surface-strong aria-pressed:text-ink"
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
        )}
        <ol ref={list} className="min-w-0">
          {stops.map((entry, i) => {
            const right = i % 2 === 1;
            const on = entry.id === chosen;
            const finished = doneIn(entry);
            const full = finished === entry.items.length && finished > 0;
            const next = stops[i + 1];
            return (
              <li key={entry.id} className="min-w-0">
                {entry.first && (
                  <h3 className="flex items-center gap-3 pt-3 pb-1 text-[0.9375rem] font-semibold">
                    <span aria-hidden="true" className="h-0.5 w-8 rounded bg-signal" />
                    <span className="min-w-0 break-words">
                      Layer {entry.layer + 1}: {layers[entry.layer]?.title}
                    </span>
                  </h3>
                )}
                <button
                  type="button"
                  data-stop={entry.id}
                  aria-pressed={on}
                  onClick={(event) => {
                    held.current = Date.now() + 900;
                    setPicked(entry.id);
                    if (wide)
                      event.currentTarget.scrollIntoView({
                        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                          ? "instant"
                          : "smooth",
                        block: "center",
                      });
                  }}
                  data-on={on || undefined}
                  data-done={full || undefined}
                  className={`road-stop group flex w-full min-w-0 items-center gap-2 rounded-2xl sm:gap-5 ${
                    right
                      ? "flex-row-reverse pr-[4%] text-right sm:pr-[14%]"
                      : "pl-[4%] text-left sm:pl-[14%]"
                  }`}
                >
                  <span className="relative grid shrink-0 place-items-center">
                    <span aria-hidden="true" className="road-glow" />
                    <IsoModel
                      id={entry.model}
                      className="road-model relative h-[6.5rem] w-[7.5rem] sm:h-[8.5rem] sm:w-[9.75rem]"
                    />
                  </span>
                  <span className="road-pill inline-flex min-w-0 items-center gap-2.5 rounded-full border border-line bg-canvas px-3.5 py-2 text-left">
                    <span
                      aria-hidden="true"
                      className={`grid size-4 shrink-0 place-items-center rounded-full border-2 ${full ? "border-success bg-success" : on ? "border-signal" : "border-line-strong"}`}
                    >
                      {on && !full && <span className="size-1.5 rounded-full bg-signal" />}
                    </span>
                    <span className="min-w-0 text-[0.9375rem] leading-snug font-medium break-words">
                      {entry.title}
                    </span>
                    <span className="shrink-0 font-mono text-[0.75rem] text-muted tabular-nums">
                      {finished}/{entry.items.length}
                    </span>
                  </span>
                </button>
                {!wide && on && <div className="py-3">{panel}</div>}
                {next && <Path right={right} travelled={full} />}
              </li>
            );
          })}
        </ol>
      </div>
      {wide && (
        <aside aria-label="The chosen stop" className="min-w-0">
          <div className="sticky top-20">{panel}</div>
        </aside>
      )}
    </section>
  );
}

/** The dotted way from one stop to the next, on the other side. */
function Path({ right, travelled }: { right: boolean; travelled: boolean }) {
  const [a, b] = right ? [76, 24] : [24, 76];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="block h-14 w-full sm:h-16"
    >
      <path
        d={`M${String(a)} 0 C ${String(a)} 60, ${String(b)} 40, ${String(b)} 100`}
        fill="none"
        className={travelled ? "stroke-signal" : "stroke-line-strong"}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="0.1 9"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Panel({
  stop,
  layer,
  place,
  about,
}: {
  stop: RoadStop;
  layer: string;
  place: string;
  about: ReactNode;
}) {
  const id = useId();
  const finished = doneIn(stop);
  const next = stop.items.find((item) => !item.done) ?? stop.items[0];
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-canvas p-5">
      <p className="flex justify-between gap-3 text-[0.8125rem] text-muted">
        <span className="min-w-0 break-words">{layer}</span>
        <span className="shrink-0 tabular-nums">{place}</span>
      </p>
      <h3 className="mt-2 text-[1.375rem] leading-tight font-semibold tracking-[-0.01em] break-words">
        {stop.title}
      </h3>
      <p className="mt-1 text-[0.875rem] text-muted">{stop.note}</p>
      <div
        role="img"
        aria-label={`${String(finished)} of ${String(stop.items.length)} done`}
        className="mt-4 flex gap-1"
      >
        {stop.items.slice(0, 40).map((item) => (
          <span
            key={item.id}
            className={`h-1 min-w-0 flex-1 rounded-full ${item.done ? "bg-signal" : "bg-line-strong"}`}
          />
        ))}
      </div>
      {next && (
        <a
          href={next.href}
          onClick={(event) => opens(event, next.onOpen)}
          className="group mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal transition-transform hover:-translate-y-0.5"
        >
          {finished === 0 ? "Start" : finished === stop.items.length ? "Look again" : "Carry on"}
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-4 transition-transform group-hover:translate-x-0.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
          </svg>
        </a>
      )}
      <details open className="mt-5 border-t border-line pt-3">
        <summary className="cursor-pointer py-1 text-[0.9375rem] font-semibold">
          What&apos;s inside
        </summary>
        <ul
          aria-labelledby={id}
          className="mt-1.5 -mr-2 grid max-h-[min(24rem,45vh)] gap-0.5 overflow-y-auto pr-2"
        >
          {stop.items.map((item) => (
            <li key={item.id} className="min-w-0">
              <a
                href={item.href}
                onClick={(event) => opens(event, item.onOpen)}
                className={`flex min-w-0 items-center gap-2.5 rounded-lg border px-2.5 py-2 text-[0.875rem] transition-colors hover:bg-surface ${item === next ? "border-line-strong bg-surface" : "border-transparent"}`}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-4 shrink-0 place-items-center rounded-full border-2 ${item.done ? "border-success bg-success" : item === next ? "border-signal" : "border-line-strong"}`}
                >
                  {!item.done && item === next && (
                    <span className="size-1.5 rounded-full bg-signal" />
                  )}
                </span>
                <span className="min-w-0 flex-1 leading-snug break-words">
                  {item.title}
                  {item.done && <span className="sr-only"> (done)</span>}
                </span>
                <span
                  className={`shrink-0 text-[0.75rem] font-medium ${item.tone ? TONE[item.tone] : "text-muted"}`}
                >
                  {item.tag}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <span id={id} className="sr-only">
          What&apos;s inside {stop.title}
        </span>
      </details>
      {about && (
        <details className="mt-3 border-t border-line pt-3">
          <summary className="cursor-pointer py-1 text-[0.9375rem] font-semibold">
            About this roadmap
          </summary>
          <div className="mt-2 text-[0.875rem] leading-relaxed text-muted">{about}</div>
        </details>
      )}
    </div>
  );
}
