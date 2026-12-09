import type { JsonValue, Task } from "@witness/shared";
import { bearer, chain, env, header, p, request, requestWith, tokenOf } from "../helpers.js";
import { AUTH_JS, DATABASE_JS, SALES_JS, STORE_JS } from "./stand-ins.js";

const BASE = `const express = require("express");
const app = express();
app.use(express.json());
`;
const STORE_BASE = `${BASE}const store = require("./store");\n`;
const LISTEN = `\napp.listen(3000, () => console.log("Server is running"));\n`;

const alone = (server: string) => ({ "server.js": server });
const withDatabase = (server: string) => ({ "server.js": server, "database.js": DATABASE_JS });
const withAuth = (server: string) => ({ "server.js": server, "auth.js": AUTH_JS });
const withStore = (server: string) => ({ "server.js": server, "store.js": STORE_JS });
const withSales = (server: string) => ({ "server.js": server, "sales.js": SALES_JS });

const ASHA = { id: 1, name: "Asha", marks: 78 };
const SCHOOL_STUDENTS: JsonValue[] = [
  { id: 1, classId: 1, name: "Asha" },
  { id: 2, classId: 1, name: "Ravi" },
  { id: 3, classId: 2, name: "Meena" },
  { id: 4, classId: 3, name: "Kabir" },
  { id: 5, classId: 3, name: "Ananya" },
];

const REQUIRE_LOGIN = `function requireLogin(req, res, next) {
  const header = req.get("Authorization") || "";
  const payload = auth.readToken(header.replace("Bearer ", ""));
  const user = payload && users.find((candidate) => candidate.id === payload.id);
  if (!user) return res.status(401).json({ error: "Please log in" });
  req.user = user;
  next();
}`;

const READS_ROUTE = `// For the checks: how many reads has the store done so far?
app.get("/_reads", (req, res) => {
  res.json({ reads: store.reads() });
});`;

/** Node.js and Express, Advanced: security, performance and caching, and deploying. */
export const nodeAdvancedTasks: Task[] = [
  /* ------------------------------------------------------------------ Module 7: security */
  {
    id: "node-7-easy",
    moduleId: "node-7",
    difficulty: "easy",
    title: "Headers that protect",
    language: "node",
    statement: [
      p(
        "Add a middleware, before the routes, that makes **every** response carry these headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer`.",
      ),
      p(
        "Answers under `/api` are private, so they also carry `Cache-Control: no-store`. Other pages do not. The routes themselves must keep working as they do now.",
      ),
    ],
    examples: [
      { input: "GET /api/students", output: "Cache-Control: no-store, and the three headers" },
    ],
    starter: alone(
      `${BASE}\n// Add your security headers here, before the routes.\n\napp.get("/", (req, res) => {\n  res.send("Welcome to the school API");\n});\n\napp.get("/api/students", (req, res) => {\n  res.json([{ id: 1, name: "Asha" }]);\n});\n${LISTEN}`,
    ),
    visibleChecks: [
      header("GET", "/", "x-content-type-options", "nosniff"),
      header("GET", "/api/students", "x-frame-options", "DENY"),
      header("GET", "/api/students", "cache-control", "no-store"),
      request("GET", "/api/students", { status: 200, body: [{ id: 1, name: "Asha" }] }),
    ],
    hints: [
      "A middleware is app.use((req, res, next) => { ... }). It runs for every request, in the order the app.use lines come.",
      "Set a header with res.set(name, value), and finish with next() so the request goes on to the route.",
      "Set the three headers on every request. Then add: if (req.path.startsWith('/api')) res.set('Cache-Control', 'no-store'). Call next() at the end.",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-7-medium",
    moduleId: "node-7",
    difficulty: "medium",
    title: "A search that cannot be tricked",
    language: "node",
    statement: [
      p(
        '`GET /students?name=Asha` answers `{ "students": [...] }`, with the students of that name, using `database.query`. But the question is built by **joining text**, so a caller can change what the database is asked.',
      ),
      p(
        'Fix it with a **placeholder**: `database.query("SELECT * FROM students WHERE name = ?", [name])`. A name that matches nobody, even one that looks like an attack, gives `{ "students": [] }`.',
      ),
      p(
        'A missing, blank or repeated `name` (`?name=a&name=b`) is `400`, `{ "error": "name is required" }`.',
      ),
    ],
    examples: [
      { input: "GET /students?name=Asha", output: '{ "students": [ Asha ] }' },
      { input: "GET /students?name=x' OR '1'='1", output: '{ "students": [] }' },
    ],
    starter: withDatabase(
      `const express = require("express");\nconst database = require("./database");\nconst app = express();\napp.use(express.json());\n\napp.get("/students", async (req, res) => {\n  const name = req.query.name;\n  const students = await database.query("SELECT * FROM students WHERE name = '" + name + "'");\n  res.json({ students });\n});\n${LISTEN}`,
    ),
    visibleChecks: [
      request("GET", "/students?name=Asha", { status: 200, body: { students: [ASHA] } }),
      request("GET", "/students", { status: 400, body: { error: "name is required" } }),
      request(
        "GET",
        "/students?name=x%27%20OR%20%271%27%3D%271",
        { status: 200, body: { students: [] } },
        null,
        "A name that tries to trick the database finds nobody",
      ),
    ],
    hints: [
      "The trouble is the + that joins the name into the text. Anything the caller types becomes part of the question.",
      "Put a ? where the name goes, and pass the name in a list as the second argument of database.query.",
      'First refuse a name that is not a single, non-blank string with 400. Then: const students = await database.query("SELECT * FROM students WHERE name = ?", [name]);',
    ],
    flowchartRequired: false,
  },
  {
    id: "node-7-hard",
    moduleId: "node-7",
    difficulty: "hard",
    title: "Lock the door",
    language: "node",
    statement: [
      p(
        "A small API has two users, and needs three protections. `auth.js` and `requireLogin` are given. Write the routes.",
      ),
      {
        type: "list",
        items: [
          '`POST /login` takes `{ "username", "password" }`. A wrong password and an unknown username give the **same** `401`, `{ "error": "Wrong username or password" }`. Success is `200`, `{ "token": auth.makeToken({ id }) }`. Usernames are compared without case.',
          'After **3 failed attempts** for a username (without case, known or not), every further login for it is `429`, `{ "error": "Too many attempts, try again later" }`, even with the right password. A good login before that resets the count.',
          '`PATCH /profile` is for signed-in people. It may change only `name` and `bio`: both must be text if given, else `400`, `{ "error": "name and bio must be text" }`. If neither is given it is `400`, `{ "error": "Nothing to update" }`. Anything else in the body, like `role` or `id`, is **ignored**. It answers `200` with `{ id, username, name, bio, role }`.',
          "`GET /greet?name=Asha` answers the HTML `<h1>Hello, Asha</h1>`. The name is **escaped**: `&`, `<`, `>`, `\"` and `'` become `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&#39;`. A missing or blank name greets `stranger`.",
        ],
      },
    ],
    examples: [
      { input: "GET /greet?name=<b>", output: "<h1>Hello, &lt;b&gt;</h1>" },
      { input: "PATCH /profile { role: admin }", output: "400 Nothing to update" },
    ],
    starter: withAuth(
      `const express = require("express");\nconst auth = require("./auth");\nconst app = express();\napp.use(express.json());\n\nconst users = [\n  {\n    id: 1,\n    username: "asha",\n    passwordHash: auth.hashPassword("learn-react"),\n    name: "Asha",\n    bio: "",\n    role: "student",\n  },\n  {\n    id: 2,\n    username: "ravi",\n    passwordHash: auth.hashPassword("node-is-fun"),\n    name: "Ravi",\n    bio: "",\n    role: "teacher",\n  },\n];\n\n${REQUIRE_LOGIN}\n\n// Write POST /login, PATCH /profile and GET /greet.\n${LISTEN}`,
    ),
    visibleChecks: [
      request(
        "POST",
        "/login",
        { status: 401, body: { error: "Wrong username or password" } },
        { username: "asha", password: "nope" },
        "A wrong password is refused",
      ),
      request(
        "POST",
        "/login",
        { status: 200, body: { token: tokenOf({ id: 1 }) } },
        { username: "asha", password: "learn-react" },
        "A good login gives a token",
      ),
      requestWith(
        bearer({ id: 1 }),
        "PATCH",
        "/profile",
        {
          status: 200,
          body: { id: 1, username: "asha", name: "Asha K", bio: "Loves code", role: "student" },
        },
        { name: "Asha K", bio: "Loves code", role: "admin", id: 99 },
        "Only the name and bio change, never the role",
      ),
      request("GET", "/greet?name=Asha", { status: 200, body: "<h1>Hello, Asha</h1>" }),
      request(
        "GET",
        "/greet?name=%3Cscript%3Ealert(1)%3C%2Fscript%3E",
        { status: 200, body: "<h1>Hello, &lt;script&gt;alert(1)&lt;/script&gt;</h1>" },
        null,
        "A name with a script in it is made harmless",
      ),
      request(
        "POST",
        "/login",
        { status: 401, body: { error: "Wrong username or password" } },
        { username: "ravi", password: "one" },
        "Ravi's first wrong password",
      ),
      request(
        "POST",
        "/login",
        { status: 401, body: { error: "Wrong username or password" } },
        { username: "ravi", password: "two" },
        "Ravi's second wrong password",
      ),
      request(
        "POST",
        "/login",
        { status: 401, body: { error: "Wrong username or password" } },
        { username: "ravi", password: "three" },
        "Ravi's third wrong password",
      ),
      request(
        "POST",
        "/login",
        { status: 429, body: { error: "Too many attempts, try again later" } },
        { username: "ravi", password: "node-is-fun" },
        "After three failures even the right password waits",
      ),
    ],
    hints: [
      "Keep a counter of failed attempts for each username, in an object, using the lower-case username as the key.",
      "At the top of /login, if the count is 3 or more, answer 429. On a wrong password add one to the count. On success, delete the count.",
      "For /profile, build changes from only name and bio (a loop over ['name', 'bio'] with 'in' on req.body). Never Object.assign(user, req.body). For /greet, write an escape function that replaces & first, then <, >, \" and '.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Module 8: performance and caching */
  {
    id: "node-8-easy",
    moduleId: "node-8",
    difficulty: "easy",
    title: "Do not ask twice",
    language: "node",
    statement: [
      p(
        "`GET /students` asks the store for the list on every request. `GET /_reads` (given, for the checks) says how many reads the store has done.",
      ),
      p(
        "Keep the list in a variable once you have it, so asking again does **not** read again. When a student is added with `POST /students`, forget the kept list, so the next `GET` shows the new student.",
      ),
    ],
    examples: [{ input: "GET /students twice", output: "GET /_reads says 1" }],
    starter: withStore(
      `const express = require("express");\nconst store = require("./store");\nconst app = express();\napp.use(express.json());\n\napp.get("/students", async (req, res) => {\n  const students = await store.allStudents();\n  res.json(students);\n});\n\napp.post("/students", async (req, res) => {\n  const { name } = req.body;\n  if (typeof name !== "string" || name.trim() === "") {\n    return res.status(400).json({ error: "name is required" });\n  }\n  const student = await store.addStudent({ name: name.trim() });\n  res.status(201).json(student);\n});\n\n${READS_ROUTE}\n${LISTEN}`,
    ),
    visibleChecks: [
      request("GET", "/students", { status: 200, body: SCHOOL_STUDENTS }),
      request(
        "GET",
        "/students",
        { status: 200, body: SCHOOL_STUDENTS },
        null,
        "Asking again gives the same list",
      ),
      request(
        "GET",
        "/_reads",
        { status: 200, body: { reads: 1 } },
        null,
        "Two requests, one read",
      ),
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 6, classId: 1, name: "Ishaan" } },
        { name: "Ishaan" },
        "Adding a student works",
      ),
      request(
        "GET",
        "/students",
        { status: 200, body: [...SCHOOL_STUDENTS, { id: 6, classId: 1, name: "Ishaan" }] },
        null,
        "The new student shows up",
      ),
      request(
        "GET",
        "/_reads",
        { status: 200, body: { reads: 2 } },
        null,
        "Adding made it read again, once",
      ),
    ],
    hints: [
      "A variable outside the route, like let cached = null, keeps its value between requests.",
      "In GET: if (!cached) cached = await store.allStudents(); then send cached. In POST: set cached = null after the student is saved.",
      "Only clear the kept list when a student was really saved: after the store.addStudent call, not when the name was refused.",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-8-medium",
    moduleId: "node-8",
    difficulty: "medium",
    title: "One question, not many",
    language: "node",
    statement: [
      p(
        '`GET /classes` answers every class with the **names** of its students: `[{ "id", "name", "students": ["Asha", "Ravi"] }, ...]`. It works, but it asks the store about each class separately, so the more classes there are, the more reads it does.',
      ),
      p(
        "Make it read **twice** however many classes there are: once for the classes (`store.classes()`), and once for all their students together (`store.studentsInClasses(ids)`). A class with no students shows `students: []`, and students keep the order the store gave them.",
      ),
    ],
    examples: [{ input: "GET /classes", output: "4 classes, and GET /_reads says 2" }],
    starter: withStore(
      `const express = require("express");\nconst store = require("./store");\nconst app = express();\napp.use(express.json());\n\napp.get("/classes", async (req, res) => {\n  const classes = await store.classes();\n  const result = [];\n  for (const item of classes) {\n    const students = await store.studentsIn(item.id);\n    result.push({ id: item.id, name: item.name, students: students.map((s) => s.name) });\n  }\n  res.json(result);\n});\n\n${READS_ROUTE}\n${LISTEN}`,
    ),
    visibleChecks: [
      request("GET", "/classes", {
        status: 200,
        body: [
          { id: 1, name: "Class 9A", students: ["Asha", "Ravi"] },
          { id: 2, name: "Class 9B", students: ["Meena"] },
          { id: 3, name: "Class 10A", students: ["Kabir", "Ananya"] },
          { id: 4, name: "Class 11", students: [] },
        ],
      }),
      request(
        "GET",
        "/_reads",
        { status: 200, body: { reads: 2 } },
        null,
        "One request made two reads",
      ),
    ],
    hints: [
      "Today the loop does an await inside it, so each class costs a read. That is the N+1 problem.",
      "Read the classes, then call store.studentsInClasses once with a list of all the class ids.",
      "Then build each class with students.filter((student) => student.classId === item.id).map((student) => student.name).",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-8-hard",
    moduleId: "node-8",
    difficulty: "hard",
    title: "Let the browser keep it",
    language: "node",
    statement: [
      p(
        "`GET /report` works the report out with `sales.report()` on every request, and that is slow. Make it behave well:",
      ),
      {
        type: "list",
        items: [
          "Work the report out **once** and keep it, until a sale is added.",
          'Send an `ETag` header made from the report: `"TOTAL-COUNT"` with the quotes, such as `"50-2"`.',
          "When the request has an `If-None-Match` header equal to the current ETag, answer `304` with **no body**, but still with the `ETag` header.",
          '`POST /sales` takes `{ "item", "amount" }`. Refuse a blank or non-text `item`, or an `amount` that is not a number above 0, with `400`, `{ "error": "item and amount are required" }`. Otherwise save it with `sales.add`, forget the kept report, and answer `201` with the sale.',
        ],
      },
      p("`GET /_computes` is given, for the checks: it says how often the report was worked out."),
    ],
    examples: [
      {
        input: 'GET /report, then again with If-None-Match: "50-2"',
        output: "200, then 304 with no body",
      },
    ],
    starter: withSales(
      `const express = require("express");\nconst sales = require("./sales");\nconst app = express();\napp.use(express.json());\n\napp.get("/report", async (req, res) => {\n  const report = await sales.report();\n  res.json(report);\n});\n\napp.post("/sales", async (req, res) => {\n  const sale = await sales.add(req.body);\n  res.status(201).json(sale);\n});\n\n// For the checks: how many times was the report worked out?\napp.get("/_computes", (req, res) => {\n  res.json({ computes: sales.computes() });\n});\n${LISTEN}`,
    ),
    visibleChecks: [
      request("GET", "/report", { status: 200, body: { total: 50, count: 2 } }),
      header("GET", "/report", "etag", '"50-2"'),
      requestWith(
        { "if-none-match": '"50-2"' },
        "GET",
        "/report",
        { status: 304, body: "" },
        null,
        "The same label gets 304 and no body",
      ),
      request(
        "GET",
        "/_computes",
        { status: 200, body: { computes: 1 } },
        null,
        "Three requests, one working-out",
      ),
      request(
        "POST",
        "/sales",
        { status: 201, body: { item: "Milk", amount: 25 } },
        { item: "Milk", amount: 25 },
        "A sale is saved",
      ),
      requestWith(
        { "if-none-match": '"50-2"' },
        "GET",
        "/report",
        { status: 200, body: { total: 75, count: 3 } },
        null,
        "An old label gets the new report",
      ),
      header("GET", "/report", "etag", '"75-3"'),
      request(
        "GET",
        "/_computes",
        { status: 200, body: { computes: 2 } },
        null,
        "The sale made it work the report out again, once",
      ),
    ],
    hints: [
      "Keep the report in a variable, and set the variable to null when a sale is saved.",
      'Build the label from the report: const etag = \'"\' + report.total + "-" + report.count + \'"\'. Send it with res.set("ETag", etag).',
      'Compare req.get("If-None-Match") with the label. If they are equal, return res.status(304).end(). Otherwise res.json(report). Check the body of POST first, so a refused sale does not clear the kept report.',
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Module 9: deploying */
  {
    id: "node-9-easy",
    moduleId: "node-9",
    difficulty: "easy",
    title: "Say you are alive",
    language: "node",
    statement: [
      p('Add `GET /health`, which answers `200` with `{ "status": "ok" }`.'),
      p(
        '`GET /` answers `{ "name": ... }`. The name should come from the environment variable `APP_NAME`, and be `witness-api` when it is not set (or is empty). Read it **when the request arrives**, so a change of setting is noticed.',
      ),
    ],
    examples: [{ input: "APP_NAME=school-api, GET /", output: '{ "name": "school-api" }' }],
    starter: alone(
      `const express = require("express");\nconst app = express();\n\nconst PORT = process.env.PORT || 3000;\n\napp.get("/", (req, res) => {\n  res.json({ name: "witness-api" });\n});\n\n// Add GET /health here.\n\napp.listen(PORT, () => console.log("Listening on " + PORT));\n`,
    ),
    visibleChecks: chain([
      request("GET", "/health", { status: 200, body: { status: "ok" } }),
      request("GET", "/", { status: 200, body: { name: "witness-api" } }),
      env("APP_NAME", "school-api"),
      request(
        "GET",
        "/",
        { status: 200, body: { name: "school-api" } },
        null,
        "The name comes from APP_NAME",
      ),
    ]),
    hints: [
      "Environment variables are on process.env, so the name is process.env.APP_NAME.",
      'Use || to fall back: process.env.APP_NAME || "witness-api". An empty text counts as missing with ||.',
      'Inside the / route, write res.json({ name: process.env.APP_NAME || "witness-api" }).',
    ],
    flowchartRequired: false,
  },
  {
    id: "node-9-medium",
    moduleId: "node-9",
    difficulty: "medium",
    title: "Errors that do not leak",
    language: "node",
    statement: [
      p(
        'Write an **error handler**, last in the file. It answers with the error\'s `status` (or `500` when it has none) and `{ "error": message }`.',
      ),
      p(
        'But when the status is 500 **and** `process.env.NODE_ENV` is `production`, the message is hidden: the caller gets `{ "error": "Something went wrong" }`. Errors you raised on purpose, such as the 404 for a missing student, keep their message everywhere. Log every error with `console.error(err)`.',
      ),
      p("Read `NODE_ENV` when the error happens, not once at the top of the file."),
    ],
    examples: [
      {
        input: "NODE_ENV=production, GET /boom",
        output: '500, { "error": "Something went wrong" }',
      },
    ],
    starter: alone(
      `const express = require("express");\nconst app = express();\n\nconst students = { 1: "Asha", 2: "Ravi" };\n\napp.get("/students/:id", (req, res) => {\n  const name = students[req.params.id];\n  if (!name) {\n    const error = new Error("Student not found");\n    error.status = 404;\n    throw error;\n  }\n  res.json({ id: Number(req.params.id), name });\n});\n\napp.get("/boom", () => {\n  throw new Error("database password is hunter2");\n});\n\napp.get("/later", async () => {\n  throw new Error("connection string leaked");\n});\n\n// Write the error handler here.\n${LISTEN}`,
    ),
    visibleChecks: chain([
      request("GET", "/students/1", { status: 200, body: { id: 1, name: "Asha" } }),
      request("GET", "/students/9", { status: 404, body: { error: "Student not found" } }),
      request(
        "GET",
        "/boom",
        { status: 500, body: { error: "database password is hunter2" } },
        null,
        "While building, the real message is shown",
      ),
      env("NODE_ENV", "production"),
      request(
        "GET",
        "/boom",
        { status: 500, body: { error: "Something went wrong" } },
        null,
        "In production the message is hidden",
      ),
      request(
        "GET",
        "/students/9",
        { status: 404, body: { error: "Student not found" } },
        null,
        "An error you raised on purpose still says what it is",
      ),
    ]),
    hints: [
      "An error handler has four parameters: (err, req, res, next). Express knows it by that.",
      "Work out status = err.status || 500. Hide the message only when status is 500 and process.env.NODE_ENV === 'production'.",
      'Write console.error(err); const status = err.status || 500; const hide = status === 500 && process.env.NODE_ENV === "production"; res.status(status).json({ error: hide ? "Something went wrong" : err.message });',
    ],
    flowchartRequired: false,
  },
  {
    id: "node-9-hard",
    moduleId: "node-9",
    difficulty: "hard",
    title: "Ready for the real world",
    language: "node",
    statement: [
      p(
        "Make this small API ready to run for real. The routes `/students` and `/boom` are written. Add the parts a live service needs:",
      ),
      {
        type: "list",
        items: [
          "**A request id.** Every request gets the id `req-N`, where N counts requests from 1 in the order they arrive. Send it as the `X-Request-Id` header, and keep it in `req.id`.",
          '`GET /health` answers `{ "status": "ok" }`.',
          '`GET /metrics` answers `{ "requests": N }`, with N the number of requests so far, **including this one**.',
          '**Unknown addresses** answer `404`, `{ "error": "Not found", "requestId": "req-N" }`.',
          '**An error handler**: the status is the error\'s `status` or 500, and the body is `{ "error": message, "requestId": "req-N" }`. When the status is 500 and `NODE_ENV` is `production`, the message is `Something went wrong`. Read `NODE_ENV` when the error happens, and log the error with `console.error`.',
        ],
      },
    ],
    examples: [
      { input: "The third request, GET /students", output: "X-Request-Id: req-3" },
      { input: "GET /nowhere", output: '404 { "error": "Not found", "requestId": "req-N" }' },
    ],
    starter: alone(
      `const express = require("express");\nconst app = express();\n\nconst students = [\n  { id: 1, name: "Asha" },\n  { id: 2, name: "Ravi" },\n];\n\n// Add the request id middleware here, first of all.\n\napp.get("/students", (req, res) => {\n  res.json(students);\n});\n\napp.get("/students/:id", (req, res) => {\n  const student = students.find((item) => item.id === Number(req.params.id));\n  if (!student) {\n    const error = new Error("Student not found");\n    error.status = 404;\n    throw error;\n  }\n  res.json(student);\n});\n\napp.get("/boom", () => {\n  throw new Error("database password is hunter2");\n});\n\n// Add /health, /metrics, the 404 handler and the error handler here.\n\nconst PORT = Number(process.env.PORT) || 3000;\napp.listen(PORT, () => console.log("Listening on " + PORT));\n`,
    ),
    visibleChecks: chain([
      request("GET", "/health", { status: 200, body: { status: "ok" } }, null, "Health answers"),
      header("GET", "/health", "x-request-id", "req-2"),
      header("GET", "/students", "x-request-id", "req-3"),
      request(
        "GET",
        "/nowhere",
        { status: 404, body: { error: "Not found", requestId: "req-4" } },
        null,
        "An unknown address is a JSON 404 with its request id",
      ),
      request(
        "GET",
        "/boom",
        { status: 500, body: { error: "database password is hunter2", requestId: "req-5" } },
        null,
        "While building, the real message is shown",
      ),
      env("NODE_ENV", "production"),
      request(
        "GET",
        "/boom",
        { status: 500, body: { error: "Something went wrong", requestId: "req-6" } },
        null,
        "In production the message is hidden",
      ),
      request("GET", "/metrics", { status: 200, body: { requests: 7 } }),
    ]),
    hints: [
      "Keep a count in a variable. A middleware that adds one, makes the id, sets the header and calls next() must come before every route.",
      "After all the routes: first an ordinary middleware (req, res) that answers 404, then the error handler with four parameters, which has to be last.",
      "In the error handler: log it, work out status = err.status || 500, hide the message only for a 500 in production, and send { error, requestId: req.id }.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Test questions */
  {
    id: "node-at-1",
    moduleId: "node-test",
    difficulty: "easy",
    title: "Do not guess my types",
    language: "node",
    statement: [
      p(
        "`GET /ping` answers the text `pong`. Every response, including that one, has the header `X-Content-Type-Options: nosniff`.",
      ),
    ],
    examples: [],
    starter: alone(`${BASE}\n${LISTEN}`),
    visibleChecks: [
      request("GET", "/ping", { status: 200, body: "pong" }),
      header("GET", "/ping", "x-content-type-options", "nosniff"),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-at-2",
    moduleId: "node-test",
    difficulty: "medium",
    title: "A safe greeting",
    language: "node",
    statement: [
      p(
        "`GET /hello?name=Asha` answers the HTML `<p>Hello, Asha</p>`. The name is **escaped**: `&`, `<` and `>` become `&amp;`, `&lt;` and `&gt;`. A missing name greets `friend`.",
      ),
    ],
    examples: [],
    starter: alone(`${BASE}\n${LISTEN}`),
    visibleChecks: [
      request("GET", "/hello?name=Asha", { status: 200, body: "<p>Hello, Asha</p>" }),
      request("GET", "/hello?name=%3Cb%3E", { status: 200, body: "<p>Hello, &lt;b&gt;</p>" }),
      request("GET", "/hello", { status: 200, body: "<p>Hello, friend</p>" }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-at-3",
    moduleId: "node-test",
    difficulty: "medium",
    title: "Count without reading again",
    language: "node",
    statement: [
      p(
        '`store.js` is given. `GET /count` answers `{ "count": N }`, the number of students. Asking again must **not** read the store again. `POST /students` takes `{ "name" }`, adds the student with `store.addStudent`, answers `201` with it, and makes the next `/count` read again. `GET /_reads` answers `{ "reads": N }` with `store.reads()`.',
      ),
    ],
    examples: [],
    starter: withStore(`${STORE_BASE}\n${LISTEN}`),
    visibleChecks: [
      request("GET", "/count", { status: 200, body: { count: 5 } }),
      request("GET", "/count", { status: 200, body: { count: 5 } }),
      request(
        "GET",
        "/_reads",
        { status: 200, body: { reads: 1 } },
        null,
        "One read for two requests",
      ),
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 6, classId: 1, name: "Ishaan" } },
        { name: "Ishaan" },
      ),
      request("GET", "/count", { status: 200, body: { count: 6 } }),
      request(
        "GET",
        "/_reads",
        { status: 200, body: { reads: 2 } },
        null,
        "Adding made one more read",
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-at-4",
    moduleId: "node-test",
    difficulty: "easy",
    title: "Which version is this?",
    language: "node",
    statement: [
      p(
        '`GET /version` answers `{ "version": V }`, where V is the number in the environment variable `APP_VERSION`, or `1` when it is not set. Read it when the request arrives.',
      ),
    ],
    examples: [],
    starter: alone(`${BASE}\n${LISTEN}`),
    visibleChecks: chain([
      request("GET", "/version", { status: 200, body: { version: 1 } }),
      env("APP_VERSION", "7"),
      request("GET", "/version", { status: 200, body: { version: 7 } }),
    ]),
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-at-5",
    moduleId: "node-test",
    difficulty: "medium",
    title: "Not modified",
    language: "node",
    statement: [
      p(
        '`GET /menu` answers `{ "items": ["Tea", "Samosa"] }` with the header `ETag: "menu-1"`. When the request has `If-None-Match: "menu-1"`, answer `304` with no body, still with the ETag.',
      ),
    ],
    examples: [],
    starter: alone(`${BASE}\n${LISTEN}`),
    visibleChecks: [
      request("GET", "/menu", { status: 200, body: { items: ["Tea", "Samosa"] } }),
      header("GET", "/menu", "etag", '"menu-1"'),
      requestWith(
        { "if-none-match": '"menu-1"' },
        "GET",
        "/menu",
        { status: 304, body: "" },
        null,
        "The same label gets 304",
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-at-6",
    moduleId: "node-test",
    difficulty: "hard",
    title: "A lock on the PIN",
    language: "node",
    statement: [
      p(
        '`POST /unlock` takes `{ "pin" }`. The right PIN is `"4242"`: answer `200`, `{ "ok": true }`. A wrong PIN is `401`, `{ "error": "Wrong PIN" }`.',
      ),
      p(
        'After **3 wrong PINs in a row**, every request is `429`, `{ "error": "Locked" }`, even with the right PIN. A right PIN before that starts the count again.',
      ),
    ],
    examples: [],
    starter: alone(`${BASE}\n${LISTEN}`),
    visibleChecks: [
      request("POST", "/unlock", { status: 401, body: { error: "Wrong PIN" } }, { pin: "1111" }),
      request("POST", "/unlock", { status: 200, body: { ok: true } }, { pin: "4242" }),
      request("POST", "/unlock", { status: 401, body: { error: "Wrong PIN" } }, { pin: "1" }),
      request("POST", "/unlock", { status: 401, body: { error: "Wrong PIN" } }, { pin: "2" }),
      request("POST", "/unlock", { status: 401, body: { error: "Wrong PIN" } }, { pin: "3" }),
      request("POST", "/unlock", { status: 429, body: { error: "Locked" } }, { pin: "4242" }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
];
