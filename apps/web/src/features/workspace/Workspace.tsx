import {
  changedLines,
  type CoachEdit,
  type CoachRun,
  type PublicTask,
  type SubmitResult,
  type TaskProgress,
  type Workspace as WorkspaceData,
  type PracticeList,
  PRACTICE_SECTIONS,
} from "@witness/content";
import { rememberTask } from "@/features/revision/store";
import type { Files, Flowchart, Lesson } from "@witness/shared";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { pageHref } from "@/config/site";
import { deskHref, trackOfCourse } from "@/features/desk/desk-home";
import { ActivityBar } from "./ActivityBar";
import { isDeskId, onDesk, withDeskCourses } from "./desk-id";
import { CodeArea, type CodeAreaControls } from "./CodeArea";
import { LIMITS, useLayout } from "./layout";
import { firstFiles } from "./solve-in";
import { Splitter } from "./Splitter";
import type { Pop } from "@/components/witty/WittyPop";
import { useBankSet } from "./use-bank-set";
import { PracticeBar, type PracticeSet } from "./PracticeNav";
import { referenceLines } from "./editor/ghost";
import { FontPicker, ZoomButtons } from "./editor/zoom";
import { useEditorSize } from "./editor/zoom-state";
import { WittyOrb } from "./coach/WittyOrb";
import { WittyPanel } from "./coach/WittyPanel";
import { useMentor } from "./coach/useMentor";
import type { LineMark } from "./editor/CodeEditor";
import type { RunResult } from "./run/runner";
import { ChapterReader } from "@/features/reader/ChapterReader";
import { LessonPanel } from "./LessonPanel";
import { placementLater } from "./placement-state";
import {
  courseShare,
  locate,
  locateTest,
  neighbours,
  searchFor,
  lessonsDone,
  nextLesson,
  viewFromSearch,
  type View,
} from "./progress";
import { LearnError, type LearnSource } from "./source";
import { TaskPanel } from "./TaskPanel";
import { ProblemTabs } from "./problem/ProblemTabs";
import { ThinkFirst } from "./ThinkFirst";
import { TaskClock } from "./TaskClock";
import { HintList, SubmissionCard, TaskControls } from "./TaskControls";
import { useIntegrityWatch } from "./watch";
import { TopBar } from "./TopBar";
import { tourDone } from "./tour-state";
import { PRACTICE_META } from "../dashboard/practice-meta";

// Tests and the placement offer are rare visits: their code loads when they open.
const TestRoom = lazy(() =>
  import("./tests/TestRoom").then((module) => ({ default: module.TestRoom })),
);
const PracticeRoom = lazy(() =>
  import("./tests/PracticeRoom").then((module) => ({ default: module.PracticeRoom })),
);
/** `?test=try-oa-…`: the same assessment as a practice run, with hints and without a mark. */
const TRY = "try-";
const PlacementOffer = lazy(() =>
  import("./PlacementOffer").then((module) => ({ default: module.PlacementOffer })),
);
const ProblemPicture = lazy(() => import("./problem/ProblemPicture"));
const SubmissionPage = lazy(() =>
  import("./SubmissionPage").then((module) => ({ default: module.SubmissionPage })),
);
// The side panels and Witty's reactions start loading as the workspace opens, without holding up
// its first paint: they're closed or empty until someone asks for them.
const CourseDrawer = lazy(() =>
  import("./CourseDrawer").then((module) => ({ default: module.CourseDrawer })),
);
const PracticeDrawer = lazy(() =>
  import("./PracticeDrawer").then((module) => ({ default: module.PracticeDrawer })),
);
const Tour = lazy(() => import("./Tour").then((module) => ({ default: module.Tour })));
const Shortcuts = lazy(() =>
  import("./editor/Shortcuts").then((module) => ({ default: module.Shortcuts })),
);
const WittyPop = lazy(() =>
  import("@/components/witty/WittyPop").then((module) => ({ default: module.WittyPop })),
);

type Content =
  | { kind: "loading" }
  | { kind: "failed"; message: string }
  | { kind: "lesson"; lesson: Lesson }
  | { kind: "task"; task: PublicTask; progress: TaskProgress }
  | { kind: "test"; id: string };

type Pane = "learn" | "code" | "coach";

const GITHUB_OUTCOMES: Record<string, string> = {
  connected: "GitHub is connected. Choose your repository in the course map.",
  cancelled: "GitHub wasn't connected. You can connect it from the course map any time.",
  failed: "Connecting GitHub didn't work. Try again from the course map.",
  unavailable: "Saving to GitHub isn't set up on this server yet.",
  signed_out: "Log in first, then connect GitHub.",
};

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
  // Back from connecting GitHub: say how it went, and open the course map where the card is.
  const [githubBack] = useState(() => new URLSearchParams(window.location.search).get("github"));
  const [drawer, setDrawer] = useState(() => githubBack === "connected");
  // The workspace renders in the browser only, so the stored choice can be read straight away.
  const [tour, setTour] = useState(() => !tourDone());
  const { layout, change: changeLayout, reset: resetLayout } = useLayout();
  const [practiceList, setPracticeList] = useState<PracticeList | null>(null);
  const work = useRef<HTMLElement>(null);
  const dragFrom = useRef(0);
  const [quiet, setQuiet] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  // Students who said they know some of the web are offered placement tests first.
  const [offering, setOffering] = useState(
    () => initial.placements.some((offer) => offer.status === "offered") && !placementLater(),
  );
  const codeArea = useRef<CodeAreaControls>(null);
  const [busy, setBusy] = useState<"hint" | "submit" | null>(null);
  const [testRunning, setTestRunning] = useState(false);
  const [cursor, setCursor] = useState<{
    file: string;
    line: number;
  }>({ file: "index.html", line: 1 });
  const [coachRun, setCoachRun] = useState<CoachRun | null>(null);
  const [wittyMarks, setWittyMarks] = useState<LineMark[]>([]);
  const [undo, setUndo] = useState<EditorState | null>(null);
  const [celebrate, setCelebrate] = useState(0);
  const [pop, setPop] = useState<Pop | null>(null);
  const clearPop = useCallback(() => setPop(null), []);
  const [submission, setSubmission] = useState<SubmitResult | null>(null);
  const [submissionsOpen, setSubmissionsOpen] = useState(false);
  const [notice, setNotice] = useState<{ text: string; at: number } | null>(() =>
    githubBack
      ? { text: GITHUB_OUTCOMES[githubBack] ?? GITHUB_OUTCOMES.failed ?? "", at: 0 }
      : null,
  );
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "offline">("idle");
  const [fontSize, setFontSize] = useEditorSize();
  const editing = useRef(false);
  /** Seconds spent on the task being worked on, as the clock beside Run counts them. */
  const seconds = useRef(0);
  const heading = useRef<HTMLDivElement>(null);
  const focusOnLoad = useRef(false);

  /** True for the data and AI tracks, whose dashboard and courses are their own. */
  const ai = onDesk(view);
  const place = view ? locate(data.courses, view) : undefined;
  const dashboard = ai
    ? deskHref(trackOfCourse(place?.course.id), "learn")
    : pageHref("dashboard", { from: "learn" });
  const near = useMemo(
    () => (view ? neighbours(data.courses, view) : { previous: undefined, next: undefined }),
    [data.courses, view],
  );
  // Tasks are always open; if the module's lessons aren't done, say so kindly and point to one.
  const suggestLesson =
    view?.kind === "task" && place && !lessonsDone(place.module, data.progress)
      ? nextLesson(place.module, data.progress)
      : undefined;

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
      view.kind === "test"
        ? Promise.resolve<Content>({ kind: "test", id: view.id })
        : view.kind === "lesson"
          ? source.lesson(view.id).then((lesson): Content => ({ kind: "lesson", lesson }))
          : source.task(view.id).then((result): Content => ({ kind: "task", ...result }));
    load
      .then((loaded) => {
        if (!live) return;
        setContent(loaded);
        setSubmission(null);
        editing.current = false;
        const work = editorFor(loaded);
        setEditor(work);
        // Witty and the flowchart start on a file that exists, whatever the language.
        const names = Object.keys(work.files);
        const first =
          ["main.py", "index.html"].find((name) => names.includes(name)) ??
          names[0] ??
          (isDeskId(view.id) ? "main.py" : "index.html");
        setCursor({ file: first, line: 1 });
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

  // Once the new title is on the page, and not a frame too early, focus moves to it.
  useEffect(() => {
    if (!focusOnLoad.current) return;
    const title = document.querySelector<HTMLElement>("#lesson-title, #task-title");
    if (!title) return;
    focusOnLoad.current = false;
    title.focus();
  }, [content]);

  const go = useCallback((next: View) => {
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
  /** Opens a view here, or on the AI page when it's a lesson to read. */
  const open = useCallback(
    (next: View) => {
      if (next.kind !== "lesson" || !isDeskId(next.id)) {
        go(next);
        return;
      }
      void import("./desk-mode").then(({ readingHref }) => {
        const reading = readingHref(next);
        if (reading) window.location.assign(reading);
        else go(next);
      });
    },
    [go],
  );

  /** Reads the workspace again: after a placement or a "start from the beginning". */
  const refresh = useCallback(async () => {
    const fresh = await withDeskCourses(await source.workspace(), view);
    setData(fresh);
    return fresh;
  }, [source, view]);

  /** What scrolls while a chapter is read. */
  const reading = useRef<HTMLElement>(null);
  const completeLesson = useCallback(async () => {
    if (view?.kind !== "lesson") return;
    await source.completeLesson(view.id);
    setPop({ kind: "lesson", message: pickLine(LESSON_LINES), at: Date.now() });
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

  const changeEditor = useCallback((next: EditorState) => {
    editing.current = true;
    // Not "Saved" while a change is waiting to be written: the label never claims more than it has.
    setSaved("saving");
    setEditor(next);
  }, []);

  // Work typed but not written yet, so leaving the page can write it at once.
  const pending = useRef<(() => void) | null>(null);

  // Task work saves itself a moment after the student stops typing.
  useEffect(() => {
    if (content.kind !== "task" || !editing.current) return;
    const taskId = content.task.id;
    const save = () => {
      pending.current = null;
      setSaved("saving");
      source
        .saveDraft(taskId, {
          files: editor.files,
          flowchart: editor.flowchart,
          seconds: seconds.current,
        })
        .then(() => setSaved("saved"))
        .catch(() => setSaved("offline"));
    };
    pending.current = save;
    const timer = setTimeout(save, 1200);
    return () => clearTimeout(timer);
  }, [editor, content, source]);

  // Leaving or reloading the page writes what's waiting instead of dropping the last edit.
  useEffect(() => {
    const flush = () => pending.current?.();
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, []);

  const taskId = content.kind === "task" ? content.task.id : null;
  /** What Witty needs to know about a run: errors, failing tests and what was printed. */
  const noteRun = useCallback((result: RunResult) => {
    // Witty reacts to a run: a thumbs-up when every test passes, a head scratch at an error.
    const broken = result.problems.length > 0 || result.logs.some((line) => line.uncaught);
    if (broken) setPop({ kind: "error", message: pickLine(ERROR_LINES), at: Date.now() });
    else if (result.results.length > 0 && result.results.every((check) => check.passed))
      setPop({ kind: "passed", message: pickLine(PASSED_LINES), at: Date.now() });
    const errors = [
      ...result.problems.map((problem) => ({
        text: `SyntaxError: ${problem.message}`,
        file: problem.file,
        line: problem.line,
      })),
      ...result.logs
        .filter((line) => line.uncaught)
        .map((line) => ({ text: line.text, file: line.at?.f, line: line.at?.l })),
      // A check that called the code and hit an error: the error is the problem to explain.
      ...result.results
        .filter((check) => !check.passed && check.got?.startsWith("error: "))
        .map((check) => ({
          text: (check.got ?? "").slice("error: ".length),
          file: undefined,
          line: undefined,
        })),
    ];
    setCoachRun({
      errors: errors.slice(0, 10),
      failing: result.results
        .filter((check) => !check.passed)
        .map((check) => ({ label: check.label, expected: check.expected, got: check.got })),
      printed: result.logs
        .filter((line) => !line.uncaught && line.level === "log")
        .map((line) => line.text)
        .slice(0, 30),
      passed: result.results.filter((check) => check.passed).length,
      total: result.results.length,
    });
  }, []);

  /** Witty changed a file: show it in the editor with its lines tinted, and keep a way back. */
  const applyWittyEdit = useCallback((edit: CoachEdit) => {
    setEditor((current) => {
      setUndo(current);
      const before = current.files[edit.file] ?? "";
      const lines = edit.lines.length ? edit.lines : changedLines(before, edit.content);
      setWittyMarks([{ file: edit.file, lines, tone: "witty" }]);
      return { ...current, files: { ...current.files, [edit.file]: edit.content } };
    });
    editing.current = true;
    setNotice({ text: `Witty: ${edit.summary}. The tinted lines are Witty's.`, at: Date.now() });
  }, []);

  const undoWittyEdit = useCallback(() => {
    if (!undo) return;
    setEditor(undo);
    setUndo(null);
    setWittyMarks([]);
  }, [undo]);

  const pasteBlocked = useCallback(
    (kind: "paste" | "drop") => {
      setNotice({
        text: "Pasting is off in tasks. Type it yourself: that's how it sticks.",
        at: Date.now(),
      });
      if (taskId) void source.integrity(taskId, kind === "drop" ? "drop_blocked" : "paste_blocked");
    },
    [taskId, source],
  );
  const largeBlock = useCallback(() => {
    if (taskId) void source.integrity(taskId, "burst");
  }, [taskId, source]);

  // Moments that don't look like a student writing their own code are noted. In tasks they never
  // cost points; they show on the results, with the time.
  useIntegrityWatch({
    enabled: taskId !== null,
    onSignal: (kind) => {
      if (taskId) void source.integrity(taskId, kind);
    },
  });
  useEffect(() => {
    if (!taskId) return;
    let left = false;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") left = true;
      else if (left) {
        left = false;
        setNotice({
          text: "You left the tab. In tasks that's only noted; in tests, leaving twice submits the test.",
          at: Date.now(),
        });
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [taskId]);

  // Time on the task: counted while the page is open and in use, and saved with the draft.
  const noteSeconds = useCallback((value: number) => {
    seconds.current = value;
  }, []);

  /** The step-by-step solution. Opened before solving, every hint counts as taken. */
  async function openWalkthrough() {
    if (content.kind !== "task") throw new Error("No task is open.");
    const walkthrough = await source.walkthrough(content.task.id);
    if (walkthrough.early) {
      setContent((current) =>
        current.kind === "task"
          ? {
              ...current,
              task: {
                ...current.task,
                hintsTaken: walkthrough.steps,
                hintsLeft: 0,
              },
            }
          : current,
      );
    }
    return walkthrough;
  }

  async function takeHint() {
    if (content.kind !== "task") return;
    setBusy("hint");
    try {
      const hint = await source.takeHint(content.task.id);
      setContent({
        ...content,
        task: { ...content.task, hintsTaken: hint.hintsTaken, hintsLeft: hint.hintsLeft },
      });
      setPane("learn");
      requestAnimationFrame(() =>
        document
          .getElementById("hints-title")
          ?.scrollIntoView({ block: "center", behavior: "smooth" }),
      );
    } catch (error) {
      setNotice({
        text: error instanceof LearnError ? error.message : "The hint didn't load. Try again.",
        at: Date.now(),
      });
    } finally {
      setBusy(null);
    }
  }

  async function submit() {
    if (content.kind !== "task") return;
    setBusy("submit");
    try {
      const browser = await codeArea.current?.runForSubmit();
      const outcome = await source.submit(
        content.task.id,
        { files: editor.files, flowchart: editor.flowchart, seconds: seconds.current },
        browser?.results ?? [],
      );
      codeArea.current?.showSubmission(outcome.results);
      setSubmission(outcome);
      rememberTask(content.task.id, content.task.title, outcome.passed);
      // Like a judge: the verdict, its numbers and every past submission open at once.
      setSubmissionsOpen(true);
      setContent({
        ...content,
        progress: {
          ...content.progress,
          solved: outcome.solved,
          bestPoints: outcome.bestPoints,
          submitted: true,
          failedSubmissions:
            content.progress.failedSubmissions +
            (outcome.passed || content.progress.solved ? 0 : 1),
        },
      });
      setData((current) => ({
        ...current,
        progress: {
          ...current.progress,
          tasks: {
            ...current.progress.tasks,
            [content.task.id]: { points: outcome.bestPoints, solved: outcome.solved },
          },
        },
      }));
      setNotice({
        text: outcome.passed
          ? `Solved! ${outcome.score.points} points.`
          : "Not yet. The tests and the simulation show where it went wrong.",
        at: Date.now(),
      });
      if (outcome.passed) {
        setCelebrate((value) => value + 1);
        setPop({ kind: "solved", message: pickLine(SOLVED_LINES), at: Date.now() });
      }
    } catch (error) {
      setNotice({
        text: error instanceof LearnError ? error.message : "Submitting didn't work. Try again.",
        at: Date.now(),
      });
    } finally {
      setBusy(null);
    }
  }

  // Shortcuts that work anywhere in the workspace.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;
      const typing =
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName));
      if (mod && event.key === "Enter") {
        event.preventDefault();
        codeArea.current?.run();
      } else if (mod && (event.key === "=" || event.key === "+")) {
        event.preventDefault();
        setFontSize((size) => size + 1);
      } else if (mod && event.key === "-") {
        event.preventDefault();
        setFontSize((size) => size - 1);
      } else if (mod && event.key === ".") {
        event.preventDefault();
        setQuiet((value) => !value);
      } else if (mod && event.key.toLowerCase() === "s") {
        event.preventDefault();
        setNotice({
          text:
            content.kind === "task"
              ? "Saved. Your work also saves as you type."
              : "Lessons keep your code while this page is open.",
          at: Date.now(),
        });
      } else if (event.key === "?" && !typing && !mod) {
        event.preventDefault();
        setShortcuts(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [content.kind, setFontSize]);

  useEffect(() => {
    if (!githubBack) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("github");
    try {
      window.history.replaceState(null, "", url);
    } catch {
      // Some embedded views refuse history changes.
    }
  }, [githubBack]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const testPlace =
    view?.kind === "test" ? locateTest(data.courses, view.id, data.placements) : undefined;
  const panels = useMemo(
    () => ({ flow: layout.flow, output: layout.output, onChange: changeLayout }),
    [layout.flow, layout.output, changeLayout],
  );
  const hasFlow =
    Boolean(editor.flowchart) || (content.kind === "task" && content.task.flowchartRequired);
  const practice =
    content.kind === "task" && !place && /^(practice-|ai-bank$)/.test(content.task.moduleId)
      ? content.task
      : null;
  const bank = useBankSet(practice?.moduleId === "ai-bank" ? practice.id : null, data.progress);
  // Ghost text is for learning only: it finishes lines from the lesson's own examples.
  const lessonExamples = useMemo(
    () =>
      content.kind === "lesson"
        ? referenceLines(
            content.lesson.blocks.flatMap((block) =>
              block.type === "code" || block.type === "tryit" ? [block.code] : [],
            ),
          )
        : undefined,
    [content],
  );
  const practiceCourse = practice?.moduleId.startsWith("practice-")
    ? practice.moduleId.slice("practice-".length)
    : null;
  const listed = useMemo<PracticeSet | null>(() => {
    if (!practiceCourse || !practiceList) return null;
    return {
      courseId: practiceCourse,
      title: `Practice ${PRACTICE_TITLES[practiceCourse] ?? practiceTopic(`practice-${practiceCourse}`, data.courses)}`,
      problems: practiceList.problems.filter((problem) => problem.courseId === practiceCourse),
      status: practiceList.status,
      sections: (PRACTICE_SECTIONS[practiceCourse as keyof typeof PRACTICE_SECTIONS] ?? []).map(
        (section) => section.title,
      ),
      href: pageHref("dashboard", {
        from: "learn",
        query: `?tab=practice&topic=${encodeURIComponent(practiceCourse)}`,
      }),
    };
  }, [practiceCourse, practiceList, data.courses]);
  const practiceSet = bank ?? listed;
  const openProblem = useCallback((id: string) => open({ kind: "task", id }), [open]);
  const solvedNow = submission?.passed ?? false;
  // The set's problems and how each went: read when a practice problem opens, and again after a
  // pass, so the list and arrows show it solved.
  useEffect(() => {
    if (!practiceCourse) return;
    let live = true;
    source.dashboard
      .practice()
      .then((list) => {
        if (live) setPracticeList(list);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [practiceCourse, source, solvedNow]);
  const nextProblem =
    practiceSet && practice
      ? practiceSet.problems[
          practiceSet.problems.findIndex((problem) => problem.id === practice.id) + 1
        ]
      : undefined;
  const trail = practice
    ? [
        "Practice",
        ...(practiceCourse
          ? [practiceTopic(practice.moduleId, data.courses)]
          : bank
            ? [bank.title]
            : []),
        practice.title,
      ]
    : place
      ? [place.course.title, place.module.title, place.course.titles[view?.id ?? ""] ?? ""]
      : testPlace
        ? [
            testPlace.course.title,
            testPlace.placement ? "Placement" : (testPlace.level?.title ?? "Final"),
            testPlace.test.title,
          ]
        : content.kind === "test"
          ? ["Practice", content.id.startsWith(TRY) ? "Assessment without a clock" : "Timed test"]
          : ["Witness"];
  const course = place?.course ?? testPlace?.course;
  /** A chapter to read takes the whole screen: there is nothing to code beside it. */
  const isBook = content.kind === "lesson" && content.lesson.id.endsWith("-book") && Boolean(place);
  const share = course ? courseShare(course, data.progress) : 0;
  const mode = content.kind === "task" ? "task" : "lesson";
  // Witty watches the code like a mentor beside the student: in lessons and tasks, never in tests.
  const mentor = useMentor({
    source,
    refId: content.kind === "task" || content.kind === "lesson" ? (view?.id ?? null) : null,
    enabled: (content.kind === "task" || content.kind === "lesson") && !testRunning && !quiet,
    files: editor.files,
    activeFile: cursor.file,
    cursorLine: cursor.line,
    run: coachRun,
  });

  const codeEditor = (
    <CodeArea
      panels={panels}
      key={view ? `${view.kind}:${view.id}` : "none"}
      editor={editor}
      onChange={changeEditor}
      mode={mode}
      refId={view?.id ?? null}
      task={content.kind === "task" ? content.task : null}
      source={source}
      fontSize={fontSize}
      ghost={lessonExamples}
      explain
      onPasteBlocked={mode !== "lesson" ? pasteBlocked : undefined}
      onBurst={mode !== "lesson" ? largeBlock : undefined}
      controls={codeArea}
      marks={wittyMarks}
      onRan={noteRun}
      onCursor={(file, line) => setCursor({ file, line })}
      actions={
        <>
          {mode !== "lesson" && <SaveState state={saved} />}
          {content.kind === "task" && (
            <TaskClock
              key={content.task.id}
              startAt={content.progress.seconds}
              paused={content.progress.solved}
              onTick={noteSeconds}
            />
          )}
          {content.kind === "task" && (
            <TaskControls
              task={content.task}
              flowchart={editor.flowchart}
              busy={busy}
              onHint={() => void takeHint()}
              onSubmit={() => void submit()}
              onSubmissions={() => setSubmissionsOpen(true)}
            />
          )}
          <span className="hidden @[46rem]/code:inline-flex">
            <FontPicker />
          </span>
          <ZoomButtons size={fontSize} onSize={setFontSize} />
        </>
      }
    />
  );
  const witty = (
    <WittyPanel
      key={view ? `${view.kind}:${view.id}` : "none"}
      source={source}
      refId={view?.id ?? null}
      mode={mode}
      submitted={content.kind === "task" && content.progress.submitted}
      files={editor.files}
      activeFile={cursor.file}
      cursorLine={cursor.line}
      run={coachRun}
      onEdit={applyWittyEdit}
      onUndo={undo ? undoWittyEdit : null}
      celebrate={celebrate}
      onClose={() => changeLayout({ coach: false })}
      nudge={mentor.nudge}
      onCheck={mentor.check}
    />
  );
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
        onMenu={() => {
          if (testRunning) setNotice({ text: "Finish or submit the test first.", at: Date.now() });
          else setDrawer(true);
        }}
        menuOpen={drawer}
        trail={trail}
        share={share}
        home={pageHref("home", { from: "learn" })}
        dashboard={dashboard}
        quiet={quiet}
        onQuiet={() => setQuiet((value) => !value)}
        onTour={() => setTour(true)}
        onShortcuts={() => setShortcuts(true)}
      />
      {content.kind === "task" && (submissionsOpen || submission) && (
        <Suspense fallback={null}>
          <SubmissionPage
            key={content.task.id}
            open={submissionsOpen}
            onClose={() => setSubmissionsOpen(false)}
            source={source}
            taskId={content.task.id}
            title={content.task.title}
            maxPoints={content.task.points}
            latest={submission}
            difficulty={content.task.difficulty}
            next={
              practice
                ? nextProblem
                  ? { title: nextProblem.title, onOpen: () => openProblem(nextProblem.id) }
                  : undefined
                : near.next
                  ? {
                      title: place?.course.titles[near.next.id] ?? "Next",
                      onOpen: () => near.next && open(near.next),
                    }
                  : undefined
            }
            progress={
              practice && practiceSet
                ? {
                    label: practiceSet.title,
                    done: practiceSet.problems.filter(
                      (problem) =>
                        practiceSet.status[problem.id]?.solved ||
                        (problem.id === practice.id && solvedNow),
                    ).length,
                    total: practiceSet.problems.length,
                  }
                : place
                  ? {
                      label: `${place.module.title} tasks`,
                      done: place.module.taskIds.filter(
                        (id) =>
                          data.progress.tasks[id]?.solved || (id === content.task.id && solvedNow),
                      ).length,
                      total: place.module.taskIds.length,
                    }
                  : undefined
            }
          />
        </Suspense>
      )}
      <Suspense fallback={null}>
        {practice ? (
          <PracticeDrawer
            open={drawer}
            onClose={() => setDrawer(false)}
            set={practiceSet}
            current={practice.id}
            onOpen={openProblem}
          />
        ) : (
          data.courses.length > 0 && (
            <CourseDrawer
              open={drawer}
              onClose={() => setDrawer(false)}
              workspace={data}
              current={view}
              onOpen={open}
              source={source}
            />
          )
        )}
      </Suspense>

      {content.kind === "test" ? (
        <main id="work" className="flex min-h-0 flex-1 flex-col">
          <Suspense fallback={<PanelSkeleton />}>
            {content.id.startsWith(TRY) ? (
              <PracticeRoom
                key={content.id}
                source={source}
                testId={content.id.slice(TRY.length)}
                fontSize={fontSize}
                onNotice={(text) => setNotice({ text, at: Date.now() })}
                timedHref={searchFor({ kind: "test", id: content.id.slice(TRY.length) })}
              />
            ) : (
              <TestRoom
                key={content.id}
                source={source}
                testId={content.id}
                fontSize={fontSize}
                onRunning={setTestRunning}
                onNotice={(text) => setNotice({ text, at: Date.now() })}
                placement={
                  testPlace?.placement
                    ? {
                        course: testPlace.course,
                        onFinished: () => void refresh().catch(() => undefined),
                        onContinue: () => {
                          void refresh()
                            .then((fresh) => {
                              if (fresh.next) open(fresh.next);
                              else setDrawer(true);
                            })
                            .catch(() => setDrawer(true));
                        },
                      }
                    : undefined
                }
              />
            )}
          </Suspense>
        </main>
      ) : content.kind === "lesson" && isBook && place ? (
        <main id="work" ref={reading} className="min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-8">
          <div className="mx-auto max-w-[76rem]">
            <ChapterReader
              key={content.lesson.id}
              scroller={reading}
              number={place.module.number}
              title={place.module.title}
              summary={place.module.summary}
              start={content.lesson.id}
              hindi={{ course: place.course.id, module: place.module.id }}
              crumbs={place.course.title}
              sections={[
                {
                  id: content.lesson.id,
                  title: content.lesson.title,
                  blocks: content.lesson.blocks,
                  done: data.progress.lessons.includes(content.lesson.id),
                },
              ]}
              onRead={completeLesson}
              onTry={tryCode}
              inlinePython={false}
              finish={{
                label: near.next
                  ? (place.course.titles[near.next.id] ?? "the next lesson")
                  : "the course map",
                go: () => (near.next ? open(near.next) : setDrawer(true)),
              }}
            />
          </div>
        </main>
      ) : (
        <div className="flex min-h-0 flex-1">
          <ActivityBar
            layout={layout}
            onChange={changeLayout}
            onReset={resetLayout}
            onMap={() => {
              if (testRunning)
                setNotice({ text: "Finish or submit the test first.", at: Date.now() });
              else setDrawer(true);
            }}
            mapOpen={drawer}
            mapLabel={practice ? "Practice problems" : "Course map"}
            problemLabel={practice ? "Problem" : content.kind === "task" ? "Task" : "Lesson"}
            hasFlow={hasFlow}
            onShortcuts={() => setShortcuts(true)}
            dashboard={dashboard}
          />
          <main
            id="work"
            ref={work}
            className="flex min-h-0 min-w-0 flex-1 flex-col lg:flex-row xl:bg-surface xl:p-2.5"
            style={
              {
                "--problem-w": `${layout.problemShare * 100}%`,
                "--coach-w": `${layout.coachWidth}px`,
              } as CSSProperties
            }
          >
            <div
              ref={heading}
              data-tour="lesson"
              className={`min-h-0 flex-1 overflow-y-auto overscroll-contain bg-canvas px-4 py-6 sm:px-6 lg:w-[var(--problem-w)] lg:flex-none lg:border-r lg:border-line xl:rounded-2xl xl:border ${pane === "learn" ? "block" : "hidden"} ${layout.problem ? "lg:block" : "lg:hidden"}`}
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
                  nextLabel={
                    near.next ? (place?.course.titles[near.next.id] ?? undefined) : undefined
                  }
                />
              ) : (
                <>
                  {practice && (
                    <PracticeBar
                      set={practiceSet}
                      current={practice.id}
                      onOpen={openProblem}
                      onList={() => setDrawer(true)}
                    />
                  )}

                  <ProblemTabs
                    key={content.task.id}
                    task={content.task}
                    progress={content.progress}
                    source={source}
                    onWalkthrough={openWalkthrough}
                    onSubmissions={() => setSubmissionsOpen(true)}
                    latest={submission?.runId}
                    onTry={tryCode}
                  >
                    <TaskPanel
                      task={content.task}
                      progress={content.progress}
                      visual={
                        <Suspense fallback={null}>
                          <ProblemPicture task={content.task} />
                        </Suspense>
                      }
                    >
                      <HintList hints={content.task.hintsTaken} />
                      <ThinkFirst
                        task={content.task}
                        onFlowchart={(chart) => {
                          changeEditor({ ...editor, flowchart: chart });
                          changeLayout({ flow: true });
                          // On phones the code is its own pane: show the new flowchart there.
                          setPane("code");
                        }}
                      />
                      {submission && (
                        <SubmissionCard
                          submission={submission}
                          preview={source.local}
                          onOpen={() => setSubmissionsOpen(true)}
                        />
                      )}
                      {practice && submission?.passed && nextProblem && (
                        <button
                          type="button"
                          onClick={() => openProblem(nextProblem.id)}
                          className="group mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-ink px-4 py-2 text-left text-[0.875rem] font-medium text-canvas hover:bg-ink/85"
                        >
                          Next problem: {nextProblem.title}
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
                          </svg>
                        </button>
                      )}
                      {suggestLesson && (
                        <div className="mt-5 rounded-lg border border-line bg-surface p-3 text-[0.875rem] text-muted">
                          <p className="text-ink">We suggest the lessons first.</p>
                          <p className="mt-1">
                            They teach what this task asks. You can still try the task right now.
                          </p>
                          <button
                            type="button"
                            onClick={() => open({ kind: "lesson", id: suggestLesson })}
                            className="mt-2 inline-flex min-h-9 items-center rounded-md border border-line bg-canvas px-3 font-medium text-ink transition-colors hover:border-signal"
                          >
                            Open the lesson
                          </button>
                        </div>
                      )}
                    </TaskPanel>
                  </ProblemTabs>
                </>
              )}
            </div>

            {layout.problem && (
              <div className="hidden lg:flex">
                <Splitter
                  label="Resize the lesson panel"
                  value={layout.problemShare * 100}
                  min={LIMITS.problemShare[0] * 100}
                  max={LIMITS.problemShare[1] * 100}
                  grows="right"
                  onDragStart={() => {
                    dragFrom.current = layout.problemShare;
                  }}
                  onDrag={(moved) =>
                    changeLayout({
                      problemShare:
                        dragFrom.current + moved / Math.max(1, work.current?.clientWidth ?? 1),
                    })
                  }
                  onStep={(direction) =>
                    changeLayout({ problemShare: layout.problemShare + direction * 0.02 })
                  }
                />
              </div>
            )}

            <div
              className={`min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-canvas lg:flex xl:rounded-2xl xl:border xl:border-line ${pane === "code" ? "flex" : "hidden"}`}
            >
              {codeEditor}
            </div>

            {!quiet && layout.coach && (
              <div className="hidden lg:flex">
                <Splitter
                  label="Resize Witty's panel"
                  value={layout.coachWidth}
                  min={LIMITS.coachWidth[0]}
                  max={LIMITS.coachWidth[1]}
                  grows="left"
                  onDragStart={() => {
                    dragFrom.current = layout.coachWidth;
                  }}
                  onDrag={(moved) => changeLayout({ coachWidth: dragFrom.current + moved })}
                  onStep={(direction) =>
                    changeLayout({ coachWidth: layout.coachWidth + direction * 20 })
                  }
                />
              </div>
            )}
            <div
              className={`min-h-0 flex-1 overflow-hidden bg-canvas lg:w-[var(--coach-w)] lg:flex-none lg:border-l lg:border-line xl:rounded-2xl xl:border ${quiet ? "hidden" : pane === "coach" ? "block" : "hidden"} ${!quiet && layout.coach ? "lg:block" : "lg:hidden"}`}
            >
              {witty}
            </div>
          </main>
        </div>
      )}

      {content.kind !== "test" && !quiet && !layout.coach && !isBook && (
        <button
          type="button"
          onClick={() => changeLayout({ coach: true })}
          // With the output closed, its tab bar is down here: the button stays clear of its arrow.
          className={`fixed right-5 ${layout.output ? "bottom-10" : "bottom-[5.5rem]"} z-20 hidden h-12 items-center gap-2 rounded-full bg-signal pr-5 pl-3 text-[0.9375rem] font-semibold text-on-signal shadow-lg transition-transform hover:-translate-y-0.5 lg:inline-flex`}
        >
          <WittyOrb mood="idle" size={30} />
          Ask Witty
        </button>
      )}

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

      {tour && (
        <Suspense fallback={null}>
          <Tour onDone={() => setTour(false)} />
        </Suspense>
      )}
      {offering && !tour && content.kind !== "test" && (
        <Suspense fallback={null}>
          <PlacementOffer
            offers={data.placements.filter((offer) => offer.status === "offered")}
            titles={Object.fromEntries(data.courses.map((entry) => [entry.id, entry.title]))}
            onTake={(testId) => {
              setOffering(false);
              open({ kind: "test", id: testId });
            }}
            onBeginning={async () => {
              for (const offer of data.placements.filter((entry) => entry.status === "offered"))
                await source.declinePlacement(offer.courseId);
              await refresh();
              setOffering(false);
            }}
            onClose={() => setOffering(false)}
          />
        </Suspense>
      )}
      <Suspense fallback={null}>
        <Shortcuts open={shortcuts} onClose={() => setShortcuts(false)} />
        {/* The submissions page shows the verdict itself; Witty waits until it closes. */}
        <WittyPop pop={submissionsOpen ? null : pop} onDone={clearPop} />
      </Suspense>
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-16 z-40 flex justify-center px-4 lg:bottom-6"
      >
        {notice && (
          <p
            key={notice.at}
            className="animate-fade-in rounded-xl bg-ink px-4 py-2.5 text-center text-[0.875rem] text-canvas shadow-xl"
          >
            {notice.text}
          </p>
        )}
      </div>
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
      : { files: firstFiles(content.task), flowchart: null, given: false };
  }
  return EMPTY;
}

function SaveState({ state }: { state: "idle" | "saving" | "saved" | "offline" }) {
  if (state === "idle") return null;
  return (
    <span
      aria-live="polite"
      className={`sr-only shrink-0 px-1 text-[0.75rem] @[42rem]/code:not-sr-only ${state === "offline" ? "text-signal" : "text-muted"}`}
    >
      {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : "Not saved: offline"}
    </span>
  );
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

const PRACTICE_TOPICS: Record<string, string> = Object.fromEntries(
  Object.entries(PRACTICE_META).map(([id, meta]) => [id, meta.name]),
);

/** The course a practice problem belongs to, by name, from its module id (`practice-<course>`). */
function practiceTopic(moduleId: string, courses: WorkspaceData["courses"]): string {
  const courseId = moduleId.slice("practice-".length);
  return (
    courses.find((course) => course.id === courseId)?.title ??
    PRACTICE_TOPICS[courseId] ??
    "Practice"
  );
}

/** Short names for practice set titles ("Practice SQL", not "Practice PostgreSQL"). */
const PRACTICE_TITLES: Record<string, string> = Object.fromEntries(
  Object.entries(PRACTICE_META).map(([id, meta]) => [
    id,
    id === "postgresql" ? "SQL" : meta.title.replace(/^Practice /, ""),
  ]),
);

/** What Witty says when it reacts. A few of each, so it doesn't repeat itself every time. */
const SOLVED_LINES = [
  "Solved! Every hidden test passed.",
  "That's a clean solve. On to the next?",
  "Yes! You cracked it.",
  "Brilliant. The hidden tests agree.",
];
const PASSED_LINES = [
  "All the visible tests pass. Submit when you're ready.",
  "Green across the board. Nice.",
  "Those tests pass. Try Submit for the hidden ones.",
];
const ERROR_LINES = [
  "Hmm, an error. Ask me about it, I'll explain.",
  "Something broke. The console says where.",
  "Errors are clues. Want me to read this one with you?",
];
const LESSON_LINES = [
  "Well read! That one’s in the bag.",
  "Another lesson finished.",
  "Done! Ready for the next one?",
];

function pickLine(lines: string[]): string {
  return lines[Math.floor(Math.random() * lines.length)] ?? lines[0] ?? "";
}
