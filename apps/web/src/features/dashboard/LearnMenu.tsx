import { areaOf, ROADMAPS, type CourseArea } from "@witness/content";
import type { CourseId } from "@witness/shared";
import type { CSSProperties } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { DashboardData } from "./DashboardPage";
import { courseState, type Route } from "./model";

const GROUPS: { id: CourseArea | "paths" | "roadmaps"; title: string; lead: string }[] = [
  {
    id: "roadmaps",
    title: "Roadmaps",
    lead: "Journeys for the job you want, level by level.",
  },
  {
    id: "paths",
    title: "Paths",
    lead: "Whole journeys through your stack: front end, back end or all of it.",
  },
  {
    id: "foundations",
    title: "Foundations",
    lead: "The web itself, and the tools every developer uses.",
  },
  { id: "frontend", title: "Front end", lead: "Frameworks for the screens people use." },
  {
    id: "backend",
    title: "Back end",
    lead: "Servers and APIs in the language companies hire for.",
  },
  { id: "database", title: "Databases", lead: "Where an app's data lives, and how to ask for it." },
];

/**
 * The menu under Learn in the top bar: groups on the left, their courses on the right, as a
 * disclosure. Escape, a click outside or picking a course closes it.
 */
export function LearnMenu({
  data,
  open,
  onClose,
  onNavigate,
  anchor,
}: {
  data: DashboardData;
  open: boolean;
  onClose: () => void;
  onNavigate: (route: Route) => void;
  anchor: HTMLElement | null;
}) {
  const [group, setGroup] = useState<(typeof GROUPS)[number]["id"]>("roadmaps");
  const [left, setLeft] = useState<number | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  // Hang the menu under the button that opened it, kept inside the screen.
  useLayoutEffect(() => {
    if (!open || !anchor) return;
    const place = () => {
      const header = anchor.closest("header")?.getBoundingClientRect();
      const box = anchor.getBoundingClientRect();
      const width = Math.min(736, window.innerWidth - 32);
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
      if (event.key === "Escape") {
        onClose();
        anchor?.focus();
      }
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

  const pick = (route: Route) => {
    onClose();
    onNavigate(route);
  };
  const shown = GROUPS.find((entry) => entry.id === group) ?? GROUPS[0];
  const courses =
    group === "paths" || group === "roadmaps"
      ? []
      : data.catalog.courses.filter((course) => areaOf(course.id) === group);

  return (
    <div
      ref={panel}
      id="learn-menu"
      className="courses-menu absolute inset-x-2 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-line bg-canvas shadow-[0_24px_60px_-24px_rgb(0_0_0/0.45)] md:right-auto md:left-[var(--menu-left)] md:w-[min(46rem,calc(100vw-2rem))]"
      style={{ "--menu-left": `${left ?? 16}px` } as CSSProperties}
    >
      <div className="grid md:grid-cols-[16rem_1fr]">
        <ul
          className="border-b border-line p-2 md:border-r md:border-b-0"
          aria-label="Course groups"
        >
          {GROUPS.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                data-group=""
                aria-pressed={group === entry.id}
                onClick={() => setGroup(entry.id)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setGroup(entry.id);
                }}
                className="w-full rounded-xl px-3.5 py-3 text-left transition-colors hover:bg-surface aria-pressed:bg-surface"
              >
                <span className="block text-[0.9375rem] font-semibold">{entry.title}</span>
                <span className="mt-0.5 hidden text-[0.8125rem] text-muted md:block">
                  {entry.lead}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="p-3 sm:p-4">
          <p className="px-2 pb-2 text-[0.75rem] font-semibold text-muted">{shown?.title}</p>
          {group === "roadmaps" ? (
            <ul>
              {ROADMAPS.map((roadmap) => (
                <li key={roadmap.id}>
                  <MenuItem
                    title={roadmap.title}
                    note={`${roadmap.levels.length} levels`}
                    onClick={() =>
                      pick({
                        tab: "roadmaps",
                        course: null,
                        practiceCourse: null,
                        roadmap: roadmap.id,
                      })
                    }
                  />
                </li>
              ))}
            </ul>
          ) : group === "paths" ? (
            <ul>
              {data.catalog.bundles.map((bundle) => (
                <li key={bundle.id}>
                  <MenuItem
                    title={bundle.title}
                    note={`${bundle.courseIds.length} courses`}
                    onClick={() => pick({ tab: "learn", course: null, practiceCourse: null })}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <ul>
              {courses.map((course) => {
                const state = courseState(course, data.workspace.progress);
                const mine = data.catalog.path.includes(course.id);
                return (
                  <li key={course.id}>
                    <MenuItem
                      title={course.title}
                      note={
                        state.state === "soon"
                          ? "Coming soon"
                          : state.share > 0
                            ? `${Math.round(state.share * 100)}% done`
                            : mine
                              ? "In your plan"
                              : `${state.lessons} lessons`
                      }
                      highlight={mine}
                      onClick={() =>
                        pick({ tab: "learn", course: course.id as CourseId, practiceCourse: null })
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-2 border-t border-dashed border-line px-2 pt-3">
            <button
              type="button"
              onClick={() =>
                group === "roadmaps"
                  ? pick({ tab: "roadmaps", course: null, practiceCourse: null, roadmap: null })
                  : pick({ tab: "learn", course: null, practiceCourse: null })
              }
              className="group inline-flex items-center gap-2 text-[0.875rem] font-medium text-signal"
            >
              {group === "roadmaps" ? "See all roadmaps" : "Explore all courses"}
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="size-4 transition-transform group-hover:translate-x-0.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MenuItem({
  title,
  note,
  onClick,
  highlight = false,
}: {
  title: string;
  note: string;
  onClick: () => void;
  highlight?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-4 rounded-xl px-3 py-3 text-left transition-colors hover:bg-surface"
    >
      <span className="text-[0.9375rem] font-medium">{title}</span>
      <span className={`shrink-0 text-[0.8125rem] ${highlight ? "text-signal" : "text-muted"}`}>
        {note}
      </span>
    </button>
  );
}
