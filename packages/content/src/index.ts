import {
  TASK_POINTS,
  type CheckResult,
  type Course,
  type Files,
  type Flowchart,
  type IntegritySummary,
  type Lesson,
  type Level,
  type ModulePace,
  type Plan,
  type Score,
  type Stack,
  type Target,
  type Task,
} from "@witness/shared";
import { htmlLessons } from "./html/lessons.js";
import { htmlTasks } from "./html/tasks.js";
import { htmlMoreLessons } from "./html/more-lessons.js";
import { htmlMoreTasks } from "./html/more-tasks.js";
import { cssLessons, cssTasks } from "./css/content.js";
import { gitLessons } from "./git/lessons.js";
import { gitMoreLessons } from "./git/more-lessons.js";
import { jsLessons, jsTasks } from "./javascript/content.js";
import { cssMoreLessons } from "./css/more-lessons.js";
import { cssMoreTasks } from "./css/more-tasks.js";
import { jsAdvancedLessons } from "./javascript/advanced-lessons.js";
import { jsAdvancedTasks } from "./javascript/advanced-tasks.js";
import { jsLevelTestTasks } from "./javascript/level-tests.js";
import { jsDomLessons } from "./javascript/dom-lessons.js";
import { jsDomTasks } from "./javascript/dom-tasks.js";
import { jsIntermediateLessons } from "./javascript/intermediate-lessons.js";
import { jsIntermediateTasks } from "./javascript/intermediate-tasks.js";
import { jsLoopLessons, jsLoopTasks } from "./javascript/loops-functions.js";
import { nodeAdvancedLessons } from "./node/advanced-lessons.js";
import { nodeAdvancedTasks } from "./node/advanced-tasks.js";
import { nodeIntermediateLessons } from "./node/intermediate-lessons.js";
import { nodeIntermediateTasks } from "./node/intermediate-tasks.js";
import { nodeLessons } from "./node/lessons.js";
import { nodeTasks } from "./node/tasks.js";
import { pgAdvancedLessons } from "./postgres/advanced-lessons.js";
import { pgAdvancedTasks } from "./postgres/advanced-tasks.js";
import { pgIntermediateLessons } from "./postgres/intermediate-lessons.js";
import { pgIntermediateTasks } from "./postgres/intermediate-tasks.js";
import { pgLessons } from "./postgres/lessons.js";
import { reactAdvancedLessons } from "./react/advanced-lessons.js";
import { reactAdvancedTasks } from "./react/advanced-tasks.js";
import { reactIntermediateLessons } from "./react/intermediate-lessons.js";
import { reactIntermediateTasks } from "./react/intermediate-tasks.js";
import { reactLessons } from "./react/lessons.js";
import { reactTasks } from "./react/tasks.js";
import { pgTasks } from "./postgres/tasks.js";
import { mongoLessons } from "./mongo/lessons.js";
import { mongoMoreLessons } from "./mongo/more-lessons.js";
import { mongoMoreTasks } from "./mongo/more-tasks.js";
import { mongoTasks } from "./mongo/tasks.js";
import { mysqlLessons } from "./mysql/lessons.js";
import { nextLessons } from "./next/lessons.js";
import { nextTasks } from "./next/tasks.js";
import { angularLessons } from "./angular/lessons.js";
import { angularTasks } from "./angular/tasks.js";
import { vueLessons } from "./vue/lessons.js";
import { vueTasks } from "./vue/tasks.js";
import { mysqlTasks } from "./mysql/tasks.js";
import { SERVER_COURSES } from "./server/courses.js";
import { SERVER_LESSONS } from "./server/lessons.js";
import { AI_LESSONS } from "./ai/generated/cards.js";
import { openAiLesson } from "./ai/open.js";
import { AI_TASKS } from "./ai/tasks.generated.js";

import { findTest as findCourseTest, getCourse } from "./outlines.js";
import { getOaTest } from "./hiring.js";
import { getPlacement, type PlacementTest, type PlacementView } from "./placement.js";

export {
  analyseSyllabus,
  coursesIn,
  isModuleId,
  matchTopic,
  moduleTitle,
  splitSyllabus,
  type SyllabusReading,
} from "./syllabus.js";
export { analyseAiSyllabus, isAiModuleId, matchAiTopic } from "./ai/syllabus.js";
export { ALL_COURSES, COURSES, coursePath, findModule, getCourse } from "./outlines.js";
import { BANK_CARDS } from "./ai/bank/cards.js";
export { AI_COURSES, AI_LESSONS, AI_TASK_CARDS } from "./ai/generated/cards.js";
export { AI_PREFIX } from "./ai/prefix.js";
export { AI_TASKS } from "./ai/tasks.generated.js";
export { OUTLINES as AI_OUTLINES } from "./ai/outlines.js";
export * from "./ai/interview.js";
export * from "./ai/role-paths.js";
export { ALONGSIDE } from "./ai/alongside.js";
export { QUESTION_COUNTS } from "./ai/generated/question-counts.js";
export { AI_TOOLS, AI_TOOL_GROUPS, aiTool, type AiTool, type AiToolGroupId } from "./ai/tools.js";
export * from "./ai/company-check.js";
export {
  isLabModuleId,
  LAB_CARDS,
  LAB_SHELVES,
  labCard,
  type LabCard,
  type LabShelfId,
  LAB_NEWER,
} from "./ai/labs/cards.js";
export { SIM_CARDS } from "./sim/generated/cards.js";
export { SIM_MODULE } from "./sim/kit.js";
export { PRACTICE_COURSES, PRACTICE_SECTIONS, type PracticeCourse } from "./practice/build.js";
export {
  getInterviewList,
  INTERVIEW,
  interviewCompanies,
  type InterviewItem,
  type InterviewList,
  type InterviewListId,
  type InterviewReport,
  type InterviewSource,
} from "./interview.js";
export {
  addDays,
  areaOf,
  ATTENDANCE_DAYS,
  ATTENDANCE_ZONE,
  attendanceFrom,
  bundlesFor,
  dayOf,
  GITHUB_NAME,
  isCourseId,
  PROFILE_LIMITS,
  TRACK_COURSES,
} from "./dashboard.js";
export type {
  ActivityDay,
  Attendance,
  Bundle,
  Catalog,
  CourseArea,
  PracticeEntry,
  PracticeList,
  PracticeStatus,
  ProfileChanges,
  ProfileDetails,
  ProfileView,
} from "./dashboard.js";
export {
  getPlacement,
  PLACEMENT_PASS,
  PLACEMENTS,
  placementOutcome,
  placementsFor,
} from "./placement.js";
export type { PlacementTest, PlacementView } from "./placement.js";
export { BOILERPLATE, EXPLAIN, explainAt, explainWord, type WordMeaning } from "./explain.js";
export {
  AGENT_ROUND_TEST,
  getHiring,
  getOaTest,
  HIRING,
  OA_TESTS,
  ROUND_PROMPTS,
  type HiringJourney,
  type HiringRound,
  type HiringRoundKind,
  type HiringSkill,
} from "./hiring.js";
export { changedLines, coachRule, mayWrite, REPO_ASSISTS, type RepoAssist } from "./coach.js";
export { offlineCoach } from "./offline-coach.js";
export { WITTY_PERSONA } from "./companion.js";
export type { CoachContext, CoachEdit, CoachMode, CoachReply, CoachRun } from "./coach.js";

/** Everything a student may see. Hidden checks and solutions are in `@witness/content/private`. */
export const LESSONS: Lesson[] = [
  ...htmlLessons,
  ...htmlMoreLessons,
  ...gitLessons,
  ...gitMoreLessons,
  ...cssLessons,
  ...cssMoreLessons,
  ...jsLessons,
  ...jsLoopLessons,
  ...jsIntermediateLessons,
  ...jsDomLessons,
  ...jsAdvancedLessons,
  ...pgLessons,
  ...mongoLessons,
  ...mongoMoreLessons,
  ...mysqlLessons,
  ...vueLessons,
  ...nextLessons,
  ...angularLessons,
  ...SERVER_LESSONS,
  ...pgIntermediateLessons,
  ...pgAdvancedLessons,
  ...reactLessons,
  ...reactIntermediateLessons,
  ...reactAdvancedLessons,
  ...nodeLessons,
  ...nodeIntermediateLessons,
  ...nodeAdvancedLessons,
  ...AI_LESSONS,
];
import { getRepoTask, REPO_TASKS } from "./repo/rounds.js";

export const TASKS: Task[] = [
  ...REPO_TASKS,
  ...htmlTasks,
  ...htmlMoreTasks,
  ...cssTasks,
  ...cssMoreTasks,
  ...jsTasks,
  ...jsLoopTasks,
  ...jsIntermediateTasks,
  ...jsDomTasks,
  ...jsAdvancedTasks,
  ...jsLevelTestTasks,
  ...pgTasks,
  ...mongoTasks,
  ...mongoMoreTasks,
  ...mysqlTasks,
  ...vueTasks,
  ...nextTasks,
  ...angularTasks,
  ...SERVER_COURSES.flatMap((course) => course.tasks),
  ...pgIntermediateTasks,
  ...pgAdvancedTasks,
  ...reactTasks,
  ...reactIntermediateTasks,
  ...reactAdvancedTasks,
  ...nodeTasks,
  ...nodeIntermediateTasks,
  ...nodeAdvancedTasks,
  ...AI_TASKS,
];

const lessonById = new Map(LESSONS.map((lesson) => [lesson.id, lesson]));
const taskById = new Map(TASKS.map((task) => [task.id, task]));

export const getLesson = (id: string): Lesson | undefined => lessonById.get(id);
/** A lesson with its text: that of an AI course is downloaded with its course. */
export const openLesson = async (id: string): Promise<Lesson | undefined> =>
  (await openAiLesson(id)) ?? getLesson(id);
const bankById = new Map(BANK_CARDS.map((card) => [card.id, card]));
export const getTask = (id: string): Task | undefined =>
  taskById.get(id) ?? (id.startsWith("r-") ? getRepoTask(id) : undefined);

/** A course as the drawer shows it: every module, and each test's size but not its questions. */
export type CourseOutline = Omit<Course, "levels" | "finalTest"> & {
  levels: (Omit<Course["levels"][number], "test"> & { test: TestSummary })[];
  finalTest: TestSummary;
  /** The titles of its lessons and practice tasks, for the course map. */
  titles: Record<string, string>;
  /** Each practice task's difficulty, for its label. */
  difficulties: Record<string, Task["difficulty"]>;
};
export type TestSummary = {
  id: string;
  title: string;
  minutes: number;
  passMark: number;
  ready: boolean;
  questions: number;
};

export const summariseTest = (test: Course["finalTest"]): TestSummary => ({
  id: test.id,
  title: test.title,
  minutes: test.minutes,
  passMark: test.passMark,
  ready: test.sets.length > 0,
  questions: test.sets[0]?.length ?? 0,
});

export const outlineOf = (course: Course): CourseOutline => ({
  id: course.id,
  title: course.title,
  summary: course.summary,
  levels: course.levels.map((level) => ({ ...level, test: summariseTest(level.test) })),
  finalTest: summariseTest(course.finalTest),
  ...itemsOf(course),
});

function itemsOf(course: Course) {
  const titles: Record<string, string> = {};
  const difficulties: Record<string, Task["difficulty"]> = {};
  for (const module of course.levels.flatMap((level) => level.modules)) {
    if (!module.ready) continue;
    for (const id of module.lessonIds) {
      const lesson = lessonById.get(id);
      if (lesson) titles[id] = lesson.title;
    }
    for (const id of module.taskIds) {
      const task = taskById.get(id) ?? bankById.get(id);
      if (task) {
        titles[id] = task.title;
        difficulties[id] = task.difficulty;
      }
    }
  }
  return { titles, difficulties };
}

/** A task as the student sees it: hints only once they've been taken (and paid for). */
export type PublicTask = Omit<Task, "hints"> & {
  points: number;
  hintsTaken: string[];
  hintsLeft: number;
};

export function toPublicTask(task: Task, hintsUsed: number): PublicTask {
  const { hints, ...rest } = task;
  const taken = Math.max(0, Math.min(hintsUsed, hints.length));
  return {
    ...rest,
    points: TASK_POINTS[task.difficulty],
    hintsTaken: hints.slice(0, taken),
    hintsLeft: hints.length - taken,
  };
}

/** What the editor keeps for a task between visits. */
/** A student's work on a task; `seconds` is the time they've worked on it so far. */
export type Draft = { files: Files; flowchart: Flowchart | null; seconds?: number };

export type TaskProgress = {
  failedSubmissions: number;
  bestPoints: number;
  solved: boolean;
  /** Submitted at least once: from then on, Witty may write code for this task. */
  submitted: boolean;
  draft: Draft | null;
  /** Seconds spent on this task so far, while the page was open and in use. */
  seconds: number;
};

/** The data science and AI/ML tracks for one student: questionnaire, plan and progress. */
export type AiTrackState = {
  /** Whether this student's role has the questionnaire (college students, for now). */
  available: boolean;
  answers: import("@witness/shared").AiDraft;
  completedAt: string | null;
  /** Built fresh from the answers, so it always follows today's rules. */
  plan: import("@witness/shared").AiPlan | null;
  progress: {
    lessons: string[];
    /** Lab modules finished, by id. */
    labs: string[];
    tasks: Record<string, AiTaskProgress>;
  };
};

/** What a student has done on one problem, for lists and charts. */
export type AiTaskProgress = {
  points: number;
  solved: boolean;
  /** When it was first solved. */
  solvedAt: string | null;
  /** Submissions so far, the one that solved it included. */
  tries: number;
  seconds: number;
  /** The student's own note. */
  note: string;
};

/** The longest note a student can keep on a problem. */
export const NOTE_LIMIT = 500;

/** What running a server-side task (Python, Java, Go, C#, MySQL) gives back for the Run button. */
export type ExecResult = {
  results: import("@witness/shared").CheckResult[];
  /** What the program printed. */
  printed: string[];
  /** The compiler's complaint, when it could not run at all. */
  problems: string[];
  /** For SQL: the rows the student's own query gave. */
  table: { columns: string[]; rows: unknown[][] } | null;
  /** For Python data tasks: the charts the code drew, as PNG data URLs. */
  figures?: string[];
};

/** What a submission came to, as the student sees it. */
export type SubmitResult = {
  passed: boolean;
  /** Visible tests in full; hidden ones say only whether they passed. */
  results: CheckResult[];
  score: Score;
  /** The rules the flowchart breaks, when one is needed. */
  flowchartProblems: string[];
  solved: boolean;
  bestPoints: number;
  runId: string;
  /** Time spent on the task, and what the browser noted while they worked. */
  seconds: number;
  integrity: IntegritySummary;
};

export type HintResult = {
  hint: string;
  number: number;
  hintsTaken: string[];
  hintsLeft: number;
  cost: number;
};

/**
 * What the student's answers set up: how they take each course (in full, fast with harder
 * problems first, or as a short check to skip), and who it's all aimed at.
 */
export type Setup = {
  level: Level;
  target: Target;
  dailyMinutes: number;
  /** By course id. */
  paces: Record<string, ModulePace>;
};

/** Reads the setup from a plan. Git goes with "Git and deployment"; each stack course with its part. */
export function setupFromPlan(plan: Plan, target: Target): Setup {
  const pace = (id: string): ModulePace => plan.modules.find((m) => m.id === id)?.pace ?? "full";
  return {
    level: plan.level,
    target,
    dailyMinutes: plan.dailyMinutes,
    paces: {
      html: pace("html"),
      git: pace("deploy"),
      css: pace("css"),
      javascript: pace("javascript"),
      [plan.stack.frontend]: pace("frontend"),
      [plan.stack.backend]: pace("backend"),
      [plan.stack.database]: pace("database"),
    },
  };
}

/** Where a student is: their courses in order, what they've done and where to pick up. */
export type Workspace = {
  stack: Stack;
  courses: CourseOutline[];
  progress: {
    lessons: string[];
    tasks: Record<string, { points: number; solved: boolean }>;
    /** Modules a placement test showed they know: skipped on the path, still open to read. */
    skipped: string[];
  };
  /** Placement tests offered from what they said they know. */
  placements: PlacementView[];
  /** How their answers set the courses up. */
  setup: Setup;
  next: { kind: "lesson" | "task"; id: string } | null;
};

/**
 * The first lesson or task not yet done, in course order. On a fast track a module starts with its
 * medium task (the lessons are there when it's needed); a course taken as a short check is left
 * to its placement test.
 */
export function nextStep(
  courses: CourseOutline[],
  progress: Workspace["progress"],
  setup?: Pick<Setup, "paces">,
): Workspace["next"] {
  const lessons = new Set(progress.lessons);
  const skipped = new Set(progress.skipped);
  const pending = (course: CourseOutline) => {
    for (const level of course.levels) {
      for (const module of level.modules) {
        if (!module.ready || skipped.has(module.id)) continue;
        if (setup?.paces[course.id] === "fast") {
          const medium = module.taskIds.find((id) => id.endsWith("-medium"));
          const taken = module.lessonIds.every((id) => lessons.has(id));
          if (medium && !taken && !progress.tasks[medium]?.solved)
            return { kind: "task" as const, id: medium };
        }
        const lesson = module.lessonIds.find((id) => !lessons.has(id));
        if (lesson) return { kind: "lesson" as const, id: lesson };
        const task = module.taskIds.find((id) => !progress.tasks[id]?.solved);
        if (task) return { kind: "task" as const, id: task };
      }
    }
    return null;
  };
  // Courses taken as a short check come last: the student passes their placement test, or comes
  // back to them once the rest is done.
  const checks = (course: CourseOutline) => setup?.paces[course.id] === "check";
  for (const course of courses.filter((entry) => !checks(entry))) {
    const found = pending(course);
    if (found) return found;
  }
  for (const course of courses.filter(checks)) {
    const found = pending(course);
    if (found) return found;
  }
  return null;
}

/**
 * A test and where it sits: a level's test, a course's final test (level null), or a placement
 * test (level null, with `placement`).
 */
export function findTest(
  testId: string,
): (NonNullable<ReturnType<typeof findCourseTest>> & { placement?: PlacementTest }) | undefined {
  const placement = getPlacement(testId);
  if (placement) {
    const course = getCourse(placement.courseId);
    return course ? { course, level: null, test: placement, placement } : undefined;
  }
  // A company's online assessment: practice problems on a clock, filed under JavaScript.
  const assessment = getOaTest(testId);
  if (assessment) {
    const course = getCourse("javascript");
    return course ? { course, level: null, test: assessment } : undefined;
  }
  return findCourseTest(testId);
}

/** A test question as the student sees it during a test: no hints. */
export type TestQuestion = Omit<PublicTask, "hintsTaken" | "hintsLeft">;

export function toTestQuestion(task: Task): TestQuestion {
  const { hints: _hints, ...rest } = task;
  return { ...rest, points: TASK_POINTS[task.difficulty] };
}

export type TestState = {
  test: TestSummary;
  /** locked: lessons first; soon: not written; ready: can start; running: under way; waiting: retake later. */
  status: "locked" | "soon" | "ready" | "running" | "waiting";
  /** When a retake opens, while waiting. */
  retakeAt: string | null;
  attempts: {
    id: string;
    passed: boolean;
    points: number;
    max: number;
    submittedAt: string;
    autoSubmitted: boolean;
  }[];
  session: TestSession | null;
};

export type TestSession = {
  id: string;
  testId: string;
  startedAt: string;
  deadlineAt: string;
  tabLeaves: number;
  questions: TestQuestion[];
  answers: Record<string, Draft>;
};

export type TestResult = {
  sessionId: string;
  testId: string;
  passed: boolean;
  points: number;
  max: number;
  passMark: number;
  autoSubmitted: boolean;
  submittedAt: string;
  /** Seconds from start to submit, and what the browser noted during the test. */
  seconds: number;
  integrity: IntegritySummary;
  /** For a placement test: whether they tested out, and the modules they skip. */
  placement: { testedOut: boolean; skippedModules: string[] } | null;
  /** The commit it was saved in, on the student's GitHub repository. */
  github?: { sha: string; url: string; repo: string } | null;
  questions: {
    taskId: string;
    title: string;
    points: number;
    max: number;
    results: CheckResult[];
    runId: string | null;
  }[];
};
export {
  getRoadmap,
  roadmapCourses,
  ROADMAPS,
  type Roadmap,
  type RoadmapLevel,
  type RoadmapStep,
} from "./roadmaps.js";
export {
  companySheets,
  resolveSheet,
  SHEETS,
  sheetsFor,
  type Sheet,
  type SheetKind,
  type SheetSection,
  type SheetSpec,
} from "./sheets.js";
export {
  getRepoRound,
  REPO_MODULE,
  REPO_ROUNDS,
  REPO_TASKS,
  allRepoTasks,
  getRepoTask,
  repoRoundOfTask,
  type RepoKind,
  type RepoQuestion,
  type RepoRound,
} from "./repo/rounds.js";
export { STACK_CARDS } from "./stack/cards.js";
export type { RepoCard } from "./repo/types.js";
export {
  checkLogic,
  LOGIC_STEPS,
  syntaxFor,
  type LogicCheck,
  type SyntaxCard,
  type SyntaxSheet,
} from "./syntax.js";
