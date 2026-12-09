import type { Lesson } from "@witness/shared";
import { check, js, list, p, tip, warn } from "../helpers.js";

/** Node.js and Express, Intermediate: a database, authentication, and testing an API. */
export const nodeIntermediateLessons: Lesson[] = [
  /* ------------------------------------------------------ Module 4: connecting a database */
  {
    id: "node-4-1",
    title: "Waiting for a database",
    minutes: 12,
    blocks: [
      p(
        "Until now, your data lived in an array inside `server.js`. Restart the server and it is gone. Real apps keep data in a **database**, a separate program that stores it safely. Your server **asks** the database, and the database **answers**.",
      ),
      p(
        "Asking takes time: the request travels, the database looks, the answer travels back. So every database call in Node is **asynchronous**. It does not hand you the answer. It hands you a **promise** of one.",
      ),
      js(
        'const db = require("./db");\n\nconst students = db.all();\nconsole.log(students);   // Promise { <pending> }, not the list!',
        "A promise is not the answer yet",
      ),
      p(
        "You wait for the answer with `await`. A function that uses `await` must be marked `async`. Express is happy with an async route:",
      ),
      js(
        'app.get("/students", async (req, res) => {\n  const students = await db.all();\n  res.json(students);\n});',
        "await pauses this route until the answer arrives; other requests carry on meanwhile",
      ),
      warn(
        "Forgetting `await` is the most common mistake. `res.json(db.all())` sends a promise, and the caller gets `{}`. If a response is strangely empty, check for a missing `await`.",
      ),
      p(
        "Witness has no real database server inside your browser, so the tasks give you `db.js`: a **stand-in driver**. It has the same shape as a real driver: every call returns a promise and every call can fail. The code you write to use it is the code you would write for a real one. Read it, use it, but do not change it.",
      ),
      list([
        "`db.all()` gives every student, `db.get(id)` gives one or `null`.",
        "`db.insert({ name, marks })` saves a student and gives it back with its new `id`.",
        "`db.remove(id)` gives `true` if there was one to remove, otherwise `false`.",
      ]),
      p(
        'Ids from an address are text. `req.params.id` is `"2"`, and the database\'s ids are numbers, so turn it into one: `db.get(Number(req.params.id))`.',
      ),
      tip(
        "A database call can also **fail**: the connection drops, the disk is full. A promise that fails is called *rejected*, and `await` turns that into a thrown error. The next lesson shows where to catch it.",
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\n\n// A tiny stand-in for a database: its answer takes a moment.\nconst db = {\n  all: () => new Promise((resolve) => setTimeout(() => resolve([{ id: 1, name: "Asha" }]), 50)),\n};\n\napp.get("/students", async (req, res) => {\n  res.json(await db.all());\n});\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt:
          "Send GET /students. Then take the `await` out and send it again: what does the caller get?",
      },
      check(
        "node-4-1-a",
        "A route does `res.json(db.all())` and the caller gets `{}`. What is missing?",
        [
          "A status code",
          "`await` in front of `db.all()`, and `async` on the function",
          "express.json()",
          "A return statement",
        ],
        1,
        "db.all() is a promise. Without await, you send the promise itself, which has nothing to show as JSON.",
      ),
      check(
        "node-4-1-b",
        "`db.get(req.params.id)` never finds student 2, though they exist. Why?",
        [
          "The database is empty",
          'The id is the text "2", and the database compares with the number 2',
          "get does not work in a route",
          "Ids start at 1",
        ],
        1,
        "Parameters from the address are always text. Turn the id into a number first with Number(...).",
      ),
    ],
  },
  {
    id: "node-4-2",
    title: "A data layer, and failures",
    minutes: 14,
    blocks: [
      p(
        "Look at what you just did: routes call `db.get(...)` and never care **how** the data is stored. That is a good habit. Keep the code that talks to the database in **one place** (a **data layer**), and keep routes about requests and answers. Switching from an array to a real database then changes one file, not fifty routes.",
      ),
      p(
        "A route that saves data still checks the input first. Check, then save, so a bad request leaves no trace:",
      ),
      js(
        'app.post("/students", async (req, res) => {\n  const { name, marks } = req.body;\n  if (typeof name !== "string" || name.trim() === "") {\n    return res.status(400).json({ error: "name is required" });\n  }\n  if (typeof marks !== "number" || marks < 0 || marks > 100) {\n    return res.status(400).json({ error: "marks must be a number from 0 to 100" });\n  }\n  const student = await db.insert({ name: name.trim(), marks });\n  res.status(201).json(student);\n});',
        "Validate first, then save, then answer with what the database saved",
      ),
      p(
        "Answer with what the **database** returned, not with what the caller sent. The database decides the `id`.",
      ),
      p(
        "A removal that worked has nothing to send back. The status for that is **204 No Content**: `res.status(204).end()`.",
      ),
      p(
        "Now, failure. When the database call is rejected inside an `async` route, Express passes the error to your **error handler**, the four-parameter function from the Errors module. Write one handler that answers every database failure the same way, without leaking the details:",
      ),
      js(
        'app.use((req, res) => {\n  res.status(404).json({ error: "Route not found" });\n});\n\napp.use((err, req, res, next) => {\n  console.error(err);\n  res.status(500).json({ error: "Something went wrong" });\n});',
        "Log the real error for yourself, tell the caller only that something went wrong",
      ),
      warn(
        "Never send `err.message` or a stack trace to the caller. It can reveal file names, table names and queries to anyone who wants to attack the server. Log it on the server instead.",
      ),
      p(
        'Last, **order**. Express tries routes top to bottom, and `/students/:id` matches `/students/stats` too, with `id` set to `"stats"`. Put the specific route first:',
      ),
      js(
        'app.get("/students/stats", handleStats);   // first\napp.get("/students/:id", handleOne);       // after',
        "More specific routes go above routes with parameters",
      ),
      tip(
        "A list route can take **query parameters** to narrow the answer: `/students?minMarks=70&sort=-marks&limit=2`. Check each one, and answer `400` for a nonsense value instead of ignoring it.",
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\n\napp.get("/boom", async () => {\n  throw new Error("the database is down");\n});\n\napp.use((err, req, res, next) => {\n  res.status(500).json({ error: "Something went wrong" });\n});\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt:
          "Send GET /boom from the Request panel. What does the caller see, and what do they not see?",
      },
      check(
        "node-4-2-a",
        "A save worked and the route should answer. Which is best?",
        [
          "res.json(req.body)",
          "res.status(201).json(whatTheDatabaseReturned)",
          "res.send('ok')",
          "res.status(200).end()",
        ],
        1,
        "201 means created. The database knows the final id, so answer with the saved record, not the request body.",
      ),
      check(
        "node-4-2-b",
        "`GET /students/stats` answers 404 'Student not found'. Why?",
        [
          "stats is a reserved word",
          "/students/:id is written first, and takes 'stats' as an id",
          "The database has no stats",
          "Express cannot read two similar paths",
        ],
        1,
        "Routes are tried in order. Put /students/stats above /students/:id.",
      ),
    ],
  },

  /* ------------------------------------------------------------ Module 5: authentication */
  {
    id: "node-5-1",
    title: "Passwords and tokens",
    minutes: 14,
    blocks: [
      p(
        "Anyone can send your server a request. **Authentication** answers 'who is this?', so some routes can be limited to people who signed up. Two ideas do all the work: handling **passwords** carefully, and giving a signed-in person a **token**.",
      ),
      p(
        "**Never store a password.** If your data leaks, every password leaks, and people use the same password everywhere. Store a **hash** instead: a scrambled version that cannot be turned back. To check a login, scramble what was typed and compare the two scrambles.",
      ),
      js(
        "const users = [];\n\nfunction signUp(email, password) {\n  const user = { id: users.length + 1, email, passwordHash: hash(password) };\n  users.push(user);\n  return { id: user.id, email: user.email };   // never send the hash back\n}\n\nfunction logIn(email, password) {\n  const user = users.find((u) => u.email === email);\n  return user && checkPassword(password, user.passwordHash);\n}",
        "Store the hash, and answer with the parts that are safe to share",
      ),
      p(
        "Real servers use a library called `bcrypt` for hashing. In Witness, the tasks give you `auth.js` with `hashPassword` and `checkPassword`, which have the same shape. **It is not secure**, it only stands in so you can practise the pattern.",
      ),
      p(
        "After a successful login, the server gives the browser a **token**: a small piece of text that says 'this is user 1'. The browser sends it back with every later request, in the `Authorization` header, so nobody has to type the password again:",
      ),
      js(
        "Authorization: Bearer token.%7B%22id%22%3A1%7D",
        "The word Bearer, a space, then the token",
      ),
      p(
        "Real tokens (called JWTs) are **signed**, so nobody can invent one. The stand-in `auth.makeToken(payload)` and `auth.readToken(token)` have the same shape: the second gives back the payload, or `null` if the token is no good.",
      ),
      list([
        "**401 Unauthorized** means 'I don't know who you are': no token, or a bad one.",
        "**403 Forbidden** means 'I know who you are, and you may not do this'.",
      ]),
      warn(
        "When a login fails, give **one** message for both an unknown email and a wrong password: `Wrong email or password`. Two different messages tell an attacker which emails have accounts.",
      ),
      tip(
        "Compare emails without case: `Asha@School.in` and `asha@school.in` are the same person. Make them lower case when you save and when you look up.",
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\n\napp.get("/whoami", (req, res) => {\n  const header = req.get("Authorization") || "";\n  res.json({ header });\n});\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt:
          "Send GET /whoami, then add the header `Authorization: Bearer abc` in the Request panel and send it again.",
      },
      check(
        "node-5-1-a",
        "Why store a password hash instead of the password?",
        [
          "Hashes take less space",
          "If the data leaks, the passwords do not",
          "Express requires it",
          "It makes logins faster",
        ],
        1,
        "A hash cannot be turned back into the password, so a leaked copy of your users does not reveal anything people reuse elsewhere.",
      ),
      check(
        "node-5-1-b",
        "A signed-in user asks for a page only admins may see. Which status is right?",
        ["400", "401", "403", "404"],
        2,
        "You know who they are (so not 401), and they are not allowed: 403 Forbidden.",
      ),
    ],
  },
  {
    id: "node-5-2",
    title: "Guarding routes with middleware",
    minutes: 14,
    blocks: [
      p(
        "You could check the token inside every route, but you would repeat it ten times and forget it once. Express has a better tool: **middleware**. A middleware is a function `(req, res, next)` that runs **before** your route. It either answers itself (and stops) or calls `next()` to let the request carry on.",
      ),
      js(
        'const auth = require("./auth");\n\nfunction requireLogin(req, res, next) {\n  const header = req.get("Authorization") || "";\n  const [scheme, token] = header.split(" ");\n  const user = scheme === "Bearer" ? auth.readToken(token) : null;\n  if (!user) {\n    return res.status(401).json({ error: "Please log in" });\n  }\n  req.user = user;   // later functions can see who it is\n  next();\n}\n\napp.get("/me", requireLogin, (req, res) => {\n  res.json(req.user);\n});',
        "A guard that stops strangers and tells the route who the caller is",
      ),
      p(
        "Put `requireLogin` **between** the path and the route function, on each route that needs it. A route without it stays open to everyone. `req.user` is how the guard hands the caller's identity to the route that follows.",
      ),
      warn(
        "After sending a `401`, `return`. Otherwise the code carries on to `next()`, and the route runs for a stranger.",
      ),
      p("A signed-in user is not always **allowed**. Two questions come after 'who are you?':"),
      list([
        "**Roles**: may this kind of user do this? Only admins list all users: answer `403` to everyone else.",
        "**Ownership**: is this thing theirs? Anyone may delete their **own** notes; deleting someone else's is `403`, unless they are an admin.",
      ]),
      js(
        'function requireAdmin(req, res, next) {\n  if (req.user.role !== "admin") {\n    return res.status(403).json({ error: "Admins only" });\n  }\n  next();\n}\n\napp.get("/admin/users", requireLogin, requireAdmin, (req, res) => {\n  res.json(users);\n});',
        "Guards can be chained: login first, then role",
      ),
      p(
        "Mind the order of the answers. A note that does not exist is `404` for everybody. Only if it exists do you ask whether it belongs to the caller.",
      ),
      warn(
        "Ids that count up must **never be reused**. If you hand out `notes.length + 1` and a note was deleted, two notes can end up with the same id. Keep a separate counter: `let nextId = 1`, and use `nextId++`.",
      ),
      tip(
        "Never trust the body for **who** is acting. A note's owner is `req.user.id` from the token, not an `ownerId` the caller wrote in the request.",
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\n\nfunction logger(req, res, next) {\n  console.log(req.method + " " + req.path);\n  next();\n}\n\napp.use(logger);\n\napp.get("/hello", (req, res) => {\n  res.send("Hello");\n});\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt:
          "Send GET /hello and read the Console. Then move `app.use(logger)` below the route and try again: what changes?",
      },
      check(
        "node-5-2-a",
        "A middleware sends a 401 but forgets `return`. What goes wrong?",
        [
          "Nothing: the response is already sent",
          "The code carries on to next(), and the route runs for a stranger",
          "Express crashes",
          "The 401 is changed to 200",
        ],
        1,
        "Sending a response does not stop the function. return does.",
      ),
      check(
        "node-5-2-b",
        "A user deletes someone else's note. The note exists. Which status?",
        ["401", "403", "404", "204"],
        1,
        "They are signed in (not 401), the note exists (not 404), and it is not theirs: 403 Forbidden.",
      ),
    ],
  },

  /* ------------------------------------------------------------ Module 6: testing an API */
  {
    id: "node-6-1",
    title: "What a test checks",
    minutes: 12,
    blocks: [
      p(
        "An API that works when **you** try it can still break for everyone else. A **test** is a request plus the answer you expect: 'ask for student 2, get Ravi'. Run it again after every change, and you find out at once when something you fixed has broken something else.",
      ),
      p(
        "You have been passing tests all along: every check in Witness is one. Now you learn to **think** like the person who writes them. For each route, there are four kinds of case:",
      ),
      list([
        "**The happy path**: a good request gives the right answer.",
        "**Bad input**: wrong type, missing field, nonsense. Expect a `400` with a message that helps.",
        "**Not there**: an id that does not exist. Expect a `404`.",
        "**The edges**: the smallest and biggest allowed values, empty text, the exact limit. Most bugs hide here.",
      ]),
      p(
        "Always check **two things**: the status and the body. A route that answers `200` with an error message is as wrong as one that answers `500`.",
      ),
      js(
        '// Test: marks of exactly 100 are allowed\nPOST /students  { "name": "Zoya", "marks": 100 }\n→ 201  { "id": 4, "name": "Zoya", "marks": 100 }\n\n// Test: 101 is one too many\nPOST /students  { "name": "Zoya", "marks": 101 }\n→ 400  { "error": "marks must be a number from 0 to 100" }',
        "Two tests, one on each side of the edge",
      ),
      p(
        "A good test list has **both sides of every edge**: the value just inside and the value just outside. If the rule says 1 to 10, test 0, 1, 10 and 11.",
      ),
      warn(
        "Tests that depend on each other are fragile. If test 3 only works because test 2 added a record, then a change to test 2 breaks test 3 for no real reason. Where you can, let each test set up what it needs.",
      ),
      tip(
        "The Request panel is your own test bench. Before you submit, send the awkward cases yourself: an empty body, a text where a number should be, an id that does not exist.",
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\napp.use(express.json());\n\napp.post("/double", (req, res) => {\n  const { n } = req.body;\n  if (typeof n !== "number") {\n    return res.status(400).json({ error: "n must be a number" });\n  }\n  res.json({ result: n * 2 });\n});\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt:
          'Test it like a tester: send 4, 0, -3, 2.5, the text "4", and an empty body. Which ones surprise you?',
      },
      check(
        "node-6-1-a",
        "The rule says a page number must be 1 to 10. Which set of values tests the edges best?",
        ["5", "1 and 10", "0, 1, 10 and 11", "2, 4, 6, 8"],
        2,
        "A bug usually sits at the boundary: one just inside (1, 10) and one just outside (0, 11) on each side.",
      ),
      check(
        "node-6-1-b",
        'A route answers `200` with `{ "error": "not found" }`. What is wrong?',
        [
          "Nothing: the message is clear",
          "The status says success while the body says failure",
          "The body should be text",
          "It should answer 500",
        ],
        1,
        "Callers read the status first. A missing thing is a 404, and the status and the body must agree.",
      ),
    ],
  },
  {
    id: "node-6-2",
    title: "Reading a failing test",
    minutes: 14,
    blocks: [
      p(
        "A failing test is a gift: it says **what you asked, what you expected, and what you got**. Read all three before you touch the code. Then find the smallest change that fixes it.",
      ),
      p("A few bugs turn up again and again in APIs. Learn to recognise them:"),
      list([
        '**Text where a number should be.** `req.query.page` is `"2"`. `"2" + 1` is `"21"`.',
        '**Empty text becomes 0.** `Number("")` is `0`, so a missing value can pass a number check. Test for the empty string yourself.',
        '**Too forgiving.** `parseInt("2abc")` is `2`. `Number("2abc")` is `NaN`. For input you want to *reject*, `Number` is stricter.',
        "**Off by one.** Pages count from 1, arrays from 0. The first page starts at `(page - 1) * size`, not `page * size`.",
        "**Rounding the wrong way.** 25 items in pages of 10 is **3** pages, so use `Math.ceil`, not `Math.floor`.",
        "**The wrong status.** An error with a `200`, or a created thing with a `200` instead of `201`.",
      ]),
      js(
        "const page = Number(req.query.page ?? 1);\nconst size = Number(req.query.size ?? 10);\n\nconst start = (page - 1) * size;          // not page * size\nconst items = all.slice(start, start + size);\nconst pages = Math.ceil(all.length / size); // not Math.floor",
        "Three of the classic mistakes, put right",
      ),
      p(
        "When a test fails, **reproduce it** in the Request panel with the same request. Change one thing at a time. When you understand the cause, fix it, run all the tests again, and check that nothing that passed before has broken.",
      ),
      warn(
        "Resist fixing a test by adding a special case for it. If `GET /items?page=3` fails, do not write `if (page === 3)`. Find the rule that is wrong, and the whole family of cases is fixed together.",
      ),
      tip(
        "A **validator** is a function that returns a *list* of problems rather than stopping at the first one. People fix a form in one go when they see every problem at once.",
      ),
      {
        type: "tryit",
        language: "node",
        code: 'const express = require("express");\nconst app = express();\n\napp.get("/page", (req, res) => {\n  const page = parseInt(req.query.page);\n  res.json({ page, valid: page >= 1 });\n});\n\napp.listen(3000, () => console.log("Server is running"));',
        prompt:
          "Send /page?page=2abc and /page?page=. Which of the two should be a 400, and what would you change?",
      },
      check(
        "node-6-2-a",
        "25 items are shown 10 to a page. How many pages are there?",
        ["2", "3", "2.5", "25"],
        1,
        "Pages: 10, 10 and 5 items, so 3. Math.ceil(25 / 10) is 3, while Math.floor would say 2 and hide the last page.",
      ),
      check(
        "node-6-2-b",
        'A route checks `typeof Number(value) === "number"` for `?value=`. Why does an empty value pass?',
        [
          "Number('') is 0, and 0 is a number",
          "Empty strings are numbers",
          "typeof is broken",
          "Express fills in a default",
        ],
        0,
        "Number('') is 0, so the check passes. To reject an empty value, test for the empty string first.",
      ),
    ],
  },
];
