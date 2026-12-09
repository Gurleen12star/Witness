import type { Lesson } from "@witness/shared";
import { check, js, list, p, tip, warn } from "../helpers.js";

/** Node.js and Express, Advanced: security, performance and caching, and deploying. */
export const nodeAdvancedLessons: Lesson[] = [
  /* ------------------------------------------------------------------ Module 7: security */
  {
    id: "node-7-1",
    title: "Never trust what comes in",
    minutes: 13,
    blocks: [
      p(
        "Everything that reaches your server from outside is written by someone you do not know: the URL, the query, the body, the headers. Most attacks on web apps are not clever. They are a person sending **something you did not expect**, and your code treating it as safe.",
      ),
      p(
        "The first rule of a safe server is simple: **data is data, never code.** When a value from a caller ends up inside something that is *run*, such as a database question or a web page, the caller can change what it does. That is called an **injection**.",
      ),
      p(
        "Here is the classic one, **SQL injection**. This route builds its question by joining text:",
      ),
      js(
        'app.get("/students", async (req, res) => {\n  const rows = await db.query("SELECT * FROM students WHERE name = \'" + req.query.name + "\'");\n  res.json(rows);\n});',
        "Dangerous: the caller decides what the database is asked",
      ),
      p(
        "Send `Asha` and it works. Send `x' OR '1'='1` and the question becomes `... WHERE name = 'x' OR '1'='1'`, which is true for **every row**. A real attacker can read other tables, or delete them. The fix is never to join text. Use a **placeholder** and pass the value separately, so the database always treats it as a value:",
      ),
      js(
        'const rows = await db.query("SELECT * FROM students WHERE name = ?", [req.query.name]);',
        "Safe: the ? is filled in by the driver, which knows it is only a value",
      ),
      tip(
        "PostgreSQL drivers write the placeholders as `$1`, `$2` instead of `?`. The idea is the same.",
      ),
      warn(
        "Escaping quotes by hand is not the fix. People forget a case, and attackers find it. Placeholders, also called *parameterised queries*, are the fix, and every driver has them.",
      ),
      p(
        "The same idea protects the page. If you put a caller's text into HTML, a name such as `<script>steal()</script>` becomes a **script that runs in other people's browsers**. This is *cross-site scripting*, or XSS. Before you put text into HTML, turn the characters that mean something in HTML into harmless ones:",
      ),
      list([
        "`&` becomes `&amp;`",
        "`<` becomes `&lt;` and `>` becomes `&gt;`",
        "`\"` becomes `&quot;` and `'` becomes `&#39;`",
      ]),
      js(
        'function escapeHtml(text) {\n  return String(text)\n    .replace(/&/g, "&amp;")\n    .replace(/</g, "&lt;")\n    .replace(/>/g, "&gt;")\n    .replace(/"/g, "&quot;")\n    .replace(/\'/g, "&#39;");\n}',
        "Replace the & first, or you will escape your own work",
      ),
      p(
        "An API that only sends JSON is much safer, because the browser does not run JSON. But the moment you send HTML, escape it. Frameworks such as React escape for you, which is one reason to like them.",
      ),
      p(
        'Last, **check what you accept**. Decide the shape of every input and refuse the rest: text must be text, a number must be a number, and a body should only be allowed the fields you expect. Copying `req.body` straight into a record lets a caller set fields you never meant them to, like `role: "admin"`. This is *mass assignment*.',
      ),
      js(
        'const allowed = ["name", "bio"];\nconst changes = {};\nfor (const key of allowed) {\n  if (key in req.body) changes[key] = req.body[key];\n}\nObject.assign(user, changes); // never: Object.assign(user, req.body)',
        "Pick the fields you allow, instead of removing the ones you can think of",
      ),
      tip(
        "Allow-lists beat block-lists. Saying what **is** allowed is a short list you can check. Saying what is not allowed is a list you can never finish.",
      ),
      check(
        "node-7-1-a",
        "Which is the right way to protect a database query that uses the caller's name?",
        [
          "Remove the word SELECT from the name",
          "Put the name in as a placeholder (?) and pass it separately",
          "Wrap the name in single quotes",
          "Check that the name is not too long",
        ],
        1,
        "A placeholder makes the driver treat the value as data. The other ideas can all be got around with a cleverly written value.",
      ),
      check(
        "node-7-1-b",
        'A user sends `PATCH /profile` with the body `{ "name": "Asha", "role": "admin" }`. What should the server do with `role`?',
        [
          "Save it, since the caller sent it",
          "Ignore it, because only the fields the server allows can be changed",
          "Save it only if the name is right",
          "Send it back to the caller",
        ],
        1,
        "A caller must never decide fields like `role` or `id`. Copy only the fields you listed as allowed.",
      ),
    ],
  },
  {
    id: "node-7-2",
    title: "Guarding the door",
    minutes: 13,
    blocks: [
      p(
        "Cleaning the input is one layer. The next layers decide **who may ask**, **how often**, and **what the browser is told to do** with your answers. Security is many small walls, not one big one.",
      ),
      p(
        "**Security headers** are instructions your server sends along with an answer, telling the browser to be careful. A few cost one line each:",
      ),
      list([
        "`X-Content-Type-Options: nosniff` stops the browser guessing a file's type and running something that is not what it claims to be.",
        "`X-Frame-Options: DENY` stops other sites showing your page inside a frame, which is how *clickjacking* tricks people into pressing buttons.",
        "`Referrer-Policy: no-referrer` stops the address of your page leaking to other sites.",
        "`Cache-Control: no-store` on private answers stops them being kept and shown to the next person on a shared computer.",
      ]),
      js(
        'app.use((req, res, next) => {\n  res.set("X-Content-Type-Options", "nosniff");\n  res.set("X-Frame-Options", "DENY");\n  next();\n});',
        "A middleware near the top runs for every route below it",
      ),
      p(
        "In a real project the package **helmet** sets a sensible set of these for you with one line. It is good to know what it does.",
      ),
      p(
        "**Rate limiting** answers *how often*. Without it, someone can try ten thousand passwords in a minute. The idea: count the attempts, and say no once there are too many, with status `429 Too Many Requests`.",
      ),
      js(
        'const failures = {};\n\napp.post("/login", (req, res) => {\n  const who = String(req.body.username).toLowerCase();\n  if ((failures[who] || 0) >= 3) {\n    return res.status(429).json({ error: "Too many attempts, try again later" });\n  }\n  // ...check the password; on a wrong one:\n  failures[who] = (failures[who] || 0) + 1;\n});',
        "Count the failures for each name, and refuse once there are three",
      ),
      warn(
        "A counter in memory is forgotten when the server restarts, and is not shared between several servers. A real app keeps it in something shared, like Redis, and forgets old attempts after a few minutes. The idea is the same.",
      ),
      p("**Passwords and secrets** have rules that never change:"),
      list([
        "Store only a **hash** of a password, made with a slow function such as bcrypt or argon2. Never the password, and never a fast hash like MD5.",
        "Give a wrong password and an unknown user the **same** message, so an attacker cannot find out which names exist.",
        "Keep secrets (database passwords, token keys) in **environment variables**, never in code. Anything in your repository should be assumed public.",
        "Do not put secrets in a token, a URL or a log. Tokens are readable by anyone who holds them.",
      ]),
      p(
        "**CORS** is a rule the browser enforces: a page on one website may not read answers from another unless that server says so with an `Access-Control-Allow-Origin` header. It protects people, not your server: tools like curl ignore it. So never rely on CORS to keep someone out, and never answer `*` for an API that uses logins.",
      ),
      tip(
        "A good habit when you write any route: ask 'who is allowed to do this, and where do I check?' If you cannot point at the line that checks, the route is open.",
      ),
      check(
        "node-7-2-a",
        "Why should a wrong password and an unknown username give exactly the same answer?",
        [
          "It makes the code shorter",
          "So an attacker cannot use the difference to find out which usernames exist",
          "Because 404 is not allowed on login",
          "To make the response faster",
        ],
        1,
        "If the two answers differ, an attacker can try names and keep the ones that say 'wrong password'. Then they only have to guess passwords.",
      ),
      check(
        "node-7-2-b",
        "A person tries to log in 4 times with the wrong password, and your limit is 3. Which status should the 4th get?",
        ["401", "403", "429", "500"],
        2,
        "429 means 'Too Many Requests': the person asked too often. 401 is for a failed login, which was the first three answers.",
      ),
    ],
  },

  /* ------------------------------------------------------------------ Module 8: performance and caching */
  {
    id: "node-8-1",
    title: "Doing less work",
    minutes: 13,
    blocks: [
      p(
        "A server is fast when it does **less**. Almost every slow route is slow because of the same few things: it asks the database too often, it asks for too much, or it works out the same answer again and again. Before you make code cleverer, find the work you can skip.",
      ),
      p(
        "The most common mistake is the **N+1 query**. You ask for a list (1 question), then ask a separate question about **each** item on it (N more). With 3 classes that is 4 questions. With 300 it is 301, and each one is a trip to the database.",
      ),
      js(
        'app.get("/classes", async (req, res) => {\n  const classes = await store.classes(); // 1 question\n  for (const c of classes) {\n    c.students = await store.studentsIn(c.id); // 1 more for every class\n  }\n  res.json(classes);\n});',
        "This asks the database 1 + N questions",
      ),
      p(
        "The fix is to ask **once for everything you need**, then join the pieces together in memory. Databases are very good at 'give me all the rows where the class is one of these'.",
      ),
      js(
        "const classes = await store.classes();\nconst students = await store.studentsInClasses(classes.map((c) => c.id)); // 1 question\nfor (const c of classes) {\n  c.students = students.filter((s) => s.classId === c.id);\n}",
        "Two questions, however many classes there are",
      ),
      p(
        "The second big idea is **caching**: keep an answer you have already worked out, and give it again instead of working it out again. The simplest cache is a variable.",
      ),
      js(
        'let cached = null;\n\napp.get("/students", async (req, res) => {\n  if (!cached) cached = await db.all();\n  res.json(cached);\n});\n\napp.post("/students", async (req, res) => {\n  const student = await db.insert(req.body);\n  cached = null; // the list changed, so forget the old answer\n  res.status(201).json(student);\n});',
        "Ask the database once, and forget the answer when the data changes",
      ),
      p(
        "Caching has one rule that decides if it is safe: **know when the answer goes out of date**.",
      ),
      list([
        "**Clear it when the data changes**, as above. This is the most accurate, and works when only your server changes the data.",
        "**Give it a lifetime** (a TTL): keep it for 60 seconds, then ask again. Easy, but people may see old data for up to a minute.",
        "**Never cache** what is different for each person, like `/me`, unless the key includes who is asking. Showing one person's cached page to another is a serious bug.",
      ]),
      warn(
        "There is an old joke that the two hard problems in computing are naming things and cache invalidation. A stale cache is a bug that looks like the data is wrong. Always know what makes yours expire.",
      ),
      p(
        "Finally, **send less**. Lists should be paged (`?page=2&limit=20`) so a table of a million rows never goes down the wire in one go, and routes should return only the fields the caller needs.",
      ),
      tip(
        "Measure before you speed anything up. Count database calls, or time a route with `console.time`. Fix the biggest one first, and measure again. Guessing makes code complicated and often does not help.",
      ),
      check(
        "node-8-1-a",
        "A page shows 20 classes, and the code asks for each class's students separately. How many database questions is that?",
        ["1", "2", "20", "21"],
        3,
        "One question for the list of classes, and one more for each of the 20: 21 in all. That is an N+1 query.",
      ),
      check(
        "node-8-1-b",
        "A cached list of students is kept in a variable. A new student is added. What must happen?",
        [
          "Nothing: the cache fixes itself",
          "The cache is cleared (or updated), so the next request sees the new student",
          "The server must restart",
          "The cache is turned off for ever",
        ],
        1,
        "A cache only knows what it was given. When the data changes, you have to tell it, or callers see an old list.",
      ),
    ],
  },
  {
    id: "node-8-2",
    title: "Telling the browser what it can keep",
    minutes: 12,
    blocks: [
      p(
        "A cache does not have to live on your server. **Browsers and proxies keep copies too**, if you say they may. This saves the most work of all, because the request often never reaches you.",
      ),
      p(
        "`Cache-Control` says how long a copy stays good. `Cache-Control: public, max-age=60` means 'anyone may keep this for 60 seconds, without asking me again'. `no-store` means do not keep it at all, and is right for private data.",
      ),
      js(
        'app.get("/logo-info", (req, res) => {\n  res.set("Cache-Control", "public, max-age=3600");\n  res.json({ name: "Witness" });\n});',
        "Things that rarely change can be kept for an hour",
      ),
      p(
        "When a copy is old, the browser can still avoid a big download by asking: *'has this changed?'* This is a **conditional request**. It works with an **ETag**, a short label for one version of the answer. Your server sends it:",
      ),
      js('res.set("ETag", \'"50-2"\');', "A label that changes whenever the answer changes"),
      p(
        "Next time, the browser sends that label back in `If-None-Match`. If the answer still has the same label, the server does not send the body again. It sends the tiny status **`304 Not Modified`**, which means 'use your copy'.",
      ),
      js(
        'app.get("/report", async (req, res) => {\n  const report = await getReport();\n  const etag = \'"\' + report.total + "-" + report.count + \'"\';\n  res.set("ETag", etag);\n  if (req.get("If-None-Match") === etag) {\n    return res.status(304).end();\n  }\n  res.json(report);\n});',
        "Same label: an empty 304. Different label: the full answer",
      ),
      p(
        "The label must change when, and only when, the answer does. A version number, a last-changed time, or a short fingerprint of the data are all good labels.",
      ),
      p("Two more ideas keep a server quick when many people use it at once:"),
      list([
        "**Do independent work together.** Two awaits one after the other take the sum of their times. `await Promise.all([a(), b()])` takes only the longer one.",
        "**Never block.** Node does one thing at a time per server. A long loop, or a heavy calculation, stops **every** other request until it ends. Do heavy work in a separate process, or in small pieces.",
      ]),
      js(
        "// slow: 100ms + 100ms = 200ms\nconst student = await db.getStudent(id);\nconst marks = await db.getMarks(id);\n\n// fast: both start now, so about 100ms\nconst [student, marks] = await Promise.all([db.getStudent(id), db.getMarks(id)]);",
        "If one does not need the other's answer, start them together",
      ),
      warn(
        "`Promise.all` fails as soon as **one** of the promises fails, so wrap it in the same try and catch you would use for a single await.",
      ),
      tip(
        "Compression (`gzip`) and a CDN for images and other static files are the next steps once you have done the above. Each is a settings change on a real host, not new code.",
      ),
      check(
        "node-8-2-a",
        "A browser sends `If-None-Match` with a label that matches the current ETag. What should the server answer?",
        [
          "200 with the full body again",
          "304 Not Modified, with no body",
          "404 Not Found",
          "204 No Content with the new label",
        ],
        1,
        "304 tells the browser its copy is still good, so nothing needs to be downloaded again.",
      ),
      check(
        "node-8-2-b",
        "Two database reads do not depend on each other and each takes about 100ms. How can a route take about 100ms in all?",
        [
          "Await them one after the other",
          "Start both and wait for both with Promise.all",
          "Wrap each in setTimeout",
          "Use a bigger server",
        ],
        1,
        "Promise.all starts both at once, so you wait only for the slower one rather than for the two added together.",
      ),
    ],
  },

  /* ------------------------------------------------------------------ Module 9: deploying */
  {
    id: "node-9-1",
    title: "The same code, in different places",
    minutes: 12,
    blocks: [
      p(
        "Your server will run in at least three places: your laptop, a test copy, and the real one. The **code** is the same everywhere. What changes is the **settings**: which port, which database, which secret keys, and how careful to be. Those belong outside the code, in **environment variables**.",
      ),
      p(
        "An environment variable is a named value that the place running your program gives it. In Node you read it from `process.env`. It is always text, or `undefined` when it is not set.",
      ),
      js(
        'const PORT = Number(process.env.PORT) || 3000;\nconst NAME = process.env.APP_NAME || "witness-api";\n\napp.listen(PORT, () => console.log(NAME + " is listening on " + PORT));',
        "A default for your laptop, and whatever the host chooses when it is live",
      ),
      p(
        "Hosts like Render, Railway and Fly tell your app which port to use through `PORT`. If you write `app.listen(3000)` it will not be reachable. That one line is the most common reason a first deploy 'does not work'.",
      ),
      p("A few rules about settings:"),
      list([
        "**Secrets never go in the code or the repository.** Keep them in the host's settings, and in a local `.env` file that is listed in `.gitignore`.",
        "**Give every setting a safe default**, so the app starts on a new laptop with nothing set up.",
        "**Fail early** for a setting with no safe default, like a database address in production. Better that it refuses to start than that it runs half broken.",
        "**Read settings where they are used, or once in one `config` file.** Do not scatter `process.env` through every file: you will never find them again.",
      ]),
      p(
        "The most important setting is `NODE_ENV`. Hosts set it to `production`, and it changes how careful the app is. The big one is **errors**: while you build, a full error message and where it came from is very useful. For a stranger on the internet it is a gift to an attacker, showing file names, table names and sometimes secrets.",
      ),
      js(
        'app.use((err, req, res, next) => {\n  const status = err.status || 500;\n  console.error(err); // the full story goes to your logs\n  if (status === 500 && process.env.NODE_ENV === "production") {\n    return res.status(500).json({ error: "Something went wrong" });\n  }\n  res.status(status).json({ error: err.message });\n});',
        "Tell the caller little, and tell your logs everything",
      ),
      p(
        "Note what it keeps: an error you raised on purpose, such as 'Student not found' with status 404, is safe to show. It is the **unexpected** ones, the 500s, that are hidden.",
      ),
      warn(
        "Never log passwords, tokens or full card numbers, even to your own logs. Logs are copied around, kept for years and read by many people.",
      ),
      tip(
        "A good log line says what happened and to what: `POST /login 401 12ms`. When something breaks at 3 a.m. the log is all you have, so write it for the person you will be then.",
      ),
      check(
        "node-9-1-a",
        "Your app works on your laptop but is unreachable once deployed. It says `app.listen(3000)`. What is the most likely fix?",
        [
          "Use `app.listen(process.env.PORT || 3000)`, so it listens where the host says",
          "Use a bigger port number",
          "Restart your laptop",
          "Remove app.listen",
        ],
        0,
        "Hosts choose the port and tell your app in `PORT`. Listening on a fixed port means the host cannot find your server.",
      ),
      check(
        "node-9-1-b",
        "What should a caller see when an unexpected error happens in production?",
        [
          "The full error message and stack",
          "A short, general message, while the full error goes to your logs",
          "Nothing at all, not even a status",
          "The database password, to help them report it",
        ],
        1,
        "Callers get a safe, general message. The details stay in your logs, where you can read them and attackers cannot.",
      ),
    ],
  },
  {
    id: "node-9-2",
    title: "Going live and staying up",
    minutes: 13,
    blocks: [
      p(
        "Deploying means putting your server where other people can reach it, and keeping it working. There are many hosts, but the steps are the same everywhere.",
      ),
      list(
        [
          "**Put the code in a Git repository** on GitHub, with `node_modules` and `.env` in `.gitignore`.",
          "**Check `package.json`**: it needs a `start` script (`node server.js`), and your dependencies listed, so the host can run `npm install` and `npm start`.",
          "**Create the service on a host**, point it at the repository, and set the **environment variables**: database address, secrets, `NODE_ENV=production`.",
          "**Add a database** your app can reach, and run your migrations.",
          "**Open the live address**, and try the real thing: do not stop at 'deploy succeeded'.",
        ],
        true,
      ),
      p(
        'A **health check** is the smallest route there is: `GET /health` answers `200` with something like `{ "status": "ok" }`. Hosts and monitors call it every few seconds. If it stops answering they restart your app, or tell you. It should be quick, need no login, and may check that the database is reachable.',
      ),
      js(
        'app.get("/health", (req, res) => {\n  res.json({ status: "ok" });\n});',
        "A route that only proves the server is alive",
      ),
      p(
        "When something goes wrong in production you will not be at the keyboard, so give every request a **request id**. Send it back in a header and print it in your logs. When someone reports a problem, they give you the id, and you search the logs for exactly their request.",
      ),
      js(
        'let count = 0;\napp.use((req, res, next) => {\n  count += 1;\n  req.id = "req-" + count;\n  res.set("X-Request-Id", req.id);\n  next();\n});',
        "In real apps the id is random, such as a UUID, so two servers never share one",
      ),
      p(
        "Plan for failure. Servers restart, deploys go wrong, databases are slow. A few habits make it much less painful:",
      ),
      list([
        "**Deploy small and often.** A deploy of one change is easy to find fault with, and easy to undo.",
        "**Know how to roll back.** Hosts keep older versions: know where the button is before you need it.",
        "**Use a unique key for every environment.** The test copy must never share a database with the real one.",
        "**Watch it.** Uptime checks, error alerts and a look at the logs after every deploy.",
        "**Serve over HTTPS.** Hosts give you a free certificate: turn it on. Never send logins over plain HTTP.",
      ]),
      p(
        "**Docker** packs your app, Node itself and everything it needs into one **image** that runs the same on any machine. A `Dockerfile` is a recipe: start from a Node image, copy the code, install, and say how to start. It removes 'it works on my machine' for good, and it is how larger teams deploy.",
      ),
      js(
        'FROM node:22-slim\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nENV NODE_ENV=production\nCMD ["node", "server.js"]',
        "Copy package.json first, so Docker can reuse the install step when only your code changes",
      ),
      p(
        "Finally, automate what you do by hand. **Continuous integration** (CI) runs your tests on every push, so a broken change is caught before it is merged. **Continuous deployment** (CD) puts a change that passes onto the host for you. Together they turn a risky evening job into something that happens many times a day.",
      ),
      tip(
        "Write down how to deploy, in a README: what settings are needed, and how to roll back. The person who needs it will be you, in six months, in a hurry.",
      ),
      check(
        "node-9-2-a",
        "What is a health check route for?",
        [
          "To show users how the server feels",
          "So the host or a monitor can quickly tell the app is alive, and restart or warn you if it is not",
          "To count visitors",
          "To log people in",
        ],
        1,
        "Monitors call it constantly. A fast, simple answer proves the server is up without involving logins or heavy work.",
      ),
      check(
        "node-9-2-b",
        "Why give every response an `X-Request-Id`?",
        [
          "It makes responses smaller",
          "So one person's problem can be found in the logs by its id",
          "Browsers require it",
          "It encrypts the response",
        ],
        1,
        "When someone reports a failure, the id lets you find that exact request among thousands of log lines.",
      ),
    ],
  },
];
