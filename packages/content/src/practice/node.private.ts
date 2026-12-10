import type { TaskPrivate } from "@witness/shared";
import { practiceId, routeSecret, type RouteSecret } from "./build.js";
import { COURSES_DATA, ITEMS_DATA, STUDENTS_DATA, TODOS_DATA } from "./node.js";

/**
 * The hidden requests run after the visible ones, against the same running app, so a problem
 * that saves things sees what the visible requests saved.
 */
const secrets: Record<string, RouteSecret> = {
  ping: {
    hidden: [["GET", "/ping", { status: 200, body: { pong: true } }]],
    routes: 'app.get("/ping", (req, res) => {\n  res.json({ pong: true });\n});\n',
    mistakes: ['res.send("pong"), which sends text instead of the JSON object'],
  },
  greet: {
    hidden: [
      ["GET", "/greet?name=Ravi%20Kumar", { status: 200, body: { message: "Hello, Ravi Kumar" } }],
    ],
    routes:
      'app.get("/greet", (req, res) => {\n  const name = req.query.name ?? "guest";\n  res.json({ message: `Hello, ${name}` });\n});\n',
    mistakes: ["Reading the name from req.params instead of req.query"],
  },
  add: {
    hidden: [
      ["GET", "/add?a=-4&b=10", { status: 200, body: { sum: 6 } }],
      ["GET", "/add?a=1.5&b=2.25", { status: 200, body: { sum: 3.75 } }],
      ["GET", "/add?a=x&b=1", { status: 400, body: { error: "a and b must be numbers" } }],
      ["GET", "/add", { status: 400, body: { error: "a and b must be numbers" } }],
    ],
    routes:
      'app.get("/add", (req, res) => {\n  const a = Number(req.query.a);\n  const b = Number(req.query.b);\n  if (req.query.a === undefined || req.query.b === undefined || Number.isNaN(a) || Number.isNaN(b)) {\n    return res.status(400).json({ error: "a and b must be numbers" });\n  }\n  res.json({ sum: a + b });\n});\n',
    mistakes: ['Adding the text values, so 2 and 3 make "23"'],
  },
  "course-by-id": {
    hidden: [
      ["GET", "/courses/1", { status: 200, body: { id: 1, title: "HTML", level: "beginner" } }],
      ["GET", "/courses/4", { status: 200, body: { id: 4, title: "Node.js", level: "advanced" } }],
      ["GET", "/courses/abc", { status: 404, body: { error: "Course not found" } }],
    ],
    routes: `${COURSES_DATA}\n\napp.get("/courses/:id", (req, res) => {\n  const course = courses.find((c) => c.id === Number(req.params.id));\n  if (!course) return res.status(404).json({ error: "Course not found" });\n  res.json(course);\n});\n`,
    mistakes: ['Comparing c.id with the text "2" using ===, which is never true'],
  },
  "filter-level": {
    hidden: [
      [
        "GET",
        "/courses",
        {
          status: 200,
          body: [
            { id: 1, title: "HTML", level: "beginner" },
            { id: 2, title: "React", level: "intermediate" },
            { id: 3, title: "CSS", level: "beginner" },
            { id: 4, title: "Node.js", level: "advanced" },
          ],
        },
      ],
      [
        "GET",
        "/courses?level=advanced",
        { status: 200, body: [{ id: 4, title: "Node.js", level: "advanced" }] },
      ],
      ["GET", "/courses?level=expert", { status: 200, body: [] }],
    ],
    routes: `${COURSES_DATA}\n\napp.get("/courses", (req, res) => {\n  const { level } = req.query;\n  res.json(level === undefined ? courses : courses.filter((c) => c.level === level));\n});\n`,
    mistakes: ["Answering an empty list when no level is given"],
  },
  "create-note": {
    hidden: [
      [
        "POST",
        "/notes",
        { status: 201, body: { id: 2, text: "Call Ravi" } },
        { text: "Call Ravi" },
      ],
      ["POST", "/notes", { status: 400, body: { error: "text is required" } }, { text: "" }],
      ["POST", "/notes", { status: 201, body: { id: 3, text: "Pay fees" } }, { text: "Pay fees" }],
    ],
    routes:
      'const notes = [];\n\napp.post("/notes", (req, res) => {\n  const { text } = req.body;\n  if (!text) return res.status(400).json({ error: "text is required" });\n  const note = { id: notes.length + 1, text };\n  notes.push(note);\n  res.status(201).json(note);\n});\n',
    mistakes: ["Answering 200 instead of 201 for something new", "Saving a note with empty text"],
  },
  "toggle-todo": {
    hidden: [
      [
        "PATCH",
        "/todos/2",
        { status: 200, body: { id: 2, text: "Push to GitHub", done: false } },
        { done: false },
      ],
      [
        "PATCH",
        "/todos/1",
        { status: 200, body: { id: 1, text: "Revise joins", done: false } },
        { done: false },
      ],
    ],
    routes: `${TODOS_DATA}\n\napp.patch("/todos/:id", (req, res) => {\n  const todo = todos.find((t) => t.id === Number(req.params.id));\n  if (!todo) return res.status(404).json({ error: "Todo not found" });\n  todo.done = req.body.done;\n  res.json(todo);\n});\n`,
    mistakes: ["Always setting done to true instead of the value sent"],
  },
  "delete-todo": {
    hidden: [
      [
        "GET",
        "/todos",
        {
          status: 200,
          body: [
            { id: 1, text: "Revise joins", done: false },
            { id: 3, text: "Read about JWT", done: false },
          ],
        },
      ],
      ["DELETE", "/todos/2", { status: 404, body: { error: "Todo not found" } }],
      ["DELETE", "/todos/3", { status: 200, body: { deleted: 3 } }],
    ],
    routes: `${TODOS_DATA}\n\napp.get("/todos", (req, res) => {\n  res.json(todos);\n});\n\napp.delete("/todos/:id", (req, res) => {\n  const id = Number(req.params.id);\n  const at = todos.findIndex((t) => t.id === id);\n  if (at < 0) return res.status(404).json({ error: "Todo not found" });\n  todos.splice(at, 1);\n  res.json({ deleted: id });\n});\n`,
    mistakes: ["Using filter into a new variable, so the list never changes"],
  },
  "word-count": {
    hidden: [
      ["POST", "/count", { status: 200, body: { words: 1 } }, { text: "Namaste" }],
      ["POST", "/count", { status: 200, body: { words: 0 } }, { text: "" }],
      ["POST", "/count", { status: 200, body: { words: 4 } }, { text: " code  run   fix repeat " }],
    ],
    routes:
      'app.post("/count", (req, res) => {\n  const text = (req.body.text ?? "").trim();\n  res.json({ words: text === "" ? 0 : text.split(/\\s+/).length });\n});\n',
    mistakes: ['split(" "), which counts the gaps between double spaces as words'],
  },
  paginate: {
    hidden: [
      ["GET", "/items?page=3&limit=3", { status: 200, body: ["cup"] }],
      ["GET", "/items?page=9&limit=3", { status: 200, body: [] }],
      ["GET", "/items?limit=5", { status: 200, body: ["pen", "book", "bag", "lamp", "mug"] }],
    ],
    routes: `${ITEMS_DATA}\n\napp.get("/items", (req, res) => {\n  const page = Number(req.query.page ?? 1);\n  const limit = Number(req.query.limit ?? 3);\n  const start = (page - 1) * limit;\n  res.json(items.slice(start, start + limit));\n});\n`,
    mistakes: ["Starting page 1 at position limit, skipping the first page"],
  },
  "sort-students": {
    hidden: [
      [
        "GET",
        "/students",
        {
          status: 200,
          body: [
            { id: 1, name: "Asha", marks: 91 },
            { id: 2, name: "Ravi", marks: 78 },
            { id: 3, name: "Meena", marks: 85 },
            { id: 4, name: "Karan", marks: 62 },
          ],
        },
      ],
    ],
    routes: `${STUDENTS_DATA}\n\napp.get("/students", (req, res) => {\n  if (req.query.sort === "marks") return res.json([...students].sort((a, b) => b.marks - a.marks));\n  res.json(students);\n});\n`,
    mistakes: ["Sorting students itself, so the id order is lost for later requests"],
  },
  stats: {
    hidden: [["GET", "/stats", { status: 200, body: { count: 4, average: 79, highest: 91 } }]],
    routes: `${STUDENTS_DATA}\n\napp.get("/stats", (req, res) => {\n  const marks = students.map((s) => s.marks);\n  const total = marks.reduce((sum, m) => sum + m, 0);\n  res.json({ count: marks.length, average: Math.round(total / marks.length), highest: Math.max(...marks) });\n});\n`,
    mistakes: ["Forgetting to round the average"],
  },
  login: {
    hidden: [
      [
        "POST",
        "/login",
        { status: 400, body: { error: "Username and password are required" } },
        { username: "witty" },
      ],
      [
        "POST",
        "/login",
        { status: 400, body: { error: "Username and password are required" } },
        {},
      ],
      [
        "POST",
        "/login",
        { status: 401, body: { error: "Wrong username or password" } },
        { username: "admin", password: "secret123" },
      ],
    ],
    routes:
      'app.post("/login", (req, res) => {\n  const { username, password } = req.body;\n  if (!username || !password) {\n    return res.status(400).json({ error: "Username and password are required" });\n  }\n  if (username === "witty" && password === "secret123") return res.json({ ok: true });\n  res.status(401).json({ error: "Wrong username or password" });\n});\n',
    mistakes: ["Answering 401 for a missing field, which is a 400", "Sending two answers"],
  },
  "signup-validate": {
    hidden: [
      [
        "POST",
        "/signup",
        { status: 400, body: { errors: ["email must contain @"] } },
        { email: "x", age: 30 },
      ],
      [
        "POST",
        "/signup",
        { status: 400, body: { errors: ["age must be 16 or more"] } },
        { email: "a@b.in", age: "20" },
      ],
      [
        "POST",
        "/signup",
        { status: 201, body: { id: 2, email: "ravi@x.in" } },
        { email: "ravi@x.in", age: 16 },
      ],
    ],
    routes:
      'const users = [];\n\napp.post("/signup", (req, res) => {\n  const { email, age } = req.body;\n  const errors = [];\n  if (typeof email !== "string" || !email.includes("@")) errors.push("email must contain @");\n  if (typeof age !== "number" || age < 16) errors.push("age must be 16 or more");\n  if (errors.length > 0) return res.status(400).json({ errors });\n  const user = { id: users.length + 1, email };\n  users.push(user);\n  res.status(201).json(user);\n});\n',
    mistakes: ["Stopping at the first problem instead of listing both", "Accepting age as text"],
  },
  "search-courses": {
    hidden: [
      ["GET", "/search?q=CS", { status: 200, body: ["CSS"] }],
      ["GET", "/search?q=xyz", { status: 200, body: [] }],
      ["GET", "/search", { status: 400, body: { error: "Search needs at least 2 characters" } }],
      ["GET", "/search?q=rE", { status: 200, body: ["React"] }],
    ],
    routes: `${COURSES_DATA}\n\napp.get("/search", (req, res) => {\n  const q = req.query.q;\n  if (typeof q !== "string" || q.length < 2) {\n    return res.status(400).json({ error: "Search needs at least 2 characters" });\n  }\n  const found = courses.filter((c) => c.title.toLowerCase().includes(q.toLowerCase()));\n  res.json(found.map((c) => c.title));\n});\n`,
    mistakes: ["Comparing without lower-casing both sides"],
  },
};

export const nodePracticePrivate: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, secret]) => [
    practiceId("node_express", slug),
    routeSecret(secret),
  ]),
);
