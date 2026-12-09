import type { ApiMock, TaskPrivate } from "@witness/shared";
import { call, scenarioWith } from "../helpers.js";
import { jsAdvancedTasks, PRETEND_SERVER } from "./advanced-tasks.js";

const script = (code: string) => ({ "script.js": code });
const starterOf = (id: string) => jsAdvancedTasks.find((task) => task.id === id)!.starter;
const pageOf = (id: string) => starterOf(id)["index.html"]!;
const withScript = (id: string, code: string) => ({ "index.html": pageOf(id), "script.js": code });

const LIST_PREFIX = `const status = document.querySelector("#status");
const list = document.querySelector("#students");

function show(student) {
  const item = document.createElement("li");
  item.textContent = student.name;
  list.append(item);
}

`;

const ONE: ApiMock = { "GET /api/students": { body: [{ id: 7, name: "Zoya" }] } };
const MARKUP: ApiMock = {
  "GET /api/students": { body: [{ id: 1, name: "<b>Bold</b> & <i>x</i>" }] },
};
const TWO = [
  { id: 1, name: "Asha" },
  { id: 2, name: "Ravi" },
];

/** Server-only: hidden checks and reference answers for modules 9 to 12. */
export const jsAdvancedTasksPrivate: Record<string, TaskPrivate> = {
  "js-9-easy": {
    hiddenChecks: [call("pause", [1000], "done"), call("pause", [1], "done")],
    solution: script(
      'function pause(ms) {\n  return new Promise((resolve) => {\n    setTimeout(() => resolve("done"), ms);\n  });\n}\n',
    ),
    commonMistakes: [
      "Returning the result of setTimeout instead of a promise",
      "Calling resolve at once, so there is no waiting",
      "Writing resolve('done') as the timer's function, which runs it at once",
    ],
  },
  "js-9-medium": {
    hiddenChecks: [
      call("markOf", [1], { id: 1, mark: 82 }),
      call("markOf", [3], { id: 3, mark: 91 }),
      call("markOf", [0], { id: 0, mark: null }),
      call("markOf", [100], { id: 100, mark: null }),
    ],
    solution: script(
      `${PRETEND_SERVER}async function markOf(id) {\n  try {\n    const mark = await getMark(id);\n    return { id, mark };\n  } catch (error) {\n    return { id, mark: null };\n  }\n}\n`,
    ),
    commonMistakes: [
      "Forgetting await, so the mark is a promise",
      "No try/catch, so a missing student rejects",
      "Returning null instead of an object with a null mark",
    ],
  },
  "js-9-hard": {
    hiddenChecks: [
      call("classAverage", [[]], null),
      call("classAverage", [[3]], 91),
      call("classAverage", [[2, 3, 7]], 79),
      call("classAverage", [[1, 2, 3, 4, 5, 6]], 80),
      call("classAverage", [[9, 1, 8]], 82),
      call("classAverage", [[1, 2]], 75),
    ],
    solution: script(
      `${PRETEND_SERVER}async function classAverage(ids) {\n  const results = await Promise.allSettled(ids.map((id) => getMark(id)));\n  const marks = results.filter((r) => r.status === "fulfilled").map((r) => r.value);\n  if (marks.length === 0) return null;\n  return Math.round(marks.reduce((sum, mark) => sum + mark, 0) / marks.length);\n}\n`,
    ),
    commonMistakes: [
      "Promise.all, which fails when one student is missing",
      "Dividing by the number of ids, not the number of marks that came back",
      "Returning 0 instead of null when nothing came back",
      "Forgetting to round",
    ],
  },
  "js-10-easy": {
    hiddenChecks: [
      scenarioWith(
        "One student",
        [{ respond: true }],
        [
          { selector: "#students li", count: 1 },
          { selector: "#students li", text: "Zoya" },
          { selector: "#status", text: "" },
        ],
        { api: ONE },
      ),
      scenarioWith(
        "Names are shown as text, never as markup",
        [{ respond: true }],
        [
          { selector: "#students li", text: "<b>Bold</b> & <i>x</i>" },
          { selector: "#students b", exists: false },
        ],
        { api: MARKUP },
      ),
      scenarioWith(
        "Nothing is shown before the answer",
        [],
        [
          { selector: "#students li", count: 0 },
          { selector: "#status", text: "Loading..." },
        ],
        { api: ONE },
      ),
    ],
    solution: withScript(
      "js-10-easy",
      `${LIST_PREFIX}async function load() {\n  const reply = await fetch("/api/students");\n  const students = await reply.json();\n  status.textContent = "";\n  for (const student of students) show(student);\n}\n\nload();\n`,
    ),
    commonMistakes: [
      "Using innerHTML with the student's name",
      "Forgetting await on reply.json()",
      "Leaving Loading... on the page",
    ],
  },
  "js-10-medium": {
    hiddenChecks: [
      scenarioWith(
        "A 404 says so",
        [{ respond: true }],
        [
          { selector: "#status", text: "Could not load the students" },
          { selector: "#students li", count: 0 },
        ],
        { api: { "GET /api/students": { status: 404, body: [] } } },
      ),
      scenarioWith(
        "Students are listed, and the status is empty",
        [{ respond: true }],
        [
          { selector: "#students li", count: 3 },
          { selector: "#status", text: "" },
        ],
        {
          api: {
            "GET /api/students": {
              body: [
                { id: 1, name: "A" },
                { id: 2, name: "B" },
                { id: 3, name: "C" },
              ],
            },
          },
        },
      ),
      scenarioWith(
        "Loading is shown until the answer comes",
        [],
        [{ selector: "#status", text: "Loading..." }],
        { api: { "GET /api/students": { body: [] } } },
      ),
    ],
    solution: withScript(
      "js-10-medium",
      `${LIST_PREFIX}async function load() {\n  try {\n    const reply = await fetch("/api/students");\n    if (!reply.ok) throw new Error("Server said " + reply.status);\n    const students = await reply.json();\n    if (students.length === 0) {\n      status.textContent = "No students yet";\n      return;\n    }\n    status.textContent = "";\n    for (const student of students) show(student);\n  } catch (error) {\n    status.textContent = "Could not load the students";\n  }\n}\n\nload();\n`,
    ),
    commonMistakes: [
      "Checking only for a thrown error, and not reply.ok",
      "Showing the empty-list message for a failure",
      "Clearing Loading... before the answer arrives",
    ],
  },
  "js-10-hard": {
    hiddenChecks: [
      scenarioWith(
        "The server's name is shown, not the typed one",
        [
          { respond: true },
          { type: "#name", text: "meena" },
          { submit: "#add-form" },
          { respond: true },
        ],
        [{ selector: "#students li:last-child", text: "Meena" }],
        {
          api: {
            "GET /api/students": { body: TWO },
            "POST /api/students": { status: 201, body: { id: 3, name: "Meena" } },
          },
        },
      ),
      scenarioWith(
        "The name is trimmed before it is sent",
        [
          { respond: true },
          { type: "#name", text: "  Meena  " },
          { submit: "#add-form" },
          { respond: true },
        ],
        [{ selector: "#students li", count: 3 }],
        {
          api: {
            "GET /api/students": { body: TWO },
            "POST /api/students": { status: 201, body: { id: 3, name: "Meena" } },
          },
          sent: [{ method: "POST", url: "/api/students", body: { name: "Meena" } }],
        },
      ),
      scenarioWith(
        "A request that fails is reported",
        [
          { respond: true },
          { type: "#name", text: "Meena" },
          { submit: "#add-form" },
          { respond: true },
        ],
        [
          { selector: "#status", text: "Could not add the student" },
          { selector: "#students li", count: 2 },
        ],
        { api: { "GET /api/students": { body: TWO }, "POST /api/students": { error: true } } },
      ),
      scenarioWith(
        "Two students can be added one after the other",
        [
          { respond: true },
          { type: "#name", text: "Meena" },
          { submit: "#add-form" },
          { respond: true },
          { type: "#name", text: "Meena" },
          { submit: "#add-form" },
          { respond: true },
        ],
        [
          { selector: "#students li", count: 4 },
          { selector: "#name", value: "" },
        ],
        {
          api: {
            "GET /api/students": { body: TWO },
            "POST /api/students": { status: 201, body: { id: 3, name: "Meena" } },
          },
        },
      ),
    ],
    solution: withScript(
      "js-10-hard",
      `${LIST_PREFIX}const form = document.querySelector("#add-form");\nconst input = document.querySelector("#name");\n\nasync function load() {\n  try {\n    const reply = await fetch("/api/students");\n    if (!reply.ok) throw new Error("Server said " + reply.status);\n    const students = await reply.json();\n    for (const student of students) show(student);\n  } catch (error) {\n    status.textContent = "Could not load the students";\n  }\n}\n\nform.addEventListener("submit", async (event) => {\n  event.preventDefault();\n  const name = input.value.trim();\n  if (name === "") return;\n  try {\n    const reply = await fetch("/api/students", {\n      method: "POST",\n      headers: { "Content-Type": "application/json" },\n      body: JSON.stringify({ name }),\n    });\n    if (!reply.ok) throw new Error("Server said " + reply.status);\n    const student = await reply.json();\n    show(student);\n    input.value = "";\n    status.textContent = "";\n  } catch (error) {\n    status.textContent = "Could not add the student";\n  }\n});\n\nload();\n`,
    ),
    commonMistakes: [
      "Showing the typed name instead of the server's answer",
      "Sending the name with spaces around it",
      "Forgetting reply.ok, so a 500 is shown as a student",
      "Forgetting the Content-Type header or JSON.stringify",
      "Not calling preventDefault on the form",
    ],
  },
  "js-11-easy": {
    hiddenChecks: [
      call("summary", [[5]], "Total: 5"),
      call("summary", [[-3, 3]], "Total: 0"),
      call("summary", [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]], "Total: 55"),
    ],
    solution: {
      ...starterOf("js-11-easy"),
      "stats.js":
        "export function total(marks) {\n  let sum = 0;\n  for (const mark of marks) {\n    sum = sum + mark;\n  }\n  return sum;\n}\n",
    },
    commonMistakes: [
      "Writing total but not exporting it",
      "Exporting it under another name",
      "Joining the numbers as text",
    ],
  },
  "js-11-medium": {
    hiddenChecks: [
      call("welcome", [["Meena"]], ["Hello, Meena!"]),
      call("welcome", [["A", "B", "C"]], ["Hello, A!", "Hello, B!", "Hello, C!"]),
    ],
    solution: {
      "greeting.js": "export default function greet(name) {\n  return `Hello, ${name}!`;\n}\n",
      "script.js":
        'import greet from "./greeting.js";\n\nexport function welcome(names) {\n  return names.map((name) => greet(name));\n}\n',
    },
    commonMistakes: [
      "Importing a default export with braces",
      "A named export where a default one is needed",
      "Passing greet straight to map, which also gives it the index",
    ],
  },
  "js-11-hard": {
    hiddenChecks: [
      call("twoCounters", [], [2, 11]),
      call("afterReset", [], 5),
      call("isPrivate", [], ["undefined", "undefined", ["increment", "reset", "value"]]),
    ],
    solution: {
      ...starterOf("js-11-hard"),
      "counter.js":
        "export function createCounter(start) {\n  let count = start;\n  return {\n    increment() {\n      count += 1;\n    },\n    reset() {\n      count = start;\n    },\n    value() {\n      return count;\n    },\n  };\n}\n",
    },
    commonMistakes: [
      "Keeping the number in a variable at the top of the file, shared by every counter",
      "Making count a property of the object, so it is no longer private",
      "reset going back to 0 instead of to start",
    ],
  },
  "js-12-easy": {
    hiddenChecks: [
      call("isEven", [-4], true),
      call("isEven", [-3], false),
      call("isEven", [1000000], true),
      call("isEven", [1], false),
    ],
    solution: {
      ...starterOf("js-12-easy"),
      "script.js": starterOf("js-12-easy")["script.js"]!.replace(
        "export function isEven(n) {\n}",
        "export function isEven(n) {\n  return n % 2 === 0;\n}",
      ),
    },
    commonMistakes: [
      "n % 2 == 1, which is wrong for negative numbers",
      "Returning the remainder, not true or false",
    ],
  },
  "js-12-medium": {
    hiddenChecks: [
      call("average", [[10, 20]], 15),
      call("average", [[1, 2]], 1.5),
      call("average", [[]], 0),
      call("average", [[-4, 4]], 0),
    ],
    solution: {
      ...starterOf("js-12-medium"),
      "script.js": starterOf("js-12-medium")["script.js"]!.replace(
        "  return total / (list.length - 1);",
        "  if (list.length === 0) return 0;\n  return total / list.length;",
      ),
    },
    commonMistakes: [
      "Dividing by one less than the count",
      "Dividing by zero for an empty list, which gives NaN",
      "Changing the tests so they pass",
    ],
  },
  "js-12-hard": {
    hiddenChecks: [
      call("verify", [], [true, false, false]),
      call("verifyAll", [], [true, false, false, false]),
    ],
    solution: {
      "script.js": starterOf("js-12-hard")["script.js"]!.replace(
        "  // for example: if (fn(1996) !== true) return false;\n  return true;",
        "  if (fn(2023) !== false) return false;\n  if (fn(1996) !== true) return false;\n  if (fn(1900) !== false) return false;\n  if (fn(2000) !== true) return false;\n  if (fn(1800) !== false) return false;\n  return true;",
      ),
    },
    commonMistakes: [
      "Only testing years every version gets right, such as 1996",
      "Not testing a century year that is not divisible by 400",
      "Returning true at the first assertion that holds",
    ],
  },
};
