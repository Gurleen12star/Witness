import {
  DESK_TRACK_IDS,
  isDeskTrack,
  type DeskTrackId,
  type Stack,
  type WebLevel,
} from "@witness/shared";
import { pageHref } from "@/config/site";
import { homeHref, lastTrack } from "@/features/desk/desk-home";
import { forgetStudent } from "@/lib/notebook";

/**
 * Demo mode, for previews with no accounts API: signing up or logging in goes straight on as a
 * pretend student, so every screen after sign-in can be tried. It's on only in builds made with
 * VITE_DEMO=true and no VITE_AUTH_ENDPOINT; a real deployment never pretends to sign anyone in.
 */
export type DemoStudent = { name: string; role: string };

const STUDENT_KEY = "witness-demo-student";
/** Set while the pretend student is signed in, so coming back opens their dashboard. */
const SIGNED_IN_KEY = "witness-demo-signed-in";
/** Set once the full stack dashboard has opened, with its questions answered or never needed. */
const WEB_KEY = "witness-demo-web";

/** Kept in this browser, as an account would be. Older previews kept it for the tab only. */
export function readDemo(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
export function keepDemo(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be off; the preview then forgets this when the page closes.
  }
}

/** A sign-up is a new student: nothing of the last one stays, and every track asks its questions. */
export function demoSignUp(student: DemoStudent): string {
  forgetStudent();
  keepDemo(STUDENT_KEY, JSON.stringify(student));
  keepDemo(SIGNED_IN_KEY, "1");
  return pageHref("start", { from: "auth" });
}

/** A log-in never asks questions: it opens the dashboard. */
export function demoLogIn(): string {
  keepDemo(SIGNED_IN_KEY, "1");
  return demoHome();
}

/** Ends the pretend session. The student's plans and work stay for their next log-in. */
export function demoLogOut() {
  try {
    localStorage.removeItem(SIGNED_IN_KEY);
  } catch {
    // Storage can be off; there's nothing to forget.
  }
}

/** When a track's questions were finished, or null while they aren't. */
function plannedAt(track: DeskTrackId): string | null {
  try {
    const saved = JSON.parse(readDemo(`witness-desk-${track}`) ?? "null") as {
      completedAt?: unknown;
    } | null;
    return typeof saved?.completedAt === "string" ? saved.completedAt : null;
  } catch {
    return null;
  }
}
const plannedDesks = () =>
  DESK_TRACK_IDS.flatMap((track) => {
    const at = plannedAt(track);
    return at ? [{ track, at }] : [];
  }).sort((a, b) => b.at.localeCompare(a.at));
const hasWeb = () => readDemo(DEMO_PLAN_KEY) !== null || readDemo(WEB_KEY) !== null;

/** The dashboard opened last whose questions are done; full stack when no track has a plan. */
function demoHome(): string {
  const desks = plannedDesks();
  const last = lastTrack();
  if (isDeskTrack(last) && desks.some(({ track }) => track === last)) return homeHref("auth", last);
  return homeHref("auth", hasWeb() ? "full_stack" : (desks[0]?.track ?? "full_stack"));
}

/** Where a student who is signed in already belongs, or null when nobody has set up here. */
export const demoSignedInHome = (): string | null =>
  readDemo(SIGNED_IN_KEY) !== null && (hasWeb() || plannedDesks().length > 0) ? demoHome() : null;

/**
 * Whether full stack is a new track for the signed-in student: they planned another one, and never
 * opened this. Its questions then come first, as they do on every other track.
 */
export const demoNeedsWebPlan = () =>
  readDemo(SIGNED_IN_KEY) !== null && !hasWeb() && plannedDesks().length > 0;
export const demoWebOpened = () => keepDemo(WEB_KEY, "1");

/** The pretend student who signed up in this browser, if any. */
export function readDemoStudent(): DemoStudent | null {
  try {
    const value: unknown = JSON.parse(readDemo(STUDENT_KEY) ?? "null");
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
    // Missing or unreadable: no demo student.
  }
  return null;
}

/** The stack the pretend student's questionnaire chose, for the preview's workspace. */
export const DEMO_STACK_KEY = "witness-demo-stack";

/** And what they said they know about the web, which decides the placement tests offered. */
export const DEMO_WEB_LEVEL_KEY = "witness-demo-web-level";

export function rememberDemoStack(stack: Stack, webLevel?: WebLevel) {
  keepDemo(DEMO_STACK_KEY, JSON.stringify(stack));
  if (webLevel) keepDemo(DEMO_WEB_LEVEL_KEY, webLevel);
}

/** The plan they got, which the questionnaire keeps (see onboarding/demo-plan.ts). */
export const DEMO_PLAN_KEY = "witness-demo-plan";
