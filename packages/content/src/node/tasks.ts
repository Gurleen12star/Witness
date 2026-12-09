import type { Task } from "@witness/shared";
import { p, request } from "../helpers.js";

const server = (code: string) => ({ "server.js": code });

const BASE = `const express = require("express");
const app = express();
`;
const JSON_BASE = `${BASE}app.use(express.json());
`;
const LISTEN = `\napp.listen(3000, () => console.log("Server is running"));\n`;

/** Node.js and Express Foundation: your first server, handling input, errors. */
export const nodeTasks: Task[] = [
  /* ------------------------------------------------------- Module 1: your first server */
  {
    id: "node-1-easy",
    moduleId: "node-1",
    difficulty: "easy",
    title: "Say hello",
    language: "node",
    statement: [
      p(
        "Make the server answer `GET /` with the text `Hello, Witness`. Keep the `app.listen` line at the bottom.",
      ),
    ],
    examples: [{ input: "GET /", output: "200, Hello, Witness" }],
    starter: server(`${BASE}\n// Your route goes here.\n${LISTEN}`),
    visibleChecks: [request("GET", "/", { status: 200, body: "Hello, Witness" })],
    hints: [
      "A route has a method, a path and a function. For a page you would open in a browser, the method is get.",
      "The function receives req and res. Use res to send the text back.",
      'app.get with the path "/" and an arrow function that calls res.send with the text.',
    ],
    flowchartRequired: false,
  },
  {
    id: "node-1-medium",
    moduleId: "node-1",
    difficulty: "medium",
    title: "A small courses API",
    language: "node",
    statement: [
      p(
        'Add two routes. `GET /courses` answers with this array as JSON: `[{ "id": 1, "title": "HTML" }, { "id": 2, "title": "CSS" }, { "id": 3, "title": "JavaScript" }]`.',
      ),
      p('`GET /health` answers with the JSON `{ "status": "ok" }`.'),
    ],
    examples: [{ input: "GET /health", output: '200, { "status": "ok" }' }],
    starter: server(`${BASE}\n// Your routes go here.\n${LISTEN}`),
    visibleChecks: [
      request("GET", "/courses", {
        status: 200,
        body: [
          { id: 1, title: "HTML" },
          { id: 2, title: "CSS" },
          { id: 3, title: "JavaScript" },
        ],
      }),
      request("GET", "/health", { status: 200, body: { status: "ok" } }),
    ],
    hints: [
      "Keep the courses in an array, and send it back as JSON, not as plain text.",
      "res.json takes any object or array and sends it with the right headers.",
      "Two app.get routes. The first calls res.json with the array of courses, and the second with an object that has a status key set to the text ok.",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-1-hard",
    moduleId: "node-1",
    difficulty: "hard",
    title: "A visit counter",
    language: "node",
    statement: [
      p(
        'Keep a count that starts at 0, in a variable. `GET /count` answers `{ "count": N }` with the current count. `POST /count/increment` adds one and answers with the new count in the same shape. `POST /count/reset` sets it back to 0 and answers `{ "count": 0 }`.',
      ),
      p(
        "The checks run in order against **one running server**, so the count carries over from one request to the next.",
      ),
    ],
    examples: [{ input: "GET /count, then POST /count/increment twice", output: "0, then 2" }],
    starter: server(`${BASE}\n// Keep the count here, and write your three routes.\n${LISTEN}`),
    visibleChecks: [
      request("GET", "/count", { status: 200, body: { count: 0 } }),
      request("POST", "/count/increment", { status: 200, body: { count: 1 } }),
      request("POST", "/count/increment", { status: 200, body: { count: 2 } }),
      request("GET", "/count", { status: 200, body: { count: 2 } }),
    ],
    hints: [
      "The count has to live outside the route functions, or it would start again for every request.",
      "Use let for the variable, so you can change it. Increment adds one and then sends the new value.",
      "A let variable set to 0 above the routes. GET sends it, the increment route adds one and sends it, and the reset route sets it to 0 and sends it.",
    ],
    flowchartRequired: false,
  },

  /* ----------------------------------------------------------- Module 2: handling input */
  {
    id: "node-2-easy",
    moduleId: "node-2",
    difficulty: "easy",
    title: "Greet by name",
    language: "node",
    statement: [
      p(
        '`GET /hello/:name` answers with the JSON `{ "message": "Hello, NAME!" }`, where NAME is the part of the path after `/hello/`.',
      ),
    ],
    examples: [{ input: "GET /hello/Asha", output: '{ "message": "Hello, Asha!" }' }],
    starter: server(`${BASE}\n// Your route goes here.\n${LISTEN}`),
    visibleChecks: [
      request("GET", "/hello/Asha", { status: 200, body: { message: "Hello, Asha!" } }),
      request("GET", "/hello/Ravi", { status: 200, body: { message: "Hello, Ravi!" } }),
    ],
    hints: [
      "A colon in the path makes that part change. Express hands you what was asked for in req.params.",
      "The parameter is named in the path, so it is req.params followed by that name.",
      'app.get with the path "/hello/:name", and res.json of an object whose message is a template string using req.params.name.',
    ],
    flowchartRequired: false,
  },
  {
    id: "node-2-medium",
    moduleId: "node-2",
    difficulty: "medium",
    title: "Add two numbers",
    language: "node",
    statement: [
      p(
        '`GET /add?a=2&b=3` answers `{ "sum": 5 }`. If `a` or `b` is missing, empty, or not a number, answer status `400` with `{ "error": "a and b must be numbers" }`.',
      ),
    ],
    examples: [
      { input: "GET /add?a=2&b=3", output: '{ "sum": 5 }' },
      { input: "GET /add?a=x&b=1", output: '400, { "error": "a and b must be numbers" }' },
    ],
    starter: server(`${BASE}\n// Your route goes here.\n${LISTEN}`),
    visibleChecks: [
      request("GET", "/add?a=2&b=3", { status: 200, body: { sum: 5 } }),
      request("GET", "/add?a=10.5&b=0.5", { status: 200, body: { sum: 11 } }),
      request("GET", "/add?a=x&b=1", { status: 400, body: { error: "a and b must be numbers" } }),
    ],
    hints: [
      "Query values arrive as text, so '2' + '3' would join them. Turn them into numbers first.",
      "A value that was never sent is undefined, and an empty value becomes 0 if you convert it, so check for those before you convert.",
      "Read a and b from req.query. If either is missing or empty, or the converted number is NaN, send the 400. Otherwise send the sum.",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-2-hard",
    moduleId: "node-2",
    difficulty: "hard",
    title: "A students API",
    language: "node",
    statement: [
      p(
        '`POST /students` takes a JSON body `{ "name": "Asha", "marks": 91 }`, adds the student with the next id (1, 2, 3, ...) and answers `201` with `{ "id": 1, "name": "Asha", "marks": 91 }`.',
      ),
      p(
        'A name must be a non-empty text, otherwise answer `400` with `{ "error": "name is required" }`. Marks must be a **number** from 0 to 100 (0 and 100 are fine), otherwise `400` with `{ "error": "marks must be a number from 0 to 100" }`. A bad request adds nothing and uses up no id.',
      ),
      p(
        '`GET /students` lists everyone, in the order added. With `?minMarks=80` it lists only students with **at least** that many marks. `GET /students/:id` answers with one student, or `404` with `{ "error": "Student not found" }`.',
      ),
    ],
    examples: [
      {
        input: "POST /students with name Asha, marks 91",
        output: '201, { "id": 1, "name": "Asha", "marks": 91 }',
      },
    ],
    starter: server(`${JSON_BASE}\n// Keep the students here, and write your routes.\n${LISTEN}`),
    visibleChecks: [
      request("GET", "/students", { status: 200, body: [] }),
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 1, name: "Asha", marks: 91 } },
        { name: "Asha", marks: 91 },
      ),
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 2, name: "Ravi", marks: 78 } },
        { name: "Ravi", marks: 78 },
      ),
      request("GET", "/students", {
        status: 200,
        body: [
          { id: 1, name: "Asha", marks: 91 },
          { id: 2, name: "Ravi", marks: 78 },
        ],
      }),
      request("GET", "/students?minMarks=80", {
        status: 200,
        body: [{ id: 1, name: "Asha", marks: 91 }],
      }),
      request("GET", "/students/2", { status: 200, body: { id: 2, name: "Ravi", marks: 78 } }),
      request("GET", "/students/9", { status: 404, body: { error: "Student not found" } }),
    ],
    hints: [
      "Keep the students in an array, and work out the next id from how many there are, only once the body has passed its checks.",
      "Check the name and the marks first, and return a 400 as soon as one is wrong. Use typeof for the marks, because 0 is a real mark but counts as false.",
      "After the checks, build the student, push it, and send 201. For the list, filter by marks >= Number(req.query.minMarks) only when minMarks was given.",
    ],
    flowchartRequired: false,
  },

  /* ----------------------------------------------------------------- Module 3: errors */
  {
    id: "node-3-easy",
    moduleId: "node-3",
    difficulty: "easy",
    title: "Find a book, or say it isn't there",
    language: "node",
    statement: [
      p(
        '`GET /books/:id` answers with the book that has that id, as JSON. If there is no such book, answer status `404` with `{ "error": "Book not found" }`.',
      ),
    ],
    examples: [{ input: "GET /books/99", output: '404, { "error": "Book not found" }' }],
    starter: server(
      `${BASE}\nconst books = [\n  { id: 1, title: "Wings of Fire" },\n  { id: 2, title: "Godaan" },\n  { id: 3, title: "Malgudi Days" },\n];\n\n// Your route goes here.\n${LISTEN}`,
    ),
    visibleChecks: [
      request("GET", "/books/1", { status: 200, body: { id: 1, title: "Wings of Fire" } }),
      request("GET", "/books/99", { status: 404, body: { error: "Book not found" } }),
    ],
    hints: [
      "The id in the path is text, and the ids in the array are numbers. They must be the same kind to match.",
      "find gives back undefined when nothing matches. That is your cue for the 404.",
      "Convert the id with Number, use find to look for it, and if the result is missing, return a 404 response. Otherwise send the book.",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-3-medium",
    moduleId: "node-3",
    difficulty: "medium",
    title: "Catch every error",
    language: "node",
    statement: [
      p(
        'The routes are written for you. Add the two handlers they need, in the right place. A request to a path with no route answers `404` with `{ "error": "Route not found" }`. A route that throws or fails answers `500` with `{ "error": MESSAGE }`, where MESSAGE is the error\'s own message.',
      ),
    ],
    examples: [
      { input: "GET /nowhere", output: '404, { "error": "Route not found" }' },
      { input: "GET /boom", output: '500, { "error": "Something broke" }' },
    ],
    starter: server(
      `${BASE}\napp.get("/ok", (req, res) => res.json({ ok: true }));\n\napp.get("/boom", () => {\n  throw new Error("Something broke");\n});\n\napp.get("/slow", async () => {\n  await new Promise((resolve) => setTimeout(resolve, 10));\n  throw new Error("Too slow");\n});\n\n// Add your two handlers below the routes.\n${LISTEN}`,
    ),
    visibleChecks: [
      request("GET", "/ok", { status: 200, body: { ok: true } }),
      request("GET", "/boom", { status: 500, body: { error: "Something broke" } }),
      request("GET", "/nowhere", { status: 404, body: { error: "Route not found" } }),
    ],
    hints: [
      "Order matters: Express tries things from the top down, so catch-alls go after the routes.",
      "One handler has two parameters, and runs only if nothing answered. The other is the special one with four parameters.",
      "First app.use with (req, res) sending the 404. Then app.use with (err, req, res, next) sending 500 and the err.message. Both go below all routes.",
    ],
    flowchartRequired: false,
  },
  {
    id: "node-3-hard",
    moduleId: "node-3",
    difficulty: "hard",
    title: "A careful bank",
    language: "node",
    statement: [
      p(
        '`POST /accounts` with `{ "owner": "Asha" }` creates an account with the next id (1, 2, ...) and a balance of 0, and answers `201` with `{ "id": 1, "owner": "Asha", "balance": 0 }`. A missing or empty owner is a `400` with `{ "error": "owner is required" }`, and uses up no id.',
      ),
      p(
        '`GET /accounts/:id` answers with the account. `POST /accounts/:id/deposit` and `POST /accounts/:id/withdraw` take `{ "amount": 500 }` and answer with the updated account. In all three, an unknown account is `404` with `{ "error": "Account not found" }`.',
      ),
      p(
        'The amount must be a number above 0, otherwise `400` with `{ "error": "amount must be a positive number" }`. A withdrawal of more than the balance is `409` with `{ "error": "insufficient funds" }`, and changes nothing. Withdrawing the exact balance is allowed.',
      ),
    ],
    examples: [
      { input: "Deposit 500, withdraw 1000", output: '409, { "error": "insufficient funds" }' },
    ],
    starter: server(`${JSON_BASE}\n// Keep the accounts here, and write your routes.\n${LISTEN}`),
    visibleChecks: [
      request(
        "POST",
        "/accounts",
        { status: 201, body: { id: 1, owner: "Asha", balance: 0 } },
        { owner: "Asha" },
      ),
      request(
        "POST",
        "/accounts/1/deposit",
        { status: 200, body: { id: 1, owner: "Asha", balance: 500 } },
        { amount: 500 },
      ),
      request(
        "POST",
        "/accounts/1/withdraw",
        { status: 200, body: { id: 1, owner: "Asha", balance: 300 } },
        { amount: 200 },
      ),
      request(
        "POST",
        "/accounts/1/withdraw",
        { status: 409, body: { error: "insufficient funds" } },
        { amount: 1000 },
      ),
      request("GET", "/accounts/1", { status: 200, body: { id: 1, owner: "Asha", balance: 300 } }),
      request(
        "POST",
        "/accounts/9/deposit",
        { status: 404, body: { error: "Account not found" } },
        { amount: 10 },
      ),
      request(
        "POST",
        "/accounts/1/deposit",
        { status: 400, body: { error: "amount must be a positive number" } },
        { amount: -5 },
      ),
    ],
    hints: [
      "Look the account up first. If it is missing, that is a 404 before anything else is checked.",
      "Check the amount next, with typeof, because a text amount would join instead of adding. Only then look at the balance.",
      "Write a small function that finds the account and sends the 404 itself. Deposit adds the amount, withdraw first compares it with the balance and answers 409 if it is bigger.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Test questions */
  {
    id: "node-ft-1",
    moduleId: "node-test",
    difficulty: "easy",
    title: "A ping route",
    language: "node",
    statement: [p('`GET /ping` answers with the JSON `{ "pong": true }`.')],
    examples: [],
    starter: server(""),
    visibleChecks: [request("GET", "/ping", { status: 200, body: { pong: true } })],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-ft-2",
    moduleId: "node-test",
    difficulty: "medium",
    title: "Double a number",
    language: "node",
    statement: [
      p(
        '`GET /double/:n` answers `{ "result": N * 2 }`. If `n` is not a number, answer `400` with `{ "error": "n must be a number" }`.',
      ),
    ],
    examples: [],
    starter: server(""),
    visibleChecks: [
      request("GET", "/double/21", { status: 200, body: { result: 42 } }),
      request("GET", "/double/abc", { status: 400, body: { error: "n must be a number" } }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-ft-3",
    moduleId: "node-test",
    difficulty: "medium",
    title: "Find a user",
    language: "node",
    statement: [
      p(
        '`GET /users/:id` answers with the user, from the array `[{ id: 1, name: "Asha" }, { id: 2, name: "Ravi" }]`, or `404` with `{ "error": "User not found" }`.',
      ),
    ],
    examples: [],
    starter: server(""),
    visibleChecks: [
      request("GET", "/users/2", { status: 200, body: { id: 2, name: "Ravi" } }),
      request("GET", "/users/7", { status: 404, body: { error: "User not found" } }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-ft-4",
    moduleId: "node-test",
    difficulty: "easy",
    title: "Two routes and a 404",
    language: "node",
    statement: [
      p(
        '`GET /zone` answers with the JSON `{ "zone": "Asia/Kolkata", "offset": "+05:30" }`. `GET /` answers with the text `Time service`. Any other path is left to Express, which answers `404`.',
      ),
    ],
    examples: [],
    starter: server(""),
    visibleChecks: [
      request("GET", "/zone", { status: 200, body: { zone: "Asia/Kolkata", offset: "+05:30" } }),
      request("GET", "/", { status: 200, body: "Time service" }),
      request("GET", "/other", { status: 404, body: "Cannot GET /other" }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-ft-5",
    moduleId: "node-test",
    difficulty: "medium",
    title: "Keep notes",
    language: "node",
    statement: [
      p(
        '`POST /notes` takes `{ "text": "..." }`, stores it with the next id (1, 2, ...) and answers `201` with `{ "id": 1, "text": "..." }`. A missing or empty text is `400` with `{ "error": "text is required" }`. `GET /notes` lists all notes in order.',
      ),
    ],
    examples: [],
    starter: server(""),
    visibleChecks: [
      request(
        "POST",
        "/notes",
        { status: 201, body: { id: 1, text: "Buy milk" } },
        { text: "Buy milk" },
      ),
      request("POST", "/notes", { status: 400, body: { error: "text is required" } }, { text: "" }),
      request("GET", "/notes", { status: 200, body: [{ id: 1, text: "Buy milk" }] }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "node-ft-6",
    moduleId: "node-test",
    difficulty: "hard",
    title: "Validate a signup",
    language: "node",
    statement: [
      p(
        '`POST /signup` takes `{ "email": "...", "age": 20 }`. An email without an `@` is `400` with `{ "error": "invalid email" }`. An age that is not a number, or is under 18, is `400` with `{ "error": "must be 18 or older" }` (check the email first). Otherwise answer `201` with `{ "email": "..." }`.',
      ),
    ],
    examples: [],
    starter: server(""),
    visibleChecks: [
      request(
        "POST",
        "/signup",
        { status: 201, body: { email: "a@x.in" } },
        { email: "a@x.in", age: 20 },
      ),
      request(
        "POST",
        "/signup",
        { status: 400, body: { error: "invalid email" } },
        { email: "nope", age: 20 },
      ),
      request(
        "POST",
        "/signup",
        { status: 400, body: { error: "must be 18 or older" } },
        { email: "a@x.in", age: 17 },
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
];
