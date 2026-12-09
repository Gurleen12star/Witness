import type { Lesson } from "@witness/shared";
import { check, html, js, list, p, page, tip, warn } from "../helpers.js";

/** JavaScript, Advanced: modules 9 (asynchronous code), 10 (servers), 11 (modules) and 12 (tests). */
export const jsAdvancedLessons: Lesson[] = [
  /* ------------------------------------------------------------- Module 9: asynchronous code */
  {
    id: "js-9-1",
    title: "Waiting without freezing",
    minutes: 12,
    blocks: [
      p(
        "Some things take time: asking a server for data, reading a file, waiting for a timer. If JavaScript stood still until each one finished, the whole page would freeze. Instead it starts the slow job, carries on, and comes back when the job is done. That is **asynchronous** code.",
      ),
      js(
        'console.log("one");\nsetTimeout(() => console.log("two"), 1000);\nconsole.log("three");\n// prints: one, three, and a second later: two',
        "The timer doesn't hold up the line after it",
      ),
      p(
        "A **promise** is an object that stands for an answer that has not arrived yet. It is in one of three states: pending, fulfilled (with a value) or rejected (with an error). You say what to do when it settles:",
      ),
      js(
        'function pause(ms) {\n  return new Promise((resolve) => {\n    setTimeout(() => resolve("done"), ms);\n  });\n}\n\npause(500)\n  .then((value) => console.log(value))  // "done", half a second later\n  .catch((error) => console.log("failed: " + error.message));',
        "Making a promise, and using it",
      ),
      list([
        "`resolve(value)` makes the promise fulfilled, and hands `value` to `.then`.",
        "`reject(error)` makes it rejected, and hands the error to `.catch`.",
        "`.then` returns **another promise**, so you can chain: each step gets the last step's answer.",
        "A `.catch` at the end of a chain catches a failure from any step above it.",
      ]),
      js(
        'getMark(1)\n  .then((mark) => mark + 5)           // 82 becomes 87\n  .then((mark) => console.log(mark)) // 87\n  .catch((error) => console.log("No mark: " + error.message));',
        "A chain",
      ),
      warn(
        "A promise whose failure nobody catches fails silently, or stops your program with an 'unhandled rejection'. Always end a chain with `.catch`, or use `try/catch` with `await`, which is next.",
      ),
      {
        type: "tryit",
        language: "javascript",
        code: 'function pause(ms) {\n  return new Promise((resolve) => setTimeout(() => resolve("waited " + ms), ms));\n}\n\nconsole.log("start");\npause(300).then((text) => console.log(text));\nconsole.log("end");',
        prompt:
          "Which prints first, end or waited 300? Change the order, then chain a second pause.",
      },
      check(
        "js-9-1-a",
        'What does this print? `console.log("a"); setTimeout(() => console.log("b"), 0); console.log("c");`',
        ["a b c", "a c b", "b a c", "c b a"],
        1,
        "Even with 0 milliseconds, the timer's function waits until the current code has finished. So a, c, then b.",
      ),
      check(
        "js-9-1-b",
        "What does `.catch` receive?",
        [
          "The value of the last .then",
          "The error that rejected the promise",
          "Nothing",
          "The promise itself",
        ],
        1,
        "catch runs when a promise in the chain is rejected, and gets the reason.",
      ),
    ],
    practice: {
      goal: "Write pause(ms), which returns a promise that resolves after ms milliseconds, then print 'done' when it finishes.",
      files: { "script.js": "// new Promise((resolve) => { ... setTimeout(...) ... })\n" },
    },
  },
  {
    id: "js-9-2",
    title: "async and await",
    minutes: 12,
    blocks: [
      p(
        "Chains of `.then` get hard to read. `async` and `await` let you write the same thing in the order you think it. Mark a function `async`, and inside it `await` a promise to pause **that function** (not the page) until the answer arrives:",
      ),
      js(
        'async function showMark(id) {\n  const mark = await getMark(id); // waits here, the page stays free\n  console.log("Mark: " + mark);\n  return mark;\n}\n\nshowMark(1); // returns a promise at once',
        "The same job, as it reads",
      ),
      list([
        "An `async` function **always returns a promise**. What it returns becomes the promise's value.",
        "`await` only works inside an `async` function.",
        "If an awaited promise is rejected, `await` throws, so you handle it with `try/catch`.",
      ]),
      js(
        'async function safeMark(id) {\n  try {\n    return await getMark(id);\n  } catch (error) {\n    console.log("Could not load " + id + ": " + error.message);\n    return null;\n  }\n}',
        "Handling a failure",
      ),
      p(
        "One `await` after another runs **one after the other**. If the jobs don't depend on each other, start them together and wait for all:",
      ),
      js(
        "async function total(ids) {\n  // all three requests start at once\n  const marks = await Promise.all(ids.map((id) => getMark(id)));\n  return marks.reduce((sum, mark) => sum + mark, 0);\n}",
        "Promise.all: wait for every answer",
      ),
      p(
        "`Promise.all` fails as soon as **one** promise fails. When a failure should not spoil the rest, `Promise.allSettled` waits for all and tells you how each went:",
      ),
      js(
        'const results = await Promise.allSettled([getMark(1), getMark(99), getMark(2)]);\n// [ {status:"fulfilled", value:82}, {status:"rejected", reason:Error}, {status:"fulfilled", value:67} ]\nconst good = results.filter((r) => r.status === "fulfilled").map((r) => r.value);',
        "allSettled: keep what worked",
      ),
      tip(
        "Forgetting `await` is the commonest bug: you get a promise instead of the value, and printing it shows `Promise { <pending> }`.",
      ),
      check(
        "js-9-2-a",
        "What does an `async` function return when it says `return 5`?",
        ["5", "A promise of 5", "undefined", "An error"],
        1,
        "An async function always wraps what it returns in a promise. The caller awaits it to get the 5.",
      ),
      check(
        "js-9-2-b",
        "You need five independent answers from a server. What is the faster way?",
        [
          "await them one after the other",
          "Start them all, then await Promise.all",
          "Use setTimeout between them",
          "There is no difference",
        ],
        1,
        "With Promise.all the five requests are in flight together, so the total wait is about the slowest one, not the sum.",
      ),
      check(
        "js-9-2-c",
        "Which tool keeps the answers that worked when some requests fail?",
        ["Promise.all", "Promise.allSettled", "await", "Promise.reject"],
        1,
        "allSettled waits for all of them and reports each as fulfilled or rejected, so you can keep the good ones.",
      ),
    ],
    practice: {
      goal: "Write an async function that awaits getMark(1) and prints it, and prints 'none' if it fails.",
      files: {
        "script.js":
          "// A pretend server. Don't change it.\nfunction getMark(id) {\n  const marks = { 1: 82, 2: 67, 3: 91 };\n  return new Promise((resolve, reject) => {\n    setTimeout(() => (id in marks ? resolve(marks[id]) : reject(new Error('No student ' + id))), 100);\n  });\n}\n",
      },
    },
  },

  /* ------------------------------------------------------------- Module 10: talking to servers */
  {
    id: "js-10-1",
    title: "Asking a server for data",
    minutes: 12,
    blocks: [
      p(
        "Most pages show data that lives on a server. `fetch` asks for it. It returns a promise of a **response**; the response's body is read with another promise, `json()`:",
      ),
      js(
        'async function loadStudents() {\n  const reply = await fetch("/api/students");\n  const students = await reply.json(); // the body, turned into objects\n  return students;\n}',
        "fetch, then json",
      ),
      p(
        "The server sends **JSON**: text that looks like JavaScript objects and arrays. `reply.json()` turns the text into real objects. To send data, turn objects into text with `JSON.stringify`.",
      ),
      js(
        'const text = JSON.stringify({ name: "Asha", marks: 82 });\nconsole.log(text);              // {"name":"Asha","marks":82}\nconsole.log(JSON.parse(text).name); // "Asha"',
        "Objects to text and back",
      ),
      p(
        "A page that waits for data should say so. Show a message first, and replace it when the data arrives. A good page always shows one of **three states**: loading, the data, or a failure.",
      ),
      html(
        page(
          "Students",
          '<p id="status">Loading...</p>\n<ul id="students"></ul>\n<script src="script.js"></script>',
        ),
        "Start in the loading state",
      ),
      js(
        'const status = document.querySelector("#status");\nconst list = document.querySelector("#students");\n\nasync function load() {\n  const reply = await fetch("/api/students");\n  const students = await reply.json();\n  status.textContent = "";                 // loading is over\n  for (const student of students) {\n    const item = document.createElement("li");\n    item.textContent = student.name;\n    list.append(item);\n  }\n}\nload();',
        "Loading, then the list",
      ),
      tip(
        "In Witness the server is a pretend one that answers your fetch with the data the task describes, so you can practise without a real server.",
      ),
      check(
        "js-10-1-a",
        "What does `await fetch(url)` give you?",
        [
          "The data as objects",
          "A response, whose body you still have to read with json()",
          "The text of the page",
          "A promise",
        ],
        1,
        "fetch answers with a response object. Reading its body is another asynchronous step: await reply.json().",
      ),
      check(
        "js-10-1-b",
        "Why show 'Loading...' first?",
        [
          "fetch needs it",
          "The data takes time, and the page shouldn't look empty or broken meanwhile",
          "It makes the data arrive sooner",
          "It isn't needed",
        ],
        1,
        "The answer arrives later. Saying so tells the user the page is working.",
      ),
    ],
    practice: {
      goal: "Fetch /api/students and print each name with console.log.",
      files: { "script.js": '// const reply = await fetch("/api/students");\n' },
    },
  },
  {
    id: "js-10-2",
    title: "When it goes wrong, and sending data",
    minutes: 12,
    blocks: [
      p(
        "Servers fail, and networks drop. There are two different kinds of failure, and both need handling:",
      ),
      list([
        "**The request never arrived**: no network. `fetch` itself rejects, so you catch it.",
        "**The server answered with an error**: a 404 or a 500. `fetch` does **not** reject; the reply has `ok` set to `false`. You must check.",
      ]),
      js(
        'async function load() {\n  try {\n    const reply = await fetch("/api/students");\n    if (!reply.ok) throw new Error("Server said " + reply.status);\n    const students = await reply.json();\n    show(students);\n  } catch (error) {\n    status.textContent = "Could not load the students";\n  }\n}',
        "Both kinds, in one place",
      ),
      p(
        "Don't forget the case that isn't a failure at all: **nothing to show**. An empty list is a state too, and a message beats a blank space.",
      ),
      p(
        "To send data, say the method, tell the server it is JSON, and put the text in the body. The server usually answers with what it made, including its new `id`:",
      ),
      js(
        'async function addStudent(name) {\n  const reply = await fetch("/api/students", {\n    method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify({ name }),\n  });\n  if (!reply.ok) throw new Error("Server said " + reply.status);\n  return reply.json(); // { id: 4, name: "Meena" }\n}',
        "POST with JSON",
      ),
      p(
        "Show what the **server** returned, not what the user typed. The server may have tidied it, and only it knows the new id. And handle the event as you learned: `preventDefault()` on the form, and ignore a blank name before sending anything.",
      ),
      warn(
        "Never trust that a reply is fine because `fetch` didn't throw. A 500 error page has no JSON, and `reply.json()` would throw a confusing error. Check `reply.ok` first.",
      ),
      check(
        "js-10-2-a",
        "The server answers 404. What does `await fetch(url)` do?",
        [
          "Throws an error",
          "Returns a response with ok set to false",
          "Returns undefined",
          "Waits forever",
        ],
        1,
        "fetch only rejects when the request could not be made at all. An error status is still an answer, so check reply.ok.",
      ),
      check(
        "js-10-2-b",
        "Which header tells a server that the body is JSON?",
        ["Accept: json", "Content-Type: application/json", "Method: POST", "Body: JSON"],
        1,
        "Content-Type says what the body is. Without it, the server may not read it as JSON.",
      ),
      check(
        "js-10-2-c",
        "After posting a new student, which name should the list show?",
        [
          "Whatever the user typed",
          "The name in the server's reply",
          "Always uppercase",
          "None, reload the page",
        ],
        1,
        "The reply is the truth: the server may have changed it and has given it an id.",
      ),
    ],
    practice: {
      goal: "Write addStudent(name) that posts the name as JSON to /api/students and returns the reply's JSON.",
      files: { "script.js": "// fetch(url, { method, headers, body })\n" },
    },
  },

  /* ----------------------------------------------------------- Module 11: modules and tooling */
  {
    id: "js-11-1",
    title: "One job for each file",
    minutes: 12,
    blocks: [
      p(
        "A program in one file gets long, and every name in it can clash with every other. **Modules** let you split it: each file keeps its own names private, and says what it shares with `export`. Another file brings it in with `import`.",
      ),
      js(
        "// stats.js\nexport function total(marks) {\n  return marks.reduce((sum, mark) => sum + mark, 0);\n}\n\nexport const PASS_MARK = 40;\n\nfunction secret() {} // not exported: private to this file",
        "stats.js shares two things",
      ),
      js(
        '// script.js\nimport { total, PASS_MARK } from "./stats.js";\n\nconsole.log(total([72, 85]), PASS_MARK);',
        "script.js uses them",
      ),
      list([
        "The path starts with `./` (this folder) or `../` (the one above). Without it, JavaScript looks for an installed package.",
        "The names in the braces must match the exported names exactly.",
        "A file's top-level names are **private** unless exported, so two files can both have a variable called `total`.",
      ]),
      p(
        "A file can also have one **default export**: the main thing it provides. It is imported without braces, and the importing file picks the name:",
      ),
      js(
        '// greeting.js\nexport default function greet(name) {\n  return `Hello, ${name}!`;\n}\n\n// script.js\nimport greet from "./greeting.js"; // no braces, any name works',
        "Default export",
      ),
      js(
        '// A common mistake:\nimport { greet } from "./greeting.js"; // braces look for a named export, and there is none',
        "Braces mean a named export",
      ),
      tip(
        "A file that exports one function and keeps its helpers private is a small, testable unit. Group by job (stats, greeting, store), not by type.",
      ),
      warn(
        "Circular imports (a imports b, and b imports a) make a mess of the order things load. If two files need each other, move the shared part to a third file.",
      ),
      check(
        "js-11-1-a",
        "A file has `export default function greet() {}`. How do you import it?",
        [
          'import { greet } from "./f.js"',
          'import greet from "./f.js"',
          'import * as greet "./f.js"',
          'require greet "./f.js"',
        ],
        1,
        "A default export is imported without braces. With braces you would be asking for a named export called greet.",
      ),
      check(
        "js-11-1-b",
        "A helper function in `stats.js` is not exported. Can `script.js` call it?",
        [
          "Yes, all files share names",
          "No, it is private to stats.js",
          "Only if it is imported with *",
          "Only in strict mode",
        ],
        1,
        "Anything not exported stays inside its file. That is the point: you choose what the rest of the program can use.",
      ),
    ],
    practice: {
      goal: "Move total(marks) into stats.js, export it, and import it in script.js to print the total.",
      files: {
        "script.js": "// import { total } from './stats.js';\n",
        "stats.js": "// export function total(marks) { ... }\n",
      },
    },
  },
  {
    id: "js-11-2",
    title: "Packages and tools",
    minutes: 10,
    blocks: [
      p(
        "Nobody writes everything from scratch. A **package** is code someone else wrote and shared, and **npm** is the place to get it. A project says what it needs in a file called `package.json`:",
      ),
      js(
        '{\n  "name": "marks-app",\n  "version": "1.0.0",\n  "type": "module",\n  "scripts": {\n    "start": "node server.js",\n    "test": "node --test",\n    "format": "prettier --write ."\n  },\n  "dependencies": {\n    "express": "^4.19.2"\n  },\n  "devDependencies": {\n    "prettier": "^3.3.0"\n  }\n}',
        "package.json",
      ),
      list([
        "`dependencies` are needed when the app runs. `devDependencies` are only for working on it (formatters, test tools).",
        "`npm install` reads the file and downloads everything into `node_modules`. You never edit or commit that folder.",
        "`scripts` are shortcuts: `npm start`, `npm test`, `npm run format`.",
        "`^4.19.2` means 'version 4.19.2, or a newer one that shouldn't break anything'. The exact versions found are written to `package-lock.json`: commit that, so everyone gets the same ones.",
      ]),
      p("Three kinds of tool come with almost every real project:"),
      list([
        "A **formatter** (Prettier) lays out the code the same way every time, so no one argues about spaces.",
        "A **linter** (ESLint) reads your code without running it and warns about likely bugs: an unused variable, a missing `await`.",
        "A **bundler** (Vite, esbuild) joins your many module files into a few small ones for the browser, and compiles newer syntax.",
      ]),
      warn(
        "Every package you add is code you run, written by someone you have never met. Add only what you need, from well-known sources, and keep them updated. Never put secrets such as passwords or API keys in `package.json` or in code you commit.",
      ),
      check(
        "js-11-2-a",
        "Which folder should you commit to Git?",
        [
          "node_modules",
          "package.json and package-lock.json, not node_modules",
          "Only node_modules",
          "None of them",
        ],
        1,
        "package.json and the lock file describe what to install. node_modules is big and can be rebuilt by npm install.",
      ),
      check(
        "js-11-2-b",
        "What does a linter do?",
        [
          "Runs your tests",
          "Warns about likely mistakes without running the code",
          "Compresses your code",
          "Downloads packages",
        ],
        1,
        "A linter reads your code and flags suspicious patterns, such as a variable you never use.",
      ),
    ],
  },

  /* ------------------------------------------------------------------ Module 12: tests */
  {
    id: "js-12-1",
    title: "Tests that tell you when you break something",
    minutes: 12,
    blocks: [
      p(
        "A **test** is a small program that runs your code and checks the answer. When you change something later, you run the tests, and they tell you at once if something stopped working. The more your code grows, the more that is worth.",
      ),
      js(
        'function isEven(n) {\n  return n % 2 === 0;\n}\n\n// a test: do it, then say what you expect\nconst actual = isEven(4);\nif (actual !== true) throw new Error("isEven(4) gave " + actual);',
        "The idea, with no tools",
      ),
      p(
        "Test tools give this a shape. Each test has a **name** that says what should be true, and one or more **assertions**:",
      ),
      js(
        'test("an even number is even", () => {\n  expect(isEven(4)).toBe(true);\n});\n\ntest("an odd number is not even", () => {\n  expect(isEven(7)).toBe(false);\n});',
        "Names that read like sentences",
      ),
      p(
        "Every test follows three steps: **arrange** (set up the input), **act** (call the code), **assert** (check the result). Keep one idea in each test, so that when it fails, its name tells you what broke.",
      ),
      list([
        "Test the usual case.",
        "Test the **edges**: zero, one, the empty list, the biggest and smallest allowed values, the exact boundary (a mark of exactly 40 when 40 passes).",
        "Test the unwanted: wrong input, a missing item.",
      ]),
      tip("Most bugs live at the edges. If a rule says '40 or more passes', test 39, 40 and 41."),
      warn(
        "A test that can never fail is worth nothing. Run your test against a wrong version of the code, and check that it does fail.",
      ),
      check(
        "js-12-1-a",
        "A rule says 'a mark of 40 or more passes'. Which marks are best to test?",
        ["Only 90", "39, 40 and 41", "Only 0 and 100", "Only 40"],
        1,
        "Bugs hide at boundaries: using > instead of >= fails only at exactly 40, and 39 and 41 show the two sides.",
      ),
      check(
        "js-12-1-b",
        "Why give each test its own name?",
        [
          "The tool needs it",
          "When it fails, the name tells you what broke",
          "To make the file longer",
          "Names are optional but faster",
        ],
        1,
        "A failing test called 'a mark of exactly 40 passes' says what to look at before you read any code.",
      ),
    ],
    practice: {
      goal: "Write three tests for isEven: an even number, an odd number, and zero.",
      files: {
        "script.js":
          'import { test, expect } from "./testkit.js";\n\nfunction isEven(n) {\n  return n % 2 === 0;\n}\n\n// test("...", () => { expect(...).toBe(...); });\n',
        "testkit.js":
          'let passed = 0;\nlet failed = 0;\nlet queued = false;\n\nexport function expect(actual) {\n  return {\n    toBe(expected) {\n      if (actual !== expected) throw new Error(`expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);\n    },\n  };\n}\n\nexport function test(name, run) {\n  try {\n    run();\n    passed += 1;\n    console.log("\\u2713 " + name);\n  } catch (error) {\n    failed += 1;\n    console.log("\\u2717 " + name + ": " + error.message);\n  }\n  if (!queued) {\n    queued = true;\n    Promise.resolve().then(() => console.log(`${passed} passed, ${failed} failed`));\n  }\n}\n',
      },
    },
  },
  {
    id: "js-12-2",
    title: "Tests that catch bugs",
    minutes: 12,
    blocks: [
      p(
        "Passing tests only prove something if the tests are good. A test suite is good when a **wrong** version of the code fails it. You can check this yourself, by hand: break the code on purpose, and see that a test turns red. This is called **mutation testing**.",
      ),
      js(
        "function isLeapYear(year) {\n  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;\n}\n\n// Mutants: each is wrong in one way\nfunction leapV1(year) { return year % 4 === 0; }                 // forgets the 100 rule\nfunction leapV2(year) { return year % 4 === 0 && year % 100 !== 0; } // forgets the 400 rule",
        "A correct function and two wrong ones",
      ),
      p("To tell all three apart, the tests need years that exercise each rule:"),
      list([
        "**1996**: divisible by 4, not by 100: a leap year. (Every version agrees, so it proves little on its own.)",
        "**1900**: divisible by 100, not by 400: **not** a leap year. This catches `leapV1`.",
        "**2000**: divisible by 400: a leap year. This catches `leapV2`.",
        "**2023**: not divisible by 4: not a leap year.",
      ]),
      p(
        "Notice that the interesting inputs are the special ones: the exceptions to the rule. Picking them is the real skill of testing.",
      ),
      p(
        "The other way to work is **tests first**. Write a test for something that doesn't work yet and see it fail (red). Write the least code that makes it pass (green). Then tidy up. The failing test proves the test can fail, and the passing one proves you finished.",
      ),
      warn(
        "Don't test **how** the code works inside, only **what** it gives. A test that copies the code's own logic breaks whenever you improve the code, and finds nothing when the logic is wrong.",
      ),
      js(
        '// Reads as a sentence, checks one idea\ntest("1900 is not a leap year, because of the 100 rule", () => {\n  expect(isLeapYear(1900)).toBe(false);\n});',
        "A test with a reason",
      ),
      check(
        "js-12-2-a",
        "Which year tells `year % 4 === 0` apart from the real leap year rule?",
        ["1996", "2023", "1900", "2024"],
        2,
        "1900 is divisible by 4 but is not a leap year, so only the full rule gets it right.",
      ),
      check(
        "js-12-2-b",
        "In 'tests first', what do you do right after writing the new test?",
        ["Delete it", "Run it and see it fail", "Write the whole program", "Commit"],
        1,
        "Seeing it fail proves the test can fail. Only then does seeing it pass mean something.",
      ),
      check(
        "js-12-2-c",
        "What makes a test suite good?",
        [
          "It has many tests",
          "It passes",
          "A wrong version of the code fails it",
          "It runs quickly",
        ],
        2,
        "A suite is only useful if it can tell right from wrong. Break the code on purpose and check it notices.",
      ),
    ],
  },
];
