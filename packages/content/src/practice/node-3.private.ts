import type { TaskPrivate } from "@witness/shared";
import { practiceId, routeSecret, type RouteSecret } from "./build.js";
import {
  DATA_1,
  DATA_2,
  DATA_3,
  DATA_4,
  DATA_5,
  DATA_6,
  DATA_7,
  DATA_8,
  DATA_9,
  DATA_10,
  DATA_11,
  DATA_12,
  DATA_13,
  DATA_14,
  DATA_15,
  DATA_16,
  DATA_17,
} from "./node-3.js";

/** The hidden requests run after the visible ones, against the same running app. */
const secrets: Record<string, RouteSecret> = {
  "hello-name": {
    hidden: [["GET", "/hello/Ravi", { status: 200, body: { message: "Hello, Ravi!" } }]],
    routes:
      'app.get("/hello/:name", (req, res) => {\n  res.json({ message: `Hello, ${req.params.name}!` });\n});\n',
    mistakes: ["Reading req.query instead of req.params"],
  },
  "health-check": {
    hidden: [["GET", "/health", { status: 200, body: { status: "ok", uptime: 1 } }]],
    routes: 'app.get("/health", (req, res) => {\n  res.json({ status: "ok", uptime: 1 });\n});\n',
    mistakes: ["Sending the text ok instead of an object"],
  },
  teapot: {
    hidden: [["GET", "/teapot", { status: 418, body: { error: "I'm a teapot" } }]],
    routes:
      'app.get("/teapot", (req, res) => {\n  res.status(418).json({ error: "I\'m a teapot" });\n});\n',
    mistakes: ["Sending the 418 only in the body, so the status stays 200"],
  },
  colours: {
    hidden: [["GET", "/colours", { status: 200, body: ["red", "green", "blue"] }]],
    routes: 'app.get("/colours", (req, res) => {\n  res.json(["red", "green", "blue"]);\n});\n',
    mistakes: ["Wrapping the array in an object"],
  },
  "nested-profile": {
    hidden: [
      [
        "GET",
        "/profile",
        {
          status: 200,
          body: { name: "Asha", skills: ["html", "css"], address: { city: "Pune", pin: "411001" } },
        },
      ],
    ],
    routes:
      'app.get("/profile", (req, res) => {\n  res.json({ name: "Asha", skills: ["html", "css"], address: { city: "Pune", pin: "411001" } });\n});\n',
    mistakes: ["Writing the pin as a number, which drops nothing here but changes its type"],
  },
  "two-routes-one-path": {
    hidden: [["GET", "/ping", { status: 200, body: { method: "GET" } }]],
    routes:
      'app.get("/ping", (req, res) => {\n  res.json({ method: "GET" });\n});\n\napp.post("/ping", (req, res) => {\n  res.json({ method: "POST" });\n});\n',
    mistakes: ["Using app.all, which answers every method the same"],
  },
  "route-order": {
    hidden: [["GET", "/courses/12", { status: 200, body: { id: "12" } }]],
    routes:
      'app.get("/courses/new", (req, res) => {\n  res.json({ form: true });\n});\n\napp.get("/courses/:id", (req, res) => {\n  res.json({ id: req.params.id });\n});\n',
    mistakes: ["Putting the :id route first, which swallows /courses/new"],
  },
  "add-params": {
    hidden: [
      ["GET", "/add/10/-4", { status: 200, body: { sum: 6 } }],
      ["GET", "/add/1.5/2", { status: 200, body: { sum: 3.5 } }],
    ],
    routes:
      'app.get("/add/:a/:b", (req, res) => {\n  res.json({ sum: Number(req.params.a) + Number(req.params.b) });\n});\n',
    mistakes: ["Adding the texts together, so 3 and 4 become 34"],
  },
  "multiply-params": {
    hidden: [
      ["GET", "/times/2/y", { status: 400, body: { error: "numbers only" } }],
      ["GET", "/times/-2/5", { status: 200, body: { product: -10 } }],
    ],
    routes:
      'app.get("/times/:a/:b", (req, res) => {\n  const a = Number(req.params.a);\n  const b = Number(req.params.b);\n  if (Number.isNaN(a) || Number.isNaN(b)) return res.status(400).json({ error: "numbers only" });\n  res.json({ product: a * b });\n});\n',
    mistakes: ["Checking only the first number"],
  },
  "divide-zero": {
    hidden: [
      ["GET", "/divide/0/5", { status: 200, body: { result: 0 } }],
      ["GET", "/divide/9/3", { status: 200, body: { result: 3 } }],
    ],
    routes:
      'app.get("/divide/:a/:b", (req, res) => {\n  const a = Number(req.params.a);\n  const b = Number(req.params.b);\n  if (b === 0) return res.status(400).json({ error: "cannot divide by zero" });\n  res.json({ result: a / b });\n});\n',
    mistakes: ["Treating a numerator of 0 as an error"],
  },
  "even-odd": {
    hidden: [
      ["GET", "/parity/0", { status: 200, body: { n: 0, parity: "even" } }],
      ["GET", "/parity/-3", { status: 200, body: { n: -3, parity: "odd" } }],
    ],
    routes:
      'app.get("/parity/:n", (req, res) => {\n  const n = Number(req.params.n);\n  res.json({ n, parity: Math.abs(n) % 2 === 0 ? "even" : "odd" });\n});\n',
    mistakes: ["Using n % 2 === 1, which is false for -3"],
  },
  "leap-year": {
    hidden: [
      ["GET", "/leap/1900", { status: 200, body: { year: 1900, leap: false } }],
      ["GET", "/leap/2000", { status: 200, body: { year: 2000, leap: true } }],
      ["GET", "/leap/2100", { status: 200, body: { year: 2100, leap: false } }],
    ],
    routes:
      'app.get("/leap/:year", (req, res) => {\n  const year = Number(req.params.year);\n  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;\n  res.json({ year, leap });\n});\n',
    mistakes: ["Forgetting the century rule"],
  },
  factorial: {
    hidden: [
      ["GET", "/factorial/0", { status: 200, body: { n: 0, factorial: 1 } }],
      [
        "GET",
        "/factorial/2.5",
        { status: 400, body: { error: "n must be a whole number from 0 to 15" } },
      ],
      [
        "GET",
        "/factorial/-1",
        { status: 400, body: { error: "n must be a whole number from 0 to 15" } },
      ],
      ["GET", "/factorial/15", { status: 200, body: { n: 15, factorial: 1307674368000 } }],
    ],
    routes:
      'app.get("/factorial/:n", (req, res) => {\n  const n = Number(req.params.n);\n  if (!Number.isInteger(n) || n < 0 || n > 15) {\n    return res.status(400).json({ error: "n must be a whole number from 0 to 15" });\n  }\n  let f = 1;\n  for (let i = 2; i <= n; i++) f *= i;\n  res.json({ n, factorial: f });\n});\n',
    mistakes: ["Letting 2.5 through"],
  },
  fibonacci: {
    hidden: [
      ["GET", "/fib/0", { status: 200, body: { n: 0, fib: 0 } }],
      ["GET", "/fib/1", { status: 200, body: { n: 1, fib: 1 } }],
      ["GET", "/fib/30", { status: 200, body: { n: 30, fib: 832040 } }],
      ["GET", "/fib/1.5", { status: 400, body: { error: "bad n" } }],
    ],
    routes:
      'app.get("/fib/:n", (req, res) => {\n  const n = Number(req.params.n);\n  if (!Number.isInteger(n) || n < 0) return res.status(400).json({ error: "bad n" });\n  let a = 0;\n  let b = 1;\n  for (let i = 0; i < n; i++) [a, b] = [b, a + b];\n  res.json({ n, fib: a });\n});\n',
    mistakes: ["Using slow recursion for large n"],
  },
  "gcd-route": {
    hidden: [
      ["GET", "/gcd/17/5", { status: 200, body: { gcd: 1 } }],
      ["GET", "/gcd/100/75", { status: 200, body: { gcd: 25 } }],
      ["GET", "/gcd/7/7", { status: 200, body: { gcd: 7 } }],
    ],
    routes:
      'app.get("/gcd/:a/:b", (req, res) => {\n  let a = Number(req.params.a);\n  let b = Number(req.params.b);\n  while (b !== 0) [a, b] = [b, a % b];\n  res.json({ gcd: a });\n});\n',
    mistakes: ["Looping to the smaller number, which works but is slow"],
  },
  "repeat-word": {
    hidden: [
      ["GET", "/repeat/yo/1", { status: 200, body: { result: ["yo"] } }],
      ["GET", "/repeat/yo/0", { status: 400, body: { error: "times must be 1 to 10" } }],
      ["GET", "/repeat/yo/2.5", { status: 400, body: { error: "times must be 1 to 10" } }],
    ],
    routes:
      'app.get("/repeat/:word/:times", (req, res) => {\n  const times = Number(req.params.times);\n  if (!Number.isInteger(times) || times < 1 || times > 10) {\n    return res.status(400).json({ error: "times must be 1 to 10" });\n  }\n  res.json({ result: Array(times).fill(req.params.word) });\n});\n',
    mistakes: ["Answering a joined string instead of an array"],
  },
  "file-path": {
    hidden: [["GET", "/files/img/a.png", { status: 200, body: { path: "img/a.png" } }]],
    routes:
      'app.get("/files/:folder/:name", (req, res) => {\n  res.json({ path: `${req.params.folder}/${req.params.name}` });\n});\n',
    mistakes: ["Using one :path parameter, which can't hold a slash"],
  },
  "optional-param": {
    hidden: [["GET", "/greet/Ravi", { status: 200, body: { message: "Hello, Ravi!" } }]],
    routes:
      'app.get("/greet", (req, res) => {\n  res.json({ message: "Hello, stranger!" });\n});\n\napp.get("/greet/:name", (req, res) => {\n  res.json({ message: `Hello, ${req.params.name}!` });\n});\n',
    mistakes: ["Writing one route and reading an undefined name"],
  },
  "sum-query": {
    hidden: [
      ["GET", "/sum?a=-1&b=0.5", { status: 200, body: { sum: -0.5 } }],
      ["GET", "/sum?b=3&a=10", { status: 200, body: { sum: 13 } }],
    ],
    routes:
      'app.get("/sum", (req, res) => {\n  res.json({ sum: Number(req.query.a) + Number(req.query.b) });\n});\n',
    mistakes: ["Adding the texts, so 2 and 3 give 23"],
  },
  "default-name": {
    hidden: [["GET", "/hi?name=Ravi", { status: 200, body: { message: "Hi, Ravi" } }]],
    routes:
      'app.get("/hi", (req, res) => {\n  const name = req.query.name || "friend";\n  res.json({ message: `Hi, ${name}` });\n});\n',
    mistakes: ["Printing Hi, undefined"],
  },
  "clamp-query": {
    hidden: [
      ["GET", "/clamp?n=5&min=0&max=10", { status: 200, body: { result: 5 } }],
      ["GET", "/clamp?n=3&min=3&max=3", { status: 200, body: { result: 3 } }],
    ],
    routes:
      'app.get("/clamp", (req, res) => {\n  const n = Number(req.query.n);\n  const min = Number(req.query.min);\n  const max = Number(req.query.max);\n  res.json({ result: Math.min(Math.max(n, min), max) });\n});\n',
    mistakes: ["Swapping min and max in the formula"],
  },
  "range-list": {
    hidden: [
      ["GET", "/range?from=1&to=1", { status: 200, body: [1] }],
      ["GET", "/range?from=-2&to=1", { status: 200, body: [-2, -1, 0, 1] }],
    ],
    routes:
      'app.get("/range", (req, res) => {\n  const from = Number(req.query.from);\n  const to = Number(req.query.to);\n  if (to < from) return res.status(400).json({ error: "to must not be smaller than from" });\n  const list = [];\n  for (let i = from; i <= to; i++) list.push(i);\n  res.json(list);\n});\n',
    mistakes: ["Stopping before to, since i < to leaves out the last number"],
  },
  "flag-query": {
    hidden: [
      ["GET", "/shout?text=hi&loud=false", { status: 200, body: { text: "hi" } }],
      ["GET", "/shout?text=Yes&loud=true", { status: 200, body: { text: "YES" } }],
    ],
    routes:
      'app.get("/shout", (req, res) => {\n  const text = String(req.query.text ?? "");\n  res.json({ text: req.query.loud === "true" ? text.toUpperCase() : text });\n});\n',
    mistakes: ['Using if (req.query.loud), which is true for the text "false"'],
  },
  "students-min": {
    hidden: [
      [
        "GET",
        "/students?min=78",
        {
          status: 200,
          body: [
            { id: 1, name: "Asha", marks: 91, city: "Pune" },
            { id: 2, name: "Ravi", marks: 78, city: "Delhi" },
            { id: 3, name: "Meena", marks: 85, city: "Pune" },
            { id: 5, name: "Divya", marks: 78, city: "Delhi" },
          ],
        },
      ],
      ["GET", "/students?min=100", { status: 200, body: [] }],
    ],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/students", (req, res) => {\n  const min = req.query.min === undefined ? 0 : Number(req.query.min);\n  res.json(students.filter((s) => s.marks >= min));\n});\n',
    mistakes: ["Using > instead of >="],
  },
  "students-city": {
    hidden: [
      [
        "GET",
        "/students?city=pune",
        {
          status: 200,
          body: [
            { id: 1, name: "Asha", marks: 91, city: "Pune" },
            { id: 3, name: "Meena", marks: 85, city: "Pune" },
          ],
        },
      ],
      [
        "GET",
        "/students?city=Delhi",
        {
          status: 200,
          body: [
            { id: 2, name: "Ravi", marks: 78, city: "Delhi" },
            { id: 5, name: "Divya", marks: 78, city: "Delhi" },
          ],
        },
      ],
      ["GET", "/students?city=Goa", { status: 200, body: [] }],
    ],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/students", (req, res) => {\n  const { city } = req.query;\n  if (!city) return res.json(students);\n  res.json(students.filter((s) => s.city.toLowerCase() === String(city).toLowerCase()));\n});\n',
    mistakes: ["Comparing without lower-casing both sides"],
  },
  "students-both": {
    hidden: [
      [
        "GET",
        "/students?city=pune&min=86",
        { status: 200, body: [{ id: 1, name: "Asha", marks: 91, city: "Pune" }] },
      ],
      ["GET", "/students?city=Chennai&min=70", { status: 200, body: [] }],
      [
        "GET",
        "/students",
        {
          status: 200,
          body: [
            { id: 1, name: "Asha", marks: 91, city: "Pune" },
            { id: 2, name: "Ravi", marks: 78, city: "Delhi" },
            { id: 3, name: "Meena", marks: 85, city: "Pune" },
            { id: 4, name: "Karan", marks: 62, city: "Chennai" },
            { id: 5, name: "Divya", marks: 78, city: "Delhi" },
          ],
        },
      ],
    ],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/students", (req, res) => {\n  const { city, min } = req.query;\n  let list = students;\n  if (city) list = list.filter((s) => s.city.toLowerCase() === String(city).toLowerCase());\n  if (min !== undefined) list = list.filter((s) => s.marks >= Number(min));\n  res.json(list);\n});\n',
    mistakes: ["Ignoring one filter when the other is present"],
  },
  "students-limit": {
    hidden: [
      [
        "GET",
        "/students?page=3&size=2",
        {
          status: 200,
          body: {
            page: 3,
            size: 2,
            total: 5,
            items: [{ id: 5, name: "Divya", marks: 78, city: "Delhi" }],
          },
        },
      ],
      [
        "GET",
        "/students?page=9&size=2",
        { status: 200, body: { page: 9, size: 2, total: 5, items: [] } },
      ],
    ],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/students", (req, res) => {\n  const page = Number(req.query.page) || 1;\n  const size = Number(req.query.size) || 3;\n  const items = students.slice((page - 1) * size, page * size);\n  res.json({ page, size, total: students.length, items });\n});\n',
    mistakes: ["Starting the slice at page * size, which skips the first page"],
  },
  "students-sort": {
    hidden: [
      [
        "GET",
        "/students/sorted?by=name",
        {
          status: 200,
          body: [
            { id: 1, name: "Asha", marks: 91, city: "Pune" },
            { id: 5, name: "Divya", marks: 78, city: "Delhi" },
            { id: 4, name: "Karan", marks: 62, city: "Chennai" },
            { id: 3, name: "Meena", marks: 85, city: "Pune" },
            { id: 2, name: "Ravi", marks: 78, city: "Delhi" },
          ],
        },
      ],
      [
        "GET",
        "/students/sorted?by=city",
        {
          status: 200,
          body: [
            { id: 4, name: "Karan", marks: 62, city: "Chennai" },
            { id: 2, name: "Ravi", marks: 78, city: "Delhi" },
            { id: 5, name: "Divya", marks: 78, city: "Delhi" },
            { id: 1, name: "Asha", marks: 91, city: "Pune" },
            { id: 3, name: "Meena", marks: 85, city: "Pune" },
          ],
        },
      ],
      ["GET", "/students/sorted", { status: 400, body: { error: "cannot sort by that" } }],
    ],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/students/sorted", (req, res) => {\n  const by = req.query.by;\n  if (!["name", "marks", "city"].includes(by)) return res.status(400).json({ error: "cannot sort by that" });\n  const list = [...students].sort((a, b) => (a[by] < b[by] ? -1 : a[by] > b[by] ? 1 : 0));\n  res.json(list);\n});\n',
    mistakes: ["Sorting the original array, so later requests see a changed order"],
  },
  "student-by-id": {
    hidden: [
      [
        "GET",
        "/students/1",
        { status: 200, body: { id: 1, name: "Asha", marks: 91, city: "Pune" } },
      ],
      ["GET", "/students/abc", { status: 404, body: { error: "Student not found" } }],
    ],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/students/:id", (req, res) => {\n  const student = students.find((s) => s.id === Number(req.params.id));\n  if (!student) return res.status(404).json({ error: "Student not found" });\n  res.json(student);\n});\n',
    mistakes: ["Comparing the number id with the text from the URL"],
  },
  "top-student": {
    hidden: [
      ["GET", "/top", { status: 200, body: { id: 1, name: "Asha", marks: 91, city: "Pune" } }],
    ],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/top", (req, res) => {\n  const top = students.reduce((best, s) => (s.marks > best.marks ? s : best));\n  res.json(top);\n});\n',
    mistakes: ["Answering only the marks, not the student"],
  },
  "average-marks": {
    hidden: [["GET", "/average", { status: 200, body: { average: 78.8 } }]],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/average", (req, res) => {\n  const total = students.reduce((sum, s) => sum + s.marks, 0);\n  res.json({ average: Math.round((total / students.length) * 10) / 10 });\n});\n',
    mistakes: ["Sending the long decimal without rounding"],
  },
  "names-only": {
    hidden: [["GET", "/names", { status: 200, body: ["Asha", "Ravi", "Meena", "Karan", "Divya"] }]],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/names", (req, res) => {\n  res.json(students.map((s) => s.name));\n});\n',
    mistakes: ["Answering whole students"],
  },
  "cities-unique": {
    hidden: [["GET", "/cities", { status: 200, body: ["Pune", "Delhi", "Chennai"] }]],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/cities", (req, res) => {\n  res.json([...new Set(students.map((s) => s.city))]);\n});\n',
    mistakes: ["Sending the city of every student, with repeats"],
  },
  "count-by-city": {
    hidden: [["GET", "/cities/count", { status: 200, body: { Pune: 2, Delhi: 2, Chennai: 1 } }]],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/cities/count", (req, res) => {\n  const counts = {};\n  for (const s of students) counts[s.city] = (counts[s.city] || 0) + 1;\n  res.json(counts);\n});\n',
    mistakes: ["Starting each count at 1 and adding one more"],
  },
  ranking: {
    hidden: [
      [
        "GET",
        "/ranking",
        {
          status: 200,
          body: [
            { rank: 1, name: "Asha", marks: 91 },
            { rank: 2, name: "Meena", marks: 85 },
            { rank: 3, name: "Ravi", marks: 78 },
            { rank: 3, name: "Divya", marks: 78 },
            { rank: 5, name: "Karan", marks: 62 },
          ],
        },
      ],
    ],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/ranking", (req, res) => {\n  const sorted = [...students].sort((a, b) => b.marks - a.marks);\n  res.json(sorted.map((s) => ({ rank: sorted.findIndex((x) => x.marks === s.marks) + 1, name: s.name, marks: s.marks })));\n});\n',
    mistakes: ["Numbering 1 to 5 without sharing ranks"],
  },
  "pass-fail": {
    hidden: [
      [
        "GET",
        "/results",
        { status: 200, body: { passed: ["Asha", "Ravi", "Meena", "Divya"], failed: ["Karan"] } },
      ],
    ],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/results", (req, res) => {\n  res.json({\n    passed: students.filter((s) => s.marks >= 70).map((s) => s.name),\n    failed: students.filter((s) => s.marks < 70).map((s) => s.name),\n  });\n});\n',
    mistakes: ["Putting a score of exactly 70 in failed"],
  },
  "find-by-name": {
    hidden: [
      [
        "GET",
        "/find?q=AS",
        { status: 200, body: [{ id: 1, name: "Asha", marks: 91, city: "Pune" }] },
      ],
      ["GET", "/find?q=zz", { status: 200, body: [] }],
      ["GET", "/find?q=", { status: 400, body: { error: "q is required" } }],
    ],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/find", (req, res) => {\n  const q = String(req.query.q ?? "").toLowerCase();\n  if (!q) return res.status(400).json({ error: "q is required" });\n  res.json(students.filter((s) => s.name.toLowerCase().includes(q)));\n});\n',
    mistakes: ["Matching only names that start with q"],
  },
  "min-max-marks": {
    hidden: [["GET", "/range-marks", { status: 200, body: { min: 62, max: 91 } }]],
    routes:
      DATA_1 +
      "\n\n" +
      'app.get("/range-marks", (req, res) => {\n  const marks = students.map((s) => s.marks);\n  res.json({ min: Math.min(...marks), max: Math.max(...marks) });\n});\n',
    mistakes: ["Passing the array without spreading it"],
  },
  "tasks-create": {
    hidden: [
      [
        "POST",
        "/tasks",
        { status: 201, body: { id: 5, text: "Walk", done: false } },
        { text: "  Walk  " },
      ],
      ["POST", "/tasks", { status: 400, body: { error: "text is required" } }, {}],
      ["POST", "/tasks", { status: 400, body: { error: "text is required" } }, { text: "   " }],
      [
        "GET",
        "/tasks",
        {
          status: 200,
          body: [
            { id: 1, text: "Revise joins", done: false },
            { id: 2, text: "Push to GitHub", done: true },
            { id: 3, text: "Read about JWT", done: false },
            { id: 4, text: "Sleep", done: false },
            { id: 5, text: "Walk", done: false },
          ],
        },
      ],
    ],
    routes:
      DATA_2 +
      "\n\n" +
      'app.get("/tasks", (req, res) => {\n  res.json(tasks);\n});\n\napp.post("/tasks", (req, res) => {\n  const text = String((req.body || {}).text ?? "").trim();\n  if (!text) return res.status(400).json({ error: "text is required" });\n  const task = { id: nextId++, text, done: false };\n  tasks.push(task);\n  res.status(201).json(task);\n});\n',
    mistakes: ["Reusing the same id for every task"],
  },
  "task-by-id": {
    hidden: [
      ["GET", "/tasks/1", { status: 200, body: { id: 1, text: "Revise joins", done: false } }],
      ["GET", "/tasks/x", { status: 404, body: { error: "Task not found" } }],
    ],
    routes:
      DATA_3 +
      "\n\n" +
      'app.get("/tasks/:id", (req, res) => {\n  const task = tasks.find((t) => t.id === Number(req.params.id));\n  if (!task) return res.status(404).json({ error: "Task not found" });\n  res.json(task);\n});\n',
    mistakes: ["Comparing the number id to the text from the URL"],
  },
  "task-patch": {
    hidden: [
      [
        "PATCH",
        "/tasks/1",
        { status: 200, body: { id: 1, text: "Revise SQL", done: true } },
        { text: "Revise SQL" },
      ],
      [
        "PATCH",
        "/tasks/2",
        { status: 400, body: { error: "done must be true or false" } },
        { done: "yes" },
      ],
      [
        "PATCH",
        "/tasks/2",
        { status: 200, body: { id: 2, text: "Push to GitHub", done: true } },
        {},
      ],
    ],
    routes:
      DATA_3 +
      "\n\n" +
      'app.patch("/tasks/:id", (req, res) => {\n  const task = tasks.find((t) => t.id === Number(req.params.id));\n  if (!task) return res.status(404).json({ error: "Task not found" });\n  const { text, done } = req.body || {};\n  if (done !== undefined && typeof done !== "boolean") {\n    return res.status(400).json({ error: "done must be true or false" });\n  }\n  if (text !== undefined) task.text = String(text);\n  if (done !== undefined) task.done = done;\n  res.json(task);\n});\n',
    mistakes: ["Replacing the whole task, so a missing field becomes undefined"],
  },
  "task-delete": {
    hidden: [
      ["DELETE", "/tasks/2", { status: 404, body: { error: "Task not found" } }],
      ["DELETE", "/tasks/1", { status: 200, body: { deleted: 1 } }],
      ["GET", "/tasks", { status: 200, body: [{ id: 3, text: "Read about JWT", done: false }] }],
    ],
    routes:
      DATA_3 +
      "\n\n" +
      'app.get("/tasks", (req, res) => {\n  res.json(tasks);\n});\n\napp.delete("/tasks/:id", (req, res) => {\n  const index = tasks.findIndex((t) => t.id === Number(req.params.id));\n  if (index === -1) return res.status(404).json({ error: "Task not found" });\n  tasks.splice(index, 1);\n  res.json({ deleted: Number(req.params.id) });\n});\n',
    mistakes: ["Filtering into a new array but never saving it"],
  },
  "task-replace": {
    hidden: [
      [
        "PUT",
        "/tasks/9",
        { status: 404, body: { error: "Task not found" } },
        { text: "a", done: false },
      ],
      [
        "PUT",
        "/tasks/1",
        { status: 200, body: { id: 1, text: "New", done: false } },
        { text: "New", done: false },
      ],
      [
        "PUT",
        "/tasks/1",
        { status: 400, body: { error: "text and done are required" } },
        { text: "", done: true },
      ],
      [
        "PUT",
        "/tasks/1",
        { status: 400, body: { error: "text and done are required" } },
        { text: "ok", done: "no" },
      ],
    ],
    routes:
      DATA_3 +
      "\n\n" +
      'app.put("/tasks/:id", (req, res) => {\n  const { text, done } = req.body || {};\n  if (typeof text !== "string" || text.trim() === "" || typeof done !== "boolean") {\n    return res.status(400).json({ error: "text and done are required" });\n  }\n  const index = tasks.findIndex((t) => t.id === Number(req.params.id));\n  if (index === -1) return res.status(404).json({ error: "Task not found" });\n  tasks[index] = { id: tasks[index].id, text: text.trim(), done };\n  res.json(tasks[index]);\n});\n',
    mistakes: ["Letting the body change the id"],
  },
  "task-toggle": {
    hidden: [
      [
        "POST",
        "/tasks/1/toggle",
        { status: 200, body: { id: 1, text: "Revise joins", done: false } },
      ],
      ["POST", "/tasks/9/toggle", { status: 404, body: { error: "Task not found" } }],
    ],
    routes:
      DATA_3 +
      "\n\n" +
      'app.post("/tasks/:id/toggle", (req, res) => {\n  const task = tasks.find((t) => t.id === Number(req.params.id));\n  if (!task) return res.status(404).json({ error: "Task not found" });\n  task.done = !task.done;\n  res.json(task);\n});\n',
    mistakes: ["Setting done to true every time"],
  },
  "counter-api": {
    hidden: [
      ["POST", "/counter/dec", { status: 200, body: { count: -1 } }],
      ["GET", "/counter", { status: 200, body: { count: -1 } }],
    ],
    routes:
      DATA_4 +
      "\n\n" +
      'app.get("/counter", (req, res) => {\n  res.json({ count });\n});\n\napp.post("/counter/inc", (req, res) => {\n  count += 1;\n  res.json({ count });\n});\n\napp.post("/counter/dec", (req, res) => {\n  count -= 1;\n  res.json({ count });\n});\n\napp.post("/counter/reset", (req, res) => {\n  count = 0;\n  res.json({ count });\n});\n',
    mistakes: ["Keeping the counter inside the handler, so it restarts every time"],
  },
  "notes-create": {
    hidden: [
      [
        "POST",
        "/notes",
        { status: 201, body: { id: 2, text: "Call mom" } },
        { text: " Call mom " },
      ],
      ["GET", "/notes/2", { status: 200, body: { id: 2, text: "Call mom" } }],
      ["POST", "/notes", { status: 400, body: { error: "text is required" } }, { text: "" }],
    ],
    routes:
      DATA_5 +
      "\n\n" +
      'app.post("/notes", (req, res) => {\n  const text = String((req.body || {}).text ?? "").trim();\n  if (!text) return res.status(400).json({ error: "text is required" });\n  const note = { id: nextId++, text };\n  notes.push(note);\n  res.status(201).json(note);\n});\n\napp.get("/notes/:id", (req, res) => {\n  const note = notes.find((n) => n.id === Number(req.params.id));\n  if (!note) return res.status(404).json({ error: "Note not found" });\n  res.json(note);\n});\n',
    mistakes: ["Using the array length as the id, which repeats after a delete"],
  },
  "stack-api": {
    hidden: [
      ["POST", "/stack/pop", { status: 200, body: { value: 1 } }],
      ["POST", "/stack/pop", { status: 404, body: { error: "Stack is empty" } }],
      ["GET", "/stack/peek", { status: 404, body: { error: "Stack is empty" } }],
      ["POST", "/stack/push", { status: 201, body: { size: 1 } }, { value: "x" }],
    ],
    routes:
      DATA_6 +
      "\n\n" +
      'app.post("/stack/push", (req, res) => {\n  stack.push((req.body || {}).value);\n  res.status(201).json({ size: stack.length });\n});\n\napp.post("/stack/pop", (req, res) => {\n  if (stack.length === 0) return res.status(404).json({ error: "Stack is empty" });\n  res.json({ value: stack.pop() });\n});\n\napp.get("/stack/peek", (req, res) => {\n  if (stack.length === 0) return res.status(404).json({ error: "Stack is empty" });\n  res.json({ value: stack[stack.length - 1] });\n});\n',
    mistakes: ["Using shift, which takes from the bottom"],
  },
  "cart-merge": {
    hidden: [
      ["POST", "/cart", { status: 400, body: { error: "bad qty" } }, { item: "book", qty: 0 }],
      ["POST", "/cart", { status: 400, body: { error: "item is required" } }, { qty: 1 }],
      ["POST", "/cart", { status: 400, body: { error: "bad qty" } }, { item: "book", qty: 1.5 }],
      ["POST", "/cart", { status: 200, body: { item: "book", qty: 2 } }, { item: "book", qty: 2 }],
      ["GET", "/cart", { status: 200, body: { items: { pen: 3, book: 2 }, count: 5 } }],
    ],
    routes:
      DATA_7 +
      "\n\n" +
      'app.post("/cart", (req, res) => {\n  const { item, qty = 1 } = req.body || {};\n  if (!item) return res.status(400).json({ error: "item is required" });\n  if (!Number.isInteger(qty) || qty < 1) return res.status(400).json({ error: "bad qty" });\n  cart[item] = (cart[item] || 0) + qty;\n  res.json({ item, qty: cart[item] });\n});\n\napp.get("/cart", (req, res) => {\n  const count = Object.values(cart).reduce((a, b) => a + b, 0);\n  res.json({ items: cart, count });\n});\n',
    mistakes: ["Replacing the quantity instead of adding to it"],
  },
  "votes-api": {
    hidden: [
      ["POST", "/vote/go", { status: 200, body: { option: "go", votes: 1 } }],
      ["GET", "/votes", { status: 200, body: { votes: { python: 0, js: 2, go: 1 }, total: 3 } }],
    ],
    routes:
      DATA_8 +
      "\n\n" +
      'app.post("/vote/:option", (req, res) => {\n  const { option } = req.params;\n  if (!(option in votes)) return res.status(404).json({ error: "Unknown option" });\n  votes[option] += 1;\n  res.json({ option, votes: votes[option] });\n});\n\napp.get("/votes", (req, res) => {\n  const total = Object.values(votes).reduce((a, b) => a + b, 0);\n  res.json({ votes, total });\n});\n',
    mistakes: ["Creating a new option for any name"],
  },
  "like-api": {
    hidden: [
      ["POST", "/posts/2/like", { status: 200, body: { id: 2, likes: 1, liked: true } }],
      ["POST", "/posts/9/like", { status: 404, body: { error: "Post not found" } }],
    ],
    routes:
      DATA_9 +
      "\n\n" +
      'app.post("/posts/:id/like", (req, res) => {\n  const post = posts.find((p) => p.id === Number(req.params.id));\n  if (!post) return res.status(404).json({ error: "Post not found" });\n  post.liked = !post.liked;\n  post.likes += post.liked ? 1 : -1;\n  res.json(post);\n});\n',
    mistakes: ["Always adding one, even when unliking"],
  },
  "bank-api": {
    hidden: [
      ["POST", "/withdraw", { status: 200, body: { balance: 0 } }, { amount: 120 }],
      [
        "POST",
        "/deposit",
        { status: 400, body: { error: "amount must be positive" } },
        { amount: -5 },
      ],
      [
        "POST",
        "/deposit",
        { status: 400, body: { error: "amount must be positive" } },
        { amount: "x" },
      ],
      ["POST", "/withdraw", { status: 400, body: { error: "amount must be positive" } }, {}],
      ["GET", "/balance", { status: 200, body: { balance: 0 } }],
    ],
    routes:
      DATA_10 +
      "\n\n" +
      'const check = (amount, res) => {\n  if (typeof amount !== "number" || !(amount > 0)) {\n    res.status(400).json({ error: "amount must be positive" });\n    return false;\n  }\n  return true;\n};\n\napp.get("/balance", (req, res) => {\n  res.json({ balance });\n});\n\napp.post("/deposit", (req, res) => {\n  const { amount } = req.body || {};\n  if (!check(amount, res)) return;\n  balance += amount;\n  res.json({ balance });\n});\n\napp.post("/withdraw", (req, res) => {\n  const { amount } = req.body || {};\n  if (!check(amount, res)) return;\n  if (amount > balance) return res.status(400).json({ error: "Not enough money" });\n  balance -= amount;\n  res.json({ balance });\n});\n',
    mistakes: ["Allowing a withdrawal bigger than the balance"],
  },
  "clear-done": {
    hidden: [
      ["DELETE", "/todos/done", { status: 200, body: { removed: 0 } }],
      [
        "GET",
        "/todos",
        {
          status: 200,
          body: [
            { id: 1, text: "A", done: false },
            { id: 3, text: "C", done: false },
          ],
        },
      ],
    ],
    routes:
      DATA_11 +
      "\n\n" +
      'app.get("/todos", (req, res) => {\n  res.json(todos);\n});\n\napp.delete("/todos/done", (req, res) => {\n  const before = todos.length;\n  todos = todos.filter((t) => !t.done);\n  res.json({ removed: before - todos.length });\n});\n',
    mistakes: ["Declaring todos with const and then reassigning it"],
  },
  "unique-users": {
    hidden: [
      ["POST", "/users", { status: 201, body: { email: "ravi@x.in" } }, { email: " ravi@x.in " }],
      ["GET", "/users", { status: 200, body: ["asha@mail.com", "ravi@x.in"] }],
      [
        "POST",
        "/users",
        { status: 409, body: { error: "Email already used" } },
        { email: "ASHA@MAIL.COM" },
      ],
    ],
    routes:
      DATA_12 +
      "\n\n" +
      'app.post("/users", (req, res) => {\n  const email = String((req.body || {}).email ?? "").trim().toLowerCase();\n  if (!email.includes("@")) return res.status(400).json({ error: "Invalid email" });\n  if (users.includes(email)) return res.status(409).json({ error: "Email already used" });\n  users.push(email);\n  res.status(201).json({ email });\n});\n\napp.get("/users", (req, res) => {\n  res.json(users);\n});\n',
    mistakes: ["Comparing before lower-casing"],
  },
  bookmarks: {
    hidden: [
      ["POST", "/bookmarks/5", { status: 200, body: { id: 5, bookmarked: false } }],
      ["GET", "/bookmarks", { status: 200, body: [2] }],
      ["POST", "/bookmarks/x", { status: 400, body: { error: "id must be a number" } }],
    ],
    routes:
      DATA_13 +
      "\n\n" +
      'app.post("/bookmarks/:id", (req, res) => {\n  const id = Number(req.params.id);\n  if (Number.isNaN(id)) return res.status(400).json({ error: "id must be a number" });\n  if (marked.has(id)) marked.delete(id);\n  else marked.add(id);\n  res.json({ id, bookmarked: marked.has(id) });\n});\n\napp.get("/bookmarks", (req, res) => {\n  res.json([...marked].sort((a, b) => a - b));\n});\n',
    mistakes: ["Sorting the ids as text, so 10 comes before 2"],
  },
  "rate-limit": {
    hidden: [["GET", "/limited", { status: 429, body: { error: "Too many requests" } }]],
    routes:
      DATA_14 +
      "\n\n" +
      'app.get("/limited", (req, res) => {\n  calls += 1;\n  if (calls > 3) return res.status(429).json({ error: "Too many requests" });\n  res.json({ call: calls });\n});\n',
    mistakes: ["Resetting the count on every request"],
  },
  "signup-errors": {
    hidden: [
      [
        "POST",
        "/signup",
        { status: 400, body: { errors: ["password must be at least 6 characters"] } },
        { name: "A", email: "a@b.in", password: "123" },
      ],
      [
        "POST",
        "/signup",
        { status: 400, body: { errors: ["email is invalid"] } },
        { name: "A", email: "nope", password: "secret1" },
      ],
      [
        "POST",
        "/signup",
        { status: 400, body: { errors: ["name is required"] } },
        { name: "  ", email: "a@b.in", password: "secret1" },
      ],
      [
        "POST",
        "/signup",
        { status: 201, body: { message: "Welcome, Ravi!" } },
        { name: "Ravi", email: "r@x.in", password: "abcdef" },
      ],
    ],
    routes:
      'app.post("/signup", (req, res) => {\n  const { name, email, password } = req.body || {};\n  const errors = [];\n  if (!name || !String(name).trim()) errors.push("name is required");\n  if (!email || !String(email).includes("@")) errors.push("email is invalid");\n  if (!password || String(password).length < 6) errors.push("password must be at least 6 characters");\n  if (errors.length) return res.status(400).json({ errors });\n  res.status(201).json({ message: `Welcome, ${String(name).trim()}!` });\n});\n',
    mistakes: ["Returning at the first error, so the others are never listed"],
  },
  "age-category": {
    hidden: [
      ["POST", "/age", { status: 200, body: { category: "teen" } }, { age: 13 }],
      ["POST", "/age", { status: 200, body: { category: "teen" } }, { age: 19 }],
      ["POST", "/age", { status: 200, body: { category: "adult" } }, { age: 20 }],
      ["POST", "/age", { status: 200, body: { category: "adult" } }, { age: 59 }],
      ["POST", "/age", { status: 200, body: { category: "senior" } }, { age: 60 }],
      ["POST", "/age", { status: 200, body: { category: "child" } }, { age: 12 }],
      [
        "POST",
        "/age",
        { status: 400, body: { error: "age must be a whole number from 0 to 120" } },
        { age: 121 },
      ],
      [
        "POST",
        "/age",
        { status: 400, body: { error: "age must be a whole number from 0 to 120" } },
        { age: -1 },
      ],
      [
        "POST",
        "/age",
        { status: 400, body: { error: "age must be a whole number from 0 to 120" } },
        { age: 30.5 },
      ],
      ["POST", "/age", { status: 200, body: { category: "child" } }, { age: 0 }],
    ],
    routes:
      'app.post("/age", (req, res) => {\n  const { age } = req.body || {};\n  if (!Number.isInteger(age) || age < 0 || age > 120) {\n    return res.status(400).json({ error: "age must be a whole number from 0 to 120" });\n  }\n  const category = age <= 12 ? "child" : age <= 19 ? "teen" : age <= 59 ? "adult" : "senior";\n  res.json({ category });\n});\n',
    mistakes: ['Treating the text "8" as a valid age'],
  },
  "password-rules": {
    hidden: [
      [
        "POST",
        "/password",
        { status: 200, body: { valid: false, errors: ["a number", "a capital letter"] } },
        { password: "abcdefgh" },
      ],
      [
        "POST",
        "/password",
        { status: 200, body: { valid: true, errors: [] } },
        { password: "ABCDEFG1" },
      ],
      [
        "POST",
        "/password",
        { status: 200, body: { valid: false, errors: ["a capital letter"] } },
        { password: "abcdefg1" },
      ],
      [
        "POST",
        "/password",
        {
          status: 200,
          body: { valid: false, errors: ["at least 8 characters", "a number", "a capital letter"] },
        },
        {},
      ],
    ],
    routes:
      'app.post("/password", (req, res) => {\n  const password = String((req.body || {}).password ?? "");\n  const errors = [];\n  if (password.length < 8) errors.push("at least 8 characters");\n  if (!/[0-9]/.test(password)) errors.push("a number");\n  if (!/[A-Z]/.test(password)) errors.push("a capital letter");\n  res.json({ valid: errors.length === 0, errors });\n});\n',
    mistakes: ["Using \\d only for the digit but forgetting the capital letter rule"],
  },
  "role-enum": {
    hidden: [
      [
        "POST",
        "/role",
        { status: 422, body: { error: "role must be admin, editor or viewer" } },
        { role: "Admin" },
      ],
      [
        "POST",
        "/role",
        { status: 422, body: { error: "role must be admin, editor or viewer" } },
        {},
      ],
      ["POST", "/role", { status: 200, body: { role: "viewer" } }, { role: "viewer" }],
    ],
    routes:
      'app.post("/role", (req, res) => {\n  const { role } = req.body || {};\n  if (!["admin", "editor", "viewer"].includes(role)) {\n    return res.status(422).json({ error: "role must be admin, editor or viewer" });\n  }\n  res.json({ role });\n});\n',
    mistakes: ["Lower-casing the role, so Admin is accepted"],
  },
  "order-fields": {
    hidden: [
      [
        "POST",
        "/orders",
        { status: 400, body: { error: "qty must be a positive whole number" } },
        { item: "pen" },
      ],
      [
        "POST",
        "/orders",
        { status: 400, body: { error: "qty must be a positive whole number" } },
        { item: "pen", qty: 1.5 },
      ],
      [
        "POST",
        "/orders",
        { status: 400, body: { error: "item is required" } },
        { item: "", qty: 1 },
      ],
      [
        "POST",
        "/orders",
        { status: 400, body: { error: "qty must be a positive whole number" } },
        { item: "pen", qty: "2" },
      ],
      [
        "POST",
        "/orders",
        { status: 400, body: { error: "qty must be a positive whole number" } },
        { item: "pen", qty: 0 },
      ],
    ],
    routes:
      'app.post("/orders", (req, res) => {\n  const { item, qty } = req.body || {};\n  if (!item || typeof item !== "string") return res.status(400).json({ error: "item is required" });\n  if (!Number.isInteger(qty) || qty < 1) {\n    return res.status(400).json({ error: "qty must be a positive whole number" });\n  }\n  res.status(201).json({ item, qty });\n});\n',
    mistakes: ['Accepting the text "2" as a quantity'],
  },
  "login-token": {
    hidden: [
      ["GET", "/secret?token=nope", { status: 401, body: { error: "Invalid token" } }],
      ["GET", "/secret", { status: 401, body: { error: "Invalid token" } }],
      ["POST", "/login", { status: 401, body: { error: "Wrong user or password" } }, {}],
      [
        "POST",
        "/login",
        { status: 401, body: { error: "Wrong user or password" } },
        { user: "ravi", password: "wit123" },
      ],
    ],
    routes:
      'app.post("/login", (req, res) => {\n  const { user, password } = req.body || {};\n  if (user === "asha" && password === "wit123") return res.json({ token: "abc123" });\n  res.status(401).json({ error: "Wrong user or password" });\n});\n\napp.get("/secret", (req, res) => {\n  if (req.query.token !== "abc123") return res.status(401).json({ error: "Invalid token" });\n  res.json({ secret: 42 });\n});\n',
    mistakes: ["Sending 403 where 401 belongs"],
  },
  "admin-only": {
    hidden: [
      ["GET", "/admin?role=", { status: 401, body: { error: "Role required" } }],
      ["GET", "/admin?role=Admin", { status: 403, body: { error: "Forbidden" } }],
    ],
    routes:
      'app.get("/admin", (req, res) => {\n  const { role } = req.query;\n  if (!role) return res.status(401).json({ error: "Role required" });\n  if (role !== "admin") return res.status(403).json({ error: "Forbidden" });\n  res.json({ panel: "open" });\n});\n',
    mistakes: ["Answering 403 when the role is missing"],
  },
  "email-check": {
    hidden: [
      ["POST", "/validate", { status: 200, body: { valid: false } }, { email: "a@b" }],
      ["POST", "/validate", { status: 200, body: { valid: false } }, { email: "a b@c.in" }],
      ["POST", "/validate", { status: 200, body: { valid: false } }, { email: "@c.in" }],
      ["POST", "/validate", { status: 200, body: { valid: false } }, { email: "a@@c.in" }],
      ["POST", "/validate", { status: 200, body: { valid: true } }, { email: "x.y@z.co" }],
      ["POST", "/validate", { status: 200, body: { valid: false } }, {}],
    ],
    routes:
      'app.post("/validate", (req, res) => {\n  const email = String((req.body || {}).email ?? "");\n  res.json({ valid: /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(email) });\n});\n',
    mistakes: ["Only checking that an @ is there"],
  },
  weekday: {
    hidden: [
      [
        "GET",
        "/weekday?date=2000-01-01",
        { status: 200, body: { date: "2000-01-01", weekday: "Saturday" } },
      ],
      [
        "GET",
        "/weekday?date=2024-02-29",
        { status: 200, body: { date: "2024-02-29", weekday: "Thursday" } },
      ],
      [
        "GET",
        "/weekday?date=2023-02-29",
        { status: 400, body: { error: "date must look like 2026-12-10" } },
      ],
      ["GET", "/weekday", { status: 400, body: { error: "date must look like 2026-12-10" } }],
    ],
    routes:
      'const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];\n\napp.get("/weekday", (req, res) => {\n  const date = String(req.query.date ?? "");\n  const d = new Date(`${date}T00:00:00Z`);\n  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(date) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== date) {\n    return res.status(400).json({ error: "date must look like 2026-12-10" });\n  }\n  res.json({ date, weekday: DAYS[d.getUTCDay()] });\n});\n',
    mistakes: ["Accepting 2023-02-29 because Date rolls it over to March"],
  },
  "double-body": {
    hidden: [
      ["POST", "/double", { status: 200, body: { result: 0 } }, { n: 0 }],
      ["POST", "/double", { status: 200, body: { result: -5 } }, { n: -2.5 }],
      ["POST", "/double", { status: 400, body: { error: "n must be a number" } }, { n: null }],
      ["POST", "/double", { status: 400, body: { error: "n must be a number" } }, {}],
    ],
    routes:
      'app.post("/double", (req, res) => {\n  const { n } = req.body || {};\n  if (typeof n !== "number") return res.status(400).json({ error: "n must be a number" });\n  res.json({ result: n * 2 });\n});\n',
    mistakes: ["Using if (!n), which rejects a valid 0"],
  },
  "request-counter": {
    hidden: [["GET", "/stats", { status: 200, body: { requests: 4 } }]],
    routes:
      DATA_15 +
      "\n\n" +
      'app.use((req, res, next) => {\n  requests += 1;\n  next();\n});\n\napp.get("/hello", (req, res) => {\n  res.json({ hi: true });\n});\n\napp.get("/stats", (req, res) => {\n  res.json({ requests });\n});\n',
    mistakes: ["Forgetting to call next(), so every request hangs"],
  },
  "mounted-router": {
    hidden: [
      ["GET", "/api/v1/version", { status: 200, body: { version: 1 } }],
      ["GET", "/api/v1/ping", { status: 200, body: { pong: true } }],
    ],
    routes:
      'const api = express.Router();\n\napi.get("/ping", (req, res) => {\n  res.json({ pong: true });\n});\n\napi.get("/time", (req, res) => {\n  res.json({ time: "12:00" });\n});\n\napi.get("/version", (req, res) => {\n  res.json({ version: 1 });\n});\n\napp.use("/api/v1", api);\n',
    mistakes: ["Writing the full path inside the router as well as in app.use"],
  },
  "key-middleware": {
    hidden: [
      ["GET", "/secret?key=nope", { status: 401, body: { error: "Missing or wrong key" } }],
      ["GET", "/open?key=nope", { status: 200, body: { open: true } }],
    ],
    routes:
      'const needKey = (req, res, next) => {\n  if (req.query.key !== "wit") return res.status(401).json({ error: "Missing or wrong key" });\n  next();\n};\n\napp.get("/secret", needKey, (req, res) => {\n  res.json({ secret: 42 });\n});\n\napp.get("/open", (req, res) => {\n  res.json({ open: true });\n});\n',
    mistakes: ["Applying it with app.use, which blocks /open too"],
  },
  "error-handler": {
    hidden: [
      ["GET", "/boom", { status: 500, body: { error: "Something went wrong" } }],
      ["GET", "/ok", { status: 200, body: { ok: true } }],
    ],
    routes:
      'app.get("/ok", (req, res) => {\n  res.json({ ok: true });\n});\n\napp.get("/boom", (req, res) => {\n  throw new Error("boom");\n});\n\napp.use((err, req, res, next) => {\n  res.status(500).json({ error: "Something went wrong" });\n});\n',
    mistakes: [
      "Giving the handler only three parameters, so Express doesn't treat it as an error handler",
    ],
  },
  "method-not-allowed": {
    hidden: [
      ["POST", "/items", { status: 405, body: { error: "Method not allowed" } }],
      ["PUT", "/items", { status: 405, body: { error: "Method not allowed" } }],
      ["GET", "/items", { status: 200, body: { items: ["a", "b"] } }],
    ],
    routes:
      'app.get("/items", (req, res) => {\n  res.json({ items: ["a", "b"] });\n});\n\napp.all("/items", (req, res) => {\n  res.status(405).json({ error: "Method not allowed" });\n});\n',
    mistakes: ["Putting app.all first, so GET is blocked too"],
  },
  "path-log": {
    hidden: [["GET", "/log", { status: 200, body: ["/a", "/b", "/log", "/log"] }]],
    routes:
      DATA_16 +
      "\n\n" +
      'app.use((req, res, next) => {\n  log.push(req.path);\n  next();\n});\n\napp.get("/a", (req, res) => {\n  res.json({ ok: true });\n});\n\napp.get("/b", (req, res) => {\n  res.json({ ok: true });\n});\n\napp.get("/log", (req, res) => {\n  res.json(log);\n});\n',
    mistakes: ["Logging inside each route, so /log is missed"],
  },
  "settings-merge": {
    hidden: [
      [
        "POST",
        "/settings",
        { status: 200, body: { theme: "dark", lang: "en", size: 16 } },
        { size: 16 },
      ],
      ["POST", "/settings", { status: 200, body: { theme: "dark", lang: "en", size: 16 } }, {}],
      [
        "POST",
        "/settings",
        { status: 200, body: { theme: "dark", lang: "hi", size: 16 } },
        { lang: "hi", colour: "red" },
      ],
    ],
    routes:
      DATA_17 +
      "\n\n" +
      'app.get("/settings", (req, res) => {\n  res.json(settings);\n});\n\napp.post("/settings", (req, res) => {\n  const body = req.body || {};\n  for (const key of Object.keys(settings)) {\n    if (body[key] !== undefined) settings[key] = body[key];\n  }\n  res.json(settings);\n});\n',
    mistakes: ["Copying every key from the body, including unknown ones"],
  },
  slugify: {
    hidden: [
      ["POST", "/slug", { status: 200, body: { slug: "hi" } }, { title: "---Hi---" }],
      ["POST", "/slug", { status: 200, body: { slug: "a-b" } }, { title: "A_B" }],
      ["POST", "/slug", { status: 200, body: { slug: "2026-plan" } }, { title: "2026 Plan" }],
      ["POST", "/slug", { status: 200, body: { slug: "" } }, { title: "" }],
    ],
    routes:
      'app.post("/slug", (req, res) => {\n  const title = String((req.body || {}).title ?? "");\n  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");\n  res.json({ slug });\n});\n',
    mistakes: ["Replacing each non-letter on its own, which leaves double dashes"],
  },
  "title-case": {
    hidden: [
      ["GET", "/title?text=wITNESS%20lab", { status: 200, body: { title: "Witness Lab" } }],
      ["GET", "/title?text=%20%20a%20%20%20b%20", { status: 200, body: { title: "A B" } }],
      ["GET", "/title?text=", { status: 400, body: { error: "text is required" } }],
    ],
    routes:
      'app.get("/title", (req, res) => {\n  const text = String(req.query.text ?? "").trim();\n  if (!text) return res.status(400).json({ error: "text is required" });\n  const title = text\n    .split(/\\s+/)\n    .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())\n    .join(" ");\n  res.json({ title });\n});\n',
    mistakes: ["Splitting on a single space, which leaves empty words"],
  },
  anagram: {
    hidden: [
      [
        "POST",
        "/anagram",
        { status: 200, body: { anagram: true } },
        { a: "Dormitory", b: "dirty room" },
      ],
      ["POST", "/anagram", { status: 200, body: { anagram: false } }, { a: "", b: "" }],
      ["POST", "/anagram", { status: 200, body: { anagram: false } }, { a: "aab", b: "abb" }],
    ],
    routes:
      'const clean = (t) => String(t ?? "").toLowerCase().replace(/\\s+/g, "").split("").sort().join("");\n\napp.post("/anagram", (req, res) => {\n  const { a, b } = req.body || {};\n  const x = clean(a);\n  res.json({ anagram: x !== "" && x === clean(b) });\n});\n',
    mistakes: ["Comparing lengths only"],
  },
  initials: {
    hidden: [
      ["GET", "/initials?name=asha%20kumar%20rao", { status: 200, body: { initials: "AKR" } }],
      ["GET", "/initials?name=%20ravi%20", { status: 200, body: { initials: "R" } }],
      ["GET", "/initials?name=%20%20", { status: 400, body: { error: "name is required" } }],
    ],
    routes:
      'app.get("/initials", (req, res) => {\n  const name = String(req.query.name ?? "").trim();\n  if (!name) return res.status(400).json({ error: "name is required" });\n  res.json({ initials: name.split(/\\s+/).map((w) => w[0].toUpperCase()).join("") });\n});\n',
    mistakes: ["Not trimming, so a leading space gives an empty first word"],
  },
  truncate: {
    hidden: [
      ["GET", "/truncate?text=Hello&n=5", { status: 200, body: { text: "Hello" } }],
      ["GET", "/truncate?text=Hello&n=0", { status: 200, body: { text: "..." } }],
      ["GET", "/truncate?text=Hello&n=100", { status: 200, body: { text: "Hello" } }],
      ["GET", "/truncate?text=Hello&n=4", { status: 200, body: { text: "Hell..." } }],
    ],
    routes:
      'app.get("/truncate", (req, res) => {\n  const text = String(req.query.text ?? "");\n  const n = Number(req.query.n);\n  res.json({ text: text.length > n ? text.slice(0, n) + "..." : text });\n});\n',
    mistakes: ["Adding the dots even when the text fits"],
  },
  "median-api": {
    hidden: [
      ["POST", "/median", { status: 200, body: { median: 2.5 } }, { numbers: [4, 1, 3, 2] }],
      ["POST", "/median", { status: 200, body: { median: 5 } }, { numbers: [5] }],
      ["POST", "/median", { status: 200, body: { median: -3 } }, { numbers: [-1, -5] }],
      ["POST", "/median", { status: 200, body: { median: 6 } }, { numbers: [10, 2, 8, 4, 6] }],
      [
        "POST",
        "/median",
        { status: 400, body: { error: "numbers must be a non-empty array" } },
        {},
      ],
    ],
    routes:
      'app.post("/median", (req, res) => {\n  const { numbers } = req.body || {};\n  if (!Array.isArray(numbers) || numbers.length === 0) {\n    return res.status(400).json({ error: "numbers must be a non-empty array" });\n  }\n  const sorted = [...numbers].sort((a, b) => a - b);\n  const mid = Math.floor(sorted.length / 2);\n  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;\n  res.json({ median });\n});\n',
    mistakes: ["Sorting as text, so 10 comes before 2"],
  },
  "chunk-api": {
    hidden: [
      [
        "POST",
        "/chunk",
        { status: 200, body: [[1, 2, 3, 4, 5]] },
        { items: [1, 2, 3, 4, 5], size: 5 },
      ],
      [
        "POST",
        "/chunk",
        { status: 200, body: [[1, 2, 3, 4, 5]] },
        { items: [1, 2, 3, 4, 5], size: 10 },
      ],
      ["POST", "/chunk", { status: 200, body: [] }, { items: [], size: 3 }],
      ["POST", "/chunk", { status: 200, body: [["a"], ["b"]] }, { items: ["a", "b"], size: 1 }],
      [
        "POST",
        "/chunk",
        { status: 400, body: { error: "size must be a positive whole number" } },
        { items: [1], size: 1.5 },
      ],
    ],
    routes:
      'app.post("/chunk", (req, res) => {\n  const { items = [], size } = req.body || {};\n  if (!Number.isInteger(size) || size < 1) {\n    return res.status(400).json({ error: "size must be a positive whole number" });\n  }\n  const out = [];\n  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));\n  res.json(out);\n});\n',
    mistakes: ["Looping one at a time instead of jumping by size"],
  },
  "flatten-api": {
    hidden: [
      ["POST", "/flatten", { status: 200, body: { flat: [] } }, { list: [] }],
      ["POST", "/flatten", { status: 200, body: { flat: [] } }, { list: [[[]]] }],
      [
        "POST",
        "/flatten",
        { status: 200, body: { flat: [1, 2, 3, 4] } },
        { list: [[1], [2, [3, [4]]]] },
      ],
    ],
    routes:
      'app.post("/flatten", (req, res) => {\n  const { list = [] } = req.body || {};\n  res.json({ flat: list.flat(Infinity) });\n});\n',
    mistakes: ["Flattening only one level"],
  },
  "group-words": {
    hidden: [
      [
        "POST",
        "/group",
        { status: 200, body: { a: ["Apple", "apple"] } },
        { words: ["Apple", "apple"] },
      ],
      ["POST", "/group", { status: 200, body: {} }, { words: [] }],
      [
        "POST",
        "/group",
        { status: 200, body: { c: ["cat"], d: ["dog", "Duck"] } },
        { words: ["cat", "dog", "Duck"] },
      ],
    ],
    routes:
      'app.post("/group", (req, res) => {\n  const { words = [] } = req.body || {};\n  const groups = {};\n  for (const word of words) {\n    const key = word[0].toLowerCase();\n    (groups[key] = groups[key] || []).push(word);\n  }\n  res.json(groups);\n});\n',
    mistakes: ["Keeping the capital letter in the key, so Apple and apple split"],
  },
  "char-freq": {
    hidden: [
      ["POST", "/freq", { status: 200, body: { a: 2 } }, { text: "A a!" }],
      ["POST", "/freq", { status: 200, body: {} }, { text: "123" }],
      ["POST", "/freq", { status: 200, body: {} }, {}],
      ["POST", "/freq", { status: 200, body: { b: 3, a: 1 } }, { text: "Bab-b" }],
    ],
    routes:
      'app.post("/freq", (req, res) => {\n  const text = String((req.body || {}).text ?? "").toLowerCase();\n  const counts = {};\n  for (const ch of text) {\n    if (ch >= "a" && ch <= "z") counts[ch] = (counts[ch] || 0) + 1;\n  }\n  res.json(counts);\n});\n',
    mistakes: ["Counting spaces and digits too"],
  },
  "unique-sorted": {
    hidden: [
      ["POST", "/unique", { status: 200, body: [-1, 9, 10] }, { numbers: [10, 9, 10, -1] }],
      ["POST", "/unique", { status: 200, body: [] }, { numbers: [] }],
      ["POST", "/unique", { status: 200, body: [2] }, { numbers: [2, 2] }],
    ],
    routes:
      'app.post("/unique", (req, res) => {\n  const { numbers = [] } = req.body || {};\n  res.json([...new Set(numbers)].sort((a, b) => a - b));\n});\n',
    mistakes: ["Sorting as text, so 10 comes before 9"],
  },
  "snake-case": {
    hidden: [
      ["GET", "/snake?text=HelloWorld", { status: 200, body: { snake: "hello_world" } }],
      ["GET", "/snake?text=already_snake", { status: 200, body: { snake: "already_snake" } }],
      ["GET", "/snake?text=a1B", { status: 200, body: { snake: "a1_b" } }],
    ],
    routes:
      'app.get("/snake", (req, res) => {\n  const text = String(req.query.text ?? "");\n  const snake = text.replace(/[A-Z]/g, (ch) => "_" + ch.toLowerCase()).replace(/^_/, "");\n  res.json({ snake });\n});\n',
    mistakes: ["Adding an underscore before a leading capital"],
  },
};

export const nodePractice3Private: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, secret]) => [
    practiceId("node_express", slug),
    routeSecret(secret),
  ]),
);
