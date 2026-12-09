import type { Lesson } from "@witness/shared";
import { check, js, list, p, tip, warn } from "../helpers.js";

/** Node.js and Express, Foundation: your first server, handling input, errors. */
export const nodeLessons: Lesson[] = [
  /* ------------------------------------------------------- Module 1: your first server */
  {
    id: "node-1-1",
    title: "A server in a few lines",
    minutes: 10,
    blocks: [
      p(
        "Every time you open an app, it asks a **server** for something: your marks, your messages, the next page. A server is a program that waits for **requests**, and sends back a **response** for each one. **Node.js** runs JavaScript outside the browser, so you can write that program in the language you already know. **Express** is a small library that makes the job short.",
      ),
      js(
        'const express = require("express");\nconst app = express();\n\napp.get("/", (req, res) => {\n  res.send("Hello, Witness");\n});\n\napp.listen(3000, () => console.log("Server is running"));',
        "A complete server",
      ),
      p("Read it from the top:"),
      list([
        '`require("express")` brings the library in, and `express()` makes your app.',
        '`app.get("/", ...)` is a **route**: when someone asks for the address `/` with a GET request, run this function.',
        "The function gets two things: `req`, the request, and `res`, the response. `res.send(...)` sends text back.",
        "`app.listen(3000, ...)` starts waiting for requests on port 3000, and runs its function once it is ready.",
      ]),
      p(
        "A request has a **method** and a **path**. GET means 'give me something', and is what your browser sends when you open a page. The path is the part after the site's name: `/`, `/courses`, `/users/7`.",
      ),
      tip(
        "In Witness there is no real network. Use the **Request** panel under the editor: pick a method, type a path, press Send, and you see exactly what your server answered.",
      ),
      warn(
        "A route runs only for the method **and** path you wrote. `app.get('/hello')` doesn't answer a POST to `/hello`, and a path you didn't write gets a 404, 'Cannot GET /path', from Express itself.",
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\n\napp.get("/", (req, res) => {\n  res.send("Hello from my first server");\n});\n\napp.get("/about", (req, res) => {\n  res.send("I am learning Express.");\n});\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt:
          "Add a `/contact` route that sends an email address, then ask for it from the Request panel.",
      },
      check(
        "node-1-1-a",
        'What does `app.get("/hello", handler)` mean?',
        [
          "Run handler for every request",
          "Run handler when someone sends a GET request to /hello",
          "Send the word hello to every user",
          "Start the server on port hello",
        ],
        1,
        "A route is a method plus a path. The handler runs only when both match.",
      ),
      check(
        "node-1-1-b",
        "In `(req, res) => ...`, which one do you use to send something back?",
        ["req", "res", "app", "express"],
        1,
        "req is what came in. res is how you reply.",
      ),
    ],
  },
  {
    id: "node-1-2",
    title: "Routes, JSON and status codes",
    minutes: 10,
    blocks: [
      p(
        "Apps talk to servers in **JSON**: objects and arrays, written as text. `res.json(...)` turns a JavaScript value into JSON and sends it, with the right headers.",
      ),
      js(
        'const courses = [\n  { id: 1, title: "HTML" },\n  { id: 2, title: "CSS" },\n];\n\napp.get("/courses", (req, res) => {\n  res.json(courses);\n});\n\napp.get("/health", (req, res) => {\n  res.json({ status: "ok" });\n});',
        "Sending an array, and an object",
      ),
      p(
        "Every response also has a **status code**, a number that says how it went. Express sends `200` (OK) unless you say otherwise. You change it with `res.status(...)`, which you chain before `json` or `send`:",
      ),
      js('res.status(201).json({ id: 3, title: "JavaScript" });', "201 means: created"),
      list([
        "`200` OK: it worked.",
        "`201` Created: it worked, and a new thing now exists.",
        "`400` Bad request: you sent something wrong.",
        "`404` Not found: there is nothing at that path, or nothing with that id.",
        "`500` Server error: the server itself broke.",
      ]),
      p(
        "A server often keeps data in a variable. It is not a database, so everything is lost when the server restarts, but it is perfect for learning. A route can change that data, and the next request sees the change:",
      ),
      js(
        'let visits = 0;\n\napp.get("/visit", (req, res) => {\n  visits += 1;\n  res.json({ visits });\n});',
        "A counter that lives as long as the server",
      ),
      tip(
        "Send one **response** per request. Calling `res.send` twice for the same request is an error: the second reply has nowhere to go. After you reply early, `return` so the rest of the function doesn't run.",
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\n\nconst pets = [\n  { id: 1, name: "Moti" },\n  { id: 2, name: "Chintu" },\n];\n\napp.get("/pets", (req, res) => {\n  res.json(pets);\n});\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt:
          "Add a `/count` route that answers with `{ count: 2 }`, worked out from the array's length.",
      },
      check(
        "node-1-2-a",
        "Which line sends an object as JSON with the status 201?",
        [
          "res.send(201, { id: 1 })",
          "res.status(201).json({ id: 1 })",
          "res.json(201).status({ id: 1 })",
          "res.created({ id: 1 })",
        ],
        1,
        "Set the status first with res.status, then send the body with json.",
      ),
      check(
        "node-1-2-b",
        "A student asks for a course that doesn't exist. Which status fits?",
        ["200", "201", "404", "500"],
        2,
        "404 means there is nothing there. 500 would mean your own code broke.",
      ),
    ],
  },

  /* ----------------------------------------------------------- Module 2: handling input */
  {
    id: "node-2-1",
    title: "Reading the address: params and query",
    minutes: 10,
    blocks: [
      p(
        "Requests carry information in the address. There are two ways, and you will use both every day.",
      ),
      p(
        "A **route parameter** is a part of the path that changes, written with a colon in the route. Express puts what was actually asked into `req.params`:",
      ),
      js(
        'app.get("/hello/:name", (req, res) => {\n  res.json({ message: `Hello, ${req.params.name}!` });\n});\n\n// GET /hello/Asha  ->  { "message": "Hello, Asha!" }',
        "A route with a parameter",
      ),
      p(
        "A **query string** comes after a question mark: `/search?q=react&page=2`. Express puts those into `req.query`:",
      ),
      js(
        'app.get("/search", (req, res) => {\n  res.json({ q: req.query.q, page: req.query.page });\n});\n\n// GET /search?q=react&page=2  ->  { "q": "react", "page": "2" }',
        "Reading the query string",
      ),
      warn(
        'Everything in `req.params` and `req.query` is **text**, even a number: you get `"2"`, not `2`. Convert it with `Number(...)` before you add or compare. And a missing value is `undefined`, not an empty string.',
      ),
      js(
        'app.get("/add", (req, res) => {\n  const a = Number(req.query.a);\n  const b = Number(req.query.b);\n  res.json({ sum: a + b });\n});',
        "Converting before adding",
      ),
      p(
        "Use a parameter to say **which** thing (`/students/7`), and a query to say **how** to show many things (`/students?minMarks=80`).",
      ),
      tip(
        '`Number("")` is `0` and `Number("abc")` is `NaN`. Check `Number.isNaN(value)`, and treat an empty string as missing, before you trust the number.',
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\n\napp.get("/square/:n", (req, res) => {\n  const n = Number(req.params.n);\n  res.json({ square: n * n });\n});\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt: "Send `GET /square/12`, then add a `/cube/:n` route.",
      },
      check(
        "node-2-1-a",
        "For the route `/users/:id` and the request `GET /users/42`, what is `req.params.id`?",
        ["42, a number", '"42", text', "undefined", ":id"],
        1,
        "Params are always text. Use Number(...) if you need a number.",
      ),
      check(
        "node-2-1-b",
        "Where would you read `page` in `GET /search?page=2`?",
        ["req.params.page", "req.body.page", "req.query.page", "req.page"],
        2,
        "Anything after the question mark is in req.query.",
      ),
    ],
  },
  {
    id: "node-2-2",
    title: "Reading the body, and checking it",
    minutes: 12,
    blocks: [
      p(
        "A GET asks for data. To **send** data, such as a new student, a client uses **POST** and puts the data in the request's **body**, as JSON. You tell Express to read JSON bodies once, near the top:",
      ),
      js(
        'const express = require("express");\nconst app = express();\n\napp.use(express.json());   // read JSON bodies into req.body',
        "Without this line, req.body is empty",
      ),
      js(
        'const students = [];\n\napp.post("/students", (req, res) => {\n  const student = { id: students.length + 1, name: req.body.name };\n  students.push(student);\n  res.status(201).json(student);\n});',
        "Creating a student from the body",
      ),
      p(
        "Never trust what arrives. A client can leave things out, send the wrong type, or send nonsense. Check the body **before** you change anything, and answer `400` with a clear message when it is wrong:",
      ),
      js(
        'app.post("/students", (req, res) => {\n  const { name, marks } = req.body;\n\n  if (typeof name !== "string" || name.trim() === "") {\n    return res.status(400).json({ error: "name is required" });\n  }\n  if (typeof marks !== "number" || marks < 0 || marks > 100) {\n    return res.status(400).json({ error: "marks must be a number from 0 to 100" });\n  }\n\n  const student = { id: students.length + 1, name: name.trim(), marks };\n  students.push(student);\n  res.status(201).json(student);\n});',
        "Check first, then change",
      ),
      warn(
        '`if (!marks)` is wrong for marks: a mark of 0 is a real value, but it is falsy. Check the type, `typeof marks !== "number"`, instead.',
      ),
      tip(
        "Do all the checking first and the changing last. If a check fails and you `return`, nothing has changed, so the next valid request works as if the bad one never happened.",
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\napp.use(express.json());\n\nconst notes = [];\n\napp.post("/notes", (req, res) => {\n  const note = { id: notes.length + 1, text: req.body.text };\n  notes.push(note);\n  res.status(201).json(note);\n});\n\napp.get("/notes", (req, res) => res.json(notes));\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt:
          "In the Request panel, POST a note with a JSON body, then GET /notes. Then reject an empty `text` with a 400.",
      },
      check(
        "node-2-2-a",
        "What does `app.use(express.json())` do?",
        [
          "Sends JSON to every client",
          "Reads JSON request bodies into req.body",
          "Turns every response into JSON",
          "Starts the server",
        ],
        1,
        "Without it, req.body is undefined, because Express doesn't read bodies by default.",
      ),
      check(
        "node-2-2-b",
        "A client sends `marks: 0`. Why is `if (!marks)` a bad check?",
        [
          "0 is falsy, so a valid mark is refused",
          "It only works for text",
          "It throws an error",
          "It is fine",
        ],
        0,
        "0 is a real mark but a falsy value. Check the type instead.",
      ),
    ],
  },

  /* ----------------------------------------------------------------- Module 3: errors */
  {
    id: "node-3-1",
    title: "Saying what went wrong",
    minutes: 10,
    blocks: [
      p(
        "Things go wrong all the time: the id doesn't exist, the body is incomplete, the amount is too big. A good server says so **clearly**, with the right status and a message the client can show.",
      ),
      list([
        "`400` when the request itself is wrong (missing or invalid input).",
        "`404` when what was asked for doesn't exist.",
        "`409` (conflict) when the request is fine but can't be done right now, such as withdrawing more than the balance.",
      ]),
      js(
        'const books = [{ id: 1, title: "Wings of Fire" }];\n\napp.get("/books/:id", (req, res) => {\n  const book = books.find((b) => b.id === Number(req.params.id));\n  if (!book) {\n    return res.status(404).json({ error: "Book not found" });\n  }\n  res.json(book);\n});',
        "Look up, and say so when it isn't there",
      ),
      p(
        'Pick **one shape** for errors and keep it everywhere. `{ error: "message" }` is a common one, so a client always reads `error` the same way.',
      ),
      warn(
        "`return` matters. Without it, after sending the 404 the function carries on, and `res.json(book)` tries to send a second response with `book` undefined.",
      ),
      tip(
        "`find` gives `undefined` when nothing matches, so `if (!book)` is the usual check for 'not found'. `Number(\"abc\")` is `NaN`, which matches no id, so a bad id is also a 404.",
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\n\nconst users = [{ id: 1, name: "Asha" }];\n\napp.get("/users/:id", (req, res) => {\n  const user = users.find((u) => u.id === Number(req.params.id));\n  if (!user) return res.status(404).json({ error: "User not found" });\n  res.json(user);\n});\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt: "Ask for `/users/1`, then `/users/5`, then `/users/abc`, and look at each status.",
      },
      check(
        "node-3-1-a",
        "A withdrawal asks for more than the balance. Which status fits best?",
        ["200", "404", "409", "201"],
        2,
        "The request is well formed, but it conflicts with the account's state. 409 means conflict.",
      ),
      check(
        "node-3-1-b",
        "Why write `return res.status(404).json(...)` and not just `res.status(404).json(...)`?",
        [
          "return makes the response faster",
          "return stops the function, so a second response isn't sent",
          "return is needed for JSON",
          "It makes no difference",
        ],
        1,
        "Without return, the code after it still runs.",
      ),
    ],
  },
  {
    id: "node-3-2",
    title: "One place for every error",
    minutes: 12,
    blocks: [
      p(
        "Some errors you didn't plan for: a typo, a missing value, code that throws. If nothing catches them, the client gets an ugly default page. Express lets you handle them in **one place**.",
      ),
      p(
        "An **error-handling middleware** is a function with **four** parameters. Express knows it by the count, so you must write all four even if you don't use `next`. It goes **after** all your routes:",
      ),
      js(
        'app.get("/boom", () => {\n  throw new Error("Something broke");\n});\n\n// ...all your routes above...\n\napp.use((err, req, res, next) => {\n  res.status(500).json({ error: err.message });\n});',
        "A thrown error lands in the handler",
      ),
      p(
        "A route can also hand an error over on purpose with `next(err)`. Express skips the other routes and goes straight to the error handler.",
      ),
      p(
        "And what about paths nobody wrote a route for? Put a plain `app.use` **after your routes, before the error handler**, with only two parameters. It only runs if nothing above answered:",
      ),
      js(
        'app.use((req, res) => {\n  res.status(404).json({ error: "Route not found" });\n});',
        "A catch-all 404",
      ),
      list(["Routes first.", "Then the catch-all 404.", "Then the error handler, last of all."]),
      warn(
        "Order is everything in Express. A catch-all placed **above** your routes answers every request itself, and none of the routes ever runs.",
      ),
      tip(
        "A route that does asynchronous work can fail too. Express 5 passes a failed `async` route to the error handler for you. In older versions you must wrap the work in `try / catch` and call `next(err)` yourself, or the request never finishes.",
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\n\napp.get("/ok", (req, res) => res.json({ ok: true }));\napp.get("/boom", () => {\n  throw new Error("Something broke");\n});\n\napp.use((req, res) => res.status(404).json({ error: "Route not found" }));\napp.use((err, req, res, next) => res.status(500).json({ error: err.message }));\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt:
          "Request `/ok`, `/boom` and `/nothing`. Then move the 404 handler above `/ok` and see what breaks.",
      },
      check(
        "node-3-2-a",
        "How does Express know a function is an error handler?",
        [
          "Its name is errorHandler",
          "It has four parameters",
          "It is written with app.error",
          "It returns an error",
        ],
        1,
        "Error handlers have exactly four parameters: err, req, res and next.",
      ),
      check(
        "node-3-2-b",
        "Where does the error-handling middleware go?",
        [
          "Before all the routes",
          "In the middle of the routes",
          "After all the routes, last of all",
          "In a separate server",
        ],
        2,
        "Errors travel down the chain, so the handler must come after everything that can fail.",
      ),
    ],
  },
];
