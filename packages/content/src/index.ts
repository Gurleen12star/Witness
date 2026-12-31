import {
  type CheckResult,
  type Files,
  type Flowchart,
  type IntegritySummary,
  type Lesson,
  type Level,
  type ModulePace,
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
import { DESK_LESSONS } from "./desk/generated/cards.js";
import { openDeskLesson } from "./desk/open.js";
import {
  openStackChapter,
  STACK_CHAPTER_LESSONS,
  withMinutes,
  withStackMore,
} from "./chapters/index.js";
import { DESK_TASKS } from "./desk/tasks.generated.js";

import { ALL_COURSES } from "./all-courses.js";
import {
  findStackTest,
  outlinesFrom,
  type CourseOutline,
  type TestQuestion,
  type TestSummary,
} from "./outline.js";
import { findTestIn } from "./tests.js";
import type { PlacementView } from "./placement.js";

export {
  analyseSyllabus,
  coursesIn,
  isModuleId,
  matchTopic,
  moduleTitle,
  splitSyllabus,
  type SyllabusReading,
} from "./syllabus.js";
export { analyseDeskSyllabus, isDeskModuleId, matchDeskTopic } from "./desk/syllabus.js";
export { ALL_COURSES, findModule, getCourse } from "./all-courses.js";
export { COURSES, coursePath, stackTrackCourse } from "./outlines.js";
export {
  findStackTest,
  nextStep,
  setupFromPlan,
  stackOutlineOf,
  summariseTest,
  toPublicTask,
  toTestQuestion,
  type CourseOutline,
  type PublicTask,
  type TestQuestion,
  type TestSummary,
} from "./outline.js";
export { deskOutlineOf } from "./desk/outline.js";
import { BANK_CARDS } from "./desk/bank/cards.js";
export { DESK_COURSES, DESK_LESSONS, DESK_TASK_CARDS } from "./desk/generated/cards.js";
export { DESK_PREFIX, isPracticeId } from "./desk/prefix.js";
export { DESK_TASKS } from "./desk/tasks.generated.js";
export { OUTLINES as DESK_OUTLINES } from "./desk/outlines.js";
export * from "./desk/interview.js";
export * from "./desk/role-paths.js";
export { ALONGSIDE } from "./desk/alongside.js";
export { QUESTION_COUNTS } from "./desk/generated/question-counts.js";
export {
  DESK_TOOLS,
  DESK_TOOL_GROUPS,
  aiTool,
  type DeskTool,
  type DeskToolGroupId,
} from "./desk/tools.js";
export * from "./desk/company-check.js";
export {
  isLabModuleId,
  LAB_CARDS,
  LAB_SHELVES,
  labCard,
  type LabCard,
  type LabShelfId,
  LAB_NEWER,
} from "./desk/labs/cards.js";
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
  ...STACK_CHAPTER_LESSONS,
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
  ...DESK_LESSONS,
].map(withMinutes);
import { DESK_TASK_CARDS } from "./desk/generated/cards.js";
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
  ...DESK_TASKS,
];

const lessonById = new Map(LESSONS.map((lesson) => [lesson.id, lesson]));
const taskById = new Map(TASKS.map((task) => [task.id, task]));

export const getLesson = (id: string): Lesson | undefined => lessonById.get(id);
/** A lesson with its text: that of an AI course is downloaded with its course. */
export const openLesson = async (id: string): Promise<Lesson | undefined> =>
  (await openStackChapter(id)) ?? (await openDeskLesson(id)) ?? withStackMore(getLesson(id));
// Bank and foundry problems that a module has as its tasks: named here, opened elsewhere.
const cardById = new Map(
  [...DESK_TASK_CARDS, ...BANK_CARDS].map((card) => [card.id, card] as const),
);
export const getTask = (id: string): Task | undefined =>
  taskById.get(id) ?? (id.startsWith("r-") ? getRepoTask(id) : undefined);

/** A course of any track as the drawer shows it. */
export const outlineOf = outlinesFrom(
  (id) => lessonById.get(id) ?? taskById.get(id) ?? cardById.get(id),
);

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
export type DeskState = {
  /** Whether this student's role has the questionnaire (college students, for now). */
  available: boolean;
  answers: import("@witness/shared").DeskDraft;
  completedAt: string | null;
  /** Built fresh from the answers, so it always follows today's rules. */
  plan: import("@witness/shared").DeskPlan | null;
  progress: {
    lessons: string[];
    /** Lab modules finished, by id. */
    labs: string[];
    tasks: Record<string, DeskTaskProgress>;
  };
};

/** What a student has done on one problem, for lists and charts. */
export type DeskTaskProgress = {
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

/** A test of any track, and where it sits: see `findStackTest`. */
export const findTest = (testId: string): ReturnType<typeof findStackTest> =>
  findStackTest(testId) ?? findTestIn(ALL_COURSES, testId);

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
    /** The skills the question tests, for the report. */
    tags?: string[];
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
export * from "./desk/companies.js";
