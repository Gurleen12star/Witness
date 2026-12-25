import type { DeskState } from "@witness/content";
import { TRACKS, type CourseLevelId, type DeskTrackId } from "@witness/shared";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Monogram } from "./cards";
import { courseById, courseProgress, doneSets, levelsForTrack, type DeskRoute } from "./model";
import { Arrow } from "./parts";

/**
 * The menu under Learn: the track's stages on the left, their courses on the right. It works like
 * the full stack one: Escape, a click outside or picking a course closes it.
 */
export function DeskLearnMenu({
  state,
  track,
  open,
  anchor,
  onClose,
  onNavigate,
}: {
  state: DeskState;
  track: DeskTrackId;
  open: boolean;
  anchor: HTMLElement | null;
  onClose: () => void;
  onNavigate: (route: DeskRoute) => void;
}) {
  const stages = useMemo(() => levelsForTrack(track), [track]);
  const [picked, setPicked] = useState<CourseLevelId>("beginner");
  const [left, setLeft] = useState<number | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const done = useMemo(() => doneSets(state), [state]);

  useLayoutEffect(() => {
    if (!open || !anchor) return;
    const place = () => {
      const header = anchor.closest("header")?.getBoundingClientRect();
      const box = anchor.getBoundingClientRect();
      const width = Math.min(800, window.innerWidth - 32);
      const wanted = box.left - (header?.left ?? 0) - 90;
      setLeft(Math.max(16, Math.min(wanted, window.innerWidth - width - 16)));
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open, anchor]);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("[data-group][aria-pressed='true']")?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onClose();
      anchor?.focus();
    };
    const click = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !anchor?.contains(target)) onClose();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", click);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", click);
    };
  }, [open, onClose, anchor]);

  if (!open) return null;
  const stage = stages.find((entry) => entry.id === picked) ?? stages[0];
  const planned = new Set(state.plan?.courses.map((course) => course.id) ?? []);
  const pick = (route: DeskRoute) => {
    onClose();
    onNavigate(route);
  };

  return (
    <div
      ref={panel}
      id="ai-learn-menu"
      className="courses-menu absolute inset-x-2 top-full z-40 mt-2 max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-canvas shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45)] md:right-auto md:left-[var(--menu-left)] md:w-[min(50rem,calc(100vw-2rem))]"
      style={{ "--menu-left": `${left ?? 16}px` } as CSSProperties}
    >
      <div className="grid md:grid-cols-[17rem_minmax(0,1fr)]">
        <ul
          className="grid grid-cols-3 border-b border-line p-2 md:block md:border-r md:border-b-0"
          aria-label="Levels"
        >
          {stages.map((entry) => (
            <li key={entry.id} className="min-w-0">
              <button
                type="button"
                data-group=""
                aria-pressed={stage?.id === entry.id}
                onClick={() => setPicked(entry.id)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setPicked(entry.id);
                }}
                className="w-full rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface aria-pressed:bg-surface"
              >
                <span className="block text-[0.9375rem] leading-snug font-semibold">
                  {entry.title}
                </span>
                <span className="mt-0.5 hidden text-[0.8125rem] leading-snug text-muted md:block">
                  {entry.lead}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="min-w-0 p-3 sm:p-4">
          <p className="px-2 pb-2 text-[0.8125rem] font-semibold text-muted">
            {stage?.title} in {TRACKS[track].label}
          </p>
          <ul key={stage?.id}>
            {(stage?.courses ?? []).map((id, i) => {
              const course = courseById(id);
              if (!course) return null;
              const p = courseProgress(course, done);
              return (
                <li key={id} className="ai-rise" style={{ "--i": i } as CSSProperties}>
                  <button
                    type="button"
                    onClick={() => pick({ tab: "learn", course: id })}
                    className="flex w-full min-w-0 items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface"
                  >
                    <Monogram id={id} size="sm" />
                    <span className="min-w-0 flex-1 text-[0.9375rem] leading-snug font-medium">
                      {course.title}
                    </span>
                    <span
                      className={`shrink-0 text-[0.8125rem] ${planned.has(id) ? "text-signal" : "text-muted"}`}
                    >
                      {p.finished > 0
                        ? `${Math.round(p.share * 100)}% done`
                        : planned.has(id)
                          ? "In your plan"
                          : `${p.ready} modules`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 border-t border-dashed border-line px-2 pt-3">
            <button
              type="button"
              onClick={() => pick({ tab: "learn" })}
              className="group inline-flex items-center gap-2 text-[0.875rem] font-medium text-signal"
            >
              Explore all courses
              <Arrow />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
