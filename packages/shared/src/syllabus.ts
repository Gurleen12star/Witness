/**
 * A roadmap a student makes for themselves: from their college syllabus or lab list (Witness
 * reads it and finds the matching modules), or by picking modules by hand. The website builds it
 * and the API stores it, both checking it with `readCustomRoadmap`.
 */

export const CUSTOM_ROADMAP_VERSION = 1;

/** The most a pasted or uploaded syllabus may hold, in characters. */
export const MAX_SYLLABUS_LENGTH = 60_000;

export const CUSTOM_LIMITS = {
  steps: 40,
  modulesPerStep: 30,
  topicsPerStep: 40,
  text: 120,
  title: 80,
} as const;

export type CustomStep = {
  /** A unit, week or experiment of the syllabus, or a name the student gave. */
  title: string;
  /** Witness modules that teach this step, in order. */
  moduleIds: string[];
  /** Syllabus topics Witness teaches here. */
  covered: string[];
  /** Syllabus topics Witness doesn't teach yet, so the student knows to study them elsewhere. */
  missing: string[];
  /** Set when Witty customised the roadmap: where this step sits and how to take it. */
  plan?: StepPlan;
};

/** How a customised step is taken: its weeks, hours and one line of advice. */
export type StepPlan = {
  fromWeek: number;
  toWeek: number;
  hours: number;
  /** The student finds it hard: more practice. */
  focus: boolean;
  /** Already finished in class: a short revision. */
  done: boolean;
  tip: string;
};

export type RoadmapGoal = "pass" | "top" | "placement";

/** What the student told Witty before it customised the roadmap. */
export type RoadmapPrefs = {
  /** The exam or end of semester, as YYYY-MM-DD, or null. */
  examDate: string | null;
  hoursPerWeek: number;
  goal: RoadmapGoal;
  /** Steps (by index) the student finds hard. */
  focus: number[];
  /** Steps (by index) already finished in class. */
  done: number[];
  /** Anything else for Witty, kept short. */
  notes: string;
};

/** What Witty worked out: shown at the top of the roadmap. */
export type RoadmapSummary = {
  text: string;
  totalHours: number;
  weeks: number;
  /** Weeks until the exam, or null without one. */
  weeksLeft: number | null;
  /** Hours a week the exam needs, when the student's hours aren't enough; else null. */
  hoursNeeded: number | null;
  customizedAt: string;
};

export type CustomRoadmap = {
  version: number;
  source: "syllabus" | "manual";
  title: string;
  steps: CustomStep[];
  /** Present once Witty customised the roadmap. */
  prefs?: RoadmapPrefs;
  summary?: RoadmapSummary;
};

export const PREF_LIMITS = { minHours: 1, maxHours: 60, notes: 300 } as const;
const GOALS: readonly RoadmapGoal[] = ["pass", "top", "placement"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Checks what the student told Witty; null if it isn't well-formed. */
export function readPrefs(input: unknown, steps: number): RoadmapPrefs | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const value = input as Record<string, unknown>;
  const examDate =
    value.examDate === null || value.examDate === undefined || value.examDate === ""
      ? null
      : typeof value.examDate === "string" &&
          DATE.test(value.examDate) &&
          !Number.isNaN(Date.parse(`${value.examDate}T00:00:00Z`))
        ? value.examDate
        : undefined;
  if (examDate === undefined) return null;
  const hours = value.hoursPerWeek;
  if (
    typeof hours !== "number" ||
    !Number.isInteger(hours) ||
    hours < PREF_LIMITS.minHours ||
    hours > PREF_LIMITS.maxHours
  ) {
    return null;
  }
  if (!GOALS.includes(value.goal as RoadmapGoal)) return null;
  const indexes = (list: unknown): number[] | null => {
    if (list === undefined) return [];
    if (!Array.isArray(list) || list.length > steps) return null;
    const out = new Set<number>();
    for (const item of list) {
      if (typeof item !== "number" || !Number.isInteger(item) || item < 0 || item >= steps) {
        return null;
      }
      out.add(item);
    }
    return [...out].sort((a, b) => a - b);
  };
  const focus = indexes(value.focus);
  const done = indexes(value.done);
  if (!focus || !done) return null;
  const notes =
    value.notes === undefined || value.notes === ""
      ? ""
      : typeof value.notes === "string"
        ? (cleanText(value.notes, PREF_LIMITS.notes) ?? null)
        : null;
  if (notes === null) return null;
  return { examDate, hoursPerWeek: hours, goal: value.goal as RoadmapGoal, focus, done, notes };
}

function readStepPlan(input: unknown): StepPlan | null | undefined {
  if (input === undefined) return undefined;
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const v = input as Record<string, unknown>;
  const whole = (n: unknown, max: number) =>
    typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max;
  if (!whole(v.fromWeek, 520) || !whole(v.toWeek, 520) || !whole(v.hours, 2000)) return null;
  if ((v.toWeek as number) < (v.fromWeek as number)) return null;
  if (typeof v.focus !== "boolean" || typeof v.done !== "boolean") return null;
  const tip = cleanText(v.tip, 240);
  if (!tip) return null;
  return {
    fromWeek: v.fromWeek as number,
    toWeek: v.toWeek as number,
    hours: v.hours as number,
    focus: v.focus,
    done: v.done,
    tip,
  };
}

function readSummary(input: unknown): RoadmapSummary | null | undefined {
  if (input === undefined) return undefined;
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const v = input as Record<string, unknown>;
  const text = cleanText(v.text, 400);
  const num = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n < 1e5;
  const orNull = (n: unknown) => n === null || num(n);
  if (
    !text ||
    !num(v.totalHours) ||
    !num(v.weeks) ||
    !orNull(v.weeksLeft) ||
    !orNull(v.hoursNeeded)
  ) {
    return null;
  }
  if (typeof v.customizedAt !== "string" || Number.isNaN(Date.parse(v.customizedAt))) return null;
  return {
    text,
    totalHours: v.totalHours as number,
    weeks: v.weeks as number,
    weeksLeft: v.weeksLeft as number | null,
    hoursNeeded: v.hoursNeeded as number | null,
    customizedAt: v.customizedAt,
  };
}

const MODULE_ID = /^[a-z]{2,12}-\d{1,3}$/;

const cleanText = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const text = value
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text && text.length <= max ? text : null;
};

const cleanList = (value: unknown, max: number, each: number): string[] | null => {
  if (!Array.isArray(value) || value.length > max) return null;
  const out: string[] = [];
  for (const item of value) {
    const text = cleanText(item, each);
    if (text === null) return null;
    out.push(text);
  }
  return out;
};

/** Checks a roadmap from a browser: well-formed, small, and only module ids that look real. */
export function readCustomRoadmap(
  input: unknown,
  isModule: (id: string) => boolean = (id) => MODULE_ID.test(id),
): { ok: true; roadmap: CustomRoadmap } | { ok: false; message: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, message: "A roadmap must be an object." };
  }
  const value = input as Record<string, unknown>;
  if (value.source !== "syllabus" && value.source !== "manual") {
    return { ok: false, message: "Say whether the roadmap is from a syllabus or by hand." };
  }
  const title = cleanText(value.title, CUSTOM_LIMITS.title);
  if (!title) return { ok: false, message: "Give the roadmap a short title." };
  if (!Array.isArray(value.steps) || value.steps.length === 0) {
    return { ok: false, message: "A roadmap needs at least one step." };
  }
  if (value.steps.length > CUSTOM_LIMITS.steps) {
    return { ok: false, message: `A roadmap has at most ${CUSTOM_LIMITS.steps} steps.` };
  }
  const steps: CustomStep[] = [];
  for (const raw of value.steps as unknown[]) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { ok: false, message: "Each step must be an object." };
    }
    const step = raw as Record<string, unknown>;
    const stepTitle = cleanText(step.title, CUSTOM_LIMITS.text);
    const moduleIds = cleanList(step.moduleIds, CUSTOM_LIMITS.modulesPerStep, 16);
    const covered = cleanList(step.covered ?? [], CUSTOM_LIMITS.topicsPerStep, CUSTOM_LIMITS.text);
    const missing = cleanList(step.missing ?? [], CUSTOM_LIMITS.topicsPerStep, CUSTOM_LIMITS.text);
    if (!stepTitle || !moduleIds || !covered || !missing) {
      return { ok: false, message: "A step has a title, modules and topics, each kept short." };
    }
    if (!moduleIds.every(isModule))
      return { ok: false, message: "A step names an unknown module." };
    if (new Set(moduleIds).size !== moduleIds.length) {
      return { ok: false, message: "A step lists the same module twice." };
    }
    if (moduleIds.length === 0 && missing.length === 0) {
      return { ok: false, message: "Every step needs a module or a topic." };
    }
    const plan = readStepPlan(step.plan);
    if (plan === null) return { ok: false, message: "A step's plan isn't well-formed." };
    steps.push({ title: stepTitle, moduleIds, covered, missing, ...(plan ? { plan } : {}) });
  }
  const roadmap: CustomRoadmap = {
    version: CUSTOM_ROADMAP_VERSION,
    source: value.source,
    title,
    steps,
  };
  if (value.prefs !== undefined) {
    const prefs = readPrefs(value.prefs, steps.length);
    if (!prefs) return { ok: false, message: "What you told Witty isn't well-formed." };
    roadmap.prefs = prefs;
  }
  const summary = readSummary(value.summary);
  if (summary === null) return { ok: false, message: "The roadmap's summary isn't well-formed." };
  if (summary) roadmap.summary = summary;
  return { ok: true, roadmap };
}
