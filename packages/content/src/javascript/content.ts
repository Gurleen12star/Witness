import type { Lesson, Task } from "@witness/shared";
import { call, chart, check, h, js, list, p, prints, tip, warn } from "../helpers.js";

/** JavaScript, Foundation: modules 1 and 2 (3 and 4 are in loops-functions.ts). Every task asks for a flowchart. */
export const jsLessons: Lesson[] = [
  {
    id: "js-1-1",
    title: "Your first program",
    minutes: 8,
    blocks: [
      p(
        "HTML describes a page; **JavaScript** makes it do things. A JavaScript program is a list of **statements** the computer runs one after another, top to bottom.",
      ),
      p(
        "The first statement everyone learns prints a message. `console.log` shows whatever you give it in the console, under the editor.",
      ),
      js('console.log("Namaste");\nconsole.log(2026);'),
      list([
        'Text goes in quotes and is called a **string**: `"Namaste"`.',
        "Numbers have no quotes: `2026`.",
        "Each statement ends with a semicolon `;`.",
      ]),
      p(
        "Before writing code, plan it as a **flowchart**: the program as a picture. Ovals start and stop it; a parallelogram is input or output, like printing.",
      ),
      {
        type: "flowchart",
        chart: chart(
          [
            ["s", "start", "Start"],
            ["o", "io", "Print Namaste", [1]],
            ["e", "end", "Stop"],
          ],
          [
            ["s", "o"],
            ["o", "e"],
          ],
        ),
        caption: "Print one message",
      },
      tip(
        "Each box in a flowchart becomes one or a few lines of code. Click a box in the editor's flowchart and its lines light up.",
      ),
      {
        type: "tryit",
        language: "javascript",
        code: 'console.log("Hello from JavaScript");',
        prompt: "Print your own name on a second line.",
      },
      check(
        "js-1-1-a",
        "What does `console.log(5 + 3)` print?",
        ["5 + 3", "8", '"8"', "Nothing"],
        1,
        "Without quotes, 5 + 3 is a sum, so it prints 8.",
      ),
    ],
    practice: {
      goal: "Turn the flowchart into code: print Namaste, then print Welcome to Witness.",
      files: { "script.js": "// Turn the flowchart into code\n" },
      flowchart: chart(
        [
          ["s", "start", "Start"],
          ["o1", "io", "Print Namaste", [2]],
          ["o2", "io", "Print Welcome to Witness", [3]],
          ["e", "end", "Stop"],
        ],
        [
          ["s", "o1"],
          ["o1", "o2"],
          ["o2", "e"],
        ],
      ),
    },
  },
  {
    id: "js-1-2",
    title: "Variables keep values",
    minutes: 10,
    blocks: [
      p(
        "A **variable** is a named box that holds a value, so you can use it again. Make one with `let` (can change later) or `const` (never changes).",
      ),
      js(
        'const name = "Asha";\nlet marks = 72;\nmarks = marks + 5;\nconsole.log(name, "scored", marks);',
      ),
      list([
        '`=` puts a value in the box. It doesn\'t mean "equals" here; it means "store".',
        "Names start with a letter and can't have spaces. Write them in camelCase: `totalMarks`.",
        "Use `const` unless the value will change.",
      ]),
      p(
        "To build a message from values, use a **template string**: backticks, with `${…}` around each value.",
      ),
      js('const city = "Pune";\nconsole.log(`I study in ${city}.`);'),
      {
        type: "flowchart",
        chart: chart(
          [
            ["s", "start", "Start"],
            ["a", "process", "name = Asha, marks = 72", [1, 2]],
            ["b", "process", "marks = marks + 5", [3]],
            ["o", "io", "Print name and marks", [4]],
            ["e", "end", "Stop"],
          ],
          [
            ["s", "a"],
            ["a", "b"],
            ["b", "o"],
            ["o", "e"],
          ],
        ),
        caption: "Store, change, print",
      },
      warn(
        "Reading a variable before you create it is an error: `ReferenceError: x is not defined`.",
      ),
      check(
        "js-1-2-a",
        "After `let a = 2; a = a * 5;` what is a?",
        ["2", "5", "10", "a * 5"],
        2,
        "a starts as 2, then becomes 2 × 5 = 10.",
      ),
    ],
    practice: {
      goal: 'Store your name and your college in variables, then print "I am <name> from <college>" with a template string.',
      files: { "script.js": "" },
      flowchart: chart(
        [
          ["s", "start", "Start"],
          ["a", "process", "Store name and college", [1, 2]],
          ["o", "io", "Print the sentence", [3]],
          ["e", "end", "Stop"],
        ],
        [
          ["s", "a"],
          ["a", "o"],
          ["o", "e"],
        ],
      ),
    },
  },
  {
    id: "js-2-1",
    title: "Decisions with if and else",
    minutes: 10,
    blocks: [
      p(
        "Programs make decisions. `if` runs a block of code only when a condition is true; `else` runs when it's false.",
      ),
      js(
        'const n = 7;\nif (n % 2 === 0) {\n  console.log("even");\n} else {\n  console.log("odd");\n}',
      ),
      list([
        "`%` gives the remainder: `7 % 2` is 1.",
        '`===` asks "is it equal?". `!==` asks "is it different?". `<`, `>`, `<=`, `>=` compare sizes.',
        "A single `=` stores; `===` compares. Mixing them up is the most common bug of all.",
      ]),
      p("In a flowchart a decision is a **diamond** with two exits, Yes and No."),
      {
        type: "flowchart",
        chart: chart(
          [
            ["s", "start", "Start"],
            ["a", "process", "n = 7", [1]],
            ["d", "decision", "Is n % 2 === 0?", [2]],
            ["y", "io", "Print even", [3], -1],
            ["n", "io", "Print odd", [5], 1],
            ["e", "end", "Stop"],
          ],
          [
            ["s", "a"],
            ["a", "d"],
            ["d", "y", "yes"],
            ["d", "n", "no"],
            ["y", "e"],
            ["n", "e"],
          ],
        ),
        caption: "Even or odd",
      },
      check(
        "js-2-1-a",
        "What does `10 % 3` give?",
        ["3", "1", "0", "3.33"],
        1,
        "10 divided by 3 is 3 remainder 1.",
      ),
    ],
    practice: {
      goal: 'Turn the flowchart into code: if age is 18 or more, print "Can vote", otherwise print "Too young".',
      files: { "script.js": "const age = 17;\n" },
      flowchart: chart(
        [
          ["s", "start", "Start"],
          ["a", "process", "age = 17", [1]],
          ["d", "decision", "Is age >= 18?", [2]],
          ["y", "io", "Print Can vote", [3], -1],
          ["n", "io", "Print Too young", [5], 1],
          ["e", "end", "Stop"],
        ],
        [
          ["s", "a"],
          ["a", "d"],
          ["d", "y", "yes"],
          ["d", "n", "no"],
          ["y", "e"],
          ["n", "e"],
        ],
      ),
    },
  },
  {
    id: "js-2-2",
    title: "More than two ways: else if, and, or",
    minutes: 11,
    blocks: [
      p(
        "When there are more than two outcomes, chain decisions with `else if`. The first condition that's true wins; the rest are skipped.",
      ),
      js(
        'const temp = 31;\nif (temp > 35) {\n  console.log("Very hot");\n} else if (temp > 25) {\n  console.log("Warm");\n} else {\n  console.log("Pleasant");\n}',
      ),
      p("Combine conditions with `&&` (and: both must be true) and `||` (or: either is enough)."),
      js('if (marks >= 0 && marks <= 100) {\n  console.log("valid");\n}'),
      {
        type: "flowchart",
        chart: chart(
          [
            ["s", "start", "Start"],
            ["d1", "decision", "temp > 35?", [2]],
            ["h", "io", "Print Very hot", [3], -1],
            ["d2", "decision", "temp > 25?", [4], 1],
            ["w", "io", "Print Warm", [5], -1],
            ["c", "io", "Print Pleasant", [7], 1],
            ["e", "end", "Stop"],
          ],
          [
            ["s", "d1"],
            ["d1", "h", "yes"],
            ["d1", "d2", "no"],
            ["d2", "w", "yes"],
            ["d2", "c", "no"],
            ["h", "e"],
            ["w", "e"],
            ["c", "e"],
          ],
        ),
        caption: "A chain of decisions",
      },
      h("Functions"),
      p(
        "Tasks ask you to write a **function**: a named piece of code that takes values in and gives one back with `return`.",
      ),
      js("function double(n) {\n  return n * 2;\n}\nconsole.log(double(4)); // 8"),
      check(
        "js-2-2-a",
        "With `temp = 40`, what does the chain above print?",
        ["Very hot", "Warm", "Very hot and Warm", "Pleasant"],
        0,
        "40 > 35 is true, so the first branch runs and the rest are skipped.",
      ),
    ],
  },
];

const script = (code: string) => ({ "script.js": code });

export const jsTasks: Task[] = [
  {
    id: "js-1-easy",
    moduleId: "js-1",
    difficulty: "easy",
    title: "Two lines",
    language: "javascript",
    statement: [
      p(
        "Print exactly two lines: **Namaste, Witness!** and then **Let's code.** Draw the flowchart first.",
      ),
    ],
    examples: [{ input: "(nothing)", output: "Namaste, Witness!\nLet's code." }],
    starter: script(""),
    visibleChecks: [prints(["Namaste, Witness!", "Let's code."], "Prints the two lines, in order")],
    hints: [
      "One output box per line in your flowchart.",
      "console.log prints one line each time it's called.",
      "Two console.log statements, each with its text in quotes.",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-1-medium",
    moduleId: "js-1",
    difficulty: "medium",
    title: "Area of a rectangle",
    language: "javascript",
    statement: [p("Write a function `area(width, height)` that returns the area of a rectangle.")],
    examples: [
      { input: "area(4, 5)", output: "20" },
      { input: "area(2.5, 2)", output: "5" },
    ],
    starter: script("function area(width, height) {\n  // return the area\n}\n"),
    visibleChecks: [call("area", [4, 5], 20), call("area", [2.5, 2], 5)],
    hints: [
      "Area is one multiplication.",
      "A function gives its answer back with return.",
      "return width * height;",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-1-hard",
    moduleId: "js-1",
    difficulty: "hard",
    title: "Bill with GST",
    language: "javascript",
    statement: [
      p(
        "Write `totalWithGst(amount)` that adds 18% GST to an amount and returns the total, rounded to two decimal places (paise).",
      ),
    ],
    examples: [
      { input: "totalWithGst(100)", output: "118" },
      {
        input: "totalWithGst(99.99)",
        output: "117.99",
        explanation: "99.99 × 1.18 = 117.9882, rounded to 117.99",
      },
    ],
    starter: script("function totalWithGst(amount) {\n}\n"),
    visibleChecks: [call("totalWithGst", [100], 118), call("totalWithGst", [99.99], 117.99)],
    hints: [
      "First add 18%, then round.",
      "Math.round rounds to a whole number. How can you use it to keep two decimals?",
      "Multiply by 100, round, divide by 100.",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-2-easy",
    moduleId: "js-2",
    difficulty: "easy",
    title: "Even or odd",
    language: "javascript",
    statement: [
      p(
        "Write `isEven(n)` that returns `true` when a whole number is even and `false` when it's odd.",
      ),
    ],
    examples: [
      { input: "isEven(4)", output: "true" },
      { input: "isEven(7)", output: "false" },
    ],
    starter: script("function isEven(n) {\n}\n"),
    visibleChecks: [call("isEven", [4], true), call("isEven", [7], false)],
    hints: [
      "Even numbers leave no remainder when divided by 2.",
      "The remainder operator is %.",
      "return n % 2 === 0;",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-2-medium",
    moduleId: "js-2",
    difficulty: "medium",
    title: "Largest of three",
    language: "javascript",
    statement: [
      p(
        "Write `largest(a, b, c)` that returns the largest of three numbers, without using `Math.max`.",
      ),
    ],
    examples: [
      { input: "largest(3, 9, 4)", output: "9" },
      { input: "largest(-1, -5, -2)", output: "-1" },
    ],
    starter: script("function largest(a, b, c) {\n}\n"),
    visibleChecks: [call("largest", [3, 9, 4], 9), call("largest", [-1, -5, -2], -1)],
    hints: [
      "Your flowchart needs decisions: compare one number with the others.",
      "If a is at least b and at least c, a is the largest. Otherwise compare b and c.",
      "if (a >= b && a >= c) return a; else if (b >= c) return b; else return c;",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-2-hard",
    moduleId: "js-2",
    difficulty: "hard",
    title: "Grade from marks",
    language: "javascript",
    statement: [
      p(
        "Write `grade(marks)` that returns a grade: **A** for 90 to 100, **B** for 75 to 89, **C** for 50 to 74, **F** below 50. Marks outside 0 to 100 return **Invalid**.",
      ),
    ],
    examples: [
      { input: "grade(92)", output: '"A"' },
      { input: "grade(75)", output: '"B"' },
      { input: "grade(120)", output: '"Invalid"' },
    ],
    starter: script("function grade(marks) {\n}\n"),
    visibleChecks: [
      call("grade", [92], "A"),
      call("grade", [75], "B"),
      call("grade", [120], "Invalid"),
    ],
    hints: [
      "Check the invalid case first, then go from the top grade down.",
      "An else-if chain: the first true condition wins, so each later one only needs its lower bound.",
      'if (marks < 0 || marks > 100) return "Invalid"; then >= 90, >= 75, >= 50, else F.',
    ],
    flowchartRequired: true,
  },
];
