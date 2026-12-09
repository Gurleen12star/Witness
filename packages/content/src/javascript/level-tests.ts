import type { Task } from "@witness/shared";
import { call, p } from "../helpers.js";

const script = (code: string) => ({ "script.js": code });
const PAUSE =
  "// Waits a moment, then carries on. Don't change it.\nfunction pause(ms) {\n  return new Promise((resolve) => setTimeout(resolve, ms));\n}\n\n";

const test = (
  id: string,
  title: string,
  statement: string,
  example: { input: string; output: string },
  starter: Task["starter"],
  visibleChecks: Task["visibleChecks"],
): Task => ({
  id,
  moduleId: "js-test",
  difficulty: "medium",
  title,
  language: "javascript",
  statement: [p(statement)],
  examples: [example],
  starter,
  visibleChecks,
  hints: ["", "", ""],
  flowchartRequired: true,
});

/** Questions for the intermediate and advanced JavaScript tests (arrays to testing). */
export const jsLevelTestTasks: Task[] = [
  test(
    "js-it-1",
    "Unique and sorted",
    "Write `uniqueSorted(list)`: a new array with each number once, smallest first. Leave the original array as it was.",
    { input: "uniqueSorted([3, 1, 3, 2, 1])", output: "[1, 2, 3]" },
    script("function uniqueSorted(list) {\n}\n"),
    [call("uniqueSorted", [[3, 1, 3, 2, 1]], [1, 2, 3])],
  ),
  test(
    "js-it-2",
    "Count the words",
    "Write `countWords(words)`: an object that says how many times each word appears.",
    {
      input: 'countWords(["a", "b", "a"])',
      output: '{ "a": 2, "b": 1 }',
    },
    script("function countWords(words) {\n}\n"),
    [call("countWords", [["a", "b", "a"]], { a: 2, b: 1 })],
  ),
  test(
    "js-it-3",
    "Top student",
    "Write `topStudent(students)`. Each student is an object with `name` and `mark`. Return the name of the student with the highest mark, or `null` when the list is empty.",
    {
      input: 'topStudent([{ name: "Asha", mark: 70 }, { name: "Ravi", mark: 90 }])',
      output: '"Ravi"',
    },
    script("function topStudent(students) {\n}\n"),
    [
      call(
        "topStudent",
        [
          [
            { name: "Asha", mark: 70 },
            { name: "Ravi", mark: 90 },
          ],
        ],
        "Ravi",
      ),
      call("topStudent", [[]], null),
    ],
  ),
  test(
    "js-it-4",
    "Names by grade",
    "Write `byGrade(students)`. Each student has a `name` and a `grade` (a letter). Return an object that lists the names for each grade, in the order they appear.",
    {
      input:
        'byGrade([{ name: "A", grade: "x" }, { name: "B", grade: "y" }, { name: "C", grade: "x" }])',
      output: '{ "x": ["A", "C"], "y": ["B"] }',
    },
    script("function byGrade(students) {\n}\n"),
    [
      call(
        "byGrade",
        [
          [
            { name: "A", grade: "x" },
            { name: "B", grade: "y" },
            { name: "C", grade: "x" },
          ],
        ],
        { x: ["A", "C"], y: ["B"] },
      ),
    ],
  ),
  test(
    "js-at-1",
    "Mark or minus one",
    "`check(n)` is already written: it succeeds with `n * 10` for odd numbers, and fails for even ones. Write `scores(list)`: for each number in the list, the result of `check`, or `-1` when it failed. All of them must be tried, and a failure must not stop the others.",
    { input: "scores([1, 2, 3])", output: "[10, -1, 30]" },
    script(
      '// Succeeds with n * 10 for odd numbers and fails for even ones. Don\'t change it.\nfunction check(n) {\n  return n % 2 === 1 ? Promise.resolve(n * 10) : Promise.reject(new Error("even"));\n}\n\nasync function scores(list) {\n}\n',
    ),
    [call("scores", [[1, 2, 3]], [10, -1, 30])],
  ),
  test(
    "js-at-2",
    "Parse safely",
    "A server sometimes sends text that is not JSON. Write `parseSafely(text)`: the parsed value, or `null` when the text is not valid JSON.",
    { input: 'parseSafely("{ nope")', output: "null" },
    script("function parseSafely(text) {\n}\n"),
    [call("parseSafely", ['{"a": 1}'], { a: 1 }), call("parseSafely", ["{ nope"], null)],
  ),
  test(
    "js-at-3",
    "Slugs from titles",
    "`script.js` imports `slugify` from `slug.js` and uses it. Write and **export** `slugify(text)` in `slug.js`: lower case, with each run of spaces replaced by one hyphen.",
    { input: 'slugs(["Hello  World"])', output: '["hello-world"]' },
    {
      "script.js":
        'import { slugify } from "./slug.js";\n\nexport function slugs(titles) {\n  return titles.map((title) => slugify(title));\n}\n',
      "slug.js": "// Write and export slugify(text)\n",
    },
    [call("slugs", [["Hello  World", "Code Now"]], ["hello-world", "code-now"])],
  ),
  test(
    "js-at-4",
    "Count down",
    "Write `countdown(n)`: an async function that returns `[n, n - 1, ..., 1]`, waiting for `pause(1)` before it adds each number.",
    { input: "await countdown(3)", output: "[3, 2, 1]" },
    script(`${PAUSE}async function countdown(n) {\n}\n`),
    [call("countdown", [3], [3, 2, 1]), call("countdown", [0], [])],
  ),
];
