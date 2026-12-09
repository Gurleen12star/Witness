import type { TaskPrivate } from "@witness/shared";
import { call } from "../helpers.js";

const script = (code: string) => ({ "script.js": code });

/** Server-only: hidden checks and reference answers for modules 3 and 4, and the test questions. */
export const jsLoopTasksPrivate: Record<string, TaskPrivate> = {
  "js-3-easy": {
    hiddenChecks: [],
    solution: script('for (let i = 5; i >= 1; i--) {\n  console.log(i);\n}\nconsole.log("Go!");\n'),
    commonMistakes: ["Printing Go! inside the loop", "Counting up instead of down"],
  },
  "js-3-medium": {
    hiddenChecks: [call("sumTo", [0], 0), call("sumTo", [10], 55), call("sumTo", [100], 5050)],
    solution: script(
      "function sumTo(n) {\n  let total = 0;\n  for (let i = 1; i <= n; i++) {\n    total = total + i;\n  }\n  return total;\n}\n",
    ),
    commonMistakes: ["Starting the total inside the loop", "Stopping at i < n and missing n"],
  },
  "js-3-hard": {
    hiddenChecks: [
      call("digitSum", [0], 0),
      call("digitSum", [10], 1),
      call("digitSum", [99999], 45),
      call("digitSum", [1000001], 2),
    ],
    solution: script(
      "function digitSum(n) {\n  let sum = 0;\n  while (n > 0) {\n    sum = sum + (n % 10);\n    n = Math.floor(n / 10);\n  }\n  return sum;\n}\n",
    ),
    commonMistakes: [
      "n / 10 without Math.floor, which never reaches 0 cleanly",
      "Forgetting the case n = 0",
    ],
  },
  "js-4-easy": {
    hiddenChecks: [call("greet", ["Asha"], "Hello, Asha!"), call("greet", [""], "Hello, !")],
    solution: script("function greet(name) {\n  return `Hello, ${name}!`;\n}\n"),
    commonMistakes: ["console.log instead of return", "A missing comma or exclamation mark"],
  },
  "js-4-medium": {
    hiddenChecks: [
      call("grade", [90], "A"),
      call("grade", [89], "B"),
      call("grade", [74], "C"),
      call("grade", [50], "C"),
      call("grade", [49], "F"),
      call("grade", [100], "A"),
    ],
    solution: script(
      'function grade(marks) {\n  if (marks >= 90) return "A";\n  if (marks >= 75) return "B";\n  if (marks >= 50) return "C";\n  return "F";\n}\n',
    ),
    commonMistakes: ["Using > where the edge belongs to the higher grade", "Checking C before A"],
  },
  "js-4-hard": {
    hiddenChecks: [
      call("isPrime", [2], true),
      call("isPrime", [0], false),
      call("isPrime", [25], false),
      call("isPrime", [97], true),
      call("isPrime", [7919], true),
    ],
    solution: script(
      "function isPrime(n) {\n  if (n < 2) return false;\n  for (let d = 2; d * d <= n; d++) {\n    if (n % d === 0) return false;\n  }\n  return true;\n}\n",
    ),
    commonMistakes: [
      "Calling 1 prime",
      "Returning true inside the loop after the first divisor fails",
    ],
  },
  "js-ft-1": {
    hiddenChecks: [
      call("largest", [9, 3, 4], 9),
      call("largest", [3, 4, 9], 9),
      call("largest", [-5, -2, -9], -2),
      call("largest", [7, 7, 1], 7),
    ],
    solution: script(
      "function largest(a, b, c) {\n  let best = a;\n  if (b > best) best = b;\n  if (c > best) best = c;\n  return best;\n}\n",
    ),
    commonMistakes: [],
  },
  "js-ft-2": {
    hiddenChecks: [],
    solution: script(
      'for (let i = 1; i <= 15; i++) {\n  if (i % 15 === 0) console.log("FizzBuzz");\n  else if (i % 3 === 0) console.log("Fizz");\n  else if (i % 5 === 0) console.log("Buzz");\n  else console.log(i);\n}\n',
    ),
    commonMistakes: [],
  },
  "js-ft-3": {
    hiddenChecks: [
      call("power", [5, 0], 1),
      call("power", [3, 4], 81),
      call("power", [10, 3], 1000),
    ],
    solution: script(
      "function power(base, exponent) {\n  let result = 1;\n  for (let i = 0; i < exponent; i++) {\n    result = result * base;\n  }\n  return result;\n}\n",
    ),
    commonMistakes: [],
  },
  "js-ft-4": {
    hiddenChecks: [
      call("countEven", [1], 0),
      call("countEven", [7], 3),
      call("countEven", [100], 50),
    ],
    solution: script(
      "function countEven(limit) {\n  let count = 0;\n  for (let i = 1; i <= limit; i++) {\n    if (i % 2 === 0) count++;\n  }\n  return count;\n}\n",
    ),
    commonMistakes: [],
  },
};
