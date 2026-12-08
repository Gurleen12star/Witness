import type { PublicTask, TaskProgress, Workspace as WorkspaceData } from "@witness/content";
import type { Files, Flowchart, Lesson } from "@witness/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { pageHref } from "@/config/site";
import { CodeArea } from "./CodeArea";
import { CoachPanel } from "./CoachPanel";
import { CourseDrawer } from "./CourseDrawer";
import { LessonPanel } from "./LessonPanel";
import {
  courseShare,
  locate,
  neighbours,
  searchFor,
  tasksOpen,
  viewFromSearch,
  type View,
} from "./progress";
import { LearnError, type LearnSource } from "./source";
import { TaskPanel } from "./TaskPanel";
import { TopBar } from "./TopBar";
import { Tour } from "./Tour";
import { tourDone } from "./tour-state";

type Content =
  | { kind: "loading" }
  | { kind: "failed"; message: string }
  | { kind: "lesson"; lesson: Lesson }
  | { kind: "task"; task: PublicTask; progress: TaskProgress };

type Pane = "learn" | "code" | "coach";

export type EditorState = { files: Files; flowchart: Flowchart | null; given: boolean };

const EMPTY: EditorState = { files: { "index.html": "" }, flowchart: null, given: false };

/** The workspace: course map, lesson or task on the left, the editor in the middle, Witty on the right. */
export function Workspace({ source, initial }: { source: LearnSource; initial: WorkspaceData }) {
  const [data, setData] = useState(initial);
  const [view, setView] = useState<View | null>(
    () => viewFromSearch(window.location.search) ?? initial.next,
  );
  const [content, setContent] = useState<Content>({ kind: "loading" });
  const [editor, setEditor] = useState<EditorState>(EMPTY);
  const [pane, setPane] = useState<Pane>("learn");
  const [drawer, setDrawer] = useState(false);
  // The workspace renders in the browser only, so the stored choice can be read straight away.
  const [tour, setTour] = useState(() => !tourDone());
  const [coachOpen, setCoachOpen] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const heading = useRef<HTMLDivElement>(null);
  const focusOnLoad = useRef(false);

  const place = view ? locate(data.courses, view) : undefined;
  const near = useMemo(
    () => (view ? neighbours(data.courses, view) : { previous: undefined, next: undefined }),
    [data.courses, view],
  );
  const locked = view?.kind === "task" && place ? !tasksOpen(place.module, data.progress) : false;

  // Load what the address names; follow back and forward.
  useEffect(() => {
    const onPop = () => {
      setContent({ kind: "loading" });
      setView(viewFromSearch(window.location.search) ?? data.next);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [data.next]);

  useEffect(() => {
    if (!view) return;
    let live = true;
    const load =
      view.kind === "lesson"
        ? source.lesson(view.id).then((lesson): Content => ({ kind: "lesson", lesson }))
        : source.task(view.id).then((result): Content => ({ kind: "task", ...result }));
    load
      .then((loaded) => {
        if (!live) return;
        setContent(loaded);
        setEditor(editorFor(loaded));
        if (focusOnLoad.current) {
          focusOnLoad.current = false;
          requestAnimationFrame(() =>
            document.querySelector<HTMLElement>("#lesson-title, #task-title")?.focus(),
          );
        }
      })
      .catch((error: unknown) => {
        if (live)
          setContent({
            kind: "failed",
            message: error instanceof LearnError ? error.message : "This didn't load. Try again.",
          });
      });
    return () => {
      live = false;
    };
  }, [source, view]);

  const open = useCallback((next: View) => {
    focusOnLoad.current = true;
    setContent({ kind: "loading" });
    setView(next);
    setPane("learn");
    try {
      window.history.pushState(null, "", searchFor(next));
    } catch {
      // Some embedded views refuse history changes; the view still changes.
    }
    heading.current?.scrollTo({ top: 0 });
  }, []);

  const completeLesson = useCallback(async () => {
    if (view?.kind !== "lesson") return;
    await source.completeLesson(view.id);
    setData((current) => ({
      ...current,
      progress: {
        ...current.progress,
        lessons: [...new Set([...current.progress.lessons, view.id])].sort(),
      },
    }));
  }, [source, view]);

  const tryCode = useCallback((files: Files, flowchart?: Flowchart) => {
    setEditor({ files, flowchart: flowchart ?? null, given: Boolean(flowchart) });
    setPane("code");
  }, []);

  const trail = place
    ? [place.course.title, place.module.title, place.course.titles[view?.id ?? ""] ?? ""]
    : ["Witness"];
  const share = place ? courseShare(place.course, data.progress) : 0;
  const mode = content.kind === "task" ? "task" : "lesson";
  const coachRule =
    mode === "task"
      ? "Hints only until you submit. Then Witty can fix code with you."
      : "Ask anything. Witty can write and fix code with you here.";

  return (
    <div
      className={`flex h-dvh flex-col overflow-hidden bg-canvas text-ink ${quiet ? "workspace-quiet" : ""}`}
    >
      <a
        href="#work"
        className="sr-only z-50 rounded-md bg-ink px-3 py-2 text-canvas focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to the lesson
      </a>
      <TopBar
        onMenu={() => setDrawer(true)}
        menuOpen={drawer}
        trail={trail}
        share={share}
        home={pageHref("home", { from: "learn" })}
        quiet={quiet}
        onQuiet={() => setQuiet((value) => !value)}
        onTour={() => setTour(true)}
      >
        <button
          type="button"
          onClick={() => setCoachOpen((value) => !value)}
          aria-pressed={coachOpen}
          className={`hidden h-9 shrink-0 items-center gap-1.5 rounded-md border border-line-strong px-2.5 text-[0.8125rem] font-medium text-ink hover:border-ink lg:inline-flex xl:hidden ${quiet ? "lg:hidden" : ""}`}
        >
          Witty
        </button>
      </TopBar>
      {data.courses.length > 0 && (
        <CourseDrawer
          open={drawer}
          onClose={() => setDrawer(false)}
          workspace={data}
          current={view}
          onOpen={open}
        />
      )}

      <main
        id="work"
        className={`grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(300px,36%)_minmax(0,1fr)] ${quiet ? "" : "xl:grid-cols-[minmax(320px,30%)_minmax(0,1fr)_minmax(280px,320px)]"}`}
      >
        <div
          ref={heading}
          data-tour="lesson"
          className={`min-h-0 overflow-y-auto overscroll-contain border-line px-4 py-6 sm:px-6 lg:block lg:border-r ${pane === "learn" ? "block" : "hidden"}`}
        >
          {!view ? (
            <AllDone />
          ) : content.kind === "loading" ? (
            <PanelSkeleton />
          ) : content.kind === "failed" ? (
            <Problem
              message={content.message}
              onRetry={() => {
                setContent({ kind: "loading" });
                setView({ ...view });
              }}
            />
          ) : content.kind === "lesson" ? (
            <LessonPanel
              key={content.lesson.id}
              lesson={content.lesson}
              done={data.progress.lessons.includes(content.lesson.id)}
              onComplete={completeLesson}
              onTry={tryCode}
              onNext={near.next ? () => near.next && open(near.next) : undefined}
              nextLabel={near.next ? (place?.course.titles[near.next.id] ?? undefined) : undefined}
            />
          ) : (
            <TaskPanel task={content.task} progress={content.progress}>
              {locked && (
                <p className="mt-5 rounded-lg border border-line bg-surface p-3 text-[0.875rem] text-muted">
                  Finish this module's lessons to open its tasks. You can read the task now.
                </p>
              )}
            </TaskPanel>
          )}
        </div>

        <div className={`min-h-0 min-w-0 flex-col lg:flex ${pane === "code" ? "flex" : "hidden"}`}>
          <CodeArea editor={editor} onChange={setEditor} mode={mode} locked={locked} />
        </div>

        <div
          className={`min-h-0 border-l border-line ${quiet ? "hidden" : pane === "coach" ? "block lg:hidden xl:block" : "hidden xl:block"} ${
            coachOpen
              ? "lg:fixed lg:top-14 lg:right-0 lg:bottom-0 lg:z-30 lg:block lg:w-[340px] lg:shadow-2xl xl:static xl:w-auto xl:shadow-none"
              : ""
          }`}
        >
          <CoachPanel
            mood="idle"
            rule={coachRule}
            onClose={coachOpen ? () => setCoachOpen(false) : undefined}
          >
            <div className="flex flex-1 flex-col justify-end gap-3 p-4">
              <p className="rounded-xl rounded-bl-sm bg-surface px-3 py-2 text-[0.875rem] text-ink">
                {content.kind === "lesson"
                  ? `Hi! This lesson is “${content.lesson.title}”. Ask me about anything in it.`
                  : content.kind === "task"
                    ? "Plan it first. If you get stuck, ask me for a hint."
                    : "Hi! I'm Witty."}
              </p>
            </div>
          </CoachPanel>
        </div>
      </main>

      <nav
        aria-label="Workspace"
        className="grid h-14 shrink-0 grid-cols-3 border-t border-line bg-canvas lg:hidden"
      >
        {(
          [
            ["learn", content.kind === "task" ? "Task" : "Lesson"],
            ["code", "Code"],
            ["coach", "Witty"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={pane === id}
            onClick={() => setPane(id)}
            className="text-[0.875rem] font-medium text-muted aria-pressed:text-ink aria-pressed:shadow-[inset_0_2px_0_var(--signal)]"
          >
            {label}
          </button>
        ))}
      </nav>

      {tour && <Tour onDone={() => setTour(false)} />}
    </div>
  );
}

function editorFor(content: Content): EditorState {
  if (content.kind === "lesson") {
    const practice = content.lesson.practice;
    return practice
      ? {
          files: practice.files,
          flowchart: practice.flowchart ?? null,
          given: Boolean(practice.flowchart),
        }
      : EMPTY;
  }
  if (content.kind === "task") {
    const draft = content.progress.draft;
    return draft
      ? { files: draft.files, flowchart: draft.flowchart, given: false }
      : { files: content.task.starter, flowchart: null, given: false };
  }
  return EMPTY;
}

function PanelSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="grid animate-pulse gap-3">
      <div className="h-3 w-24 rounded bg-surface" />
      <div className="h-7 w-3/4 rounded bg-surface" />
      <div className="mt-4 h-3 w-full rounded bg-surface" />
      <div className="h-3 w-11/12 rounded bg-surface" />
      <div className="h-3 w-4/5 rounded bg-surface" />
      <div className="mt-2 h-32 w-full rounded-xl bg-surface" />
    </div>
  );
}

function Problem({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-line bg-surface p-4">
      <p className="text-[0.9375rem] text-ink">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 h-9 rounded-md bg-ink px-3 text-[0.8125rem] font-medium text-canvas"
      >
        Try again
      </button>
    </div>
  );
}

function AllDone() {
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <h1 className="text-[1.25rem] font-semibold text-ink">You're up to date</h1>
      <p className="mt-1 text-[0.9375rem] text-muted">
        Every written lesson and task on your path is done. New modules appear here as they're
        written.
      </p>
    </div>
  );
}
