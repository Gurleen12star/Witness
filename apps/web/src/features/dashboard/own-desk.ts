import {
  analyseAiSyllabus,
  analyseSyllabus,
  type AiTrackState,
  type SyllabusReading,
} from "@witness/content";
import type { CustomRoadmap, Module } from "@witness/shared";
import type { CustomizeRequest } from "@/features/workspace/source";
import type { DashboardData } from "./DashboardPage";
import { hrefFor, inWorkspace, lessonHref, taskHref, type Route } from "./model";

export type OwnCourse = { id: string; title: string; levels: { modules: Module[] }[] };

/** One module of a track, with its course: what a step of the student's own roadmap is made of. */
export type ModuleInfo = {
  id: string;
  title: string;
  course: OwnCourse;
  ready: boolean;
  lessonIds: string[];
  taskIds: string[];
};

/** What the "own roadmap" pages need from the track they're on; both tracks have one. */
export type OwnDesk = {
  courses: OwnCourse[];
  progress: {
    lessons: readonly string[];
    tasks: Readonly<Record<string, { solved: boolean } | undefined>>;
  };
  /** The student's own roadmap, when they've made one. */
  mine: CustomRoadmap | null;
  /** Opens one of the pages in own-routes, or the list of roadmaps with null. */
  go: (page: string | null) => void;
  /** Goes to the module's next lesson or task. */
  open: (module: ModuleInfo) => Promise<void>;
  save: (roadmap: CustomRoadmap) => Promise<void>;
  customize: (request: CustomizeRequest) => Promise<{ roadmap: CustomRoadmap; polished: boolean }>;
  remove: () => Promise<void>;
  /** Reads a syllabus against this track's modules. */
  read: (text: string, title: string | undefined) => SyllabusReading;
  /** What the empty boxes suggest. */
  examples: { name: string; syllabus: string };
};

/** The next thing to do in a module: its first lesson not done, then its first task not solved. */
export function nextIn(module: ModuleInfo, progress: OwnDesk["progress"]) {
  const lesson = module.lessonIds.find((id) => !progress.lessons.includes(id));
  if (lesson) return { kind: "lesson" as const, id: lesson };
  const task = module.taskIds.find((id) => !progress.tasks[id]?.solved);
  if (task) return { kind: "task" as const, id: task };
  return { kind: "lesson" as const, id: module.lessonIds[0] ?? "" };
}

/** The own-roadmap pages on the full stack track. */
export function fullStackDesk(
  data: DashboardData,
  onNavigate: (route: Route) => void,
  actions: Pick<OwnDesk, "save" | "customize" | "remove"> & {
    enrol: (courseIds: string[]) => Promise<void>;
  },
): OwnDesk {
  const progress = data.workspace.progress;
  return {
    courses: data.catalog.courses,
    progress,
    mine: data.myRoadmap,
    go: (roadmap) => onNavigate({ tab: "roadmaps", course: null, practiceCourse: null, roadmap }),
    open: async (module) => {
      if (!inWorkspace(data.catalog, module.course.id as Parameters<typeof inWorkspace>[1]))
        await actions.enrol([module.course.id]);
      const next = nextIn(module, progress);
      const started = module.lessonIds.some((id) => !progress.lessons.includes(id));
      window.location.assign(
        next.kind === "task"
          ? taskHref(next.id)
          : started
            ? lessonHref(next.id)
            : hrefFor({ kind: "lesson", id: next.id }),
      );
    },
    save: actions.save,
    customize: actions.customize,
    remove: actions.remove,
    read: (text, title) => analyseSyllabus(text, data.workspace.stack, title),
    examples: {
      name: "For example: Web Technologies, semester 5",
      syllabus:
        "Unit 1: HTML5, semantic tags, forms; CSS box model, flexbox\nUnit 2: JavaScript loops, functions, DOM, events\nExperiment 3: REST API with Express and MongoDB",
    },
  };
}

/** The own-roadmap pages on the data and AI tracks. */
export function aiDesk(
  state: AiTrackState,
  courses: OwnCourse[],
  mine: CustomRoadmap | null,
  actions: Pick<OwnDesk, "go" | "open" | "save" | "customize" | "remove">,
): OwnDesk {
  return {
    courses,
    progress: { lessons: state.progress.lessons, tasks: state.progress.tasks },
    mine,
    ...actions,
    read: analyseAiSyllabus,
    examples: {
      name: "For example: Machine Learning Lab, semester 6",
      syllabus:
        "Unit 1: Linear regression, gradient descent, logistic regression\nUnit 2: Decision trees, random forest, SVM, naive Bayes\nExperiment 3: Train a CNN in PyTorch",
    },
  };
}
