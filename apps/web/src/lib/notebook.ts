import { joinNotes } from "./join-notes";

/**
 * The student's notebook: what they answered, timed, designed and drew. It's read and written in
 * this browser at once, and follows the account: changes are sent a moment later, and what other
 * devices saved is fetched when a page opens. A browser holds one student's notebook at a time, so
 * on a shared computer nobody finds another student's work.
 */
export type Note = { key: string; value: string; rev: number };
export type Saved = { saved: true; rev: number } | { saved: false; note: Note };
/** The account's side of the notebook. */
export type NotebookServer = {
  read: (since: number) => Promise<{ owner: string; notes: Note[] }>;
  write: (key: string, value: string, base: number, leaving: boolean) => Promise<Saved>;
};

const PREFIX = "witness-";
const META = "witness-notebook";
const LONGEST = 300_000;
/** Choices about this browser, not about its student: they stay when another student logs in. */
const DEVICE = new Set(
  [
    "theme",
    "motion",
    "code-font",
    "editor-size-2",
    "workspace-layout",
    "sim-widths",
    "solve-in",
    "think-tab",
    "tour-done",
    "ai-round-intro",
    "data-saver",
    "hindi",
  ].map((name) => PREFIX + name),
);

/** Whose notebook this is, the last revision seen of each note, and the notes not sent yet. */
type Meta = { owner: string | null; seen: number; revs: Record<string, number>; unsent: string[] };
const NO_META: Meta = { owner: null, seen: 0, revs: {}, unsent: [] };

export function readNote(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function put(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is off or full: the page keeps it for this visit.
  }
}

function meta(): Meta {
  try {
    const value = JSON.parse(readNote(META) ?? "null") as Partial<Meta> | null;
    if (!value || typeof value !== "object") return NO_META;
    return {
      owner: typeof value.owner === "string" ? value.owner : null,
      seen: Number.isInteger(value.seen) ? (value.seen as number) : 0,
      revs: value.revs && typeof value.revs === "object" ? value.revs : {},
      unsent: Array.isArray(value.unsent) ? value.unsent.filter((k) => typeof k === "string") : [],
    };
  } catch {
    return NO_META;
  }
}
// Read just before each change: another tab of this browser may have changed it.
const change = (next: (now: Meta) => Partial<Meta>) => {
  const now = meta();
  put(META, JSON.stringify({ ...now, ...next(now) }));
};

let server: NotebookServer | null = null;
let timer = 0;
let sending: Promise<void> | null = null;
/** Long enough to join the changes of one drag or one sentence, short enough to feel saved. */
const WAIT = 2000;
const AGAIN = 30_000;

/** Keeps a note, and sends it to the account shortly after. */
export function writeNote(key: string, value: string) {
  put(key, value);
  if (!server) return;
  change((now) => (now.unsent.includes(key) ? {} : { unsent: [...now.unsent, key] }));
  plan(WAIT);
}
function plan(wait: number) {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void send(), wait);
}

const noteName = (key: string) => key.slice(PREFIX.length);

async function sendOne(to: NotebookServer, key: string, leaving: boolean) {
  // Again after joining what another device saved in between, but never without end.
  for (let round = 0; round < 3; round++) {
    const value = readNote(key);
    if (value === null || value.length > LONGEST) {
      change((now) => ({ unsent: now.unsent.filter((other) => other !== key) }));
      return;
    }
    const answer = await to.write(noteName(key), value, meta().revs[key] ?? 0, leaving);
    if (answer.saved) {
      const same = readNote(key) === value;
      change((now) => ({
        revs: { ...now.revs, [key]: answer.rev },
        unsent: same ? now.unsent.filter((other) => other !== key) : now.unsent,
      }));
      return;
    }
    put(key, joinNotes(key, value, answer.note.value));
    change((now) => ({ revs: { ...now.revs, [key]: answer.note.rev } }));
  }
}

/** Sends what the account doesn't have yet. One at a time, and again later when it fails. */
async function send(leaving = false): Promise<void> {
  const to = server;
  if (!to) return;
  if (sending) await sending.catch(() => undefined);
  sending = (async () => {
    for (const key of meta().unsent) await sendOne(to, key, leaving);
  })();
  try {
    await sending;
    if (meta().unsent.length) plan(WAIT);
  } catch {
    plan(AGAIN);
  } finally {
    sending = null;
  }
}

/** Takes the last student's work off this browser. */
function clear() {
  // The account's answers kept for reading without internet are this student's too (see sw.js).
  if ("caches" in globalThis) void caches.delete("witness-answers").catch(() => undefined);
  for (const store of [localStorage, sessionStorage])
    for (const key of Object.keys(store))
      if (key.startsWith(PREFIX) && !DEVICE.has(key)) store.removeItem(key);
}

/** The same, for a new student in this browser. */
export function forgetStudent() {
  try {
    clear();
  } catch {
    // Storage is off: there's nothing to clear.
  }
}

let listening = false;
function sendOnLeaving() {
  if (listening) return;
  listening = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "hidden" || !meta().unsent.length) return;
    window.clearTimeout(timer);
    void send(true);
  });
}

/**
 * Opens the signed-in student's notebook: fetches what other devices saved and joins it with what
 * this browser hasn't sent. Never fails: without a connection the browser's own copy is used.
 */
export async function openNotebook(to: NotebookServer): Promise<void> {
  server = to;
  sendOnLeaving();
  try {
    const before = meta();
    let seen = before.seen;
    let found = await to.read(seen);
    if (before.owner !== null && before.owner !== found.owner) {
      clear();
      seen = 0;
      found = await to.read(0);
    }
    const { unsent, revs } = meta();
    const next = { ...revs };
    for (const { key: name, value, rev } of found.notes) {
      const key = PREFIX + name;
      seen = Math.max(seen, rev);
      if (rev <= (revs[key] ?? 0)) continue;
      const mine = unsent.includes(key) ? readNote(key) : null;
      put(key, mine === null ? value : joinNotes(key, mine, value));
      next[key] = rev;
    }
    change(() => ({ owner: found.owner, seen, revs: next }));
    if (unsent.length) plan(0);
  } catch {
    // The browser's copy serves; what's unsent goes out with the next change.
  }
}

/** Sends the last changes and takes the student's work off this browser, as they log out. */
export async function closeNotebook(): Promise<void> {
  try {
    if (server) {
      window.clearTimeout(timer);
      await Promise.race([send(), new Promise((resolve) => window.setTimeout(resolve, 3000))]);
    }
    // What couldn't be sent waits for the same student; anyone else's log-in clears it.
    const { owner, unsent } = meta();
    if (!unsent.length || owner === null) clear();
  } catch {
    // Storage is off: there's nothing to clear.
  } finally {
    server = null;
    window.clearTimeout(timer);
  }
}
