import {
  coursePath,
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
import { readFlowchart, type Files, type Stack } from "@witness/shared";
import { DEMO_STACK_KEY } from "@/features/auth/demo";
import { LearnError, type LearnSource } from "./source";

/**
 * The preview's source: the bundled content, with progress in this browser. Only preview builds
 * include this file (see `sourceFor`).
 */
const PROGRESS_KEY = "witness-demo-progress";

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
