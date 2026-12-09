import type { Task } from "@witness/shared";
import { p, scenario, scenarioWith } from "../helpers.js";

const app = (code: string) => ({ "App.jsx": code });

const STUDENTS = [
  { id: 1, name: "Asha" },
  { id: 2, name: "Ravi" },
  { id: 3, name: "Meena" },
];

/** React Intermediate: forms, fetching data, and routing. */
export const reactIntermediateTasks: Task[] = [
  /* ------------------------------------------------------------------ Module 4: forms */
  {
    id: "react-4-easy",
    moduleId: "react-4",
    difficulty: "easy",
    title: "A live greeting",
    language: "react",
    statement: [
      p(
        'Turn the input into a **controlled** input. As the person types a name into `<input id="name">`, the paragraph `<p id="greeting">` says `Hello, ` and the name, then `!`.',
      ),
      p(
        "While the box is empty, or holds only spaces, the greeting says `Hello, stranger!`. Spaces around a name are left out of the greeting, but the box keeps exactly what was typed.",
      ),
    ],
    examples: [
      { input: "Nothing typed", output: "Hello, stranger!" },
      { input: "Asha", output: "Hello, Asha!" },
    ],
    starter: app(
      `import { useState } from "react";\n\nexport default function App() {\n  return (\n    <main>\n      <input id="name" />\n      <p id="greeting">Hello, stranger!</p>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "Nothing typed says stranger",
        [],
        [{ selector: "#greeting", text: "Hello, stranger!" }],
      ),
      scenario(
        "Typing a name greets it",
        [{ type: "#name", text: "Asha" }],
        [
          { selector: "#greeting", text: "Hello, Asha!" },
          { selector: "#name", value: "Asha" },
        ],
      ),
    ],
    hints: [
      "The text in the box needs to live in state, so the paragraph can use it.",
      "Give the input value={name} and an onChange that calls setName with event.target.value.",
      "Keep the typed text in state. For the greeting, use name.trim() and fall back to the word stranger when that is empty.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-4-medium",
    moduleId: "react-4",
    difficulty: "medium",
    title: "Sign up, with checks",
    language: "react",
    statement: [
      p(
        'Build a sign-up form: `<form id="signup">` with `<input id="email">`, `<input id="password" type="password">`, a checkbox `<input id="terms" type="checkbox">` and a submit button. Keep all three values in state.',
      ),
      p(
        "Nothing is checked while the person types. On **submit**, check all three and show every problem at once, each in its own paragraph:",
      ),
      {
        type: "list",
        items: [
          '`<p id="email-error">Enter a valid email</p>` unless the email looks like `name@site.tld`: something, an `@`, something, a dot, something.',
          '`<p id="password-error">Use at least 8 characters</p>` unless the password has 8 or more characters.',
          '`<p id="terms-error">Accept the terms to continue</p>` unless the box is ticked.',
        ],
      },
      p(
        'If all three are fine, the form is replaced by `<p id="welcome">Welcome, EMAIL!</p>`, with the email that was typed. Submitting again after fixing a field clears that field\'s error.',
      ),
    ],
    examples: [
      { input: "Submit an empty form", output: "All three errors appear" },
      {
        input: "asha@example.com, password 12345678, terms ticked",
        output: "Welcome, asha@example.com!",
      },
    ],
    starter: app(
      `export default function App() {\n  return (\n    <main>\n      <form id="signup">\n        <input id="email" />\n        <input id="password" type="password" />\n        <input id="terms" type="checkbox" />\n        <button type="submit">Sign up</button>\n      </form>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "Nothing is wrong until you submit",
        [{ type: "#email", text: "x" }],
        [
          { selector: "#email-error", exists: false },
          { selector: "#password-error", exists: false },
          { selector: "#terms-error", exists: false },
        ],
      ),
      scenario(
        "An empty form shows all three errors",
        [{ submit: "#signup" }],
        [
          { selector: "#email-error", text: "Enter a valid email" },
          { selector: "#password-error", text: "Use at least 8 characters" },
          { selector: "#terms-error", text: "Accept the terms to continue" },
          { selector: "#welcome", exists: false },
        ],
      ),
      scenario(
        "A good form welcomes you, and the form goes",
        [
          { type: "#email", text: "asha@example.com" },
          { type: "#password", text: "12345678" },
          { click: "#terms" },
          { submit: "#signup" },
        ],
        [
          { selector: "#welcome", text: "Welcome, asha@example.com!" },
          { selector: "#signup", exists: false },
        ],
      ),
    ],
    hints: [
      "You need four pieces of state: the three values, and the errors found at the last submit.",
      "In the submit handler, call event.preventDefault(), build an object of errors, save it, and only show the welcome when it is empty.",
      "Make the inputs controlled: value and onChange for email and password, checked and onChange (e.target.checked) for terms. Test the email with a regular expression such as /^\\S+@\\S+\\.\\S+$/. Keep a done flag, and when it is true return the welcome paragraph instead of the form.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-4-hard",
    moduleId: "react-4",
    difficulty: "hard",
    title: "An order form with a live total",
    language: "react",
    statement: [
      p(
        'Build `<form id="order-form">` with `<select id="size">` (options `s` Small, `m` Medium, `l` Large), `<input id="qty" type="number">`, a checkbox `<input id="gift" type="checkbox">` for gift wrap, and `<button id="order" type="submit">Order</button>`.',
      ),
      p(
        'A small costs ₹100, a medium ₹150 and a large ₹200 each. Gift wrap adds ₹20 **once** to the whole order. A paragraph `<p id="total">` always shows the price as `Total: ₹` and the number, for example `Total: ₹320`. The form starts on Small, quantity 1, no gift wrap.',
      ),
      p(
        "A quantity is valid when it is a whole number from 1 to 10. When it is not (empty, 0, 11, 2.5), the total shows `Total: ₹0` and the Order button is **disabled**.",
      ),
      p(
        'Submitting a valid order shows `<p id="receipt">` saying `Ordered 2 x Medium` (quantity, `x`, the size name), followed by `, gift wrapped` when gift wrap was chosen. The receipt is not there before the first order.',
      ),
    ],
    examples: [
      { input: "Medium, quantity 2, gift wrap", output: "Total: ₹320" },
      { input: "Quantity 11", output: "Total: ₹0, and the button is disabled" },
    ],
    starter: app(
      `export default function App() {\n  return (\n    <main>\n      <form id="order-form">\n        <select id="size">\n          <option value="s">Small</option>\n          <option value="m">Medium</option>\n          <option value="l">Large</option>\n        </select>\n        <input id="qty" type="number" />\n        <input id="gift" type="checkbox" />\n        <button id="order" type="submit">Order</button>\n      </form>\n      <p id="total">Total: ₹100</p>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "It starts at a small, quantity 1",
        [],
        [
          { selector: "#total", text: "Total: ₹100" },
          { selector: "#order", disabled: false },
          { selector: "#receipt", exists: false },
        ],
      ),
      scenario(
        "A large, twice, is ₹400",
        [
          { select: "#size", value: "l" },
          { type: "#qty", text: "2" },
        ],
        [{ selector: "#total", text: "Total: ₹400" }],
      ),
      scenario(
        "Gift wrap adds ₹20",
        [{ click: "#gift" }],
        [{ selector: "#total", text: "Total: ₹120" }],
      ),
      scenario(
        "Ordering shows a receipt",
        [
          { select: "#size", value: "m" },
          { type: "#qty", text: "2" },
          { click: "#gift" },
          { submit: "#order-form" },
        ],
        [
          { selector: "#receipt", text: "Ordered 2 x Medium, gift wrapped" },
          { selector: "#total", text: "Total: ₹320" },
        ],
      ),
    ],
    hints: [
      "The size, the quantity and the gift wrap all go in state. The total and whether the button is disabled are worked out from them, not stored.",
      "The quantity from a number input is text: use Number(qty), and Number.isInteger to reject 2.5. Work out valid first, then total from it.",
      "Keep size, qty (as text, so an empty box can be empty), gift and a receipt string (empty at first) in state. valid is Number.isInteger(n) && n >= 1 && n <= 10. The total is 0 when not valid, otherwise price * n plus 20 if gift. On submit, return early if not valid, otherwise set the receipt.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------ Module 5: fetching data */
  {
    id: "react-5-easy",
    moduleId: "react-5",
    difficulty: "easy",
    title: "Load the students",
    language: "react",
    statement: [
      p(
        'Load the students from the server with `fetch("/api/students")`. It answers with a list such as `[{ "id": 1, "name": "Asha" }]`.',
      ),
      p(
        'While waiting, the page shows `<p id="status">Loading...</p>`. When the answer arrives, the paragraph goes, and a `<ul>` shows one `<li>` for each student, with their `name`.',
      ),
    ],
    examples: [
      { input: "The server sends Asha, Ravi, Meena", output: "Three list items, once loaded" },
    ],
    starter: app(
      `import { useEffect, useState } from "react";\n\nexport default function App() {\n  return (\n    <main>\n      <p id="status">Loading...</p>\n      <ul></ul>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenarioWith(
        "It says Loading while it waits",
        [],
        [
          { selector: "#status", text: "Loading..." },
          { selector: "li", count: 0 },
        ],
        { api: { "GET /api/students": { body: STUDENTS } } },
      ),
      scenarioWith(
        "The students appear when the server answers",
        [{ respond: true }],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(1)", text: "Asha" },
          { selector: "#status", exists: false },
        ],
        {
          api: { "GET /api/students": { body: STUDENTS } },
          sent: [{ method: "GET", url: "/api/students" }],
        },
      ),
    ],
    hints: [
      "Fetching is a side effect, so it goes inside useEffect, with an empty list of dependencies.",
      "In the effect: fetch the address, turn the answer into data with response.json(), then save it in state and switch loading off.",
      "Keep students (starting as an empty array) and loading (starting true) in state. Show the status paragraph only while loading is true.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-5-medium",
    moduleId: "react-5",
    difficulty: "medium",
    title: "Loading, error and empty",
    language: "react",
    statement: [
      p("Load the students from `/api/students`, and handle every state the page can be in:"),
      {
        type: "list",
        items: [
          'While waiting: `<p id="status">Loading...</p>` and nothing else.',
          'If the request fails, **or** the server answers with an error status such as 500: `<p id="error">Could not load students</p>` and a `<button id="retry">Try again</button>`.',
          'If the server sends an empty list: `<p id="empty">No students yet</p>`.',
          "Otherwise: a `<ul>` with one `<li>` for each student's `name`.",
        ],
      },
      p(
        "**Try again** goes back to Loading... and asks the server again. Remember that `fetch` does not reject on a 500: check `response.ok` yourself.",
      ),
    ],
    examples: [
      { input: "Server answers 500", output: "Could not load students, and a Try again button" },
      { input: "Server sends []", output: "No students yet" },
    ],
    starter: app(
      `import { useEffect, useState } from "react";\n\nexport default function App() {\n  return (\n    <main>\n      <p id="status">Loading...</p>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenarioWith(
        "A good answer shows the list",
        [{ respond: true }],
        [
          { selector: "li", count: 3 },
          { selector: "#status", exists: false },
          { selector: "#error", exists: false },
        ],
        { api: { "GET /api/students": { body: STUDENTS } } },
      ),
      scenarioWith(
        "A server error shows the error and a retry button",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load students" },
          { selector: "#retry", text: "Try again" },
          { selector: "#status", exists: false },
          { selector: "li", count: 0 },
        ],
        { api: { "GET /api/students": { status: 500, body: { error: "oops" } } } },
      ),
      scenarioWith(
        "An empty list says so",
        [{ respond: true }],
        [
          { selector: "#empty", text: "No students yet" },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/students": { body: [] } } },
      ),
    ],
    hints: [
      "One piece of state, saying which of the four states you are in, is easier than four separate flags.",
      "Put the fetching in a function called load, so the effect and the Try again button can both use it. Throw when response.ok is false, and set the error status in a catch.",
      "Keep status (loading, error or ready) and students in state. load sets status to loading, fetches, checks response.ok, saves the students and sets ready; the catch sets error. useEffect calls load once. Then return a different paragraph for each status.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-5-hard",
    moduleId: "react-5",
    difficulty: "hard",
    title: "Save notes to the server",
    language: "react",
    statement: [
      p(
        'Show the notes from `GET /api/notes` (a list of `{ id, text }`) in a `<ul>`, one `<li>` each. Below it, `<form id="add">` has `<input id="text">` and `<button id="save" type="submit">Add note</button>`.',
      ),
      p(
        'Submitting sends `POST /api/notes` with the JSON body `{ "text": "..." }` (the text with spaces trimmed). The server answers with the saved note, `{ id, text }`: add **that** note to the end of the list, and clear the box. A blank text is ignored, with no request sent.',
      ),
      p(
        'While the request is on its way, the button is disabled and says `Saving...`. If the server answers with an error, show `<p id="save-error">Could not save</p>`, keep the text in the box, and do not add anything.',
      ),
    ],
    examples: [
      { input: 'Type "Pay fees", submit', output: "POST with { text: Pay fees }, then a new li" },
    ],
    starter: app(
      `import { useEffect, useState } from "react";\n\nexport default function App() {\n  return (\n    <main>\n      <ul></ul>\n      <form id="add">\n        <input id="text" />\n        <button id="save" type="submit">\n          Add note\n        </button>\n      </form>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenarioWith(
        "The notes load",
        [{ respond: true }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(2)", text: "Call Asha" },
        ],
        {
          api: {
            "GET /api/notes": {
              body: [
                { id: 1, text: "Buy milk" },
                { id: 2, text: "Call Asha" },
              ],
            },
          },
        },
      ),
      scenarioWith(
        "Saving sends the text, then shows the new note",
        [
          { respond: true },
          { type: "#text", text: "Pay fees" },
          { submit: "#add" },
          {
            expect: [
              { selector: "#save", disabled: true },
              { selector: "#save", text: "Saving..." },
            ],
          },
          { respond: true },
        ],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(3)", text: "Pay fees" },
          { selector: "#text", value: "" },
          { selector: "#save", disabled: false },
          { selector: "#save", text: "Add note" },
        ],
        {
          api: {
            "GET /api/notes": {
              body: [
                { id: 1, text: "Buy milk" },
                { id: 2, text: "Call Asha" },
              ],
            },
            "POST /api/notes": { status: 201, body: { id: 3, text: "Pay fees" } },
          },
          sent: [{ method: "POST", url: "/api/notes", body: { text: "Pay fees" } }],
        },
      ),
    ],
    hints: [
      "Two requests: a GET when the page appears (in useEffect), and a POST when the form is submitted.",
      "For the POST, give fetch a method, a Content-Type header and a JSON.stringify body. Use the note it answers with, and add it with [...notes, note].",
      "Keep notes, text, saving and an error flag in state. On submit: preventDefault, trim the text, return if it is empty, set saving, POST, then in the first then check response.ok (throw if not) and return response.json(); the next then adds the note and clears the text; catch sets the error; finally sets saving back to false.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Module 6: routing */
  {
    id: "react-6-easy",
    moduleId: "react-6",
    difficulty: "easy",
    title: "A two-page site",
    language: "react",
    statement: [
      p(
        "Use React Router to make two pages: `/` shows `<h1>Home</h1>` and `/about` shows `<h1>About</h1>`.",
      ),
      p(
        'Above the pages, always visible, put a `<nav>` with `<Link id="home-link" to="/">Home</Link>` and `<Link id="about-link" to="/about">About</Link>`. `App` wraps everything in `BrowserRouter`.',
      ),
    ],
    examples: [{ input: "Click About", output: "The heading says About" }],
    starter: app(
      `import { BrowserRouter, Routes, Route, Link } from "react-router-dom";\n\nexport default function App() {\n  return (\n    <BrowserRouter>\n      <nav>{/* Two links. */}</nav>\n      <Routes>{/* Two routes. */}</Routes>\n    </BrowserRouter>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario("It starts on the home page", [], [{ selector: "h1", text: "Home" }]),
      scenario(
        "The About link goes to About",
        [{ click: "#about-link" }],
        [
          { selector: "h1", text: "About" },
          { selector: "h1", count: 1 },
        ],
      ),
      scenarioWith("The address /about opens About", [], [{ selector: "h1", text: "About" }], {
        at: "/about",
      }),
      scenario(
        "The links are real links",
        [],
        [{ selector: "#about-link", attr: ["href", "/about"] }],
      ),
    ],
    hints: [
      "Each Route has a path and an element. The element is the thing to draw there.",
      "Inside Routes, add <Route path='/' element={<h1>Home</h1>} /> and the same for /about. Inside nav, use Link with a to prop.",
      "Link needs the ids home-link and about-link, and to set to / and /about. Both live outside Routes, so they show on every page.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-6-medium",
    moduleId: "react-6",
    difficulty: "medium",
    title: "Student pages",
    language: "react",
    statement: [
      p(
        "The students are in the `STUDENTS` array at the top of the file. Build these pages with React Router:",
      ),
      {
        type: "list",
        items: [
          "`/students`: a `<ul>` with one `<li>` for each student, holding a `<Link>` to `/students/ID` with the student's name.",
          '`/students/:id`: `<h1>` with the name, `<p id="course">Course: COURSE</p>`, and `<Link id="back" to="/students">Back to students</Link>`.',
          '`/students/:id` for an id nobody has: `<p id="missing">No student with that id</p>`.',
          "`/`: goes straight to `/students`.",
        ],
      },
      p(
        'A `<NavLink id="students-link" to="/students">Students</NavLink>` is always on screen, above the pages, and shows as active on every page that starts with `/students`.',
      ),
    ],
    examples: [{ input: "Click Ravi", output: "The heading says Ravi, and the course is Node" }],
    starter: app(
      `import { BrowserRouter, Routes, Route, Link, NavLink, Navigate, useParams } from "react-router-dom";\n\nconst STUDENTS = [\n  { id: 1, name: "Asha", course: "React" },\n  { id: 2, name: "Ravi", course: "Node" },\n  { id: 3, name: "Meena", course: "SQL" },\n];\n\nexport default function App() {\n  return (\n    <BrowserRouter>\n      <Routes>{/* The pages. */}</Routes>\n    </BrowserRouter>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "The home address goes to the list",
        [],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(1) a", text: "Asha" },
        ],
      ),
      scenario(
        "A link opens that student",
        [{ click: "li:nth-of-type(2) a" }],
        [
          { selector: "h1", text: "Ravi" },
          { selector: "#course", text: "Course: Node" },
        ],
      ),
      scenarioWith("The address opens the right student", [], [{ selector: "h1", text: "Asha" }], {
        at: "/students/1",
      }),
      scenarioWith(
        "A student nobody has is explained",
        [],
        [
          { selector: "#missing", text: "No student with that id" },
          { selector: "h1", exists: false },
        ],
        { at: "/students/9" },
      ),
    ],
    hints: [
      "The pages are Route elements. The student page reads its id with useParams.",
      "The id from useParams is text. Compare it to the student ids with Number(id).",
      "Make StudentList and StudentPage components, then Routes with /students, /students/:id and / (an element of <Navigate to='/students' replace />). Put the NavLink above Routes.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-6-hard",
    moduleId: "react-6",
    difficulty: "hard",
    title: "A page you have to sign in for",
    language: "react",
    statement: [
      p(
        "Build a tiny app with a protected page. `App` keeps the signed-in name in state (nobody, at first), and shares it with these pages:",
      ),
      {
        type: "list",
        items: [
          '`/login`: `<form id="login">` with `<input id="username">` and a submit button. Submitting with a name goes to `/dashboard`. A blank name (or only spaces) shows `<p id="login-error">Enter your name</p>` and stays here.',
          '`/dashboard`: `<h1>Dashboard for NAME</h1>` and `<button id="logout">Log out</button>`. If nobody is signed in, it sends you to `/login` instead.',
          "`/`: goes to `/dashboard`.",
        ],
      },
      p(
        'Log out forgets the name and goes to `/login`. A `<Link id="dash-link" to="/dashboard">Dashboard</Link>` is always on screen.',
      ),
    ],
    examples: [
      { input: "Open /dashboard without signing in", output: "You land on the login form" },
    ],
    starter: app(
      `import { useState } from "react";\nimport { BrowserRouter, Routes, Route, Link, Navigate, useNavigate } from "react-router-dom";\n\nexport default function App() {\n  const [user, setUser] = useState(null);\n\n  return (\n    <BrowserRouter>\n      <nav>\n        <Link id="dash-link" to="/dashboard">\n          Dashboard\n        </Link>\n      </nav>\n      <Routes>{/* login, dashboard, and the home redirect */}</Routes>\n    </BrowserRouter>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenarioWith(
        "Without signing in, the dashboard sends you to the login form",
        [],
        [
          { selector: "#login", exists: true },
          { selector: "h1", exists: false },
        ],
        { at: "/dashboard" },
      ),
      scenarioWith(
        "Signing in opens the dashboard",
        [{ type: "#username", text: "Asha" }, { submit: "#login" }],
        [
          { selector: "h1", text: "Dashboard for Asha" },
          { selector: "#login", exists: false },
        ],
        { at: "/login" },
      ),
      scenarioWith(
        "A blank name is refused",
        [{ submit: "#login" }],
        [
          { selector: "#login-error", text: "Enter your name" },
          { selector: "#login", exists: true },
        ],
        { at: "/login" },
      ),
      scenarioWith(
        "Logging out goes back to the login form",
        [{ type: "#username", text: "Asha" }, { submit: "#login" }, { click: "#logout" }],
        [{ selector: "#login", exists: true }],
        { at: "/login" },
      ),
    ],
    hints: [
      "The name lives in App's state, because both pages need it. The pages get it, and a way to change it, as props.",
      "To leave a page after an event, call the function from useNavigate(). To leave while drawing, return <Navigate to='...' replace />.",
      "Write Login({ onLogin }) and Dashboard({ user, onLogout }) components. Login calls useNavigate, and on submit trims the name, shows the error if empty, otherwise calls onLogin(name) and navigate('/dashboard'). Dashboard returns <Navigate to='/login' replace /> when user is null. The / route is a Navigate to /dashboard.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Test questions */
  {
    id: "react-it-1",
    moduleId: "react-test",
    difficulty: "easy",
    title: "Shout it",
    language: "react",
    statement: [
      p(
        'Add `<input id="box">` and `<p id="echo">`. The paragraph always shows what is typed in the box, in capital letters.',
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario(
        "The text is shouted",
        [{ type: "#box", text: "hello" }],
        [{ selector: "#echo", text: "HELLO" }],
      ),
      scenario("Nothing typed shows nothing", [], [{ selector: "#echo", text: "" }]),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-it-2",
    moduleId: "react-test",
    difficulty: "medium",
    title: "Show the weather",
    language: "react",
    statement: [
      p(
        'Fetch `GET /api/weather`, which answers `{ "city": "Pune", "temp": 31 }`. While waiting show `<p id="status">Loading...</p>`. Then show `<p id="weather">Pune: 31 degrees</p>`, using the city and temp that came back.',
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenarioWith("It says Loading first", [], [{ selector: "#status", text: "Loading..." }], {
        api: { "GET /api/weather": { body: { city: "Pune", temp: 31 } } },
      }),
      scenarioWith(
        "Then it shows the weather",
        [{ respond: true }],
        [
          { selector: "#weather", text: "Pune: 31 degrees" },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/weather": { body: { city: "Pune", temp: 31 } } } },
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-it-3",
    moduleId: "react-test",
    difficulty: "medium",
    title: "Two pages",
    language: "react",
    statement: [
      p(
        'With React Router: `/` shows `<h1>Welcome</h1>` and `/contact` shows `<h1>Contact us</h1>`. Both pages show `<Link id="to-contact" to="/contact">` and `<Link id="to-home" to="/">` above the heading.',
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario("Home says Welcome", [], [{ selector: "h1", text: "Welcome" }]),
      scenario(
        "The contact link works",
        [{ click: "#to-contact" }],
        [{ selector: "h1", text: "Contact us" }],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-it-4",
    moduleId: "react-test",
    difficulty: "easy",
    title: "A subscribe switch",
    language: "react",
    statement: [
      p(
        'Add a checkbox `<input id="sub" type="checkbox">`, a paragraph `<p id="state">` and a button `<button id="send">Send</button>`. The paragraph says `Subscribed` when the box is ticked and `Not subscribed` when it is not. The button is disabled until the box is ticked.',
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario(
        "It starts off",
        [],
        [
          { selector: "#state", text: "Not subscribed" },
          { selector: "#send", disabled: true },
        ],
      ),
      scenario(
        "Ticking subscribes",
        [{ click: "#sub" }],
        [
          { selector: "#state", text: "Subscribed" },
          { selector: "#send", disabled: false },
        ],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-it-5",
    moduleId: "react-test",
    difficulty: "medium",
    title: "A quote that can fail",
    language: "react",
    statement: [
      p(
        'Fetch `GET /api/quote`, which answers `{ "text": "..." }`. Show the text in `<p id="quote">`. If the request fails, or the server answers with an error status, show `<p id="error">Something went wrong</p>` instead.',
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenarioWith(
        "A good answer is shown",
        [{ respond: true }],
        [{ selector: "#quote", text: "Keep going" }],
        { api: { "GET /api/quote": { body: { text: "Keep going" } } } },
      ),
      scenarioWith(
        "A server error is explained",
        [{ respond: true }],
        [
          { selector: "#error", text: "Something went wrong" },
          { selector: "#quote", exists: false },
        ],
        { api: { "GET /api/quote": { status: 500, body: {} } } },
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-it-6",
    moduleId: "react-test",
    difficulty: "hard",
    title: "Greet by address",
    language: "react",
    statement: [
      p(
        'With React Router: `/hello/:name` shows `<h1>Hello, NAME!</h1>` with the name from the address. `/` shows `<p id="pick">Pick a name</p>` and `<Link id="asha" to="/hello/Asha">Asha</Link>`.',
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenarioWith("The address names the person", [], [{ selector: "h1", text: "Hello, Ravi!" }], {
        at: "/hello/Ravi",
      }),
      scenario(
        "The link goes to that person",
        [{ click: "#asha" }],
        [
          { selector: "h1", text: "Hello, Asha!" },
          { selector: "#pick", exists: false },
        ],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
];
