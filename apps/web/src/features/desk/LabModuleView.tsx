import { DESK_COURSES, ALONGSIDE, LAB_CARDS, LAB_SHELVES, labCard } from "@witness/content";
import { depthOf, type Files, type LabId } from "@witness/shared";
import { loadLab, type LabModule } from "@witness/content/labs";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LessonBlocks } from "@/features/workspace/blocks/LessonBlocks";
import { RichText } from "@/features/workspace/blocks/RichText";
import { WrittenQuestion } from "@/features/workspace/blocks/WrittenQuestion";
import type { LearnSource } from "@/features/workspace/source";
import { Lab } from "../labs/Lab";
import { studioFor } from "../labs/studio/registry";
import { StudioNotes } from "../labs/studio/StudioNotes";
import { DEPTH_NAMES, lessonsById, plainClick, searchFor, type DeskRoute } from "./model";
import { Arrow } from "./parts";
import { primaryButton, quietButton } from "./styles";

const PyCell = lazy(() => import("../python/PyCell").then((m) => ({ default: m.PyCell })));

const PARTS = [
  { id: "theory", title: "Theory", hint: "The idea, from the beginning" },
  { id: "simulation", title: "See It Move", hint: "Your hands on it" },
  { id: "meaning", title: "What It Means", hint: "What you just saw" },
  { id: "try", title: "Try It Yourself", hint: "A goal, then code" },
  { id: "read", title: "Read This Result", hint: "A new situation" },
  { id: "check", title: "Check", hint: "Prove it to yourself" },
] as const;
type PartId = (typeof PARTS)[number]["id"];

/** One Lab module: six parts, one at a time, with the simulation kept beside its explanation. */
export function LabModuleView({
  id,
  source,
  done,
  onDone,
  onNavigate,
}: {
  id: string;
  source: LearnSource;
  done: string[];
  onDone: (id: string) => Promise<void>;
  onNavigate: (route: DeskRoute) => void;
}) {
  const card = labCard(id);
  const [lab, setLab] = useState<LabModule | "missing" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [part, setPart] = useState<PartId>("theory");
  const [seen, setSeen] = useState<ReadonlySet<PartId>>(new Set(["theory"]));
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set());
  const [saving, setSaving] = useState<"idle" | "saving" | "failed">("idle");
  const heading = useRef<HTMLHeadingElement>(null);
  const finished = done.includes(id);

  useEffect(() => {
    let live = true;
    loadLab(id).then(
      (found) => live && setLab(found ?? "missing"),
      () => live && setLab("missing"),
    );
    return () => {
      live = false;
    };
  }, [id, attempt]);

  const studio = card ? studioFor(card.sim) : undefined;
  const index = PARTS.findIndex((entry) => entry.id === part);
  const shelf = LAB_SHELVES.find((entry) => entry.id === card?.shelf);
  const next = useMemo(() => {
    const at = LAB_CARDS.findIndex((entry) => entry.id === id);
    return LAB_CARDS[at + 1];
  }, [id]);

  if (!card || lab === "missing")
    return (
      <div className="grid justify-items-center gap-3 py-12 text-center">
        <h1 tabIndex={-1} data-view-heading className="text-[1.5rem] font-semibold outline-none">
          {card ? "This module didn't load" : "There's no such module"}
        </h1>
        <p className="text-muted">
          {card ? "Check your connection and try again." : "The link may be old."}
        </p>
        <div className="flex gap-2">
          {card && (
            <button
              type="button"
              className={primaryButton}
              onClick={() => {
                setLab(null);
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </button>
          )}
          <button type="button" className={quietButton} onClick={() => onNavigate({ tab: "lab" })}>
            Back to Visualization
          </button>
        </div>
      </div>
    );

  const go = (to: PartId) => {
    setPart(to);
    setSeen((current) => new Set(current).add(to));
    window.setTimeout(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 40);
  };
  const answer = (check: string) => setAnswered((set) => new Set(set).add(check));
  const checks =
    lab?.check.flatMap((b) => ("id" in b && typeof b.id === "string" ? [b.id] : [])) ?? [];
  const right = checks.filter((check) => answered.has(check)).length;
  const complete = async () => {
    setSaving("saving");
    try {
      await onDone(id);
      setSaving("idle");
    } catch {
      setSaving("failed");
    }
  };
  const run = source.local ? undefined : (files: Files) => source.snippet("python", files);

  const simulation = (goal: string, caption: string) => (
    <Lab key={`${id}-sim`} lab={card.sim} goal={goal} caption={caption} />
  );

  return (
    <article className="grid min-w-0 gap-6">
      <header className="min-w-0">
        <nav
          aria-label="Where you are"
          className="flex min-w-0 flex-wrap items-center gap-1.5 text-[0.875rem] text-muted"
        >
          <button
            type="button"
            className="hover:text-ink"
            onClick={() => onNavigate({ tab: "lab" })}
          >
            Visualization
          </button>
          <span aria-hidden="true">/</span>
          <span className="min-w-0 truncate">{shelf?.title}</span>
        </nav>
        <h1
          tabIndex={-1}
          data-view-heading
          className="mt-2 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] break-words outline-none sm:text-[2.125rem]"
        >
          {card.title}
        </h1>
        <p className="mt-1.5 text-[0.9375rem] text-muted">
          {card.blurb} About {card.minutes} minutes.
        </p>
      </header>

      <nav aria-label="Parts of this module" className="lab-steps min-w-0">
        <ol className="flex min-w-0 gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:grid lg:grid-cols-6">
          {PARTS.map((entry, i) => {
            const on = entry.id === part;
            const past = seen.has(entry.id) && !on;
            return (
              <li key={entry.id} className="shrink-0 lg:shrink">
                <button
                  type="button"
                  aria-current={on ? "step" : undefined}
                  onClick={() => go(entry.id)}
                  className={`h-full w-[10.5rem] rounded-xl border px-3 py-2.5 text-left transition-colors lg:w-full ${
                    on
                      ? "border-signal bg-signal-soft"
                      : past
                        ? "border-line-strong bg-canvas hover:border-ink"
                        : "border-line bg-canvas text-muted hover:border-line-strong hover:text-ink"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`grid size-5 shrink-0 place-items-center rounded-full text-[0.6875rem] font-semibold tabular-nums ${
                        on
                          ? "bg-signal text-on-signal"
                          : past
                            ? "bg-ink text-canvas"
                            : "bg-surface text-muted"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0 truncate text-[0.875rem] font-semibold">
                      {entry.title}
                    </span>
                  </span>
                  <span className="mt-1 block truncate text-[0.75rem] text-muted">
                    {entry.hint}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {!lab ? (
        <div aria-live="polite" className="grid gap-3">
          <span className="sr-only">Opening the module…</span>
          <div className="h-8 w-1/3 animate-pulse rounded-lg bg-surface" />
          <div className="h-64 animate-pulse rounded-2xl bg-surface" />
        </div>
      ) : (
        <section key={part} aria-labelledby="lab-part" className="ai-rise grid min-w-0 gap-5">
          <h2
            id="lab-part"
            ref={heading}
            tabIndex={-1}
            className="text-[1.375rem] font-semibold tracking-[-0.01em] outline-none"
          >
            {PARTS[index]?.title}
          </h2>

          {part === "theory" && (
            <div className="max-w-[72ch]">
              <LessonBlocks
                blocks={lab.theory}
                answered={answered}
                onAnswered={answer}
                onTry={() => undefined}
                inlinePython
                serverRun={run}
              />
              <ReadAlso sim={card.sim} onNavigate={onNavigate} />
            </div>
          )}

          {part === "simulation" &&
            (studio ? (
              <Suspense
                fallback={
                  <div className="h-96 animate-pulse rounded-2xl bg-surface" aria-hidden="true" />
                }
              >
                <p className="max-w-[72ch] text-[0.9375rem] text-muted">{studio.first}</p>
                <studio.view />
                <StudioNotes id={studio.id} serverRun={run} />
              </Suspense>
            ) : (
              simulation(lab.goal, "Stay here until you can say what each control does.")
            ))}

          {part === "meaning" && (
            <Beside sim={simulation(lab.goal, "Keep it moving while you read.")}>
              <dl className="grid min-w-0 gap-3">
                {lab.meaning.map((row, i) => (
                  <div
                    key={row.see}
                    className="ai-rise min-w-0 rounded-xl border border-line p-4"
                    style={{ "--i": i } as React.CSSProperties}
                  >
                    <dt className="text-[0.9375rem] font-semibold">
                      <RichText text={row.see} />
                    </dt>
                    <dd className="mt-1 text-[0.9375rem] leading-relaxed text-muted">
                      <RichText text={row.means} />
                    </dd>
                  </div>
                ))}
              </dl>
            </Beside>
          )}

          {part === "try" && (
            <Beside sim={simulation(lab.tryIt.goal, "Reach the goal before you look at the code.")}>
              <div className="min-w-0">
                <h3 className="mb-2 text-[1rem] font-semibold">Now in code</h3>
                <Suspense
                  fallback={
                    <div className="h-64 animate-pulse rounded-xl bg-surface" aria-hidden="true" />
                  }
                >
                  <PyCell code={lab.tryIt.code} prompt={lab.tryIt.prompt} server={run} />
                </Suspense>
              </div>
            </Beside>
          )}

          {part === "read" && (
            <div className="grid max-w-[72ch] gap-3">
              <p className="text-[0.9375rem] text-muted">
                Someone shows you this. What do you tell them? Write it out: explaining is where you
                find out what you know.
              </p>
              <WrittenQuestion block={lab.read} onAnswered={answer} />
            </div>
          )}

          {part === "check" && (
            <div className="grid max-w-[72ch] gap-4">
              <LessonBlocks
                blocks={lab.check}
                answered={answered}
                onAnswered={answer}
                onTry={() => undefined}
              />
              <div
                role="status"
                className="flex min-w-0 flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5"
              >
                <div className="min-w-0">
                  <p className="text-[1rem] font-semibold">
                    {finished
                      ? "Module finished"
                      : right === checks.length
                        ? "All done. Well explained."
                        : `${right} of ${checks.length} answered`}
                  </p>
                  <p className="mt-0.5 text-[0.875rem] text-muted">
                    {finished
                      ? next
                        ? `Next on the shelf: ${next.title}.`
                        : "That was the last module."
                      : "This is practice. It never changes your readiness score."}
                  </p>
                  {saving === "failed" && (
                    <p
                      role="alert"
                      className="mt-1 text-[0.8125rem] text-[#b91c1c] dark:text-[#f87171]"
                    >
                      That didn&apos;t save. Check your connection and try again.
                    </p>
                  )}
                </div>
                {finished ? (
                  <button
                    type="button"
                    className={`group ${primaryButton}`}
                    onClick={() => onNavigate({ tab: "lab", lab: next?.id })}
                  >
                    {next ? "Next module" : "Back to Visualization"}
                    <Arrow />
                  </button>
                ) : (
                  <button
                    type="button"
                    className={primaryButton}
                    disabled={right < checks.length || saving === "saving"}
                    onClick={() => void complete()}
                  >
                    {saving === "saving" ? "Saving…" : "Finish the module"}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex min-w-0 flex-wrap items-center gap-3 border-t border-line pt-5">
            {index > 0 && (
              <button
                type="button"
                className={quietButton}
                onClick={() => go(PARTS[index - 1]?.id ?? "theory")}
              >
                Back
              </button>
            )}
            {index < PARTS.length - 1 && (
              <button
                type="button"
                className={`group ${primaryButton}`}
                onClick={() => go(PARTS[index + 1]?.id ?? "check")}
              >
                {PARTS[index + 1]?.title}
                <Arrow />
              </button>
            )}
          </div>
        </section>
      )}
    </article>
  );
}

/** The lessons that teach what this module shows, from an easy start to the research level. */
function ReadAlso({ sim, onNavigate }: { sim: LabId; onNavigate: (route: DeskRoute) => void }) {
  const lessons = useMemo(() => {
    const module = DESK_COURSES.flatMap((course) => course.levels.flatMap((l) => l.modules)).find(
      (entry) => ALONGSIDE[entry.id]?.labs.includes(`lab-${sim}`),
    );
    return (module?.lessonIds ?? [])
      .filter((lesson) => !/-(lab|check)$/.test(lesson))
      .flatMap((lesson) => lessonsById.get(lesson) ?? []);
  }, [sim]);
  if (!lessons.length) return null;
  return (
    <section aria-label="Read more on this" className="mt-8 border-t border-line pt-5">
      <h3 className="text-[1rem] font-semibold">Read more on this, at your level</h3>
      <ul className="mt-2 divide-y divide-line">
        {lessons.map((lesson) => {
          const depth = depthOf(lesson.id);
          const to: DeskRoute = { tab: "learn", lesson: lesson.id };
          return (
            <li key={lesson.id}>
              <a
                href={searchFor(to)}
                onClick={(event) => {
                  if (!plainClick(event)) return;
                  event.preventDefault();
                  onNavigate(to);
                }}
                className="flex min-w-0 items-baseline justify-between gap-4 py-2.5 text-[0.9375rem] hover:underline hover:underline-offset-4"
              >
                <span className="min-w-0 break-words">{lesson.title}</span>
                <span className="shrink-0 text-[0.8125rem] text-muted">
                  {depth ? DEPTH_NAMES[depth] : `${lesson.minutes} min`}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The simulation and what's said about it, side by side on wide screens. */
function Beside({ sim, children }: { sim: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] xl:items-start">
      <div className="min-w-0 xl:sticky xl:top-20">{sim}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
