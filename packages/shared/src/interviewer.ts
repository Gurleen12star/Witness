import { markWritten, type WrittenMark } from "./written.js";
import type { WrittenPoint } from "./curriculum.js";

/**
 * Witty as an interviewer, the way an AI interview round works: one question at a time, a
 * follow-up that probes what the answer left out, and a report scored on a fixed rubric with the
 * student's own words as evidence. It runs in the browser with no model, so practice is free;
 * the API can put a language model behind the same shapes.
 */

export type InterviewKind =
  "technical" | "machine-coding" | "system-design" | "behavioural" | "depth" | "hr" | "project";

/** Whether an answer is right, as the interviewer judged it; null when it couldn't tell. */
export type Verdict = "right" | "partly" | "wrong" | null;

export type Turn = {
  question: string;
  answer: string;
  followUp?: boolean;
  /** Code written for the answer, in a coding round. */
  code?: string;
  verdict?: Verdict;
  /** The interviewer's one-line reason for the verdict. */
  why?: string;
};

/** What the browser noticed during an interview, as counts. */
export type InterviewIntegrity = {
  pasteBlocked: number;
  tabHidden: number;
  windowBlur: number;
  fullscreenExit: number;
  /** A big block of text appeared at once without pasting (an extension, autofill, a script). */
  burst: number;
  /** Answers typed faster than a person types, sustained. */
  tooFast: number;
};

export const emptyInterviewIntegrity = (): InterviewIntegrity => ({
  pasteBlocked: 0,
  tabHidden: 0,
  windowBlur: 0,
  fullscreenExit: 0,
  burst: 0,
  tooFast: 0,
});

/** How much the signals weigh, and the words a student sees for each. */
export const INTERVIEW_SIGNALS: Record<
  keyof InterviewIntegrity,
  { label: string; weight: number }
> = {
  pasteBlocked: { label: "Pasting into an answer was tried", weight: 3 },
  tabHidden: { label: "Left the interview tab", weight: 2 },
  windowBlur: { label: "Switched to another window", weight: 1 },
  fullscreenExit: { label: "Left full screen", weight: 2 },
  burst: { label: "A long answer appeared all at once", weight: 3 },
  tooFast: { label: "An answer was typed faster than people type", weight: 2 },
};

/** Clean, worth a look, or flagged: the sum of the weighted signals. */
export function integrityLevel(signals: InterviewIntegrity): "clean" | "review" | "flagged" {
  const score = (Object.keys(signals) as (keyof InterviewIntegrity)[]).reduce(
    (sum, key) => sum + signals[key] * INTERVIEW_SIGNALS[key].weight,
    0,
  );
  return score === 0 ? "clean" : score < 5 ? "review" : "flagged";
}

export type RubricLine = {
  name: "Problem solving" | "Communication" | "Depth" | "Judgment";
  /** 1 to 5. */
  score: number;
  /** A short quote from the student's answers that shows it, when there is one. */
  evidence: string | null;
  tip: string;
};

export type InterviewReport = {
  /** 0 to 100. */
  overall: number;
  verdict: "Strong" | "Promising" | "Keep practising";
  rubric: RubricLine[];
  /** Words spoken or typed, across every answer. */
  words: number;
  /** How many answers were judged right, partly right and wrong, when there was a judge. */
  correctness?: { right: number; partly: number; wrong: number };
  /** One paragraph of overall feedback, when a language model wrote the report. */
  summary?: string;
};

const wordsOf = (text: string) => text.trim().split(/\s+/).filter(Boolean);
const has = (text: string, pattern: RegExp) => pattern.test(text.toLowerCase());

const COMPLEXITY =
  /\b(o\(|big o|complexity|linear|quadratic|log ?n|time and space|faster|slower)\b/;
const EDGES =
  /\b(empty|null|zero|negative|duplicate|edge|large|overflow|invalid|single|one item)\b/;
const STEPS = /\b(first|then|next|after that|finally|step|start by)\b/;
const REASON = /\b(because|so that|since|which means|the reason|that's why)\b/;
const TRADEOFF =
  /\b(trade-?off|instead|but|however|downside|on the other hand|cost|versus|vs\.?)\b/;
const NUMBERS = /\d/;
const ACTION =
  /\b(i (?:did|decided|built|wrote|fixed|asked|led|took|chose|changed|spoke|made|learned|planned))\b/;
const RESULT =
  /\b(result|outcome|in the end|finally|learned|improved|reduced|increased|saved|shipped|we got)\b/;
const SITUATION =
  /\b(when|during|in my|at my|last (?:year|semester)|project|internship|hackathon|team)\b/;
const SCALE =
  /\b(users|requests|traffic|load|scale|million|thousand|per second|qps|cache|replica|shard|queue)\b/;
const TECH =
  /\b(api|database|index|cache|react|node|sql|query|component|state|hash|array|tree|graph|server|client|thread|async|promise|test)\b/g;

/**
 * The follow-up to ask, if the answer leaves something out. One per question; null when the
 * answer is complete enough to move on.
 */
export function followUpFor(kind: InterviewKind, question: string, answer: string): string | null {
  const words = wordsOf(answer).length;
  const text = answer.toLowerCase();
  if (words < 12) return "Could you say more? Walk me through it step by step.";
  if (kind === "technical") {
    if (!has(text, COMPLEXITY) && /complex|faster|approach|find|solve/i.test(question))
      return "What's the time and space complexity of that approach?";
    if (!has(text, EDGES))
      return "Which inputs could break it? Name one edge case and what you'd do.";
  }
  if (kind === "machine-coding") {
    if (!has(text, /\b(state|props|component|hook|event)\b/))
      return "Which component owns the state here, and how does the change reach the screen?";
    if (!has(text, EDGES) && !has(text, /\b(loading|error|empty)\b/))
      return "What does the user see while it loads, when it fails, and when there's nothing to show?";
  }
  if (kind === "system-design") {
    if (!has(text, SCALE))
      return "Put a number on it: how many users or requests a second, and what changes at that size?";
    if (!has(text, TRADEOFF)) return "What's the trade-off in that choice? What would you give up?";
  }
  if (kind === "behavioural") {
    if (!has(text, ACTION)) return "What did you do yourself, not the team? Say it with 'I'.";
    if (!has(text, RESULT)) return "How did it end? What was the result, and what did you learn?";
    if (!has(text, SITUATION)) return "Set the scene: when was this, and what was at stake?";
  }
  if (kind === "depth" || kind === "project") {
    if (!has(text, REASON)) return "Why that choice? What else did you consider, and why not that?";
    if (!has(text, TRADEOFF) && !has(text, EDGES))
      return "What's the weakest part of it, and how would you fix it with another week?";
  }
  return null;
}

const clampScore = (value: number) => Math.max(1, Math.min(5, Math.round(value)));

/** The shortest sentence from the answers that matches, cut to a quotable length. */
function quote(turns: Turn[], pattern: RegExp): string | null {
  const sentences = turns
    .flatMap((turn) => turn.answer.split(/(?<=[.!?])\s+/))
    // What Witty wrote for work that was handed in isn't something the student said.
    .filter((sentence) => !/^(?:My code is in the editor|It passes \d)/.test(sentence))
    .filter((sentence) => pattern.test(sentence.toLowerCase()) && wordsOf(sentence).length >= 4)
    .sort((a, b) => a.length - b.length);
  const found = sentences[0];
  if (!found) return null;
  const words = wordsOf(found);
  return words.length > 18 ? `${words.slice(0, 18).join(" ")}…` : found;
}

/**
 * Scores an interview on the same four lines for every student: problem solving, communication,
 * depth and judgment, each with evidence from their own answers and one thing to try next time.
 */
export function scoreInterview(kind: InterviewKind, turns: Turn[]): InterviewReport {
  const answered = turns.filter((turn) => turn.answer.trim());
  const all = answered.map((turn) => turn.answer).join(" \n ");
  const words = wordsOf(all).length;
  const perAnswer = answered.length ? words / answered.length : 0;
  const count = (pattern: RegExp) =>
    answered.filter((turn) => pattern.test(turn.answer.toLowerCase())).length;
  const share = (pattern: RegExp) => (answered.length ? count(pattern) / answered.length : 0);
  const techTerms = new Set(all.toLowerCase().match(TECH) ?? []).size;

  const behavioural = kind === "behavioural" || kind === "hr";
  const solving = behavioural
    ? 1 + share(SITUATION) * 1.5 + share(ACTION) * 1.5 + share(RESULT) * 1
    : 1 + share(STEPS) * 1.2 + share(EDGES) * 1.4 + share(COMPLEXITY) * 1.4;
  const communication =
    1 +
    Math.min(2, perAnswer / 35) +
    share(STEPS) * 1 +
    (perAnswer > 220 ? -0.5 : 0) +
    share(REASON) * 0.5;
  const depth = 1 + Math.min(2.5, techTerms / 3) + share(NUMBERS) * 1.5;
  const judgment = 1 + share(TRADEOFF) * 2.2 + share(REASON) * 1.8;

  const rubric: RubricLine[] = [
    {
      name: "Problem solving",
      score: clampScore(solving),
      evidence: behavioural
        ? quote(answered, ACTION)
        : (quote(answered, STEPS) ?? quote(answered, EDGES)),
      tip: behavioural
        ? "Tell each story as situation, what you did, and the result, in that order."
        : "Say your plan in steps before details, then name an edge case and the complexity.",
    },
    {
      name: "Communication",
      score: clampScore(communication),
      evidence: quote(answered, STEPS) ?? quote(answered, REASON),
      tip:
        perAnswer < 40
          ? "Answers were short. Aim for a minute: the idea, an example, and why."
          : perAnswer > 220
            ? "Answers ran long. Lead with the point, then add detail if asked."
            : "Good length. Signpost more: 'first', 'then', 'the reason is'.",
    },
    {
      name: "Depth",
      score: clampScore(depth),
      evidence: quote(answered, NUMBERS) ?? quote(answered, TECH),
      tip: "Use the precise term and a number where you can: '200 ms', 'O(n)', 'an index on email'.",
    },
    {
      name: "Judgment",
      score: clampScore(judgment),
      evidence: quote(answered, TRADEOFF) ?? quote(answered, REASON),
      tip: "Give one reason for each choice and one thing it costs. Interviewers listen for trade-offs.",
    },
  ];
  const total = rubric.reduce((sum, line) => sum + line.score, 0);
  const coverage = turns.length ? answered.length / turns.length : 0;
  const judged = answered.filter((turn) => turn.verdict);
  const said = Math.round(((total - 4) / 16) * 100);
  // Where the answers were judged, being right counts as much as saying it well.
  const right =
    judged.reduce(
      (sum, turn) => sum + (turn.verdict === "right" ? 1 : turn.verdict === "partly" ? 0.55 : 0),
      0,
    ) / Math.max(1, judged.length);
  const mark = judged.length ? said * 0.4 + right * 100 * 0.6 : said;
  const overall = Math.round(mark * (0.5 + coverage / 2));
  return {
    overall,
    verdict: overall >= 70 ? "Strong" : overall >= 45 ? "Promising" : "Keep practising",
    rubric,
    words,
    ...(judged.length
      ? {
          correctness: {
            right: judged.filter((turn) => turn.verdict === "right").length,
            partly: judged.filter((turn) => turn.verdict === "partly").length,
            wrong: judged.filter((turn) => turn.verdict === "wrong").length,
          },
        }
      : {}),
  };
}

/** An answer against what a good one holds. */
export type Judged = {
  verdict: Verdict;
  /** 0 to 10. */
  score: number;
  mark: WrittenMark;
  /** The ideas that weren't there, in order. */
  missing: string[];
  why: string;
};

/**
 * Judges an answer on the ideas it holds, with no language model: right with nearly all of them,
 * partly right with some. The reason names what was there and what wasn't.
 */
export function judgeAnswer(answer: string, points: readonly WrittenPoint[]): Judged {
  const mark = markWritten(answer, points);
  const missing = mark.points.filter((point) => !point.found).map((point) => point.label);
  const share = mark.max ? mark.score / mark.max : 0;
  const verdict: Verdict = share >= 0.74 ? "right" : share >= 0.3 ? "partly" : "wrong";
  const why =
    mark.score === 0
      ? `Not there yet: a good answer covers ${list(missing)}.`
      : missing.length === 0
        ? "Every idea a good answer needs is there."
        : `You covered ${list(mark.points.filter((point) => point.found).map((point) => point.label))}. Still missing: ${list(missing)}.`;
  return { verdict, score: Math.round(share * 10), mark, missing, why };
}

const list = (items: string[]): string =>
  items.length < 2
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join("; ")}; and ${items[items.length - 1] ?? ""}`;

/** A short idea can be named; a long one would give the answer away. */
const PROBES = [
  (idea: string) => `Good so far. And what about ${idea}?`,
  (idea: string) => `I'd like to hear one more thing. How does ${idea} come in here?`,
  (idea: string) => `You left something out. What would you say about ${idea}?`,
];
const WIDER = [
  "Good so far. There's one more thing I'd expect here. What else matters?",
  "Can you make that concrete? Give me one real example, with the numbers or names in it.",
  "Suppose a colleague disagrees with you. What would they say, and what's your answer?",
];
/** The interviewer's next question when an idea is missing, or null when nothing is. */
export function probeFor(judged: Judged, turn: number): string | null {
  const missing = judged.missing[0];
  if (!missing) return null;
  if (judged.mark.score === 0)
    return "Let's take it step by step. What does the main word in the question mean, in your own words?";
  return /^(?:an?|the)\s/i.test(missing) && missing.split(/\s+/).length <= 5
    ? (PROBES[turn % PROBES.length] ?? PROBES[0]!)(
        `${missing[0]?.toLowerCase() ?? ""}${missing.slice(1).replace(/[.?!]$/, "")}`,
      )
    : (WIDER[turn % WIDER.length] ?? null);
}

/** Hints for a question, each a little more than the one before; the last gives the start away. */
export function hintsFor(points: readonly WrittenPoint[], model: string): string[] {
  const first = /^.*?[.:;](?=\s|$)/.exec(model)?.[0] ?? model;
  return [
    `A good answer has ${points.length} parts. Begin with: ${points[0]?.label ?? "the main idea"}.`,
    `The parts are: ${points.map((point) => point.label).join("; ")}.`,
    `It could start like this: “${first}” Go on in your own words.`,
  ];
}

/**
 * Questions about a student's own project, from its files: what it uses, how it's laid out and
 * what it leaves out. Each asks for reasons, the way a project deep dive does.
 */
export function projectQuestions(files: Record<string, string>): string[] {
  const paths = Object.keys(files);
  const lower = paths.map((path) => path.toLowerCase());
  const packageJson = files[paths.find((path) => /(^|\/)package\.json$/.test(path)) ?? ""];
  let dependencies: string[] = [];
  try {
    const parsed = packageJson ? (JSON.parse(packageJson) as Record<string, unknown>) : {};
    dependencies = [
      ...Object.keys((parsed.dependencies as Record<string, string>) ?? {}),
      ...Object.keys((parsed.devDependencies as Record<string, string>) ?? {}),
    ];
  } catch {
    dependencies = [];
  }
  const uses = (name: string) =>
    dependencies.some((dep) => dep === name || dep.startsWith(`${name}/`));
  const questions: string[] = [];
  const readme = paths.find((path) => /readme/i.test(path));
  questions.push(
    readme
      ? "Your README describes the project. In one minute, what problem does it solve and who uses it?"
      : "There's no README. In one minute, what does this project do, and who is it for?",
  );
  const framework = [
    "next",
    "react",
    "vue",
    "@angular/core",
    "express",
    "fastify",
    "django",
    "flask",
  ].find((name) => uses(name) || lower.some((path) => path.includes(name)));
  if (framework)
    questions.push(
      `You built it with ${framework.replace("@angular/core", "Angular")}. Why that, and what would change if you'd picked something else?`,
    );
  const route = paths.find((path) => /(routes?|controllers?|api)\//i.test(path));
  if (route)
    questions.push(
      `Walk me through what happens when a request reaches ${route}: where is the input checked, and what happens if it's wrong?`,
    );
  const db = ["mongoose", "pg", "mysql2", "prisma", "sequelize", "sqlite3", "firebase"].find(uses);
  if (db || lower.some((path) => /schema|models?\//.test(path)))
    questions.push(
      `How is your data stored${db ? ` with ${db}` : ""}? Show me one table or model and why it's shaped that way.`,
    );
  if (uses("jsonwebtoken") || uses("bcrypt") || lower.some((path) => /auth/.test(path)))
    questions.push(
      "How do users log in, and where are passwords and tokens kept? What would an attacker try first?",
    );
  const hasTests = lower.some((path) => /(\.test\.|\.spec\.|tests?\/)/.test(path));
  questions.push(
    hasTests
      ? "You have tests. Which bug did a test catch, or would have caught, and what don't they cover?"
      : "There are no tests. Which part would you test first, and how?",
  );
  if (lower.some((path) => /\.env|config/.test(path)))
    questions.push("How do you keep secrets such as API keys out of the code and out of Git?");
  questions.push(
    "If a thousand people used it at once, what would break first, and how would you find out?",
  );
  questions.push(
    "What was the hardest bug you hit while building it, and how did you track it down?",
  );
  return questions.slice(0, 8);
}
