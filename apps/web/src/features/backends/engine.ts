import type { ExecResult } from "@witness/content";
import {
  EVAL_FN,
  askServer,
  isServerTask,
  judgeCall,
  judgeOutput,
  wanted,
  type Check,
  type CheckResult,
  type Files,
  type ServerAnswer,
} from "@witness/shared";
import { fetchData } from "@/lib/data-file";

/**
 * Languages of the server side whose programs the browser can run: each has an engine compiled to
 * WebAssembly, in a worker of its own, downloaded the first time somebody needs it.
 */
export type BackendLanguage = "go";

type Job = { files: Files; requests?: unknown[]; stdin?: string };
type Outcome = { problem?: string; printed?: string; answers?: ServerAnswer[] | null };

const LIMIT_MS = 30_000;
const engines = new Map<BackendLanguage, Promise<Worker>>();
let nextId = 1;

/** The engine's bytes, unpacked: they're kept compressed on the site. */
async function unpacked(name: string): Promise<ArrayBuffer> {
  const packed = await fetchData(new URL(`../engines/${name}.wasm.gz`, document.baseURI));
  // Some hosts unpack a .gz themselves on the way.
  if (packed[0] !== 0x1f || packed[1] !== 0x8b) return packed.buffer;
  return new Response(
    new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
}

function made(language: BackendLanguage): Worker {
  switch (language) {
    case "go":
      return new Worker(new URL("./go.worker.ts", import.meta.url), { type: "module" });
  }
}

function start(language: BackendLanguage): Promise<Worker> {
  const known = engines.get(language);
  if (known) return known;
  const starting = (async () => {
    const bytes = await unpacked(language);
    const worker = made(language);
    await new Promise<void>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<{ ready?: boolean; failed?: string }>) => {
        if (event.data.ready) resolve();
        else reject(new Error(event.data.failed ?? "It did not start."));
      };
      worker.onerror = () => reject(new Error("It did not start."));
      worker.postMessage({ bytes }, [bytes]);
    });
    return worker;
  })();
  engines.set(language, starting);
  // A download that was cut off is tried again next time.
  starting.catch(() => engines.delete(language));
  return starting;
}

/** Gets an engine ready ahead of the first run. */
export const warmBackend = (language: BackendLanguage) =>
  void start(language).catch(() => undefined);

async function run(language: BackendLanguage, job: Job): Promise<Outcome> {
  let worker: Worker;
  try {
    worker = await start(language);
  } catch {
    return {
      problem: "The language could not be downloaded. Check your connection and try again.",
    };
  }
  const id = nextId++;
  return new Promise((resolve) => {
    const finish = (outcome: Outcome) => {
      clearTimeout(timer);
      worker.removeEventListener("message", onMessage);
      worker.removeEventListener("error", onError);
      resolve(outcome);
    };
    const stop = (problem: string) => {
      worker.terminate();
      engines.delete(language);
      finish({ problem });
    };
    const timer = setTimeout(
      () => stop("Your program ran for too long, so it was stopped."),
      LIMIT_MS,
    );
    const onError = () => stop("The program could not run in this browser.");
    const onMessage = (event: MessageEvent<{ id?: number; output?: string }>) => {
      if (event.data.id === id && event.data.output !== undefined)
        finish(JSON.parse(event.data.output) as Outcome);
    };
    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", onError);
    worker.postMessage({ id, input: JSON.stringify(job) });
  });
}

const lines = (text: string) => text.replace(/\r/g, "").split("\n");
const tidy = (text: string) =>
  lines(text)
    .map((line) => line.trimEnd())
    .join("\n")
    .trimEnd();

/** What the server would answer for such a task, worked out in the browser. */
export async function execBackend(
  files: Files,
  checks: readonly Check[],
  language: BackendLanguage,
): Promise<ExecResult> {
  const failed = (problem: string, printed = ""): ExecResult => ({
    results: checks.map((check) => ({
      label: check.label,
      passed: false,
      ...wanted(check),
      got: `error: ${problem.split("\n")[0] ?? problem}`,
    })),
    printed: printed ? tidy(printed).split("\n") : [],
    problems: [problem],
    table: null,
  });
  if (isServerTask(checks)) {
    const requests = checks.map((check) => {
      const first = check.kind === "call" ? check.args[0] : null;
      return check.kind === "call" && check.fn === EVAL_FN ? { exec: first } : first;
    });
    const { problem, printed = "", answers } = await run(language, { files, requests });
    if (problem || !answers) return failed(problem || "The server did not start.", printed);
    return {
      results: await askServer(checks, (_, index) =>
        Promise.resolve(answers[index] ?? { ok: false, error: "The server stopped." }),
      ),
      printed: printed ? tidy(printed).split("\n") : [],
      problems: [],
      table: null,
    };
  }
  // A program that reads text and prints text: once for each thing typed at it.
  const typed = checks.map((check) => {
    const first = check.kind === "call" ? check.args[0] : undefined;
    return typeof first === "string" ? first : "";
  });
  const ran = new Map<string, Outcome>();
  for (const stdin of new Set(typed.length ? typed : [""]))
    ran.set(stdin, await run(language, { files, stdin }));
  const first = ran.values().next().value;
  if (first?.problem && !first.printed && checks.length === 0) return failed(first.problem);
  const results = checks.map((check, i): CheckResult => {
    const { problem, printed = "" } = ran.get(typed[i] ?? "") ?? { problem: "It did not run." };
    if (check.kind === "output")
      return problem
        ? {
            label: check.label,
            passed: false,
            expected: check.expected.join("\n"),
            got: `error: ${problem}`,
          }
        : judgeOutput(check, lines(printed));
    if (check.kind === "call")
      return judgeCall(
        check,
        problem ? { ok: false, error: problem } : { ok: true, value: tidy(printed) },
      );
    return { label: check.label, passed: false, got: "This check does not apply here." };
  });
  return {
    results,
    printed: [
      ...(first?.printed ? tidy(first.printed).split("\n") : []),
      ...(first?.problem ? first.problem.split("\n") : []),
    ],
    problems: [],
    table: null,
  };
}
