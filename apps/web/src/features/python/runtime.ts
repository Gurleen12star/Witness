import {
  PY_HARNESS,
  pyJob,
  pyResults,
  readPyAnswer,
  type CheckResult,
  type Files,
  type PyAnswer,
  type PyCheck,
} from "@witness/shared";
import { fetchData } from "@/lib/data-file";

/**
 * Python in the browser. Pyodide runs in a sandboxed frame of its own (`/python/`), with no access
 * to Witness's cookies or storage and no network, inside a worker there. It asks for Python's
 * files by name, and this module fetches them from Witness's own site and hands them over: 12 MB
 * for Python, and the packages the code imports. The browser keeps them for next time.
 */

/** Where the sandboxed Python page lives, relative to the app's pages. */
export const PYTHON_SRC = "../python/index.html";

/** The folder `scripts/get-python.mjs` fills; its version must match the one there. */
export const PYODIDE_DIR = "../python/pyodide-0.29.5/";

export type PyStatus = "idle" | "loading" | "packages" | "running";

export type PyRun = {
  results: CheckResult[];
  printed: string[];
  error: string | null;
  figures: string[];
  ms: number;
  /** Python couldn't run here at all (offline, or the CDN blocked): run on the server instead. */
  unavailable: boolean;
  timedOut: boolean;
};

type Message = {
  source?: unknown;
  type?: unknown;
  id?: unknown;
  name?: unknown;
  status?: unknown;
  stdout?: unknown;
  error?: unknown;
};

const listeners = new Set<(status: PyStatus, megabytes: number) => void>();
let megabytes = 0;
let frame: HTMLIFrameElement | null = null;
let loaded: Promise<void> | null = null;
let nextId = 1;
let status: PyStatus = "idle";
const pending = new Map<number, (message: Message) => void>();

function setStatus(next: PyStatus) {
  status = next;
  for (const listen of listeners) listen(next, megabytes);
}

/** Follows what Python is doing, for a "Setting up Python…" line. Returns the way to stop. */
export function onPyStatus(listen: (status: PyStatus, megabytes: number) => void): () => void {
  listeners.add(listen);
  listen(status, megabytes);
  return () => listeners.delete(listen);
}

/** Fetches one of Python's files and hands it to the sandbox, which can fetch nothing itself. */
async function handOver(name: string) {
  const to = frame?.contentWindow;
  if (!to) return;
  try {
    // A name, never a path: the sandbox runs students' code, and may only have Python's files.
    if (!/^\w[\w.+-]*$/.test(name)) throw new Error(`Not a file of Python's: ${name}`);
    // `scripts/get-python.mjs` keeps archives under another ending, which every host serves.
    const file = /\.(zip|whl)$/.test(name) ? `${name}.data` : name;
    const { buffer } = await fetchData(new URL(PYODIDE_DIR + file, document.baseURI));
    megabytes += buffer.byteLength / 1_048_576;
    setStatus(status);
    to.postMessage({ type: "file", name, bytes: buffer }, "*", [buffer]);
  } catch {
    to.postMessage({ type: "file", name }, "*");
  }
}

function receive(event: MessageEvent) {
  if (!frame || event.source !== frame.contentWindow) return;
  const data = event.data as Message | null;
  if (!data || typeof data !== "object" || data.source !== "witness-python") return;
  if (data.type === "need" && typeof data.name === "string") {
    void handOver(data.name);
    return;
  }
  if (data.type === "status" && typeof data.id === "number") {
    if (data.status === "packages" || data.status === "running") setStatus(data.status);
    return;
  }
  if (typeof data.id === "number") pending.get(data.id)?.(data);
}

/** Puts the frame in the page, once. Resolves when its page is ready to take runs. */
function ensureFrame(): Promise<void> {
  if (loaded) return loaded;
  loaded = new Promise<void>((resolve, reject) => {
    if (typeof document === "undefined") {
      reject(new Error("No document"));
      return;
    }
    window.addEventListener("message", receive);
    const node = document.createElement("iframe");
    node.setAttribute("sandbox", "allow-scripts");
    node.setAttribute("title", "Python");
    node.setAttribute("aria-hidden", "true");
    node.tabIndex = -1;
    node.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
    const onLoaded = (event: MessageEvent) => {
      const data = event.data as Message | null;
      if (
        event.source === node.contentWindow &&
        data?.source === "witness-python" &&
        data.type === "loaded"
      ) {
        window.removeEventListener("message", onLoaded);
        resolve();
      }
    };
    window.addEventListener("message", onLoaded);
    node.src = new URL(PYTHON_SRC, document.baseURI).href;
    document.body.appendChild(node);
    frame = node;
    window.setTimeout(() => reject(new Error("The Python page did not load.")), 20_000);
  }).catch((error: unknown) => {
    loaded = null;
    frame?.remove();
    frame = null;
    throw error;
  });
  return loaded;
}

/** Starts downloading Python in the background, so the first Run is quick. Never throws. */
export function warmPython(): void {
  void ensureFrame()
    .then(() => {
      if (status === "idle") setStatus("loading");
      frame?.contentWindow?.postMessage({ type: "warm" }, "*");
      const done = (event: MessageEvent) => {
        const data = event.data as Message | null;
        if (
          event.source === frame?.contentWindow &&
          data?.source === "witness-python" &&
          data.type === "ready"
        ) {
          window.removeEventListener("message", done);
          if (status === "loading") setStatus("idle");
        }
      };
      window.addEventListener("message", done);
    })
    .catch(() => undefined);
}

/** Stops the run in progress, if any. */
export function stopPython(): void {
  frame?.contentWindow?.postMessage({ type: "stop" }, "*");
}

const unavailable = (checks: readonly PyCheck[], why: string): PyRun => ({
  results: pyResults(checks, null).map((result) => ({ ...result, got: `error: ${why}` })),
  printed: [],
  error: why,
  figures: [],
  ms: 0,
  unavailable: true,
  timedOut: false,
});

/**
 * Runs main.py and the checks. Resolves with what happened, never rejects: when Python can't run
 * in this browser, `unavailable` says so and the caller runs it on the server.
 */
export async function runPython(
  files: Files,
  checks: readonly PyCheck[],
  options: { limitMs?: number; figures?: boolean; entry?: string } = {},
): Promise<PyRun> {
  try {
    await ensureFrame();
  } catch {
    return unavailable(checks, "Python could not start in this browser.");
  }
  const id = nextId++;
  const text: Files = {};
  for (const [name, value] of Object.entries(files))
    if (typeof value === "string") text[name] = value;
  setStatus(status === "idle" ? "loading" : status);
  const message = await new Promise<Message>((resolve) => {
    pending.set(id, resolve);
    frame?.contentWindow?.postMessage(
      {
        type: "run",
        id,
        files: text,
        job: pyJob(checks, options.figures ?? true, options.entry),
        harness: PY_HARNESS,
        limitMs: options.limitMs ?? 30_000,
      },
      "*",
    );
  });
  pending.delete(id);
  setStatus("idle");
  if (message.type === "timeout") {
    return {
      ...unavailable(checks, "It ran for too long, so it was stopped."),
      unavailable: false,
      timedOut: true,
      error: "It ran for too long, so it was stopped.",
    };
  }
  if (message.type === "failed") {
    const why = typeof message.error === "string" ? message.error : "Python stopped.";
    // Couldn't fetch one of Python's files: no network, or it was cut off.
    if (
      /importScripts|NetworkError|Failed to fetch|Could not load/i.test(why) &&
      !/Traceback/.test(why)
    )
      return unavailable(checks, "Python could not be downloaded here.");
    return { ...unavailable(checks, why), unavailable: false };
  }
  const answer: PyAnswer | null = readPyAnswer(
    typeof message.stdout === "string" ? message.stdout : "",
  );
  if (!answer) return { ...unavailable(checks, "The program did not finish."), unavailable: false };
  const printed = answer.printed.replace(/\n$/, "").split("\n");
  if (printed.length === 1 && printed[0] === "") printed.pop();
  return {
    results: pyResults(checks, answer),
    printed: answer.error ? [...printed, ...answer.error.split("\n")] : printed,
    error: answer.error,
    figures: answer.figures,
    ms: answer.ms,
    unavailable: false,
    timedOut: false,
  };
}
