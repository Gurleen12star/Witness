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
};

export type CustomRoadmap = {
  version: number;
  source: "syllabus" | "manual";
  title: string;
  steps: CustomStep[];
};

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
    steps.push({ title: stepTitle, moduleIds, covered, missing });
  }
  return {
    ok: true,
    roadmap: { version: CUSTOM_ROADMAP_VERSION, source: value.source, title, steps },
  };
}
