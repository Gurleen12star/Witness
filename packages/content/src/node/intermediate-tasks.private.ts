import type { TaskPrivate } from "@witness/shared";
import { bearer, request, requestWith, tokenOf } from "../helpers.js";
import { AUTH_JS, DB_JS } from "./stand-ins.js";
import { registerChecks } from "./intermediate-tasks.js";

const withDb = (server: string) => ({ "server.js": server, "db.js": DB_JS });
const withAuth = (server: string) => ({ "server.js": server, "auth.js": AUTH_JS });
const alone = (server: string) => ({ "server.js": server });

const DB_BASE = `const express = require("express");
const db = require("./db");
const app = express();
app.use(express.json());
`;
const AUTH_BASE = `const express = require("express");
const auth = require("./auth");
const app = express();
app.use(express.json());
`;
const PLAIN_BASE = `const express = require("express");
const app = express();
app.use(express.json());
`;
const LISTEN = `\napp.listen(3000, () => console.log("Server is running"));\n`;

const ASHA = { id: 1, name: "Asha", marks: 78 };
const RAVI = { id: 2, name: "Ravi", marks: 91 };
const MEENA = { id: 3, name: "Meena", marks: 64 };

const NAME_ERROR = { status: 400, body: { error: "name is required" } };
const MARKS_ERROR = { status: 400, body: { error: "marks must be a number from 0 to 100" } };
const NOT_FOUND = { status: 404, body: { error: "Student not found" } };
const PLEASE_LOG_IN = { status: 401, body: { error: "Please log in" } };
const GRADE_ERROR = { status: 400, body: { error: "marks must be from 0 to 100" } };
const ADD_ERROR = { status: 400, body: { error: "a and b must be numbers" } };
const LOGIN_ERROR = { status: 401, body: { error: "Wrong email or password" } };

const POST_STUDENT = `app.post("/students", async (req, res) => {
  const { name, marks } = req.body;
  if (typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({ error: "name is required" });
  }
  if (typeof marks !== "number" || marks < 0 || marks > 100) {
    return res.status(400).json({ error: "marks must be a number from 0 to 100" });
  }
  const student = await db.insert({ name: name.trim(), marks });
  res.status(201).json(student);
});
`;

const REQUIRE_LOGIN = `function requireLogin(req, res, next) {
  const header = req.get("Authorization") || "";
  const [scheme, token] = header.split(" ");
  const user = scheme === "Bearer" ? auth.readToken(token) : null;
  if (!user) {
    return res.status(401).json({ error: "Please log in" });
  }
  req.user = user;
  next();
}
`;

const ASHA_TOKEN = { id: 1, email: "asha@school.in", role: "user" };
const RAVI_TOKEN = { id: 2, email: "ravi@school.in", role: "user" };
const ADMIN_TOKEN = { id: 3, email: "admin@school.in", role: "admin" };

const item = (n: number) => ({ id: n, name: `Item ${n}` });
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => item(from + i));
const BAD_PAGE = { error: "page must be a whole number of 1 or more" };
const BAD_SIZE = { error: "size must be a whole number of 1 or more" };

/** Server-only: hidden checks, reference answers and common mistakes for Node Intermediate. */
export const nodeIntermediateTasksPrivate: Record<string, TaskPrivate> = {
  /* ------------------------------------------------------ Module 4: connecting a database */
  "node-4-easy": {
    hiddenChecks: [
      request("GET", "/students/abc", NOT_FOUND, null, "An id that is not a number is a 404"),
      request("GET", "/students/1", { status: 200, body: ASHA }),
      request("GET", "/students/3", { status: 200, body: MEENA }),
      request("GET", "/students", { status: 200, body: [ASHA, RAVI, MEENA] }),
    ],
    solution: withDb(
      `${DB_BASE}\napp.get("/students", async (req, res) => {\n  res.json(await db.all());\n});\n\napp.get("/students/:id", async (req, res) => {\n  const student = await db.get(Number(req.params.id));\n  if (!student) {\n    return res.status(404).json({ error: "Student not found" });\n  }\n  res.json(student);\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Forgetting await, so the caller gets an empty object instead of the students",
      "Passing the id as text, so the database never finds anyone",
      "Not returning after the 404, so the route tries to answer twice",
    ],
  },
  "node-4-medium": {
    hiddenChecks: [
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 5, name: "Zoya", marks: 100 } },
        { name: "  Zoya  ", marks: 100 },
        "The name is trimmed, and 100 is allowed",
      ),
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 6, name: "Ola", marks: 0 } },
        { name: "Ola", marks: 0 },
        "0 is allowed",
      ),
      request(
        "POST",
        "/students",
        MARKS_ERROR,
        { name: "Neel", marks: "90" },
        "Marks as text are refused",
      ),
      request(
        "POST",
        "/students",
        NAME_ERROR,
        { name: 123, marks: 50 },
        "A name that is not text is refused",
      ),
      request(
        "POST",
        "/students",
        NAME_ERROR,
        { name: "   ", marks: 50 },
        "A name of spaces is refused",
      ),
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 7, name: "Neel", marks: 40 } },
        { name: "Neel", marks: 40 },
        "Wrong input used up no ids",
      ),
      request("DELETE", "/students/abc", NOT_FOUND, null, "An id that is not a number is a 404"),
      request("GET", "/students", {
        status: 200,
        body: [
          ASHA,
          RAVI,
          MEENA,
          { id: 5, name: "Zoya", marks: 100 },
          { id: 6, name: "Ola", marks: 0 },
          { id: 7, name: "Neel", marks: 40 },
        ],
      }),
    ],
    solution: withDb(
      `${DB_BASE}\napp.get("/students", async (req, res) => {\n  res.json(await db.all());\n});\n\n${POST_STUDENT}\napp.delete("/students/:id", async (req, res) => {\n  const removed = await db.remove(Number(req.params.id));\n  if (!removed) {\n    return res.status(404).json({ error: "Student not found" });\n  }\n  res.status(204).end();\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Treating a mark of 0 as missing, with if (!marks)",
      "Saving first and checking after, so a bad request still uses up an id",
      "Answering with req.body instead of the student the database gives back",
    ],
  },
  "node-4-hard": {
    hiddenChecks: [
      request("GET", "/students?sort=name", { status: 200, body: [ASHA, MEENA, RAVI] }),
      request("GET", "/students?sort=marks", { status: 200, body: [MEENA, ASHA, RAVI] }),
      request("GET", "/students?sort=-marks&limit=1", { status: 200, body: [RAVI] }),
      request("GET", "/students?minMarks=100", { status: 200, body: [] }),
      request("GET", "/students?sort=-marks&minMarks=70", { status: 200, body: [RAVI, ASHA] }),
      request("GET", "/students?minMarks=abc", {
        status: 400,
        body: { error: "minMarks must be a number" },
      }),
      request(
        "GET",
        "/students?minMarks=",
        { status: 400, body: { error: "minMarks must be a number" } },
        null,
        "An empty minMarks is refused",
      ),
      request("GET", "/students?sort=age", {
        status: 400,
        body: { error: "sort must be name, marks or -marks" },
      }),
      request("GET", "/students?limit=0", {
        status: 400,
        body: { error: "limit must be a whole number of 1 or more" },
      }),
      request("GET", "/students?limit=2.5", {
        status: 400,
        body: { error: "limit must be a whole number of 1 or more" },
      }),
      request("GET", "/students?limit=abc", {
        status: 400,
        body: { error: "limit must be a whole number of 1 or more" },
      }),
      request("GET", "/students/abc", NOT_FOUND),
      request("GET", "/students/1", { status: 200, body: ASHA }),
      request(
        "POST",
        "/students",
        { status: 500, body: { error: "Something went wrong" } },
        { name: "boom", marks: 50 },
        "A failed save is a 500 too",
      ),
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 4, name: "Kiran", marks: 55 } },
        { name: "Kiran", marks: 55 },
      ),
      request("GET", "/students/stats", {
        status: 200,
        body: { count: 4, average: 72, top: RAVI },
      }),
      request("GET", "/students?minMarks=60&sort=name&limit=2", {
        status: 200,
        body: [ASHA, MEENA],
      }),
    ],
    solution: withDb(
      `${DB_BASE}\n${POST_STUDENT}\napp.get("/students", async (req, res) => {\n  const { minMarks, sort, limit } = req.query;\n  let students = await db.all();\n\n  if (minMarks !== undefined) {\n    if (minMarks === "" || Number.isNaN(Number(minMarks))) {\n      return res.status(400).json({ error: "minMarks must be a number" });\n    }\n    students = students.filter((student) => student.marks >= Number(minMarks));\n  }\n\n  if (sort !== undefined) {\n    if (sort === "name") students.sort((a, b) => a.name.localeCompare(b.name));\n    else if (sort === "marks") students.sort((a, b) => a.marks - b.marks);\n    else if (sort === "-marks") students.sort((a, b) => b.marks - a.marks);\n    else return res.status(400).json({ error: "sort must be name, marks or -marks" });\n  }\n\n  if (limit !== undefined) {\n    const count = Number(limit);\n    if (limit === "" || !Number.isInteger(count) || count < 1) {\n      return res.status(400).json({ error: "limit must be a whole number of 1 or more" });\n    }\n    students = students.slice(0, count);\n  }\n\n  res.json(students);\n});\n\napp.get("/students/stats", async (req, res) => {\n  const students = await db.all();\n  const total = students.reduce((sum, student) => sum + student.marks, 0);\n  const top = students.reduce((best, student) => (student.marks > best.marks ? student : best));\n  res.json({\n    count: students.length,\n    average: Math.round((total / students.length) * 10) / 10,\n    top,\n  });\n});\n\napp.get("/students/:id", async (req, res) => {\n  const student = await db.get(Number(req.params.id));\n  if (!student) {\n    return res.status(404).json({ error: "Student not found" });\n  }\n  res.json(student);\n});\n\napp.use((req, res) => {\n  res.status(404).json({ error: "Route not found" });\n});\n\napp.use((err, req, res, next) => {\n  console.error(err);\n  res.status(500).json({ error: "Something went wrong" });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Putting /students/:id above /students/stats, so 'stats' is taken for an id",
      "Sending err.message to the caller instead of one fixed message",
      "Using limit before sort, so the wrong students are kept",
      "Letting an empty minMarks through, because Number('') is 0",
      "Writing a try/catch in one route only, so the other routes still leak",
    ],
  },

  /* ------------------------------------------------------------ Module 5: authentication */
  "node-5-easy": {
    hiddenChecks: [
      requestWith(
        { authorization: "Basic " + tokenOf({ id: 1, name: "Asha" }) },
        "GET",
        "/me",
        PLEASE_LOG_IN,
        null,
        "Only Bearer tokens count",
      ),
      requestWith(
        { authorization: "Bearer" },
        "GET",
        "/me",
        PLEASE_LOG_IN,
        null,
        "Bearer with no token is refused",
      ),
      requestWith(
        { authorization: "Bearer token.%%%" },
        "GET",
        "/me",
        PLEASE_LOG_IN,
        null,
        "A broken token is refused",
      ),
      requestWith(bearer({ id: 2, name: "Ravi" }), "GET", "/me", {
        status: 200,
        body: { message: "Hello, Ravi" },
      }),
      requestWith(
        { authorization: "Bearer nonsense" },
        "GET",
        "/public",
        {
          status: 200,
          body: { message: "Anyone can read this" },
        },
        null,
        "The open route stays open",
      ),
    ],
    solution: withAuth(
      `${AUTH_BASE}\n${REQUIRE_LOGIN}\napp.get("/public", (req, res) => {\n  res.json({ message: "Anyone can read this" });\n});\n\napp.get("/me", requireLogin, (req, res) => {\n  res.json({ message: "Hello, " + req.user.name });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Forgetting to return after the 401, so the route runs for a stranger",
      "Guarding /public as well, so it is no longer open",
      "Accepting any header that has a token in it, not only Bearer",
    ],
  },
  "node-5-medium": {
    hiddenChecks: [
      request(
        "POST",
        "/signup",
        { status: 201, body: { id: 2, email: "ravi@school.in" } },
        { email: "Ravi@School.IN", password: "password123" },
        "The email is saved in lower case",
      ),
      request(
        "POST",
        "/login",
        { status: 200, body: { token: tokenOf({ id: 2, email: "ravi@school.in" }) } },
        { email: "RAVI@school.in", password: "password123" },
        "Logging in does not care about case",
      ),
      request(
        "POST",
        "/signup",
        { status: 409, body: { error: "That email is already registered" } },
        { email: "ASHA@SCHOOL.IN", password: "learn-react" },
        "A taken email is taken in any case",
      ),
      request(
        "POST",
        "/login",
        LOGIN_ERROR,
        { email: "nobody@school.in", password: "learn-react" },
        "An unknown email gets the same message",
      ),
      request(
        "POST",
        "/signup",
        { status: 400, body: { error: "A valid email is required" } },
        { email: "nope", password: "password123" },
        "An email needs an @",
      ),
      request(
        "POST",
        "/signup",
        { status: 400, body: { error: "A valid email is required" } },
        { email: 5, password: "password123" },
        "An email that is not text is refused",
      ),
      request(
        "POST",
        "/signup",
        { status: 400, body: { error: "Password must be at least 8 characters" } },
        { email: "meena@school.in", password: 12345678 },
        "A password that is not text is refused",
      ),
      request(
        "POST",
        "/signup",
        { status: 201, body: { id: 3, email: "meena@school.in" } },
        { email: "meena@school.in", password: "12345678" },
        "8 characters is enough, and wrong sign ups used no ids",
      ),
      request(
        "POST",
        "/login",
        LOGIN_ERROR,
        { email: "meena@school.in" },
        "A missing password is refused",
      ),
      requestWith(bearer({ id: 2, email: "ravi@school.in" }), "GET", "/me", {
        status: 200,
        body: { id: 2, email: "ravi@school.in" },
      }),
      request("GET", "/me", PLEASE_LOG_IN),
    ],
    solution: withAuth(
      `${AUTH_BASE}\nconst users = [];\n\n${REQUIRE_LOGIN}\napp.post("/signup", (req, res) => {\n  const { email, password } = req.body;\n  if (typeof email !== "string" || !email.includes("@")) {\n    return res.status(400).json({ error: "A valid email is required" });\n  }\n  if (typeof password !== "string" || password.length < 8) {\n    return res.status(400).json({ error: "Password must be at least 8 characters" });\n  }\n  const clean = email.trim().toLowerCase();\n  if (users.some((user) => user.email === clean)) {\n    return res.status(409).json({ error: "That email is already registered" });\n  }\n  const user = { id: users.length + 1, email: clean, passwordHash: auth.hashPassword(password) };\n  users.push(user);\n  res.status(201).json({ id: user.id, email: user.email });\n});\n\napp.post("/login", (req, res) => {\n  const { email, password } = req.body;\n  const clean = typeof email === "string" ? email.trim().toLowerCase() : "";\n  const user = users.find((item) => item.email === clean);\n  if (!user || typeof password !== "string" || !auth.checkPassword(password, user.passwordHash)) {\n    return res.status(401).json({ error: "Wrong email or password" });\n  }\n  res.json({ token: auth.makeToken({ id: user.id, email: user.email }) });\n});\n\napp.get("/me", requireLogin, (req, res) => {\n  res.json(req.user);\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Saving or sending back the password, or its hash",
      "Telling a wrong password apart from an unknown email",
      "Comparing emails with case, so Asha@x.in and asha@x.in are two people",
      "Saving the user before checking the input, so a bad request uses up an id",
    ],
  },
  "node-5-hard": {
    hiddenChecks: [
      request("DELETE", "/notes/1", PLEASE_LOG_IN, null, "Deleting needs a token"),
      request("GET", "/admin/users", PLEASE_LOG_IN, null, "The admin page needs a token"),
      requestWith(
        bearer(ASHA_TOKEN),
        "POST",
        "/notes",
        { status: 400, body: { error: "text is required" } },
        { text: "" },
        "An empty note is refused",
      ),
      requestWith(
        bearer(ASHA_TOKEN),
        "POST",
        "/notes",
        { status: 400, body: { error: "text is required" } },
        { text: "   " },
        "A note of spaces is refused",
      ),
      requestWith(
        bearer(ASHA_TOKEN),
        "POST",
        "/notes",
        { status: 201, body: { id: 3, text: "Read chapter 5", ownerId: 1 } },
        { text: "Read chapter 5" },
        "An id is not used again after a delete",
      ),
      requestWith(
        bearer(ASHA_TOKEN),
        "POST",
        "/notes",
        { status: 201, body: { id: 4, text: "Hacked", ownerId: 1 } },
        { text: "Hacked", ownerId: 2 },
        "The owner is the person signed in",
      ),
      requestWith(
        bearer(RAVI_TOKEN),
        "GET",
        "/notes",
        { status: 200, body: [] },
        null,
        "Ravi has no notes left",
      ),
      requestWith(
        bearer(ASHA_TOKEN),
        "DELETE",
        "/notes/99",
        { status: 404, body: { error: "Note not found" } },
        null,
        "A note that does not exist is a 404",
      ),
      requestWith(
        bearer(ADMIN_TOKEN),
        "DELETE",
        "/notes/1",
        { status: 204, body: "" },
        null,
        "An admin may delete any note",
      ),
      requestWith(
        bearer(ADMIN_TOKEN),
        "GET",
        "/notes",
        {
          status: 200,
          body: [
            { id: 3, text: "Read chapter 5", ownerId: 1 },
            { id: 4, text: "Hacked", ownerId: 1 },
          ],
        },
        null,
        "The admin sees what is left",
      ),
      requestWith(
        bearer(ASHA_TOKEN),
        "DELETE",
        "/notes/3",
        { status: 204, body: "" },
        null,
        "Asha deletes her own",
      ),
      requestWith(
        bearer(ASHA_TOKEN),
        "GET",
        "/notes",
        { status: 200, body: [{ id: 4, text: "Hacked", ownerId: 1 }] },
        null,
        "Asha sees her last note",
      ),
    ],
    solution: withAuth(
      `${AUTH_BASE}\nconst users = [\n  { id: 1, email: "asha@school.in", role: "user" },\n  { id: 2, email: "ravi@school.in", role: "user" },\n  { id: 3, email: "admin@school.in", role: "admin" },\n];\nconst notes = [];\nlet nextId = 1;\n\n${REQUIRE_LOGIN}\nfunction requireAdmin(req, res, next) {\n  if (req.user.role !== "admin") {\n    return res.status(403).json({ error: "Admins only" });\n  }\n  next();\n}\n\napp.post("/notes", requireLogin, (req, res) => {\n  const { text } = req.body;\n  if (typeof text !== "string" || text.trim() === "") {\n    return res.status(400).json({ error: "text is required" });\n  }\n  const note = { id: nextId++, text: text.trim(), ownerId: req.user.id };\n  notes.push(note);\n  res.status(201).json(note);\n});\n\napp.get("/notes", requireLogin, (req, res) => {\n  if (req.user.role === "admin") return res.json(notes);\n  res.json(notes.filter((note) => note.ownerId === req.user.id));\n});\n\napp.delete("/notes/:id", requireLogin, (req, res) => {\n  const at = notes.findIndex((note) => note.id === Number(req.params.id));\n  if (at === -1) {\n    return res.status(404).json({ error: "Note not found" });\n  }\n  if (notes[at].ownerId !== req.user.id && req.user.role !== "admin") {\n    return res.status(403).json({ error: "You can only delete your own notes" });\n  }\n  notes.splice(at, 1);\n  res.status(204).end();\n});\n\napp.get("/admin/users", requireLogin, requireAdmin, (req, res) => {\n  res.json(users);\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Using notes.length + 1 for an id, which repeats an id after a delete",
      "Taking the owner from the request body",
      "Checking the owner before checking the note exists, so a missing note is a 403",
      "Forgetting that an admin may delete any note",
    ],
  },

  /* ------------------------------------------------------------ Module 6: testing an API */
  "node-6-easy": {
    hiddenChecks: [
      request("GET", "/convert?celsius=-40", {
        status: 200,
        body: { celsius: -40, fahrenheit: -40 },
      }),
      request("GET", "/convert?celsius=0", { status: 200, body: { celsius: 0, fahrenheit: 32 } }),
      request("GET", "/convert?celsius=37.78", {
        status: 200,
        body: { celsius: 37.78, fahrenheit: 100 },
      }),
      request(
        "GET",
        "/convert?celsius=",
        { status: 400, body: { error: "celsius must be a number" } },
        null,
        "An empty value is refused",
      ),
      request(
        "GET",
        "/convert?celsius=12abc",
        { status: 400, body: { error: "celsius must be a number" } },
        null,
        "12abc is not a number",
      ),
      request(
        "GET",
        "/convert?celsius=Infinity",
        { status: 400, body: { error: "celsius must be a number" } },
        null,
        "Infinity is not a finite number",
      ),
    ],
    solution: alone(
      `const express = require("express");\nconst app = express();\n\napp.get("/health", (req, res) => {\n  res.json({ status: "ok" });\n});\n\napp.get("/convert", (req, res) => {\n  const raw = req.query.celsius;\n  const celsius = raw === undefined || raw === "" ? NaN : Number(raw);\n  if (!Number.isFinite(celsius)) {\n    return res.status(400).json({ error: "celsius must be a number" });\n  }\n  const fahrenheit = Math.round(((celsius * 9) / 5 + 32) * 10) / 10;\n  res.json({ celsius, fahrenheit });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Fixing only the visible failures, so 12abc and the empty value still pass as numbers",
      "Using parseInt, which reads 12abc as 12 and drops decimals",
      "Answering the error with a 200",
    ],
  },
  "node-6-medium": {
    hiddenChecks: [
      request(
        "GET",
        "/items?page=2abc",
        { status: 400, body: BAD_PAGE },
        null,
        "2abc is not a page",
      ),
      request("GET", "/items?page=1.5", { status: 400, body: BAD_PAGE }, null, "1.5 is not a page"),
      request(
        "GET",
        "/items?page=",
        { status: 400, body: BAD_PAGE },
        null,
        "An empty page is refused",
      ),
      request("GET", "/items?size=0", { status: 400, body: BAD_SIZE }),
      request(
        "GET",
        "/items?size=",
        { status: 400, body: BAD_SIZE },
        null,
        "An empty size is refused",
      ),
      request("GET", "/items?page=2&size=5", {
        status: 200,
        body: { page: 2, size: 5, total: 25, pages: 5, items: range(6, 10) },
      }),
      request("GET", "/items", {
        status: 200,
        body: { page: 1, size: 10, total: 25, pages: 3, items: range(1, 10) },
      }),
      request("GET", "/items?page=2&size=100", {
        status: 200,
        body: { page: 2, size: 20, total: 25, pages: 2, items: range(21, 25) },
      }),
    ],
    solution: alone(
      `const express = require("express");\nconst app = express();\n\nconst items = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: "Item " + (i + 1) }));\n\nfunction wholeNumber(text, fallback) {\n  if (text === undefined) return fallback;\n  const n = Number(text);\n  return text !== "" && Number.isInteger(n) ? n : NaN;\n}\n\napp.get("/items", (req, res) => {\n  const page = wholeNumber(req.query.page, 1);\n  const size = wholeNumber(req.query.size, 10);\n  if (!(page >= 1)) {\n    return res.status(400).json({ error: "page must be a whole number of 1 or more" });\n  }\n  if (!(size >= 1)) {\n    return res.status(400).json({ error: "size must be a whole number of 1 or more" });\n  }\n  const used = Math.min(size, 20);\n  const start = (page - 1) * used;\n  res.json({\n    page,\n    size: used,\n    total: items.length,\n    pages: Math.ceil(items.length / used),\n    items: items.slice(start, start + used),\n  });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Starting the page at page * size, which skips the first page",
      "Rounding the number of pages down with Math.floor",
      "Using parseInt, which accepts 2abc and 1.5",
      "Answering with the size asked for instead of the size used",
    ],
  },
  "node-6-hard": {
    hiddenChecks: registerChecks("more"),
    solution: alone(
      `${PLAIN_BASE}\nconst users = [];\nlet nextId = 1;\n\napp.post("/register", (req, res) => {\n  const { username, email, age, tags } = req.body;\n  const errors = [];\n\n  const name = typeof username === "string" ? username.trim() : "";\n  if (!/^\\w{3,15}$/.test(name)) {\n    errors.push("username must be 3 to 15 letters, digits or underscores");\n  }\n\n  const mail = typeof email === "string" ? email.trim().toLowerCase() : "";\n  if (!/^\\S+@\\S+\\.\\S+$/.test(mail)) {\n    errors.push("email must be a valid email");\n  }\n\n  if (!Number.isInteger(age) || age < 13 || age > 120) {\n    errors.push("age must be a whole number from 13 to 120");\n  }\n\n  let cleanTags = [];\n  if (tags !== undefined) {\n    const valid =\n      Array.isArray(tags) && tags.every((tag) => typeof tag === "string" && tag.trim() !== "");\n    if (valid) cleanTags = [...new Set(tags.map((tag) => tag.trim().toLowerCase()))];\n    if (!valid || cleanTags.length > 5) {\n      errors.push("tags must be a list of at most 5 different words");\n    }\n  }\n\n  if (errors.length > 0) {\n    return res.status(400).json({ errors });\n  }\n  if (users.some((user) => user.username.toLowerCase() === name.toLowerCase())) {\n    return res.status(409).json({ error: "That username is taken" });\n  }\n\n  const user = { id: nextId++, username: name, email: mail, age, tags: cleanTags };\n  users.push(user);\n  res.status(201).json(user);\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Stopping at the first problem instead of listing all of them",
      "Accepting a text age such as '30', because it can be turned into a number",
      "Giving out an id before the validation has passed",
      "Counting 'JS' and 'js' as two different tags",
      "Comparing usernames with case, so ASHA_K and asha_k are two people",
    ],
  },

  /* ------------------------------------------------------------------ Test questions */
  "node-it-1": {
    hiddenChecks: [
      request(
        "GET",
        "/top",
        { status: 200, body: RAVI },
        null,
        "Asking twice gives the same answer",
      ),
      request("GET", "/nothing", { status: 404, body: "Cannot GET /nothing" }),
    ],
    solution: withDb(
      `${DB_BASE}\napp.get("/top", async (req, res) => {\n  const students = await db.all();\n  const top = students.reduce((best, student) => (student.marks > best.marks ? student : best));\n  res.json(top);\n});\n${LISTEN}`,
    ),
    commonMistakes: ["Forgetting await, so reduce is called on a promise"],
  },
  "node-it-2": {
    hiddenChecks: [
      requestWith(
        { authorization: "Bearer nonsense" },
        "GET",
        "/secret",
        PLEASE_LOG_IN,
        null,
        "A made-up token is refused",
      ),
      requestWith(
        bearer({ id: 9, name: "Zoya" }),
        "GET",
        "/secret",
        {
          status: 200,
          body: { secret: "swordfish" },
        },
        null,
        "Anyone with a good token may read it",
      ),
    ],
    solution: withAuth(
      `${AUTH_BASE}\n${REQUIRE_LOGIN}\napp.get("/secret", requireLogin, (req, res) => {\n  res.json({ secret: "swordfish" });\n});\n${LISTEN}`,
    ),
    commonMistakes: ["Forgetting to return after the 401"],
  },
  "node-it-3": {
    hiddenChecks: [
      request("GET", "/add?a=2&b=", ADD_ERROR, null, "An empty value is refused"),
      request("GET", "/add?a=x&b=1", ADD_ERROR, null, "Text is refused"),
      request("GET", "/add?a=-1.5&b=0.5", { status: 200, body: { sum: -1 } }),
      request("GET", "/add?a=0&b=0", { status: 200, body: { sum: 0 } }),
    ],
    solution: alone(
      `const express = require("express");\nconst app = express();\n\nconst toNumber = (text) => (text === undefined || text === "" ? NaN : Number(text));\n\napp.get("/add", (req, res) => {\n  const a = toNumber(req.query.a);\n  const b = toNumber(req.query.b);\n  if (Number.isNaN(a) || Number.isNaN(b)) {\n    return res.status(400).json({ error: "a and b must be numbers" });\n  }\n  res.json({ sum: a + b });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Adding the texts, so 2 and 3 make '23'",
      "Letting an empty value through, because Number('') is 0",
    ],
  },
  "node-it-4": {
    hiddenChecks: [
      request("DELETE", "/students/abc", NOT_FOUND),
      request("DELETE", "/students/1", { status: 204, body: "" }),
      request("DELETE", "/students/1", NOT_FOUND),
    ],
    solution: withDb(
      `${DB_BASE}\napp.delete("/students/:id", async (req, res) => {\n  const removed = await db.remove(Number(req.params.id));\n  if (!removed) {\n    return res.status(404).json({ error: "Student not found" });\n  }\n  res.status(204).end();\n});\n${LISTEN}`,
    ),
    commonMistakes: ["Forgetting that the id from the address is text"],
  },
  "node-it-5": {
    hiddenChecks: [
      request(
        "POST",
        "/login",
        LOGIN_ERROR,
        { email: "nobody@school.in", password: "learn-node" },
        "An unknown email is refused",
      ),
      request(
        "POST",
        "/login",
        LOGIN_ERROR,
        { email: "asha@school.in" },
        "A missing password is refused",
      ),
      request(
        "POST",
        "/login",
        { status: 200, body: { token: tokenOf({ email: "asha@school.in" }) } },
        { email: "asha@school.in", password: "learn-node" },
        "The right pair works every time",
      ),
    ],
    solution: withAuth(
      `${AUTH_BASE}\nconst user = { email: "asha@school.in", passwordHash: auth.hashPassword("learn-node") };\n\napp.post("/login", (req, res) => {\n  const { email, password } = req.body;\n  if (email !== user.email || typeof password !== "string" || !auth.checkPassword(password, user.passwordHash)) {\n    return res.status(401).json({ error: "Wrong email or password" });\n  }\n  res.json({ token: auth.makeToken({ email }) });\n});\n${LISTEN}`,
    ),
    commonMistakes: ["Comparing the typed password with the hash directly"],
  },
  "node-it-6": {
    hiddenChecks: [
      ...(
        [
          [90, "A"],
          [89, "B"],
          [75, "B"],
          [74, "C"],
          [50, "C"],
          [49, "F"],
          [0, "F"],
          [100, "A"],
        ] as const
      ).map(([marks, grade]) =>
        request("GET", `/grade?marks=${marks}`, { status: 200, body: { grade } }),
      ),
      request("GET", "/grade?marks=-1", GRADE_ERROR),
      request("GET", "/grade?marks=72.5", GRADE_ERROR),
      request("GET", "/grade?marks=abc", GRADE_ERROR),
      request("GET", "/grade?marks=", GRADE_ERROR, null, "An empty value is refused"),
      request("GET", "/grade", GRADE_ERROR, null, "A missing value is refused"),
    ],
    solution: alone(
      `const express = require("express");\nconst app = express();\n\napp.get("/grade", (req, res) => {\n  const raw = req.query.marks;\n  const marks = raw === undefined || raw === "" ? NaN : Number(raw);\n  if (!Number.isInteger(marks) || marks < 0 || marks > 100) {\n    return res.status(400).json({ error: "marks must be from 0 to 100" });\n  }\n  const grade = marks >= 90 ? "A" : marks >= 75 ? "B" : marks >= 50 ? "C" : "F";\n  res.json({ grade });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Using > instead of >= at 90, 75 or 50",
      "Letting an empty value through as 0",
    ],
  },
};
