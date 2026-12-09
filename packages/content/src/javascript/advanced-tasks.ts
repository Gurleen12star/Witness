import type { ApiMock, Task } from "@witness/shared";
import { call, p, page, prints, scenarioWith } from "../helpers.js";

const script = (code: string) => ({ "script.js": code });
const SCRIPT = '<script src="script.js"></script>';
const files = (body: string, code: string) => ({
  "index.html": page("Practice", `${body}\n${SCRIPT}`),
  "script.js": code,
});

/** A pretend server that answers after a moment, as the task says: the starter of the async tasks. */
export const PRETEND_SERVER = `// A pretend server: it answers after a moment. Don't change it.
function getMark(id) {
  const marks = { 1: 82, 2: 67, 3: 91 };
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id in marks) resolve(marks[id]);
      else reject(new Error("No student " + id));
    }, 100 * id);
  });
}

`;

const STUDENTS: ApiMock = {
  "GET /api/students": {
    body: [
      { id: 1, name: "Asha" },
      { id: 2, name: "Ravi" },
      { id: 3, name: "Meena" },
    ],
  },
};
const TWO_STUDENTS = [
  { id: 1, name: "Asha" },
  { id: 2, name: "Ravi" },
];

/** The kit the testing tasks use: a tiny `test` and `expect`, which print one line for each test. */
export const TESTKIT = `let passed = 0;
let failed = 0;
let queued = false;

export function expect(actual) {
  return {
    toBe(expected) {
      if (actual !== expected)
        throw new Error(\`expected \${JSON.stringify(expected)}, got \${JSON.stringify(actual)}\`);
    },
  };
}

export function test(name, run) {
  try {
    run();
    passed += 1;
    console.log("\\u2713 " + name);
  } catch (error) {
    failed += 1;
    console.log("\\u2717 " + name + ": " + error.message);
  }
  // The summary comes once, after every test has run.
  if (!queued) {
    queued = true;
    Promise.resolve().then(() => console.log(\`\${passed} passed, \${failed} failed\`));
  }
}
`;

/** JavaScript, Advanced: asynchronous code, servers, modules, and tests. */
export const jsAdvancedTasks: Task[] = [
  /* ------------------------------------------------------- Module 9: asynchronous code */
  {
    id: "js-9-easy",
    moduleId: "js-9",
    difficulty: "easy",
    title: "Wait a moment",
    language: "javascript",
    statement: [
      p(
        "Write `pause(ms)` that returns a **promise**. After `ms` milliseconds it resolves with the text `done`.",
      ),
    ],
    examples: [{ input: "pause(50)", output: 'a promise that gives "done" after 50 ms' }],
    starter: script("function pause(ms) {\n}\n"),
    visibleChecks: [call("pause", [50], "done"), call("pause", [0], "done")],
    hints: [
      "Return new Promise((resolve) => { ... }).",
      "Call setTimeout inside, and resolve in the function it runs after ms.",
      'return new Promise((resolve) => { setTimeout(() => resolve("done"), ms); });',
    ],
    flowchartRequired: true,
  },
  {
    id: "js-9-medium",
    moduleId: "js-9",
    difficulty: "medium",
    title: "One mark, safely",
    language: "javascript",
    statement: [
      p(
        "`getMark(id)` is a pretend server: it gives a promise of that student's mark, or rejects for a student that does not exist.",
      ),
      p(
        "Write an **async** function `markOf(id)` that returns `{ id, mark }`. When the server has no such student, return `{ id, mark: null }` instead of letting the error through.",
      ),
    ],
    examples: [
      { input: "markOf(2)", output: "{ id: 2, mark: 67 }" },
      { input: "markOf(9)", output: "{ id: 9, mark: null }" },
    ],
    starter: script(`${PRETEND_SERVER}async function markOf(id) {\n}\n`),
    visibleChecks: [
      call("markOf", [2], { id: 2, mark: 67 }),
      call("markOf", [9], { id: 9, mark: null }),
    ],
    hints: [
      "await waits for the promise. A rejected promise makes await throw.",
      "Put the await inside try, and return the null version from catch.",
      "try { const mark = await getMark(id); return { id, mark }; } catch (error) { return { id, mark: null }; }",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-9-hard",
    moduleId: "js-9",
    difficulty: "hard",
    title: "Class average",
    language: "javascript",
    statement: [
      p(
        "Write an async function `classAverage(ids)` that asks `getMark` for **every** id together, and returns the average of the marks that came back, rounded to the nearest whole number.",
      ),
      p(
        "A student that does not exist is skipped, and does not spoil the others. If no mark came back at all, return `null`.",
      ),
    ],
    examples: [
      { input: "classAverage([1, 2, 3])", output: "80", explanation: "(82 + 67 + 91) / 3 = 80" },
      { input: "classAverage([1, 9])", output: "82" },
      { input: "classAverage([8, 9])", output: "null" },
    ],
    starter: script(`${PRETEND_SERVER}async function classAverage(ids) {\n}\n`),
    visibleChecks: [
      call("classAverage", [[1, 2, 3]], 80),
      call("classAverage", [[1, 9]], 82),
      call("classAverage", [[8, 9]], null),
    ],
    hints: [
      "Start all the requests at once: ids.map((id) => getMark(id)) makes the list of promises.",
      "Promise.allSettled waits for every one and tells you which worked. Keep the fulfilled ones.",
      'const results = await Promise.allSettled(ids.map((id) => getMark(id))); const marks = results.filter((r) => r.status === "fulfilled").map((r) => r.value); then average, or null when there are none.',
    ],
    flowchartRequired: true,
  },

  /* --------------------------------------------------------- Module 10: servers */
  {
    id: "js-10-easy",
    moduleId: "js-10",
    difficulty: "easy",
    title: "Load the students",
    language: "html",
    statement: [
      p(
        "The page says `Loading...` in `#status`. Ask the server for `GET /api/students` with `fetch`. It answers with a list of students, each with an `id` and a `name`.",
      ),
      p(
        "When they arrive, empty `#status` and add an `<li>` with the name for each student to `#students`.",
      ),
    ],
    examples: [{ input: "3 students", output: "3 list items, and no status text" }],
    starter: files(
      '<h1>Students</h1>\n<p id="status">Loading...</p>\n<ul id="students"></ul>',
      "// fetch the list, then show it\n",
    ),
    visibleChecks: [
      scenarioWith(
        "Loading first, then the whole list",
        [
          {
            expect: [
              { selector: "#status", text: "Loading..." },
              { selector: "#students li", count: 0 },
            ],
          },
          { respond: true },
        ],
        [
          { selector: "#students li", count: 3 },
          { selector: "#status", text: "" },
        ],
        { api: STUDENTS },
      ),
      scenarioWith(
        "Every student is listed, in order",
        [{ respond: true }],
        [
          { selector: "#students li:nth-child(1)", text: "Asha" },
          { selector: "#students li:nth-child(3)", text: "Meena" },
        ],
        { api: STUDENTS },
      ),
      scenarioWith(
        "The page asks for the students",
        [{ respond: true }],
        [{ selector: "#students li", count: 3 }],
        {
          api: STUDENTS,
          sent: [{ method: "GET", url: "/api/students" }],
        },
      ),
    ],
    hints: [
      "fetch(url) gives a promise of the reply. await it inside an async function, then await reply.json().",
      "Loop over the students and make an li for each, as you did with the DOM.",
      'async function load() { const reply = await fetch("/api/students"); const students = await reply.json(); status.textContent = ""; for (const s of students) { ... } } load();',
    ],
    flowchartRequired: false,
  },
  {
    id: "js-10-medium",
    moduleId: "js-10",
    difficulty: "medium",
    title: "When it goes wrong",
    language: "html",
    statement: [
      p(
        "Servers fail, and lists can be empty. Make the page tell the user what happened in `#status`:",
      ),
      p(
        "If the request cannot be made, or the server answers with an error status, show `Could not load the students`. If the server answers with an empty list, show `No students yet`. When there are students, `#status` is empty, and the list is shown.",
      ),
    ],
    examples: [
      { input: "a failed request", output: "Could not load the students" },
      { input: "[]", output: "No students yet" },
    ],
    starter: files(
      '<h1>Students</h1>\n<p id="status">Loading...</p>\n<ul id="students"></ul>',
      "// fetch the list, and handle every way it can go\n",
    ),
    visibleChecks: [
      scenarioWith(
        "A request that fails says so",
        [{ respond: true }],
        [{ selector: "#status", text: "Could not load the students" }],
        { api: { "GET /api/students": { error: true } } },
      ),
      scenarioWith(
        "A server error says so too",
        [{ respond: true }],
        [{ selector: "#status", text: "Could not load the students" }],
        { api: { "GET /api/students": { status: 500, body: { error: "oops" } } } },
      ),
      scenarioWith(
        "An empty list says so",
        [{ respond: true }],
        [
          { selector: "#status", text: "No students yet" },
          { selector: "#students li", count: 0 },
        ],
        { api: { "GET /api/students": { body: [] } } },
      ),
    ],
    hints: [
      "Two things can go wrong. A thrown error means the request never arrived. reply.ok being false means the server answered with an error.",
      "Put the whole thing in try/catch, and throw your own error when reply.ok is false, so both ways end in the same message.",
      'try { const reply = await fetch("/api/students"); if (!reply.ok) throw new Error("bad"); const students = await reply.json(); ... } catch { status.textContent = "Could not load the students"; }',
    ],
    flowchartRequired: false,
  },
  {
    id: "js-10-hard",
    moduleId: "js-10",
    difficulty: "hard",
    title: "Add a student",
    language: "html",
    statement: [
      p(
        'The list loads from `GET /api/students`, as before. The form `#add-form` has a box `#name`. When it is sent with a name, `POST /api/students` with the JSON body `{ "name": ... }`. The server answers with the new student, including its `id`.',
      ),
      p(
        "Add an `<li>` to `#students` with the **name from the server's answer**, and empty the box. Ignore a blank name (don't send anything). If the server cannot add it, show `Could not add the student` in `#status`, and leave the list as it was.",
      ),
    ],
    examples: [
      { input: 'add "Meena"', output: "POST /api/students {name: Meena}, then a new list item" },
    ],
    starter: files(
      '<h1>Students</h1>\n<p id="status"></p>\n<ul id="students"></ul>\n<form id="add-form">\n  <label for="name">Name</label>\n  <input id="name" type="text" />\n  <button type="submit">Add</button>\n</form>',
      "// Load the list, and send each new student to the server\n",
    ),
    visibleChecks: [
      scenarioWith(
        "A new student is sent, and shown",
        [
          { respond: true },
          { type: "#name", text: "Meena" },
          { submit: "#add-form" },
          { respond: true },
        ],
        [
          { selector: "#students li", count: 3 },
          { selector: "#students li:last-child", text: "Meena" },
          { selector: "#name", value: "" },
        ],
        {
          api: {
            "GET /api/students": { body: TWO_STUDENTS },
            "POST /api/students": { status: 201, body: { id: 3, name: "Meena" } },
          },
          sent: [{ method: "POST", url: "/api/students", body: { name: "Meena" } }],
        },
      ),
      scenarioWith(
        "A failure is reported, and the list stays",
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
        {
          api: {
            "GET /api/students": { body: TWO_STUDENTS },
            "POST /api/students": { status: 500, body: {} },
          },
        },
      ),
      scenarioWith(
        "A blank name is not sent",
        [
          { respond: true },
          { type: "#name", text: "   " },
          { submit: "#add-form" },
          { respond: true },
        ],
        [{ selector: "#students li", count: 2 }],
        {
          api: {
            "GET /api/students": { body: TWO_STUDENTS },
            "POST /api/students": { status: 201, body: { id: 9, name: "   " } },
          },
        },
      ),
    ],
    hints: [
      "Load the list as in the first task. Then listen for submit on the form, and call preventDefault().",
      'fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) }). Check reply.ok.',
      "Read the new student with await reply.json(), and make the li from its name. Show the error message in catch, or when reply.ok is false.",
    ],
    flowchartRequired: false,
  },

  /* --------------------------------------------------------- Module 11: modules */
  {
    id: "js-11-easy",
    moduleId: "js-11",
    difficulty: "easy",
    title: "Share a function",
    language: "javascript",
    statement: [
      p(
        "`script.js` already imports `total` from `stats.js` and uses it. Open `stats.js` and write it: `total(marks)` returns the sum of an array of numbers. **Export** it, so the other file can import it.",
      ),
    ],
    examples: [{ input: "summary([10, 20, 12])", output: '"Total: 42"' }],
    starter: {
      "script.js":
        'import { total } from "./stats.js";\n\nexport function summary(marks) {\n  return "Total: " + total(marks);\n}\n',
      "stats.js": "// Write and export total(marks)\n",
    },
    visibleChecks: [
      call("summary", [[10, 20, 12]], "Total: 42"),
      call("summary", [[]], "Total: 0"),
    ],
    hints: [
      "The import in script.js looks for a named export called total in stats.js.",
      "Write the function in stats.js and put the word export in front of it.",
      "export function total(marks) { let sum = 0; for (const mark of marks) sum += mark; return sum; }",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-11-medium",
    moduleId: "js-11",
    difficulty: "medium",
    title: "A default export",
    language: "javascript",
    statement: [
      p(
        "Write both files. `greeting.js` has one **default export**: `greet(name)`, which returns `Hello, <name>!`.",
      ),
      p(
        "`script.js` imports it, and exports `welcome(names)`, which returns an array with a greeting for each name.",
      ),
    ],
    examples: [
      {
        input: 'welcome(["Asha", "Ravi"])',
        output: '["Hello, Asha!", "Hello, Ravi!"]',
      },
    ],
    starter: {
      "script.js": "// Import greet, and export welcome(names)\n",
      "greeting.js": "// Export greet(name) as the default\n",
    },
    visibleChecks: [
      call("welcome", [["Asha", "Ravi"]], ["Hello, Asha!", "Hello, Ravi!"]),
      call("welcome", [[]], []),
    ],
    hints: [
      "A default export is written export default function greet(name) { ... }.",
      'A default import has no braces: import greet from "./greeting.js".',
      'greeting.js: export default function greet(name) { return `Hello, ${name}!`; }  script.js: import greet from "./greeting.js"; export function welcome(names) { return names.map(greet); }',
    ],
    flowchartRequired: true,
  },
  {
    id: "js-11-hard",
    moduleId: "js-11",
    difficulty: "hard",
    title: "A private counter",
    language: "javascript",
    statement: [
      p(
        "Write `counter.js`, which exports `createCounter(start)`. It returns an object with three methods: `increment()` adds one, `reset()` goes back to `start`, and `value()` gives the current number.",
      ),
      p(
        "Every counter has its **own** number, and the number is **private**: nothing outside can read or change it except through the methods, so there is no property called `count` on the object. `script.js` uses your counters, and is already written.",
      ),
    ],
    examples: [{ input: "twoCounters()", output: "[2, 11]", explanation: "two separate counters" }],
    starter: {
      "script.js":
        'import { createCounter } from "./counter.js";\n\nexport function twoCounters() {\n  const a = createCounter(0);\n  const b = createCounter(10);\n  a.increment();\n  a.increment();\n  b.increment();\n  return [a.value(), b.value()];\n}\n\nexport function afterReset() {\n  const c = createCounter(5);\n  c.increment();\n  c.increment();\n  c.reset();\n  return c.value();\n}\n\nexport function isPrivate() {\n  const c = createCounter(3);\n  return [typeof c.count, typeof c.start, Object.keys(c).sort()];\n}\n',
      "counter.js": "// Export createCounter(start)\n",
    },
    visibleChecks: [call("twoCounters", [], [2, 11]), call("afterReset", [], 5)],
    hints: [
      "createCounter returns an object. The number it keeps is a variable inside createCounter, not a property of the object.",
      "The methods are functions made inside createCounter, so they can see the variable. That is called a closure.",
      "export function createCounter(start) { let count = start; return { increment() { count += 1; }, reset() { count = start; }, value() { return count; } }; }",
    ],
    flowchartRequired: true,
  },

  /* --------------------------------------------------------- Module 12: tests */
  {
    id: "js-12-easy",
    moduleId: "js-12",
    difficulty: "easy",
    title: "Make the tests pass",
    language: "javascript",
    statement: [
      p(
        "`script.js` has three tests for `isEven(n)`, and the function is empty, so they fail. Write `isEven` so that all three pass. The tests print one line each, and a summary.",
      ),
    ],
    examples: [{ input: "(run it)", output: "3 passed, 0 failed" }],
    starter: {
      "script.js":
        'import { test, expect } from "./testkit.js";\n\nexport function isEven(n) {\n}\n\ntest("2 is even", () => {\n  expect(isEven(2)).toBe(true);\n});\n\ntest("7 is odd", () => {\n  expect(isEven(7)).toBe(false);\n});\n\ntest("0 is even", () => {\n  expect(isEven(0)).toBe(true);\n});\n',
      "testkit.js": TESTKIT,
    },
    visibleChecks: [
      prints(
        ["✓ 2 is even", "✓ 7 is odd", "✓ 0 is even", "3 passed, 0 failed"],
        "All three tests pass",
      ),
    ],
    hints: [
      "A number is even when dividing it by 2 leaves nothing over.",
      "The remainder is n % 2. Return whether it is 0.",
      "return n % 2 === 0;",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-12-medium",
    moduleId: "js-12",
    difficulty: "medium",
    title: "What the tests found",
    language: "javascript",
    statement: [
      p(
        "`average(list)` should give the average of a list of numbers, and `0` for an empty list. The tests in `script.js` already fail. Read what they say, find the bug, and fix `average`. Do not change the tests.",
      ),
    ],
    examples: [{ input: "average([2, 4, 6])", output: "4" }],
    starter: {
      "script.js":
        'import { test, expect } from "./testkit.js";\n\nexport function average(list) {\n  let total = 0;\n  for (const n of list) {\n    total += n;\n  }\n  return total / (list.length - 1);\n}\n\ntest("the average of 2, 4 and 6 is 4", () => {\n  expect(average([2, 4, 6])).toBe(4);\n});\n\ntest("the average of one number is that number", () => {\n  expect(average([9])).toBe(9);\n});\n\ntest("the average of nothing is 0", () => {\n  expect(average([])).toBe(0);\n});\n',
      "testkit.js": TESTKIT,
    },
    visibleChecks: [
      prints(
        [
          "✓ the average of 2, 4 and 6 is 4",
          "✓ the average of one number is that number",
          "✓ the average of nothing is 0",
          "3 passed, 0 failed",
        ],
        "All three tests pass",
      ),
    ],
    hints: [
      "Look at the first failing test: what did it expect, and what did it get?",
      "The total is right. The number it is divided by is not the number of items.",
      "Divide by list.length, and return 0 first when the list is empty.",
    ],
    flowchartRequired: true,
  },
  {
    id: "js-12-hard",
    moduleId: "js-12",
    difficulty: "hard",
    title: "Tests that catch the bugs",
    language: "javascript",
    statement: [
      p(
        "`isLeapYear` is right. `leapV1`, `leapV2` and `leapV3` are each wrong in one way. Write `checkLeap(fn)`: it runs your assertions on the function it is given, and returns `true` if **all** hold, and `false` if any fails.",
      ),
      p(
        "Your checks must pass the real function and fail every wrong one. `verify()` and `verifyAll()` call it on each. Choose your years carefully: the rules are divisible by 4, except by 100, except by 400.",
      ),
    ],
    examples: [{ input: "verify()", output: "[true, false, false]" }],
    starter: {
      "script.js":
        "export function isLeapYear(year) {\n  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;\n}\n\n// Each of these is wrong in one way. Your tests must tell them from the real one.\nfunction leapV1(year) {\n  return year % 4 === 0;\n}\nfunction leapV2(year) {\n  return year % 4 === 0 && year % 100 !== 0;\n}\nfunction leapV3(year) {\n  return (year % 4 === 0 && year % 100 !== 0) || year % 200 === 0;\n}\n\n// Return true when every assertion holds for fn, and false when one fails.\nexport function checkLeap(fn) {\n  // for example: if (fn(1996) !== true) return false;\n  return true;\n}\n\nexport function verify() {\n  return [checkLeap(isLeapYear), checkLeap(leapV1), checkLeap(leapV2)];\n}\n\nexport function verifyAll() {\n  return [checkLeap(isLeapYear), checkLeap(leapV1), checkLeap(leapV2), checkLeap(leapV3)];\n}\n",
    },
    visibleChecks: [call("verify", [], [true, false, false])],
    hints: [
      "Every wrong version agrees with the real one on most years. You need years where they differ.",
      "1900 is divisible by 100 but not by 400. 2000 is divisible by 400. 1800 is divisible by 100 and 200, but not by 400.",
      "Check 2023 (not a leap year), 1996 (leap), 1900 (not), 2000 (leap) and 1800 (not): return false at the first one that is wrong.",
    ],
    flowchartRequired: true,
  },
];
