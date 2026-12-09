import type { TaskPrivate } from "@witness/shared";
import { call } from "../helpers.js";

const script = (code: string) => ({ "script.js": code });

/** Server-only: hidden checks and reference answers for modules 5 and 6. */
export const jsIntermediateTasksPrivate: Record<string, TaskPrivate> = {
  "js-5-easy": {
    hiddenChecks: [
      call("lastItem", [["a"]], "a"),
      call("lastItem", [[1, 2, 3, 4, 5, 6]], 6),
      call("lastItem", [[0]], 0),
      call("lastItem", [[1, 0]], 0),
      call("lastItem", [[]], null),
    ],
    solution: script(
      "function lastItem(list) {\n  if (list.length === 0) return null;\n  return list[list.length - 1];\n}\n",
    ),
    commonMistakes: [
      "list[list.length], which is past the end and gives undefined",
      "Forgetting the empty list, which gives undefined instead of null",
      "Using || null, which turns a last item of 0 into null",
    ],
  },
  "js-5-medium": {
    hiddenChecks: [
      call("passedAverage", [[40, 41]], 41),
      call("passedAverage", [[39, 40]], 40),
      call("passedAverage", [[]], 0),
      call("passedAverage", [[100]], 100),
      call("passedAverage", [[50, 60, 10, 0]], 55),
    ],
    solution: script(
      "function passedAverage(marks) {\n  const passed = marks.filter((m) => m >= 40);\n  if (passed.length === 0) return 0;\n  return Math.round(passed.reduce((sum, m) => sum + m, 0) / passed.length);\n}\n",
    ),
    commonMistakes: [
      "Dividing by all the marks, not just those that passed",
      "Counting 40 as a fail",
      "Dividing by zero when nobody passed, which gives NaN",
      "Leaving out Math.round",
    ],
  },
  "js-5-hard": {
    hiddenChecks: [
      call("rank", [[1, 2, 3]], [3, 2, 1]),
      call("rank", [[5]], [5]),
      call("rank", [[7, 7, 3]], [7, 7, 3]),
      call("rank", [[10, 9, 100, 99]], [100, 99, 10, 9]),
      call("rank", [[-1, -20, 5]], [5, -1, -20]),
    ],
    solution: script("function rank(marks) {\n  return [...marks].sort((a, b) => b - a);\n}\n"),
    commonMistakes: [
      "sort() with no function, which compares the numbers as text",
      "Sorting lowest first and forgetting to reverse",
      "Sorting the given array itself instead of a copy",
    ],
  },
  "js-6-easy": {
    hiddenChecks: [
      call("describe", [{ name: "Ravi", grade: 10, marks: 0 }], "Ravi (grade 10) scored 0"),
      call("describe", [{ name: "Meena", grade: 7, marks: 100 }], "Meena (grade 7) scored 100"),
    ],
    solution: script(
      "function describe(student) {\n  return `${student.name} (grade ${student.grade}) scored ${student.marks}`;\n}\n",
    ),
    commonMistakes: [
      "console.log instead of return",
      "Leaving out the brackets or the word grade",
      "Writing student[name], which looks for a variable called name",
    ],
  },
  "js-6-medium": {
    hiddenChecks: [
      call("topStudent", [[{ name: "Zoya", marks: 5 }]], "Zoya"),
      call(
        "topStudent",
        [
          [
            { name: "A", marks: 50 },
            { name: "B", marks: 50 },
          ],
        ],
        "A",
      ),
      call(
        "topStudent",
        [
          [
            { name: "A", marks: -5 },
            { name: "B", marks: -9 },
          ],
        ],
        "A",
      ),
      call(
        "topStudent",
        [
          [
            { name: "A", marks: 10 },
            { name: "B", marks: 90 },
            { name: "C", marks: 90 },
          ],
        ],
        "B",
      ),
    ],
    solution: script(
      "function topStudent(students) {\n  if (students.length === 0) return null;\n  let best = students[0];\n  for (const s of students) {\n    if (s.marks > best.marks) best = s;\n  }\n  return best.name;\n}\n",
    ),
    commonMistakes: [
      "Starting the best mark at 0, which fails when every mark is below 0",
      "Using >= so the last of a tie wins",
      "Returning the whole object instead of the name",
      "Forgetting the empty list",
    ],
  },
  "js-6-hard": {
    hiddenChecks: [
      call("countByGrade", [[{ name: "A", grade: 5 }]], { "5": 1 }),
      call(
        "countByGrade",
        [
          [
            { name: "A", grade: 1 },
            { name: "B", grade: 1 },
            { name: "C", grade: 1 },
          ],
        ],
        { "1": 3 },
      ),
      call(
        "countByGrade",
        [
          [
            { name: "A", grade: 10 },
            { name: "B", grade: 9 },
            { name: "C", grade: 10 },
            { name: "D", grade: 9 },
            { name: "E", grade: 6 },
          ],
        ],
        { "6": 1, "9": 2, "10": 2 },
      ),
    ],
    solution: script(
      "function countByGrade(students) {\n  const counts = {};\n  for (const s of students) {\n    counts[s.grade] = (counts[s.grade] || 0) + 1;\n  }\n  return counts;\n}\n",
    ),
    commonMistakes: [
      "Writing counts[s.grade]++ on a grade not seen yet, which gives NaN",
      "Writing counts.grade, which makes one property called grade",
      "Returning an array of counts instead of an object",
    ],
  },
};
