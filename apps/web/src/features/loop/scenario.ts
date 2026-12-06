/**
 * The "one loop" walkthrough: a real bug taken through Run, Ask why, Understand and Defend.
 * A student discount code typed in lower case never applies. Pure data and helpers, no DOM.
 */

export type CodeLine = { number: number; code: string };

/** One moment of a recorded run: the line that ran and the values at that point. */
export type Moment = { line: number; values: readonly (readonly [name: string, value: string])[] };

export type Run = {
  moments: readonly Moment[];
  /** Lines that never ran in this run. */
  skipped: readonly number[];
  returned: string;
};

export const FILE_NAME = "checkout.py";
export const EXPECTED = "1080";

const ORIGINAL_CONDITION = '    if code == "STUDENT10":';

export const code: readonly CodeLine[] = [
  { number: 1, code: "def checkout(cart, code):" },
  { number: 2, code: "    total = sum(item.price for item in cart)" },
  { number: 3, code: "    discount = 0" },
  { number: 4, code: ORIGINAL_CONDITION },
  { number: 5, code: "        discount = total * 0.10" },
  { number: 6, code: "    return total - discount" },
  { number: 7, code: "" },
  { number: 8, code: 'checkout(cart, code="student10")' },
];

const start = [["code", '"student10"']] as const;
const withTotal = [...start, ["total", "1200"]] as const;
const withDiscount = [...withTotal, ["discount", "0"]] as const;

export const firstRun: Run = {
  moments: [
    { line: 8, values: start },
    { line: 2, values: withTotal },
    { line: 3, values: withDiscount },
    { line: 4, values: [...withDiscount, ['code == "STUDENT10"', "False"]] },
    { line: 6, values: [...withDiscount, ["returned", "1200"]] },
  ],
  skipped: [5],
  returned: "1200",
};

/** The same run after the student's fix. */
export const fixedRun: Run = {
  moments: [
    { line: 8, values: start },
    { line: 2, values: withTotal },
    { line: 3, values: withDiscount },
    { line: 4, values: [...withDiscount, ['code.upper() == "STUDENT10"', "True"]] },
    { line: 5, values: [...withTotal, ["discount", "120.0"]] },
    { line: 6, values: [...withTotal, ["discount", "120.0"], ["returned", "1080.0"]] },
  ],
  skipped: [],
  returned: "1080.0",
};

/** Evidence in an answer: a line, and the moment of the run it points to. */
export type Citation = { label: string; line: number; moment: number };

export type Question = {
  id: string;
  text: string;
  answer: string;
  citations: readonly Citation[];
  /** The question that leads to the bug. */
  key?: boolean;
};

export const questions: readonly Question[] = [
  {
    id: "why-not",
    text: "Why didn't the discount apply?",
    key: true,
    answer:
      'Line 4 compared "student10" with "STUDENT10". Python compares text letter by letter, including upper and lower case, so the check was False and line 5, which sets the discount, never ran.',
    citations: [
      { label: "Line 4: the check was False", line: 4, moment: 3 },
      { label: "Line 5: never ran", line: 5, moment: 3 },
      { label: "Line 8: code was lower case", line: 8, moment: 0 },
    ],
  },
  {
    id: "total",
    text: "Why is the total 1200?",
    answer:
      "Line 2 added the price of every item in the cart: 1200. That part is right. The problem comes later, at line 4.",
    citations: [{ label: "Line 2: total = 1200", line: 2, moment: 1 }],
  },
  {
    id: "returned",
    text: "Why did it return 1200, not 1080?",
    key: true,
    answer:
      "Line 6 returned total minus discount, and discount was still 0, because line 5 never ran. The check on line 4 was False.",
    citations: [
      { label: "Line 6: returned 1200", line: 6, moment: 4 },
      { label: "Line 3: discount stayed 0", line: 3, moment: 2 },
    ],
  },
];

export type Choice = { id: string; text: string; correct: boolean; feedback: string };

/** Understand, part one: predict before you change anything. */
export const prediction = {
  question: 'If the customer had typed "STUDENT10" in capitals, what would checkout return?',
  choices: [
    {
      id: "1200",
      text: "1200",
      correct: false,
      feedback: "Not quite. With capitals, line 4 would be True and line 5 would run.",
    },
    {
      id: "1080",
      text: "1080",
      correct: true,
      feedback:
        "Right. Line 4 would be True, line 5 would set a discount of 120, and 1200 − 120 = 1080.",
    },
    {
      id: "120",
      text: "120",
      correct: false,
      feedback: "That is the discount itself. Line 6 returns the total minus the discount.",
    },
  ] satisfies Choice[],
} as const;

const FIX_TEXT = '    if code.upper() == "STUDENT10":';

/** Understand, part two: choose the fix for line 4. */
export const fixes = {
  question: "Now fix line 4 so the code works however the customer types it.",
  choices: [
    {
      id: "upper",
      text: FIX_TEXT,
      correct: true,
      feedback: "That works for student10, Student10 and STUDENT10 alike.",
    },
    {
      id: "lower-literal",
      text: '    if code == "student10":',
      correct: false,
      feedback: 'This fixes today\'s run but breaks "STUDENT10". The case problem just moves.',
    },
    {
      id: "remove-check",
      text: "    if True:",
      correct: false,
      feedback:
        "Now everyone gets the discount, with any code or none. The check is there for a reason.",
    },
  ] satisfies Choice[],
} as const;

export const FIXED_CONDITION = FIX_TEXT;

/** Defend: the question an examiner would ask about the student's own fix. */
export const viva = {
  question: 'Examiner: "Why did you use .upper() instead of checking for "student10"?"',
  choices: [
    {
      id: "any-case",
      text: "Customers can type the code in any case. upper() turns every version into STUDENT10, so one check matches them all.",
      correct: true,
      feedback:
        "That is the answer an examiner wants: what the problem was and why your fix covers every case.",
    },
    {
      id: "faster",
      text: "Because upper() makes the code run faster.",
      correct: false,
      feedback: "Speed is not the reason. Think about what the customer might type.",
    },
    {
      id: "rule",
      text: "Because strings in Python must be in capitals.",
      correct: false,
      feedback: "Python allows any case. The issue is that comparisons are case-sensitive.",
    },
  ] satisfies Choice[],
} as const;

/** The code as it stands: line 4 replaced once the student has fixed it. */
export function currentCode(fixed: boolean): readonly CodeLine[] {
  return code.map((line) =>
    line.number === 4 && fixed ? { ...line, code: FIXED_CONDITION } : line,
  );
}

/** Lines that have run up to and including the given moment. */
export function linesRunBy(run: Run, moment: number): ReadonlySet<number> {
  return new Set(run.moments.slice(0, moment + 1).map((m) => m.line));
}
