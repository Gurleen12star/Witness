import { useSyncExternalStore } from "react";

/**
 * Learning without internet (see public/sw.js). Only on the real site: a preview inside another
 * page, a browser without service workers, or a private window simply has none of it.
 */
const KEY = "witness-saved-courses";
const EVENT = "witness-offline-change";
const supported = () =>
  import.meta.env.PROD &&
  import.meta.env.BASE_URL === "/" &&
  typeof navigator !== "undefined" &&
  "serviceWorker" in navigator &&
  "caches" in window;

let ready = false;
const tell = () => window.dispatchEvent(new Event(EVENT));

export function startOffline() {
  if (!supported()) return;
  void navigator.serviceWorker
    .register("/sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(
      () => {
        ready = true;
        tell();
      },
      () => undefined,
    );
}
const subscribe = (onChange: () => void) => {
  for (const event of [EVENT, "online", "offline"]) window.addEventListener(event, onChange);
  return () => {
    for (const event of [EVENT, "online", "offline"]) window.removeEventListener(event, onChange);
  };
};
/** Whether courses can be saved here. False until the page knows. */
export const useOfflineReady = () =>
  useSyncExternalStore(
    subscribe,
    () => ready,
    () => false,
  );
export const useOnline = () =>
  useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );

export type SavedCourse = { title: string; lessons: number; at: string };
let held: { raw: string | null; value: Record<string, SavedCourse> } = { raw: null, value: {} };
export function savedCourses(): Record<string, SavedCourse> {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== held.raw)
      held = { raw, value: (JSON.parse(raw ?? "{}") as Record<string, SavedCourse> | null) ?? {} };
  } catch {
    held = { raw: null, value: {} };
  }
  return held.value;
}
const NONE: Record<string, SavedCourse> = {};
export const useSavedCourses = () => useSyncExternalStore(subscribe, savedCourses, () => NONE);

function note(courses: Record<string, SavedCourse>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(courses));
  } catch {
    // The files are kept all the same.
  }
  tell();
}

const askWorker = (onShare: (share: number) => void) =>
  new Promise<void>((resolve, reject) => {
    void navigator.serviceWorker.ready.then(({ active }) => {
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = (event: MessageEvent<{ share?: number; done?: true; failed?: true }>) => {
        if (event.data.done) resolve();
        else if (event.data.failed) reject(new Error("The app's files couldn't be saved"));
        else onShare(event.data.share ?? 0);
      };
      active?.postMessage("keep-app", [port2]);
    }, reject);
  });

/**
 * Saves a course on this device: the app itself, and every lesson through the same road a student
 * reads it by, so what's kept is exactly what opens later.
 */
export async function saveCourse(
  course: { id: string; title: string; lessons: readonly string[] },
  load: (lesson: string) => Promise<unknown>,
  onShare: (share: number) => void,
): Promise<void> {
  // Asks the browser not to clear it when the phone runs low. It may say no; that's fine.
  void navigator.storage?.persist?.().catch(() => undefined);
  await askWorker((share) => onShare(share * 0.4));
  let done = 0;
  const queue = [...course.lessons];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        await load(id);
        done++;
        onShare(0.4 + 0.6 * (done / course.lessons.length));
      }
    }),
  );
  note({
    ...savedCourses(),
    [course.id]: {
      title: course.title,
      lessons: course.lessons.length,
      at: new Date().toISOString(),
    },
  });
}

/** Takes everything off this device that was kept for reading without internet. */
export async function forgetSaved() {
  for (const name of await caches.keys())
    if (name === "witness-files-1" || name === "witness-answers") await caches.delete(name);
  note({});
}
