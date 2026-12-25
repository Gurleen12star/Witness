import {
  FIX_KINDS,
  FIX_NAMES,
  fixesIn,
  loadFixes,
  type Fix,
  type FixKind,
} from "@witness/content/fixes";
import type { CourseId } from "@witness/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { Bar } from "../dashboard/parts";
import { loadQuestions, noteQuestion, type QuestionNotes } from "../desk/questions-store";
import { quietButton } from "../desk/styles";
import { FixRoom } from "./FixRoom";

export type FixCourseCard = { id: CourseId | "js"; title: string };
type Links = {
  /** The address of a course's fixes, of one fix, or of the shelf. */
  href: (course?: string, fix?: string) => string;
  go: (course?: string, fix?: string) => void;
  lesson?: (course: string, lesson: string) => { href: string; go: () => void };
};
const setOf = (course: string) => `fix-${course}`;
const plain = (event: { metaKey: boolean; ctrlKey: boolean; button: number }) =>
  !event.metaKey && !event.ctrlKey && event.button === 0;

/** Small programs with one line to write, repair or choose: a shelf of courses, then one by one. */
export function FixesView({
  courses,
  course,
  fix,
  links,
}: {
  courses: readonly FixCourseCard[];
  course: string | undefined;
  fix: string | undefined;
  links: Links;
}) {
  const [notes, setNotes] = useState(loadQuestions);
  const open = courses.find((entry) => entry.id === course);
  if (open && fixesIn(open.id as CourseId) > 0)
    return (
      <Course
        key={open.id}
        course={open}
        fix={fix}
        links={links}
        notes={notes}
        onNotes={setNotes}
      />
    );
  const full = courses.filter((entry) => fixesIn(entry.id as CourseId) > 0);
  const all = full.reduce((sum, entry) => sum + fixesIn(entry.id as CourseId), 0);
  const solved = full.reduce((sum, entry) => sum + doneIn(notes, entry.id), 0);
  return (
    <div className="grid min-w-0 gap-8">
      <div className="min-w-0 max-w-[44rem]">
        <HoverHeading as="h1" className="text-[1.75rem] font-semibold tracking-[-0.02em]">
          Quick Fixes
        </HoverHeading>
        <p className="mt-2 text-[1rem] text-pretty text-muted">
          One small program, one line to think about: write it, repair it, choose it, or say what
          the program prints. Two minutes each, and you can watch every one run line by line.
        </p>
        <p className="mt-3 text-[0.875rem] text-muted tabular-nums">
          {solved} of {all} done
        </p>
      </div>
      <ul className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {full.map((entry) => {
          const size = fixesIn(entry.id as CourseId);
          const done = doneIn(notes, entry.id);
          return (
            <li key={entry.id} className="min-w-0">
              <a
                href={links.href(entry.id)}
                onClick={(event) => {
                  if (!plain(event)) return;
                  event.preventDefault();
                  links.go(entry.id);
                }}
                className="dash-lift group flex h-full min-w-0 flex-col gap-4 rounded-2xl border border-line bg-canvas p-5"
              >
                <span className="flex min-w-0 items-start justify-between gap-3">
                  <span className="min-w-0 text-[1.0625rem] leading-snug font-semibold text-balance">
                    {entry.title}
                  </span>
                  <span className="shrink-0 rounded-md bg-surface px-2 py-1 font-mono text-[0.75rem]">
                    {done}/{size}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="rounded-lg bg-surface px-3 py-2 font-mono text-[0.75rem] leading-relaxed text-muted"
                >
                  <span className="block">for x in list:</span>
                  <span className="block pl-4">
                    <span className="border-b border-dashed border-signal text-signal transition-colors group-hover:bg-signal-soft">
                      your line here
                    </span>
                  </span>
                </span>
                <span className="mt-auto block">
                  <Bar share={size ? done / size : 0} label={`${entry.title} done`} />
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const doneIn = (notes: QuestionNotes, course: string) =>
  Math.min(
    fixesIn(course as CourseId),
    Object.values(notes[setOf(course)] ?? {}).filter((note) => note.done).length,
  );

function Course({
  course,
  fix,
  links,
  notes,
  onNotes,
}: {
  course: FixCourseCard;
  fix: string | undefined;
  links: Links;
  notes: QuestionNotes;
  onNotes: (notes: QuestionNotes) => void;
}) {
  const [list, setList] = useState<Fix[] | null>(null);
  const [kind, setKind] = useState<FixKind | "all">("all");
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    loadFixes(course.id as CourseId).then(
      (all) => live && setList(all),
      () => live && setList([]),
    );
    return () => {
      live = false;
    };
  }, [course.id]);
  const own = notes[setOf(course.id)] ?? {};
  // One of each kind in turn, so neighbours aren't about the same program.
  const mixed = useMemo(() => {
    const rows = FIX_KINDS.map((one) => (list ?? []).filter((entry) => entry.kind === one));
    const most = Math.max(0, ...rows.map((row) => row.length));
    return Array.from({ length: most }, (_, i) =>
      rows.flatMap((row, k) => {
        const found = row[(i + k * 5) % Math.max(1, row.length)];
        return found && i < row.length ? [found] : [];
      }),
    ).flat();
  }, [list]);
  const shown = kind === "all" ? mixed : mixed.filter((entry) => entry.kind === kind);
  const [first, setFirst] = useState<string | null>(null);
  const start = first ?? shown.find((entry) => !own[entry.id]?.done)?.id ?? shown[0]?.id;
  const now = mixed.find((entry) => entry.id === fix) ?? shown.find((entry) => entry.id === start);
  const at = now ? shown.findIndex((entry) => entry.id === now.id) : -1;
  const go = (id: string | undefined) => {
    if (!id) return;
    setFirst(id);
    links.go(course.id, id);
    top.current?.scrollIntoView({ block: "start" });
  };
  const after = shown[(at + 1) % Math.max(1, shown.length)];
  return (
    <div ref={top} className="grid min-w-0 scroll-mt-24 gap-6">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <a
            href={links.href()}
            onClick={(event) => {
              if (!plain(event)) return;
              event.preventDefault();
              links.go();
            }}
            className="text-[0.875rem] text-muted hover:text-ink"
          >
            Quick Fixes
          </a>
          <h1 className="mt-0.5 text-[1.125rem] font-semibold">{course.title}</h1>
        </div>
        <div role="group" aria-label="Kind" className="flex flex-wrap gap-2">
          {(["all", ...FIX_KINDS] as const).map((one) => (
            <button
              key={one}
              type="button"
              aria-pressed={kind === one}
              onClick={() => {
                setKind(one);
                const next = one === "all" ? mixed : mixed.filter((entry) => entry.kind === one);
                go((next.find((entry) => !own[entry.id]?.done) ?? next[0])?.id);
              }}
              className="h-9 rounded-full border border-line-strong px-3.5 text-[0.8125rem] font-medium hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-canvas"
            >
              {one === "all" ? "All" : FIX_NAMES[one].name}
            </button>
          ))}
        </div>
      </div>
      {shown.length > 0 && (
        <nav aria-label="Quick fixes" className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            disabled={at <= 0}
            onClick={() => go(shown[at - 1]?.id)}
            className={quietButton}
          >
            Back
          </button>
          <div className="min-w-0 flex-1">
            <Bar
              share={shown.filter((entry) => own[entry.id]?.done).length / shown.length}
              label="Done in this set"
            />
            <p className="mt-1.5 text-[0.75rem] text-muted tabular-nums">
              {at + 1} of {shown.length}, {shown.filter((entry) => own[entry.id]?.done).length} done
            </p>
          </div>
          <button
            type="button"
            disabled={at < 0 || at >= shown.length - 1}
            onClick={() => go(shown[at + 1]?.id)}
            className={quietButton}
          >
            Next
          </button>
        </nav>
      )}
      {list === null ? (
        <div role="status" className="h-96 animate-pulse rounded-2xl bg-surface">
          <span className="sr-only">Loading the quick fixes</span>
        </div>
      ) : now ? (
        <FixRoom
          key={now.id}
          fix={now}
          done={Boolean(own[now.id]?.done)}
          onAnswer={(right) => onNotes(noteQuestion(setOf(course.id), now.id, right))}
          onNext={after && after.id !== now.id ? () => go(after.id) : undefined}
          lessonHref={now.lesson ? links.lesson?.(course.id, now.lesson).href : undefined}
          onLesson={now.lesson ? links.lesson?.(course.id, now.lesson).go : undefined}
        />
      ) : (
        <p className="text-muted">Nothing here yet.</p>
      )}
    </div>
  );
}
