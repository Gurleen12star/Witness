import type { Task } from "@witness/shared";
import { routeTask } from "./build.js";

/** Data some problems start with. Not secret: the student sees it in the starter. */
export const COURSES_DATA = `const courses = [
  { id: 1, title: "HTML", level: "beginner" },
  { id: 2, title: "React", level: "intermediate" },
  { id: 3, title: "CSS", level: "beginner" },
  { id: 4, title: "Node.js", level: "advanced" },
];`;

export const TODOS_DATA = `const todos = [
  { id: 1, text: "Revise joins", done: false },
  { id: 2, text: "Push to GitHub", done: true },
  { id: 3, text: "Read about JWT", done: false },
];`;

export const STUDENTS_DATA = `const students = [
  { id: 1, name: "Asha", marks: 91 },
  { id: 2, name: "Ravi", marks: 78 },
  { id: 3, name: "Meena", marks: 85 },
  { id: 4, name: "Karan", marks: 62 },
];`;

export const ITEMS_DATA = `const items = ["pen", "book", "bag", "lamp", "mug", "fan", "cup"];`;

/** Node.js and Express practice: routes, parameters, bodies, status codes and validation. */
export const nodePractice: Task[] = [
  routeTask({
    slug: "ping",
    title: "Ping",
    difficulty: "easy",
    tags: ["routes", "json"],
    text: ['Add `GET /ping`, answering with the JSON `{ "pong": true }`.'],
    calls: [["GET", "/ping", { status: 200, body: { pong: true } }]],
    hints: [
      "One route with app.get.",
      "res.json sends an object as JSON.",
      'app.get("/ping", (req, res) => res.json({ pong: true }));',
    ],
  }),
  routeTask({
    slug: "greet",
    title: "Greet with a query",
    difficulty: "easy",
    tags: ["query strings"],
    text: [
      'Add `GET /greet`. With `?name=Asha` it answers `{ "message": "Hello, Asha" }`. Without a name it answers `{ "message": "Hello, guest" }`.',
    ],
    calls: [
      ["GET", "/greet?name=Asha", { status: 200, body: { message: "Hello, Asha" } }],
      ["GET", "/greet", { status: 200, body: { message: "Hello, guest" } }],
    ],
    hints: [
      "The part after ? arrives in req.query.",
      "req.query.name is undefined when there's no name.",
      'const name = req.query.name ?? "guest"; then res.json({ message: `Hello, ${name}` }).',
    ],
  }),
  routeTask({
    slug: "add",
    title: "Add two numbers",
    difficulty: "easy",
    tags: ["query strings", "validation", "status codes"],
    text: [
      'Add `GET /add?a=2&b=3`, answering `{ "sum": 5 }`. If a or b is missing or isn\'t a number, answer status 400 with `{ "error": "a and b must be numbers" }`.',
    ],
    calls: [
      ["GET", "/add?a=2&b=3", { status: 200, body: { sum: 5 } }],
      ["GET", "/add?a=2", { status: 400, body: { error: "a and b must be numbers" } }],
    ],
    hints: [
      'Query values always arrive as text: "2", not 2.',
      'Number("2") is 2; Number("x") and Number(undefined) are NaN. Number.isNaN tells you.',
      "Check both, send res.status(400).json(...) and return if either is NaN, else res.json({ sum: a + b }).",
    ],
  }),
  routeTask({
    slug: "course-by-id",
    title: "One course",
    difficulty: "easy",
    tags: ["route parameters", "status codes"],
    given: COURSES_DATA,
    text: [
      'Add `GET /courses/:id`, answering with the course that has that id. If there isn\'t one, answer 404 with `{ "error": "Course not found" }`.',
    ],
    calls: [
      [
        "GET",
        "/courses/2",
        { status: 200, body: { id: 2, title: "React", level: "intermediate" } },
      ],
      ["GET", "/courses/9", { status: 404, body: { error: "Course not found" } }],
    ],
    hints: [
      "The :id part of the path is in req.params.id, as text.",
      "Turn it into a number before comparing with course.id, then use find.",
      'If find gives undefined, return res.status(404).json({ error: "Course not found" }).',
    ],
  }),
  routeTask({
    slug: "filter-level",
    title: "Filter by level",
    difficulty: "medium",
    tags: ["query strings", "arrays"],
    given: COURSES_DATA,
    text: [
      "Add `GET /courses`. With `?level=beginner` it answers only the courses of that level. Without a level it answers every course.",
    ],
    calls: [
      [
        "GET",
        "/courses?level=beginner",
        {
          status: 200,
          body: [
            { id: 1, title: "HTML", level: "beginner" },
            { id: 3, title: "CSS", level: "beginner" },
          ],
        },
      ],
    ],
    hints: [
      "Read req.query.level.",
      "filter keeps the courses whose level matches.",
      "If level is undefined, send courses as they are.",
    ],
  }),
  routeTask({
    slug: "create-note",
    title: "Create a note",
    difficulty: "medium",
    tags: ["post", "json bodies", "status codes"],
    given: "const notes = [];",
    text: [
      'Add `POST /notes`. The body is `{ "text": "..." }`. Save the note with the next id (starting at 1) and answer 201 with the saved note, like `{ "id": 1, "text": "Buy chalk" }`.',
      'If text is missing or empty, answer 400 with `{ "error": "text is required" }`.',
    ],
    calls: [
      [
        "POST",
        "/notes",
        { status: 201, body: { id: 1, text: "Buy chalk" } },
        { text: "Buy chalk" },
      ],
      ["POST", "/notes", { status: 400, body: { error: "text is required" } }, {}],
    ],
    hints: [
      "The JSON body is in req.body (express.json is already set up).",
      "The next id is notes.length + 1.",
      "Push the note, then res.status(201).json(note).",
    ],
  }),
  routeTask({
    slug: "toggle-todo",
    title: "Tick off a to-do",
    difficulty: "medium",
    tags: ["patch", "route parameters"],
    given: TODOS_DATA,
    text: [
      'Add `PATCH /todos/:id`. The body is `{ "done": true }` or `{ "done": false }`. Change that to-do and answer with it. Answer 404 with `{ "error": "Todo not found" }` if there\'s no such to-do.',
    ],
    calls: [
      [
        "PATCH",
        "/todos/1",
        { status: 200, body: { id: 1, text: "Revise joins", done: true } },
        { done: true },
      ],
      ["PATCH", "/todos/7", { status: 404, body: { error: "Todo not found" } }, { done: true }],
    ],
    hints: [
      "Find the to-do by its id, as in a GET by id.",
      "Change its done to req.body.done.",
      "Answer with the changed object using res.json.",
    ],
  }),
  routeTask({
    slug: "delete-todo",
    title: "Delete a to-do",
    difficulty: "medium",
    tags: ["delete", "route parameters"],
    given: TODOS_DATA,
    text: [
      'Add `DELETE /todos/:id`, which removes the to-do and answers `{ "deleted": ID }`, and `GET /todos`, which lists what\'s left. Answer 404 with `{ "error": "Todo not found" }` for an id that doesn\'t exist.',
    ],
    calls: [
      ["DELETE", "/todos/2", { status: 200, body: { deleted: 2 } }],
      ["DELETE", "/todos/9", { status: 404, body: { error: "Todo not found" } }],
    ],
    hints: [
      "findIndex gives the position of the to-do, or -1.",
      "splice(position, 1) removes one item from the array itself.",
      "Make sure GET /todos lists the array after the deletion.",
    ],
  }),
  routeTask({
    slug: "word-count",
    title: "Count the words",
    difficulty: "medium",
    tags: ["post", "strings"],
    text: [
      'Add `POST /count`. The body is `{ "text": "..." }`. Answer `{ "words": N }`, the number of words, where words are separated by any amount of spaces. Empty text has 0 words.',
    ],
    calls: [
      ["POST", "/count", { status: 200, body: { words: 3 } }, { text: "learn  by doing" }],
      ["POST", "/count", { status: 200, body: { words: 0 } }, { text: "   " }],
    ],
    hints: [
      "Trim the text first, so spaces at the ends don't count.",
      "split(/\\s+/) splits on any run of spaces.",
      'Splitting an empty string gives [""], so check for empty text first.',
    ],
  }),
  routeTask({
    slug: "paginate",
    title: "Pages of items",
    difficulty: "medium",
    tags: ["query strings", "pagination"],
    given: ITEMS_DATA,
    text: [
      'Add `GET /items?page=2&limit=2`, answering that page of the items array: `["bag", "lamp"]`. Pages start at 1. Without them, page is 1 and limit is 3.',
    ],
    calls: [
      ["GET", "/items?page=2&limit=2", { status: 200, body: ["bag", "lamp"] }],
      ["GET", "/items", { status: 200, body: ["pen", "book", "bag"] }],
    ],
    hints: [
      "Turn both query values into numbers, with defaults.",
      "Page p starts at position (p - 1) × limit.",
      "items.slice(start, start + limit).",
    ],
  }),
  routeTask({
    slug: "sort-students",
    title: "Sort the students",
    difficulty: "medium",
    tags: ["query strings", "sorting"],
    given: STUDENTS_DATA,
    text: [
      "Add `GET /students`. With `?sort=marks` it answers the students highest marks first; otherwise in id order. Don't change the original array.",
    ],
    calls: [
      [
        "GET",
        "/students?sort=marks",
        {
          status: 200,
          body: [
            { id: 1, name: "Asha", marks: 91 },
            { id: 3, name: "Meena", marks: 85 },
            { id: 2, name: "Ravi", marks: 78 },
            { id: 4, name: "Karan", marks: 62 },
          ],
        },
      ],
    ],
    hints: [
      "sort changes the array it's called on. Copy it first.",
      "[...students] is a copy.",
      "copy.sort((a, b) => b.marks - a.marks) puts the highest first.",
    ],
  }),
  routeTask({
    slug: "stats",
    title: "Class statistics",
    difficulty: "medium",
    tags: ["arrays", "json"],
    given: STUDENTS_DATA,
    text: [
      'Add `GET /stats`, answering `{ "count": 4, "average": 79, "highest": 91 }` for the students: how many there are, their average marks rounded to a whole number, and the highest marks.',
    ],
    calls: [["GET", "/stats", { status: 200, body: { count: 4, average: 79, highest: 91 } }]],
    hints: [
      "Add the marks up with reduce, then divide by the count.",
      "Math.round rounds to a whole number.",
      "Math.max(...students.map((s) => s.marks)) is the highest.",
    ],
  }),
  routeTask({
    slug: "login",
    title: "Log in",
    difficulty: "hard",
    tags: ["post", "status codes", "validation"],
    text: [
      'Add `POST /login` with a body `{ "username": "...", "password": "..." }`.',
      'If either is missing, answer 400 with `{ "error": "Username and password are required" }`. If they are `witty` and `secret123`, answer 200 with `{ "ok": true }`. Otherwise answer 401 with `{ "error": "Wrong username or password" }`.',
    ],
    calls: [
      [
        "POST",
        "/login",
        { status: 200, body: { ok: true } },
        { username: "witty", password: "secret123" },
      ],
      [
        "POST",
        "/login",
        { status: 401, body: { error: "Wrong username or password" } },
        { username: "witty", password: "guess" },
      ],
    ],
    hints: [
      "Check the missing case first: 400 means the request itself is incomplete.",
      '401 means "we don\'t know who you are": wrong details.',
      "Return after each res.status(...).json(...), so only one answer is sent.",
    ],
  }),
  routeTask({
    slug: "signup-validate",
    title: "Validate a sign-up",
    difficulty: "hard",
    tags: ["validation", "status codes"],
    given: "const users = [];",
    text: [
      'Add `POST /signup` with a body `{ "email": "...", "age": 19 }`. Answer 400 with `{ "errors": [...] }` listing every problem, in this order: `"email must contain @"` when the email has no @, and `"age must be 16 or more"` when age isn\'t a number of at least 16.',
      'When both are fine, save the user and answer 201 with `{ "id": N, "email": "..." }`, ids counting from 1.',
    ],
    calls: [
      [
        "POST",
        "/signup",
        { status: 201, body: { id: 1, email: "asha@college.in" } },
        { email: "asha@college.in", age: 19 },
      ],
      [
        "POST",
        "/signup",
        { status: 400, body: { errors: ["email must contain @", "age must be 16 or more"] } },
        { email: "nope", age: 12 },
      ],
    ],
    hints: [
      "Collect the problems in an array first, then decide.",
      'typeof email === "string" && email.includes("@"); typeof age === "number" && age >= 16.',
      "If the array isn't empty, answer 400 with it; otherwise save and answer 201.",
    ],
  }),
  routeTask({
    slug: "search-courses",
    title: "Search courses",
    difficulty: "hard",
    tags: ["query strings", "strings", "validation"],
    given: COURSES_DATA,
    text: [
      'Add `GET /search?q=...`, answering the titles of the courses whose title contains q, ignoring case, as an array of strings. If q is missing or shorter than 2 characters, answer 400 with `{ "error": "Search needs at least 2 characters" }`.',
    ],
    calls: [
      ["GET", "/search?q=ht", { status: 200, body: ["HTML"] }],
      [
        "GET",
        "/search?q=s",
        { status: 400, body: { error: "Search needs at least 2 characters" } },
      ],
    ],
    hints: [
      "Validate first, then filter, then map to titles.",
      "Compare in lower case on both sides.",
      "courses.filter((c) => c.title.toLowerCase().includes(q.toLowerCase())).map((c) => c.title).",
    ],
  }),
];
