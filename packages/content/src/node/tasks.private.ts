import type { TaskPrivate } from "@witness/shared";
import { prints, request } from "../helpers.js";

const server = (code: string) => ({ "server.js": code });

const BASE = `const express = require("express");
const app = express();
`;
const JSON_BASE = `${BASE}app.use(express.json());
`;
const LISTEN = `\napp.listen(3000, () => console.log("Server is running"));\n`;

const NOT_FOUND = (path: string, method = "GET") => ({
  status: 404,
  body: `Cannot ${method} ${path}`,
});

/** Server-only: hidden checks, reference answers and common mistakes for Node and Express Foundation. */
export const nodeTasksPrivate: Record<string, TaskPrivate> = {
  "node-1-easy": {
    hiddenChecks: [
      request("GET", "/nope", NOT_FOUND("/nope")),
      request("POST", "/", NOT_FOUND("/", "POST")),
      prints(["Server is running"], "The server announces itself"),
    ],
    solution: server(
      `${BASE}\napp.get("/", (req, res) => {\n  res.send("Hello, Witness");\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Using app.post, which answers POST only",
      "Sending JSON with res.json, so the text arrives in quotes",
      "Removing the app.listen line",
    ],
  },
  "node-1-medium": {
    hiddenChecks: [
      request("GET", "/lessons", NOT_FOUND("/lessons")),
      request("POST", "/courses", NOT_FOUND("/courses", "POST")),
      request("GET", "/health", { status: 200, body: { status: "ok" } }),
    ],
    solution: server(
      `${BASE}\nconst courses = [\n  { id: 1, title: "HTML" },\n  { id: 2, title: "CSS" },\n  { id: 3, title: "JavaScript" },\n];\n\napp.get("/courses", (req, res) => {\n  res.json(courses);\n});\n\napp.get("/health", (req, res) => {\n  res.json({ status: "ok" });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "res.send(JSON.stringify(...)), which sends text rather than JSON",
      "Forgetting that /health must be an object, not text",
    ],
  },
  "node-1-hard": {
    hiddenChecks: [
      request("POST", "/count/reset", { status: 200, body: { count: 0 } }),
      request("GET", "/count", { status: 200, body: { count: 0 } }),
      request("POST", "/count/increment", { status: 200, body: { count: 1 } }),
      request("GET", "/count?ignored=yes", { status: 200, body: { count: 1 } }),
      request("GET", "/count/increment", NOT_FOUND("/count/increment")),
    ],
    solution: server(
      `${BASE}\nlet count = 0;\n\napp.get("/count", (req, res) => {\n  res.json({ count });\n});\n\napp.post("/count/increment", (req, res) => {\n  count += 1;\n  res.json({ count });\n});\n\napp.post("/count/reset", (req, res) => {\n  count = 0;\n  res.json({ count });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Declaring the count inside the route, so every request starts again at 0",
      "Using const for the count and then trying to change it",
      "Using app.get for increment, so a POST gets a 404",
    ],
  },

  "node-2-easy": {
    hiddenChecks: [
      request("GET", "/hello/Meena", { status: 200, body: { message: "Hello, Meena!" } }),
      request("GET", "/hello", NOT_FOUND("/hello")),
    ],
    solution: server(
      `${BASE}\napp.get("/hello/:name", (req, res) => {\n  res.json({ message: \`Hello, \${req.params.name}!\` });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Reading req.query.name instead of req.params.name",
      "Writing Hello, name! in the string, so it prints the word name",
    ],
  },
  "node-2-medium": {
    hiddenChecks: [
      request("GET", "/add?a=0&b=0", { status: 200, body: { sum: 0 } }),
      request("GET", "/add?a=-5&b=2", { status: 200, body: { sum: -3 } }),
      request("GET", "/add?a=&b=1", { status: 400, body: { error: "a and b must be numbers" } }),
      request("GET", "/add?a=1", { status: 400, body: { error: "a and b must be numbers" } }),
      request("GET", "/add", { status: 400, body: { error: "a and b must be numbers" } }),
    ],
    solution: server(
      `${BASE}\napp.get("/add", (req, res) => {\n  const { a, b } = req.query;\n  const bad = (value) => value === undefined || value === "" || Number.isNaN(Number(value));\n\n  if (bad(a) || bad(b)) {\n    return res.status(400).json({ error: "a and b must be numbers" });\n  }\n  res.json({ sum: Number(a) + Number(b) });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Adding the text values, so 2 + 3 gives 23",
      "if (!a), which refuses a real 0",
      "Not noticing that an empty value converts to 0, so a= is accepted",
    ],
  },
  "node-2-hard": {
    hiddenChecks: [
      request(
        "POST",
        "/students",
        { status: 400, body: { error: "name is required" } },
        { marks: 50 },
      ),
      request(
        "POST",
        "/students",
        { status: 400, body: { error: "name is required" } },
        { name: "", marks: 50 },
      ),
      request(
        "POST",
        "/students",
        { status: 400, body: { error: "name is required" } },
        { name: 5, marks: 50 },
      ),
      request(
        "POST",
        "/students",
        { status: 400, body: { error: "marks must be a number from 0 to 100" } },
        { name: "Zoya", marks: "91" },
      ),
      request(
        "POST",
        "/students",
        { status: 400, body: { error: "marks must be a number from 0 to 100" } },
        { name: "Zoya", marks: 101 },
      ),
      request(
        "POST",
        "/students",
        { status: 400, body: { error: "marks must be a number from 0 to 100" } },
        { name: "Zoya", marks: -1 },
      ),
      request(
        "POST",
        "/students",
        { status: 400, body: { error: "marks must be a number from 0 to 100" } },
        { name: "Zoya" },
      ),
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 3, name: "Zoya", marks: 0 } },
        { name: "Zoya", marks: 0 },
      ),
      request(
        "POST",
        "/students",
        { status: 201, body: { id: 4, name: "Dev", marks: 100 } },
        { name: "Dev", marks: 100 },
      ),
      request("GET", "/students?minMarks=78", {
        status: 200,
        body: [
          { id: 1, name: "Asha", marks: 91 },
          { id: 2, name: "Ravi", marks: 78 },
          { id: 4, name: "Dev", marks: 100 },
        ],
      }),
      request("GET", "/students?minMarks=0", {
        status: 200,
        body: [
          { id: 1, name: "Asha", marks: 91 },
          { id: 2, name: "Ravi", marks: 78 },
          { id: 3, name: "Zoya", marks: 0 },
          { id: 4, name: "Dev", marks: 100 },
        ],
      }),
      request("GET", "/students?minMarks=101", { status: 200, body: [] }),
      request("GET", "/students/3", { status: 200, body: { id: 3, name: "Zoya", marks: 0 } }),
      request("GET", "/students/abc", { status: 404, body: { error: "Student not found" } }),
    ],
    solution: server(
      `${JSON_BASE}\nconst students = [];\n\napp.post("/students", (req, res) => {\n  const { name, marks } = req.body;\n\n  if (typeof name !== "string" || name === "") {\n    return res.status(400).json({ error: "name is required" });\n  }\n  if (typeof marks !== "number" || marks < 0 || marks > 100) {\n    return res.status(400).json({ error: "marks must be a number from 0 to 100" });\n  }\n\n  const student = { id: students.length + 1, name, marks };\n  students.push(student);\n  res.status(201).json(student);\n});\n\napp.get("/students", (req, res) => {\n  const { minMarks } = req.query;\n  if (minMarks === undefined) return res.json(students);\n  res.json(students.filter((student) => student.marks >= Number(minMarks)));\n});\n\napp.get("/students/:id", (req, res) => {\n  const student = students.find((s) => s.id === Number(req.params.id));\n  if (!student) return res.status(404).json({ error: "Student not found" });\n  res.json(student);\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "if (!marks), which refuses a mark of 0",
      "Counting the id before the checks, so a bad request uses one up",
      "Comparing marks > minMarks, which leaves out a student with exactly that many",
      "Forgetting express.json(), so req.body is empty",
      "Comparing text with a number: s.id === req.params.id is never true",
    ],
  },

  "node-3-easy": {
    hiddenChecks: [
      request("GET", "/books/2", { status: 200, body: { id: 2, title: "Godaan" } }),
      request("GET", "/books/3", { status: 200, body: { id: 3, title: "Malgudi Days" } }),
      request("GET", "/books/0", { status: 404, body: { error: "Book not found" } }),
      request("GET", "/books/abc", { status: 404, body: { error: "Book not found" } }),
      request("GET", "/books/1.5", { status: 404, body: { error: "Book not found" } }),
    ],
    solution: server(
      `${BASE}\nconst books = [\n  { id: 1, title: "Wings of Fire" },\n  { id: 2, title: "Godaan" },\n  { id: 3, title: "Malgudi Days" },\n];\n\napp.get("/books/:id", (req, res) => {\n  const book = books.find((b) => b.id === Number(req.params.id));\n  if (!book) {\n    return res.status(404).json({ error: "Book not found" });\n  }\n  res.json(book);\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "b.id === req.params.id: a number never equals text, so every book is 'not found'",
      "Forgetting return, so the book is sent after the 404",
      "Sending the 404 as text instead of the error object",
    ],
  },
  "node-3-medium": {
    hiddenChecks: [
      request("POST", "/ok", { status: 404, body: { error: "Route not found" } }),
      request("GET", "/slow", { status: 500, body: { error: "Too slow" } }),
      request("GET", "/a/b/c", { status: 404, body: { error: "Route not found" } }),
      request("GET", "/ok", { status: 200, body: { ok: true } }),
      request("GET", "/boom", { status: 500, body: { error: "Something broke" } }),
    ],
    solution: server(
      `${BASE}\napp.get("/ok", (req, res) => res.json({ ok: true }));\n\napp.get("/boom", () => {\n  throw new Error("Something broke");\n});\n\napp.get("/slow", async () => {\n  await new Promise((resolve) => setTimeout(resolve, 10));\n  throw new Error("Too slow");\n});\n\napp.use((req, res) => {\n  res.status(404).json({ error: "Route not found" });\n});\n\napp.use((err, req, res, next) => {\n  res.status(500).json({ error: err.message });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Putting the 404 handler above the routes, so every path says Route not found",
      "Writing the error handler with three parameters, so Express doesn't treat it as one",
      "Putting the 404 handler after the error handler",
    ],
  },
  "node-3-hard": {
    hiddenChecks: [
      request("POST", "/accounts", { status: 400, body: { error: "owner is required" } }, {}),
      request(
        "POST",
        "/accounts",
        { status: 400, body: { error: "owner is required" } },
        { owner: "" },
      ),
      request(
        "POST",
        "/accounts",
        { status: 201, body: { id: 2, owner: "Ravi", balance: 0 } },
        { owner: "Ravi" },
      ),
      request(
        "POST",
        "/accounts/2/deposit",
        { status: 400, body: { error: "amount must be a positive number" } },
        { amount: "100" },
      ),
      request(
        "POST",
        "/accounts/2/deposit",
        { status: 400, body: { error: "amount must be a positive number" } },
        { amount: 0 },
      ),
      request(
        "POST",
        "/accounts/2/withdraw",
        { status: 400, body: { error: "amount must be a positive number" } },
        {},
      ),
      request(
        "POST",
        "/accounts/2/deposit",
        { status: 200, body: { id: 2, owner: "Ravi", balance: 0.5 } },
        { amount: 0.5 },
      ),
      request(
        "POST",
        "/accounts/1/withdraw",
        { status: 200, body: { id: 1, owner: "Asha", balance: 0 } },
        { amount: 300 },
      ),
      request(
        "POST",
        "/accounts/1/withdraw",
        { status: 409, body: { error: "insufficient funds" } },
        { amount: 1 },
      ),
      request("GET", "/accounts/abc", { status: 404, body: { error: "Account not found" } }),
      request("GET", "/accounts/2", { status: 200, body: { id: 2, owner: "Ravi", balance: 0.5 } }),
      request(
        "POST",
        "/accounts/9/withdraw",
        { status: 404, body: { error: "Account not found" } },
        { amount: 5 },
      ),
    ],
    solution: server(
      `${JSON_BASE}\nconst accounts = [];\n\nfunction find(req, res) {\n  const account = accounts.find((a) => a.id === Number(req.params.id));\n  if (!account) res.status(404).json({ error: "Account not found" });\n  return account;\n}\n\nfunction validAmount(res, amount) {\n  const ok = typeof amount === "number" && amount > 0;\n  if (!ok) res.status(400).json({ error: "amount must be a positive number" });\n  return ok;\n}\n\napp.post("/accounts", (req, res) => {\n  const { owner } = req.body;\n  if (typeof owner !== "string" || owner === "") {\n    return res.status(400).json({ error: "owner is required" });\n  }\n  const account = { id: accounts.length + 1, owner, balance: 0 };\n  accounts.push(account);\n  res.status(201).json(account);\n});\n\napp.get("/accounts/:id", (req, res) => {\n  const account = find(req, res);\n  if (account) res.json(account);\n});\n\napp.post("/accounts/:id/deposit", (req, res) => {\n  const account = find(req, res);\n  if (!account || !validAmount(res, req.body.amount)) return;\n  account.balance += req.body.amount;\n  res.json(account);\n});\n\napp.post("/accounts/:id/withdraw", (req, res) => {\n  const account = find(req, res);\n  if (!account || !validAmount(res, req.body.amount)) return;\n  if (req.body.amount > account.balance) {\n    return res.status(409).json({ error: "insufficient funds" });\n  }\n  account.balance -= req.body.amount;\n  res.json(account);\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "balance <= amount, which refuses withdrawing the exact balance",
      "Changing the balance before checking it, so a refused withdrawal still takes the money",
      "if (!amount), which lets a text amount like '100' through and joins instead of adding",
      "Counting the id before checking the owner",
    ],
  },

  "node-ft-1": {
    hiddenChecks: [
      request("GET", "/pong", NOT_FOUND("/pong")),
      request("POST", "/ping", NOT_FOUND("/ping", "POST")),
    ],
    solution: server(
      `${BASE}\napp.get("/ping", (req, res) => {\n  res.json({ pong: true });\n});\n${LISTEN}`,
    ),
    commonMistakes: ["res.send('{ pong: true }'), which is text and not JSON"],
  },
  "node-ft-2": {
    hiddenChecks: [
      request("GET", "/double/0", { status: 200, body: { result: 0 } }),
      request("GET", "/double/-4", { status: 200, body: { result: -8 } }),
      request("GET", "/double/2.5", { status: 200, body: { result: 5 } }),
    ],
    solution: server(
      `${BASE}\napp.get("/double/:n", (req, res) => {\n  const n = Number(req.params.n);\n  if (Number.isNaN(n)) {\n    return res.status(400).json({ error: "n must be a number" });\n  }\n  res.json({ result: n * 2 });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "if (!n), which refuses 0",
      "Forgetting to convert, so '21' * 2 happens to work but the check does not",
    ],
  },
  "node-ft-3": {
    hiddenChecks: [
      request("GET", "/users/1", { status: 200, body: { id: 1, name: "Asha" } }),
      request("GET", "/users/0", { status: 404, body: { error: "User not found" } }),
      request("GET", "/users/abc", { status: 404, body: { error: "User not found" } }),
    ],
    solution: server(
      `${BASE}\nconst users = [\n  { id: 1, name: "Asha" },\n  { id: 2, name: "Ravi" },\n];\n\napp.get("/users/:id", (req, res) => {\n  const user = users.find((u) => u.id === Number(req.params.id));\n  if (!user) return res.status(404).json({ error: "User not found" });\n  res.json(user);\n});\n${LISTEN}`,
    ),
    commonMistakes: ["Comparing the number id with the text from the path"],
  },
  "node-ft-4": {
    hiddenChecks: [
      request("POST", "/zone", NOT_FOUND("/zone", "POST")),
      request("GET", "/zone", { status: 200, body: { zone: "Asia/Kolkata", offset: "+05:30" } }),
    ],
    solution: server(
      `${BASE}\napp.get("/", (req, res) => res.send("Time service"));\n\napp.get("/zone", (req, res) => {\n  res.json({ zone: "Asia/Kolkata", offset: "+05:30" });\n});\n${LISTEN}`,
    ),
    commonMistakes: ["Adding your own catch-all, so the 404 is no longer Express's own"],
  },
  "node-ft-5": {
    hiddenChecks: [
      request("POST", "/notes", { status: 201, body: { id: 2, text: "Tea" } }, { text: "Tea" }),
      request("POST", "/notes", { status: 400, body: { error: "text is required" } }, {}),
      request("POST", "/notes", { status: 201, body: { id: 3, text: "Rice" } }, { text: "Rice" }),
      request("GET", "/notes", {
        status: 200,
        body: [
          { id: 1, text: "Buy milk" },
          { id: 2, text: "Tea" },
          { id: 3, text: "Rice" },
        ],
      }),
    ],
    solution: server(
      `${JSON_BASE}\nconst notes = [];\n\napp.post("/notes", (req, res) => {\n  const { text } = req.body;\n  if (typeof text !== "string" || text === "") {\n    return res.status(400).json({ error: "text is required" });\n  }\n  const note = { id: notes.length + 1, text };\n  notes.push(note);\n  res.status(201).json(note);\n});\n\napp.get("/notes", (req, res) => res.json(notes));\n${LISTEN}`,
    ),
    commonMistakes: [
      "Forgetting express.json(), so req.body is undefined and the route throws",
      "Using up an id on a request that was refused",
    ],
  },
  "node-ft-6": {
    hiddenChecks: [
      request("POST", "/signup", { status: 400, body: { error: "invalid email" } }, { age: 30 }),
      request(
        "POST",
        "/signup",
        { status: 400, body: { error: "invalid email" } },
        { email: "nope", age: 5 },
      ),
      request(
        "POST",
        "/signup",
        { status: 400, body: { error: "must be 18 or older" } },
        { email: "a@x.in", age: "20" },
      ),
      request(
        "POST",
        "/signup",
        { status: 400, body: { error: "must be 18 or older" } },
        { email: "a@x.in" },
      ),
      request(
        "POST",
        "/signup",
        { status: 201, body: { email: "b@x.in" } },
        { email: "b@x.in", age: 18 },
      ),
    ],
    solution: server(
      `${JSON_BASE}\napp.post("/signup", (req, res) => {\n  const { email, age } = req.body;\n\n  if (typeof email !== "string" || !email.includes("@")) {\n    return res.status(400).json({ error: "invalid email" });\n  }\n  if (typeof age !== "number" || age < 18) {\n    return res.status(400).json({ error: "must be 18 or older" });\n  }\n  res.status(201).json({ email });\n});\n${LISTEN}`,
    ),
    commonMistakes: [
      "Calling email.includes when email is missing, which throws instead of answering 400",
      "age <= 18, which refuses an 18-year-old",
      "Checking the age before the email",
    ],
  },
};
