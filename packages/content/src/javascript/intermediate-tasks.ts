import type { Task } from "@witness/shared";
import { call, p } from "../helpers.js";

const script = (code: string) => ({ "script.js": code });

/** JavaScript, Intermediate: arrays (module 5) and objects (module 6). */
export const jsIntermediateTasks: Task[] = [
  /* ---------------------------------------------------------------- Module 5: arrays */
  {
    id: "js-5-easy",
    moduleId: "js-5",
    difficulty: "easy",
    title: "The last one",
    language: "javascript",
    statement: [
      p(
        "Write `lastItem(list)` that returns the **last** item of an array, or `null` when the array is empty.",
      ),
    ],
    examples: [
      { input: "lastItem([3, 8, 5])", output: "5" },
      { input: "lastItem([])", output: "null" },
    ],
    starter: script("function lastItem(list) {\n}\n"),
    visibleChecks: [call("lastItem", [[3, 8, 5]], 5), call("lastItem", [[]], null)],
    hints: [
      "The last index is one less than the length.",
      "Ask first whether the list is empty: its length is 0.",
      "if (list.length === 0) return null; return list[list.length - 1];",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-5-medium",
    moduleId: "js-5",
    difficulty: "medium",
    title: "Average of those who passed",
    language: "javascript",
    statement: [
      p(
        "Write `passedAverage(marks)` that returns the **average of the marks that are 40 or more**, rounded to the nearest whole number. If nobody passed, return `0`.",
      ),
    ],
    examples: [
      {
        input: "passedAverage([72, 85, 30, 91])",
        output: "83",
        explanation: "(72 + 85 + 91) / 3 = 82.67, which rounds to 83",
      },
      { input: "passedAverage([10, 20])", output: "0" },
    ],
    starter: script("function passedAverage(marks) {\n}\n"),
    visibleChecks: [
      call("passedAverage", [[72, 85, 30, 91]], 83),
      call("passedAverage", [[10, 20]], 0),
    ],
    hints: [
      "Keep only the marks of 40 or more first. That is a job for filter.",
      "Then add them up with reduce, and divide by how many there are. Check for none before dividing.",
      "const passed = marks.filter((m) => m >= 40); if (passed.length === 0) return 0; return Math.round(passed.reduce((s, m) => s + m, 0) / passed.length);",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-5-hard",
    moduleId: "js-5",
    difficulty: "hard",
    title: "Rank the marks",
    language: "javascript",
    statement: [
      p(
        "Write `rank(marks)` that returns a **new array** of the marks, highest first. Equal marks stay as they are. The array you were given must not change.",
      ),
      p(
        "The marks are numbers, so 100 is bigger than 9. Print the result of `rank([9, 100, 25])` to see what you get.",
      ),
    ],
    examples: [
      { input: "rank([9, 100, 25, 40])", output: "[100, 40, 25, 9]" },
      { input: "rank([])", output: "[]" },
    ],
    starter: script("function rank(marks) {\n}\n"),
    visibleChecks: [call("rank", [[9, 100, 25, 40]], [100, 40, 25, 9]), call("rank", [[]], [])],
    hints: [
      "sort without an argument compares items as text. Give it a comparison function.",
      "For highest first, the function is (a, b) => b - a. Sort a copy, made with [...marks], so the original stays as it was.",
      "return [...marks].sort((a, b) => b - a);",
    ],
    flowchartRequired: true,
  },

  /* --------------------------------------------------------------- Module 6: objects */
  {
    id: "js-6-easy",
    moduleId: "js-6",
    difficulty: "easy",
    title: "Describe a student",
    language: "javascript",
    statement: [
      p(
        'A student is an object like `{ name: "Asha", grade: 8, marks: 82 }`. Write `describe(student)` that returns text in this form: `Asha (grade 8) scored 82`.',
      ),
    ],
    examples: [
      {
        input: 'describe({ name: "Asha", grade: 8, marks: 82 })',
        output: '"Asha (grade 8) scored 82"',
      },
    ],
    starter: script("function describe(student) {\n}\n"),
    visibleChecks: [
      call("describe", [{ name: "Asha", grade: 8, marks: 82 }], "Asha (grade 8) scored 82"),
    ],
    hints: [
      "Read each property with a dot: student.name.",
      "A template string joins text and values: `${student.name} (grade ...`",
      "return `${student.name} (grade ${student.grade}) scored ${student.marks}`;",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-6-medium",
    moduleId: "js-6",
    difficulty: "medium",
    title: "Top of the class",
    language: "javascript",
    statement: [
      p(
        "Write `topStudent(students)` that takes a list of students (each with a `name` and `marks`) and returns the **name** of the one with the highest marks. If two have the same marks, the one who comes first in the list wins. For an empty list, return `null`.",
      ),
    ],
    examples: [
      {
        input: 'topStudent([{ name: "Asha", marks: 82 }, { name: "Meena", marks: 91 }])',
        output: '"Meena"',
      },
      { input: "topStudent([])", output: "null" },
    ],
    starter: script("function topStudent(students) {\n}\n"),
    visibleChecks: [
      call(
        "topStudent",
        [
          [
            { name: "Asha", marks: 82 },
            { name: "Ravi", marks: 67 },
            { name: "Meena", marks: 91 },
          ],
        ],
        "Meena",
      ),
      call("topStudent", [[]], null),
    ],
    hints: [
      "Keep the best student seen so far, and compare each one with it.",
      "Only replace the best when a student has strictly more marks, so a tie keeps the first. Check for an empty list first.",
      "if (students.length === 0) return null; let best = students[0]; for (const s of students) { if (s.marks > best.marks) best = s; } return best.name;",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-6-hard",
    moduleId: "js-6",
    difficulty: "hard",
    title: "Count by grade",
    language: "javascript",
    statement: [
      p(
        "Write `countByGrade(students)` that returns an **object** saying how many students are in each grade. The keys are the grades and the values are the counts. An empty list gives an empty object.",
      ),
    ],
    examples: [
      {
        input:
          'countByGrade([{ name: "Asha", grade: 8 }, { name: "Ravi", grade: 9 }, { name: "Meena", grade: 8 }])',
        output: "{ 8: 2, 9: 1 }",
      },
      { input: "countByGrade([])", output: "{}" },
    ],
    starter: script("function countByGrade(students) {\n}\n"),
    visibleChecks: [
      call(
        "countByGrade",
        [
          [
            { name: "Asha", grade: 8 },
            { name: "Ravi", grade: 9 },
            { name: "Meena", grade: 8 },
          ],
        ],
        { "8": 2, "9": 1 },
      ),
      call("countByGrade", [[]], {}),
    ],
    hints: [
      "Start with an empty object and go through the students one by one.",
      "For each student, the count so far is counts[s.grade], or 0 the first time you see that grade.",
      "const counts = {}; for (const s of students) { counts[s.grade] = (counts[s.grade] || 0) + 1; } return counts;",
    ],
    flowchartRequired: true,
  },
];
