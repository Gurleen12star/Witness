import type { Turn } from "./interviewer.js";

/**
 * What an interviewer asks while somebody works: questions read out of the code they wrote and the
 * way they went about it, not a fixed list. No model is needed, so practice stays free.
 */
export type LiveQuestion = { id: string; text: string };

const LOOP = /^\s*(?:for|while)\b/;
const indent = (line: string) => /^\s*/.exec(line)?.[0].length ?? 0;

/** Whether a loop stands inside another one, in Python or in a language with braces. */
export function hasNestedLoop(code: string): boolean {
  const lines = code.split("\n").filter((line) => line.trim() && !/^\s*(?:#|\/\/)/.test(line));
  const open: number[] = [];
  for (const line of lines) {
    const at = indent(line);
    while (open.length && at <= (open.at(-1) ?? 0)) open.pop();
    if (!LOOP.test(line)) continue;
    if (open.length) return true;
    open.push(at);
  }
  return false;
}

/** The function that calls itself, if there is one. */
export function recursiveName(code: string): string | null {
  for (const [, a, b, c] of code.matchAll(
    /(?:def\s+(\w+)|function\s+(\w+)|\b(?:int|long|bool|boolean|void|string|String|auto)\s+(\w+))\s*\(/g,
  )) {
    const name = a ?? b ?? c;
    if (name && (code.match(new RegExp(`\\b${name}\\s*\\(`, "g")) ?? []).length > 1) return name;
  }
  return null;
}

/** Questions about code as it stands, the sharpest first. */
export function codeQuestions(code: string): LiveQuestion[] {
  const out: LiveQuestion[] = [];
  const add = (id: string, text: string) => out.push({ id, text });
  const self = recursiveName(code);
  if (hasNestedLoop(code))
    add(
      "nested",
      "I see a loop inside a loop. How many steps is that for a hundred thousand items, and can you lose one of them?",
    );
  if (self && !/memo|cache|lru_cache|\bdp\b/i.test(code))
    add(
      "recursion",
      `${self} calls itself. How deep can it go, and does it work out the same thing twice?`,
    );
  if (/\bsort(?:ed)?\s*\(/i.test(code))
    add("sort", "You sort the data. What does the sort cost, and what does the order give you?");
  if (
    /\bset\s*\(|new Set\b|new Map\b|\bdict\b|= ?\{\}|unordered_map|HashMap|Counter\(|defaultdict/.test(
      code,
    )
  )
    add(
      "hash",
      "You keep a hash map or a set. What do you gain by it, what does it cost in memory, and when is it slow?",
    );
  if (/%\s*(?:1000000007|MOD)|\bmid\b/.test(code))
    add("mid", "You cut the range in the middle. How do you know the loop always ends?");
  if (
    /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}|except(?:\s+Exception)?\s*:\s*(?:\n\s*)?pass\b/.test(code)
  )
    add("swallow", "This catches an error and says nothing. Who finds out when it happens?");
  if (!/\bif\b/.test(code))
    add("edges", "I don't see a check for special cases. What happens with an empty input?");
  add(
    "test",
    "Your code is in. Which input would you try next to break it, and what should come out?",
  );
  add("change", "If the input no longer fitted in memory, what would you change first?");
  return out;
}

/** What the interviewer can see of the work in a repository. */
export type WorkSeen = {
  /** Seconds since the work began, and since anything last happened. */
  seconds: number;
  quiet: number;
  edited: boolean;
  /** The student asked the assistant for a plan, or wrote to it at all. */
  planned: boolean;
  prompts: number;
  kept: number;
  rejected: number;
  /** A kept change that nothing has been run after. */
  untested: boolean;
  runs: number;
  /** Tests that pass and fail in the last run; null before the first. */
  tests: { passed: number; failed: number } | null;
};

/** The next thing worth asking about the work, leaving out what's been asked. */
export function workQuestion(seen: WorkSeen, asked: ReadonlySet<string>): LiveQuestion | null {
  const list: (LiveQuestion | false)[] = [
    seen.kept > 0 && {
      id: "kept",
      text: "You kept a change from the assistant. What did you check before you kept it?",
    },
    seen.rejected > 0 && {
      id: "rejected",
      text: "You turned that change down. What was wrong with it?",
    },
    seen.untested &&
      seen.quiet > 20 && {
        id: "untested",
        text: "That change hasn't been run yet. How will you find out whether it works?",
      },
    seen.tests !== null &&
      seen.tests.failed > 0 && {
        id: "failing",
        text: `${seen.tests.failed === 1 ? "A test fails" : `${String(seen.tests.failed)} tests fail`}. What's your first guess, and how would you check it?`,
      },
    seen.tests !== null &&
      seen.tests.failed === 0 &&
      seen.tests.passed > 0 && {
        id: "passing",
        text: "The tests you can see pass. Which case do they not cover?",
      },
    seen.edited &&
      !seen.planned && {
        id: "plan",
        text: "You've started changing files. In two sentences, what's your plan?",
      },
    seen.quiet > 90 && {
      id: "quiet",
      text: "Tell me what you're looking at right now, and what you're trying to find out.",
    },
    seen.seconds > 60 &&
      !seen.edited && {
        id: "read",
        text: "You're reading first, good. Which file do you think has to change, and why that one?",
      },
  ];
  return (
    list.find((entry): entry is LiveQuestion => entry !== false && !asked.has(entry.id)) ?? null
  );
}

/** How the student worked with the assistant: framing, judging and steering, each out of 5. */
export type AiFluency = { name: "Framing" | "Judging" | "Steering"; score: number; note: string }[];
export function aiFluency(work: {
  prompts: readonly string[];
  plannedFirst: boolean;
  decisions: readonly { kept: boolean; flawed: boolean }[];
  testedAfterKeeping: boolean;
}): AiFluency | null {
  if (!work.prompts.length) return null;
  const clear =
    work.prompts.filter((text) => text.trim().split(/\s+/).length >= 8).length /
    work.prompts.length;
  const right = work.decisions.filter((entry) => entry.kept !== entry.flawed).length;
  const fooled = work.decisions.filter((entry) => entry.kept && entry.flawed).length;
  const of5 = (share: number) => Math.max(1, Math.min(5, Math.round(1 + share * 4)));
  return [
    {
      name: "Framing",
      score: of5(clear * 0.6 + (work.plannedFirst ? 0.4 : 0)),
      note: !work.plannedFirst
        ? "Ask for a plan before you ask for code: a wrong direction is cheap to change then."
        : clear < 0.6
          ? "Say more in each request: the goal, the file, and what must not change."
          : "You gave the assistant a plan to follow and enough to go on.",
    },
    {
      name: "Judging",
      score: work.decisions.length ? of5(right / work.decisions.length) : 2,
      note: fooled
        ? `${fooled === 1 ? "One change" : `${String(fooled)} changes`} you kept had a fault in it. Read a change line by line before you keep it.`
        : work.decisions.length
          ? "You kept what was sound and turned down what wasn't."
          : "No change was offered to you to judge. Try the Agent mode, then review what it gives.",
    },
    {
      name: "Steering",
      score: of5((work.testedAfterKeeping ? 0.6 : 0) + (work.prompts.length > 1 ? 0.4 : 0.2)),
      note: work.testedAfterKeeping
        ? "You ran the tests after keeping a change, which is what makes the speed safe."
        : "Run the tests after every change you keep, before asking for the next one.",
    },
  ];
}

export type SectionScore = { title: string; score: number | null; answers: number };

const BY_VERDICT = { right: 95, partly: 60, wrong: 25 };
/** One score for each part of an interview, from its answers; null when none could be judged. */
export function sectionScores(
  turns: readonly (Turn & { part?: string; score?: number })[],
): SectionScore[] {
  const parts = new Map<string, (typeof turns)[number][]>();
  for (const turn of turns) {
    const part = turn.part ?? "Interview";
    parts.set(part, [...(parts.get(part) ?? []), turn]);
  }
  return [...parts].map(([title, list]) => {
    const marks = list.flatMap((turn) =>
      turn.score !== undefined ? [turn.score * 10] : turn.verdict ? [BY_VERDICT[turn.verdict]] : [],
    );
    return {
      title,
      answers: list.length,
      score: marks.length ? Math.round(marks.reduce((a, b) => a + b, 0) / marks.length) : null,
    };
  });
}
