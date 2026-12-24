/**
 * Witty watching the code: what to say, if anything, about the work so far. The API asks a
 * language model first; this is the built-in judgement it falls back on, and what the preview
 * uses. It reads the last run and the code itself, so it can tell a right first line from a
 * wrong one, and notice a student who has stopped. It never writes the answer.
 */

export type WatchSignal = "idle" | "run" | "check";

export type WatchInput = {
  signal: WatchSignal;
  /** Lesson, task (hints only until submitted) or a repo round. */
  mode: "lesson" | "task" | "repo";
  files: Record<string, string | undefined>;
  activeFile: string;
  /** What the task started with, to tell the student's lines from the starter. */
  starter: Record<string, string | undefined>;
  /** Seconds since the last keystroke. */
  idleSeconds: number;
  run: {
    passed: number;
    total: number;
    errors: { text: string; line?: number | undefined }[];
    failing: { label: string; expected?: string | undefined; got?: string | undefined }[];
  } | null;
};

export type WatchVerdict = "on-track" | "mistake" | "stuck" | "done" | "empty";

export type WatchReply = {
  /** Whether Witty should say anything now. */
  speak: boolean;
  verdict: WatchVerdict;
  /** The line the remark is about, when there is one. */
  line: number | null;
  text: string;
};

/** Lines the student wrote, with their numbers: everything not already in the starter. */
export function ownLines(code: string, starter: string): { line: number; text: string }[] {
  const given = new Set(
    starter
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  );
  return code
    .split("\n")
    .map((text, index) => ({ line: index + 1, text: text.trim() }))
    .filter((entry) => entry.text && !given.has(entry.text) && !/^(\/\/|#)/.test(entry.text));
}

const PAIRS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

/** The first line with a bracket closed that was never opened, which no later typing can fix. */
function strayCloser(code: string): number | null {
  const stack: string[] = [];
  let quote: string | null = null;
  const lines = code.split("\n");
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? "";
    for (let at = 0; at < line.length; at++) {
      const char = line[at] ?? "";
      if (quote) {
        if (char === "\\") at++;
        else if (char === quote) quote = null;
        continue;
      }
      if (char === "/" && line[at + 1] === "/") break;
      if (char === '"' || char === "'" || char === "`") quote = char;
      else if (char === "(" || char === "[" || char === "{") stack.push(char);
      else if (char in PAIRS) {
        if (stack[stack.length - 1] !== PAIRS[char]) return index + 1;
        stack.pop();
      }
    }
    if (quote !== "`") quote = null;
  }
  return null;
}

/** A function the starter declares that the student's code no longer has. */
function renamedFunction(code: string, starter: string): string | null {
  const names = [...starter.matchAll(/(?:function\s+|def\s+)([A-Za-z_]\w*)/g)].map((m) => m[1]);
  return names.find((name) => name && !new RegExp(`\\b${name}\\b`).test(code)) ?? null;
}

const STUCK_SECONDS = 45;

/** What Witty says about the work so far, by the rules for where the student is. */
export function watchCode(input: WatchInput): WatchReply {
  const code = input.files[input.activeFile] ?? "";
  const starter = input.starter[input.activeFile] ?? "";
  const mine = ownLines(code, starter);
  const quiet = (verdict: WatchVerdict, text = ""): WatchReply => ({
    speak: false,
    verdict,
    line: null,
    text,
  });
  const say = (verdict: WatchVerdict, text: string, line: number | null = null): WatchReply => ({
    speak: true,
    verdict,
    line,
    text,
  });

  const run = input.run;
  if (run && run.total > 0 && run.passed === run.total && run.errors.length === 0) {
    return input.signal === "check"
      ? say(
          "done",
          "Every test you can see passes. Before you submit: what would an empty input or a very large one do?",
        )
      : quiet("done");
  }

  const error = run?.errors[0];
  // Nothing is wrong with the code: it needs a server, and this page has none.
  if (error?.text.includes("Sign in to Witness")) return quiet("on-track");
  if (error) {
    return say(
      "mistake",
      `Your last run stopped with "${error.text.slice(0, 120)}"${error.line ? ` on line ${error.line}` : ""}. Fix that line first; the tests can't run past it.`,
      error.line ?? null,
    );
  }

  const renamed = renamedFunction(code, starter);
  if (renamed && mine.length > 0) {
    return say(
      "mistake",
      `The tests call \`${renamed}\`, and your code doesn't define it any more. Keep that name exactly.`,
    );
  }
  const stray = strayCloser(code);
  if (stray) {
    return say(
      "mistake",
      `Line ${stray} closes a bracket that was never opened. Check the brackets on that line.`,
      stray,
    );
  }
  if (mine.length === 0) {
    if (input.signal === "check")
      return say(
        "empty",
        "Nothing of yours yet. Start with the first step of your plan: what does the code need to know first?",
      );
    if (input.idleSeconds >= STUCK_SECONDS * 2)
      return say(
        "stuck",
        "Not sure where to start? Say the first step out loud, or open Plan with Witty and write it in plain words.",
      );
    return quiet("empty");
  }

  const last = mine[mine.length - 1];
  if (run && run.failing[0]) {
    const failing = run.failing[0];
    const detail =
      failing.expected !== undefined
        ? ` It wanted ${failing.expected}, and got ${failing.got ?? "nothing"}.`
        : "";
    if (input.signal === "run" || input.signal === "check") {
      return say(
        "mistake",
        `"${failing.label}" doesn't pass yet.${detail} Which of your lines makes that value?`,
      );
    }
  }

  if (input.signal === "check" || (input.signal === "idle" && input.idleSeconds >= STUCK_SECONDS)) {
    const few = mine.length <= 2;
    return say(
      input.signal === "check" ? "on-track" : "stuck",
      few
        ? `Line ${last?.line} looks fine as far as it goes: nothing in it is wrong yet. What's the next step it needs? Press Run any time to see how far it gets.`
        : `You've written ${mine.length} lines and nothing is broken so far. Press Run: the tests will show which step is next.`,
      last?.line ?? null,
    );
  }
  return quiet("on-track");
}
