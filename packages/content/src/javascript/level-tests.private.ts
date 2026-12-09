import type { TaskPrivate } from "@witness/shared";
import { call } from "../helpers.js";
import { jsLevelTestTasks } from "./level-tests.js";

const starterOf = (id: string) => jsLevelTestTasks.find((task) => task.id === id)!.starter;
const withScript = (id: string, code: string) => ({ ...starterOf(id), "script.js": code });
const afterStarter = (id: string, code: string) =>
  withScript(id, starterOf(id)["script.js"]!.replace(/(\{\n)\}\n$/, `$1${code}}\n`));

/** Server-only: hidden checks and reference answers for the intermediate and advanced tests. */
export const jsLevelTestsPrivate: Record<string, TaskPrivate> = {
  "js-it-1": {
    hiddenChecks: [
      call("uniqueSorted", [[]], []),
      call("uniqueSorted", [[10, 9, 10, -1]], [-1, 9, 10]),
      call("uniqueSorted", [[5, 5, 5]], [5]),
    ],
    solution: afterStarter("js-it-1", "  return [...new Set(list)].sort((a, b) => a - b);\n"),
    commonMistakes: ["Sorting as text, so 10 comes before 9", "Sorting the original array"],
  },
  "js-it-2": {
    hiddenChecks: [
      call("countWords", [[]], {}),
      call("countWords", [["x", "x", "x"]], { x: 3 }),
      call("countWords", [["a", "b", "c", "b"]], { a: 1, b: 2, c: 1 }),
    ],
    solution: afterStarter(
      "js-it-2",
      "  const counts = {};\n  for (const word of words) {\n    counts[word] = (counts[word] ?? 0) + 1;\n  }\n  return counts;\n",
    ),
    commonMistakes: ["Starting a count at 0 and adding to undefined", "Returning an array"],
  },
  "js-it-3": {
    hiddenChecks: [
      call("topStudent", [[{ name: "Solo", mark: 0 }]], "Solo"),
      call(
        "topStudent",
        [
          [
            { name: "A", mark: 50 },
            { name: "B", mark: 99 },
            { name: "C", mark: 75 },
          ],
        ],
        "B",
      ),
      call(
        "topStudent",
        [
          [
            { name: "A", mark: -5 },
            { name: "B", mark: -2 },
          ],
        ],
        "B",
      ),
    ],
    solution: afterStarter(
      "js-it-3",
      "  if (students.length === 0) return null;\n  let best = students[0];\n  for (const student of students) {\n    if (student.mark > best.mark) best = student;\n  }\n  return best.name;\n",
    ),
    commonMistakes: [
      "Starting the best mark at 0, so negative marks are missed",
      "Returning the mark",
    ],
  },
  "js-it-4": {
    hiddenChecks: [
      call("byGrade", [[]], {}),
      call(
        "byGrade",
        [
          [
            { name: "P", grade: "b" },
            { name: "Q", grade: "a" },
            { name: "R", grade: "b" },
            { name: "S", grade: "b" },
          ],
        ],
        { b: ["P", "R", "S"], a: ["Q"] },
      ),
    ],
    solution: afterStarter(
      "js-it-4",
      "  const groups = {};\n  for (const student of students) {\n    if (!groups[student.grade]) groups[student.grade] = [];\n    groups[student.grade].push(student.name);\n  }\n  return groups;\n",
    ),
    commonMistakes: ["Replacing the list for a grade instead of adding to it"],
  },
  "js-at-1": {
    hiddenChecks: [
      call("scores", [[]], []),
      call("scores", [[2, 4]], [-1, -1]),
      call("scores", [[5, 6, 7, 8]], [50, -1, 70, -1]),
    ],
    solution: afterStarter(
      "js-at-1",
      '  const settled = await Promise.allSettled(list.map((n) => check(n)));\n  return settled.map((result) => (result.status === "fulfilled" ? result.value : -1));\n',
    ),
    commonMistakes: ["Promise.all, which stops at the first failure", "Forgetting to await"],
  },
  "js-at-2": {
    hiddenChecks: [
      call("parseSafely", ["[1, 2, 3]"], [1, 2, 3]),
      call("parseSafely", [""], null),
      call("parseSafely", ["null"], null),
      call("parseSafely", ['"text"'], "text"),
      call("parseSafely", ["{'a': 1}"], null),
    ],
    solution: afterStarter(
      "js-at-2",
      "  try {\n    return JSON.parse(text);\n  } catch (error) {\n    return null;\n  }\n",
    ),
    commonMistakes: ["No try and catch, so the error escapes", "Returning the text itself"],
  },
  "js-at-3": {
    hiddenChecks: [
      call("slugs", [[]], []),
      call("slugs", [["ONE"]], ["one"]),
      call("slugs", [["a   b    c"]], ["a-b-c"]),
    ],
    solution: {
      ...starterOf("js-at-3"),
      "slug.js":
        'export function slugify(text) {\n  return text.toLowerCase().replace(/ +/g, "-");\n}\n',
    },
    commonMistakes: ["Writing slugify but not exporting it", "Replacing only the first space"],
  },
  "js-at-4": {
    hiddenChecks: [call("countdown", [1], [1]), call("countdown", [5], [5, 4, 3, 2, 1])],
    solution: afterStarter(
      "js-at-4",
      "  const numbers = [];\n  for (let i = n; i >= 1; i--) {\n    await pause(1);\n    numbers.push(i);\n  }\n  return numbers;\n",
    ),
    commonMistakes: ["Forgetting to await pause", "Counting up instead of down"],
  },
};
