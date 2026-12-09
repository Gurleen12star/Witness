import type { Lesson, Task } from "@witness/shared";
import { call, chart, check, js, list, p, prints, tip, warn } from "../helpers.js";

/** JavaScript, Foundation: modules 3 (loops) and 4 (functions). */
export const jsLoopLessons: Lesson[] = [
  /* -------------------------------------------------------------------- Module 3: loops */
  {
    id: "js-3-1",
    title: "Counting with for",
    minutes: 10,
    blocks: [
      p(
        "A **loop** runs the same statements again and again. The `for` loop is the one for counting: it has three parts in its brackets, separated by semicolons.",
      ),
      js("for (let i = 1; i <= 5; i++) {\n  console.log(i);\n}\n// prints 1, 2, 3, 4, 5"),
      list(
        [
          "**Start**: `let i = 1` runs once, before anything else.",
          "**Condition**: `i <= 5` is checked before every round. While it's true, the body runs; when it's false, the loop ends.",
          "**Step**: `i++` (add one to i) runs after every round.",
        ],
        true,
      ),
      p(
        "In a flowchart, a loop is a decision with an arrow going **back up**: do the body, take a step, ask again.",
      ),
      {
        type: "flowchart",
        chart: chart(
          [
            ["s", "start", "Start"],
            ["a", "process", "i = 1", [1]],
            ["d", "decision", "i <= 5?", [1]],
            ["o", "io", "Print i", [2], -1],
            ["b", "process", "i = i + 1", [1], -1],
            ["e", "end", "Stop", undefined, 1],
          ],
          [
            ["s", "a"],
            ["a", "d"],
            ["d", "o", "yes"],
            ["o", "b"],
            ["b", "d"],
            ["d", "e", "no"],
          ],
        ),
        caption: "Count from 1 to 5",
      },
      p(
        "Most loops build something up as they go. A variable made **before** the loop collects the answer; each round adds to it:",
      ),
      js(
        "let total = 0;\nfor (let i = 1; i <= 4; i++) {\n  total = total + i;\n}\nconsole.log(total); // 10",
        "Add up 1 to 4",
      ),
      tip(
        "Not sure what a loop does? Run it, then open Replay: step through it round by round and watch i and total change.",
      ),
      {
        type: "tryit",
        language: "javascript",
        code: "for (let i = 2; i <= 10; i = i + 2) {\n  console.log(i);\n}",
        prompt: "Change it to count down from 10 to 1.",
      },
      check(
        "js-3-1-a",
        "How many times does the body of `for (let i = 0; i < 3; i++)` run?",
        ["2", "3", "4", "Forever"],
        1,
        "i is 0, 1 and 2. When it reaches 3, i < 3 is false and the loop stops.",
      ),
      check(
        "js-3-1-b",
        "Why is `let total = 0` written before the loop, not inside it?",
        [
          "It's faster",
          "Inside, it would go back to 0 every round",
          "Variables can't be made in loops",
          "It doesn't matter",
        ],
        1,
        "The body runs every round, so a total made there would be reset each time.",
      ),
    ],
    practice: {
      goal: "Print the 7 times table: 7 x 1 = 7 up to 7 x 10 = 70.",
      files: { "script.js": "// One line per round of the loop\n" },
      flowchart: chart(
        [
          ["s", "start", "Start"],
          ["a", "process", "i = 1", [2]],
          ["d", "decision", "i <= 10?", [2]],
          ["o", "io", "Print 7 x i = 7 * i", [3], -1],
          ["b", "process", "i = i + 1", [2], -1],
          ["e", "end", "Stop", undefined, 1],
        ],
        [
          ["s", "a"],
          ["a", "d"],
          ["d", "o", "yes"],
          ["o", "b"],
          ["b", "d"],
          ["d", "e", "no"],
        ],
      ),
    },
  },
  {
    id: "js-3-2",
    title: "while, and loops that never end",
    minutes: 10,
    blocks: [
      p(
        "A `while` loop has only a condition. Use it when you don't know how many rounds it will take, only when to stop:",
      ),
      js(
        "let n = 1234;\nlet digits = 0;\nwhile (n > 0) {\n  n = Math.floor(n / 10); // drop the last digit\n  digits = digits + 1;\n}\nconsole.log(digits); // 4",
        "Count the digits of a number",
      ),
      p(
        "Two tools come up again and again with numbers: `n % 10` is the **remainder** after dividing by 10, which is the last digit, and `Math.floor(n / 10)` divides and drops the decimals, which removes it.",
      ),
      warn(
        "If the condition never becomes false, the loop never ends and the page freezes. Something inside the loop must change what the condition checks. Witness stops a program after 10,000 steps and tells you which loop was still going.",
      ),
      js(
        'let i = 0;\nwhile (i < 3) {\n  console.log("again");\n  // forgot i++: i stays 0, so i < 3 is always true\n}',
        "A loop that never ends",
      ),
      p(
        "`break` leaves a loop at once, which is handy when you've found what you were looking for.",
      ),
      check(
        "js-3-2-a",
        "What is `37 % 10`?",
        ["3", "3.7", "7", "0"],
        2,
        "37 divided by 10 is 3 remainder 7. % gives the remainder.",
      ),
      check(
        "js-3-2-b",
        "`let x = 10; while (x > 0) { x = x + 1; }` What happens?",
        ["It runs 10 times", "It never ends", "It doesn't run", "x becomes 0"],
        1,
        "x only grows, so x > 0 stays true forever.",
      ),
    ],
    practice: {
      goal: "Start at 100 and keep halving (Math.floor(n / 2)), printing each value, until it reaches 0.",
      files: { "script.js": "let n = 100;\n" },
    },
  },

  /* ---------------------------------------------------------------- Module 4: functions */
  {
    id: "js-4-1",
    title: "Functions: values in, a value out",
    minutes: 10,
    blocks: [
      p(
        "A **function** is a named piece of code you can run whenever you need it. It takes **parameters** in and gives a value back with `return`.",
      ),
      js(
        "function average(a, b) {\n  return (a + b) / 2;\n}\n\nconst mine = average(70, 90); // 80\nconsole.log(mine);",
      ),
      list([
        "`a` and `b` are **parameters**: names for the values passed in.",
        "`average(70, 90)` **calls** it; 70 and 90 are the **arguments**.",
        "`return` ends the function and hands back its value. Code after it doesn't run.",
      ]),
      p(
        "**return is not console.log.** Printing shows a value to a person; returning gives it to the code that called the function, so it can be stored, compared or passed on. Tasks check what your function returns.",
      ),
      js(
        'function shout(word) {\n  console.log(word.toUpperCase()); // prints, but returns nothing\n}\nconst result = shout("hi");\nconsole.log(result); // undefined',
        "A function that prints instead of returning",
      ),
      p("A function can return early. The first `return` that runs is the answer:"),
      js(
        'function sign(n) {\n  if (n > 0) return "positive";\n  if (n < 0) return "negative";\n  return "zero";\n}',
      ),
      check(
        "js-4-1-a",
        "What does `average(4, 8)` give?",
        ["4", "6", "12", "undefined"],
        1,
        "(4 + 8) / 2 = 6.",
      ),
      check(
        "js-4-1-b",
        "A function prints the right answer, but the task's test says it got `undefined`. Why?",
        [
          "The test is broken",
          "It prints instead of returning",
          "It needs more parameters",
          "console.log is slow",
        ],
        1,
        "Without return, a function gives back undefined, whatever it printed.",
      ),
    ],
    practice: {
      goal: "Write celsiusToFahrenheit(c) that returns c × 9 / 5 + 32, then print it for 37.",
      files: { "script.js": "function celsiusToFahrenheit(c) {\n}\n" },
    },
  },
  {
    id: "js-4-2",
    title: "Scope, and functions that use functions",
    minutes: 9,
    blocks: [
      p(
        "Variables made inside a function exist only inside it: that's its **scope**. Two functions can each have a variable called `total` without getting in each other's way.",
      ),
      js(
        "function square(n) {\n  const result = n * n;\n  return result;\n}\nconsole.log(square(5)); // 25\nconsole.log(result);    // ReferenceError: result is not defined",
      ),
      p(
        "Big problems become easy when you split them into small functions and call one from another. Each does one job and can be checked on its own:",
      ),
      js(
        "function isEven(n) {\n  return n % 2 === 0;\n}\n\nfunction countEven(limit) {\n  let count = 0;\n  for (let i = 1; i <= limit; i++) {\n    if (isEven(i)) count++;\n  }\n  return count;\n}\n\nconsole.log(countEven(10)); // 5",
      ),
      tip(
        "Name functions by what they give back: isEven gives true or false; countEven gives a count. Then the code reads like a sentence.",
      ),
      p(
        'A parameter can have a **default**, used when no argument is passed: `function greet(name = "friend")`.',
      ),
      check(
        "js-4-2-a",
        "A variable is made with `const` inside a function. Where can it be used?",
        ["Anywhere", "Only inside that function", "Only after the function", "Only in loops"],
        1,
        "Variables live in the block they're made in. Outside the function it doesn't exist.",
      ),
    ],
    practice: {
      goal: "Write isVowel(letter), then countVowels(word) that uses it in a loop.",
      files: { "script.js": "function isVowel(letter) {\n}\n\nfunction countVowels(word) {\n}\n" },
    },
  },
];

const script = (code: string) => ({ "script.js": code });

export const jsLoopTasks: Task[] = [
  /* ---------------------------------------------------------------- Module 3 */
  {
    id: "js-3-easy",
    moduleId: "js-3",
    difficulty: "easy",
    title: "Countdown",
    language: "javascript",
    statement: [p("Use a loop to print **5, 4, 3, 2, 1**, one per line, and then **Go!**")],
    examples: [{ input: "(nothing)", output: "5\n4\n3\n2\n1\nGo!" }],
    starter: script(""),
    visibleChecks: [prints(["5", "4", "3", "2", "1", "Go!"], "Counts down, then says Go!")],
    hints: [
      "Start at 5. Which way does the counter move each round?",
      "The condition keeps going while the counter is at least 1. Go! is printed after the loop.",
      'for (let i = 5; i >= 1; i--) { console.log(i); } then console.log("Go!");',
    ],
    flowchartRequired: true,
  },
  {
    id: "js-3-medium",
    moduleId: "js-3",
    difficulty: "medium",
    title: "Add them up",
    language: "javascript",
    statement: [p("Write `sumTo(n)` that returns 1 + 2 + … + n. For 0, the sum is 0.")],
    examples: [
      { input: "sumTo(4)", output: "10", explanation: "1 + 2 + 3 + 4" },
      { input: "sumTo(1)", output: "1" },
    ],
    starter: script("function sumTo(n) {\n}\n"),
    visibleChecks: [call("sumTo", [4], 10), call("sumTo", [1], 1)],
    hints: [
      "Keep a running total that starts at 0.",
      "Loop i from 1 to n, adding i to the total each round.",
      "let total = 0; for (let i = 1; i <= n; i++) total += i; return total;",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-3-hard",
    moduleId: "js-3",
    difficulty: "hard",
    title: "Sum of digits",
    language: "javascript",
    statement: [
      p(
        "Write `digitSum(n)` that returns the sum of the digits of a whole number n (0 or more). Use a loop, not strings.",
      ),
    ],
    examples: [
      { input: "digitSum(472)", output: "13", explanation: "4 + 7 + 2" },
      { input: "digitSum(5)", output: "5" },
    ],
    starter: script("function digitSum(n) {\n}\n"),
    visibleChecks: [call("digitSum", [472], 13), call("digitSum", [5], 5)],
    hints: [
      "n % 10 is the last digit; Math.floor(n / 10) removes it.",
      "Repeat while there are digits left: while n is more than 0.",
      "let sum = 0; while (n > 0) { sum += n % 10; n = Math.floor(n / 10); } return sum;",
    ],
    flowchartRequired: true,
  },

  /* ---------------------------------------------------------------- Module 4 */
  {
    id: "js-4-easy",
    moduleId: "js-4",
    difficulty: "easy",
    title: "Greet",
    language: "javascript",
    statement: [p("Write `greet(name)` that **returns** the text `Hello, <name>!`.")],
    examples: [{ input: 'greet("Ravi")', output: '"Hello, Ravi!"' }],
    starter: script("function greet(name) {\n}\n"),
    visibleChecks: [call("greet", ["Ravi"], "Hello, Ravi!")],
    hints: [
      "Return the text; don't print it.",
      "A template string puts a value inside text: `Hello, ${name}!`",
      "return `Hello, ${name}!`;",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-4-medium",
    moduleId: "js-4",
    difficulty: "medium",
    title: "Grade from marks",
    language: "javascript",
    statement: [
      p(
        "Write `grade(marks)` that returns **A** for 90 and above, **B** for 75 to 89, **C** for 50 to 74, and **F** below 50.",
      ),
    ],
    examples: [
      { input: "grade(92)", output: '"A"' },
      { input: "grade(75)", output: '"B"' },
      { input: "grade(30)", output: '"F"' },
    ],
    starter: script("function grade(marks) {\n}\n"),
    visibleChecks: [call("grade", [92], "A"), call("grade", [75], "B"), call("grade", [30], "F")],
    hints: [
      "Check from the top grade down, so the first match is the answer.",
      "Each if can return at once; the last line returns F.",
      'if (marks >= 90) return "A"; if (marks >= 75) return "B"; if (marks >= 50) return "C"; return "F";',
    ],
    flowchartRequired: true,
  },
  {
    id: "js-4-hard",
    moduleId: "js-4",
    difficulty: "hard",
    title: "Is it prime?",
    language: "javascript",
    statement: [
      p(
        "Write `isPrime(n)` that returns `true` if n is a prime number and `false` if not. A prime is a whole number above 1 that only 1 and itself divide exactly.",
      ),
    ],
    examples: [
      { input: "isPrime(7)", output: "true" },
      { input: "isPrime(9)", output: "false", explanation: "3 divides 9" },
      { input: "isPrime(1)", output: "false" },
    ],
    starter: script("function isPrime(n) {\n}\n"),
    visibleChecks: [
      call("isPrime", [7], true),
      call("isPrime", [9], false),
      call("isPrime", [1], false),
    ],
    hints: [
      "Numbers below 2 are never prime: return early.",
      "Try every divisor from 2 upwards. If n % d is 0, it isn't prime.",
      "if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true;",
    ],
    flowchartRequired: true,
  },

  /* ------------------------------------------------------- Foundation test questions */
  {
    id: "js-ft-1",
    moduleId: "js-test",
    difficulty: "medium",
    title: "Largest of three",
    language: "javascript",
    statement: [
      p("Write `largest(a, b, c)` that returns the largest of three numbers. Don't use Math.max."),
    ],
    examples: [{ input: "largest(3, 9, 4)", output: "9" }],
    starter: script("function largest(a, b, c) {\n}\n"),
    visibleChecks: [call("largest", [3, 9, 4], 9)],
    hints: ["", "", ""],
    flowchartRequired: true,
  },
  {
    id: "js-ft-2",
    moduleId: "js-test",
    difficulty: "medium",
    title: "FizzBuzz",
    language: "javascript",
    statement: [
      p(
        "Print the numbers 1 to 15, one per line, but print **Fizz** for multiples of 3, **Buzz** for multiples of 5, and **FizzBuzz** for multiples of both.",
      ),
    ],
    examples: [{ input: "(nothing)", output: "1\n2\nFizz\n4\nBuzz\n…\nFizzBuzz" }],
    starter: script(""),
    visibleChecks: [
      prints(
        [
          "1",
          "2",
          "Fizz",
          "4",
          "Buzz",
          "Fizz",
          "7",
          "8",
          "Fizz",
          "Buzz",
          "11",
          "Fizz",
          "13",
          "14",
          "FizzBuzz",
        ],
        "Prints 1 to 15 with Fizz and Buzz",
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: true,
  },
  {
    id: "js-ft-3",
    moduleId: "js-test",
    difficulty: "medium",
    title: "Power",
    language: "javascript",
    statement: [
      p(
        "Write `power(base, exponent)` that returns base multiplied by itself exponent times, using a loop. power(x, 0) is 1.",
      ),
    ],
    examples: [{ input: "power(2, 5)", output: "32" }],
    starter: script("function power(base, exponent) {\n}\n"),
    visibleChecks: [call("power", [2, 5], 32)],
    hints: ["", "", ""],
    flowchartRequired: true,
  },
  {
    id: "js-ft-4",
    moduleId: "js-test",
    difficulty: "medium",
    title: "Count the evens",
    language: "javascript",
    statement: [
      p("Write `countEven(limit)` that returns how many even numbers there are from 1 to limit."),
    ],
    examples: [{ input: "countEven(10)", output: "5", explanation: "2, 4, 6, 8, 10" }],
    starter: script("function countEven(limit) {\n}\n"),
    visibleChecks: [call("countEven", [10], 5)],
    hints: ["", "", ""],
    flowchartRequired: true,
  },
];
