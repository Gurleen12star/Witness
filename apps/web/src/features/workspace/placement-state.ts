import type { CourseOutline } from "@witness/content";

/** Put away for this visit only: the offer comes back next time until they decide. */
const LATER_KEY = "witness-placement-later";

export function placementLater(): boolean {
  try {
    return sessionStorage.getItem(LATER_KEY) === "1";
  } catch {
    return false;
  }
}

export function rememberLater() {
  try {
    sessionStorage.setItem(LATER_KEY, "1");
  } catch {
    // The offer may show again on the next load; that's fine.
  }
}

/** What a placement's result means for the student's path, in a sentence. */
export function placementNote(
  course: CourseOutline,
  outcome: { testedOut: boolean; skippedModules: string[] },
): string {
  if (outcome.testedOut)
    return `You tested out of ${course.title}. Its lessons stay open whenever you want them.`;
  const modules = course.levels.flatMap((level) => level.modules);
  const first = modules.find(
    (module) => module.ready && !outcome.skippedModules.includes(module.id),
  );
  if (outcome.skippedModules.length === 0)
    return `You'll start ${course.title} from the beginning. It goes quickly when it's familiar.`;
  const count = outcome.skippedModules.length;
  return `You skip ${count} module${count === 1 ? "" : "s"} and start at Module ${first?.number ?? ""}: ${first?.title ?? ""}.`;
}
