/**
 * Witty's logic coach: reads a plan written or spoken in plain words, splits it into steps,
 * names what kind each is, and reviews it against the task the way a mentor would: what's there,
 * what's missing, and questions that lead the student to it. It never writes code or the answer.
 * It runs anywhere (browser, server, tests) with no model; a language model can add to it.
 */
import type { Flowchart, FlowEdge, FlowNode } from "./flowchart.js";
import { MAX_LABEL } from "./flowchart.js";

export type StepKind = "input" | "output" | "decision" | "loop" | "process";

export type PlanStep = { text: string; kind: StepKind };

export type LogicReview = {
  steps: PlanStep[];
  /** 0 to 100: how ready the plan is to turn into code. */
  score: number;
  verdict: "ready" | "almost" | "start";
  /** What the plan already does well. At most six. */
  strengths: string[];
  /** Questions that lead to what's missing, most important first. At most four. */
  questions: string[];
};

const MAX_STEPS = 20;

/** Splits free text, typed or spoken, into steps: by lines, numbers, sentences and "then". */
export function splitSteps(text: string): string[] {
  const cleaned = text
    .replace(/\r/g, "")
    .replace(/^\s*(?:\d+[.)]|[-*•])\s+/gm, "\n")
    .replace(/\s+(?:and then|then|after that|next|finally|lastly)\b[,:]?\s+/gi, "\n")
    .replace(/(?:^|\s)(?:first(?:ly)?|to start|start by)\b[,:]?\s+/gi, "\n")
    .replace(/([.;!?])\s+/g, "$1\n");
  return cleaned
    .split("\n")
    .map((step) => step.replace(/[.;,:]+$/, "").trim())
    .filter((step) => step.length > 1)
    .slice(0, MAX_STEPS);
}

const has = (text: string, ...words: string[]) =>
  words.some((word) => new RegExp(`(^|[^a-z])${word}`, "i").test(text));

/** What kind of step a sentence is, judged by its verbs. */
export function classifyStep(text: string): StepKind {
  const step = text.toLowerCase();
  if (
    has(
      step,
      "for each",
      "for every",
      "loop",
      "repeat",
      "go through",
      "iterate",
      "while",
      "until",
      "keep going",
      "traverse",
      "visit each",
      "har ek",
    )
  )
    return "loop";
  if (
    has(
      step,
      "if ",
      "check if",
      "check whether",
      "when ",
      "otherwise",
      "else",
      "in case",
      "compare",
      "agar",
    )
  )
    return "decision";
  if (
    has(
      step,
      "print",
      "return",
      "output",
      "show",
      "display",
      "send back",
      "respond",
      "log ",
      "answer is",
      "give back",
    )
  )
    return "output";
  if (
    has(
      step,
      "read",
      "take",
      "get ",
      "input",
      "given",
      "receive",
      "accept",
      "ask the user",
      "load",
      "fetch",
    )
  )
    return "input";
  return "process";
}

type Concept = {
  /** Words in the task that call for it. */
  task: RegExp;
  /** Words in the plan that show it's handled. */
  plan: RegExp;
  found: string;
  ask: string;
};

const CONCEPTS: Concept[] = [
  {
    task: /\b(sum|total|add up|adds? (?:them|all))\b/i,
    plan: /\b(total|sum|add|accumulat|running|plus)\b/i,
    found: "You keep a running total.",
    ask: "Where will you keep the total as you go, and what does it start at?",
  },
  {
    task: /\b(average|mean)\b/i,
    plan: /\b(divide|average|mean|by the count|by how many)\b/i,
    found: "You divide by how many there are.",
    ask: "An average needs two numbers. Which two, and what if there are none?",
  },
  {
    task: /\b(largest|biggest|maximum|max|highest|smallest|minimum|min|lowest)\b/i,
    plan: /\b(largest|biggest|max|highest|smallest|min|lowest|best so far|bigger|smaller|greater|less)\b/i,
    found: "You compare and keep the best so far.",
    ask: "As you look at each item, what do you compare it with, and what do you remember?",
  },
  {
    task: /\b(count|how many|number of)\b/i,
    plan: /\b(count|counter|how many|tally|increase|\+ ?1|plus one)\b/i,
    found: "You count as you go.",
    ask: "What starts at zero, and when does it go up by one?",
  },
  {
    task: /\b(reverse|backwards)\b/i,
    plan: /\b(reverse|backward|from the end|last to first)\b/i,
    found: "You walk it from the end.",
    ask: "Which end do you start from, and where do you stop?",
  },
  {
    task: /\b(sort|order|ascending|descending)\b/i,
    plan: /\b(sort|order|arrange|swap|ascending|descending)\b/i,
    found: "You put the items in order.",
    ask: "Which way should they be ordered, and how do you compare two of them?",
  },
  {
    task: /\b(even|odd|divisible|multiple of)\b/i,
    plan: /\b(even|odd|divisible|remainder|mod|%)\b/i,
    found: "You test divisibility with the remainder.",
    ask: "How can you tell a number is even? What does dividing by 2 leave?",
  },
  {
    task: /\b(find|search|contains|exists|index of|position)\b/i,
    plan: /\b(find|search|look for|match|found|equal|same as|contains)\b/i,
    found: "You say what you're looking for.",
    ask: "What are you looking for, and what do you give back if it isn't there?",
  },
  {
    task: /\b(vowel|character|letter|word|string|text)\b/i,
    plan: /\b(character|letter|char|word|split|each letter)\b/i,
    found: "You work letter by letter or word by word.",
    ask: "Do you go through the text letter by letter or word by word? Does case matter?",
  },
  {
    task: /\b(similar|similarity|cosine|distance|dot product|vector)\b/i,
    plan: /\b(dot|multiply|square|root|norm|length|magnitude|divide)\b/i,
    found: "You break the formula into its parts.",
    ask: "Which parts does the formula need first, and in what order do you combine them?",
  },
];

/**
 * Reviews a plan for a task: the steps and their kinds, a score, what's good, and questions for
 * what's missing. `statement` is the task's text; `examples` its worked examples, if any.
 */
export function reviewLogic(text: string, statement: string, examples = 0): LogicReview {
  const steps = splitSteps(text).map((step) => ({ text: step, kind: classifyStep(step) }));
  const plan = steps.map((step) => step.text).join(" \n ");
  const strengths: string[] = [];
  const questions: string[] = [];
  let points = 0;
  let possible = 0;
  const award = (ok: boolean, weight: number, found: string, ask: string) => {
    possible += weight;
    if (ok) {
      points += weight;
      strengths.push(found);
    } else questions.push(ask);
  };

  if (steps.length === 0) {
    return {
      steps,
      score: 0,
      verdict: "start",
      strengths: [],
      questions: [
        "What's the very first thing your program needs to know?",
        "If you did this by hand on the first example, what would you do first?",
      ],
    };
  }

  award(
    steps.length >= 3,
    1,
    `${steps.length} clear steps.`,
    "Can you break it into at least three smaller steps, one action each?",
  );
  const input = steps.findIndex((step) => step.kind === "input");
  const output = steps.map((step) => step.kind).lastIndexOf("output");
  award(
    input >= 0,
    2,
    "You start from what goes in.",
    "What does your program start with? Name the input first.",
  );
  award(
    output >= 0,
    2,
    "You say what comes out.",
    "What exactly does it give back or print at the end?",
  );
  if (input >= 0 && output >= 0) {
    award(
      input < output,
      1,
      "Input comes before output.",
      "Your plan gives an answer before it reads the input. Which should come first?",
    );
  }
  const needsLoop =
    /\b(each|every|all|list|array|items?|numbers|marks|rows|characters|string|words)\b/i.test(
      statement,
    );
  if (needsLoop) {
    award(
      steps.some((step) => step.kind === "loop"),
      2,
      "You go through the items one by one.",
      "There are several items. How will you visit each one, and when do you stop?",
    );
  }
  for (const concept of CONCEPTS) {
    if (concept.task.test(statement)) award(concept.plan.test(plan), 2, concept.found, concept.ask);
  }
  const edge =
    /\b(empty|zero|none|no items|nothing|negative|missing|invalid|only one|single|edge)\b/i.test(
      plan,
    );
  award(
    edge,
    1,
    "You thought about the edge cases.",
    needsLoop
      ? "What should happen if the list is empty, or has only one item?"
      : "What's the trickiest input you can think of: zero, a negative, or nothing at all?",
  );
  if (examples > 0) {
    award(
      /\b(example|e\.g\.|for instance|like|dry run|check with)\b/i.test(plan),
      1,
      "You check it against an example.",
      "Walk the first example through your steps by hand. Does it give the expected output?",
    );
  }

  const score = possible === 0 ? 0 : Math.round((points / possible) * 100);
  return {
    steps,
    score,
    verdict: score >= 80 ? "ready" : score >= 45 ? "almost" : "start",
    strengths: strengths.slice(0, 6),
    questions: questions.slice(0, 4),
  };
}

const short = (text: string) =>
  text.length > MAX_LABEL ? `${text.slice(0, MAX_LABEL - 1).trimEnd()}…` : text;

/**
 * The plan as a flowchart that follows the rules: Start, a box per step in its shape, Stop. A
 * loop's body runs to the step before the next output and returns to the loop; a decision's
 * "yes" goes to the next step and its "no" skips it.
 */
export function planToFlowchart(steps: PlanStep[]): Flowchart {
  const nodes: FlowNode[] = [{ id: "start", kind: "start", label: "Start", x: 0, y: 0 }];
  const id = (index: number) => (index >= steps.length ? "end" : `s${index + 1}`);
  steps.forEach((step, index) => {
    nodes.push({
      id: id(index),
      kind:
        step.kind === "loop" || step.kind === "decision"
          ? "decision"
          : step.kind === "process"
            ? "process"
            : "io",
      label: short(step.text),
      x: 0,
      y: (index + 1) * 90,
    });
  });
  nodes.push({ id: "end", kind: "end", label: "Stop", x: 0, y: (steps.length + 1) * 90 });

  const next = new Map<number, { to: string; label?: "yes" | "no" }[]>();
  const backTo = new Map<number, number>();
  steps.forEach((step, index) => {
    if (step.kind !== "loop") return;
    let last = index;
    for (let at = index + 1; at < steps.length && steps[at]?.kind !== "output"; at++) last = at;
    if (last > index) {
      backTo.set(last, index);
      next.set(index, [
        { to: id(index + 1), label: "yes" },
        { to: id(last + 1), label: "no" },
      ]);
    }
  });
  steps.forEach((step, index) => {
    if (next.has(index)) return;
    const loop = backTo.get(index);
    if (step.kind === "decision") {
      const after = loop !== undefined ? id(loop) : id(index + 1);
      const skip = loop !== undefined ? id(loop) : id(index + 2);
      next.set(index, [
        { to: after, label: "yes" },
        { to: skip, label: "no" },
      ]);
    } else if (step.kind === "loop") {
      // A loop with no body: still a question, with both ways onward.
      next.set(index, [
        { to: id(index + 1), label: "yes" },
        { to: id(index + 1), label: "no" },
      ]);
    } else {
      next.set(index, [{ to: loop !== undefined ? id(loop) : id(index + 1) }]);
    }
  });

  const edges: FlowEdge[] = [{ id: "e0", from: "start", to: id(0) }];
  for (const [index, exits] of next) {
    for (const exit of exits) {
      edges.push({
        id: `e${edges.length}`,
        from: id(index),
        to: exit.to,
        ...(exit.label ? { label: exit.label } : {}),
      });
    }
  }
  // Branches sit to the side, so arrows don't overlap the column.
  for (const node of nodes) {
    const index = Number(node.id.slice(1)) - 1;
    if (backTo.has(index)) node.x = 160;
  }
  return { nodes, edges };
}
