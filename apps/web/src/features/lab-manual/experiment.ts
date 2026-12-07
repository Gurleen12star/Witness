/**
 * The lab manual demo's content: one experiment from an uploaded manual, and the five parts of
 * the practical file the student learns to write for it. Nothing is handed over to copy; each
 * part is built by the student with a nudge when they go wrong.
 */

export const manual = {
  file: "CS101 Lab Manual.pdf",
  experiments: [
    "Print your name and roll number",
    "Add two numbers",
    "Find the largest of three numbers",
    "Check whether a number is even or odd",
    "Print the multiplication table of a number",
  ],
  /** The experiment this demo walks through, counted from 0. */
  chosen: 2,
  problem:
    "Write a program that reads three numbers and prints the largest of them. Write the aim, algorithm, flowchart, program, output and result in your practical file.",
} as const;

export type Part = "aim" | "algorithm" | "flowchart" | "program" | "result";

/** The parts of a practical file, in the order they are written. */
export const parts: readonly { id: Part; name: string; teaches: string }[] = [
  { id: "aim", name: "Aim", teaches: "What the experiment does, in one sentence." },
  { id: "algorithm", name: "Algorithm", teaches: "The steps in plain words, in order." },
  { id: "flowchart", name: "Flowchart", teaches: "The algorithm as a picture." },
  { id: "program", name: "Program", teaches: "Each step of the algorithm, as code." },
  { id: "result", name: "Output and result", teaches: "What it printed, and what that proves." },
];

/* ---------------------------------------------------------------- Aim */

export type Language = "C" | "Python";
export const LANGUAGES: readonly Language[] = ["C", "Python"];

export const AIM_TARGETS = ["largest", "smallest", "average"] as const;
export type AimTarget = (typeof AIM_TARGETS)[number];

/** Whether the aim names what the problem asks for, and if not, a nudge back to the problem. */
export function checkAim(target: AimTarget | null): { ok: boolean; nudge?: string } {
  if (target === null) return { ok: false };
  if (target === "largest") return { ok: true };
  return {
    ok: false,
    nudge: `Read the problem on the left again. Does it ask for the ${target}?`,
  };
}

export const aimSentence = (language: Language, target: AimTarget = "largest") =>
  `To write a program in ${language} to find the ${target} of three numbers.`;

/* ---------------------------------------------------------------- Algorithm */

/** The algorithm in order, each step with the nudge shown if a different step is picked first. */
export const algorithm: readonly { text: string; nudge: string }[] = [
  { text: "Start.", nudge: "Every algorithm begins the same way. Look for the shortest step." },
  {
    text: "Read three numbers a, b and c.",
    nudge: "You can't compare numbers you don't have yet. What has to happen first?",
  },
  {
    text: "If a is greater than both b and c, a is the largest.",
    nudge: "Now you have the numbers. Check the first one against the other two.",
  },
  {
    text: "Otherwise, if b is greater than c, b is the largest.",
    nudge: "a wasn't the largest. Which two numbers are left to compare?",
  },
  {
    text: "Otherwise, c is the largest.",
    nudge: "If neither a nor b was the largest, what is left?",
  },
  { text: "Print the largest number.", nudge: "You know the answer now. What do you do with it?" },
  { text: "Stop.", nudge: "Every algorithm ends the same way." },
];

/** The order the steps are first shown in: mixed up, but the same every time. */
export const SHUFFLED = [4, 1, 6, 3, 0, 5, 2] as const;

/** Whether `picked` is the next step after `placed` steps, with a nudge if not. */
export function checkStep(placed: number, picked: number): { ok: boolean; nudge?: string } {
  if (picked === placed) return { ok: true };
  return { ok: false, nudge: algorithm[placed]?.nudge ?? "" };
}

/* ---------------------------------------------------------------- Flowchart */

export type Shape = "terminal" | "io" | "process" | "decision";

/** The four flowchart shapes a practical file uses, and when to draw each. */
export const shapes: readonly { id: Shape; name: string; use: string }[] = [
  { id: "terminal", name: "Oval", use: "Start and Stop" },
  { id: "io", name: "Parallelogram", use: "Read input or print output" },
  { id: "process", name: "Rectangle", use: "Work something out" },
  { id: "decision", name: "Diamond", use: "Ask a yes or no question" },
];

/** The boxes the student places themselves, in order, with the shape each needs. */
export const shapeQuestions: readonly { node: string; label: string; shape: Shape; why: string }[] =
  [
    {
      node: "read",
      label: "Read a, b, c",
      shape: "io",
      why: "Reading input is drawn as a parallelogram.",
    },
    {
      node: "first",
      label: "a > b and a > c?",
      shape: "decision",
      why: "A yes or no question is a diamond, with one arrow for yes and one for no.",
    },
    { node: "stop", label: "Stop", shape: "terminal", why: "Start and Stop are always ovals." },
  ];

/* ---------------------------------------------------------------- Program */

/** One line of the program, and the step of the algorithm it comes from (1 to 7), if any. */
export type ProgramLine = { code: string; step?: number; blank?: boolean };

export const BLANK = "____";

export const programs: Record<Language, readonly ProgramLine[]> = {
  C: [
    { code: "#include <stdio.h>" },
    { code: "int main() {", step: 1 },
    { code: "    int a, b, c;" },
    { code: '    scanf("%d %d %d", &a, &b, &c);', step: 2 },
    { code: "    if (a > b && a > c)", step: 3 },
    { code: '        printf("Largest is %d", a);', step: 6 },
    { code: `    else if (${BLANK})`, step: 4, blank: true },
    { code: '        printf("Largest is %d", b);', step: 6 },
    { code: "    else", step: 5 },
    { code: '        printf("Largest is %d", c);', step: 6 },
    { code: "    return 0;", step: 7 },
    { code: "}" },
  ],
  Python: [
    { code: "a = int(input())", step: 2 },
    { code: "b = int(input())", step: 2 },
    { code: "c = int(input())", step: 2 },
    { code: "if a > b and a > c:", step: 3 },
    { code: '    print("Largest is", a)', step: 6 },
    { code: `elif ${BLANK}:`, step: 4, blank: true },
    { code: '    print("Largest is", b)', step: 6 },
    { code: "else:", step: 5 },
    { code: '    print("Largest is", c)', step: 6 },
  ],
};

export const CONDITIONS = ["b < c", "b > c", "a > c"] as const;
export type Condition = (typeof CONDITIONS)[number];

export function checkCondition(condition: Condition): { ok: boolean; nudge?: string } {
  if (condition === "b > c") return { ok: true };
  if (condition === "b < c") {
    return {
      ok: false,
      nudge: "That picks b when it is smaller. Step 4 says: if b is greater than c.",
    };
  }
  return { ok: false, nudge: "a is already ruled out here. Step 4 compares b with c." };
}

/* ---------------------------------------------------------------- Output and result */

/** What the program prints for these numbers, exactly as the student's program would. */
/** The range of a C int, which is what the program reads. */
const INT_MIN = -2_147_483_648;
const INT_MAX = 2_147_483_647;

/**
 * Reads what the student typed as the program would: a whole number in the range of an int.
 * Anything else (1.5, 1e5, a number too big for an int) returns null, because the real program
 * would print something different from what this page shows.
 */
export function readInt(typed: string): number | null {
  const text = typed.trim();
  if (!/^-?\d{1,10}$/.test(text)) return null;
  const value = Number(text);
  return value >= INT_MIN && value <= INT_MAX ? value : null;
}

export function run(a: number, b: number, c: number): string {
  const largest = a > b && a > c ? a : b > c ? b : c;
  return `Largest is ${largest}`;
}

export const RESULTS = [
  {
    text: "The output is correct for these three numbers.",
    ok: false,
    nudge: "True, but only for one run. A result says the program works, for any three numbers.",
  },
  {
    text: "The program to find the largest of three numbers was written, run and its output verified.",
    ok: true,
    nudge: "",
  },
] as const;
