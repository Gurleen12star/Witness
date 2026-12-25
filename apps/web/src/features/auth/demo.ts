import type { Plan, Stack, Target, WebLevel } from "@witness/shared";
import { pageHref } from "@/config/site";
import { homeHref } from "@/features/desk/desk-home";

/**
 * Demo mode, for previews with no accounts API: signing up or logging in goes straight on as a
 * pretend student, so every screen after sign-in can be tried. It's on only in builds made with
 * VITE_DEMO=true and no VITE_AUTH_ENDPOINT; a real deployment never pretends to sign anyone in.
 */
export type DemoStudent = { name: string; role: string };

const KEY = "witness-demo-student";

/**
 * Where a demo sign-in goes, as for a real account: a new student to the questionnaire, a
 * returning one (logging in) to their dashboard.
 */
export const demoRedirect = (returning = false) =>
  returning ? homeHref("auth") : pageHref("start", { from: "auth" });

/** Keeps who the pretend student is for this tab, so the next page can greet them. */
export function rememberDemoStudent(student: DemoStudent) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(student));
  } catch {
    // Storage can be off; the demo then just doesn't know the name.
  }
}

export function forgetDemoStudent() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Storage can be off; there's nothing to forget.
  }
}

/** The pretend student from this tab's demo sign-in, if any. */
export function readDemoStudent(): DemoStudent | null {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (
      value &&
      typeof value === "object" &&
      "name" in value &&
      "role" in value &&
      typeof value.name === "string" &&
      typeof value.role === "string"
    ) {
      return { name: value.name, role: value.role };
    }
  } catch {
    // Missing, unreadable or blocked: no demo student.
  }
  return null;
}

/** The stack the pretend student's questionnaire chose, for the preview's workspace. */
export const DEMO_STACK_KEY = "witness-demo-stack";

/** And what they said they know about the web, which decides the placement tests offered. */
export const DEMO_WEB_LEVEL_KEY = "witness-demo-web-level";

export function rememberDemoStack(stack: Stack, webLevel?: WebLevel) {
  try {
    sessionStorage.setItem(DEMO_STACK_KEY, JSON.stringify(stack));
    if (webLevel) sessionStorage.setItem(DEMO_WEB_LEVEL_KEY, webLevel);
  } catch {
    // Storage off: the workspace uses the most common stack.
  }
}

/** And the plan they got, with their target companies, so the preview sets the courses up the same way. */
export const DEMO_PLAN_KEY = "witness-demo-plan";

export function rememberDemoPlan(plan: Plan, target: Target) {
  try {
    sessionStorage.setItem(DEMO_PLAN_KEY, JSON.stringify({ plan, target }));
  } catch {
    // Storage off: the preview sets up a first-time student.
  }
}
