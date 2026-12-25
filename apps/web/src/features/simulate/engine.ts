import type { MiniAnswer, MiniJob } from "./mini-work";

/**
 * C, C++ and Java in the browser, in a worker. A program that never ends stops itself after its
 * step limit; the worker is ended if even that fails. Where a page may have no worker, the same
 * code runs on the page.
 */
const LIMIT_MS = 30_000;
let worker: Promise<Worker | null> | null = null;
let nextId = 1;

function start(): Promise<Worker | null> {
  worker ??= new Promise((resolve) => {
    if (typeof Worker === "undefined") {
      resolve(null);
      return;
    }
    let made: Worker;
    try {
      made = new Worker(new URL("./mini.worker.ts", import.meta.url), { type: "module" });
    } catch {
      resolve(null);
      return;
    }
    const timer = setTimeout(() => resolve(null), 6_000);
    const done = (value: Worker | null) => {
      clearTimeout(timer);
      made.removeEventListener("message", onReady);
      made.removeEventListener("error", onError);
      if (!value) made.terminate();
      resolve(value);
    };
    const onReady = (event: MessageEvent<{ ready?: boolean }>) => {
      if (event.data.ready) done(made);
    };
    const onError = () => done(null);
    made.addEventListener("message", onReady);
    made.addEventListener("error", onError);
  });
  return worker;
}

/** Gets the engine ready ahead of the first run. */
export const warmMini = () => void start();

export async function runMini(job: MiniJob): Promise<MiniAnswer[]> {
  const to = await start();
  if (!to) return (await import("./mini-work")).work(job);
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const finish = () => {
      clearTimeout(timer);
      to.removeEventListener("message", onMessage);
      to.removeEventListener("error", onError);
    };
    const stop = (why: string) => {
      finish();
      to.terminate();
      worker = null;
      reject(new Error(why));
    };
    const timer = setTimeout(
      () => stop("Your program ran for too long, so it was stopped."),
      LIMIT_MS,
    );
    const onError = () => stop("The program could not run in this browser.");
    const onMessage = (event: MessageEvent<{ id?: number; answer?: MiniAnswer[] }>) => {
      if (event.data.id !== id || !event.data.answer) return;
      finish();
      resolve(event.data.answer);
    };
    to.addEventListener("message", onMessage);
    to.addEventListener("error", onError);
    to.postMessage({ id, job });
  });
}
