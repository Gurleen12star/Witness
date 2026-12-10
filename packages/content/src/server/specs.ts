import { js, p } from "../helpers.js";
import { serve, type Spec } from "./kit.js";

const NOT_FOUND = { status: 404 };
const err = (status: number, error: string) => ({ status, body: { error } });
const post = (path: string, json: object, expected: Parameters<typeof serve>[1], label?: string) =>
  serve({ method: "POST", path, json: json as never }, expected, label);
const get = (path: string, expected: Parameters<typeof serve>[1], label?: string) =>
  serve({ path }, expected, label);
const authed = (token: string) => ({ authorization: `Bearer {{${token}}}` });
const login = (name: string, password: string, save = "token") =>
  serve(
    {
      method: "POST",
      path: "/login",
      json: { username: name, password },
      save: { name: save, from: "body.token" },
    },
    { status: 200, body: { token: "<string>" } },
    `${name} logs in`,
  );

/**
 * The 27 course tasks every server course shares, three for each of the nine modules. A language
 * adds only its own starter and answer. Stateful tasks are one story: the visible checks come
 * first, then the hidden ones carry on from where they left off.
 */
export const TASK_SPECS: Spec[] = [
  /* ------------------------------------------------------------ 1: your first server */
  {
    key: "1e",
    title: "Say hello",
    statement: [
      p("Make the server answer `GET /hello` with this JSON and a `200` status:"),
      js('{ "message": "Hello, Witness" }'),
      p("Only `GET` should work on that path. Anything else is not allowed there."),
    ],
    examples: [{ input: "GET /hello", output: '200, { "message": "Hello, Witness" }' }],
    visible: [get("/hello", { status: 200, body: { message: "Hello, Witness" } })],
    hidden: [
      get("/nope", NOT_FOUND, "An unknown path is 404"),
      serve({ method: "POST", path: "/hello" }, { status: 405 }, "POST /hello is 405"),
    ],
    hints: [
      "A route joins a method and a path to a function. Here the method is GET and the path is `/hello`.",
      "The function returns a small object, and the framework turns it into JSON for you (in Go you write the JSON yourself).",
    ],
    mistakes: [
      "Registering the route for every method, so POST /hello answers 200 instead of 405",
      "Sending the message as plain text instead of JSON",
    ],
  },
  {
    key: "1m",
    title: "Greet anyone",
    statement: [
      p("Add `GET /greet/{name}`. It answers with the name in the path:"),
      js('GET /greet/Asha  →  { "greeting": "Namaste, Asha" }'),
    ],
    examples: [{ input: "GET /greet/Ravi", output: '200, { "greeting": "Namaste, Ravi" }' }],
    visible: [get("/greet/Asha", { status: 200, body: { greeting: "Namaste, Asha" } })],
    hidden: [
      get("/greet/Ravi", { status: 200, body: { greeting: "Namaste, Ravi" } }),
      get("/greet/Meena", { status: 200, body: { greeting: "Namaste, Meena" } }),
      get("/greet", NOT_FOUND, "Without a name there is no route"),
    ],
    hints: [
      "Part of the path can be a variable. Frameworks write it as `{name}`, `<str:name>` or `:name`.",
      "Read the variable from the path, then build the greeting from it.",
    ],
    mistakes: ["Hard-coding Asha", "Forgetting the comma and space after Namaste"],
  },
  {
    key: "1h",
    title: "Text and JSON",
    statement: [
      p(
        "Add two routes. `GET /ping` answers with the plain text `pong` (content type `text/plain`).",
      ),
      p("`GET /about` answers with JSON (content type `application/json`):"),
      js('{ "app": "witness-api", "version": "1.0" }'),
    ],
    examples: [{ input: "GET /ping", output: "200, pong" }],
    visible: [
      serve(
        { path: "/ping", headers: {} },
        { status: 200, body: "pong", headers: { "content-type": "contains:text/plain" } },
        "GET /ping is plain text",
      ),
      serve(
        { path: "/about" },
        {
          status: 200,
          body: { app: "witness-api", version: "1.0" },
          headers: { "content-type": "contains:application/json" },
        },
        "GET /about is JSON",
      ),
    ],
    hidden: [serve({ method: "POST", path: "/ping" }, { status: 405 }, "POST /ping is 405")],
    hints: [
      "The two routes answer in different formats. The content type header tells the caller which one it got.",
      "Set the content type for the text route yourself if your framework would pick another one.",
    ],
    mistakes: ["Answering /ping with JSON, so the body is the text with quotes around it"],
  },

  /* ----------------------------------------------------------- 2: handling input */
  {
    key: "2e",
    title: "Add two numbers",
    statement: [
      p("Add `GET /add` that reads two whole numbers from the query string, `a` and `b`:"),
      js('GET /add?a=2&b=3  →  { "sum": 5 }'),
    ],
    examples: [{ input: "GET /add?a=10&b=-4", output: '200, { "sum": 6 }' }],
    visible: [get("/add?a=2&b=3", { status: 200, body: { sum: 5 } })],
    hidden: [
      get("/add?a=10&b=-4", { status: 200, body: { sum: 6 } }),
      get("/add?a=0&b=0", { status: 200, body: { sum: 0 } }),
      get("/add?a=100&b=250", { status: 200, body: { sum: 350 } }),
    ],
    hints: [
      "Query values arrive as text. Turn them into numbers before you add.",
      "Add them and answer with the sum.",
    ],
    mistakes: ["Joining the text, so 2 and 3 give 23"],
  },
  {
    key: "2m",
    title: "Take a note",
    statement: [
      p(
        "Keep notes in memory. `POST /notes` takes JSON with a `title`, saves a note and answers `201` with the note. Ids count up from 1:",
      ),
      js('POST /notes  { "title": "Buy milk" }  →  201 { "id": 1, "title": "Buy milk" }'),
      p(
        '`GET /notes` answers with every note, oldest first. A missing or blank title is `400` with `{ "error": "title is required" }`.',
      ),
    ],
    examples: [
      {
        input: 'POST /notes { "title": "Buy milk" }',
        output: '201, { "id": 1, "title": "Buy milk" }',
      },
    ],
    visible: [
      post("/notes", { title: "Buy milk" }, { status: 201, body: { id: 1, title: "Buy milk" } }),
      post("/notes", { title: "Call Amma" }, { status: 201, body: { id: 2, title: "Call Amma" } }),
    ],
    hidden: [
      get("/notes", {
        status: 200,
        body: [
          { id: 1, title: "Buy milk" },
          { id: 2, title: "Call Amma" },
        ],
      }),
      post("/notes", {}, err(400, "title is required"), "A missing title is 400"),
      post("/notes", { title: "   " }, err(400, "title is required"), "A blank title is 400"),
      post("/notes", { title: "Pay fees" }, { status: 201, body: { id: 3, title: "Pay fees" } }),
    ],
    hints: [
      "A list that lives outside the route function stays between requests. Keep a counter beside it for the next id.",
      "Check the title first. Only when it is good, save the note and answer 201.",
    ],
    mistakes: ["Answering 200 instead of 201", "Counting an id for a note that was refused"],
  },
  {
    key: "2h",
    title: "Check a sign-up",
    statement: [
      p(
        '`POST /signup` takes JSON with `name`, `email` and `age`. If everything is fine, answer `201` with `{ "ok": true, "name": <name> }`.',
      ),
      p(
        "Otherwise answer `400` with every problem found, in this order, using exactly these messages:",
      ),
      js(
        '{ "errors": [\n  "name is required",\n  "email is not valid",\n  "age must be between 13 and 120"\n] }',
      ),
      p(
        "A name is required when it is missing or only spaces. An email is valid when it contains `@` and, after the `@`, a `.`. An age must be a whole number from 13 to 120.",
      ),
    ],
    examples: [
      {
        input: 'POST /signup { "name": "", "email": "x", "age": 5 }',
        output: "400, all three errors",
      },
    ],
    visible: [
      post(
        "/signup",
        { name: "Asha", email: "asha@example.com", age: 21 },
        { status: 201, body: { ok: true, name: "Asha" } },
      ),
      post(
        "/signup",
        { name: "", email: "nope", age: 5 },
        {
          status: 400,
          body: {
            errors: ["name is required", "email is not valid", "age must be between 13 and 120"],
          },
        },
      ),
    ],
    hidden: [
      post(
        "/signup",
        { name: "Ravi", email: "ravi@x.in", age: 120 },
        { status: 201, body: { ok: true, name: "Ravi" } },
        "Age 120 is allowed",
      ),
      post(
        "/signup",
        { name: "Ravi", email: "ravi@x.in", age: 13 },
        { status: 201, body: { ok: true, name: "Ravi" } },
        "Age 13 is allowed",
      ),
      post(
        "/signup",
        { name: "Ravi", email: "ravi@x.in", age: 12 },
        { status: 400, body: { errors: ["age must be between 13 and 120"] } },
        "Age 12 is refused",
      ),
      post(
        "/signup",
        { name: "Ravi", email: "ravi@x.in", age: 121 },
        { status: 400, body: { errors: ["age must be between 13 and 120"] } },
        "Age 121 is refused",
      ),
      post(
        "/signup",
        { name: "  ", email: "a@b.c", age: 30 },
        { status: 400, body: { errors: ["name is required"] } },
        "Spaces are not a name",
      ),
      post(
        "/signup",
        { name: "Meena", email: "meena@host", age: 30 },
        { status: 400, body: { errors: ["email is not valid"] } },
        "An email needs a dot after the @",
      ),
      post(
        "/signup",
        { name: "Meena", age: 30 },
        { status: 400, body: { errors: ["email is not valid"] } },
        "A missing email is not valid",
      ),
      post(
        "/signup",
        { name: "Meena", email: "m@x.in", age: "thirty" },
        { status: 400, body: { errors: ["age must be between 13 and 120"] } },
        "Text is not an age",
      ),
      post(
        "/signup",
        {},
        {
          status: 400,
          body: {
            errors: ["name is required", "email is not valid", "age must be between 13 and 120"],
          },
        },
        "An empty body breaks every rule",
      ),
    ],
    hints: [
      "Collect the problems in a list as you go instead of stopping at the first one. Answer 400 if the list is not empty.",
      "Treat every field as possibly missing or the wrong type before you use it.",
    ],
    mistakes: [
      "Stopping at the first problem, so the caller must fix one error at a time",
      "Accepting the age as text",
      "Letting a missing field crash the server with a 500",
    ],
  },

  /* ------------------------------------------------------------------- 3: errors */
  {
    key: "3e",
    title: "A book that is not there",
    statement: [
      p("Three books are stored: `1` Malgudi Days, `2` Train to Pakistan, `3` The White Tiger."),
      p(
        '`GET /books/{id}` answers `200` with `{ "id": 1, "title": "Malgudi Days" }`. An id that is not stored answers `404` with `{ "error": "book not found" }`.',
      ),
    ],
    examples: [{ input: "GET /books/9", output: '404, { "error": "book not found" }' }],
    visible: [
      get("/books/1", { status: 200, body: { id: 1, title: "Malgudi Days" } }),
      get("/books/9", err(404, "book not found")),
    ],
    hidden: [
      get("/books/2", { status: 200, body: { id: 2, title: "Train to Pakistan" } }),
      get("/books/3", { status: 200, body: { id: 3, title: "The White Tiger" } }),
      get("/books/0", err(404, "book not found"), "Id 0 is not stored"),
    ],
    hints: [
      "Look the book up first. If there is none, answer with 404 and the error JSON instead of continuing.",
      "A 404 is a status code you set, not an exception that must escape.",
    ],
    mistakes: [
      "Answering 200 with an empty body for a missing book",
      "Answering 404 with plain text",
    ],
  },
  {
    key: "3m",
    title: "A tiny task list",
    statement: [
      p("Keep tasks in memory, ids from 1. Build these routes:"),
      js(
        'POST /tasks  { "title": "Pay fees" }  →  201 { "id": 1, "title": "Pay fees", "done": false }\nGET /tasks                             →  200 [ every task, oldest first ]\nDELETE /tasks/{id}                     →  204 with no body',
      ),
      p(
        'A missing or blank title is `400` with `{ "error": "title is required" }`. Deleting an id that does not exist is `404` with `{ "error": "task not found" }`.',
      ),
    ],
    examples: [{ input: "DELETE /tasks/1", output: "204" }],
    visible: [
      post(
        "/tasks",
        { title: "Pay fees" },
        { status: 201, body: { id: 1, title: "Pay fees", done: false } },
      ),
      get("/tasks", { status: 200, body: [{ id: 1, title: "Pay fees", done: false }] }),
    ],
    hidden: [
      post("/tasks", {}, err(400, "title is required"), "A missing title is 400"),
      serve({ method: "DELETE", path: "/tasks/1" }, { status: 204 }, "DELETE /tasks/1 is 204"),
      serve(
        { method: "DELETE", path: "/tasks/1" },
        err(404, "task not found"),
        "Deleting it again is 404",
      ),
      get("/tasks", { status: 200, body: [] }, "The list is empty again"),
    ],
    hints: [
      "Three routes share one list. Decide where the list and the next id live so every route sees them.",
      "204 means success with nothing to send back. 404 means the id was not found.",
    ],
    mistakes: ["Answering 200 with a body for DELETE", "Reusing an id after a delete"],
  },
  {
    key: "3h",
    title: "Duplicates and updates",
    statement: [
      p(
        'Extend the task list. A new task whose title matches an existing one, ignoring capital letters, is `409` with `{ "error": "task already exists" }`.',
      ),
      p(
        '`PUT /tasks/{id}` takes `{ "done": true }` and answers `200` with the whole updated task. The id is read as text first: if it is not a whole number answer `400` with `{ "error": "id must be a number" }`, and if no such task exists answer `404` with `{ "error": "task not found" }`.',
      ),
      p("`POST /tasks` and `GET /tasks` work as before (a task starts with `done` false)."),
    ],
    examples: [{ input: "POST /tasks twice with Read and read", output: "201, then 409" }],
    visible: [
      post(
        "/tasks",
        { title: "Read" },
        { status: 201, body: { id: 1, title: "Read", done: false } },
      ),
      post("/tasks", { title: "read" }, err(409, "task already exists")),
    ],
    hidden: [
      serve(
        { method: "PUT", path: "/tasks/1", json: { done: true } },
        { status: 200, body: { id: 1, title: "Read", done: true } },
        "PUT marks it done",
      ),
      serve(
        { method: "PUT", path: "/tasks/7", json: { done: true } },
        err(404, "task not found"),
        "An unknown id is 404",
      ),
      serve(
        { method: "PUT", path: "/tasks/abc", json: { done: true } },
        err(400, "id must be a number"),
        "A word is not an id",
      ),
      get(
        "/tasks",
        { status: 200, body: [{ id: 1, title: "Read", done: true }] },
        "Only one task was ever stored",
      ),
      post(
        "/tasks",
        { title: "Write" },
        { status: 201, body: { id: 2, title: "Write", done: false } },
        "The refused task did not use up an id",
      ),
    ],
    hints: [
      "Before adding, look through the list for the same title in lower case.",
      "Check the id's shape first (400), then whether the task exists (404), then update it.",
    ],
    mistakes: [
      "Counting the rejected duplicate as an id",
      "Comparing titles without ignoring capital letters",
    ],
  },

  /* ------------------------------------------------------- 4: connecting a database */
  {
    key: "4e",
    title: "A library shelf",
    statement: [
      p(
        'Store books in a repository: one piece of code that holds the data, which the routes use. `POST /library` takes `{ "title", "author" }`, saves the book and answers `201` with it and its id (from 1).',
      ),
      p(
        '`GET /library` answers with every book sorted by title, A to Z. `GET /library/{id}` answers with one book, or `404` with `{ "error": "book not found" }`.',
      ),
    ],
    examples: [{ input: "GET /library", output: "the books, sorted by title" }],
    visible: [
      post(
        "/library",
        { title: "The White Tiger", author: "Adiga" },
        { status: 201, body: { id: 1, title: "The White Tiger", author: "Adiga" } },
      ),
      post(
        "/library",
        { title: "Gitanjali", author: "Tagore" },
        { status: 201, body: { id: 2, title: "Gitanjali", author: "Tagore" } },
      ),
      get("/library", {
        status: 200,
        body: [
          { id: 2, title: "Gitanjali", author: "Tagore" },
          { id: 1, title: "The White Tiger", author: "Adiga" },
        ],
      }),
    ],
    hidden: [
      post(
        "/library",
        { title: "Malgudi Days", author: "Narayan" },
        { status: 201, body: { id: 3, title: "Malgudi Days", author: "Narayan" } },
      ),
      get("/library/3", { status: 200, body: { id: 3, title: "Malgudi Days", author: "Narayan" } }),
      get("/library/9", err(404, "book not found")),
      get(
        "/library",
        {
          status: 200,
          body: [
            { id: 2, title: "Gitanjali", author: "Tagore" },
            { id: 3, title: "Malgudi Days", author: "Narayan" },
            { id: 1, title: "The White Tiger", author: "Adiga" },
          ],
        },
        "Three books, still sorted by title",
      ),
    ],
    hints: [
      "Put the storing and finding in a class or module of its own, and let the routes call it. The routes should not know how the data is kept.",
      "Sort when you read, so a new book lands in the right place without extra work.",
    ],
    mistakes: ["Sorting by id instead of by title", "Putting the list straight inside each route"],
  },
  {
    key: "4m",
    title: "Filter and remove",
    statement: [
      p(
        "Build the same library again (`POST /library`, `GET /library` sorted by title, `GET /library/{id}`). Then add:",
      ),
      js(
        'GET /library?author=narayan   →  only that author\'s books, ignoring capital letters, sorted by title\nDELETE /library/{id}           →  204, or 404 with { "error": "book not found" }',
      ),
    ],
    examples: [{ input: "GET /library?author=narayan", output: "two books" }],
    visible: [
      post(
        "/library",
        { title: "Swami and Friends", author: "Narayan" },
        { status: 201, body: { id: 1, title: "Swami and Friends", author: "Narayan" } },
      ),
      post(
        "/library",
        { title: "Gitanjali", author: "Tagore" },
        { status: 201, body: { id: 2, title: "Gitanjali", author: "Tagore" } },
      ),
      post(
        "/library",
        { title: "Malgudi Days", author: "Narayan" },
        { status: 201, body: { id: 3, title: "Malgudi Days", author: "Narayan" } },
      ),
      get("/library?author=narayan", {
        status: 200,
        body: [
          { id: 3, title: "Malgudi Days", author: "Narayan" },
          { id: 1, title: "Swami and Friends", author: "Narayan" },
        ],
      }),
    ],
    hidden: [
      get(
        "/library?author=nobody",
        { status: 200, body: [] },
        "An author with no books gives an empty list",
      ),
      serve({ method: "DELETE", path: "/library/1" }, { status: 204 }, "DELETE removes a book"),
      serve(
        { method: "DELETE", path: "/library/1" },
        err(404, "book not found"),
        "Deleting it twice is 404",
      ),
      get(
        "/library?author=NARAYAN",
        { status: 200, body: [{ id: 3, title: "Malgudi Days", author: "Narayan" }] },
        "The filter ignores capital letters",
      ),
      get("/library", {
        status: 200,
        body: [
          { id: 2, title: "Gitanjali", author: "Tagore" },
          { id: 3, title: "Malgudi Days", author: "Narayan" },
        ],
      }),
    ],
    hints: [
      "The filter is optional. With no author, return everything.",
      "Compare the author in lower case on both sides.",
    ],
    mistakes: ["Filtering with a case-sensitive match", "Returning books unsorted when filtered"],
  },
  {
    key: "4h",
    title: "Pages of results",
    statement: [
      p(
        '`POST /items` takes `{ "name" }` and answers `201` with `{ "id", "name" }` (ids from 1). `GET /items` answers one page of items in the order they were added:',
      ),
      js(
        'GET /items?page=2&size=2  →  { "items": [ ... ], "page": 2, "size": 2, "total": 5, "pages": 3 }',
      ),
      p(
        '`page` defaults to 1 and `size` to 10. A `page` below 1 is `400` with `{ "error": "page must be at least 1" }`, and a `size` below 1 is `400` with `{ "error": "size must be at least 1" }`. A page past the end gives an empty `items` list.',
      ),
    ],
    examples: [{ input: "GET /items?page=3&size=2 with 5 items", output: "1 item, pages: 3" }],
    visible: [
      ...["Pen", "Ink", "Pad", "Bag", "Cap"].map((name, index) =>
        post("/items", { name }, { status: 201, body: { id: index + 1, name } }, `Add ${name}`),
      ),
      get("/items?page=2&size=2", {
        status: 200,
        body: {
          items: [
            { id: 3, name: "Pad" },
            { id: 4, name: "Bag" },
          ],
          page: 2,
          size: 2,
          total: 5,
          pages: 3,
        },
      }),
    ],
    hidden: [
      get(
        "/items?page=3&size=2",
        {
          status: 200,
          body: { items: [{ id: 5, name: "Cap" }], page: 3, size: 2, total: 5, pages: 3 },
        },
        "The last page is short",
      ),
      get(
        "/items?page=4&size=2",
        { status: 200, body: { items: [], page: 4, size: 2, total: 5, pages: 3 } },
        "A page past the end is empty",
      ),
      get(
        "/items",
        {
          status: 200,
          body: {
            items: [
              { id: 1, name: "Pen" },
              { id: 2, name: "Ink" },
              { id: 3, name: "Pad" },
              { id: 4, name: "Bag" },
              { id: 5, name: "Cap" },
            ],
            page: 1,
            size: 10,
            total: 5,
            pages: 1,
          },
        },
        "The defaults show everything",
      ),
      get("/items?page=0", err(400, "page must be at least 1")),
      get("/items?size=0", err(400, "size must be at least 1")),
    ],
    hints: [
      "The first item of a page is at (page − 1) × size. Take `size` items from there.",
      "The number of pages is the total divided by the size, rounded up.",
    ],
    mistakes: [
      "Starting the first page at position 1 instead of 0",
      "Rounding the page count down",
    ],
  },

  /* --------------------------------------------------------------- 5: authentication */
  {
    key: "5e",
    title: "Log in",
    statement: [
      p(
        "Two people can sign in: `asha` with password `pass123`, and `admin` with password `admin123`.",
      ),
      p(
        '`POST /login` takes `{ "username", "password" }`. If they match, answer `200` with `{ "token": <text> }`, where the token is a new random string. If they do not match, answer `401` with `{ "error": "wrong username or password" }`. If either field is missing, answer `400` with `{ "error": "username and password are required" }`.',
      ),
    ],
    examples: [
      {
        input: 'POST /login { "username": "asha", "password": "pass123" }',
        output: "200, a token",
      },
    ],
    visible: [
      post(
        "/login",
        { username: "asha", password: "pass123" },
        { status: 200, body: { token: "<string>" } },
      ),
      post(
        "/login",
        { username: "asha", password: "nope" },
        err(401, "wrong username or password"),
      ),
    ],
    hidden: [
      post(
        "/login",
        { username: "admin", password: "admin123" },
        { status: 200, body: { token: "<string>" } },
      ),
      post(
        "/login",
        { username: "nobody", password: "x" },
        err(401, "wrong username or password"),
        "An unknown user is 401",
      ),
      post(
        "/login",
        { username: "asha" },
        err(400, "username and password are required"),
        "A missing password is 400",
      ),
      post("/login", {}, err(400, "username and password are required"), "An empty body is 400"),
    ],
    hints: [
      "Check the two fields exist (400) before you compare them (401).",
      "Make a token that cannot be guessed: your language has a secure random generator.",
    ],
    mistakes: [
      "Using the username as the token",
      "Telling the caller whether the username or the password was wrong",
    ],
  },
  {
    key: "5m",
    title: "Who am I",
    statement: [
      p("Keep the log-in from before. Remember which user each token belongs to."),
      p(
        '`GET /me` with the header `Authorization: Bearer <token>` answers `200` with `{ "username": <name> }`. Without the header, with a token you did not give out, or with any other kind of header, answer `401` with `{ "error": "login required" }`.',
      ),
    ],
    examples: [{ input: "GET /me with a valid token", output: '200, { "username": "asha" }' }],
    visible: [
      login("asha", "pass123"),
      serve(
        { path: "/me", headers: authed("token") },
        { status: 200, body: { username: "asha" } },
        "A token gets in",
      ),
      get("/me", err(401, "login required"), "No header is 401"),
    ],
    hidden: [
      serve(
        { path: "/me", headers: { authorization: "Bearer made-up" } },
        err(401, "login required"),
        "A made-up token is 401",
      ),
      serve(
        { path: "/me", headers: { authorization: "Basic abc" } },
        err(401, "login required"),
        "Another scheme is 401",
      ),
      login("admin", "admin123", "adminToken"),
      serve(
        { path: "/me", headers: authed("adminToken") },
        { status: 200, body: { username: "admin" } },
        "Each token knows its own user",
      ),
      serve(
        { path: "/me", headers: authed("token") },
        { status: 200, body: { username: "asha" } },
        "The first token still works",
      ),
    ],
    hints: [
      "Keep a map from token to username. A login adds to it, and /me looks in it.",
      "The header looks like `Bearer <token>`. Split off the word Bearer, then look the rest up.",
    ],
    mistakes: ["Checking only that a header exists", "Giving every user the same token"],
  },
  {
    key: "5h",
    title: "Admins only",
    statement: [
      p("Add `GET /admin/report`. With a valid token it answers by who is calling:"),
      js(
        'admin  →  200 { "report": "ok" }\nasha   →  403 { "error": "admins only" }\nno valid token  →  401 { "error": "login required" }',
      ),
      p("`POST /login` and `GET /me` keep working as before. `admin` is the only admin."),
    ],
    examples: [{ input: "GET /admin/report as asha", output: "403" }],
    visible: [
      login("asha", "pass123"),
      login("admin", "admin123", "adminToken"),
      serve(
        { path: "/admin/report", headers: authed("adminToken") },
        { status: 200, body: { report: "ok" } },
      ),
      serve({ path: "/admin/report", headers: authed("token") }, err(403, "admins only")),
    ],
    hidden: [
      get("/admin/report", err(401, "login required"), "No token is 401, not 403"),
      serve(
        { path: "/admin/report", headers: { authorization: "Bearer nope" } },
        err(401, "login required"),
        "A made-up token is 401",
      ),
      serve(
        { path: "/me", headers: authed("adminToken") },
        { status: 200, body: { username: "admin" } },
        "/me still works",
      ),
    ],
    hints: [
      "Two different questions: who are you (401 if unknown), and may you do this (403 if not).",
      "Do the first check, then the second, in that order.",
    ],
    mistakes: [
      "Answering 401 for a signed-in user who is not an admin",
      "Answering 403 when nobody is signed in",
    ],
  },

  /* ----------------------------------------------------------------- 6: testing */
  {
    key: "6e",
    title: "Fix the status codes",
    statement: [
      p(
        "The pet shelter API below mostly works, but two answers use the wrong status code. Use the failing checks to find them and fix them.",
      ),
      js(
        'POST /pets  { "name": "Moti" }  →  201 { "id": 1, "name": "Moti" }\nGET /pets/{id}                   →  200, or 404 { "error": "pet not found" }\nA blank name is 400 { "error": "name is required" }',
      ),
    ],
    examples: [{ input: "GET /pets/5", output: '404, { "error": "pet not found" }' }],
    visible: [
      post("/pets", { name: "Moti" }, { status: 201, body: { id: 1, name: "Moti" } }),
      get("/pets/5", err(404, "pet not found")),
    ],
    hidden: [
      get("/pets/1", { status: 200, body: { id: 1, name: "Moti" } }),
      post("/pets", { name: "" }, err(400, "name is required"), "A blank name is 400"),
      post("/pets", { name: "Chintu" }, { status: 201, body: { id: 2, name: "Chintu" } }),
      get("/pets/0", err(404, "pet not found")),
    ],
    hints: [
      "Run the checks and read which ones fail. Each failure shows the status you got and the status expected.",
      "Two lines are the problem. Change only the status code on each.",
    ],
    mistakes: ["Rewriting the whole program instead of reading what the failing checks say"],
  },
  {
    key: "6m",
    title: "Off by one",
    statement: [
      p(
        "`GET /range?start=3&end=6` should list every whole number from `start` to `end`, **including** both ends, and count them:",
      ),
      js('{ "numbers": [3, 4, 5, 6], "count": 4 }'),
      p(
        'If `start` is after `end`, answer `400` with `{ "error": "start must not be after end" }`. The code below has two bugs. Find them with the checks.',
      ),
    ],
    examples: [{ input: "GET /range?start=1&end=1", output: "{ numbers: [1], count: 1 }" }],
    visible: [
      get("/range?start=3&end=6", { status: 200, body: { numbers: [3, 4, 5, 6], count: 4 } }),
    ],
    hidden: [
      get("/range?start=1&end=1", { status: 200, body: { numbers: [1], count: 1 } }),
      get("/range?start=-2&end=2", { status: 200, body: { numbers: [-2, -1, 0, 1, 2], count: 5 } }),
      get("/range?start=5&end=2", err(400, "start must not be after end")),
    ],
    hints: [
      "The loop stops one number too early. Does it use less than, or less than or equal?",
      "The second bug is a missing check at the top: decide before building the list.",
    ],
    mistakes: ["Fixing the loop but forgetting the 400 case"],
  },
  {
    key: "6h",
    title: "The shopping cart",
    statement: [
      p(
        'A cart API: `POST /cart/items` takes `{ "name", "price", "qty" }` and answers `201` with the same item. `GET /cart` answers `{ "items": [...], "total": <number> }`.',
      ),
      p(
        "The total is the sum of price × qty. When it is **1000 or more**, take 10% off, rounding the discount down to a whole number. Three bugs hide in the code below. The checks will show them.",
      ),
    ],
    examples: [{ input: "2 × 400 and 1 × 300", output: "total 1100 − 110 = 990" }],
    visible: [
      post(
        "/cart/items",
        { name: "Pen", price: 100, qty: 3 },
        { status: 201, body: { name: "Pen", price: 100, qty: 3 } },
      ),
      get("/cart", {
        status: 200,
        body: { items: [{ name: "Pen", price: 100, qty: 3 }], total: 300 },
      }),
    ],
    hidden: [
      post(
        "/cart/items",
        { name: "Lamp", price: 400, qty: 2 },
        { status: 201, body: { name: "Lamp", price: 400, qty: 2 } },
      ),
      get(
        "/cart",
        {
          status: 200,
          body: {
            items: [
              { name: "Pen", price: 100, qty: 3 },
              { name: "Lamp", price: 400, qty: 2 },
            ],
            total: 990,
          },
        },
        "1100 gets 10% off",
      ),
      serve({ method: "DELETE", path: "/cart" }, { status: 204 }, "DELETE /cart empties it"),
      post(
        "/cart/items",
        { name: "Book", price: 999, qty: 1 },
        { status: 201, body: { name: "Book", price: 999, qty: 1 } },
      ),
      get(
        "/cart",
        { status: 200, body: { items: [{ name: "Book", price: 999, qty: 1 }], total: 999 } },
        "999 gets no discount",
      ),
      post(
        "/cart/items",
        { name: "Pin", price: 1, qty: 1 },
        { status: 201, body: { name: "Pin", price: 1, qty: 1 } },
      ),
      get(
        "/cart",
        {
          status: 200,
          body: {
            items: [
              { name: "Book", price: 999, qty: 1 },
              { name: "Pin", price: 1, qty: 1 },
            ],
            total: 900,
          },
        },
        "Exactly 1000 gets 10% off",
      ),
    ],
    hints: [
      "Check the three things separately: the line total, the cut-off, and the amount taken off.",
      "Exactly 1000 must get the discount. Take 10% of the total, not a flat 10.",
    ],
    mistakes: [
      "Using > instead of >=",
      "Taking off 10 instead of 10 percent",
      "Adding up prices without the quantity",
    ],
  },

  /* -------------------------------------------------------------------- 7: security */
  {
    key: "7e",
    title: "Safe headers",
    statement: [
      p("Every response, including errors such as 404, must carry two headers:"),
      js("X-Content-Type-Options: nosniff\nX-Frame-Options: DENY"),
      p(
        'Keep `GET /hello` answering `{ "message": "Hello, Witness" }`. Add the headers in one place that every response passes through, not inside each route.',
      ),
    ],
    examples: [{ input: "GET /nope", output: "404, with both headers" }],
    visible: [
      serve(
        { path: "/hello" },
        {
          status: 200,
          body: { message: "Hello, Witness" },
          headers: { "x-content-type-options": "nosniff", "x-frame-options": "DENY" },
        },
        "A normal response has both headers",
      ),
    ],
    hidden: [
      serve(
        { path: "/nope" },
        {
          status: 404,
          headers: { "x-content-type-options": "nosniff", "x-frame-options": "DENY" },
        },
        "A 404 has both headers",
      ),
      serve(
        { method: "POST", path: "/hello" },
        { status: 405, headers: { "x-content-type-options": "nosniff" } },
        "A 405 has the headers too",
      ),
    ],
    hints: [
      "Middleware, a filter or a wrapper runs for every request. Set the headers there.",
      "Error responses pass through it too, so one place covers them all.",
    ],
    mistakes: ["Adding the headers to one route only, so a 404 goes out bare"],
  },
  {
    key: "7m",
    title: "Never send the password",
    statement: [
      p(
        '`POST /users` takes `{ "name", "email", "password" }` and answers `201` with `{ "id", "name", "email" }` (ids from 1). `GET /users/{id}` answers the same three fields, or `404` with `{ "error": "user not found" }`.',
      ),
      p(
        'The password must **never** appear in any answer, and must not be stored as written: keep a salted hash. `POST /users/{id}/check` takes `{ "password" }` and answers `{ "valid": true }` or `{ "valid": false }`.',
      ),
    ],
    examples: [
      { input: "GET /users/1", output: '{ "id": 1, "name": "Asha", "email": "asha@x.in" }' },
    ],
    visible: [
      post(
        "/users",
        { name: "Asha", email: "asha@x.in", password: "s3cret!" },
        { status: 201, body: { id: 1, name: "Asha", email: "asha@x.in" } },
      ),
      get("/users/1", { status: 200, body: { id: 1, name: "Asha", email: "asha@x.in" } }),
    ],
    hidden: [
      get("/users/2", err(404, "user not found")),
      post(
        "/users/1/check",
        { password: "s3cret!" },
        { status: 200, body: { valid: true } },
        "The right password is valid",
      ),
      post(
        "/users/1/check",
        { password: "S3cret!" },
        { status: 200, body: { valid: false } },
        "The wrong password is not",
      ),
      post(
        "/users",
        { name: "Ravi", email: "ravi@x.in", password: "s3cret!" },
        { status: 201, body: { id: 2, name: "Ravi", email: "ravi@x.in" } },
      ),
      post(
        "/users/2/check",
        { password: "s3cret!" },
        { status: 200, body: { valid: true } },
        "Two users may share a password",
      ),
    ],
    hints: [
      "Build the answer from the fields you want to send, not from the stored record.",
      "Hash the password with a random salt when saving. To check, hash the attempt with the same salt and compare.",
    ],
    mistakes: [
      "Returning the whole stored record, password included",
      "Storing the password as written",
    ],
  },
  {
    key: "7h",
    title: "Lock after three tries",
    statement: [
      p(
        'Two accounts: `asha` / `pass123` and `ravi` / `pass456`. `POST /login` with `{ "username", "password" }` answers `200` with `{ "ok": true }` for a match and `401` with `{ "error": "wrong username or password" }` for a miss.',
      ),
      p(
        'After **three failed** attempts for a username, every further attempt for that username, even with the right password, answers `429` with `{ "error": "too many attempts" }`. Other usernames are not affected. A correct login before the lock does not reset anything: count only failures.',
      ),
    ],
    examples: [{ input: "three wrong tries then the right one", output: "429" }],
    visible: [
      post(
        "/login",
        { username: "asha", password: "a" },
        err(401, "wrong username or password"),
        "Try 1 is refused",
      ),
      post(
        "/login",
        { username: "asha", password: "b" },
        err(401, "wrong username or password"),
        "Try 2 is refused",
      ),
      post(
        "/login",
        { username: "asha", password: "c" },
        err(401, "wrong username or password"),
        "Try 3 is refused",
      ),
      post(
        "/login",
        { username: "asha", password: "pass123" },
        err(429, "too many attempts"),
        "Try 4 is locked out",
      ),
    ],
    hidden: [
      post(
        "/login",
        { username: "ravi", password: "pass456" },
        { status: 200, body: { ok: true } },
        "Another user is not locked",
      ),
      post(
        "/login",
        { username: "asha", password: "pass123" },
        err(429, "too many attempts"),
        "Asha stays locked",
      ),
      post(
        "/login",
        { username: "ravi", password: "x" },
        err(401, "wrong username or password"),
        "One failure for Ravi",
      ),
      post(
        "/login",
        { username: "ravi", password: "pass456" },
        { status: 200, body: { ok: true } },
        "Ravi can still log in",
      ),
    ],
    hints: [
      "Keep a count of failures for each username. Look at it before you check the password.",
      "Add one to the count only when the password is wrong.",
    ],
    mistakes: [
      "Counting attempts across all users",
      "Letting the right password through after the lock",
    ],
  },

  /* ------------------------------------------------------- 8: performance and caching */
  {
    key: "8e",
    title: "Tell caches what to do",
    statement: [
      p(
        '`GET /catalog` answers `[{ "id": 1, "name": "Notebook" }, { "id": 2, "name": "Pen" }]` and may be cached by anyone for a minute: `Cache-Control: public, max-age=60`.',
      ),
      p("`GET /orders` answers `[]` and must never be stored: `Cache-Control: no-store`."),
    ],
    examples: [{ input: "GET /catalog", output: "header Cache-Control: public, max-age=60" }],
    visible: [
      serve(
        { path: "/catalog" },
        {
          status: 200,
          body: [
            { id: 1, name: "Notebook" },
            { id: 2, name: "Pen" },
          ],
          headers: { "cache-control": "public, max-age=60" },
        },
      ),
      serve(
        { path: "/orders" },
        { status: 200, body: [], headers: { "cache-control": "no-store" } },
      ),
    ],
    hidden: [serve({ path: "/nope" }, { status: 404 }, "An unknown path is 404")],
    hints: [
      "A response header is set before you send the body.",
      "Private or changing data must say no-store. Shared data that rarely changes may say how long it stays fresh.",
    ],
    mistakes: ["Caching /orders", "Writing max-age in minutes instead of seconds"],
  },
  {
    key: "8m",
    title: "Only if it changed",
    statement: [
      p(
        '`GET /report` answers `{ "total": 42 }` with the header `ETag: "v1"` (the quotes are part of the value).',
      ),
      p(
        'When the request carries `If-None-Match: "v1"`, answer `304` with no body instead. Any other value gets the full `200` answer.',
      ),
    ],
    examples: [{ input: 'GET /report with If-None-Match: "v1"', output: "304" }],
    visible: [
      serve({ path: "/report" }, { status: 200, body: { total: 42 }, headers: { etag: '"v1"' } }),
      serve(
        { path: "/report", headers: { "if-none-match": '"v1"' } },
        { status: 304 },
        "The same version is 304",
      ),
    ],
    hidden: [
      serve(
        { path: "/report", headers: { "if-none-match": '"v0"' } },
        { status: 200, body: { total: 42 } },
        "An old version gets the full answer",
      ),
      serve(
        { path: "/report", headers: { "if-none-match": '"v1"' } },
        { status: 304 },
        "Still 304 the next time",
      ),
    ],
    hints: [
      "The caller sends the version it holds. If it matches the current one, there is nothing new to send.",
      "A 304 has no body. Check the header first, before you build the answer.",
    ],
    mistakes: ["Answering 304 without checking the header value", "Sending a body with 304"],
  },
  {
    key: "8h",
    title: "Remember the answer",
    statement: [
      p(
        '`GET /fib/{n}` answers the n-th Fibonacci number (`fib(0)` is 0, `fib(1)` is 1) as `{ "value": 55, "cached": false }`. The first time an `n` is asked it is worked out and `cached` is false. After that the stored answer is used and `cached` is true.',
      ),
      p(
        '`GET /stats` answers `{ "computed": <how many different n were worked out>, "hits": <how many answers came from the store> }`. A negative `n` is `400` with `{ "error": "n must be 0 or more" }`. An `n` above 70 is `400` with `{ "error": "n must be 70 or less" }`.',
      ),
    ],
    examples: [{ input: "GET /fib/10 twice", output: "cached false, then true" }],
    visible: [
      get("/fib/10", { status: 200, body: { value: 55, cached: false } }),
      get(
        "/fib/10",
        { status: 200, body: { value: 55, cached: true } },
        "The second time it is cached",
      ),
      get("/stats", { status: 200, body: { computed: 1, hits: 1 } }),
    ],
    hidden: [
      get("/fib/20", { status: 200, body: { value: 6765, cached: false } }),
      get("/fib/0", { status: 200, body: { value: 0, cached: false } }),
      get(
        "/fib/70",
        { status: 200, body: { value: 190392490709135, cached: false } },
        "Fib 70 needs more than 32 bits",
      ),
      get("/fib/-1", err(400, "n must be 0 or more")),
      get("/fib/71", err(400, "n must be 70 or less")),
      get("/fib/20", { status: 200, body: { value: 6765, cached: true } }),
      get("/stats", { status: 200, body: { computed: 4, hits: 2 } }, "A refused n is not counted"),
    ],
    hints: [
      "A map from n to its answer, living outside the route, is the whole cache.",
      "Count a hit when the map already has the n, and a computed when you add one.",
    ],
    mistakes: ["Counting refused values", "Using a plain number type that overflows past fib(46)"],
  },

  /* ---------------------------------------------------------------- 9: deploying */
  {
    key: "9e",
    title: "A health check",
    statement: [
      p(
        "Hosting platforms call a path to ask whether your app is alive. `GET /health` answers `200` with:",
      ),
      js('{ "status": "ok", "version": "1.0.0" }'),
      p('`GET /hello` keeps answering `{ "message": "Hello, Witness" }`.'),
    ],
    examples: [{ input: "GET /health", output: '200, { "status": "ok", "version": "1.0.0" }' }],
    visible: [get("/health", { status: 200, body: { status: "ok", version: "1.0.0" } })],
    hidden: [
      get("/hello", { status: 200, body: { message: "Hello, Witness" } }),
      get(
        "/health",
        { status: 200, body: { status: "ok", version: "1.0.0" } },
        "It answers every time",
      ),
      serve({ method: "POST", path: "/health" }, { status: 405 }, "POST /health is 405"),
    ],
    hints: [
      "A health route does almost nothing, so it answers even when the app is busy.",
      "Keep the version in one named constant, so a release changes one line.",
    ],
    mistakes: ["Making the health check call a database, so it fails when the database is slow"],
  },
  {
    key: "9m",
    title: "Ready when warm",
    statement: [
      p(
        'A new copy of the app needs a moment before it can serve people. `GET /ready` answers `503` with `{ "ready": false }` until `POST /warmup` has been called. After that it answers `200` with `{ "ready": true }`.',
      ),
      p(
        '`POST /warmup` answers `200` with `{ "ready": true }` and can be called any number of times.',
      ),
    ],
    examples: [{ input: "GET /ready before warm-up", output: '503, { "ready": false }' }],
    visible: [
      get("/ready", { status: 503, body: { ready: false } }),
      serve({ method: "POST", path: "/warmup" }, { status: 200, body: { ready: true } }),
      get("/ready", { status: 200, body: { ready: true } }),
    ],
    hidden: [
      serve(
        { method: "POST", path: "/warmup" },
        { status: 200, body: { ready: true } },
        "Warm-up twice is fine",
      ),
      get("/ready", { status: 200, body: { ready: true } }, "Still ready"),
    ],
    hints: [
      "A single true or false value, kept outside the routes, is all the state you need.",
      "Use 503 (service unavailable) while it is false: it tells the platform to wait, not to restart.",
    ],
    mistakes: ["Answering 200 with ready false, so the platform sends traffic too early"],
  },
  {
    key: "9h",
    title: "Count every request",
    statement: [
      p(
        'Keep `GET /hello` answering `{ "message": "Hello, Witness" }`. Count every request the server receives, **including ones that end in 404**, but not requests to `/metrics` itself.',
      ),
      p(
        '`GET /metrics` answers `{ "total": <count>, "paths": { "/hello": 2, ... } }`, counting by path without the query string. Count in one place that every request passes through.',
      ),
    ],
    examples: [
      {
        input: "two hellos and one missing page",
        output: 'total 3, paths { "/hello": 2, "/nope": 1 }',
      },
    ],
    visible: [
      get("/hello", { status: 200, body: { message: "Hello, Witness" } }),
      get("/hello?x=1", { status: 200, body: { message: "Hello, Witness" } }),
      get("/nope", NOT_FOUND),
      get("/metrics", { status: 200, body: { total: 3, paths: { "/hello": 2, "/nope": 1 } } }),
    ],
    hidden: [
      get("/hello", { status: 200, body: { message: "Hello, Witness" } }),
      get(
        "/metrics",
        { status: 200, body: { total: 4, paths: { "/hello": 3, "/nope": 1 } } },
        "Asking for metrics is not counted",
      ),
    ],
    hints: [
      "Middleware or a filter sees every request, even ones no route matches.",
      "Use the path without the query as the key, and skip the metrics path itself.",
    ],
    mistakes: [
      "Counting inside the routes, so 404s are missed",
      "Counting the metrics request itself",
    ],
  },
];

/**
 * The 18 test questions each server course shares: six for each level's test. They are smaller
 * than the course tasks and answered once, with no starter beyond the language's own skeleton.
 */
export const TEST_SPECS: Spec[] = [
  /* --------------------------------------------------------------------- Foundation */
  {
    key: "ft1",
    title: "A version route",
    statement: [
      p("Answer `GET /version` with `200` and this JSON:"),
      js('{ "name": "witness", "version": "1.0" }'),
    ],
    visible: [get("/version", { status: 200, body: { name: "witness", version: "1.0" } })],
    hidden: [serve({ method: "POST", path: "/version" }, { status: 405 })],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "ft2",
    title: "Multiply two numbers",
    statement: [
      p(
        '`GET /multiply?a=6&b=7` answers `{ "product": 42 }`. Both are whole numbers and may be negative.',
      ),
    ],
    visible: [get("/multiply?a=6&b=7", { status: 200, body: { product: 42 } })],
    hidden: [
      get("/multiply?a=-3&b=5", { status: 200, body: { product: -15 } }),
      get("/multiply?a=0&b=9", { status: 200, body: { product: 0 } }),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "ft3",
    title: "Find a user",
    statement: [
      p(
        'Two users are stored: `1` Asha and `2` Ravi. `GET /users/{id}` answers `{ "id": 1, "name": "Asha" }`. Any other id is `404` with `{ "error": "user not found" }`.',
      ),
    ],
    visible: [
      get("/users/1", { status: 200, body: { id: 1, name: "Asha" } }),
      get("/users/5", err(404, "user not found")),
    ],
    hidden: [
      get("/users/2", { status: 200, body: { id: 2, name: "Ravi" } }),
      get("/users/0", err(404, "user not found")),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "ft4",
    title: "Shout a word",
    statement: [
      p(
        "`GET /shout/{word}` answers the word in capital letters with an exclamation mark, as plain text (`text/plain`): `/shout/hello` gives `HELLO!`.",
      ),
    ],
    visible: [
      serve(
        { path: "/shout/hello" },
        { status: 200, body: "HELLO!", headers: { "content-type": "contains:text/plain" } },
      ),
    ],
    hidden: [
      get("/shout/witness", { status: 200, body: "WITNESS!" }),
      get("/shout/Go", { status: 200, body: "GO!" }),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "ft5",
    title: "Post a comment",
    statement: [
      p(
        '`POST /comments` takes `{ "text" }`, saves it (ids from 1) and answers `201` with `{ "id", "text" }`. A missing or blank text is `400` with `{ "error": "text is required" }`.',
      ),
    ],
    visible: [
      post("/comments", { text: "Nice work" }, { status: 201, body: { id: 1, text: "Nice work" } }),
      post("/comments", { text: "" }, err(400, "text is required")),
    ],
    hidden: [
      post(
        "/comments",
        { text: "Thanks" },
        { status: 201, body: { id: 2, text: "Thanks" } },
        "The refused comment used no id",
      ),
      post("/comments", {}, err(400, "text is required"), "A missing text is 400"),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "ft6",
    title: "Delete a file",
    statement: [
      p(
        'Two files are stored: `a.txt` and `b.txt`. `DELETE /files/{name}` answers `204` and removes it. A name that is not stored (or was already removed) is `404` with `{ "error": "file not found" }`.',
      ),
    ],
    visible: [
      serve({ method: "DELETE", path: "/files/a.txt" }, { status: 204 }),
      serve(
        { method: "DELETE", path: "/files/a.txt" },
        err(404, "file not found"),
        "Again it is 404",
      ),
    ],
    hidden: [
      serve({ method: "DELETE", path: "/files/b.txt" }, { status: 204 }),
      serve({ method: "DELETE", path: "/files/c.txt" }, err(404, "file not found")),
    ],
    hints: ["", ""],
    mistakes: [],
  },

  /* ------------------------------------------------------------------ Intermediate */
  {
    key: "it1",
    title: "Products up to a price",
    statement: [
      p(
        '`POST /products` takes `{ "name", "price" }` and answers `201` with it and an id (from 1). `GET /products?max=300` answers the products that cost at most `max`, sorted by name; with no `max` it answers all of them.',
      ),
    ],
    visible: [
      post(
        "/products",
        { name: "Lamp", price: 800 },
        { status: 201, body: { id: 1, name: "Lamp", price: 800 } },
      ),
      post(
        "/products",
        { name: "Bag", price: 450 },
        { status: 201, body: { id: 2, name: "Bag", price: 450 } },
      ),
      post(
        "/products",
        { name: "Pen", price: 10 },
        { status: 201, body: { id: 3, name: "Pen", price: 10 } },
      ),
      get("/products?max=500", {
        status: 200,
        body: [
          { id: 2, name: "Bag", price: 450 },
          { id: 3, name: "Pen", price: 10 },
        ],
      }),
    ],
    hidden: [
      get(
        "/products?max=450",
        {
          status: 200,
          body: [
            { id: 2, name: "Bag", price: 450 },
            { id: 3, name: "Pen", price: 10 },
          ],
        },
        "A price equal to max is included",
      ),
      get("/products?max=5", { status: 200, body: [] }),
      get("/products", {
        status: 200,
        body: [
          { id: 2, name: "Bag", price: 450 },
          { id: 1, name: "Lamp", price: 800 },
          { id: 3, name: "Pen", price: 10 },
        ],
      }),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "it2",
    title: "Count by category",
    statement: [
      p(
        '`POST /things` takes `{ "name", "category" }` and answers `201`. `GET /things/count?category=toys` answers `{ "count": <how many things have that category> }`, ignoring capital letters. With no category it counts all of them.',
      ),
    ],
    visible: [
      post("/things", { name: "Top", category: "Toys" }, { status: 201 }),
      post("/things", { name: "Kite", category: "toys" }, { status: 201 }),
      post("/things", { name: "Pen", category: "stationery" }, { status: 201 }),
      get("/things/count?category=toys", { status: 200, body: { count: 2 } }),
    ],
    hidden: [
      get("/things/count?category=STATIONERY", { status: 200, body: { count: 1 } }),
      get("/things/count?category=food", { status: 200, body: { count: 0 } }),
      get("/things/count", { status: 200, body: { count: 3 } }),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "it3",
    title: "A secret page",
    statement: [
      p(
        '`asha` / `pass123` can log in. `POST /login` answers `200` with `{ "token" }` or `401` with `{ "error": "wrong username or password" }`. `GET /secret` needs `Authorization: Bearer <token>` and answers `{ "secret": "42" }`; otherwise `401` with `{ "error": "login required" }`.',
      ),
    ],
    visible: [
      login("asha", "pass123"),
      serve({ path: "/secret", headers: authed("token") }, { status: 200, body: { secret: "42" } }),
      get("/secret", err(401, "login required")),
    ],
    hidden: [
      post("/login", { username: "asha", password: "x" }, err(401, "wrong username or password")),
      serve(
        { path: "/secret", headers: { authorization: "Bearer nope" } },
        err(401, "login required"),
      ),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "it4",
    title: "Register",
    statement: [
      p(
        '`POST /register` takes `{ "username", "password" }`. A password shorter than 6 characters is `400` with `{ "error": "password too short" }`. A username that is already taken is `409` with `{ "error": "username taken" }`. Otherwise answer `201` with `{ "username" }`.',
      ),
    ],
    visible: [
      post(
        "/register",
        { username: "asha", password: "secret1" },
        { status: 201, body: { username: "asha" } },
      ),
      post("/register", { username: "ravi", password: "abc" }, err(400, "password too short")),
    ],
    hidden: [
      post("/register", { username: "asha", password: "another1" }, err(409, "username taken")),
      post(
        "/register",
        { username: "ravi", password: "abcdef" },
        { status: 201, body: { username: "ravi" } },
        "Six characters is long enough",
      ),
      post(
        "/register",
        { username: "ravi", password: "abc" },
        err(400, "password too short"),
        "Too short is checked first",
      ),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "it5",
    title: "Fix the discount",
    statement: [
      p(
        '`GET /discount?price=200&percent=10` should answer `{ "final": 180 }`: the price minus that percent of it, rounded down to a whole number. The code below gives the wrong answer. Fix it.',
      ),
    ],
    visible: [get("/discount?price=200&percent=10", { status: 200, body: { final: 180 } })],
    hidden: [
      get("/discount?price=999&percent=10", { status: 200, body: { final: 900 } }),
      get("/discount?price=50&percent=0", { status: 200, body: { final: 50 } }),
      get("/discount?price=80&percent=100", { status: 200, body: { final: 0 } }),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "it6",
    title: "Fix the pages",
    statement: [
      p(
        'The numbers 1 to 10 are shared in pages. `GET /pages?page=2&size=3` should answer `{ "items": [4, 5, 6], "hasMore": true }`; `hasMore` is true when more numbers come after this page. The first page is page 1. The code below is wrong. Fix it.',
      ),
    ],
    visible: [
      get("/pages?page=2&size=3", { status: 200, body: { items: [4, 5, 6], hasMore: true } }),
    ],
    hidden: [
      get("/pages?page=1&size=3", { status: 200, body: { items: [1, 2, 3], hasMore: true } }),
      get("/pages?page=4&size=3", { status: 200, body: { items: [10], hasMore: false } }),
      get(
        "/pages?page=2&size=5",
        { status: 200, body: { items: [6, 7, 8, 9, 10], hasMore: false } },
        "An exact last page has no more",
      ),
    ],
    hints: ["", ""],
    mistakes: [],
  },

  /* --------------------------------------------------------------------- Advanced */
  {
    key: "at1",
    title: "Frame-proof pages",
    statement: [
      p(
        'Every response must carry `X-Frame-Options: DENY`, including errors. `GET /hello` answers `{ "message": "Hello, Witness" }`.',
      ),
    ],
    visible: [
      serve(
        { path: "/hello" },
        {
          status: 200,
          body: { message: "Hello, Witness" },
          headers: { "x-frame-options": "DENY" },
        },
      ),
    ],
    hidden: [
      serve(
        { path: "/missing" },
        { status: 404, headers: { "x-frame-options": "DENY" } },
        "A 404 has it too",
      ),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "at2",
    title: "A rate limit",
    statement: [
      p(
        '`GET /ping` answers `{ "pong": true }` for the first three requests the server ever receives on that path. From the fourth on it answers `429` with `{ "error": "too many requests" }`.',
      ),
    ],
    visible: [
      get("/ping", { status: 200, body: { pong: true } }),
      get("/ping", { status: 200, body: { pong: true } }),
      get("/ping", { status: 200, body: { pong: true } }),
      get("/ping", err(429, "too many requests")),
    ],
    hidden: [get("/ping", err(429, "too many requests"), "It stays limited")],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "at3",
    title: "An ETag for the menu",
    statement: [
      p(
        '`GET /menu` answers `["tea", "coffee"]` with the header `ETag: "m1"`. A request with `If-None-Match: "m1"` gets `304` and no body.',
      ),
    ],
    visible: [
      serve({ path: "/menu" }, { status: 200, body: ["tea", "coffee"], headers: { etag: '"m1"' } }),
      serve({ path: "/menu", headers: { "if-none-match": '"m1"' } }, { status: 304 }),
    ],
    hidden: [
      serve(
        { path: "/menu", headers: { "if-none-match": '"zzz"' } },
        { status: 200, body: ["tea", "coffee"] },
      ),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "at4",
    title: "Remember the squares",
    statement: [
      p(
        '`GET /square/{n}` answers `{ "value": n*n, "cached": false }` the first time an `n` is asked, and `cached: true` every time after. `n` is a whole number, at least 0.',
      ),
    ],
    visible: [
      get("/square/12", { status: 200, body: { value: 144, cached: false } }),
      get("/square/12", { status: 200, body: { value: 144, cached: true } }),
    ],
    hidden: [
      get("/square/0", { status: 200, body: { value: 0, cached: false } }),
      get("/square/12", { status: 200, body: { value: 144, cached: true } }),
      get("/square/7", { status: 200, body: { value: 49, cached: false } }),
    ],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "at5",
    title: "Ready after warm-up",
    statement: [
      p(
        '`GET /health` answers `200` with `{ "status": "ok" }`. `GET /ready` answers `503` with `{ "ready": false }` until `POST /warmup` is called, and `200` with `{ "ready": true }` after.',
      ),
    ],
    visible: [
      get("/health", { status: 200, body: { status: "ok" } }),
      get("/ready", { status: 503, body: { ready: false } }),
      serve({ method: "POST", path: "/warmup" }, { status: 200 }),
      get("/ready", { status: 200, body: { ready: true } }),
    ],
    hidden: [get("/health", { status: 200, body: { status: "ok" } })],
    hints: ["", ""],
    mistakes: [],
  },
  {
    key: "at6",
    title: "Count the visits",
    statement: [
      p(
        'Count every request except those to `/stats`. `GET /stats` answers `{ "visits": <count> }`. Also keep `GET /hello` answering `{ "message": "Hello, Witness" }`. Requests that end in 404 count too.',
      ),
    ],
    visible: [
      get("/hello", { status: 200, body: { message: "Hello, Witness" } }),
      get("/hello", { status: 200, body: { message: "Hello, Witness" } }),
      get("/stats", { status: 200, body: { visits: 2 } }),
    ],
    hidden: [
      get("/nowhere", NOT_FOUND),
      get("/stats", { status: 200, body: { visits: 3 } }, "A 404 counts, and /stats does not"),
    ],
    hints: ["", ""],
    mistakes: [],
  },
];
