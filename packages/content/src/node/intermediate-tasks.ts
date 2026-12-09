import type { JsonValue, Task } from "@witness/shared";
import { bearer, p, request, requestWith, tokenOf } from "../helpers.js";
import { AUTH_JS, DB_JS } from "./stand-ins.js";

const withDb = (server: string) => ({ "server.js": server, "db.js": DB_JS });
const withAuth = (server: string) => ({ "server.js": server, "auth.js": AUTH_JS });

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
const LISTEN = `\napp.listen(3000, () => console.log("Server is running"));\n`;

const ASHA = { id: 1, name: "Asha", marks: 78 };
const RAVI = { id: 2, name: "Ravi", marks: 91 };
const MEENA = { id: 3, name: "Meena", marks: 64 };

const NAME_ERROR = { status: 400, body: { error: "name is required" } };
const MARKS_ERROR = { status: 400, body: { error: "marks must be a number from 0 to 100" } };
const NOT_FOUND = { status: 404, body: { error: "Student not found" } };
const PLEASE_LOG_IN = { status: 401, body: { error: "Please log in" } };

/** The route that saves a student, given to the student in the Foundation-sized tasks. */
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

/** The guard given to the student in the authentication tasks. */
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

const item = (n: number) => ({ id: n, name: `Item ${n}` });
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => item(from + i));

/* ------------------------------------------------------------------------ Shared checks */

const ASHA_TOKEN = { id: 1, email: "asha@school.in", role: "user" };
const RAVI_TOKEN = { id: 2, email: "ravi@school.in", role: "user" };
const ADMIN_TOKEN = { id: 3, email: "admin@school.in", role: "admin" };
const USERS = [
  { id: 1, email: "asha@school.in", role: "user" },
  { id: 2, email: "ravi@school.in", role: "user" },
  { id: 3, email: "admin@school.in", role: "admin" },
];

/** The visible checks of "Who may do what". Each depends on the ones before it. */
function noteChecks() {
  return [
    requestWith(
      bearer(ASHA_TOKEN),
      "POST",
      "/notes",
      { status: 201, body: { id: 1, text: "Pay fees", ownerId: 1 } },
      { text: "Pay fees" },
      "Asha writes a note",
    ),
    requestWith(
      bearer(RAVI_TOKEN),
      "POST",
      "/notes",
      { status: 201, body: { id: 2, text: "Read chapter 3", ownerId: 2 } },
      { text: "Read chapter 3" },
      "Ravi writes a note",
    ),
    requestWith(
      bearer(ASHA_TOKEN),
      "GET",
      "/notes",
      { status: 200, body: [{ id: 1, text: "Pay fees", ownerId: 1 }] },
      null,
      "Asha sees only her own notes",
    ),
    requestWith(
      bearer(ADMIN_TOKEN),
      "GET",
      "/notes",
      {
        status: 200,
        body: [
          { id: 1, text: "Pay fees", ownerId: 1 },
          { id: 2, text: "Read chapter 3", ownerId: 2 },
        ],
      },
      null,
      "The admin sees every note",
    ),
    requestWith(
      bearer(ASHA_TOKEN),
      "DELETE",
      "/notes/2",
      { status: 403, body: { error: "You can only delete your own notes" } },
      null,
      "Asha cannot delete Ravi's note",
    ),
    requestWith(
      bearer(RAVI_TOKEN),
      "DELETE",
      "/notes/2",
      { status: 204, body: "" },
      null,
      "Ravi can delete his own note",
    ),
    requestWith(
      bearer(ASHA_TOKEN),
      "GET",
      "/admin/users",
      { status: 403, body: { error: "Admins only" } },
      null,
      "A user cannot list the users",
    ),
    requestWith(
      bearer(ADMIN_TOKEN),
      "GET",
      "/admin/users",
      { status: 200, body: USERS as unknown as JsonValue },
      null,
      "The admin can list the users",
    ),
    request("GET", "/notes", PLEASE_LOG_IN, null, "No token, no notes"),
  ];
}

const MESSAGES = {
  username: "username must be 3 to 15 letters, digits or underscores",
  email: "email must be a valid email",
  age: "age must be a whole number from 13 to 120",
  tags: "tags must be a list of at most 5 different words",
};

/** The checks of the registration form: `visible` ones, or the hidden `more` ones. */
export function registerChecks(which: "visible" | "more") {
  const post = (body: JsonValue, expected: { status: number; body: JsonValue }, label: string) =>
    request("POST", "/register", expected, body, label);
  const bad = (...messages: string[]) => ({ status: 400, body: { errors: messages } });
  const good = { username: "asha_k", email: "asha@school.in", age: 19 };

  if (which === "visible") {
    return [
      post(
        { ...good, tags: ["React", "Node"] },
        {
          status: 201,
          body: {
            id: 1,
            username: "asha_k",
            email: "asha@school.in",
            age: 19,
            tags: ["react", "node"],
          },
        },
        "A good form is saved, and the tags are cleaned",
      ),
      post(
        { username: "ravi99", email: "Ravi@School.in", age: 20 },
        {
          status: 201,
          body: { id: 2, username: "ravi99", email: "ravi@school.in", age: 20, tags: [] },
        },
        "No tags gives an empty list, and the email is lower case",
      ),
      post({ ...good, username: "ab" }, bad(MESSAGES.username), "A short username is refused"),
      post(
        { ...good, username: "ab", age: 12 },
        bad(MESSAGES.username, MESSAGES.age),
        "Every problem is listed, in order",
      ),
      post({ ...good, username: "Zoya", age: "30" }, bad(MESSAGES.age), "A text age is refused"),
      post(
        { ...good, username: "Neel", tags: ["a", "b", "c", "d", "e", "f"] },
        bad(MESSAGES.tags),
        "Six different tags are too many",
      ),
      post(
        { ...good, username: "ASHA_K" },
        { status: 409, body: { error: "That username is taken" } },
        "A taken username is refused, without regard to case",
      ),
    ];
  }
  return [
    post(
      { username: "teen_13", email: "t@x.in", age: 13 },
      { status: 201, body: { id: 3, username: "teen_13", email: "t@x.in", age: 13, tags: [] } },
      "13 is old enough",
    ),
    post({ username: "old_one", email: "o@x.in", age: 121 }, bad(MESSAGES.age), "121 is too old"),
    post(
      { username: "senior_120", email: "s@x.in", age: 120 },
      { status: 201, body: { id: 4, username: "senior_120", email: "s@x.in", age: 120, tags: [] } },
      "120 is allowed",
    ),
    post(
      { ...good, username: "as ha" },
      bad(MESSAGES.username),
      "A space inside a username is refused",
    ),
    post(
      { ...good, username: "a".repeat(16) },
      bad(MESSAGES.username),
      "16 characters are too many",
    ),
    post(
      { username: "x".repeat(15), email: "x@x.in", age: 30 },
      {
        status: 201,
        body: { id: 5, username: "x".repeat(15), email: "x@x.in", age: 30, tags: [] },
      },
      "15 characters are allowed",
    ),
    post(
      { username: "  Trim_me  ", email: " Trim@X.in ", age: 40 },
      { status: 201, body: { id: 6, username: "Trim_me", email: "trim@x.in", age: 40, tags: [] } },
      "Spaces are trimmed",
    ),
    post(
      { ...good, username: "mail_a", email: "no-at-sign" },
      bad(MESSAGES.email),
      "An email needs an @",
    ),
    post(
      { ...good, username: "mail_b", email: "a@b" },
      bad(MESSAGES.email),
      "An email needs a dot after the @",
    ),
    post(
      { ...good, username: "mail_c", email: 5 },
      bad(MESSAGES.email),
      "An email that is not text is refused",
    ),
    post(
      { ...good, username: "age_a", age: 25.5 },
      bad(MESSAGES.age),
      "A part of a year is refused",
    ),
    post({ ...good, username: "age_b", age: null }, bad(MESSAGES.age), "No age is refused"),
    post(
      { username: "tag_a", email: "ta@x.in", age: 22, tags: ["JS", "js", " Js "] },
      { status: 201, body: { id: 7, username: "tag_a", email: "ta@x.in", age: 22, tags: ["js"] } },
      "Repeated tags collapse into one",
    ),
    post(
      { username: "tag_b", email: "tb@x.in", age: 22, tags: ["a", "b", "c", "d", "e"] },
      {
        status: 201,
        body: {
          id: 8,
          username: "tag_b",
          email: "tb@x.in",
          age: 22,
          tags: ["a", "b", "c", "d", "e"],
        },
      },
      "Five tags are allowed",
    ),
    post(
      { ...good, username: "tag_c", tags: ["ok", ""] },
      bad(MESSAGES.tags),
      "An empty tag is refused",
    ),
    post(
      { ...good, username: "tag_d", tags: "react" },
      bad(MESSAGES.tags),
      "Tags that are not a list are refused",
    ),
    post({ ...good, username: "tag_e", tags: null }, bad(MESSAGES.tags), "Null tags are refused"),
    post(
      { username: "extra_1", email: "e@x.in", age: 30, admin: true },
      { status: 201, body: { id: 9, username: "extra_1", email: "e@x.in", age: 30, tags: [] } },
      "Other fields are ignored, and bad requests used no ids",
    ),
    post(
      {},
      bad(MESSAGES.username, MESSAGES.email, MESSAGES.age),
      "An empty body lists three problems",
    ),
  ];
}

/** Node.js and Express Intermediate: a database, authentication, and testing an API. */
export const nodeIntermediateTasks: Task[] = [
  /* ------------------------------------------------------ Module 4: connecting a database */
  {
    id: "node-4-easy",
    moduleId: "node-4",
    difficulty: "easy",
    title: "Read students from the database",
    language: "node",
    statement: [
      p(
        "The students now live in a database, and `db.js` is your way to it. Read it first: `db.all()` and `db.get(id)` both give **promises**, so your routes need `async` and `await`.",
      ),
      p(
        '`GET /students` answers with every student, as a JSON list. `GET /students/:id` answers with that student, or `404` with `{ "error": "Student not found" }` when there is none.',
      ),
    ],
    examples: [{ input: "GET /students/99", output: '404, { "error": "Student not found" }' }],
    starter: withDb(
      `${DB_BASE}\n// Your routes go here. db.all() and db.get(id) give promises.\n${LISTEN}`,
    ),
    visibleChecks: [
      request("GET", "/students", { status: 200, body: [ASHA, RAVI, MEENA] }),
      request("GET", "/students/2", { status: 200, body: RAVI }),
      request("GET", "/students/99", NOT_FOUND),
    ],
    hints: [
      "Both database calls take time. A route that waits for them must be marked async, and the call needs await.",
      "The id in the address is text, and the database compares with a number. Turn it into one with Number(...) before you call db.get.",
      "In the one-student route: const student = await db.get(Number(req.params.id)). If it is null, answer 404 with the error, and return so nothing more is sent.",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-4-medium",
    moduleId: "node-4",
    difficulty: "medium",
    title: "Add and remove students",
    language: "node",
    statement: [
      p("`GET /students` is written for you. Add two routes that change the data."),
      p(
        '`POST /students` takes `{ "name": "Kiran", "marks": 55 }`. A name that is not text, or only spaces, is `400` with `{ "error": "name is required" }`. Marks that are not a number from 0 to 100 (0 and 100 are allowed) are `400` with `{ "error": "marks must be a number from 0 to 100" }`. Otherwise save it with `db.insert`, trimming the name, and answer `201` with the student **the database gives back**. Nothing is saved when the input is wrong.',
      ),
      p(
        '`DELETE /students/:id` removes the student with `db.remove`. If there was one, answer `204` with no body. If not, `404` with `{ "error": "Student not found" }`.',
      ),
    ],
    examples: [
      { input: 'POST /students { "name": "Kiran", "marks": 55 }', output: "201, with the new id" },
    ],
    starter: withDb(
      `${DB_BASE}\napp.get("/students", async (req, res) => {\n  res.json(await db.all());\n});\n\n// Add POST /students and DELETE /students/:id.\n${LISTEN}`,
    ),
    visibleChecks: [
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 4, name: "Kiran", marks: 55 } },
        { name: "Kiran", marks: 55 },
        "POST /students saves a student",
      ),
      request("GET", "/students", {
        status: 200,
        body: [ASHA, RAVI, MEENA, { id: 4, name: "Kiran", marks: 55 }],
      }),
      request("DELETE", "/students/4", { status: 204, body: "" }),
      request("DELETE", "/students/4", NOT_FOUND, null, "Deleting a student twice is a 404"),
      request("POST", "/students", NAME_ERROR, { marks: 50 }, "A missing name is refused"),
      request(
        "POST",
        "/students",
        MARKS_ERROR,
        { name: "Zoya", marks: 101 },
        "101 marks is refused",
      ),
    ],
    hints: [
      "Check the input before you call the database, so a bad request leaves nothing behind.",
      "For the answer to POST, use what db.insert gives back: it knows the new id. DELETE has nothing to say, so use res.status(204).end().",
      "db.remove(Number(req.params.id)) gives true or false. If it is false, 404 with the error. If true, 204.",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-4-hard",
    moduleId: "node-4",
    difficulty: "hard",
    title: "A dependable students API",
    language: "node",
    statement: [
      p("`POST /students` is written for you. Write the rest of a dependable API."),
      {
        type: "list",
        items: [
          "`GET /students` answers with every student (by id), and takes optional query parameters: `minMarks=N` keeps students with at least N marks; `sort=name` (A to Z), `sort=marks` (lowest first) or `sort=-marks` (highest first); `limit=K` keeps the first K, after filtering and sorting.",
          'Nonsense is a `400`: `minMarks` that is not a number (an empty one too) gives `{ "error": "minMarks must be a number" }`; any other `sort` gives `{ "error": "sort must be name, marks or -marks" }`; a `limit` that is not a whole number of 1 or more gives `{ "error": "limit must be a whole number of 1 or more" }`.',
          '`GET /students/stats` answers `{ "count": 3, "average": 77.7, "top": { ...the student with the most marks } }`, with the average rounded to one decimal.',
          '`GET /students/:id` answers with that student, or `404` with `{ "error": "Student not found" }`.',
          'A request to any other path is `404` with `{ "error": "Route not found" }`.',
          'When the database fails, **every** route answers `500` with `{ "error": "Something went wrong" }`, and never shows the real error. Do it once, in one place.',
        ],
      },
    ],
    examples: [
      {
        input: "GET /students?minMarks=70&sort=-marks",
        output: "Ravi (91), then Asha (78)",
      },
      { input: "GET /students/13", output: '500, { "error": "Something went wrong" }' },
    ],
    starter: withDb(
      `${DB_BASE}\n${POST_STUDENT}\n// Write the other routes. Mind the order they are in.\n${LISTEN}`,
    ),
    visibleChecks: [
      request("GET", "/students", { status: 200, body: [ASHA, RAVI, MEENA] }),
      request("GET", "/students?minMarks=70", { status: 200, body: [ASHA, RAVI] }),
      request("GET", "/students?sort=-marks&limit=2", { status: 200, body: [RAVI, ASHA] }),
      request("GET", "/students/stats", {
        status: 200,
        body: { count: 3, average: 77.7, top: RAVI },
      }),
      request("GET", "/students/13", {
        status: 500,
        body: { error: "Something went wrong" },
      }),
      request("GET", "/nothing", { status: 404, body: { error: "Route not found" } }),
    ],
    hints: [
      "Work out the list in steps: get every student, filter, sort, then cut it down with limit. Validate each parameter before you use it.",
      "/students/stats must come before /students/:id, or 'stats' is taken for an id. Put the catch-all 404 after all the routes, and the error handler (four parameters) last.",
      "An async route that fails passes its error to the error handler by itself. The handler logs the error and answers 500 with the fixed message. For limit, use Number and Number.isInteger. For the average, Math.round(total / count * 10) / 10.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------ Module 5: authentication */
  {
    id: "node-5-easy",
    moduleId: "node-5",
    difficulty: "easy",
    title: "Guard a route",
    language: "node",
    statement: [
      p(
        "`auth.js` is given: `auth.readToken(token)` gives the person a token stands for, or `null` when it is no good. Write a middleware `requireLogin` that reads the `Authorization` header (`Bearer TOKEN`), and use it.",
      ),
      p(
        'Without a good token, it answers `401` with `{ "error": "Please log in" }` and stops. With one, it sets `req.user` and lets the request carry on.',
      ),
      p(
        '`GET /public` is open to everyone: `{ "message": "Anyone can read this" }`. `GET /me` needs a login: `{ "message": "Hello, NAME" }` with the name of the signed-in person.',
      ),
    ],
    examples: [{ input: "GET /me with no header", output: '401, { "error": "Please log in" }' }],
    starter: withAuth(`${AUTH_BASE}\n// Write requireLogin, then the two routes.\n${LISTEN}`),
    visibleChecks: [
      request("GET", "/public", { status: 200, body: { message: "Anyone can read this" } }),
      request("GET", "/me", PLEASE_LOG_IN, null, "GET /me without a token is refused"),
      requestWith(bearer({ id: 1, name: "Asha" }), "GET", "/me", {
        status: 200,
        body: { message: "Hello, Asha" },
      }),
      requestWith(
        { authorization: "Bearer nonsense" },
        "GET",
        "/me",
        PLEASE_LOG_IN,
        null,
        "A made-up token is refused",
      ),
    ],
    hints: [
      "The header looks like 'Bearer abc'. Split it on the space: the first part is the word, the second is the token.",
      "Call auth.readToken with the token. If it gives null, or the word is not Bearer, answer 401 and return.",
      "Otherwise put the result on req.user and call next(). Add requireLogin between the path and the function on /me, and have the route read req.user.name.",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-5-medium",
    moduleId: "node-5",
    difficulty: "medium",
    title: "Sign up and log in",
    language: "node",
    statement: [
      p(
        "`requireLogin` is written for you. Add sign up and log in. Users are kept in the `users` array.",
      ),
      p(
        '`POST /signup` takes `{ "email", "password" }`. An email that is not text or has no `@` is `400`, `{ "error": "A valid email is required" }`. A password that is not text, or under 8 characters, is `400`, `{ "error": "Password must be at least 8 characters" }`. Emails are compared without case and saved trimmed and in lower case. An email already used is `409`, `{ "error": "That email is already registered" }`.',
      ),
      p(
        'Otherwise save the user with `auth.hashPassword(password)` (never the password itself), ids counting from 1, and answer `201` with `{ "id", "email" }`. The hash is **never** sent back.',
      ),
      p(
        '`POST /login` finds the user by email (without case), and checks the password with `auth.checkPassword`. A wrong password and an unknown email give the **same** `401`, `{ "error": "Wrong email or password" }`. Success is `200` with `{ "token": auth.makeToken({ id, email }) }`.',
      ),
      p('`GET /me` is open to signed-in people only, and answers with `{ "id", "email" }`.'),
    ],
    examples: [
      {
        input: 'POST /signup { "email": "asha@school.in", "password": "learn-react" }',
        output: '201, { "id": 1, "email": "asha@school.in" }',
      },
    ],
    starter: withAuth(
      `${AUTH_BASE}\nconst users = [];\n\n${REQUIRE_LOGIN}\n// Write /signup and /login, and guard /me.\n${LISTEN}`,
    ),
    visibleChecks: [
      request(
        "POST",
        "/signup",
        { status: 201, body: { id: 1, email: "asha@school.in" } },
        { email: "asha@school.in", password: "learn-react" },
        "Signing up works",
      ),
      request(
        "POST",
        "/signup",
        { status: 409, body: { error: "That email is already registered" } },
        { email: "asha@school.in", password: "another-one" },
        "The same email twice is refused",
      ),
      request(
        "POST",
        "/signup",
        { status: 400, body: { error: "Password must be at least 8 characters" } },
        { email: "ravi@school.in", password: "short" },
        "A short password is refused",
      ),
      request(
        "POST",
        "/login",
        { status: 200, body: { token: tokenOf({ id: 1, email: "asha@school.in" }) } },
        { email: "asha@school.in", password: "learn-react" },
        "Logging in gives a token",
      ),
      request(
        "POST",
        "/login",
        { status: 401, body: { error: "Wrong email or password" } },
        { email: "asha@school.in", password: "wrong-password" },
        "A wrong password is refused",
      ),
      requestWith(bearer({ id: 1, email: "asha@school.in" }), "GET", "/me", {
        status: 200,
        body: { id: 1, email: "asha@school.in" },
      }),
    ],
    hints: [
      "Clean the email first (trim and lower case), and use the clean one for both saving and looking up.",
      "Build the saved user as { id, email, passwordHash }, but answer with only the id and the email.",
      "For login, if there is no user or checkPassword says no, answer with the one message. Only if both are fine, call auth.makeToken with the id and the email, in that order.",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-5-hard",
    moduleId: "node-5",
    difficulty: "hard",
    title: "Who may do what",
    language: "node",
    statement: [
      p(
        "A notes app with three people: Asha and Ravi (users) and an admin. `requireLogin` is written for you, and `req.user` holds the token's `id`, `email` and `role`. Write the routes, each of them for signed-in people only (anyone else gets the `401` from `requireLogin`).",
      ),
      {
        type: "list",
        items: [
          '`POST /notes` takes `{ "text" }` (text that is not empty after trimming, otherwise `400` with `{ "error": "text is required" }`) and answers `201` with `{ "id", "text", "ownerId" }`. The owner is the person signed in, never something from the body. Ids count up from 1 and are **never reused**, even after a delete.',
          "`GET /notes` answers with the person's own notes. An admin sees everyone's.",
          '`DELETE /notes/:id` answers `204`. A note that does not exist is `404`, `{ "error": "Note not found" }`. Someone else\'s note is `403`, `{ "error": "You can only delete your own notes" }`, unless the person is an admin, who may delete any.',
          '`GET /admin/users` is for admins only: everyone else gets `403`, `{ "error": "Admins only" }`. Admins get the `users` array.',
        ],
      },
    ],
    examples: [
      { input: "Ravi deletes Asha's note", output: "403" },
      { input: "The admin deletes Asha's note", output: "204" },
    ],
    starter: withAuth(
      `${AUTH_BASE}\nconst users = [\n  { id: 1, email: "asha@school.in", role: "user" },\n  { id: 2, email: "ravi@school.in", role: "user" },\n  { id: 3, email: "admin@school.in", role: "admin" },\n];\nconst notes = [];\n\n${REQUIRE_LOGIN}\n// Write the routes.\n${LISTEN}`,
    ),
    visibleChecks: noteChecks(),
    hints: [
      "Keep a counter for ids (let nextId = 1) and use nextId++. Using the length of the array reuses an id after a delete.",
      "Ownership: the note's ownerId against req.user.id. Role: req.user.role is 'admin'. Look up the note first, 404 if missing, then ask about the owner.",
      "Write requireAdmin as a second middleware: 403 unless req.user.role is admin. On /admin/users, list them in order: requireLogin, requireAdmin, the route.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------ Module 6: testing an API */
  {
    id: "node-6-easy",
    moduleId: "node-6",
    difficulty: "easy",
    title: "Fix the temperature API",
    language: "node",
    statement: [
      p(
        "This API is meant to work like this, and the tests below say where it does not. Find the mistakes in `server.js` and fix them. Read each failing test: what was asked, what was expected, what came back.",
      ),
      {
        type: "list",
        items: [
          '`GET /health` answers `{ "status": "ok" }`.',
          '`GET /convert?celsius=C` answers `{ "celsius": C, "fahrenheit": F }`, where F is `C * 9 / 5 + 32` rounded to one decimal.',
          'A `celsius` that is missing, empty, or not a finite number (for example `abc` or `12abc`) is `400` with `{ "error": "celsius must be a number" }`.',
        ],
      },
    ],
    examples: [
      { input: "GET /convert?celsius=36.6", output: '{ "celsius": 36.6, "fahrenheit": 97.9 }' },
    ],
    starter: {
      "server.js": `const express = require("express");
const app = express();

app.get("/healthz", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/convert", (req, res) => {
  const celsius = parseInt(req.query.celsius);
  if (isNaN(celsius)) {
    return res.json({ error: "celsius must be a number" });
  }
  const fahrenheit = celsius * 9 / 5 + 32;
  res.json({ celsius, fahrenheit });
});
${LISTEN}`,
    },
    visibleChecks: [
      request("GET", "/health", { status: 200, body: { status: "ok" } }),
      request("GET", "/convert?celsius=100", {
        status: 200,
        body: { celsius: 100, fahrenheit: 212 },
      }),
      request("GET", "/convert?celsius=36.6", {
        status: 200,
        body: { celsius: 36.6, fahrenheit: 97.9 },
      }),
      request("GET", "/convert?celsius=abc", {
        status: 400,
        body: { error: "celsius must be a number" },
      }),
      request("GET", "/convert", { status: 400, body: { error: "celsius must be a number" } }),
    ],
    hints: [
      "Four things are wrong. Start with the first failing test, and read what it expected and what it got.",
      "One route has the wrong path. Another throws away the decimals (parseInt), reports an error with the wrong status, and does not round.",
      "Number('36.6') keeps the decimals and Number('12abc') is NaN, which is what you want to reject. Round with Math.round(value * 10) / 10. An error is res.status(400).json(...).",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-6-medium",
    moduleId: "node-6",
    difficulty: "medium",
    title: "Fix the pagination",
    language: "node",
    statement: [
      p(
        "A list of 25 items is shown a page at a time, and the tests say the pages are wrong. Fix `server.js` so `GET /items` follows these rules:",
      ),
      {
        type: "list",
        items: [
          '`page` (default 1) counts from 1, and `size` (default 10) is how many items to a page. Both must be whole numbers of 1 or more, otherwise `400` with `{ "error": "page must be a whole number of 1 or more" }` or the same for `size`. A text such as `2abc`, `1.5` or an empty value is not a whole number.',
          "A `size` over 20 is **brought down to** 20.",
          '`GET /items` answers `{ "page", "size", "total", "pages", "items" }`: the size actually used, the number of items in all, how many pages that makes, and the items of this page. A page past the last one is not an error: its `items` is `[]`.',
        ],
      },
    ],
    examples: [{ input: "GET /items?page=3&size=10", output: "Items 21 to 25, and pages: 3" }],
    starter: {
      "server.js": `const express = require("express");
const app = express();

const items = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: "Item " + (i + 1) }));

app.get("/items", (req, res) => {
  const page = parseInt(req.query.page || "1");
  const size = parseInt(req.query.size || "10");
  if (!(page >= 1)) {
    return res.status(400).json({ error: "page must be a whole number of 1 or more" });
  }
  if (!(size >= 1)) {
    return res.status(400).json({ error: "size must be a whole number of 1 or more" });
  }
  const start = page * size;
  res.json({
    page,
    size,
    total: items.length,
    pages: Math.floor(items.length / size),
    items: items.slice(start, start + size),
  });
});
${LISTEN}`,
    },
    visibleChecks: [
      request("GET", "/items?page=1&size=2", {
        status: 200,
        body: { page: 1, size: 2, total: 25, pages: 13, items: range(1, 2) },
      }),
      request("GET", "/items?page=3&size=10", {
        status: 200,
        body: { page: 3, size: 10, total: 25, pages: 3, items: range(21, 25) },
      }),
      request("GET", "/items?page=4&size=10", {
        status: 200,
        body: { page: 4, size: 10, total: 25, pages: 3, items: [] },
      }),
      request("GET", "/items?page=1&size=50", {
        status: 200,
        body: { page: 1, size: 20, total: 25, pages: 2, items: range(1, 20) },
      }),
      request("GET", "/items?page=0", {
        status: 400,
        body: { error: "page must be a whole number of 1 or more" },
      }),
    ],
    hints: [
      "Four things are wrong, and they all come from three lines: how the numbers are read, where a page starts, and how the pages are counted.",
      "Page 1 starts at the first item, which is index 0. So the start is (page - 1) * size. 25 items in pages of 10 is 3 pages: round up.",
      "parseInt reads '2abc' as 2. Number('2abc') is NaN, and Number.isInteger rejects 1.5. Bring size down with Math.min(size, 20) before you use it for the start, the pages and the answer. An empty text is not a number, though Number('') is 0.",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-6-hard",
    moduleId: "node-6",
    difficulty: "hard",
    title: "A registration form that checks everything",
    language: "node",
    statement: [
      p(
        "Write `POST /register`, so every one of these tests passes. A good validator shows **all** the problems at once.",
      ),
      {
        type: "list",
        items: [
          "The body has `username`, `email`, `age`, and an optional `tags`. Other fields are ignored.",
          "`username`: text of 3 to 15 letters, digits or underscores, after trimming the spaces. Otherwise the message `username must be 3 to 15 letters, digits or underscores`.",
          "`email`: text that, trimmed, is something, an `@`, something, a dot and something (no spaces). Otherwise `email must be a valid email`.",
          '`age`: a whole number from 13 to 120. Text such as `"30"` is not a number. Otherwise `age must be a whole number from 13 to 120`.',
          "`tags` (if given): a list of at most 5 **different** words, none empty. Words are trimmed and lower-cased, and repeats collapse into one. Otherwise `tags must be a list of at most 5 different words`.",
          '**Problems:** if anything above is wrong, answer `400` with `{ "errors": [ ...every message, in the order above ] }`.',
          '**Taken:** a valid request whose username (compared without case) is already registered is `409`, `{ "error": "That username is taken" }`.',
          '**Saved:** answer `201` with `{ "id", "username", "email", "age", "tags" }`: the username trimmed but as typed, the email lower case, the tags cleaned (`[]` when there were none). Ids count from 1, and only saved users use one.',
        ],
      },
    ],
    examples: [
      {
        input: 'username "ab", age 12',
        output: "400, with both the username and the age messages",
      },
    ],
    starter: {
      "server.js": `const express = require("express");
const app = express();
app.use(express.json());

// Write POST /register.
${LISTEN}`,
    },
    visibleChecks: registerChecks("visible"),
    hints: [
      "Collect the messages in an array as you check each field, and only afterwards decide: 400 if the array has anything in it.",
      "Do the cleaning first (trim the text, lower-case the email), then test the clean version. For the tags, build the cleaned list and then compare its length with 5.",
      "Number.isInteger(age) is false for '30' and for 12.5. new Set(list) removes repeats. Check the duplicate username only after the validation passes, and give out an id only when you save.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Test questions */
  {
    id: "node-it-1",
    moduleId: "node-test",
    difficulty: "medium",
    title: "The top student",
    language: "node",
    statement: [
      p("`db.js` is given. `GET /top` answers with the student who has the most marks, as JSON."),
    ],
    examples: [],
    starter: withDb(`${DB_BASE}\n${LISTEN}`),
    visibleChecks: [request("GET", "/top", { status: 200, body: RAVI })],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-it-2",
    moduleId: "node-test",
    difficulty: "medium",
    title: "A secret for signed-in people",
    language: "node",
    statement: [
      p(
        '`auth.js` is given. `GET /secret` answers `{ "secret": "swordfish" }` to a signed-in person (a good `Bearer` token), and `401` with `{ "error": "Please log in" }` to everyone else.',
      ),
    ],
    examples: [],
    starter: withAuth(`${AUTH_BASE}\n${LISTEN}`),
    visibleChecks: [
      request("GET", "/secret", PLEASE_LOG_IN),
      requestWith(bearer({ id: 1 }), "GET", "/secret", {
        status: 200,
        body: { secret: "swordfish" },
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-it-3",
    moduleId: "node-test",
    difficulty: "medium",
    title: "Fix the adder",
    language: "node",
    statement: [
      p(
        '`GET /add?a=2&b=3` should answer `{ "sum": 5 }`. If either is missing, empty, or not a number, answer `400` with `{ "error": "a and b must be numbers" }`. The code you are given has bugs: find them.',
      ),
    ],
    examples: [],
    starter: {
      "server.js": `const express = require("express");
const app = express();

app.get("/add", (req, res) => {
  const a = req.query.a;
  const b = req.query.b;
  res.json({ sum: a + b });
});
${LISTEN}`,
    },
    visibleChecks: [
      request("GET", "/add?a=2&b=3", { status: 200, body: { sum: 5 } }),
      request("GET", "/add?a=2", { status: 400, body: { error: "a and b must be numbers" } }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-it-4",
    moduleId: "node-test",
    difficulty: "medium",
    title: "Remove a student",
    language: "node",
    statement: [
      p(
        '`db.js` is given. `DELETE /students/:id` removes that student: `204` with no body if there was one, otherwise `404` with `{ "error": "Student not found" }`.',
      ),
    ],
    examples: [],
    starter: withDb(`${DB_BASE}\n${LISTEN}`),
    visibleChecks: [
      request("DELETE", "/students/3", { status: 204, body: "" }),
      request("DELETE", "/students/3", NOT_FOUND),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-it-5",
    moduleId: "node-test",
    difficulty: "hard",
    title: "Log in",
    language: "node",
    statement: [
      p(
        '`auth.js` is given. The only user is `asha@school.in`, with the password `learn-node`: make the hash of it with `auth.hashPassword` when the server starts. `POST /login` takes `{ "email", "password" }`. The right pair answers `200` with `{ "token": auth.makeToken({ email }) }`. Anything else is `401` with `{ "error": "Wrong email or password" }`.',
      ),
    ],
    examples: [],
    starter: withAuth(`${AUTH_BASE}\n${LISTEN}`),
    visibleChecks: [
      request(
        "POST",
        "/login",
        { status: 200, body: { token: tokenOf({ email: "asha@school.in" }) } },
        { email: "asha@school.in", password: "learn-node" },
      ),
      request(
        "POST",
        "/login",
        { status: 401, body: { error: "Wrong email or password" } },
        { email: "asha@school.in", password: "nope" },
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-it-6",
    moduleId: "node-test",
    difficulty: "hard",
    title: "The edges of a grade",
    language: "node",
    statement: [
      p(
        '`GET /grade?marks=N` answers `{ "grade": "A" }` for 90 or more, `B` for 75 to 89, `C` for 50 to 74, and `F` below 50. `marks` must be a whole number from 0 to 100: anything else (missing, empty, text, 101, -1, 72.5) is `400` with `{ "error": "marks must be from 0 to 100" }`.',
      ),
    ],
    examples: [],
    starter: server(""),
    visibleChecks: [
      request("GET", "/grade?marks=82", { status: 200, body: { grade: "B" } }),
      request("GET", "/grade?marks=101", {
        status: 400,
        body: { error: "marks must be from 0 to 100" },
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
];

function server(code: string) {
  return { "server.js": code };
}
