import { EDGE, edgeCases } from "./edge-cases";
import { drawnTest, readyTest } from "./drawn-tests";
import {
  analyseSyllabus,
  findStackTest,
  stackOutlineOf,
  stackTrackCourse,
  type DeskState,
  placementOutcome,
  placementsFor,
  summariseTest,
  type PlacementView,
  toTestQuestion,
  type TestResult,
  type TestSession,
  type TestState,
  coursePath,
  setupFromPlan,
  nextStep,
  toPublicTask,
  type Draft,
  type Setup,
  type Workspace,
  attendanceFrom,
  bundlesFor,
  COURSES,
  dayOf,
  isCourseId,
  isLabModuleId,
  isModuleId,
  isPracticeId,
  type PracticeStatus,
  type ProfileView,
  NOTE_LIMIT,
} from "@witness/content";
import {
  type DeskTrackId,
  readyToRun,
  withOwn,
  PROJECTS,
  PUBLIC_PROJECT_SEED,
  generateProject,
  higherIsBetter,
  meetsTarget,
  projectById,
  projectCsv,
  readPredictions,
  scoreProject,
  type ProjectData,
  type ProjectSpec,
  buildDeskPlan,
  readDeskAnswers,
  readDeskDraft,
  type DeskDraft,
  buildPlan,
  flowchartProblems,
  followUpFor,
  scoreInterview,
  watchCode,
  hideDetails,
  HINT_COSTS,
  isFilePath,
  MAX_FILE_LENGTH,
  MAX_FILES,
  readFiles,
  readCustomRoadmap,
  readPrefs,
  customizeRoadmap,
  CUSTOM_LIMITS,
  readFlowchart,
  MAX_TASK_SECONDS,
  scoreTask,
  summariseIntegrity,
  TASK_POINTS,
  type CheckResult,
  type Files,
  type OnboardingAnswers,
  type Plan,
  type Stack,
  type Target,
  type Task,
  type WebLevel,
  type Check,
  type RunLanguage,
} from "@witness/shared";
import {
  DEMO_PLAN_KEY,
  DEMO_STACK_KEY,
  DEMO_WEB_LEVEL_KEY,
  keepDemo,
  readDemo,
  readDemoStudent,
  rememberDemoStack,
} from "@/features/auth/demo";
import type { BackendLanguage } from "../backends/engine";
import { execPython } from "../python/exec";
import type * as PracticeBank from "@witness/content/practice";
import type { judgeStatic } from "./run/compose";
import {
  LearnError,
  WALKTHROUGH_AFTER,
  type CoachMessage,
  type LearnSource,
  type RoadmapTrack,
  type SavedRun,
} from "./source";

/**
 * The preview's source: the bundled content, with progress in this browser. Only preview builds
 * include this file (see `sourceFor`).
 */
const PROGRESS_KEY = "witness-demo-progress";

/*
 * The courses' text, the AI courses and the grading are each downloaded when first needed: a page
 * that shows neither a lesson nor a task opens without them.
 */
const courseText = () => import("./course-text");
const deskCourses = () => import("./desk-courses");

/** What the browser noted while the student worked, per task (and per test session). */
const INTEGRITY_KEY = "witness-demo-integrity";

function loadIntegrity(): Record<string, string[]> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(INTEGRITY_KEY) ?? "null");
    if (value && typeof value === "object") return value as Record<string, string[]>;
  } catch {
    // Nothing saved.
  }
  return {};
}

function noteIntegrity(key: string, kind: string) {
  const all = loadIntegrity();
  all[key] = [...(all[key] ?? []), kind].slice(-200);
  try {
    localStorage.setItem(INTEGRITY_KEY, JSON.stringify(all));
  } catch {
    // Kept for this visit only.
  }
}

const integrityOf = (key: string) => summariseIntegrity(loadIntegrity()[key] ?? []);

/** One report can't add more than ten minutes to a task's time, as on the server. */
const nextSeconds = (before: number, reported: number | undefined) =>
  reported === undefined || !Number.isFinite(reported)
    ? before
    : Math.min(MAX_TASK_SECONDS, Math.max(before, Math.min(Math.floor(reported), before + 600)));

/** The preview keeps the last few runs of each lesson or task. */
const RUNS_KEPT = 20;
const RUNS_KEY = "witness-demo-runs";

type Saved = {
  lessons: string[];
  tasks: Record<
    string,
    {
      points: number;
      solved: boolean;
      hintsUsed: number;
      failed: number;
      seconds?: number;
      solvedAt?: string;
      note?: string;
    }
  >;
  drafts: Record<string, Draft>;
};

const empty = (): Saved => ({ lessons: [], tasks: {}, drafts: {} });

function load(): Saved {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? "null");
    if (!value || typeof value !== "object") return empty();
    const saved = value as Partial<Saved>;
    return {
      lessons: Array.isArray(saved.lessons)
        ? saved.lessons.filter((id) => typeof id === "string")
        : [],
      tasks: saved.tasks && typeof saved.tasks === "object" ? saved.tasks : {},
      drafts: saved.drafts && typeof saved.drafts === "object" ? saved.drafts : {},
    };
  } catch {
    return empty();
  }
}

function store(saved: Saved) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(saved));
  } catch {
    // Storage full or off: progress lasts for this visit only.
  }
}

/** The stack from the questionnaire, or the one most students get. */
function stack(): Stack {
  try {
    const value: unknown = JSON.parse(readDemo(DEMO_STACK_KEY) ?? "null");
    if (
      value &&
      typeof value === "object" &&
      "frontend" in value &&
      "backend" in value &&
      "database" in value
    ) {
      return value as Stack;
    }
  } catch {
    // No questionnaire in this tab.
  }
  return { frontend: "react", backend: "node_express", database: "postgresql" };
}

/** The plan of a first-time student aiming for the stack this tab holds, with no questionnaire. */
function firstTimePlan(): Plan {
  return buildPlan({
    intent: "learn",
    track: "full_stack",
    experience: "none",
    webLevel: webLevel() ?? "new",
    goals: ["foundations"],
    target: "not_sure",
    style: "lecture",
    daily: "min_30",
    deadline: "none",
    stackMode: "choose",
    stack: stack(),
  });
}

/** The plan the questionnaire made, if it made one. */
function savedPlan(): { plan: Plan; target: Target } | null {
  try {
    const value: unknown = JSON.parse(readDemo(DEMO_PLAN_KEY) ?? "null");
    if (value && typeof value === "object" && "plan" in value && "target" in value) {
      const found = value as { plan: Plan; target: Target };
      if (Array.isArray(found.plan.modules)) return found;
    }
  } catch {
    // No questionnaire in this tab.
  }
  return null;
}

/**
 * How the questionnaire set the courses up: the plan it got, or the plan of a first-time
 * student aiming for the most common stack when the preview is opened without one.
 */
function setup(): Setup {
  const saved = savedPlan();
  return saved
    ? setupFromPlan(saved.plan, saved.target)
    : setupFromPlan(firstTimePlan(), "not_sure");
}

/** What the questionnaire said about the web, for the placement tests it offers. */
function webLevel(): WebLevel | null {
  try {
    const value = readDemo(DEMO_WEB_LEVEL_KEY);
    if (value === "new" || value === "html_css" || value === "javascript" || value === "frameworks")
      return value;
  } catch {
    // No questionnaire in this tab.
  }
  return null;
}

const PLACEMENTS_KEY = "witness-demo-placements";
type SavedPlacement = {
  declined: boolean;
  testedOut: boolean;
  skippedModules: string[];
  score: { points: number; max: number } | null;
};

function loadPlacements(): Record<string, SavedPlacement> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(PLACEMENTS_KEY) ?? "null");
    if (value && typeof value === "object") return value as Record<string, SavedPlacement>;
  } catch {
    // Nothing saved.
  }
  return {};
}

function storePlacements(placements: Record<string, SavedPlacement>) {
  try {
    localStorage.setItem(PLACEMENTS_KEY, JSON.stringify(placements));
  } catch {
    // Kept for this visit only.
  }
}

const skippedModules = () =>
  [...new Set(Object.values(loadPlacements()).flatMap((entry) => entry.skippedModules))].sort();

function placementViews(): PlacementView[] {
  const saved = loadPlacements();
  return placementsFor(webLevel()).map((test) => {
    const entry = saved[test.courseId];
    const state = testState(test.id);
    return {
      testId: test.id,
      courseId: test.courseId,
      title: test.title,
      minutes: test.minutes,
      passMark: test.passMark,
      questions: test.sets[0]?.length ?? 0,
      status:
        state.status === "running"
          ? "running"
          : entry?.score
            ? "done"
            : entry?.declined
              ? "declined"
              : "offered",
      testedOut: entry?.testedOut ?? false,
      skippedModules: entry?.skippedModules ?? [],
      score: entry?.score ?? null,
      retakeAt: state.retakeAt,
    };
  });
}

const notFound = (what: string) => new LearnError("not-found", `That ${what} doesn't exist.`);

/** Keeps only what the API would accept: well-formed paths, text, within the limits. */
function cleanFiles(files: Files): Files {
  return (
    readFiles(files) ??
    Object.fromEntries(
      Object.entries(files)
        .filter(
          ([name, text]) =>
            isFilePath(name) && typeof text === "string" && text.length <= MAX_FILE_LENGTH,
        )
        .slice(0, MAX_FILES),
    )
  );
}

/* ------------------------------------------------------------------- Dashboard in the preview */

const ENROLLED_KEY = "witness-demo-enrolled";
const MY_ROADMAP_KEY = "witness-demo-my-roadmap";
const roadmapKey = (track: RoadmapTrack) =>
  track === "web" ? MY_ROADMAP_KEY : `${MY_ROADMAP_KEY}-${track === "ai_ml" ? "ai" : track}`;
const teaches = async (track: RoadmapTrack) =>
  track === "web" ? isModuleId : (await deskCourses()).isDeskModuleId;
const ACTIVITY_KEY = "witness-demo-activity";
const PROFILE_KEY = "witness-demo-profile";
const JOINED_KEY = "witness-demo-joined";

function readJson<T>(key: string, fallback: T, valid: (value: unknown) => boolean): T {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    if (valid(value)) return value as T;
  } catch {
    // Nothing saved, or storage is off.
  }
  return fallback;
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Kept for this visit only.
  }
}

/** Courses added from the Learn tab, in the order they were added. */
const loadEnrolled = (): string[] =>
  readJson<string[]>(ENROLLED_KEY, [], Array.isArray).filter(isCourseId);

/** What was done each day, by India's calendar, as the API counts it. */
const loadActivity = (): Record<string, number> =>
  readJson<Record<string, number>>(
    ACTIVITY_KEY,
    {},
    (value) => value !== null && typeof value === "object" && !Array.isArray(value),
  );

/** Notes one thing done today: a run, a finished lesson, a submission. */
function noteActivity() {
  const activity = loadActivity();
  const today = dayOf(new Date());
  activity[today] = (activity[today] ?? 0) + 1;
  // A year and a little more is all the calendar shows.
  const kept = Object.entries(activity)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, 400);
  writeJson(ACTIVITY_KEY, Object.fromEntries(kept));
}

function joinedAt(): string {
  try {
    const saved = localStorage.getItem(JOINED_KEY);
    if (saved && !Number.isNaN(Date.parse(saved))) return saved;
    const now = new Date().toISOString();
    localStorage.setItem(JOINED_KEY, now);
    return now;
  } catch {
    return new Date().toISOString();
  }
}

type SavedProfile = {
  name?: string;
  college?: string;
  city?: string;
  about?: string;
  github?: string;
};

function profileView(): ProfileView {
  const saved = readJson<SavedProfile>(
    PROFILE_KEY,
    {},
    (value) => value !== null && typeof value === "object" && !Array.isArray(value),
  );
  const text = (value: unknown) =>
    typeof value === "string" && value.trim() ? value.trim() : null;
  const made = savedPlan();
  return {
    name: text(saved.name) ?? (readDemoStudent()?.name || "Preview student"),
    email: "you@preview.witness",
    joinedAt: joinedAt(),
    role: "College student",
    details: {
      college: text(saved.college),
      city: text(saved.city),
      about: text(saved.about),
      github: text(saved.github),
    },
    // The plan the questionnaire made in this tab, carried here; without one, the stack alone.
    plan: made ? { ...made.plan, stack: stack() } : { ...firstTimePlan(), decided: false },
  };
}

/** The practice bank is its own chunk, loaded only when a problem or the Practice tab opens. */
let practiceBank: Promise<typeof PracticeBank> | null = null;
const loadPracticeBank = () => (practiceBank ??= import("@witness/content/practice"));

/** A task the student may open: one of a ready module, or a practice problem. */
async function openTask(id: string): Promise<Task | undefined> {
  if (id.startsWith("p-")) return (await loadPracticeBank()).getPracticeTask(id);
  // A simulation's round is downloaded with its role, only when one is opened.
  if (id.startsWith("sim-"))
    return (await (await import("@witness/content/sims")).loadSim(id))?.task ?? undefined;
  if (id.startsWith("pb-")) return (await import("@witness/content/bank")).loadBankTask(id);
  if (id.startsWith("pf-")) return (await import("@witness/content/foundry")).loadFoundryTask(id);
  if (id.startsWith("fs-"))
    return (await (await import("@witness/content/rooms")).loadRoom(id))?.task ?? undefined;
  const { findModule, getTask, REPO_MODULE } = await courseText();
  const task = getTask(id);
  if (task?.moduleId === REPO_MODULE) return task;
  const place = task ? findModule(task.moduleId) : undefined;
  return task && place?.module.ready ? task : undefined;
}

/* ------------------------------------------------- The desk: every other track */

const AI_KEY = "witness-desk";
type SavedDesk = { answers: DeskDraft; completedAt: string | null };

const deskKey = (track: DeskTrackId) => `${AI_KEY}-${track}`;

function loadDesk(track: DeskTrackId): SavedDesk {
  const none: SavedDesk = { answers: {}, completedAt: null };
  const isDesk = (value: unknown) =>
    typeof value === "object" && value !== null && "answers" in value;
  // Before each track had a plan of its own there was one, for the track it names.
  const old = readJson<SavedDesk>(AI_KEY, none, isDesk);
  const saved = readJson<SavedDesk>(
    deskKey(track),
    old.answers.track === track ? old : none,
    isDesk,
  );
  const draft = readDeskDraft(saved.answers);
  return { answers: draft.ok ? draft.draft : {}, completedAt: saved.completedAt ?? null };
}

async function deskState(track: DeskTrackId): Promise<DeskState> {
  const { DESK_LESSON_IDS, DESK_TASK_IDS } = await deskCourses();
  const saved = loadDesk(track);
  const complete = saved.completedAt ? readDeskAnswers(saved.answers) : null;
  const progress = load();
  const tasks: DeskState["progress"]["tasks"] = {};
  for (const [id, entry] of Object.entries(progress.tasks)) {
    if (DESK_TASK_IDS.has(id) || isPracticeId(id))
      tasks[id] = {
        points: entry.points,
        solved: entry.solved,
        solvedAt: entry.solved ? (entry.solvedAt ?? null) : null,
        tries: entry.failed + (entry.solved ? 1 : 0),
        seconds: entry.seconds ?? 0,
        note: entry.note ?? "",
      };
  }
  return {
    available: true,
    answers: saved.answers,
    completedAt: complete?.ok ? saved.completedAt : null,
    plan: complete?.ok ? buildDeskPlan(complete.answers) : null,
    progress: {
      lessons: progress.lessons.filter((id) => DESK_LESSON_IDS.has(id)).sort(),
      labs: progress.lessons.filter(isLabModuleId).sort(),
      tasks,
    },
  };
}

/* Projects in the preview: public-seed data, scores kept in this browser. */
const PROJECT_KEY = "witness-projects";
type SavedProjects = Record<string, { best: number; attempts: number }>;
const loadProjects = () =>
  readJson<SavedProjects>(PROJECT_KEY, {}, (value) => typeof value === "object" && value !== null);
const previewData = new Map<string, ProjectData>();
function previewProject(id: string): { spec: ProjectSpec; data: ProjectData } {
  const spec = projectById(id);
  if (!spec) throw notFound("project");
  let data = previewData.get(id);
  if (!data) {
    data = generateProject(spec, PUBLIC_PROJECT_SEED);
    previewData.set(id, data);
  }
  return { spec, data };
}

const NO_SERVER =
  "This code runs on Witness's servers, and this preview has none. Sign in to Witness to run it.";

/**
 * What only Witness's servers run: ASP.NET, MySQL, and Java programs built on Spring. Saying so is
 * honest; running Spring code in the browser's small Java would call a right answer wrong.
 */
function needServer(files: Files, language: RunLanguage) {
  const spring =
    language === "java" &&
    Object.values(files).some((text) => text?.includes("org.springframework."));
  if (spring || language === "csharp" || language === "mysql")
    throw new LearnError("refused", NO_SERVER);
}

export function localSource(): LearnSource {
  return {
    local: true,
    notebook: async () => undefined,
    async workspace() {
      // A placement test left running past its time is submitted before its state is shown.
      for (const test of placementsFor(webLevel())) await settleExpired(test.id);
      const saved = load();
      const ids = [...new Set<string>([...coursePath(stack()), ...loadEnrolled()])];
      const courses = ids.flatMap((id) => {
        const course = stackTrackCourse(id);
        return course ? [stackOutlineOf(course)] : [];
      });
      const tasks: Workspace["progress"]["tasks"] = {};
      for (const [id, entry] of Object.entries(saved.tasks))
        tasks[id] = { points: entry.points, solved: entry.solved };
      const progress = { lessons: [...saved.lessons].sort(), tasks, skipped: skippedModules() };
      return {
        stack: stack(),
        courses,
        progress,
        placements: placementViews(),
        setup: setup(),
        next: nextStep(courses, progress, setup()),
      };
    },
    declinePlacement(courseId) {
      if (!placementsFor(webLevel()).some((test) => test.courseId === courseId))
        return Promise.reject(notFound("placement test"));
      const saved = loadPlacements();
      saved[courseId] = {
        ...(saved[courseId] ?? { testedOut: false, skippedModules: [], score: null }),
        declined: true,
      };
      storePlacements(saved);
      return Promise.resolve();
    },
    async lesson(id) {
      const { ALL_COURSES, getLesson, openLesson } = await courseText();
      const lesson = getLesson(id);
      // Any course's written lesson opens, as on the server; the plan only decides what's suggested.
      const ready =
        lesson &&
        ALL_COURSES.some((course) =>
          course.levels.some((level) =>
            level.modules.some((module) => module.ready && module.lessonIds.includes(id)),
          ),
        );
      if (!ready) throw notFound("lesson");
      return (await openLesson(id)) ?? lesson;
    },
    async task(id) {
      const task = await openTask(id);
      if (!task) throw notFound("task");
      const saved = load();
      const entry = saved.tasks[id];
      const draft = saved.drafts[id];
      return {
        task: toPublicTask(task, entry?.hintsUsed ?? 0),
        progress: {
          failedSubmissions: entry?.failed ?? 0,
          bestPoints: entry?.points ?? 0,
          solved: entry?.solved ?? false,
          submitted: Boolean(entry?.solved) || (entry?.failed ?? 0) > 0,
          seconds: entry?.seconds ?? 0,
          draft: draft
            ? { files: cleanFiles(draft.files), flowchart: readFlowchart(draft.flowchart) }
            : null,
        },
      };
    },
    saveNote(taskId, note) {
      const saved = load();
      const entry = saved.tasks[taskId] ?? { points: 0, solved: false, hintsUsed: 0, failed: 0 };
      saved.tasks[taskId] = { ...entry, note: note.trim().slice(0, NOTE_LIMIT) };
      store(saved);
      return Promise.resolve();
    },
    completeLesson(id) {
      const saved = load();
      if (!saved.lessons.includes(id)) saved.lessons.push(id);
      store(saved);
      noteActivity();
      return Promise.resolve();
    },
    async exec(taskId, draft, own = []) {
      const task = await openTask(taskId);
      if (!task) throw notFound("task");
      const { files, language, shown } = readyToRun(withOwn(task, own), draft.files);
      needServer(files, language);
      if (language === "java" || language === "cpp") return execCompiled(files, shown, language);
      if (language === "go") return execInEngine(files, shown, language);
      if (language !== "python") throw new Error(NO_SERVER);
      return execPython(files, shown);
    },
    async snippet(language, files) {
      needServer(files, language);
      if (language === "python") return execPython(files, []);
      if (language === "java" || language === "cpp") return execCompiled(files, [], language);
      if (language === "go") return execInEngine(files, [], language);
      throw new Error(NO_SERVER);
    },
    recordRun(run) {
      const runs = loadRuns();
      const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      const createdAt = new Date().toISOString();
      const passed = run.results.length ? run.results.every((result) => result.passed) : null;
      const saved: SavedRun = {
        id,
        kind: "run",
        passed,
        points: null,
        createdAt,
        refId: run.refId,
        mode: run.mode,
        files: cleanFiles(run.files),
        flowchart: run.flowchart,
        results: run.results,
      };
      const others = runs.filter((entry) => entry.refId === run.refId).slice(0, RUNS_KEPT - 1);
      storeRuns([saved, ...others, ...runs.filter((entry) => entry.refId !== run.refId)]);
      noteActivity();
      return Promise.resolve({ id, createdAt });
    },
    runs(refId) {
      return Promise.resolve(
        loadRuns()
          .filter((entry) => entry.refId === refId)
          .map(({ id, kind, passed, points, createdAt }) => ({
            id,
            kind,
            passed,
            points,
            createdAt,
          })),
      );
    },
    run(id) {
      const found = loadRuns().find((entry) => entry.id === id);
      return found ? Promise.resolve(found) : Promise.reject(notFound("run"));
    },
    async walkthrough(taskId) {
      const task = await openTask(taskId);
      if (!task) throw notFound("task");
      const saved = load();
      const entry = saved.tasks[taskId] ?? { points: 0, solved: false, hintsUsed: 0, failed: 0 };
      if (!entry.solved && entry.failed < WALKTHROUGH_AFTER) {
        throw new LearnError(
          "refused",
          `Submit ${WALKTHROUGH_AFTER} honest tries first. The walkthrough opens after that, or once you solve it.`,
        );
      }
      if (!entry.solved) {
        entry.hintsUsed = task.hints.length;
        saved.tasks[taskId] = entry;
        store(saved);
      }
      return { steps: task.hints, mistakes: [], solution: {}, early: !entry.solved };
    },
    async takeHint(taskId) {
      const task = await openTask(taskId);
      if (!task) throw notFound("task");
      const saved = load();
      const entry = saved.tasks[taskId] ?? { points: 0, solved: false, hintsUsed: 0, failed: 0 };
      if (entry.hintsUsed >= task.hints.length) {
        throw new LearnError("refused", "You've taken every hint for this task.");
      }
      entry.hintsUsed += 1;
      saved.tasks[taskId] = entry;
      store(saved);
      const number = entry.hintsUsed;
      return {
        hint: task.hints[number - 1] ?? "",
        number,
        hintsTaken: task.hints.slice(0, number),
        hintsLeft: task.hints.length - number,
        cost: HINT_COSTS[number - 1] ?? 0,
      };
    },
    async submit(taskId, draft, browserResults) {
      const task = await openTask(taskId);
      if (!task) throw notFound("task");
      const saved = load();
      const entry = saved.tasks[taskId] ?? { points: 0, solved: false, hintsUsed: 0, failed: 0 };
      // No server here: the visible tests the browser ran are the grade. Hidden tests need the API.
      const further = task.solve ? await edgeCases(taskId).catch(() => []) : [];
      const ready = readyToRun(
        task.solve
          ? { ...task, solve: { ...task.solve, cases: [...task.solve.cases, ...further] } }
          : task,
        draft.files,
      );
      needServer(ready.files, ready.language);
      const graded =
        ready.language === "python"
          ? (await execPython(ready.files, ready.shown)).results
          : ready.language === "java" || ready.language === "cpp"
            ? (await execCompiled(ready.files, ready.shown, ready.language)).results
            : ready.language === "go"
              ? (await execInEngine(ready.files, ready.shown, ready.language)).results
              : browserResults;
      const results = graded.map((result) =>
        result.hidden || result.label.startsWith(EDGE) ? hideDetails(result) : result,
      );
      const passed = results.length > 0 && results.every((result) => result.passed);
      const chart = draft.flowchart;
      const problems =
        task.flowchartRequired && chart
          ? flowchartProblems(chart).map((problem) => problem.message)
          : [];
      const score = scoreTask({
        difficulty: task.difficulty,
        passed,
        flowchartRequired: task.flowchartRequired,
        flowchartValid: chart !== null && chart.nodes.length >= 3 && problems.length === 0,
        hintsUsed: entry.hintsUsed,
        failedSubmissions: entry.failed,
      });
      if (!passed && !entry.solved) entry.failed += 1;
      if (passed && !entry.solved) entry.solvedAt = new Date().toISOString();
      entry.solved ||= passed;
      entry.seconds = nextSeconds(entry.seconds ?? 0, draft.seconds);
      entry.points = Math.max(entry.points, score.points);
      saved.tasks[taskId] = entry;
      saved.drafts[taskId] = { files: cleanFiles(draft.files), flowchart: chart };
      store(saved);
      const id = `${Date.now().toString(36)}-submit`;
      const files = cleanFiles(draft.files);
      const createdAt = new Date().toISOString();
      const run: SavedRun = {
        id,
        kind: "submit",
        passed,
        points: score.points,
        createdAt,
        refId: taskId,
        mode: "task",
        files,
        flowchart: chart,
        results,
      };
      storeRuns([run, ...loadRuns()]);
      noteActivity();
      return {
        passed,
        results,
        score,
        flowchartProblems: problems,
        solved: entry.solved,
        bestPoints: entry.points,
        runId: id,
        seconds: entry.seconds ?? 0,
        integrity: integrityOf(taskId),
      };
    },
    desk: {
      state(track) {
        return deskState(track);
      },
      saveAnswers(track, draft) {
        const read = readDeskDraft({ ...draft, track });
        if (!read.ok) return Promise.reject(new LearnError("failed", read.message));
        writeJson(deskKey(track), { ...loadDesk(track), answers: read.draft });
        return Promise.resolve(read.draft);
      },
      complete(answers) {
        const read = readDeskAnswers(answers);
        if (!read.ok) return Promise.reject(new LearnError("failed", read.message));
        writeJson(deskKey(read.answers.track), {
          answers: read.answers,
          completedAt: new Date().toISOString(),
        });
        return deskState(read.answers.track);
      },
      reset(track) {
        writeJson(deskKey(track), { answers: {}, completedAt: null });
        return deskState(track);
      },
      projects() {
        const saved = loadProjects();
        return Promise.resolve(
          PROJECTS.map((spec) => {
            const mine = saved[spec.id];
            return {
              id: spec.id,
              best: mine ? mine.best : null,
              attempts: mine ? mine.attempts : 0,
              done: mine ? meetsTarget(spec, mine.best) : false,
            };
          }),
        );
      },
      projectFile(id, part) {
        const { spec, data } = previewProject(id);
        return Promise.resolve(projectCsv(spec, data, part));
      },
      submitProject(id, csv) {
        const { spec, data } = previewProject(id);
        const read = readPredictions(csv, data.test.length);
        if (!read.ok) return Promise.reject(new LearnError("failed", read.message));
        const score = scoreProject(
          spec.metric,
          data.test.map((row) => row.label),
          read.values,
        );
        const saved = loadProjects();
        const before = saved[id];
        const better = higherIsBetter(spec.metric);
        const best = before
          ? better
            ? Math.max(before.best, score)
            : Math.min(before.best, score)
          : score;
        saved[id] = { best, attempts: (before?.attempts ?? 0) + 1 };
        writeJson(PROJECT_KEY, saved);
        return Promise.resolve({
          score,
          best,
          attempts: saved[id].attempts,
          done: meetsTarget(spec, best),
          rank: 1,
        });
      },
      leaderboard(id) {
        const mine = loadProjects()[id];
        return Promise.resolve(
          mine
            ? [{ rank: 1, name: "You", best: mine.best, attempts: mine.attempts, me: true }]
            : [],
        );
      },
    },
    dashboard: {
      attendance() {
        const days = Object.entries(loadActivity()).map(([date, count]) => ({ date, count }));
        return Promise.resolve(attendanceFrom(days, dayOf(new Date())));
      },
      catalog() {
        const current = stack();
        const path = coursePath(current);
        return Promise.resolve({
          courses: COURSES.map(stackOutlineOf),
          path,
          enrolled: loadEnrolled().filter(isCourseId),
          bundles: bundlesFor(current),
        });
      },
      enrol(courseIds) {
        if (courseIds.length === 0 || !courseIds.every(isCourseId))
          return Promise.reject(notFound("course"));
        const path = new Set<string>(coursePath(stack()));
        const enrolled = loadEnrolled();
        for (const id of courseIds) if (!path.has(id) && !enrolled.includes(id)) enrolled.push(id);
        writeJson(ENROLLED_KEY, enrolled);
        return Promise.resolve(enrolled);
      },
      async practice() {
        const { PRACTICE_LIST } = await import("@witness/content/practice/list");
        const saved = load();
        const status: PracticeStatus = {};
        for (const [id, entry] of Object.entries(saved.tasks))
          if (id.startsWith("p-")) status[id] = { solved: entry.solved, points: entry.points };
        return { problems: PRACTICE_LIST, status };
      },
      profile() {
        return Promise.resolve(profileView());
      },
      saveProfile(changes) {
        const saved = readJson<SavedProfile>(PROFILE_KEY, {}, (value) => typeof value === "object");
        if (changes.name !== undefined && changes.name.trim() === "")
          return Promise.reject(new LearnError("failed", "Enter your name."));
        writeJson(PROFILE_KEY, { ...saved, ...changes });
        return Promise.resolve(profileView());
      },
      async myRoadmap(track = "web") {
        const saved = readJson<unknown>(roadmapKey(track), null, () => true);
        if (saved === null) return null;
        const read = readCustomRoadmap(saved, await teaches(track));
        return read.ok ? read.roadmap : null;
      },
      async saveMyRoadmap(roadmap, track = "web") {
        const read = readCustomRoadmap(roadmap, await teaches(track));
        if (!read.ok) throw new LearnError("failed", read.message);
        writeJson(roadmapKey(track), read.roadmap);
        return read.roadmap;
      },
      async customizeMyRoadmap({ text, title, prefs }, track = "web") {
        // The same reading and rules the API uses; the preview has no language model.
        const name = title?.trim() || undefined;
        const reading =
          track === "web"
            ? analyseSyllabus(text, stack(), name)
            : (await deskCourses()).analyseDeskSyllabus(text, name, track);
        if (reading.topics === 0 || reading.roadmap.steps.length === 0) {
          return Promise.reject(
            new LearnError(
              "failed",
              "No topics were found in that text. Add the units and topics of your syllabus.",
            ),
          );
        }
        const base = {
          ...reading.roadmap,
          steps: reading.roadmap.steps.slice(0, CUSTOM_LIMITS.steps),
        };
        const read = readPrefs(prefs, base.steps.length);
        if (!read) {
          return Promise.reject(new LearnError("failed", "Some of your answers couldn't be read."));
        }
        const roadmap = customizeRoadmap(base, read, new Date());
        const checked = readCustomRoadmap(roadmap, await teaches(track));
        if (!checked.ok) return Promise.reject(new LearnError("failed", checked.message));
        writeJson(roadmapKey(track), checked.roadmap);
        return Promise.resolve({ roadmap: checked.roadmap, polished: false });
      },
      deleteMyRoadmap(track = "web") {
        try {
          window.localStorage.removeItem(roadmapKey(track));
        } catch {
          // Storage may be off; there's nothing kept to remove then.
        }
        return Promise.resolve();
      },
      changeStack(next) {
        rememberDemoStack(next, webLevel() ?? undefined);
        try {
          const value = JSON.parse(readDemo(DEMO_PLAN_KEY) ?? "null") as {
            plan?: Plan;
            target?: Target;
            answers?: OnboardingAnswers;
          } | null;
          if (value?.plan) {
            value.plan = { ...value.plan, stack: next, decided: false };
            if (value.answers)
              value.answers = { ...value.answers, stackMode: "choose", stack: next };
            keepDemo(DEMO_PLAN_KEY, JSON.stringify(value));
          }
        } catch {
          // No questionnaire in this tab: the stack alone decides the courses.
        }
        return Promise.resolve();
      },
    },
    integrity(refId, kind) {
      // During a test the signal belongs to the test, otherwise to the task.
      const running = loadTests().sessions.find(
        (session) =>
          !loadTests().results[session.id] &&
          session.questions.some((question) => question.id === refId),
      );
      noteIntegrity(running ? `session:${running.id}` : refId, kind);
      return Promise.resolve();
    },
    contests: {
      home: async (track) => (await import("./local-contests")).localHome(track, sessionsOf),
      board: async (_, id) => (await import("./local-contests")).localBoard(id, sessionsOf),
    },
    tests: {
      async state(testId) {
        await readyTest(testId);
        await settleExpired(testId);
        return testState(testId);
      },
      async start(testId) {
        await readyTest(testId);
        const state = testState(testId);
        if (state.session) return state.session;
        if (testId.startsWith("contest-")) await contestOpen(testId);
        if (state.status === "locked")
          throw new LearnError("refused", "Finish the lessons before this test.");
        if (state.status === "waiting")
          throw new LearnError("refused", "You can retake this test a day after your last try.");
        const { test } = testOf(testId);
        const ids = test.sets[state.attempts.length % test.sets.length] ?? [];
        // A question is a course's own, or a practice problem that's downloaded when it's needed.
        const { getTask } = await courseText();
        const tasks = new Map(
          await Promise.all(
            ids.map(async (id) => [id, getTask(id) ?? (await openTask(id))] as const),
          ),
        );
        const now = new Date();
        const session: TestSession = {
          id: `${now.getTime().toString(36)}-test`,
          testId,
          startedAt: now.toISOString(),
          deadlineAt: new Date(now.getTime() + test.minutes * 60_000).toISOString(),
          tabLeaves: 0,
          questions: ids.flatMap((id) => {
            const task = tasks.get(id);
            return task ? [toTestQuestion(task)] : [];
          }),
          answers: Object.fromEntries(
            ids.map((id) => [id, { files: tasks.get(id)?.starter ?? {}, flowchart: null }]),
          ),
        };
        const tests = loadTests();
        tests.sessions.push(session);
        storeTests(tests);
        return session;
      },
      save(sessionId, taskId, draft) {
        const tests = loadTests();
        const session = tests.sessions.find((entry) => entry.id === sessionId);
        if (session && !tests.results[sessionId])
          session.answers[taskId] = { files: cleanFiles(draft.files), flowchart: draft.flowchart };
        storeTests(tests);
        return Promise.resolve();
      },
      leave(sessionId, kind) {
        const tests = loadTests();
        const session = tests.sessions.find((entry) => entry.id === sessionId);
        if (!session) return Promise.reject(notFound("test"));
        const done = tests.results[sessionId];
        if (done)
          return Promise.resolve({ leaves: session.tabLeaves, submitted: true, result: done });
        if (kind === "tab_hidden") session.tabLeaves += 1;
        storeTests(tests);
        noteIntegrity(`session:${sessionId}`, kind);
        if (session.tabLeaves >= 2) {
          const leaves = session.tabLeaves;
          return submitTest(sessionId, true).then((result) => ({
            leaves,
            submitted: true,
            result,
          }));
        }
        return Promise.resolve({ leaves: session.tabLeaves, submitted: false, result: null });
      },
      submit(sessionId) {
        return submitTest(sessionId, false);
      },
      result(sessionId) {
        const result = loadTests().results[sessionId];
        return result
          ? Promise.resolve(result)
          : Promise.reject(new LearnError("refused", "Results show once the test is submitted."));
      },
    },
    // The preview has no accounts, so nothing to connect to GitHub.
    github: {
      status: () =>
        Promise.resolve({ available: false, connected: false, login: null, repo: null }),
      connectUrl: () => "",
      chooseRepo: () =>
        Promise.reject(new LearnError("refused", "GitHub needs a Witness account.")),
      disconnect: () => Promise.resolve(),
      push: () => Promise.reject(new LearnError("refused", "GitHub needs a Witness account.")),
    },
    coach: {
      async ask(question) {
        const { getLesson, getTask, offlineCoach, repoRoundOfTask } = await courseText();
        const task = getTask(question.refId);
        const lesson = getLesson(question.refId);
        const entry = load().tasks[question.refId];
        // A test question is open to Witty only after its test, when it counts as submitted.
        const submitted =
          Boolean(entry?.solved) ||
          (entry?.failed ?? 0) > 0 ||
          Boolean(task?.moduleId.endsWith("-test"));
        const round = repoRoundOfTask(question.refId);
        const reply = offlineCoach(question.question, {
          mode: round ? "repo" : task ? "task" : "lesson",
          submitted: submitted || Boolean(round),
          ...(round ? { assist: question.assist ?? "ask", plan: round.plan } : {}),
          title: task?.title ?? lesson?.title ?? "",
          files: question.files,
          activeFile: question.activeFile,
          cursorLine: question.cursorLine,
          run: question.run,
          earlier: (loadCoach()[question.refId] ?? []).slice(-6).map((message) => ({
            role: message.role === "student" ? ("student" as const) : ("witty" as const),
            text: message.text,
          })),
        });
        const at = new Date().toISOString();
        const messages = loadCoach();
        const list = messages[question.refId] ?? [];
        list.push(
          { id: `${at}-s`, role: "student", text: question.question, at },
          { id: `${at}-w`, role: "witty", text: reply.text, at },
        );
        messages[question.refId] = list.slice(-40);
        storeCoach(messages);
        if (reply.note) {
          const notes = loadNotes();
          if (!notes.includes(reply.note)) storeNotes([...notes, reply.note].slice(-12));
        }
        return reply;
      },
      history(refId) {
        return Promise.resolve(loadCoach()[refId] ?? []);
      },
      memory() {
        return Promise.resolve(loadNotes());
      },
      forget() {
        storeNotes([]);
        return Promise.resolve();
      },
      voice() {
        return Promise.resolve({ available: false as const });
      },
      // The preview has no language model: Witty uses its built-in judgement.
      async watch(input) {
        const task = await openTask(input.refId).catch(() => undefined);
        const { getLesson, REPO_MODULE } = await courseText();
        const lesson = getLesson(input.refId);
        return watchCode({
          signal: input.signal,
          mode: lesson ? "lesson" : task?.moduleId === REPO_MODULE ? "repo" : "task",
          files: input.files,
          activeFile: input.activeFile,
          starter: task?.starter ?? {},
          idleSeconds: input.idleSeconds,
          run: input.run,
        });
      },
      interviewTurn(input) {
        return Promise.resolve({
          verdict: null,
          why: "",
          followUp: input.followUp ? null : followUpFor(input.kind, input.question, input.answer),
          coach: "",
        });
      },
      interviewReport(input) {
        return Promise.resolve(scoreInterview(input.kind, input.turns));
      },
    },
    saveDraft(taskId, draft) {
      const saved = load();
      saved.drafts[taskId] = { files: cleanFiles(draft.files), flowchart: draft.flowchart };
      const entry = saved.tasks[taskId] ?? { points: 0, solved: false, hintsUsed: 0, failed: 0 };
      entry.seconds = nextSeconds(entry.seconds ?? 0, draft.seconds);
      saved.tasks[taskId] = entry;
      store(saved);
      return Promise.resolve();
    },
  };
}

function loadRuns(): SavedRun[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(RUNS_KEY) ?? "[]");
    return Array.isArray(value)
      ? (value as SavedRun[]).filter(
          (entry) => typeof entry.id === "string" && typeof entry.refId === "string",
        )
      : [];
  } catch {
    return [];
  }
}

function storeRuns(runs: SavedRun[]) {
  try {
    localStorage.setItem(RUNS_KEY, JSON.stringify(runs.slice(0, 200)));
  } catch {
    // Full: the oldest runs are dropped next time; this one lasts for the visit.
  }
}

const COACH_KEY = "witness-demo-coach";
const NOTES_KEY = "witness-demo-notes";

function loadCoach(): Record<string, CoachMessage[]> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(COACH_KEY) ?? "{}");
    return value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, CoachMessage[]>)
      : {};
  } catch {
    return {};
  }
}

function storeCoach(messages: Record<string, CoachMessage[]>) {
  try {
    localStorage.setItem(COACH_KEY, JSON.stringify(messages));
  } catch {
    // Kept for this visit only.
  }
}

function loadNotes(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(NOTES_KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter((note): note is string => typeof note === "string")
      : [];
  } catch {
    return [];
  }
}

function storeNotes(notes: string[]) {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  } catch {
    // Kept for this visit only.
  }
}

/* ------------------------------------------------------------------------------ Tests */

const TESTS_KEY = "witness-demo-tests";
type SavedTests = { sessions: TestSession[]; results: Record<string, TestResult> };

function loadTests(): SavedTests {
  try {
    const value = JSON.parse(localStorage.getItem(TESTS_KEY) ?? "null") as SavedTests | null;
    if (
      value &&
      Array.isArray(value.sessions) &&
      value.results &&
      typeof value.results === "object"
    )
      return value;
  } catch {
    // Nothing saved.
  }
  return { sessions: [], results: {} };
}

function storeTests(tests: SavedTests) {
  try {
    localStorage.setItem(TESTS_KEY, JSON.stringify(tests));
  } catch {
    // Kept for this visit only.
  }
}

const DAY = 24 * 60 * 60 * 1000;

/** A test that's written down, or one drawn from practice (which may be taken again at once). */
function testOf(id: string) {
  const found = findStackTest(id);
  if (found) return { test: found.test, placement: found.placement, again: false };
  const test = drawnTest(id);
  if (!test) throw notFound("test");
  return { test, placement: undefined, again: true };
}

function testState(testId: string): TestState {
  const found = testOf(testId);
  const now = Date.now();
  const fresh = loadTests();
  const attempts = fresh.sessions
    .filter((session) => session.testId === testId && fresh.results[session.id])
    .map((session) => fresh.results[session.id] as TestResult)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const running =
    fresh.sessions.find((session) => session.testId === testId && !fresh.results[session.id]) ??
    null;
  // Level tests are open to everyone; a placement test only to the students it's offered to.
  const open = found.placement
    ? placementsFor(webLevel()).some((test) => test.id === testId)
    : true;
  const last = attempts[0] ? new Date(attempts[0].submittedAt).getTime() : null;
  const waiting = !found.again && last !== null && last + DAY > now;
  return {
    test: summariseTest(found.test),
    status:
      found.test.sets.length === 0
        ? "soon"
        : running
          ? "running"
          : !open
            ? "locked"
            : waiting
              ? "waiting"
              : "ready",
    retakeAt: waiting && last !== null ? new Date(last + DAY).toISOString() : null,
    attempts: attempts.map((attempt) => ({
      id: attempt.sessionId,
      passed: attempt.passed,
      points: attempt.points,
      max: attempt.max,
      submittedAt: attempt.submittedAt,
      autoSubmitted: attempt.autoSubmitted,
    })),
    session: running,
  };
}

/** C++ and Java, which the browser runs with an engine of Witness's own. */
const execCompiled = async (files: Files, checks: readonly Check[], language: "java" | "cpp") =>
  (await import("../simulate/exec-mini")).execMini(files, checks, language);

/** The server side's other languages, each with an engine of its own in the browser. */
const execInEngine = async (files: Files, checks: readonly Check[], language: BackendLanguage) =>
  (await import("../backends/engine")).execBackend(files, checks, language);

/** The kinds of check that need the student's code to run, rather than just be read. */
const RUNS_CODE = new Set(["call", "output", "scenario", "sql"]);

/**
 * Runs the code of every question that needs it (functions called, things printed) in the browser,
 * so a test scores properly here with no server. Only the visible checks exist in the browser:
 * the hidden ones stay on the server and never reach a page.
 */
async function gradeInBrowser(sessionId: string): Promise<Record<string, CheckResult[]>> {
  const session = loadTests().sessions.find((entry) => entry.id === sessionId);
  if (!session) return {};
  const graded: Record<string, CheckResult[]> = {};
  const needed: { id: string; files: Files; checks: readonly Check[]; language: RunLanguage }[] =
    [];
  for (const question of session.questions) {
    const files = session.answers[question.id]?.files ?? question.starter;
    const { shown: checks, language, ...ready } = readyToRun(question, files);
    if (language === "java" || language === "cpp")
      graded[question.id] = await execCompiled(ready.files, checks, language).then(
        (done) => done.results,
        () => checks.map(({ label }) => ({ label, passed: false, got: "It could not run" })),
      );
    else if (language === "go")
      graded[question.id] = await execInEngine(ready.files, checks, language).then(
        (done) => done.results,
        () => checks.map(({ label }) => ({ label, passed: false, got: "It could not run" })),
      );
    else if (language === "python")
      graded[question.id] = await execPython(ready.files, checks).then(
        (done) => done.results,
        () => checks.map(({ label }) => ({ label, passed: false, got: "It could not run" })),
      );
    else if (checks.some((check) => RUNS_CODE.has(check.kind)))
      needed.push({ id: question.id, files: ready.files, checks, language });
  }
  if (needed.length === 0) return graded;
  try {
    const { gradeHeadless } = await import("./run/headless");
    const rows = await gradeHeadless(needed);
    needed.forEach(({ id }, index) => {
      graded[id] = rows[index] ?? [];
    });
  } catch {
    // The hidden runner didn't start: those questions are marked as not run.
  }
  return graded;
}

/** A test left running past its time is submitted as it was, graded properly. */
async function settleExpired(testId: string): Promise<void> {
  const now = Date.now();
  const tests = loadTests();
  for (const session of tests.sessions) {
    if (
      session.testId === testId &&
      !tests.results[session.id] &&
      new Date(session.deadlineAt).getTime() + 30_000 < now
    )
      await submitTest(session.id, true);
  }
}

/** Submits a test: graded in the browser first where its questions need the code to run. */
async function submitTest(sessionId: string, auto: boolean): Promise<TestResult> {
  const done = loadTests().results[sessionId];
  if (done) return done;
  noteActivity();
  const [graded, { judgeStatic: judge }] = await Promise.all([
    gradeInBrowser(sessionId),
    import("./run/compose"),
  ]);
  return finishTest(sessionId, auto, graded, judge);
}

/** Grades a test in the preview: pages are read as the server would; hidden tests need the server. */
function finishTest(
  sessionId: string,
  auto: boolean,
  graded: Record<string, CheckResult[]>,
  judge: typeof judgeStatic,
): TestResult {
  const tests = loadTests();
  const session = tests.sessions.find((entry) => entry.id === sessionId);
  if (!session) throw notFound("test");
  const found = testOf(session.testId);
  const now = new Date().toISOString();
  const runs = loadRuns();
  const questions = session.questions.map((question) => {
    const answer = session.answers[question.id] ?? { files: question.starter, flowchart: null };
    const results: CheckResult[] =
      graded[question.id] ??
      question.visibleChecks.map((check) =>
        RUNS_CODE.has(check.kind)
          ? { label: check.label, passed: false, got: "Needs the code to run" }
          : judge(check, answer.files),
      );
    const max = TASK_POINTS[question.difficulty];
    const points = Math.round(
      (max * results.filter((result) => result.passed).length) / Math.max(1, results.length),
    );
    const runId = `${sessionId}-${question.id}`;
    runs.unshift({
      id: runId,
      kind: "submit",
      passed: points === max,
      points,
      createdAt: now,
      refId: question.id,
      mode: "test",
      files: answer.files,
      flowchart: answer.flowchart,
      results,
    });
    return {
      taskId: question.id,
      title: question.title,
      points,
      max,
      results,
      runId,
      tags: question.tags ?? [],
    };
  });
  storeRuns(runs);
  const points = questions.reduce((sum, question) => sum + question.points, 0);
  const max = questions.reduce((sum, question) => sum + question.max, 0);
  const outcome = found.placement ? placementOutcome(found.placement, questions) : null;
  if (found.placement && outcome) {
    const placements = loadPlacements();
    const before = placements[found.placement.courseId];
    // A retake only ever skips more.
    if (!before || before.skippedModules.length <= outcome.skippedModules.length)
      placements[found.placement.courseId] = {
        declined: false,
        testedOut: outcome.testedOut,
        skippedModules: outcome.skippedModules,
        score: { points, max },
      };
    storePlacements(placements);
  }
  const result: TestResult = {
    sessionId,
    testId: session.testId,
    passed: max > 0 && (points / max) * 100 >= found.test.passMark,
    points,
    max,
    passMark: found.test.passMark,
    autoSubmitted: auto,
    submittedAt: now,
    seconds: Math.max(0, Math.round((Date.parse(now) - Date.parse(session.startedAt)) / 1000)),
    integrity: integrityOf(`session:${sessionId}`),
    placement: outcome
      ? { testedOut: outcome.testedOut, skippedModules: outcome.skippedModules }
      : null,
    questions,
  };
  const latest = loadTests();
  latest.results[sessionId] = result;
  storeTests(latest);
  return result;
}

/** The finished attempts at a test, the first one first. */
function sessionsOf(testId: string) {
  const { sessions, results } = loadTests();
  return sessions
    .filter((session) => session.testId === testId)
    .flatMap((session) => {
      const result = results[session.id];
      return result ? [{ startedAt: session.startedAt, result }] : [];
    });
}

async function contestOpen(id: string) {
  const { contestById, phaseOf } = await import("@witness/content/contests");
  const contest = contestById(id);
  if (contest && phaseOf(contest, new Date()) === "upcoming")
    throw new LearnError("refused", `${contest.title} hasn't opened yet.`);
}
