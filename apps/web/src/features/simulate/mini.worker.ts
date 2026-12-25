/// <reference lib="webworker" />
import { work, type MiniJob } from "./mini-work";

/** Runs C, C++ and Java away from the page, so a slow program never freezes it. */
const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.addEventListener("message", (event: MessageEvent<{ id: number; job: MiniJob }>) => {
  const { id, job } = event.data;
  scope.postMessage({ id, answer: work(job) });
});
scope.postMessage({ ready: true });
