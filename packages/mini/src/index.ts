import type { MiniLanguage } from "./ast.js";
import { MiniSyntaxError } from "./ast.js";
import { Compiler } from "./compile.js";
import { cppLibrary } from "./lib-cpp.js";
import { javaLibrary } from "./lib-java.js";
import { Cls, LIMITS, Machine, type Limits } from "./machine.js";
import { parse } from "./parse.js";
import type { Step } from "./record.js";
import { MiniRuntimeError, Obj, resetIds, Seq, Text, Thrown, type Value } from "./values.js";

export type { MiniLanguage } from "./ast.js";
export { brief, type Shown, type Step } from "./record.js";
export { narrate } from "./narrate.js";
export { PYTHON_TRACER } from "./python-tracer.js";
export { runSolve, type SolveArg, type SolveKind, type SolveRun } from "./solve.js";

export type MiniError = {
  /** `syntax` stops the program before it starts, `runtime` while it runs, `timeout` when it goes on too long. */
  kind: "syntax" | "runtime" | "timeout";
  message: string;
  line: number;
};
export type MiniRun = {
  out: string;
  err: string;
  error: MiniError | null;
  /** Every line that ran, when asked for. */
  steps: Step[];
  /** True when the run was longer than what's kept. */
  cut: boolean;
};
export type MiniOptions = {
  /** What's typed at the program. */
  input?: string;
  /** Records each step for a simulation. */
  record?: boolean;
  limits?: Partial<Limits>;
};

/** Reads a program and gives a machine that's ready to run it. Throws MiniSyntaxError. */
export function load(
  code: string | readonly string[],
  language: MiniLanguage,
  options: MiniOptions = {},
) {
  resetIds();
  const m = new Machine(language, { ...LIMITS, ...options.limits });
  m.in.text = options.input ?? "";
  m.lib = language === "java" ? javaLibrary(m) : cppLibrary(m);
  const compiler = new Compiler(m);
  compiler.load(parse(m.lib.prelude, language === "java" ? "java" : "cpp"), true);
  const starts = (typeof code === "string" ? [code] : code).flatMap((part) =>
    compiler.load(
      parse(part, language, typeof code === "string" ? [] : [...m.classes.keys()]),
      false,
    ),
  );
  return { m, compiler, starts };
}

/** Runs a whole program, from its main. Never throws: what went wrong is in the answer. */
export function run(code: string, language: MiniLanguage, options: MiniOptions = {}): MiniRun {
  let m: Machine | null = null;
  try {
    const loaded = load(code, language, options);
    m = loaded.m;
    m.recording = options.record ?? false;
    const { starts } = loaded;
    const frame = m.frame(null);
    m.stack.push(frame);
    if (language === "java") {
      if (starts.length > 0) for (const s of starts) s.run(frame);
      else {
        const main = [...m.classes.values()].find(
          (c) => !c.given && c.decl.methods.some((d) => d.name === "main" && d.fixed),
        );
        const loose = m.functions.get("main")?.[0];
        if (main) {
          m.ready(main);
          const method = main.methods.get("main")?.[0];
          if (method)
            m.invoke(
              method,
              null,
              method.params.length ? [{ v: new Seq([], "array"), r: null }] : [],
            );
        } else if (loose) m.invoke(loose, null, []);
        else
          throw new MiniSyntaxError(
            "There is no main method, so the program has no place to start.",
            1,
          );
      }
    } else {
      m.quiet += 1;
      for (const s of starts) s.run(frame);
      m.quiet -= 1;
      const main = m.functions.get("main")?.[0];
      if (!main)
        throw new MiniSyntaxError(
          "There is no main function, so the program has no place to start.",
          1,
        );
      const args: { v: Value; r: null }[] = main.params.length
        ? [
            { v: 1, r: null },
            { v: new Seq([], "array"), r: null },
          ]
        : [];
      m.invoke(main, null, args);
      if (m.destroys) for (const ref of [...m.globals.values()].reverse()) m.destroy(ref.v);
    }
    return answer(m, null);
  } catch (error) {
    return answer(m, toError(error, m));
  }
}

function answer(m: Machine | null, error: MiniError | null): MiniRun {
  if (!m) return { out: "", err: "", error, steps: [], cut: false };
  return { out: m.out.text, err: m.err.text, error, steps: m.steps, cut: m.full };
}

/** What stopped a program, in words a student can use. Null when it only called exit(). */
export function toError(error: unknown, m: Machine | null): MiniError | null {
  if (error instanceof MiniSyntaxError)
    return { kind: "syntax", message: error.message, line: error.line };
  if (error instanceof MiniRuntimeError) {
    if (error.type === "exit") return null;
    const line = error.line || (m?.line ?? 0);
    if (error.type === "timeout") return { kind: "timeout", message: error.message, line };
    return {
      kind: "runtime",
      message: m?.java && error.type ? `${error.type}: ${error.message}` : error.message,
      line,
    };
  }
  if (error instanceof Thrown) {
    const { value } = error;
    let text = "The program threw an error that nothing caught.";
    if (m && value instanceof Obj && value.cls instanceof Cls) {
      if (m.java) text = m.str(value);
      else if (value.cls.is("exception")) {
        const what = m.callMethod(value, "what", []);
        text = `${value.cls.name}: ${what instanceof Text ? what.s : String(what)}`;
      } else text = `The program threw a ${value.cls.name} that nothing caught.`;
    } else if (m) text = `The program threw ${m.brief(value)} and nothing caught it.`;
    return { kind: "runtime", message: text, line: error.line || (m?.line ?? 0) };
  }
  if (error instanceof RangeError && /call stack/i.test(error.message))
    return {
      kind: "runtime",
      message:
        "A function calls itself too many times: the call stack is full. Does it have a case where it stops?",
      line: m?.line ?? 0,
    };
  return {
    kind: "runtime",
    message: error instanceof Error ? error.message : "The program stopped.",
    line: m?.line ?? 0,
  };
}
