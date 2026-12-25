import type { Language } from "./highlight";

/**
 * The hands-on demo: one short exercise per track, each missing a single line that the student
 * writes themselves. Witness gives hints in three steps (a nudge, then the shape, then the answer)
 * and explains every run, the way the product does. Pure data and logic, no DOM.
 */

export type TrackId = "web" | "ai-ml" | "data" | "dsa" | "fundamentals" | "hft";

export type Verdict = "correct" | "almost" | "wrong" | "empty";

export type RunResult = {
  verdict: Verdict;
  /** What the program printed, line by line. */
  output: readonly string[];
  /** Witness's explanation, pointing at what happened. */
  explanation: string;
};

type Rule = { match: RegExp; output: readonly string[]; explanation: string };

/**
 * One idea inside the student's line. The flowchart draws it once the typed line contains it,
 * and until then the side comment shows its tip.
 */
export type Stage = { label: string; tip: string; match: RegExp };

/**
 * A box in the flowchart. The kind sets its colour and shape: data the program starts with, a
 * loop, a yes/no check, an ordinary step, or the output.
 */
export type FlowNode = {
  label: string;
  kind: "data" | "loop" | "check" | "step" | "output";
  /** Text on the arrow leaving this box, such as "yes" after a check. */
  edge?: string;
};

export type Flow = {
  /** Boxes before the student's line, in plain words. */
  before: readonly FlowNode[];
  /** The ideas the student's line is made of, in typing order. */
  line: readonly Stage[];
  /** Boxes after it; an output box shows what the program printed once it runs. */
  after: readonly FlowNode[];
};

export type Exercise = {
  track: TrackId;
  /** Plain-language name and one line on what the track is, for students new to all of it. */
  name: string;
  about: string;
  language: Language;
  task: string;
  /** Code lines; the blank line is where the student types. */
  before: readonly string[];
  after: readonly string[];
  /** Indentation shown before the blank, so the student types only the code. */
  indent: string;
  placeholder: string;
  /** The line as an expert would type it; ghost writing predicts from this. */
  solution: string;
  flow: Flow;
  hints: readonly [nudge: string, shape: string, answer: string];
  correct: Rule;
  /** Answers that run but are not quite right, checked before `wrong`. */
  almost: readonly Rule[];
  wrong: readonly Rule[];
  fallback: Omit<Rule, "match">;
  /** Compare answers case-insensitively (SQL keywords). */
  ignoreCase?: boolean;
};

export const exercises: readonly Exercise[] = [
  {
    track: "web",
    name: "Web development",
    about: "Make websites and apps that people use every day.",
    language: "JavaScript",
    task: "Add up the prices in a shopping cart.",
    before: [
      "// Show the total price of the cart",
      "const prices = [199, 499, 99];",
      "let total = 0;",
      "for (const price of prices) {",
    ],
    after: ["}", 'console.log("Total: ₹" + total);'],
    indent: "  ",
    placeholder: "add price to total",
    solution: "total += price;",
    flow: {
      before: [
        { label: "prices = 199, 499, 99", kind: "data" },
        { label: "total starts at 0", kind: "data" },
        { label: "for each price in the cart", kind: "loop" },
      ],
      line: [
        {
          label: "take total",
          tip: "Start with the variable that keeps the sum.",
          match: /^total/,
        },
        {
          label: "add to it",
          tip: "How do you add something to total?",
          match: /^total(\+=|=total\+)/,
        },
        {
          label: "this price",
          tip: "Add what? The price from this loop.",
          match: /^total(\+=|=total\+)price/,
        },
      ],
      after: [{ label: "print the total", kind: "output" }],
    },
    hints: [
      "Each time the loop runs, total should grow by one price.",
      "Use the += operator:  total += ____;",
      "total += price;",
    ],
    correct: {
      match: /^(total\+=price|total=total\+price|total=price\+total)$/,
      output: ["Total: ₹797"],
      explanation:
        "Line 5 ran three times and added 199, 499 and 99. You wrote it yourself, so Witness marks it as understood.",
    },
    almost: [],
    wrong: [
      {
        match: /^total=price$/,
        output: ["Total: ₹99"],
        explanation:
          "Line 5 replaced total each time instead of adding to it, so only the last price, 99, was left.",
      },
      {
        match: /^total\+=prices$/,
        output: ["Total: ₹0199,499,99"],
        explanation:
          "Line 5 added the whole list instead of one price, so JavaScript joined them as text.",
      },
    ],
    fallback: {
      output: ["Total: ₹0"],
      explanation: "total never changed: line 5 has to add each price to it.",
    },
  },
  {
    track: "ai-ml",
    name: "AI/ML",
    about: "Teach computers to learn from data, from simple models to chatbots.",
    language: "Python",
    task: "Find the average marks of a class. Every model starts with numbers like this.",
    before: ["# Average marks of the class", "marks = [72, 85, 90, 64]"],
    after: ['print("Average:", average)'],
    indent: "",
    placeholder: "average = ...",
    solution: "average = sum(marks) / len(marks)",
    flow: {
      before: [{ label: "marks = 72, 85, 90, 64", kind: "data" }],
      line: [
        { label: "average =", tip: "Name the result: average = ...", match: /^average=/ },
        {
          label: "total of marks",
          tip: "First add all the marks together.",
          match: /^average=\(?sum\(marks\)/,
        },
        {
          label: "divide by count",
          tip: "Now divide by how many marks there are.",
          match: /^average=\(?sum\(marks\)\)?\/(len\(marks\)|4)/,
        },
      ],
      after: [{ label: "print the average", kind: "output" }],
    },
    hints: [
      "An average is the total divided by how many there are.",
      "Python has sum() and len():  average = sum(____) / len(____)",
      "average = sum(marks) / len(marks)",
    ],
    correct: {
      match: /^average=\(?sum\(marks\)\)?\/\(?len\(marks\)\)?$/,
      output: ["Average: 77.75"],
      explanation:
        "sum(marks) gave 311 and len(marks) gave 4, so the average is 77.75. It works for any class size.",
    },
    almost: [
      {
        match: /^average=\(?sum\(marks\)\)?\/4$/,
        output: ["Average: 77.75"],
        explanation:
          "Right answer today, but 4 is fixed. When a fifth student joins, it breaks. Use len(marks) instead.",
      },
    ],
    wrong: [
      {
        match: /^average=sum\(marks\)$/,
        output: ["Average: 311"],
        explanation: "You added the marks but did not divide by how many students there are.",
      },
      {
        match: /^average=len\(marks\)$/,
        output: ["Average: 4"],
        explanation:
          "len(marks) counts the students. The average also needs their total, sum(marks).",
      },
    ],
    fallback: {
      output: ["NameError: name 'average' is not defined"],
      explanation: "Line 3 has to create average from the marks before line 4 can print it.",
    },
  },
  {
    track: "dsa",
    name: "Data structures and algorithms",
    about: "The structures and patterns every coding round asks for.",
    language: "Python",
    task: "Find two prices that add up to a gift card, looking at each price once.",
    before: [
      "seen = {}  # price: where we saw it",
      "for i, price in enumerate(prices):",
      "    need = gift - price",
    ],
    after: ["        print(seen[need], i)", "        break", "    seen[price] = i"],
    indent: "    ",
    placeholder: "have we seen the price we need?",
    solution: "if need in seen:",
    flow: {
      before: [
        { label: "take the next price", kind: "loop" },
        { label: "work out the price it needs", kind: "step" },
      ],
      line: [
        {
          label: "ask a question",
          tip: "Start with if: this only happens sometimes.",
          match: /^if/,
        },
        {
          label: "is the needed price in seen?",
          tip: "A dictionary answers “is it in there?” at once: need in seen.",
          match: /^if\(?needinseen/,
        },
      ],
      after: [
        { label: "yes: print both places and stop", kind: "step" },
        { label: "the two places", kind: "output" },
      ],
    },
    hints: [
      "The dictionary remembers every price so far. Ask it whether the needed one is there.",
      "Check for a key with in:  if need in ____:",
      "if need in seen:",
    ],
    correct: {
      match: /^if\(?needinseen\)?:$/,
      output: ["1 3", "4 prices looked at, not 6 pairs"],
      explanation:
        "At index 3 the price is 30 and the card needs 70, which line 7 saved at index 1. One pass, and no second loop.",
    },
    almost: [
      {
        match: /^if\(?needinseen\)?$/,
        output: ["SyntaxError: expected ':'"],
        explanation: "The question is right. In Python an if ends with a colon.",
      },
    ],
    wrong: [
      {
        match: /^if\(?needinprices\)?:?$/,
        output: ["KeyError: 90"],
        explanation:
          "That searches the whole list again, so it finds prices the dictionary hasn't saved yet. Ask seen instead.",
      },
    ],
    fallback: {
      output: ["IndentationError: unexpected indent"],
      explanation:
        "Line 5 is indented, so line 4 has to be a question that decides whether it runs.",
    },
  },
  {
    track: "fundamentals",
    name: "Fundamentals",
    about: "Operating systems, networks, databases, OOP and the design of big apps.",
    language: "Python",
    task: "Make a profile page load fast by remembering it in a cache.",
    before: [
      "# Check the fast cache before the slow database",
      "def get_profile(user_id):",
      "    if user_id in cache:",
    ],
    after: [
      "    profile = database.load(user_id)  # slow: 200 ms",
      "    cache[user_id] = profile",
      "    return profile",
    ],
    indent: "        ",
    placeholder: "use the cached profile",
    solution: "return cache[user_id]",
    flow: {
      before: [
        { label: "someone opens a profile", kind: "step" },
        { label: "is it already in the cache?", kind: "check", edge: "yes" },
      ],
      line: [
        {
          label: "yes: stop here",
          tip: "If it's in the cache, end the function now.",
          match: /^return/,
        },
        {
          label: "send the cached profile",
          tip: "Return what the cache holds for this user.",
          match: /^returncache(\[user_id\]|\.get\(user_id\))/,
        },
      ],
      after: [
        { label: "no: load from the database (slow) and save it", kind: "step" },
        { label: "time each visit", kind: "output" },
      ],
    },
    hints: [
      "If the profile is already in the cache, the function can stop here.",
      "Send back what the cache holds:  return cache[____]",
      "return cache[user_id]",
    ],
    correct: {
      match: /^returncache\[user_id\]$/,
      output: ["1st visit: 200 ms (database)", "2nd visit: 1 ms (cache)"],
      explanation:
        "The second visit found the profile in the cache and returned at line 4, skipping the database. 200 times faster.",
    },
    almost: [
      {
        match: /^returncache\.get\(user_id\)$/,
        output: ["1st visit: 200 ms (database)", "2nd visit: 1 ms (cache)"],
        explanation:
          "That works too. cache[user_id] is enough here, because line 3 already checked the key is there.",
      },
    ],
    wrong: [
      {
        match: /^(cache\[user_id\]|pass|profile=cache\[user_id\])$/,
        output: ["1st visit: 200 ms (database)", "2nd visit: 200 ms (database)"],
        explanation:
          "Line 4 found the profile but did not return it, so the code fell through to the slow database every time.",
      },
    ],
    fallback: {
      output: ["1st visit: 200 ms (database)", "2nd visit: 200 ms (database)"],
      explanation: "The cache was never used: line 4 has to return the cached profile.",
    },
  },
  {
    track: "hft",
    name: "HFT and low-level",
    about: "Write very fast code close to the machine, used by trading firms.",
    language: "C++",
    task: "Read the best price from an order book without copying the whole book.",
    before: ["// Called a million times a second", "double best_price("],
    after: ["    return book.front().price;", "}"],
    indent: "    ",
    placeholder: "type of book",
    solution: "const OrderBook& book) {",
    flow: {
      before: [{ label: "best_price is called", kind: "step" }],
      line: [
        {
          label: "read-only",
          tip: "This function only reads the book. Which keyword says that?",
          match: /const/i,
        },
        { label: "the book's type", tip: "What type is the book?", match: /orderbook/i },
        {
          label: "no copy (&)",
          tip: "Use & so the book is not copied.",
          match: /orderbook(const)?&/i,
        },
      ],
      after: [
        { label: "read the front price", kind: "step" },
        { label: "time each call", kind: "output" },
      ],
    },
    hints: [
      "Passing an object normally makes a full copy. You only want to read it.",
      "Pass it by reference, read-only:  const ________& book) {",
      "const OrderBook& book) {",
    ],
    correct: {
      match: /^(constorderbook&book|orderbookconst&book)\)?\{?$/i,
      output: ["best_price: 3 ns per call"],
      explanation:
        "const OrderBook& lets the function read the book where it is, with no copy. That is why it takes 3 nanoseconds.",
    },
    almost: [
      {
        match: /^orderbook&book\)?\{?$/i,
        output: ["best_price: 3 ns per call"],
        explanation:
          "Fast, and no copy. Add const so this function can never change the book by mistake.",
      },
    ],
    wrong: [
      {
        match: /^(orderbookbook|constorderbookbook)\)?\{?$/i,
        output: ["best_price: 4.2 ms per call"],
        explanation:
          "This copies all 1 million orders on every call, which is why it is a million times slower.",
      },
    ],
    fallback: {
      output: ["error: expected parameter declarator"],
      explanation: "Line 2 needs the parameter's type and name, ending with ) {",
    },
  },
  {
    track: "data",
    name: "Data analyst",
    about: "Find answers hidden in data, with SQL, Excel and charts.",
    language: "SQL",
    task: "Find which city has the most orders.",
    before: ["-- Orders per city, most first", "SELECT city, COUNT(*) AS orders", "FROM orders"],
    after: ["ORDER BY orders DESC;"],
    indent: "",
    placeholder: "group the rows",
    solution: "GROUP BY city",
    flow: {
      before: [
        { label: "take every order", kind: "data" },
        { label: "keep city and a count", kind: "step" },
      ],
      line: [
        {
          label: "group rows",
          tip: "COUNT(*) needs rows grouped together first.",
          match: /^groupby/,
        },
        { label: "by city", tip: "Group by which column?", match: /^groupbycity/ },
      ],
      after: [
        { label: "sort, most orders first", kind: "step" },
        { label: "show the table", kind: "output" },
      ],
    },
    hints: [
      "COUNT(*) needs to know which rows belong together.",
      "Put rows with the same city together:  GROUP BY ____",
      "GROUP BY city",
    ],
    correct: {
      match: /^groupbycity;?$/,
      output: ["city       orders", "Delhi       412", "Mumbai      389", "Bengaluru   356"],
      explanation:
        "GROUP BY city made one group per city, so COUNT(*) counted each city's orders. Delhi has the most.",
    },
    almost: [],
    wrong: [
      {
        match: /^groupbyorders;?$/,
        output: ["ERROR: aggregate functions are not allowed in GROUP BY"],
        explanation: "orders is the count itself. Group by the column you want one row for: city.",
      },
      {
        match: /^where.*$/,
        output: ['ERROR: column "city" must appear in the GROUP BY clause'],
        explanation: "A filter alone is not enough. COUNT(*) per city needs GROUP BY city.",
      },
    ],
    fallback: {
      output: ['ERROR: column "city" must appear in the GROUP BY clause'],
      explanation: "The database cannot count per city until you group the rows by city on line 4.",
    },
    ignoreCase: true,
  },
];

/** Removes what does not change meaning: spaces, a trailing semicolon, quote style and, for SQL, case. */
export function normalise(input: string, exercise: Pick<Exercise, "ignoreCase">): string {
  let text = input.trim().replace(/\s+/g, "").replace(/'/g, '"');
  if (exercise.ignoreCase) text = text.toLowerCase();
  return text.replace(/;$/, "");
}

/** Runs the student's line: the verdict, the output and Witness's explanation. */
export function runExercise(exercise: Exercise, input: string): RunResult {
  if (!input.trim()) {
    return {
      verdict: "empty",
      output: [],
      explanation: "Type the missing line first, or ask for a hint.",
    };
  }
  const text = normalise(input, exercise);
  const pick = (verdict: Verdict, rule: Omit<Rule, "match">): RunResult => ({
    verdict,
    output: rule.output,
    explanation: rule.explanation,
  });
  if (exercise.correct.match.test(text)) return pick("correct", exercise.correct);
  const almost = exercise.almost.find((rule) => rule.match.test(text));
  if (almost) return pick("almost", almost);
  const wrong = exercise.wrong.find((rule) => rule.match.test(text));
  return pick("wrong", wrong ?? exercise.fallback);
}
