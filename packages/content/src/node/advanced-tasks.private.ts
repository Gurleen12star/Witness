import type { JsonValue, TaskPrivate } from "@witness/shared";
import { bearer, chain, env, header, request, requestWith, tokenOf } from "../helpers.js";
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

const SCHOOL: JsonValue[] = [
  { id: 1, classId: 1, name: "Asha" },
  { id: 2, classId: 1, name: "Ravi" },
  { id: 3, classId: 2, name: "Meena" },
  { id: 4, classId: 3, name: "Kabir" },
  { id: 5, classId: 3, name: "Ananya" },
];
const ISHAAN = { id: 6, classId: 1, name: "Ishaan" };

const WRONG_LOGIN = { status: 401, body: { error: "Wrong username or password" } };
const LOCKED_LOGIN = { status: 429, body: { error: "Too many attempts, try again later" } };

const ESCAPE = `function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}`;

const REQUIRE_LOGIN = `function requireLogin(req, res, next) {
  const header = req.get("Authorization") || "";
  const payload = auth.readToken(header.replace("Bearer ", ""));
  const user = payload && users.find((candidate) => candidate.id === payload.id);
  if (!user) return res.status(401).json({ error: "Please log in" });
  req.user = user;
  next();
}`;

const USERS = `const users = [
  {
    id: 1,
    username: "asha",
    passwordHash: auth.hashPassword("learn-react"),
    name: "Asha",
    bio: "",
    role: "student",
  },
  {
    id: 2,
    username: "ravi",
    passwordHash: auth.hashPassword("node-is-fun"),
    name: "Ravi",
    bio: "",
    role: "teacher",
  },
];`;

const READS_ROUTE = `app.get("/_reads", (req, res) => {
  res.json({ reads: store.reads() });
});`;

/** Server-only: hidden checks, reference answers and common mistakes for Node Advanced. */
export const nodeAdvancedTasksPrivate: Record<string, TaskPrivate> = {
  /* ------------------------------------------------------------------ Module 7: security */
  "node-7-easy": {
    hiddenChecks: [
      header("GET", "/", "referrer-policy", "no-referrer"),
      header("GET", "/", "cache-control", null),
      header("GET", "/api/students", "referrer-policy", "no-referrer"),
      header("GET", "/api/students", "x-content-type-options", "nosniff"),
      header("GET", "/", "x-frame-options", "DENY"),
      request("GET", "/", { status: 200, body: "Welcome to the school API" }),
    ],
    solution: alone(
      `${BASE}\napp.use((req, res, next) => {\n  res.set("X-Content-Type-Options", "nosniff");\n  res.set("X-Frame-Options", "DENY");\n  res.set("Referrer-Policy", "no-referrer");\n  if (req.path.startsWith("/api")) {\n    res.set("Cache-Control", "no-store");\n  }\n  next();\n});\n\napp.get("/", (req, res) => {\n  res.send("Welcome to the school API");\n});\n\napp.get("/api/students", (req, res) => {\n  res.json([{ id: 1, name: "Asha" }]);\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Putting the middleware after the routes, so it never runs for them",
      "Forgetting next(), so every request hangs",
      "Setting no-store on every page instead of only under /api",
    ],
  },
  "node-7-medium": {
    hiddenChecks: [
      request("GET", "/students?name=Meena", {
        status: 200,
        body: { students: [{ id: 3, name: "Meena", marks: 64 }] },
      }),
      request(
        "GET",
        "/students?name=O%27Neil",
        { status: 200, body: { students: [] } },
        null,
        "A name with an apostrophe is just a name",
      ),
      request(
        "GET",
        "/students?name=Asha&name=Ravi",
        { status: 400, body: { error: "name is required" } },
        null,
        "Two names are refused",
      ),
      request(
        "GET",
        "/students?name=",
        { status: 400, body: { error: "name is required" } },
        null,
        "An empty name is refused",
      ),
      request(
        "GET",
        "/students?name=%20%20",
        { status: 400, body: { error: "name is required" } },
        null,
        "A blank name is refused",
      ),
      request(
        "GET",
        "/students?name=Asha%27%20--",
        { status: 200, body: { students: [] } },
        null,
        "A comment trick finds nobody",
      ),
    ],
    solution: withDatabase(
      `const express = require("express");\nconst database = require("./database");\nconst app = express();\napp.use(express.json());\n\napp.get("/students", async (req, res) => {\n  const name = req.query.name;\n  if (typeof name !== "string" || name.trim() === "") {\n    return res.status(400).json({ error: "name is required" });\n  }\n  const students = await database.query("SELECT * FROM students WHERE name = ?", [name]);\n  res.json({ students });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Still joining the name into the text, with only a check for quotes",
      "Not refusing a name that is a list, like ?name=a&name=b",
      "Passing the name as text and not in the list of values",
    ],
  },
  "node-7-hard": {
    hiddenChecks: [
      request(
        "PATCH",
        "/profile",
        { status: 401, body: { error: "Please log in" } },
        { name: "Nobody" },
        "Changing a profile needs a login",
      ),
      requestWith(
        bearer({ id: 1 }),
        "PATCH",
        "/profile",
        { status: 400, body: { error: "Nothing to update" } },
        {},
        "An empty body has nothing to update",
      ),
      requestWith(
        bearer({ id: 1 }),
        "PATCH",
        "/profile",
        { status: 400, body: { error: "Nothing to update" } },
        { role: "admin" },
        "A body with only a forbidden field has nothing to update",
      ),
      requestWith(
        bearer({ id: 1 }),
        "PATCH",
        "/profile",
        { status: 400, body: { error: "name and bio must be text" } },
        { name: 5 },
        "A name that is not text is refused",
      ),
      requestWith(
        bearer({ id: 1 }),
        "PATCH",
        "/profile",
        { status: 400, body: { error: "name and bio must be text" } },
        { bio: ["x"] },
        "A bio that is not text is refused",
      ),
      requestWith(
        bearer({ id: 2 }),
        "PATCH",
        "/profile",
        {
          status: 200,
          body: { id: 2, username: "ravi", name: "Ravi", bio: "Teacher", role: "teacher" },
        },
        { bio: "Teacher" },
        "One field can change on its own",
      ),
      request(
        "POST",
        "/login",
        WRONG_LOGIN,
        { username: "asha", password: "x" },
        "Asha's first wrong password",
      ),
      request(
        "POST",
        "/login",
        WRONG_LOGIN,
        { username: "ASHA", password: "y" },
        "A second, in capitals, counts for the same name",
      ),
      request(
        "POST",
        "/login",
        { status: 200, body: { token: tokenOf({ id: 1 }) } },
        { username: "Asha", password: "learn-react" },
        "A good login before the limit works, whatever the case",
      ),
      request(
        "POST",
        "/login",
        WRONG_LOGIN,
        { username: "asha", password: "a" },
        "Count one again",
      ),
      request("POST", "/login", WRONG_LOGIN, { username: "asha", password: "b" }, "Count two"),
      request("POST", "/login", WRONG_LOGIN, { username: "asha", password: "c" }, "Count three"),
      request(
        "POST",
        "/login",
        LOCKED_LOGIN,
        { username: "ASHA", password: "learn-react" },
        "Locked, in any case",
      ),
      request("POST", "/login", WRONG_LOGIN, { username: "ghost", password: "1" }, "Unknown, one"),
      request("POST", "/login", WRONG_LOGIN, { username: "ghost", password: "2" }, "Unknown, two"),
      request(
        "POST",
        "/login",
        WRONG_LOGIN,
        { username: "ghost", password: "3" },
        "Unknown, three",
      ),
      request(
        "POST",
        "/login",
        LOCKED_LOGIN,
        { username: "ghost", password: "4" },
        "An unknown name is limited too, with a different message from a wrong one",
      ),
      request("GET", "/greet", { status: 200, body: "<h1>Hello, stranger</h1>" }),
      request("GET", "/greet?name=%20%20", { status: 200, body: "<h1>Hello, stranger</h1>" }),
      request(
        "GET",
        "/greet?name=Tom%20%26%20%22Jerry%22%20%3Cb%3E's",
        {
          status: 200,
          body: "<h1>Hello, Tom &amp; &quot;Jerry&quot; &lt;b&gt;&#39;s</h1>",
        },
        null,
        "All five characters are escaped",
      ),
    ],
    solution: withAuth(
      `const express = require("express");\nconst auth = require("./auth");\nconst app = express();\napp.use(express.json());\n\n${USERS}\n\n${REQUIRE_LOGIN}\n\n${ESCAPE}\n\nconst failures = {};\n\napp.post("/login", (req, res) => {\n  const { username, password } = req.body;\n  const who = String(username).toLowerCase();\n  if ((failures[who] || 0) >= 3) {\n    return res.status(429).json({ error: "Too many attempts, try again later" });\n  }\n  const user = users.find((candidate) => candidate.username === who);\n  if (!user || typeof password !== "string" || !auth.checkPassword(password, user.passwordHash)) {\n    failures[who] = (failures[who] || 0) + 1;\n    return res.status(401).json({ error: "Wrong username or password" });\n  }\n  delete failures[who];\n  res.json({ token: auth.makeToken({ id: user.id }) });\n});\n\napp.patch("/profile", requireLogin, (req, res) => {\n  const changes = {};\n  for (const key of ["name", "bio"]) {\n    if (key in req.body) {\n      if (typeof req.body[key] !== "string") {\n        return res.status(400).json({ error: "name and bio must be text" });\n      }\n      changes[key] = req.body[key];\n    }\n  }\n  if (Object.keys(changes).length === 0) {\n    return res.status(400).json({ error: "Nothing to update" });\n  }\n  Object.assign(req.user, changes);\n  const { id, username, name, bio, role } = req.user;\n  res.json({ id, username, name, bio, role });\n});\n\napp.get("/greet", (req, res) => {\n  const name = typeof req.query.name === "string" && req.query.name.trim() ? req.query.name.trim() : "stranger";\n  res.send("<h1>Hello, " + escapeHtml(name) + "</h1>");\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Object.assign(user, req.body), which lets a caller make themselves an admin",
      "Escaping < and > but not the quotes or the ampersand",
      "Counting failures only for known users, which tells attackers who exists",
      "Not resetting the count after a good login",
    ],
  },

  /* ------------------------------------------------------------------ Module 8: performance and caching */
  "node-8-easy": {
    hiddenChecks: [
      request(
        "POST",
        "/students",
        { status: 400, body: { error: "name is required" } },
        { name: "   " },
        "A refused student does not clear the kept list",
      ),
      request("GET", "/students", {
        status: 200,
        body: [...SCHOOL, ISHAAN],
      }),
      request(
        "GET",
        "/_reads",
        { status: 200, body: { reads: 2 } },
        null,
        "No new read after a refused student",
      ),
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 7, classId: 1, name: "Diya" } },
        { name: "Diya" },
      ),
      request("GET", "/students", {
        status: 200,
        body: [...SCHOOL, ISHAAN, { id: 7, classId: 1, name: "Diya" }],
      }),
      request("GET", "/students", {
        status: 200,
        body: [...SCHOOL, ISHAAN, { id: 7, classId: 1, name: "Diya" }],
      }),
      request(
        "GET",
        "/_reads",
        { status: 200, body: { reads: 3 } },
        null,
        "Three reads in all: first, after Ishaan, after Diya",
      ),
    ],
    solution: withStore(
      `const express = require("express");\nconst store = require("./store");\nconst app = express();\napp.use(express.json());\n\nlet cached = null;\n\napp.get("/students", async (req, res) => {\n  if (!cached) cached = await store.allStudents();\n  res.json(cached);\n});\n\napp.post("/students", async (req, res) => {\n  const { name } = req.body;\n  if (typeof name !== "string" || name.trim() === "") {\n    return res.status(400).json({ error: "name is required" });\n  }\n  const student = await store.addStudent({ name: name.trim() });\n  cached = null;\n  res.status(201).json(student);\n});\n\n${READS_ROUTE}\n${LISTEN}`,
    ),
    commonMistakes: [
      "Never clearing the kept list, so new students never show up",
      "Clearing it before the student is saved, or even when the name is refused",
      "Keeping the list in a variable inside the route, so it is gone on every request",
    ],
  },
  "node-8-medium": {
    hiddenChecks: [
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
        { status: 200, body: { reads: 4 } },
        null,
        "Two requests, two reads each",
      ),
    ],
    solution: withStore(
      `const express = require("express");\nconst store = require("./store");\nconst app = express();\napp.use(express.json());\n\napp.get("/classes", async (req, res) => {\n  const classes = await store.classes();\n  const students = await store.studentsInClasses(classes.map((item) => item.id));\n  res.json(\n    classes.map((item) => ({\n      id: item.id,\n      name: item.name,\n      students: students.filter((student) => student.classId === item.id).map((student) => student.name),\n    })),\n  );\n});\n\n${READS_ROUTE}\n${LISTEN}`,
    ),
    commonMistakes: [
      "Using Promise.all with one read for each class: faster, but still N+1 reads",
      "Forgetting the class that has no students",
    ],
  },
  "node-8-hard": {
    hiddenChecks: [
      request(
        "POST",
        "/sales",
        { status: 400, body: { error: "item and amount are required" } },
        { item: "", amount: 5 },
        "A blank item is refused",
      ),
      request(
        "POST",
        "/sales",
        { status: 400, body: { error: "item and amount are required" } },
        { item: "Tea", amount: "5" },
        "An amount in text is refused",
      ),
      request(
        "POST",
        "/sales",
        { status: 400, body: { error: "item and amount are required" } },
        { item: "Tea", amount: 0 },
        "An amount of zero is refused",
      ),
      request(
        "POST",
        "/sales",
        { status: 400, body: { error: "item and amount are required" } },
        { item: "Tea", amount: -5 },
        "A negative amount is refused",
      ),
      request(
        "POST",
        "/sales",
        { status: 400, body: { error: "item and amount are required" } },
        {},
        "An empty sale is refused",
      ),
      request("GET", "/report", { status: 200, body: { total: 75, count: 3 } }),
      request(
        "GET",
        "/_computes",
        { status: 200, body: { computes: 2 } },
        null,
        "Refused sales did not make it work the report out again",
      ),
      header(
        "GET",
        "/report",
        "etag",
        '"75-3"',
        { headers: { "if-none-match": '"75-3"' } },
        "A 304 still carries the label",
      ),
      requestWith(
        { "if-none-match": '"75-3"' },
        "GET",
        "/report",
        { status: 304, body: "" },
        null,
        "The new label gets a 304",
      ),
      requestWith(
        { "if-none-match": '"something-else"' },
        "GET",
        "/report",
        { status: 200, body: { total: 75, count: 3 } },
        null,
        "A different label gets the whole report",
      ),
      request(
        "POST",
        "/sales",
        { status: 201, body: { item: "Vada", amount: 10 } },
        { item: "Vada", amount: 10 },
      ),
      header("GET", "/report", "etag", '"85-4"'),
    ],
    solution: withSales(
      `const express = require("express");\nconst sales = require("./sales");\nconst app = express();\napp.use(express.json());\n\nlet cached = null;\n\napp.get("/report", async (req, res) => {\n  if (!cached) cached = await sales.report();\n  const etag = '"' + cached.total + "-" + cached.count + '"';\n  res.set("ETag", etag);\n  if (req.get("If-None-Match") === etag) {\n    return res.status(304).end();\n  }\n  res.json(cached);\n});\n\napp.post("/sales", async (req, res) => {\n  const { item, amount } = req.body;\n  if (typeof item !== "string" || item.trim() === "" || typeof amount !== "number" || !(amount > 0)) {\n    return res.status(400).json({ error: "item and amount are required" });\n  }\n  const sale = await sales.add({ item: item.trim(), amount });\n  cached = null;\n  res.status(201).json(sale);\n});\n\n// For the checks: how many times was the report worked out?\napp.get("/_computes", (req, res) => {\n  res.json({ computes: sales.computes() });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Sending the ETag only on the 200, not on the 304",
      "Sending a body with the 304",
      "Clearing the kept report even when the sale was refused",
      "A label that does not change when the report does",
    ],
  },

  /* ------------------------------------------------------------------ Module 9: deploying */
  "node-9-easy": {
    hiddenChecks: chain([
      env("APP_NAME", ""),
      request(
        "GET",
        "/",
        { status: 200, body: { name: "witness-api" } },
        null,
        "An empty setting counts as missing",
      ),
      env("APP_NAME", null),
      request(
        "GET",
        "/",
        { status: 200, body: { name: "witness-api" } },
        null,
        "With no setting the name is the default",
      ),
      env("APP_NAME", "second"),
      request(
        "GET",
        "/",
        { status: 200, body: { name: "second" } },
        null,
        "A new setting is noticed straight away",
      ),
      request(
        "GET",
        "/health",
        { status: 200, body: { status: "ok" } },
        null,
        "Health is the same whatever the name",
      ),
    ]),
    solution: alone(
      `const express = require("express");\nconst app = express();\n\nconst PORT = process.env.PORT || 3000;\n\napp.get("/", (req, res) => {\n  res.json({ name: process.env.APP_NAME || "witness-api" });\n});\n\napp.get("/health", (req, res) => {\n  res.json({ status: "ok" });\n});\n\napp.listen(PORT, () => console.log("Listening on " + PORT));\n`,
    ),
    commonMistakes: [
      "Reading APP_NAME once at the top, so a changed setting is never noticed",
      "Forgetting the default, so the name is undefined",
    ],
  },
  "node-9-medium": {
    hiddenChecks: chain([
      request(
        "GET",
        "/later",
        { status: 500, body: { error: "Something went wrong" } },
        null,
        "An error in async code is hidden in production too",
      ),
      env("NODE_ENV", "development"),
      request(
        "GET",
        "/later",
        { status: 500, body: { error: "connection string leaked" } },
        null,
        "Back in development the message shows again: NODE_ENV is read when the error happens",
      ),
      env("NODE_ENV", "test"),
      request("GET", "/boom", { status: 500, body: { error: "database password is hunter2" } }),
      env("NODE_ENV", "production"),
      request("GET", "/students/2", { status: 200, body: { id: 2, name: "Ravi" } }),
    ]),
    solution: alone(
      `const express = require("express");\nconst app = express();\n\nconst students = { 1: "Asha", 2: "Ravi" };\n\napp.get("/students/:id", (req, res) => {\n  const name = students[req.params.id];\n  if (!name) {\n    const error = new Error("Student not found");\n    error.status = 404;\n    throw error;\n  }\n  res.json({ id: Number(req.params.id), name });\n});\n\napp.get("/boom", () => {\n  throw new Error("database password is hunter2");\n});\n\napp.get("/later", async () => {\n  throw new Error("connection string leaked");\n});\n\napp.use((err, req, res, next) => {\n  console.error(err);\n  const status = err.status || 500;\n  const hide = status === 500 && process.env.NODE_ENV === "production";\n  res.status(status).json({ error: hide ? "Something went wrong" : err.message });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Hiding every error, even the 404 that says a student was not found",
      "Reading NODE_ENV once at the top of the file",
      "An error handler with only three parameters, which Express does not treat as one",
    ],
  },
  "node-9-hard": {
    hiddenChecks: chain([
      request(
        "GET",
        "/metrics",
        { status: 200, body: { requests: 8 } },
        null,
        "The metrics count every request so far, this one included",
      ),
      header("GET", "/metrics", "x-request-id", "req-9"),
      request(
        "POST",
        "/nothing",
        { status: 404, body: { error: "Not found", requestId: "req-10" } },
        null,
        "Any method on an unknown address is a JSON 404",
      ),
      request(
        "GET",
        "/students/9",
        { status: 404, body: { error: "Student not found", requestId: "req-11" } },
        null,
        "An error raised on purpose keeps its message, even in production",
      ),
      env("NODE_ENV", "development"),
      request(
        "GET",
        "/boom",
        { status: 500, body: { error: "database password is hunter2", requestId: "req-12" } },
        null,
        "Back in development the message shows again",
      ),
      request("GET", "/students/1", { status: 200, body: { id: 1, name: "Asha" } }),
      header("GET", "/students/1", "x-request-id", "req-14"),
      header("GET", "/boom", "x-request-id", "req-15"),
    ]),
    solution: alone(
      `const express = require("express");\nconst app = express();\n\nconst students = [\n  { id: 1, name: "Asha" },\n  { id: 2, name: "Ravi" },\n];\n\nlet requests = 0;\napp.use((req, res, next) => {\n  requests += 1;\n  req.id = "req-" + requests;\n  res.set("X-Request-Id", req.id);\n  next();\n});\n\napp.get("/students", (req, res) => {\n  res.json(students);\n});\n\napp.get("/students/:id", (req, res) => {\n  const student = students.find((item) => item.id === Number(req.params.id));\n  if (!student) {\n    const error = new Error("Student not found");\n    error.status = 404;\n    throw error;\n  }\n  res.json(student);\n});\n\napp.get("/boom", () => {\n  throw new Error("database password is hunter2");\n});\n\napp.get("/health", (req, res) => {\n  res.json({ status: "ok" });\n});\n\napp.get("/metrics", (req, res) => {\n  res.json({ requests });\n});\n\napp.use((req, res) => {\n  res.status(404).json({ error: "Not found", requestId: req.id });\n});\n\napp.use((err, req, res, next) => {\n  console.error(err);\n  const status = err.status || 500;\n  const hide = status === 500 && process.env.NODE_ENV === "production";\n  res.status(status).json({ error: hide ? "Something went wrong" : err.message, requestId: req.id });\n});\n\nconst PORT = Number(process.env.PORT) || 3000;\napp.listen(PORT, () => console.log("Listening on " + PORT));\n`,
    ),
    commonMistakes: [
      "Putting the request id middleware after some routes, so they have no id",
      "Counting only the requests that succeed",
      "Putting the 404 handler before the routes, so nothing is found",
      "Leaving the request id out of error answers",
    ],
  },

  /* ------------------------------------------------------------------ Test questions */
  "node-at-1": {
    hiddenChecks: [
      header(
        "GET",
        "/ping",
        "x-content-type-options",
        "nosniff",
        {},
        "The header is on every call",
      ),
      request("GET", "/ping", { status: 200, body: "pong" }),
    ],
    solution: alone(
      `${BASE}\napp.use((req, res, next) => {\n  res.set("X-Content-Type-Options", "nosniff");\n  next();\n});\n\napp.get("/ping", (req, res) => {\n  res.send("pong");\n});\n${LISTEN}`,
    ),
    commonMistakes: ["Setting the header inside the route only"],
  },
  "node-at-2": {
    hiddenChecks: [
      request("GET", "/hello?name=a%26b", { status: 200, body: "<p>Hello, a&amp;b</p>" }),
      request("GET", "/hello?name=%3Cscript%3E", {
        status: 200,
        body: "<p>Hello, &lt;script&gt;</p>",
      }),
    ],
    solution: alone(
      `${BASE}\nfunction escapeHtml(text) {\n  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");\n}\n\napp.get("/hello", (req, res) => {\n  const name = typeof req.query.name === "string" && req.query.name ? req.query.name : "friend";\n  res.send("<p>Hello, " + escapeHtml(name) + "</p>");\n});\n${LISTEN}`,
    ),
    commonMistakes: ["Replacing & after < and >, which escapes the escapes"],
  },
  "node-at-3": {
    hiddenChecks: [
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 7, classId: 1, name: "Diya" } },
        { name: "Diya" },
      ),
      request("GET", "/count", { status: 200, body: { count: 7 } }),
      request("GET", "/count", { status: 200, body: { count: 7 } }),
      request("GET", "/_reads", { status: 200, body: { reads: 3 } }, null, "Three reads in all"),
    ],
    solution: withStore(
      `${STORE_BASE}\nlet count = null;\n\napp.get("/count", async (req, res) => {\n  if (count === null) count = (await store.allStudents()).length;\n  res.json({ count });\n});\n\napp.post("/students", async (req, res) => {\n  const student = await store.addStudent({ name: req.body.name });\n  count = null;\n  res.status(201).json(student);\n});\n\n${READS_ROUTE}\n${LISTEN}`,
    ),
    commonMistakes: ["Using if (!count), which treats a count of 0 as not yet known"],
  },
  "node-at-4": {
    hiddenChecks: chain([
      env("APP_VERSION", null),
      request("GET", "/version", { status: 200, body: { version: 1 } }, null, "Not set: back to 1"),
      env("APP_VERSION", "12"),
      request("GET", "/version", { status: 200, body: { version: 12 } }),
    ]),
    solution: alone(
      `${BASE}\napp.get("/version", (req, res) => {\n  res.json({ version: Number(process.env.APP_VERSION) || 1 });\n});\n${LISTEN}`,
    ),
    commonMistakes: ["Sending the version as text instead of a number"],
  },
  "node-at-5": {
    hiddenChecks: [
      header(
        "GET",
        "/menu",
        "etag",
        '"menu-1"',
        { headers: { "if-none-match": '"menu-1"' } },
        "A 304 carries the label",
      ),
      requestWith(
        { "if-none-match": '"menu-2"' },
        "GET",
        "/menu",
        { status: 200, body: { items: ["Tea", "Samosa"] } },
        null,
        "A different label gets the menu",
      ),
    ],
    solution: alone(
      `${BASE}\napp.get("/menu", (req, res) => {\n  res.set("ETag", '"menu-1"');\n  if (req.get("If-None-Match") === '"menu-1"') return res.status(304).end();\n  res.json({ items: ["Tea", "Samosa"] });\n});\n${LISTEN}`,
    ),
    commonMistakes: ["Sending the full body with the 304"],
  },
  "node-at-6": {
    hiddenChecks: [
      request(
        "POST",
        "/unlock",
        { status: 429, body: { error: "Locked" } },
        { pin: "1" },
        "Still locked",
      ),
    ],
    solution: alone(
      `${BASE}\nlet wrong = 0;\n\napp.post("/unlock", (req, res) => {\n  if (wrong >= 3) return res.status(429).json({ error: "Locked" });\n  if (req.body.pin === "4242") {\n    wrong = 0;\n    return res.json({ ok: true });\n  }\n  wrong += 1;\n  res.status(401).json({ error: "Wrong PIN" });\n});\n${LISTEN}`,
    ),
    commonMistakes: ["Not starting the count again after the right PIN"],
  },
};
