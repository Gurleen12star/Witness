import {
  narrate,
  run,
  runSolve,
  type MiniError,
  type MiniLanguage,
  type SolveArg,
  type SolveKind,
  type Step,
} from "@witness/mini";

export type MiniJob =
  | { do: "run"; language: MiniLanguage; code: string; inputs: string[]; record?: boolean }
  | {
      do: "solve";
      language: "cpp" | "java";
      code: string;
      fn: { name: string; params: SolveKind[]; returns: SolveKind };
      args: SolveArg[];
    };
export type MiniAnswer = {
  out: string;
  err: string;
  error: MiniError | null;
  steps: Step[];
  cut: boolean;
  value?: SolveArg | undefined;
};

/** One job, done here and now. The worker calls it, and the page when it can have no worker. */
export function work(job: MiniJob): MiniAnswer[] {
  if (job.do === "solve") {
    const got = runSolve(job.code, job.language, job.fn, job.args, { record: true });
    return [{ ...got, err: "", steps: narrate(got.steps, job.code) }];
  }
  return job.inputs.map((input) => {
    const got = run(job.code, job.language, { input, record: job.record ?? false });
    return { ...got, steps: job.record ? narrate(got.steps, job.code) : [] };
  });
}
