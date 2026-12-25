import type { Course } from "@witness/shared";
import { lessonsById } from "./model";

export type Step = { kind: "lesson" | "task"; id: string };
export type ModuleOf = Course["levels"][number]["modules"][number];
export type Done = { lessons: ReadonlySet<string>; tasks: ReadonlySet<string> };

/** The four parts of a module, in the order they're worked through. */
export const PARTS = [
  { id: "theory", title: "Theory", hint: "Read and run the examples" },
  { id: "lab", title: "Lab", hint: "Change something and see" },
  { id: "questions", title: "Questions", hint: "Choose or write an answer" },
  { id: "tasks", title: "Tasks", hint: "Write code that passes the tests" },
] as const;
export type PartId = (typeof PARTS)[number]["id"];

export const stepsOf = (module: Pick<ModuleOf, "lessonIds" | "taskIds">): Step[] => [
  ...module.lessonIds.map((id) => ({ kind: "lesson" as const, id })),
  ...module.taskIds.map((id) => ({ kind: "task" as const, id })),
];

export function partOf(step: Step): PartId {
  if (step.kind === "task") return "tasks";
  if (step.id.endsWith("-check")) return "questions";
  if (step.id.endsWith("-lab") || lessonsById.get(step.id)?.practice) return "lab";
  return "theory";
}

export const isDone = (step: Step, done: Done) =>
  (step.kind === "lesson" ? done.lessons : done.tasks).has(step.id);

/** A module's steps by part, leaving out parts it doesn't have. */
export function partsOf(module: Pick<ModuleOf, "lessonIds" | "taskIds">, done: Done) {
  const steps = stepsOf(module);
  return PARTS.map((part) => {
    const mine = steps.filter((step) => partOf(step) === part.id);
    return { ...part, steps: mine, finished: mine.filter((step) => isDone(step, done)).length };
  }).filter((part) => part.steps.length > 0);
}

/** How far a module is, and its first step that isn't done. */
export function moduleProgress(module: Pick<ModuleOf, "lessonIds" | "taskIds">, done: Done) {
  // The parts' order, not the order of ids: a lab written later still comes before the questions.
  const steps = partsOf(module, done).flatMap((part) => part.steps);
  const finished = steps.filter((step) => isDone(step, done)).length;
  return {
    finished,
    total: steps.length,
    share: steps.length ? finished / steps.length : 0,
    next: steps.find((step) => !isDone(step, done)),
  };
}
