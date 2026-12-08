import {
  coursePath,
  getLesson as lessonById,
  offlineCoach,
  findModule,
  getCourse,
  getLesson,
  getTask,
  nextStep,
  outlineOf,
  toPublicTask,
  type Draft,
  type Workspace,
} from "@witness/content";
import {
  flowchartProblems,
  hideDetails,
  HINT_COSTS,
  readFlowchart,
  scoreTask,
  type Files,
  type Stack,
} from "@witness/shared";
import { DEMO_STACK_KEY } from "@/features/auth/demo";
import { LearnError, type CoachMessage, type LearnSource, type SavedRun } from "./source";

/**
 * The preview's source: the bundled content, with progress in this browser. Only preview builds
 * include this file (see `sourceFor`).
 */
const PROGRESS_KEY = "witness-demo-progress";

/** The preview keeps the last few runs of each lesson or task. */
const RUNS_KEPT = 20;
const RUNS_KEY = "witness-demo-runs";

type Saved = {
  lessons: string[];
  tasks: Record<string, { points: number; solved: boolean; hintsUsed: number; failed: number }>;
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

/** The stack from this tab's questionnaire, or the one most students get. */
function stack(): Stack {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(DEMO_STACK_KEY) ?? "null");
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

const notFound = (what: string) => new LearnError("not-found", `That ${what} doesn't exist.`);

const FILE_LIMIT = 64 * 1024;
function cleanFiles(files: Files): Files {
  const clean: Files = {};
  for (const name of ["index.html", "style.css", "script.js"] as const) {
    const text = files[name];
    if (typeof text === "string") clean[name] = text.slice(0, FILE_LIMIT);
  }
  return clean;
}

export function localSource(): LearnSource {
  return {
    local: true,
    workspace() {
      const saved = load();
      const courses = coursePath(stack()).flatMap((id) => {
        const course = getCourse(id);
        return course ? [outlineOf(course)] : [];
      });
      const tasks: Workspace["progress"]["tasks"] = {};
      for (const [id, entry] of Object.entries(saved.tasks))
        tasks[id] = { points: entry.points, solved: entry.solved };
      const progress = { lessons: [...saved.lessons].sort(), tasks };
      return Promise.resolve({
        stack: stack(),
        courses,
        progress,
        next: nextStep(courses, progress),
      });
    },
    lesson(id) {
      const lesson = getLesson(id);
      const ready =
        lesson && courseModules().some((module) => module.ready && module.lessonIds.includes(id));
      return lesson && ready ? Promise.resolve(lesson) : Promise.reject(notFound("lesson"));
    },
    task(id) {
      const task = getTask(id);
      const place = task ? findModule(task.moduleId) : undefined;
      if (!task || !place?.module.ready) return Promise.reject(notFound("task"));
      const saved = load();
      const entry = saved.tasks[id];
      const draft = saved.drafts[id];
      return Promise.resolve({
        task: toPublicTask(task, entry?.hintsUsed ?? 0),
        progress: {
          failedSubmissions: entry?.failed ?? 0,
          bestPoints: entry?.points ?? 0,
          solved: entry?.solved ?? false,
          submitted: Boolean(entry?.solved) || (entry?.failed ?? 0) > 0,
          draft: draft
            ? { files: cleanFiles(draft.files), flowchart: readFlowchart(draft.flowchart) }
            : null,
        },
      });
    },
    completeLesson(id) {
      const saved = load();
      if (!saved.lessons.includes(id)) saved.lessons.push(id);
      store(saved);
      return Promise.resolve();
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
    takeHint(taskId) {
      const task = getTask(taskId);
      if (!task) return Promise.reject(notFound("task"));
      const saved = load();
      const entry = saved.tasks[taskId] ?? { points: 0, solved: false, hintsUsed: 0, failed: 0 };
      if (entry.hintsUsed >= task.hints.length) {
        return Promise.reject(new LearnError("refused", "You've taken every hint for this task."));
      }
      entry.hintsUsed += 1;
      saved.tasks[taskId] = entry;
      store(saved);
      const number = entry.hintsUsed;
      return Promise.resolve({
        hint: task.hints[number - 1] ?? "",
        number,
        hintsTaken: task.hints.slice(0, number),
        hintsLeft: task.hints.length - number,
        cost: HINT_COSTS[number - 1] ?? 0,
      });
    },
    submit(taskId, draft, browserResults) {
      const task = getTask(taskId);
      if (!task) return Promise.reject(notFound("task"));
      const saved = load();
      const entry = saved.tasks[taskId] ?? { points: 0, solved: false, hintsUsed: 0, failed: 0 };
      // No server here: the visible tests the browser ran are the grade. Hidden tests need the API.
      const results = browserResults.map((result) =>
        result.hidden ? hideDetails(result) : result,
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
      entry.solved ||= passed;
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
      return Promise.resolve({
        passed,
        results,
        score,
        flowchartProblems: problems,
        solved: entry.solved,
        bestPoints: entry.points,
        runId: id,
      });
    },
    integrity() {
      return Promise.resolve();
    },
    coach: {
      ask(question) {
        const task = getTask(question.refId);
        const lesson = lessonById(question.refId);
        const entry = load().tasks[question.refId];
        const submitted = Boolean(entry?.solved) || (entry?.failed ?? 0) > 0;
        const reply = offlineCoach(question.question, {
          mode: task ? "task" : "lesson",
          submitted,
          title: task?.title ?? lesson?.title ?? "",
          files: question.files,
          activeFile: question.activeFile,
          cursorLine: question.cursorLine,
          run: question.run,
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
        return Promise.resolve(reply);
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
    },
    saveDraft(taskId, draft) {
      const saved = load();
      saved.drafts[taskId] = { files: cleanFiles(draft.files), flowchart: draft.flowchart };
      store(saved);
      return Promise.resolve();
    },
  };
}

function courseModules() {
  return coursePath(stack()).flatMap(
    (id) => getCourse(id)?.levels.flatMap((level) => level.modules) ?? [],
  );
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
