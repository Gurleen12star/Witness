import type { DeskTrackId } from "./desk/tracks.js";
import { isOption, labelOf, type Option } from "./profile.js";

/**
 * The questionnaire a college student answers after signing up, and the plan built from it.
 *
 * The website shows these questions and the API stores the answers, both from this file. Every
 * id is stored: add options freely, but never rename or remove one. A change to what a question
 * means is a new ONBOARDING_VERSION, so old answers can be read the way they were given.
 */
export const ONBOARDING_VERSION = 1;

/** An option with a line under it, and whether it can be chosen yet. */
export type Choice<Id extends string> = Option<Id> & {
  readonly description: string;
  /** Shown but not choosable until it's built. */
  readonly soon?: boolean;
  /** A track with its own questionnaire and pages: choosing it goes there, so it's never saved here. */
  readonly desk?: DeskTrackId;
};

/* ------------------------------------------------------------------------ Intent and track */

export const COLLEGE_INTENTS = [
  {
    id: "learn",
    label: "Start learning",
    description: "Learn a track from the first lecture, writing every line yourself.",
  },
  {
    id: "practicals",
    label: "Lab practicals and viva",
    description: "Write each practical yourself and be ready for every viva question.",
    soon: true,
  },
  {
    id: "exams",
    label: "College written exams",
    description: "Revise theory and past papers for your semester exams.",
    soon: true,
  },
  {
    id: "placements",
    label: "Interview prep, internships and placements",
    description: "DSA, mock interviews and the companies you're aiming for.",
    soon: true,
  },
  {
    id: "projects",
    label: "Build projects",
    description: "Make real things for your resume, one step at a time.",
    soon: true,
  },
] as const satisfies readonly Choice<string>[];

export const LEARNING_TRACKS = [
  {
    id: "full_stack",
    label: "Full stack web development",
    description: "Front end and back end: HTML, CSS, JavaScript, React and a server.",
  },
  {
    id: "ai_ml",
    label: "AI and machine learning",
    description: "Maths to deep learning, LLMs, agents and MLOps, in real Python.",
    desk: "ai_ml",
  },
  {
    id: "data_analytics",
    label: "Data science and analytics",
    description: "Excel, SQL, Power BI, statistics and prediction, from your first formula.",
    desk: "data_science",
  },
  {
    id: "dsa",
    label: "DSA for coding rounds",
    description: "Every data structure and pattern, with sheets by role and by company.",
    desk: "dsa",
  },
  {
    // The id is older than the name: this track began as system design alone.
    id: "system_design",
    label: "Fundamentals",
    description: "Operating systems, OOP, networks, DBMS and system design.",
    desk: "fundamentals",
  },
  {
    id: "hft",
    label: "High-frequency trading",
    description: "Markets, probability, quant research, C++ and low latency.",
    desk: "hft",
  },
] as const satisfies readonly Choice<string>[];

export type Intent = (typeof COLLEGE_INTENTS)[number]["id"];
export type LearningTrack = (typeof LEARNING_TRACKS)[number]["id"];

/* ----------------------------------------------------------- Learn: full stack questions */

export const EXPERIENCE = [
  { id: "none", label: "None yet", description: "I've never written a program." },
  {
    id: "copied",
    label: "I've copied and run code",
    description: "From a lab manual, YouTube or ChatGPT, without writing it myself.",
  },
  {
    id: "basics",
    label: "I know the basics",
    description: "Variables, loops and functions in some language.",
  },
  { id: "built", label: "I've built things", description: "Programs or small projects of my own." },
] as const satisfies readonly Choice<string>[];

export const WEB_LEVELS = [
  { id: "new", label: "New to it", description: "I haven't made a web page yet." },
  { id: "html_css", label: "HTML and CSS", description: "I can make a simple page and style it." },
  {
    id: "javascript",
    label: "Some JavaScript",
    description: "My pages respond to clicks and forms.",
  },
  {
    id: "frameworks",
    label: "React or a back end",
    description: "I've used a framework or built an API.",
  },
] as const satisfies readonly Choice<string>[];

export const GOALS = [
  {
    id: "foundations",
    label: "Understand it properly",
    description: "Know why things work, not just that they do.",
  },
  { id: "internship", label: "Land an internship", description: "Be ready for your first role." },
  { id: "placement", label: "Get placed", description: "Crack campus or off-campus hiring." },
  {
    id: "own_project",
    label: "Build my own app",
    description: "Turn an idea, or a startup, into something real.",
  },
  { id: "freelance", label: "Freelance and earn", description: "Build websites for clients." },
] as const satisfies readonly Choice<string>[];

/** At most this many goals, so the plan has a clear direction. */
export const MAX_GOALS = 2;

export const TARGETS = [
  {
    id: "product",
    label: "Product companies",
    description: "Such as Google, Microsoft, Flipkart or Atlassian.",
  },
  {
    id: "service",
    label: "Service companies",
    description: "Such as TCS, Infosys, Wipro or Accenture.",
  },
  { id: "startups", label: "Startups", description: "Small teams that ship fast." },
  { id: "not_sure", label: "Not sure yet", description: "We'll keep your options open." },
] as const satisfies readonly Choice<string>[];

export const STYLES = [
  {
    id: "lecture",
    label: "Lecture first",
    description: "A clear explanation with examples, then practice.",
  },
  {
    id: "code",
    label: "Code first",
    description: "Write code from the first minute and learn by doing.",
  },
  {
    id: "project",
    label: "Project based",
    description: "Build one real app, learning each piece when it's needed.",
  },
  {
    id: "logic_first",
    label: "Logic first",
    description: "Work out the steps in plain words, then turn them into code.",
  },
  {
    id: "syntax_first",
    label: "Syntax first",
    description: "Learn how each piece of code is written before solving with it.",
  },
] as const satisfies readonly Choice<string>[];

export const DAILY_TARGETS = [
  { id: "min_15", label: "15 minutes", description: "A steady start." },
  { id: "min_30", label: "30 minutes", description: "Recommended for most students." },
  { id: "min_60", label: "1 hour", description: "Serious progress every week." },
  { id: "min_120", label: "2 hours or more", description: "Full speed." },
] as const satisfies readonly Choice<string>[];

export const DEADLINES = [
  { id: "weeks_6", label: "In 6 weeks", description: "An internship or interview is coming up." },
  { id: "months_3", label: "In 3 months", description: "About one semester." },
  { id: "months_6", label: "In 6 months", description: "Before placement season." },
  { id: "none", label: "No deadline", description: "At my own pace." },
] as const satisfies readonly Choice<string>[];

export const STACK_MODES = [
  {
    id: "decide",
    label: "Decide for me",
    description: "Witness picks the stack that fits your goals and target companies.",
  },
  {
    id: "choose",
    label: "I'll choose",
    description: "Pick your front end, back end and database.",
  },
] as const satisfies readonly Choice<string>[];

export const FRONTENDS = [
  { id: "react", label: "React", description: "The most asked-for front end in job listings." },
  {
    id: "nextjs",
    label: "Next.js (React)",
    description: "React with routing and a server built in; what startups ship with.",
  },
  { id: "angular", label: "Angular", description: "Common in large companies and service firms." },
  { id: "vue", label: "Vue", description: "Gentle to learn, popular with startups." },
] as const satisfies readonly Choice<string>[];

export const BACKENDS = [
  {
    id: "node_express",
    label: "Node.js and Express",
    description: "JavaScript on the server too.",
  },
  {
    id: "spring_boot",
    label: "Java and Spring Boot",
    description: "The standard in many large firms.",
  },
  {
    id: "django",
    label: "Python and Django",
    description: "Batteries included, quick to build with.",
  },
  {
    id: "fastapi",
    label: "Python and FastAPI",
    description: "Small, fast APIs; popular for AI products.",
  },
  {
    id: "aspnet",
    label: "C# and ASP.NET Core",
    description: "Microsoft's stack; common in banks and enterprises.",
  },
  { id: "go", label: "Go", description: "Simple, very fast servers; loved by product teams." },
] as const satisfies readonly Choice<string>[];

export const DATABASES = [
  { id: "mongodb", label: "MongoDB", description: "Documents, flexible and quick to start." },
  {
    id: "postgresql",
    label: "PostgreSQL",
    description: "Relational and powerful; used everywhere.",
  },
  { id: "mysql", label: "MySQL", description: "Relational; common in service companies." },
] as const satisfies readonly Choice<string>[];

/** How the roadmap is made: from the answers, from the college syllabus, or by hand. */
export const ROADMAP_SOURCES = [
  {
    id: "plan",
    label: "Plan it from my answers",
    description: "Witness builds your roadmap from everything you've told it.",
  },
  {
    id: "syllabus",
    label: "Follow my college syllabus",
    description: "Upload your course or lab syllabus; Witness matches every unit to its lessons.",
  },
  {
    id: "manual",
    label: "I'll build it myself",
    description: "Pick the topics and their order yourself.",
  },
] as const satisfies readonly Choice<string>[];

export type RoadmapSource = (typeof ROADMAP_SOURCES)[number]["id"];

export type Experience = (typeof EXPERIENCE)[number]["id"];
export type WebLevel = (typeof WEB_LEVELS)[number]["id"];
export type Goal = (typeof GOALS)[number]["id"];
export type Target = (typeof TARGETS)[number]["id"];
export type Style = (typeof STYLES)[number]["id"];
export type DailyTarget = (typeof DAILY_TARGETS)[number]["id"];
export type Deadline = (typeof DEADLINES)[number]["id"];
export type Frontend = (typeof FRONTENDS)[number]["id"];
export type Backend = (typeof BACKENDS)[number]["id"];
export type Database = (typeof DATABASES)[number]["id"];

export type Stack = { frontend: Frontend; backend: Backend; database: Database };

/** A complete questionnaire. Only "learn" in "full stack" exists so far. */
export type OnboardingAnswers = {
  intent: "learn";
  track: "full_stack";
  experience: Experience;
  webLevel: WebLevel;
  goals: Goal[];
  target: Target;
  style: Style;
  daily: DailyTarget;
  deadline: Deadline;
  stackMode: "decide" | "choose";
  /** Only when stackMode is "choose". */
  stack?: Stack;
  /** How the student wants their roadmap made; added later, so older answers have none. */
  roadmap?: RoadmapSource;
};

/** Answers so far, as the student goes; any of them may be missing. */
export type OnboardingDraft = Partial<Omit<OnboardingAnswers, "intent" | "track" | "stack">> & {
  intent?: Intent;
  track?: LearningTrack;
  stack?: Partial<Stack>;
};

export type OnboardingField = keyof OnboardingAnswers | "frontend" | "backend" | "database";

/* ------------------------------------------------------------------------------ Checking */

type Problem = { field: OnboardingField; message: string };

const isArrayOf = <Id extends string>(
  options: readonly Option<Id>[],
  value: unknown,
): value is Id[] => Array.isArray(value) && value.every((item) => isOption(options, item));

const available = <Id extends string>(options: readonly Choice<Id>[], id: unknown): id is Id =>
  isOption(options, id) &&
  !options.some((option) => option.id === id && (option.soon || option.desk));

/**
 * Checks a draft as it's saved: every answer given must be a real option (and one that's open),
 * but answers may be missing. Returns the cleaned draft, or the first problem.
 */
export function readDraft(
  input: unknown,
): { ok: true; draft: OnboardingDraft } | ({ ok: false } & Problem) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, field: "intent", message: "Answers must be an object." };
  }
  const value = input as Record<string, unknown>;
  const draft: OnboardingDraft = {};
  const single = <Id extends string, K extends keyof OnboardingDraft>(
    key: K & string,
    options: readonly Choice<Id>[],
    openOnly = false,
  ): Problem | null => {
    if (value[key] === undefined || value[key] === null) return null;
    const ok = openOnly ? available(options, value[key]) : isOption(options, value[key]);
    if (!ok)
      return { field: key as OnboardingField, message: `Choose one of the options for ${key}.` };
    (draft as Record<string, unknown>)[key] = value[key];
    return null;
  };
  const problem =
    single("intent", COLLEGE_INTENTS, true) ??
    single("track", LEARNING_TRACKS, true) ??
    single("experience", EXPERIENCE) ??
    single("webLevel", WEB_LEVELS) ??
    single("target", TARGETS) ??
    single("style", STYLES) ??
    single("daily", DAILY_TARGETS) ??
    single("deadline", DEADLINES) ??
    single("stackMode", STACK_MODES) ??
    single("roadmap", ROADMAP_SOURCES);
  if (problem) return { ok: false, ...problem };

  if (value.goals !== undefined && value.goals !== null) {
    if (!isArrayOf(GOALS, value.goals) || new Set(value.goals).size !== value.goals.length) {
      return { ok: false, field: "goals", message: "Choose goals from the list." };
    }
    if (value.goals.length > MAX_GOALS) {
      return { ok: false, field: "goals", message: `Choose up to ${MAX_GOALS} goals.` };
    }
    draft.goals = value.goals;
  }

  if (value.stack !== undefined && value.stack !== null) {
    if (typeof value.stack !== "object" || Array.isArray(value.stack)) {
      return { ok: false, field: "stack", message: "Choose your stack from the options." };
    }
    const stack = value.stack as Record<string, unknown>;
    const picked: Partial<Stack> = {};
    for (const [key, options] of [
      ["frontend", FRONTENDS],
      ["backend", BACKENDS],
      ["database", DATABASES],
    ] as const) {
      if (stack[key] === undefined || stack[key] === null) continue;
      if (!isOption<string>(options, stack[key])) {
        return { ok: false, field: key, message: `Choose a ${key} from the options.` };
      }
      (picked as Record<string, string>)[key] = stack[key];
    }
    draft.stack = picked;
  }
  return { ok: true, draft };
}

export const ONBOARDING_MESSAGES: Record<OnboardingField, string> = {
  intent: "Choose what you're here for.",
  track: "Choose a track.",
  experience: "Choose how much code you've written.",
  webLevel: "Choose how well you know web development.",
  goals: "Choose at least one goal.",
  target: "Choose the companies you're aiming for.",
  style: "Choose how you like to learn.",
  daily: "Choose how much time a day.",
  deadline: "Choose when you want to finish.",
  stackMode: "Choose your stack, or let Witness decide.",
  roadmap: "Choose how to make your roadmap.",
  stack: "Choose your stack.",
  frontend: "Choose a front end.",
  backend: "Choose a back end.",
  database: "Choose a database.",
};

/** Checks that every question is answered. Returns the answers, or the first unanswered one. */
export function readAnswers(
  input: unknown,
): { ok: true; answers: OnboardingAnswers } | ({ ok: false } & Problem) {
  const read = readDraft(input);
  if (!read.ok) return read;
  const d = read.draft;
  const missing = (field: OnboardingField) => ({
    ok: false as const,
    field,
    message: ONBOARDING_MESSAGES[field],
  });
  if (d.intent !== "learn") return missing("intent");
  if (d.track !== "full_stack") return missing("track");
  if (!d.experience) return missing("experience");
  if (!d.webLevel) return missing("webLevel");
  if (!d.goals?.length) return missing("goals");
  if (!d.target) return missing("target");
  if (!d.style) return missing("style");
  if (!d.daily) return missing("daily");
  if (!d.deadline) return missing("deadline");
  if (!d.stackMode) return missing("stackMode");
  const base = {
    intent: d.intent,
    track: d.track,
    experience: d.experience,
    webLevel: d.webLevel,
    goals: d.goals,
    target: d.target,
    style: d.style,
    daily: d.daily,
    deadline: d.deadline,
    ...(d.roadmap ? { roadmap: d.roadmap } : {}),
  };
  if (d.stackMode === "decide") return { ok: true, answers: { ...base, stackMode: "decide" } };
  const stack = d.stack ?? {};
  if (!stack.frontend) return missing("frontend");
  if (!stack.backend) return missing("backend");
  if (!stack.database) return missing("database");
  return {
    ok: true,
    answers: {
      ...base,
      stackMode: "choose",
      stack: { frontend: stack.frontend, backend: stack.backend, database: stack.database },
    },
  };
}

/* ---------------------------------------------------------------------------- The plan */

/**
 * Where a student starts:
 * - foundation: never made a web page and little code; every lecture from the very first.
 * - fast_track: some code or some HTML; harder problems from the start, no hand-holding basics.
 * - advanced: knows JavaScript or more; earlier modules become short checks to skip.
 */
export type Level = "foundation" | "fast_track" | "advanced";

export const LEVELS: Record<Level, { label: string; description: string }> = {
  foundation: {
    label: "Foundation",
    description: "From the very first line, with every idea explained.",
  },
  fast_track: {
    label: "Fast track",
    description: "The basics quickly, then harder problems from the start.",
  },
  advanced: {
    label: "Advanced",
    description: "Short checks on what you know, then straight to the new parts.",
  },
};

/** How a module is taken: in full, quickly with harder problems, or as a short check to skip. */
export type ModulePace = "full" | "fast" | "check";

export type PlanModule = {
  id: string;
  label: string;
  pace: ModulePace;
  /** Hours of practice this module takes at its pace. */
  hours: number;
};

export type Plan = {
  version: number;
  level: Level;
  stack: Stack;
  /** True when Witness chose the stack. */
  decided: boolean;
  modules: PlanModule[];
  /** The first module that isn't a check: where learning starts. */
  startModule: string;
  firstLesson: string;
  dailyMinutes: number;
  totalHours: number;
  /** Weeks to finish at the daily target, practising six days a week. */
  weeks: number;
  /** Null without a deadline. */
  deadlineWeeks: number | null;
  /** On track for the deadline, or how many minutes a day would make it. */
  pace: { status: "no_deadline" | "on_track" } | { status: "tight"; minutesNeeded: number };
};

const DAILY_MINUTES: Record<DailyTarget, number> = {
  min_15: 15,
  min_30: 30,
  min_60: 60,
  min_120: 120,
};
const DEADLINE_WEEKS: Record<Deadline, number | null> = {
  weeks_6: 6,
  months_3: 13,
  months_6: 26,
  none: null,
};
const PRACTICE_DAYS_PER_WEEK = 6;

/**
 * The stack Witness picks when asked to decide: what the student's target companies hire for,
 * adjusted by their goals.
 */
/** The stack each kind of target company hires for. */
const STACK_FOR_TARGET: Record<Target, Stack> = {
  // Their full stack openings ask for Java and Spring Boot with Angular or React.
  service: { frontend: "angular", backend: "spring_boot", database: "mysql" },
  // One language end to end, so practice time goes to fundamentals and DSA.
  product: { frontend: "react", backend: "node_express", database: "postgresql" },
  // What small teams ship fastest with today.
  startups: { frontend: "nextjs", backend: "node_express", database: "postgresql" },
  // The most common student stack (MERN); easy to switch from later.
  not_sure: { frontend: "react", backend: "node_express", database: "mongodb" },
};

/**
 * The stack Witness picks: by target companies first, then goals. Freelancers and students
 * building their own app get Next.js, which covers both ends in one project, unless they're
 * aiming for service companies, whose stack comes first.
 */
export function decideStack(answers: Pick<OnboardingAnswers, "target" | "goals">): Stack {
  const base = STACK_FOR_TARGET[answers.target];
  if (answers.target === "service") return base;
  if (answers.goals.includes("freelance")) {
    return { frontend: "nextjs", backend: "node_express", database: "postgresql" };
  }
  if (answers.goals.includes("own_project")) return { ...base, frontend: "nextjs" };
  return base;
}

/** The student's starting level, from their code experience and their web experience. */
export function levelFor(answers: Pick<OnboardingAnswers, "experience" | "webLevel">): Level {
  if (answers.webLevel === "javascript" || answers.webLevel === "frameworks") return "advanced";
  if (answers.webLevel === "html_css") return "fast_track";
  return answers.experience === "basics" || answers.experience === "built"
    ? "fast_track"
    : "foundation";
}

/** Hours each module takes in full; fast takes 60% of that, a check about an hour. */
const FULL_HOURS = {
  html: 10,
  css: 14,
  javascript: 30,
  frontend: 30,
  backend: 30,
  database: 12,
  deploy: 6,
} as const;

function paceFor(module: keyof typeof FULL_HOURS, level: Level, web: WebLevel): ModulePace {
  if (level === "foundation") return "full";
  if (level === "fast_track")
    return module === "html" || (module === "css" && web === "html_css") ? "fast" : "full";
  // Advanced: what they already know is a check; JavaScript is quick for those past it.
  if (module === "html" || module === "css") return "check";
  if (module === "javascript") return web === "frameworks" ? "check" : "fast";
  return "full";
}

const hoursAt = (pace: ModulePace, full: number) =>
  pace === "full" ? full : pace === "fast" ? Math.round(full * 0.6) : 1;

/** Builds the learning plan from complete answers. Pure: the same answers give the same plan. */
export function buildPlan(answers: OnboardingAnswers): Plan {
  const decided = answers.stackMode === "decide";
  const stack = decided || !answers.stack ? decideStack(answers) : answers.stack;
  const level = levelFor(answers);

  const names: Record<keyof typeof FULL_HOURS, string> = {
    html: "HTML",
    css: "CSS",
    javascript: "JavaScript",
    frontend: labelOf(FRONTENDS, stack.frontend),
    backend: labelOf(BACKENDS, stack.backend),
    database: labelOf(DATABASES, stack.database),
    deploy: "Git and deployment",
  };
  const modules: PlanModule[] = (Object.keys(FULL_HOURS) as (keyof typeof FULL_HOURS)[]).map(
    (id) => {
      const pace = paceFor(id, level, answers.webLevel);
      return { id, label: names[id], pace, hours: hoursAt(pace, FULL_HOURS[id]) };
    },
  );

  const start = modules.find((module) => module.pace !== "check") ?? modules[0];
  const startModule = start?.id ?? "html";
  const firstLesson =
    startModule === "html" && start?.pace === "full"
      ? "HTML, lecture 1: your first web page"
      : `${start?.label ?? "HTML"}, ${start?.pace === "fast" ? "fast track" : "lecture 1"}`;

  const dailyMinutes = DAILY_MINUTES[answers.daily];
  const totalHours = modules.reduce((sum, module) => sum + module.hours, 0);
  const weeks = Math.ceil((totalHours * 60) / (dailyMinutes * PRACTICE_DAYS_PER_WEEK));
  const deadlineWeeks = DEADLINE_WEEKS[answers.deadline];
  let pace: Plan["pace"] = { status: "no_deadline" };
  if (deadlineWeeks !== null) {
    if (weeks <= deadlineWeeks) {
      pace = { status: "on_track" };
    } else {
      // Rounded up to the next 5 minutes, so the suggestion is a number people actually pick.
      const needed = (totalHours * 60) / (deadlineWeeks * PRACTICE_DAYS_PER_WEEK);
      pace = { status: "tight", minutesNeeded: Math.ceil(needed / 5) * 5 };
    }
  }

  return {
    version: ONBOARDING_VERSION,
    level,
    stack,
    decided,
    modules,
    startModule,
    firstLesson,
    dailyMinutes,
    totalHours,
    weeks,
    deadlineWeeks,
    pace,
  };
}
