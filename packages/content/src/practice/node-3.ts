import type { Task } from "@witness/shared";
import { routeTask, type RouteSpec } from "./build.js";

export const DATA_1 =
  'const students = [\n  { id: 1, name: "Asha", marks: 91, city: "Pune" },\n  { id: 2, name: "Ravi", marks: 78, city: "Delhi" },\n  { id: 3, name: "Meena", marks: 85, city: "Pune" },\n  { id: 4, name: "Karan", marks: 62, city: "Chennai" },\n  { id: 5, name: "Divya", marks: 78, city: "Delhi" },\n];';
export const DATA_2 =
  'const tasks = [\n  { id: 1, text: "Revise joins", done: false },\n  { id: 2, text: "Push to GitHub", done: true },\n  { id: 3, text: "Read about JWT", done: false },\n];\nlet nextId = 4;';
export const DATA_3 =
  'const tasks = [\n  { id: 1, text: "Revise joins", done: false },\n  { id: 2, text: "Push to GitHub", done: true },\n  { id: 3, text: "Read about JWT", done: false },\n];';
export const DATA_4 = "let count = 0;";
export const DATA_5 = "const notes = [];\nlet nextId = 1;";
export const DATA_6 = "const stack = [];";
export const DATA_7 = "const cart = {};";
export const DATA_8 = "const votes = { python: 0, js: 0, go: 0 };";
export const DATA_9 =
  "const posts = [\n  { id: 1, likes: 3, liked: false },\n  { id: 2, likes: 0, liked: false },\n];";
export const DATA_10 = "let balance = 100;";
export const DATA_11 =
  'let todos = [\n  { id: 1, text: "A", done: false },\n  { id: 2, text: "B", done: true },\n  { id: 3, text: "C", done: false },\n  { id: 4, text: "D", done: true },\n];';
export const DATA_12 = "const users = [];";
export const DATA_13 = "const marked = new Set();";
export const DATA_14 = "let calls = 0;";
export const DATA_15 = "let requests = 0;";
export const DATA_16 = "const log = [];";
export const DATA_17 = 'const settings = { theme: "light", lang: "en", size: 14 };';

type Row = Omit<RouteSpec, "text"> & { text: string };

const rows = (list: Row[]): Task[] =>
  list.map((row) => routeTask({ ...row, text: row.text.split("\n\n") }));

/** Node.js and Express practice, third set: parameters, queries, bodies, stored data, validation and middleware. */
export const nodePractice3: Task[] = rows([
  {
    slug: "hello-name",
    title: "Say hello",
    difficulty: "easy",
    tags: ["routes", "route parameters"],
    text: 'Add `GET /hello/:name`, answering `{ "message": "Hello, Asha!" }` for `/hello/Asha`.',
    calls: [["GET", "/hello/Asha", { status: 200, body: { message: "Hello, Asha!" } }]],
    hints: [
      "A route can have a variable part.",
      "A :name part lands in req.params.name.",
      "res.json({ message: `Hello, ${req.params.name}!` })",
    ],
  },
  {
    slug: "health-check",
    title: "A health check",
    difficulty: "easy",
    tags: ["routes", "json"],
    text: 'Add `GET /health` answering `{ "status": "ok", "uptime": 1 }`. (Uptime is a fixed 1 here.)',
    calls: [["GET", "/health", { status: 200, body: { status: "ok", uptime: 1 } }]],
    hints: [
      "Health checks are small GET routes.",
      "res.json sends an object.",
      'res.json({ status: "ok", uptime: 1 })',
    ],
  },
  {
    slug: "teapot",
    title: "I'm a teapot",
    difficulty: "easy",
    tags: ["status codes", "routes"],
    text: 'Add `GET /teapot` answering the status `418` with `{ "error": "I\'m a teapot" }`.',
    calls: [["GET", "/teapot", { status: 418, body: { error: "I'm a teapot" } }]],
    hints: [
      "The status is set before the body.",
      "res.status(code) comes first, then .json.",
      'res.status(418).json({ error: "I\'m a teapot" })',
    ],
  },
  {
    slug: "colours",
    title: "A list of colours",
    difficulty: "easy",
    tags: ["routes", "json"],
    text: 'Add `GET /colours` answering the array `["red", "green", "blue"]`.',
    calls: [["GET", "/colours", { status: 200, body: ["red", "green", "blue"] }]],
    hints: [
      "JSON can be an array at the top.",
      "res.json accepts arrays too.",
      'res.json(["red", "green", "blue"])',
    ],
  },
  {
    slug: "nested-profile",
    title: "A nested profile",
    difficulty: "easy",
    tags: ["routes", "json"],
    text: 'Add `GET /profile` answering `{ "name": "Asha", "skills": ["html", "css"], "address": { "city": "Pune", "pin": "411001" } }`.',
    calls: [
      [
        "GET",
        "/profile",
        {
          status: 200,
          body: { name: "Asha", skills: ["html", "css"], address: { city: "Pune", pin: "411001" } },
        },
      ],
    ],
    hints: [
      "JSON can nest objects and arrays.",
      "Keep the pin as text.",
      "Build the object literally.",
    ],
  },
  {
    slug: "two-routes-one-path",
    title: "One path, two methods",
    difficulty: "medium",
    tags: ["routes", "post"],
    text: 'Add `GET /ping` answering `{ "method": "GET" }` and `POST /ping` answering `{ "method": "POST" }`.',
    calls: [
      ["GET", "/ping", { status: 200, body: { method: "GET" } }],
      ["POST", "/ping", { status: 200, body: { method: "POST" } }],
    ],
    hints: [
      "A path can have a handler per method.",
      "app.get and app.post are separate.",
      "Define both routes.",
    ],
  },
  {
    slug: "route-order",
    title: "Order matters",
    difficulty: "medium",
    tags: ["routes", "route parameters"],
    text: 'Add `GET /courses/new` answering `{ "form": true }` and `GET /courses/:id` answering `{ "id": "7" }` for `/courses/7`. The word `new` must not be taken as an id.',
    calls: [
      ["GET", "/courses/new", { status: 200, body: { form: true } }],
      ["GET", "/courses/7", { status: 200, body: { id: "7" } }],
    ],
    hints: [
      "Express tries routes top to bottom.",
      "The specific route must come first.",
      "Define /courses/new before /courses/:id.",
    ],
  },
  {
    slug: "add-params",
    title: "Add from the path",
    difficulty: "easy",
    tags: ["route parameters"],
    text: 'Add `GET /add/:a/:b` answering `{ "sum": 7 }` for `/add/3/4`.',
    calls: [["GET", "/add/3/4", { status: 200, body: { sum: 7 } }]],
    hints: [
      "Path parts arrive as text.",
      "Convert with Number() before adding.",
      "Number(req.params.a) + Number(req.params.b)",
    ],
  },
  {
    slug: "multiply-params",
    title: "Multiply with a check",
    difficulty: "medium",
    tags: ["route parameters", "validation"],
    text: 'Add `GET /times/:a/:b` answering `{ "product": 12 }` for `/times/3/4`. If either is not a number answer 400 with `{ "error": "numbers only" }`.',
    calls: [
      ["GET", "/times/3/4", { status: 200, body: { product: 12 } }],
      ["GET", "/times/x/4", { status: 400, body: { error: "numbers only" } }],
    ],
    hints: ["Check both numbers.", "Number('x') is NaN.", "Return early with the 400."],
  },
  {
    slug: "divide-zero",
    title: "Divide safely",
    difficulty: "medium",
    tags: ["route parameters", "status codes"],
    text: 'Add `GET /divide/:a/:b` answering `{ "result": 2.5 }` for `/divide/5/2`. Dividing by zero answers 400 with `{ "error": "cannot divide by zero" }`.',
    calls: [
      ["GET", "/divide/5/2", { status: 200, body: { result: 2.5 } }],
      ["GET", "/divide/5/0", { status: 400, body: { error: "cannot divide by zero" } }],
    ],
    hints: [
      "The divisor is the second number.",
      "Check it before dividing.",
      "Only b === 0 is the problem.",
    ],
  },
  {
    slug: "even-odd",
    title: "Even or odd",
    difficulty: "easy",
    tags: ["route parameters"],
    text: 'Add `GET /parity/:n` answering `{ "n": 7, "parity": "odd" }` for `/parity/7` and `"even"` for even numbers.',
    calls: [
      ["GET", "/parity/7", { status: 200, body: { n: 7, parity: "odd" } }],
      ["GET", "/parity/10", { status: 200, body: { n: 10, parity: "even" } }],
    ],
    hints: [
      "% gives the remainder.",
      "Negative numbers have negative remainders.",
      "Use Math.abs(n) % 2.",
    ],
  },
  {
    slug: "leap-year",
    title: "Leap year",
    difficulty: "medium",
    tags: ["route parameters"],
    text: 'Add `GET /leap/:year` answering `{ "year": 2024, "leap": true }`. A leap year divides by 4, except centuries, which must divide by 400.',
    calls: [
      ["GET", "/leap/2024", { status: 200, body: { year: 2024, leap: true } }],
      ["GET", "/leap/2023", { status: 200, body: { year: 2023, leap: false } }],
    ],
    hints: [
      "Three rules, in this order.",
      "Divisible by 4 and not by 100, or by 400.",
      "(y % 4 === 0 && y % 100 !== 0) || y % 400 === 0",
    ],
  },
  {
    slug: "factorial",
    title: "Factorial",
    difficulty: "medium",
    tags: ["route parameters", "validation"],
    text: 'Add `GET /factorial/:n` answering `{ "n": 5, "factorial": 120 }`. Only whole numbers from 0 to 15 are allowed; anything else answers 400 with `{ "error": "n must be a whole number from 0 to 15" }`.',
    calls: [
      ["GET", "/factorial/5", { status: 200, body: { n: 5, factorial: 120 } }],
      [
        "GET",
        "/factorial/16",
        { status: 400, body: { error: "n must be a whole number from 0 to 15" } },
      ],
    ],
    hints: [
      "Validate first, then compute.",
      "Number.isInteger rejects 2.5 and NaN.",
      "Start the product at 1 so 0! is 1.",
    ],
  },
  {
    slug: "fibonacci",
    title: "A Fibonacci number",
    difficulty: "medium",
    tags: ["route parameters", "validation"],
    text: 'Add `GET /fib/:n` answering `{ "n": 10, "fib": 55 }` (fib(0) = 0, fib(1) = 1). A negative or non-whole n answers 400 with `{ "error": "bad n" }`.',
    calls: [
      ["GET", "/fib/10", { status: 200, body: { n: 10, fib: 55 } }],
      ["GET", "/fib/-2", { status: 400, body: { error: "bad n" } }],
    ],
    hints: ["A loop is enough.", "Keep the last two values.", "[a, b] = [b, a + b]"],
  },
  {
    slug: "gcd-route",
    title: "Greatest common divisor",
    difficulty: "hard",
    tags: ["route parameters"],
    text: 'Add `GET /gcd/:a/:b` answering `{ "gcd": 6 }` for `/gcd/12/18`. Both numbers are positive whole numbers.',
    calls: [["GET", "/gcd/12/18", { status: 200, body: { gcd: 6 } }]],
    hints: [
      "Euclid's way: replace (a, b) with (b, a % b).",
      "Stop when b is 0.",
      "The answer is a.",
    ],
  },
  {
    slug: "repeat-word",
    title: "Repeat a word",
    difficulty: "medium",
    tags: ["route parameters", "validation"],
    text: 'Add `GET /repeat/:word/:times` answering `{ "result": ["hi", "hi", "hi"] }` for `/repeat/hi/3`. `times` must be a whole number from 1 to 10, else 400 with `{ "error": "times must be 1 to 10" }`.',
    calls: [
      ["GET", "/repeat/hi/3", { status: 200, body: { result: ["hi", "hi", "hi"] } }],
      ["GET", "/repeat/hi/11", { status: 400, body: { error: "times must be 1 to 10" } }],
    ],
    hints: ["Validate first.", "Array(n).fill(value) makes n copies.", "Answer the array."],
  },
  {
    slug: "file-path",
    title: "Two parameters",
    difficulty: "easy",
    tags: ["route parameters"],
    text: 'Add `GET /files/:folder/:name` answering `{ "path": "docs/notes.txt" }` for `/files/docs/notes.txt`.',
    calls: [["GET", "/files/docs/notes.txt", { status: 200, body: { path: "docs/notes.txt" } }]],
    hints: [
      "Each :part ends at the next slash.",
      "Two parameters, two names.",
      "Join them with a slash.",
    ],
  },
  {
    slug: "optional-param",
    title: "An optional part",
    difficulty: "hard",
    tags: ["route parameters"],
    text: 'Add `GET /greet` answering `{ "message": "Hello, stranger!" }` and `GET /greet/:name` answering `{ "message": "Hello, Asha!" }` for `/greet/Asha`.',
    calls: [
      ["GET", "/greet", { status: 200, body: { message: "Hello, stranger!" } }],
      ["GET", "/greet/Asha", { status: 200, body: { message: "Hello, Asha!" } }],
    ],
    hints: [
      "Two small routes are simplest.",
      "One has no parameter.",
      "Each sends its own message.",
    ],
  },
  {
    slug: "sum-query",
    title: "Sum from the query",
    difficulty: "easy",
    tags: ["query strings"],
    text: 'Add `GET /sum?a=2&b=3` answering `{ "sum": 5 }`.',
    calls: [["GET", "/sum?a=2&b=3", { status: 200, body: { sum: 5 } }]],
    hints: [
      "Query values are text.",
      "Convert them first.",
      "Number(req.query.a) + Number(req.query.b)",
    ],
  },
  {
    slug: "default-name",
    title: "A default value",
    difficulty: "easy",
    tags: ["query strings"],
    text: 'Add `GET /hi?name=Asha` answering `{ "message": "Hi, Asha" }`. With no name use `friend`.',
    calls: [
      ["GET", "/hi?name=Asha", { status: 200, body: { message: "Hi, Asha" } }],
      ["GET", "/hi", { status: 200, body: { message: "Hi, friend" } }],
    ],
    hints: [
      "A missing query value is undefined.",
      "|| picks the second when the first is empty.",
      'req.query.name || "friend"',
    ],
  },
  {
    slug: "clamp-query",
    title: "Keep it in range",
    difficulty: "medium",
    tags: ["query strings", "validation"],
    text: 'Add `GET /clamp?n=15&min=0&max=10` answering `{ "result": 10 }`: n squeezed into the range from min to max.',
    calls: [
      ["GET", "/clamp?n=15&min=0&max=10", { status: 200, body: { result: 10 } }],
      ["GET", "/clamp?n=-5&min=0&max=10", { status: 200, body: { result: 0 } }],
    ],
    hints: [
      "Two steps: not below min, not above max.",
      "Math.max(n, min) raises it.",
      "Math.min(…, max) lowers it.",
    ],
  },
  {
    slug: "range-list",
    title: "A range of numbers",
    difficulty: "medium",
    tags: ["query strings", "validation"],
    text: 'Add `GET /range?from=3&to=6` answering `[3, 4, 5, 6]`. If `to` is smaller than `from` answer 400 with `{ "error": "to must not be smaller than from" }`.',
    calls: [
      ["GET", "/range?from=3&to=6", { status: 200, body: [3, 4, 5, 6] }],
      [
        "GET",
        "/range?from=5&to=2",
        { status: 400, body: { error: "to must not be smaller than from" } },
      ],
    ],
    hints: ["Check the order first.", "Loop with <=.", "Push each number."],
  },
  {
    slug: "flag-query",
    title: "A true or false flag",
    difficulty: "medium",
    tags: ["query strings"],
    text: 'Add `GET /shout?text=hi&loud=true` answering `{ "text": "HI" }`. When `loud` is anything other than the text `true` the text stays as it is.',
    calls: [
      ["GET", "/shout?text=hi&loud=true", { status: 200, body: { text: "HI" } }],
      ["GET", "/shout?text=hi", { status: 200, body: { text: "hi" } }],
    ],
    hints: [
      "Query values are always text.",
      'The text "false" counts as true in an if.',
      'Compare with the string "true".',
    ],
  },
  {
    slug: "students-min",
    title: "Students above a mark",
    difficulty: "medium",
    tags: ["query strings", "arrays"],
    given: DATA_1,
    text: "Add `GET /students?min=80` answering the students whose marks are at least `min`, in the original order. Without min, answer all of them.",
    calls: [
      [
        "GET",
        "/students?min=80",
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
    hints: [
      "filter keeps what passes.",
      "A missing min should keep everyone.",
      "Default min to 0.",
    ],
  },
  {
    slug: "students-city",
    title: "Students by city",
    difficulty: "medium",
    tags: ["query strings", "arrays"],
    given: DATA_1,
    text: "Add `GET /students?city=Pune` answering the students of that city (ignoring upper and lower case). No city means everyone.",
    calls: [
      [
        "GET",
        "/students?city=Pune",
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
    hints: [
      "No city means no filter.",
      "Lower-case both sides.",
      "Return early for the plain list.",
    ],
  },
  {
    slug: "students-both",
    title: "Two filters together",
    difficulty: "hard",
    tags: ["query strings", "arrays"],
    given: DATA_1,
    text: 'Add `GET /students` that accepts `city` and `min` together (either may be missing) and answers the students who match every filter given. City ignores case; min is "marks at least".',
    calls: [
      [
        "GET",
        "/students?city=Delhi&min=78",
        {
          status: 200,
          body: [
            { id: 2, name: "Ravi", marks: 78, city: "Delhi" },
            { id: 5, name: "Divya", marks: 78, city: "Delhi" },
          ],
        },
      ],
      [
        "GET",
        "/students?min=90",
        { status: 200, body: [{ id: 1, name: "Asha", marks: 91, city: "Pune" }] },
      ],
    ],
    hints: [
      "Apply each filter only if it was given.",
      "Narrow the list step by step.",
      "Start from the whole list.",
    ],
  },
  {
    slug: "students-limit",
    title: "A page of students",
    difficulty: "hard",
    tags: ["query strings", "pagination"],
    given: DATA_1,
    text: 'Add `GET /students?page=1&size=2` answering `{ "page": 1, "size": 2, "total": 5, "items": [...] }` with that page of students (pages start at 1). Defaults: page 1, size 3.',
    calls: [
      [
        "GET",
        "/students?page=2&size=2",
        {
          status: 200,
          body: {
            page: 2,
            size: 2,
            total: 5,
            items: [
              { id: 3, name: "Meena", marks: 85, city: "Pune" },
              { id: 4, name: "Karan", marks: 62, city: "Chennai" },
            ],
          },
        },
      ],
      [
        "GET",
        "/students",
        {
          status: 200,
          body: {
            page: 1,
            size: 3,
            total: 5,
            items: [
              { id: 1, name: "Asha", marks: 91, city: "Pune" },
              { id: 2, name: "Ravi", marks: 78, city: "Delhi" },
              { id: 3, name: "Meena", marks: 85, city: "Pune" },
            ],
          },
        },
      ],
    ],
    hints: ["The first page starts at index 0.", "slice(start, end)", "start = (page - 1) * size"],
  },
  {
    slug: "students-sort",
    title: "Sort by a field",
    difficulty: "hard",
    tags: ["query strings", "sorting", "validation"],
    given: DATA_1,
    text: 'Add `GET /students/sorted?by=marks` answering the students sorted by that field, smallest first (text fields A to Z). `by` can be `name`, `marks` or `city`; anything else answers 400 with `{ "error": "cannot sort by that" }`. Ties keep their original order.',
    calls: [
      [
        "GET",
        "/students/sorted?by=marks",
        {
          status: 200,
          body: [
            { id: 4, name: "Karan", marks: 62, city: "Chennai" },
            { id: 2, name: "Ravi", marks: 78, city: "Delhi" },
            { id: 5, name: "Divya", marks: 78, city: "Delhi" },
            { id: 3, name: "Meena", marks: 85, city: "Pune" },
            { id: 1, name: "Asha", marks: 91, city: "Pune" },
          ],
        },
      ],
      ["GET", "/students/sorted?by=age", { status: 400, body: { error: "cannot sort by that" } }],
    ],
    hints: [
      "Check the field is allowed.",
      "Copy the array before sorting.",
      "Compare with < and > so numbers and text both work.",
    ],
  },
  {
    slug: "student-by-id",
    title: "One student",
    difficulty: "easy",
    tags: ["route parameters", "status codes"],
    given: DATA_1,
    text: 'Add `GET /students/:id` answering that student, or 404 with `{ "error": "Student not found" }`.',
    calls: [
      [
        "GET",
        "/students/3",
        { status: 200, body: { id: 3, name: "Meena", marks: 85, city: "Pune" } },
      ],
      ["GET", "/students/99", { status: 404, body: { error: "Student not found" } }],
    ],
    hints: [
      "find returns one item or undefined.",
      "The id in the URL is text.",
      "Convert it before comparing.",
    ],
  },
  {
    slug: "top-student",
    title: "The topper",
    difficulty: "easy",
    tags: ["arrays"],
    given: DATA_1,
    text: "Add `GET /top` answering the student with the highest marks.",
    calls: [
      ["GET", "/top", { status: 200, body: { id: 1, name: "Asha", marks: 91, city: "Pune" } }],
    ],
    hints: ["reduce can keep the best so far.", "Compare marks.", "Answer the whole object."],
  },
  {
    slug: "average-marks",
    title: "The average",
    difficulty: "easy",
    tags: ["arrays"],
    given: DATA_1,
    text: 'Add `GET /average` answering `{ "average": 78.8 }`: the mean of all marks, rounded to one decimal.',
    calls: [["GET", "/average", { status: 200, body: { average: 78.8 } }]],
    hints: [
      "Add up the marks, divide by how many.",
      "Round to one decimal.",
      "Math.round(x * 10) / 10",
    ],
  },
  {
    slug: "names-only",
    title: "Just the names",
    difficulty: "easy",
    tags: ["arrays"],
    given: DATA_1,
    text: "Add `GET /names` answering an array of the student names.",
    calls: [["GET", "/names", { status: 200, body: ["Asha", "Ravi", "Meena", "Karan", "Divya"] }]],
    hints: ["map picks one field.", "students.map((s) => s.name)", "res.json takes the array."],
  },
  {
    slug: "cities-unique",
    title: "Which cities",
    difficulty: "medium",
    tags: ["arrays"],
    given: DATA_1,
    text: "Add `GET /cities` answering the cities students come from, each once, in order of first appearance.",
    calls: [["GET", "/cities", { status: 200, body: ["Pune", "Delhi", "Chennai"] }]],
    hints: ["A Set keeps each value once.", "Spread it back into an array.", "[...new Set(list)]"],
  },
  {
    slug: "count-by-city",
    title: "Count per city",
    difficulty: "hard",
    tags: ["arrays", "json"],
    given: DATA_1,
    text: 'Add `GET /cities/count` answering an object that counts students per city, like `{ "Pune": 2, ... }`.',
    calls: [["GET", "/cities/count", { status: 200, body: { Pune: 2, Delhi: 2, Chennai: 1 } }]],
    hints: [
      "Use the city as a key.",
      "Start from 0 when the key is new.",
      "counts[city] = (counts[city] || 0) + 1",
    ],
  },
  {
    slug: "ranking",
    title: "A leaderboard",
    difficulty: "hard",
    tags: ["arrays", "sorting"],
    given: DATA_1,
    text: 'Add `GET /ranking` answering `[{ "rank": 1, "name": "Asha", "marks": 91 }, ...]`: students from highest to lowest marks. Equal marks share a rank, and the next rank skips (91, 85, 78, 78, 62 get ranks 1, 2, 3, 3, 5).',
    calls: [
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
    hints: [
      "Sort a copy, highest first.",
      "A rank is the position of the first student with the same marks, plus 1.",
      "findIndex gives that position.",
    ],
  },
  {
    slug: "pass-fail",
    title: "Pass or fail",
    difficulty: "medium",
    tags: ["arrays", "json"],
    given: DATA_1,
    text: 'Add `GET /results` answering `{ "passed": [...], "failed": [...] }` with the names of students who scored 70 or more and those below.',
    calls: [
      [
        "GET",
        "/results",
        { status: 200, body: { passed: ["Asha", "Ravi", "Meena", "Divya"], failed: ["Karan"] } },
      ],
    ],
    hints: ["Two filters.", "Then map to names.", ">= 70 passes."],
  },
  {
    slug: "find-by-name",
    title: "Search by name",
    difficulty: "medium",
    tags: ["query strings", "strings"],
    given: DATA_1,
    text: 'Add `GET /find?q=an` answering the students whose name contains `q` (ignoring case). With no q, answer 400 with `{ "error": "q is required" }`.',
    calls: [
      [
        "GET",
        "/find?q=an",
        { status: 200, body: [{ id: 4, name: "Karan", marks: 62, city: "Chennai" }] },
      ],
      ["GET", "/find", { status: 400, body: { error: "q is required" } }],
    ],
    hints: [
      "includes looks anywhere in the text.",
      "Lower-case both.",
      "Reject a missing or empty q.",
    ],
  },
  {
    slug: "min-max-marks",
    title: "Lowest and highest",
    difficulty: "easy",
    tags: ["arrays", "json"],
    given: DATA_1,
    text: 'Add `GET /range-marks` answering `{ "min": 62, "max": 91 }`.',
    calls: [["GET", "/range-marks", { status: 200, body: { min: 62, max: 91 } }]],
    hints: [
      "Math.min takes separate numbers.",
      "Spread the array with ...",
      "Collect the marks first.",
    ],
  },
  {
    slug: "tasks-create",
    title: "Create a task",
    difficulty: "medium",
    tags: ["post", "json bodies", "status codes"],
    given: DATA_2,
    text: 'Add `GET /tasks` (all tasks) and `POST /tasks` with a body like `{ "text": "Sleep" }`. A new task gets the next id and `done: false`, and is answered with status 201. The text is tidied of spaces at both ends; empty or missing text answers 400 with `{ "error": "text is required" }`.',
    calls: [
      [
        "POST",
        "/tasks",
        { status: 201, body: { id: 4, text: "Sleep", done: false } },
        { text: "Sleep" },
      ],
      ["POST", "/tasks", { status: 400, body: { error: "text is required" } }, { text: "" }],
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
          ],
        },
      ],
    ],
    hints: [
      "The body is in req.body.",
      "Keep a counter for the next id.",
      "res.status(201).json(task)",
    ],
  },
  {
    slug: "task-by-id",
    title: "Find a task",
    difficulty: "easy",
    tags: ["route parameters", "status codes"],
    given: DATA_3,
    text: 'Add `GET /tasks/:id` answering that task, or 404 with `{ "error": "Task not found" }`.',
    calls: [
      ["GET", "/tasks/2", { status: 200, body: { id: 2, text: "Push to GitHub", done: true } }],
      ["GET", "/tasks/9", { status: 404, body: { error: "Task not found" } }],
    ],
    hints: [
      "find gives one item or undefined.",
      "Convert the id first.",
      "Answer 404 when nothing is found.",
    ],
  },
  {
    slug: "task-patch",
    title: "Change part of a task",
    difficulty: "hard",
    tags: ["patch", "json bodies", "validation"],
    given: DATA_3,
    text: 'Add `PATCH /tasks/:id`. The body may hold `text` and/or `done`; only the fields sent change. Answer the updated task. A `done` that is not true or false answers 400 with `{ "error": "done must be true or false" }`; an unknown id answers 404 with `{ "error": "Task not found" }`.',
    calls: [
      [
        "PATCH",
        "/tasks/1",
        { status: 200, body: { id: 1, text: "Revise joins", done: true } },
        { done: true },
      ],
      ["PATCH", "/tasks/9", { status: 404, body: { error: "Task not found" } }, { done: true }],
    ],
    hints: [
      "Change only what was sent.",
      "Check the type of done before using it.",
      "Mutate the found task.",
    ],
  },
  {
    slug: "task-delete",
    title: "Delete a task",
    difficulty: "medium",
    tags: ["delete", "status codes"],
    given: DATA_3,
    text: 'Add `GET /tasks` and `DELETE /tasks/:id`. A delete answers `{ "deleted": 2 }` (the id) and removes the task; an unknown id answers 404 with `{ "error": "Task not found" }`.',
    calls: [
      ["DELETE", "/tasks/2", { status: 200, body: { deleted: 2 } }],
      [
        "GET",
        "/tasks",
        {
          status: 200,
          body: [
            { id: 1, text: "Revise joins", done: false },
            { id: 3, text: "Read about JWT", done: false },
          ],
        },
      ],
    ],
    hints: ["findIndex says where it is.", "splice(index, 1) removes it.", "Answer 404 for -1."],
  },
  {
    slug: "task-replace",
    title: "Replace a task",
    difficulty: "hard",
    tags: ["put", "json bodies", "validation"],
    given: DATA_3,
    text: 'Add `PUT /tasks/:id`. The body must have a non-empty string `text` and a boolean `done`, else 400 with `{ "error": "text and done are required" }`. It replaces the task (keeping its id) and answers it; an unknown id answers 404 with `{ "error": "Task not found" }`.',
    calls: [
      [
        "PUT",
        "/tasks/3",
        { status: 200, body: { id: 3, text: "Read JWT docs", done: true } },
        { text: "Read JWT docs", done: true },
      ],
      [
        "PUT",
        "/tasks/3",
        { status: 400, body: { error: "text and done are required" } },
        { text: "x" },
      ],
    ],
    hints: ["PUT replaces everything but the id.", "Check both fields first.", "Keep the old id."],
  },
  {
    slug: "task-toggle",
    title: "Flip done",
    difficulty: "medium",
    tags: ["post", "route parameters"],
    given: DATA_3,
    text: 'Add `POST /tasks/:id/toggle` that flips `done` on that task and answers it. Unknown id: 404 with `{ "error": "Task not found" }`.',
    calls: [
      [
        "POST",
        "/tasks/1/toggle",
        { status: 200, body: { id: 1, text: "Revise joins", done: true } },
      ],
      [
        "POST",
        "/tasks/2/toggle",
        { status: 200, body: { id: 2, text: "Push to GitHub", done: false } },
      ],
    ],
    hints: ["The server remembers between requests.", "Flip it with !", "Answer the changed task."],
  },
  {
    slug: "counter-api",
    title: "A shared counter",
    difficulty: "easy",
    tags: ["post", "routes"],
    given: DATA_4,
    text: 'Add `GET /counter` answering `{ "count": 0 }`, `POST /counter/inc` and `POST /counter/dec` that change it by one and answer the new count, and `POST /counter/reset` that sets it back to 0.',
    calls: [
      ["POST", "/counter/inc", { status: 200, body: { count: 1 } }],
      ["POST", "/counter/inc", { status: 200, body: { count: 2 } }],
      ["GET", "/counter", { status: 200, body: { count: 2 } }],
      ["POST", "/counter/reset", { status: 200, body: { count: 0 } }],
    ],
    hints: [
      "Data outside the handler lives on.",
      "Each route changes the same variable.",
      "Answer { count }.",
    ],
  },
  {
    slug: "notes-create",
    title: "Notes with ids",
    difficulty: "medium",
    tags: ["post", "json bodies"],
    given: DATA_5,
    text: 'Add `POST /notes` with `{ "text": "..." }` that stores the trimmed text with the next id (starting at 1) and answers `{ "id": 1, "text": "..." }` with status 201. Blank text answers 400 with `{ "error": "text is required" }`. Add `GET /notes/:id` answering the note or 404 with `{ "error": "Note not found" }`.',
    calls: [
      ["POST", "/notes", { status: 201, body: { id: 1, text: "Buy pens" } }, { text: "Buy pens" }],
      ["GET", "/notes/1", { status: 200, body: { id: 1, text: "Buy pens" } }],
      ["GET", "/notes/2", { status: 404, body: { error: "Note not found" } }],
    ],
    hints: ["Keep a separate counter.", "Trim before storing.", "Answer with 201."],
  },
  {
    slug: "stack-api",
    title: "A stack over HTTP",
    difficulty: "hard",
    tags: ["post", "arrays", "status codes"],
    given: DATA_6,
    text: 'Build a stack. `POST /stack/push` with `{ "value": ... }` pushes it and answers `{ "size": 1 }` (status 201). `POST /stack/pop` removes and answers `{ "value": ... }`; `GET /stack/peek` answers the top without removing it. When the stack is empty both answer 404 with `{ "error": "Stack is empty" }`.',
    calls: [
      ["POST", "/stack/push", { status: 201, body: { size: 1 } }, { value: 1 }],
      ["POST", "/stack/push", { status: 201, body: { size: 2 } }, { value: 2 }],
      ["POST", "/stack/pop", { status: 200, body: { value: 2 } }],
      ["GET", "/stack/peek", { status: 200, body: { value: 1 } }],
    ],
    hints: [
      "push and pop work at the end.",
      "peek reads without removing.",
      "Check for empty first.",
    ],
  },
  {
    slug: "cart-merge",
    title: "A shopping cart",
    difficulty: "hard",
    tags: ["post", "json bodies", "validation"],
    given: DATA_7,
    text: 'Add `POST /cart` with `{ "item": "pen", "qty": 2 }` (qty defaults to 1). Adding an item that is already there adds to its quantity. Answer `{ "item": "pen", "qty": <total for that item> }`. A missing item answers 400 with `{ "error": "item is required" }`; a qty that is not a positive whole number answers 400 with `{ "error": "bad qty" }`. Add `GET /cart` answering `{ "items": { "pen": 3 }, "count": 3 }` where count is the sum of all quantities.',
    calls: [
      ["POST", "/cart", { status: 200, body: { item: "pen", qty: 2 } }, { item: "pen", qty: 2 }],
      ["POST", "/cart", { status: 200, body: { item: "pen", qty: 3 } }, { item: "pen" }],
      ["GET", "/cart", { status: 200, body: { items: { pen: 3 }, count: 3 } }],
    ],
    hints: ["An object can count items by name.", "Default qty to 1.", "Check item before qty."],
  },
  {
    slug: "votes-api",
    title: "A poll API",
    difficulty: "medium",
    tags: ["post", "route parameters", "status codes"],
    given: DATA_8,
    text: 'Add `POST /vote/:option` that adds a vote and answers `{ "option": "js", "votes": 1 }`. An option that isn\'t in `votes` answers 404 with `{ "error": "Unknown option" }`. Add `GET /votes` answering `{ "votes": {...}, "total": 2 }`.',
    calls: [
      ["POST", "/vote/js", { status: 200, body: { option: "js", votes: 1 } }],
      ["POST", "/vote/js", { status: 200, body: { option: "js", votes: 2 } }],
      ["GET", "/votes", { status: 200, body: { votes: { python: 0, js: 2, go: 0 }, total: 2 } }],
      ["POST", "/vote/rust", { status: 404, body: { error: "Unknown option" } }],
    ],
    hints: [
      "Check the option is a known key.",
      "in tells whether a key exists.",
      "Add the votes up for the total.",
    ],
  },
  {
    slug: "like-api",
    title: "Like and unlike",
    difficulty: "medium",
    tags: ["post", "route parameters"],
    given: DATA_9,
    text: 'Add `POST /posts/:id/like`. Each call flips the post\'s `liked` and moves `likes` by one (up when liking, down when unliking). Answer `{ "id": 1, "likes": 4, "liked": true }`. Unknown post: 404 with `{ "error": "Post not found" }`.',
    calls: [
      ["POST", "/posts/1/like", { status: 200, body: { id: 1, likes: 4, liked: true } }],
      ["POST", "/posts/1/like", { status: 200, body: { id: 1, likes: 3, liked: false } }],
    ],
    hints: ["Flip liked first.", "Then move likes up or down.", "Answer the post itself."],
  },
  {
    slug: "bank-api",
    title: "A bank balance",
    difficulty: "hard",
    tags: ["post", "json bodies", "validation"],
    given: DATA_10,
    text: 'Add `GET /balance` answering `{ "balance": 100 }`, `POST /deposit` and `POST /withdraw` with `{ "amount": 50 }`, answering the new `{ "balance": ... }`. An amount that is not a positive number answers 400 with `{ "error": "amount must be positive" }`. Withdrawing more than the balance answers 400 with `{ "error": "Not enough money" }` and changes nothing.',
    calls: [
      ["POST", "/deposit", { status: 200, body: { balance: 150 } }, { amount: 50 }],
      ["POST", "/withdraw", { status: 200, body: { balance: 120 } }, { amount: 30 }],
      ["POST", "/withdraw", { status: 400, body: { error: "Not enough money" } }, { amount: 500 }],
      ["GET", "/balance", { status: 200, body: { balance: 120 } }],
    ],
    hints: [
      "Check the amount before anything else.",
      "Compare with the balance before subtracting.",
      "Return after sending an error.",
    ],
  },
  {
    slug: "clear-done",
    title: "Clear finished todos",
    difficulty: "medium",
    tags: ["delete", "arrays"],
    given: DATA_11,
    text: 'Add `GET /todos` (all todos) and `DELETE /todos/done`, which removes every finished todo and answers `{ "removed": 2 }` with how many went.',
    calls: [
      [
        "GET",
        "/todos",
        {
          status: 200,
          body: [
            { id: 1, text: "A", done: false },
            { id: 2, text: "B", done: true },
            { id: 3, text: "C", done: false },
            { id: 4, text: "D", done: true },
          ],
        },
      ],
      ["DELETE", "/todos/done", { status: 200, body: { removed: 2 } }],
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
    hints: [
      "filter builds a new array.",
      "The variable must be able to change.",
      "Count the difference in length.",
    ],
  },
  {
    slug: "unique-users",
    title: "No double sign-ups",
    difficulty: "hard",
    tags: ["post", "status codes", "validation"],
    given: DATA_12,
    text: 'Add `POST /users` with `{ "email": "..." }`. The email is stored tidied and in lower case, and answered as `{ "email": "asha@mail.com" }` with status 201. An email without `@` answers 400 with `{ "error": "Invalid email" }`; one already stored answers 409 with `{ "error": "Email already used" }`. Add `GET /users` answering the stored emails in order.',
    calls: [
      [
        "POST",
        "/users",
        { status: 201, body: { email: "asha@mail.com" } },
        { email: "Asha@Mail.com" },
      ],
      [
        "POST",
        "/users",
        { status: 409, body: { error: "Email already used" } },
        { email: "asha@mail.com" },
      ],
      ["POST", "/users", { status: 400, body: { error: "Invalid email" } }, { email: "nope" }],
    ],
    hints: ["Tidy the email first.", "409 means a conflict.", "Compare the tidied version."],
  },
  {
    slug: "bookmarks",
    title: "Bookmarks",
    difficulty: "medium",
    tags: ["post", "route parameters", "validation"],
    given: DATA_13,
    text: 'Add `POST /bookmarks/:id` that toggles a bookmark and answers `{ "id": 5, "bookmarked": true }` (or false when removed). A non-numeric id answers 400 with `{ "error": "id must be a number" }`. Add `GET /bookmarks` answering the bookmarked ids as an array, smallest first.',
    calls: [
      ["POST", "/bookmarks/5", { status: 200, body: { id: 5, bookmarked: true } }],
      ["POST", "/bookmarks/2", { status: 200, body: { id: 2, bookmarked: true } }],
      ["GET", "/bookmarks", { status: 200, body: [2, 5] }],
    ],
    hints: ["A Set is a good fit.", "has, add and delete.", "Sort with (a, b) => a - b."],
  },
  {
    slug: "rate-limit",
    title: "Too many requests",
    difficulty: "medium",
    tags: ["status codes", "routes"],
    given: DATA_14,
    text: 'Add `GET /limited`. The first three calls answer `{ "call": 1 }`, `{ "call": 2 }`, `{ "call": 3 }`. Every later call answers 429 with `{ "error": "Too many requests" }`.',
    calls: [
      ["GET", "/limited", { status: 200, body: { call: 1 } }],
      ["GET", "/limited", { status: 200, body: { call: 2 } }],
      ["GET", "/limited", { status: 200, body: { call: 3 } }],
      ["GET", "/limited", { status: 429, body: { error: "Too many requests" } }],
    ],
    hints: [
      "Count calls outside the handler.",
      "429 is Too Many Requests.",
      "Check the count before answering.",
    ],
  },
  {
    slug: "signup-errors",
    title: "All the errors at once",
    difficulty: "hard",
    tags: ["post", "validation", "status codes"],
    text: 'Add `POST /signup` with `{ "name", "email", "password" }`. Collect every problem and answer 400 with `{ "errors": [...] }`: `"name is required"` (empty or missing), `"email is invalid"` (no `@`), `"password must be at least 6 characters"`, in that order. If all is well answer 201 with `{ "message": "Welcome, Asha!" }`.',
    calls: [
      [
        "POST",
        "/signup",
        { status: 201, body: { message: "Welcome, Asha!" } },
        { name: "Asha", email: "a@b.in", password: "secret1" },
      ],
      [
        "POST",
        "/signup",
        {
          status: 400,
          body: {
            errors: [
              "name is required",
              "email is invalid",
              "password must be at least 6 characters",
            ],
          },
        },
        {},
      ],
    ],
    hints: [
      "Collect errors in an array.",
      "Send them all once, at the end.",
      "No errors means success.",
    ],
  },
  {
    slug: "age-category",
    title: "Age groups",
    difficulty: "medium",
    tags: ["post", "validation"],
    text: 'Add `POST /age` with `{ "age": 8 }` answering `{ "category": "child" }`. 0 to 12 is `child`, 13 to 19 `teen`, 20 to 59 `adult`, 60 and over `senior`. An age that is not a whole number from 0 to 120 answers 400 with `{ "error": "age must be a whole number from 0 to 120" }`.',
    calls: [
      ["POST", "/age", { status: 200, body: { category: "child" } }, { age: 8 }],
      [
        "POST",
        "/age",
        { status: 400, body: { error: "age must be a whole number from 0 to 120" } },
        { age: "x" },
      ],
    ],
    hints: [
      "Check the type and the range first.",
      "Number.isInteger is false for text.",
      "Then choose the group.",
    ],
  },
  {
    slug: "password-rules",
    title: "Password rules",
    difficulty: "hard",
    tags: ["post", "validation", "strings"],
    text: 'Add `POST /password` with `{ "password": "..." }` answering `{ "valid": true, "errors": [] }`. A valid password has at least 8 characters, a digit and a capital letter. Otherwise `valid` is false and `errors` lists what is missing, in this order: `"at least 8 characters"`, `"a number"`, `"a capital letter"`.',
    calls: [
      [
        "POST",
        "/password",
        { status: 200, body: { valid: true, errors: [] } },
        { password: "Secret123" },
      ],
      [
        "POST",
        "/password",
        {
          status: 200,
          body: { valid: false, errors: ["at least 8 characters", "a number", "a capital letter"] },
        },
        { password: "abc" },
      ],
    ],
    hints: [
      "Test each rule on its own.",
      "A regular expression checks for a digit or capital.",
      "valid means no errors.",
    ],
  },
  {
    slug: "role-enum",
    title: "Allowed roles",
    difficulty: "easy",
    tags: ["post", "validation", "status codes"],
    text: 'Add `POST /role` with `{ "role": "admin" }`. Allowed roles are `admin`, `editor` and `viewer` (exact spelling). Answer `{ "role": "admin" }`; otherwise answer 422 with `{ "error": "role must be admin, editor or viewer" }`.',
    calls: [
      ["POST", "/role", { status: 200, body: { role: "admin" } }, { role: "admin" }],
      [
        "POST",
        "/role",
        { status: 422, body: { error: "role must be admin, editor or viewer" } },
        { role: "boss" },
      ],
    ],
    hints: [
      "Keep a list of allowed values.",
      "includes checks the list.",
      "422 means the data is the wrong shape.",
    ],
  },
  {
    slug: "order-fields",
    title: "Place an order",
    difficulty: "medium",
    tags: ["post", "validation", "status codes"],
    text: 'Add `POST /orders` with `{ "item": "pen", "qty": 2 }`. Missing or empty `item` answers 400 with `{ "error": "item is required" }`; a `qty` that is not a positive whole number (a number, not text) answers 400 with `{ "error": "qty must be a positive whole number" }`. Check item first. Success answers 201 with `{ "item": "pen", "qty": 2 }`.',
    calls: [
      ["POST", "/orders", { status: 201, body: { item: "pen", qty: 2 } }, { item: "pen", qty: 2 }],
      ["POST", "/orders", { status: 400, body: { error: "item is required" } }, {}],
    ],
    hints: [
      "Validate item, then qty.",
      "Number.isInteger is false for text.",
      "201 means created.",
    ],
  },
  {
    slug: "login-token",
    title: "Log in and use the token",
    difficulty: "hard",
    tags: ["post", "status codes"],
    text: 'Add `POST /login` with `{ "user": "asha", "password": "wit123" }` answering `{ "token": "abc123" }`; any other login answers 401 with `{ "error": "Wrong user or password" }`. Add `GET /secret?token=abc123` answering `{ "secret": 42 }`; a missing or wrong token answers 401 with `{ "error": "Invalid token" }`.',
    calls: [
      [
        "POST",
        "/login",
        { status: 200, body: { token: "abc123" } },
        { user: "asha", password: "wit123" },
      ],
      [
        "POST",
        "/login",
        { status: 401, body: { error: "Wrong user or password" } },
        { user: "asha", password: "no" },
      ],
      ["GET", "/secret?token=abc123", { status: 200, body: { secret: 42 } }],
    ],
    hints: [
      "401 means who are you.",
      "Check both user and password.",
      "Compare the token to the one you gave out.",
    ],
  },
  {
    slug: "admin-only",
    title: "401 or 403",
    difficulty: "medium",
    tags: ["status codes", "query strings"],
    text: 'Add `GET /admin?role=admin` answering `{ "panel": "open" }`. A different role answers 403 with `{ "error": "Forbidden" }`; no role at all answers 401 with `{ "error": "Role required" }`.',
    calls: [
      ["GET", "/admin?role=admin", { status: 200, body: { panel: "open" } }],
      ["GET", "/admin?role=viewer", { status: 403, body: { error: "Forbidden" } }],
      ["GET", "/admin", { status: 401, body: { error: "Role required" } }],
    ],
    hints: [
      "Two different failures.",
      "No identity is 401; not allowed is 403.",
      "Check missing first.",
    ],
  },
  {
    slug: "email-check",
    title: "Is it an email",
    difficulty: "medium",
    tags: ["post", "validation", "strings"],
    text: 'Add `POST /validate` with `{ "email": "a@b.in" }` answering `{ "valid": true }`. Valid means: some text with no spaces or `@`, then one `@`, then a domain that has a dot with text on both sides (`a@b.in`).',
    calls: [
      ["POST", "/validate", { status: 200, body: { valid: true } }, { email: "a@b.in" }],
      ["POST", "/validate", { status: 200, body: { valid: false } }, { email: "nope" }],
    ],
    hints: [
      "A regular expression fits well.",
      "[^@\\\\s]+ means one or more characters that aren't @ or spaces.",
      "Anchor it with ^ and $.",
    ],
  },
  {
    slug: "weekday",
    title: "What day is it",
    difficulty: "hard",
    tags: ["query strings", "validation"],
    text: 'Add `GET /weekday?date=2026-12-10` answering `{ "date": "2026-12-10", "weekday": "Thursday" }`. The date must look like `YYYY-MM-DD` and be a real day (no 2023-02-29); otherwise answer 400 with `{ "error": "date must look like 2026-12-10" }`. Work in UTC.',
    calls: [
      [
        "GET",
        "/weekday?date=2026-12-10",
        { status: 200, body: { date: "2026-12-10", weekday: "Thursday" } },
      ],
      [
        "GET",
        "/weekday?date=tomorrow",
        { status: 400, body: { error: "date must look like 2026-12-10" } },
      ],
    ],
    hints: [
      "Check the shape, then the real date.",
      "A rolled-over date prints differently.",
      "Compare toISOString() with the input.",
    ],
  },
  {
    slug: "double-body",
    title: "Numbers only",
    difficulty: "easy",
    tags: ["post", "validation"],
    text: 'Add `POST /double` with `{ "n": 4 }` answering `{ "result": 8 }`. If `n` is not a number (text, null or missing) answer 400 with `{ "error": "n must be a number" }`.',
    calls: [
      ["POST", "/double", { status: 200, body: { result: 8 } }, { n: 4 }],
      ["POST", "/double", { status: 400, body: { error: "n must be a number" } }, { n: "4" }],
    ],
    hints: [
      "JSON keeps numbers and text apart.",
      "typeof tells which it is.",
      "0 is a valid number.",
    ],
  },
  {
    slug: "request-counter",
    title: "Count every request",
    difficulty: "medium",
    tags: ["middleware", "routes"],
    given: DATA_15,
    text: 'Count every request the server receives with a middleware (`app.use`). Add `GET /hello` answering `{ "hi": true }` and `GET /stats` answering `{ "requests": 3 }` with the number of requests so far, including this one.',
    calls: [
      ["GET", "/hello", { status: 200, body: { hi: true } }],
      ["GET", "/hello", { status: 200, body: { hi: true } }],
      ["GET", "/stats", { status: 200, body: { requests: 3 } }],
    ],
    hints: [
      "Middleware runs before the routes.",
      "It must call next() to continue.",
      "Register it before the routes.",
    ],
  },
  {
    slug: "mounted-router",
    title: "A router under /api",
    difficulty: "medium",
    tags: ["middleware", "routes"],
    text: 'Create an `express.Router()` and mount it at `/api/v1`. It has `GET /ping` answering `{ "pong": true }`, `GET /time` answering `{ "time": "12:00" }` and `GET /version` answering `{ "version": 1 }`.',
    calls: [
      ["GET", "/api/v1/ping", { status: 200, body: { pong: true } }],
      ["GET", "/api/v1/time", { status: 200, body: { time: "12:00" } }],
    ],
    hints: [
      "A router is a mini app.",
      "Its paths are relative to the mount point.",
      'app.use("/api/v1", api)',
    ],
  },
  {
    slug: "key-middleware",
    title: "A key check",
    difficulty: "hard",
    tags: ["middleware", "status codes"],
    text: 'Write a middleware `needKey` and use it only on `GET /secret`: it lets the request through when `?key=wit` is given, otherwise answers 401 with `{ "error": "Missing or wrong key" }`. `/secret` answers `{ "secret": 42 }`. `GET /open` has no check and answers `{ "open": true }`.',
    calls: [
      ["GET", "/secret?key=wit", { status: 200, body: { secret: 42 } }],
      ["GET", "/secret", { status: 401, body: { error: "Missing or wrong key" } }],
      ["GET", "/open", { status: 200, body: { open: true } }],
    ],
    hints: [
      "A route can take a middleware before its handler.",
      "app.get(path, middleware, handler)",
      "Call next() to continue.",
    ],
  },
  {
    slug: "error-handler",
    title: "Catch the crash",
    difficulty: "hard",
    tags: ["middleware", "status codes"],
    text: 'Add `GET /ok` answering `{ "ok": true }` and `GET /boom` whose handler throws an Error. Add an error-handling middleware (four parameters, after the routes) so a crash answers 500 with `{ "error": "Something went wrong" }`.',
    calls: [
      ["GET", "/ok", { status: 200, body: { ok: true } }],
      ["GET", "/boom", { status: 500, body: { error: "Something went wrong" } }],
    ],
    hints: [
      "Error handlers have four parameters.",
      "They come after every route.",
      "(err, req, res, next)",
    ],
  },
  {
    slug: "method-not-allowed",
    title: "Wrong method",
    difficulty: "medium",
    tags: ["status codes", "routes"],
    text: 'Add `GET /items` answering `{ "items": ["a", "b"] }`. Any other method on `/items` answers 405 with `{ "error": "Method not allowed" }`.',
    calls: [
      ["GET", "/items", { status: 200, body: { items: ["a", "b"] } }],
      ["DELETE", "/items", { status: 405, body: { error: "Method not allowed" } }],
    ],
    hints: [
      "Routes are tried in order.",
      "app.all matches every method.",
      "Put it after the GET route.",
    ],
  },
  {
    slug: "path-log",
    title: "Log the paths",
    difficulty: "medium",
    tags: ["middleware", "arrays"],
    given: DATA_16,
    text: 'Use a middleware to record each request\'s path (`req.path`) in an array. Add `GET /a` and `GET /b` answering `{ "ok": true }` and `GET /log` answering the array of paths so far, including `/log` itself.',
    calls: [
      ["GET", "/a", { status: 200, body: { ok: true } }],
      ["GET", "/b", { status: 200, body: { ok: true } }],
      ["GET", "/log", { status: 200, body: ["/a", "/b", "/log"] }],
    ],
    hints: [
      "One middleware sees everything.",
      "Register it first.",
      "Push req.path then call next().",
    ],
  },
  {
    slug: "settings-merge",
    title: "Merge settings",
    difficulty: "hard",
    tags: ["post", "json bodies"],
    given: DATA_17,
    text: 'Keep settings `{ theme: "light", lang: "en", size: 14 }`. `POST /settings` merges the body into them but only for those three known keys (other keys are ignored) and answers the whole settings object. `GET /settings` answers it too.',
    calls: [
      [
        "POST",
        "/settings",
        { status: 200, body: { theme: "dark", lang: "en", size: 14 } },
        { theme: "dark" },
      ],
      ["GET", "/settings", { status: 200, body: { theme: "dark", lang: "en", size: 14 } }],
    ],
    hints: [
      "Loop over the known keys, not the body's keys.",
      "Change only keys that were sent.",
      "Answer the whole object.",
    ],
  },
  {
    slug: "slugify",
    title: "Make a slug",
    difficulty: "medium",
    tags: ["post", "strings"],
    text: 'Add `POST /slug` with `{ "title": "Hello World!" }` answering `{ "slug": "hello-world" }`. A slug is lower case, runs of anything that is not a letter or digit become a single `-`, and no `-` at either end.',
    calls: [
      ["POST", "/slug", { status: 200, body: { slug: "hello-world" } }, { title: "Hello World!" }],
      [
        "POST",
        "/slug",
        { status: 200, body: { slug: "learn-html-css" } },
        { title: " Learn  HTML & CSS " },
      ],
    ],
    hints: [
      "replace with a regular expression handles runs.",
      "[^a-z0-9]+ means one or more other characters.",
      "Trim dashes at both ends last.",
    ],
  },
  {
    slug: "title-case",
    title: "Capitalise each word",
    difficulty: "easy",
    tags: ["query strings", "strings", "validation"],
    text: 'Add `GET /title?text=hello%20world` answering `{ "title": "Hello World" }`: each word starts with a capital and the rest is lower case, with single spaces. No text answers 400 with `{ "error": "text is required" }`.',
    calls: [
      ["GET", "/title?text=hello%20world", { status: 200, body: { title: "Hello World" } }],
      ["GET", "/title", { status: 400, body: { error: "text is required" } }],
    ],
    hints: [
      "split on whitespace, not one space.",
      "Capital first letter, lower the rest.",
      "Join with one space.",
    ],
  },
  {
    slug: "anagram",
    title: "Anagram check",
    difficulty: "medium",
    tags: ["post", "strings"],
    text: 'Add `POST /anagram` with `{ "a": "Listen", "b": "Silent" }` answering `{ "anagram": true }`. Ignore case and spaces; two empty texts are not anagrams.',
    calls: [
      ["POST", "/anagram", { status: 200, body: { anagram: true } }, { a: "Listen", b: "Silent" }],
      ["POST", "/anagram", { status: 200, body: { anagram: false } }, { a: "abc", b: "abd" }],
    ],
    hints: [
      "Sorted letters of anagrams match.",
      "Clean both texts the same way.",
      "Reject the empty case.",
    ],
  },
  {
    slug: "initials",
    title: "Initials",
    difficulty: "easy",
    tags: ["query strings", "strings", "validation"],
    text: 'Add `GET /initials?name=Asha%20Rao` answering `{ "initials": "AR" }`: the first letter of each word, in capitals. No name answers 400 with `{ "error": "name is required" }`.',
    calls: [
      ["GET", "/initials?name=Asha%20Rao", { status: 200, body: { initials: "AR" } }],
      ["GET", "/initials", { status: 400, body: { error: "name is required" } }],
    ],
    hints: [
      "Trim, then split into words.",
      "Take the first character of each.",
      "Join them into one text.",
    ],
  },
  {
    slug: "truncate",
    title: "Shorten a text",
    difficulty: "medium",
    tags: ["query strings", "strings"],
    text: 'Add `GET /truncate?text=Witness%20teaches%20coding&n=7` answering `{ "text": "Witness..." }`: the first n characters followed by `...` when the text is longer than n, otherwise the text unchanged.',
    calls: [
      [
        "GET",
        "/truncate?text=Witness%20teaches%20coding&n=7",
        { status: 200, body: { text: "Witness..." } },
      ],
      ["GET", "/truncate?text=Hi&n=5", { status: 200, body: { text: "Hi" } }],
    ],
    hints: [
      "Only cut when it's longer than n.",
      "slice(0, n) keeps the first n characters.",
      "Compare lengths first.",
    ],
  },
  {
    slug: "median-api",
    title: "The median",
    difficulty: "hard",
    tags: ["post", "arrays", "validation"],
    text: 'Add `POST /median` with `{ "numbers": [3, 1, 2] }` answering `{ "median": 2 }`. For an even count the median is the mean of the two middle values. If `numbers` is not a non-empty array answer 400 with `{ "error": "numbers must be a non-empty array" }`.',
    calls: [
      ["POST", "/median", { status: 200, body: { median: 2 } }, { numbers: [3, 1, 2] }],
      [
        "POST",
        "/median",
        { status: 400, body: { error: "numbers must be a non-empty array" } },
        { numbers: [] },
      ],
    ],
    hints: [
      "Sort a copy with (a, b) => a - b.",
      "Odd count: the middle one.",
      "Even count: average the two middle ones.",
    ],
  },
  {
    slug: "chunk-api",
    title: "Chunk a list",
    difficulty: "medium",
    tags: ["post", "arrays", "validation"],
    text: 'Add `POST /chunk` with `{ "items": [1,2,3,4,5], "size": 2 }` answering `[[1,2],[3,4],[5]]`. A `size` that is not a positive whole number answers 400 with `{ "error": "size must be a positive whole number" }`.',
    calls: [
      [
        "POST",
        "/chunk",
        { status: 200, body: [[1, 2], [3, 4], [5]] },
        { items: [1, 2, 3, 4, 5], size: 2 },
      ],
      [
        "POST",
        "/chunk",
        { status: 400, body: { error: "size must be a positive whole number" } },
        { items: [1], size: 0 },
      ],
    ],
    hints: [
      "Step through the list by size.",
      "slice(i, i + size) takes one chunk.",
      "Check size first.",
    ],
  },
  {
    slug: "flatten-api",
    title: "Flatten a list",
    difficulty: "medium",
    tags: ["post", "arrays"],
    text: 'Add `POST /flatten` with `{ "list": [1, [2, [3]], 4] }` answering `{ "flat": [1, 2, 3, 4] }`, however deeply the lists are nested.',
    calls: [
      [
        "POST",
        "/flatten",
        { status: 200, body: { flat: [1, 2, 3, 4] } },
        { list: [1, [2, [3]], 4] },
      ],
    ],
    hints: [
      "Arrays have a flat method.",
      "It takes how deep to go.",
      "flat(Infinity) goes all the way.",
    ],
  },
  {
    slug: "group-words",
    title: "Group by first letter",
    difficulty: "hard",
    tags: ["post", "arrays", "json"],
    text: 'Add `POST /group` with `{ "words": ["apple", "avocado", "banana"] }` answering `{ "a": ["apple", "avocado"], "b": ["banana"] }`: words grouped under their first letter in lower case, each keeping its original spelling and order.',
    calls: [
      [
        "POST",
        "/group",
        { status: 200, body: { a: ["apple", "avocado"], b: ["banana"] } },
        { words: ["apple", "avocado", "banana"] },
      ],
    ],
    hints: [
      "An object of arrays.",
      "Create the array the first time.",
      "The key is the lower-cased first letter.",
    ],
  },
  {
    slug: "char-freq",
    title: "Letter counts",
    difficulty: "medium",
    tags: ["post", "strings", "json"],
    text: 'Add `POST /freq` with `{ "text": "Hello" }` answering `{ "h": 1, "e": 1, "l": 2, "o": 1 }`: how many times each letter appears, ignoring case and anything that is not a letter.',
    calls: [
      ["POST", "/freq", { status: 200, body: { h: 1, e: 1, l: 2, o: 1 } }, { text: "Hello" }],
    ],
    hints: ["Lower-case first.", "Count only a to z.", "counts[ch] = (counts[ch] || 0) + 1"],
  },
  {
    slug: "unique-sorted",
    title: "Unique and sorted",
    difficulty: "easy",
    tags: ["post", "arrays", "sorting"],
    text: 'Add `POST /unique` with `{ "numbers": [3, 1, 3, 2, 1] }` answering `[1, 2, 3]`: each number once, smallest first.',
    calls: [["POST", "/unique", { status: 200, body: [1, 2, 3] }, { numbers: [3, 1, 3, 2, 1] }]],
    hints: [
      "A Set removes repeats.",
      "Sort numbers with (a, b) => a - b.",
      "Spread the Set into an array.",
    ],
  },
  {
    slug: "snake-case",
    title: "camelCase to snake_case",
    difficulty: "medium",
    tags: ["query strings", "strings"],
    text: 'Add `GET /snake?text=helloWorldFoo` answering `{ "snake": "hello_world_foo" }`: each capital letter becomes an underscore and its lower-case form. A leading capital does not get an underscore (`HelloWorld` gives `hello_world`).',
    calls: [
      ["GET", "/snake?text=helloWorldFoo", { status: 200, body: { snake: "hello_world_foo" } }],
      ["GET", "/snake?text=name", { status: 200, body: { snake: "name" } }],
    ],
    hints: [
      "replace can take a function.",
      "Turn each capital into _ plus its lower case.",
      "Remove a leading underscore.",
    ],
  },
]);
