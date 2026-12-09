import type { TaskPrivate } from "@witness/shared";
import { scenario, scenarioWith } from "../helpers.js";

const app = (code: string) => ({ "App.jsx": code });

const STUDENTS = [
  { id: 1, name: "Asha" },
  { id: 2, name: "Ravi" },
  { id: 3, name: "Meena" },
];
const NOTES = [
  { id: 1, text: "Buy milk" },
  { id: 2, text: "Call Asha" },
];

/** Server-only: hidden checks, reference answers and common mistakes for React Intermediate. */
export const reactIntermediateTasksPrivate: Record<string, TaskPrivate> = {
  /* ------------------------------------------------------------------ Module 4: forms */
  "react-4-easy": {
    hiddenChecks: [
      scenario(
        "Spaces around the name are left out of the greeting, but kept in the box",
        [{ type: "#name", text: " Ravi " }],
        [
          { selector: "#greeting", text: "Hello, Ravi!" },
          { selector: "#name", value: " Ravi " },
        ],
      ),
      scenario(
        "Only spaces still says stranger",
        [{ type: "#name", text: "   " }],
        [{ selector: "#greeting", text: "Hello, stranger!" }],
      ),
      scenario(
        "Clearing the box goes back to stranger",
        [
          { type: "#name", text: "Asha" },
          { type: "#name", text: "" },
        ],
        [{ selector: "#greeting", text: "Hello, stranger!" }],
      ),
    ],
    solution: app(
      `import { useState } from "react";\n\nexport default function App() {\n  const [name, setName] = useState("");\n  const shown = name.trim() || "stranger";\n  return (\n    <main>\n      <input id="name" value={name} onChange={(event) => setName(event.target.value)} />\n      <p id="greeting">Hello, {shown}!</p>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Giving the input a value but no onChange, so it cannot be typed in",
      "Greeting with the untrimmed text, so spaces show up",
      "Forgetting the empty case, which leaves 'Hello, !'",
    ],
  },
  "react-4-medium": {
    hiddenChecks: [
      scenario(
        "Only the wrong fields are flagged",
        [
          { type: "#email", text: "asha@example.com" },
          { type: "#password", text: "abc" },
          { click: "#terms" },
          { submit: "#signup" },
        ],
        [
          { selector: "#email-error", exists: false },
          { selector: "#password-error", text: "Use at least 8 characters" },
          { selector: "#terms-error", exists: false },
          { selector: "#welcome", exists: false },
        ],
      ),
      scenario(
        "Fixing one field and submitting again clears only its error",
        [
          { submit: "#signup" },
          { type: "#email", text: "asha@example.com" },
          { submit: "#signup" },
        ],
        [
          { selector: "#email-error", exists: false },
          { selector: "#password-error", exists: true },
          { selector: "#terms-error", exists: true },
        ],
      ),
      scenario(
        "An email needs a dot after the @",
        [
          { type: "#email", text: "asha@example" },
          { type: "#password", text: "12345678" },
          { click: "#terms" },
          { submit: "#signup" },
        ],
        [
          { selector: "#email-error", text: "Enter a valid email" },
          { selector: "#welcome", exists: false },
        ],
      ),
      scenario(
        "Seven characters is too short",
        [
          { type: "#email", text: "asha@example.com" },
          { type: "#password", text: "1234567" },
          { click: "#terms" },
          { submit: "#signup" },
        ],
        [{ selector: "#password-error", text: "Use at least 8 characters" }],
      ),
      scenario(
        "Ticking the terms and unticking them again leaves them unticked",
        [
          { type: "#email", text: "asha@example.com" },
          { type: "#password", text: "12345678" },
          { click: "#terms" },
          { click: "#terms" },
          { submit: "#signup" },
        ],
        [
          { selector: "#terms-error", text: "Accept the terms to continue" },
          { selector: "#welcome", exists: false },
        ],
      ),
      scenario(
        "The welcome uses the email that was typed",
        [
          { type: "#email", text: "ravi@school.in" },
          { type: "#password", text: "longenough" },
          { click: "#terms" },
          { submit: "#signup" },
        ],
        [{ selector: "#welcome", text: "Welcome, ravi@school.in!" }],
      ),
    ],
    solution: app(
      `import { useState } from "react";\n\nexport default function App() {\n  const [email, setEmail] = useState("");\n  const [password, setPassword] = useState("");\n  const [terms, setTerms] = useState(false);\n  const [errors, setErrors] = useState({});\n  const [done, setDone] = useState(false);\n\n  function handleSubmit(event) {\n    event.preventDefault();\n    const found = {};\n    if (!/^\\S+@\\S+\\.\\S+$/.test(email)) found.email = "Enter a valid email";\n    if (password.length < 8) found.password = "Use at least 8 characters";\n    if (!terms) found.terms = "Accept the terms to continue";\n    setErrors(found);\n    if (Object.keys(found).length === 0) setDone(true);\n  }\n\n  if (done) return <p id="welcome">Welcome, {email}!</p>;\n\n  return (\n    <main>\n      <form id="signup" onSubmit={handleSubmit}>\n        <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />\n        {errors.email && <p id="email-error">{errors.email}</p>}\n        <input\n          id="password"\n          type="password"\n          value={password}\n          onChange={(e) => setPassword(e.target.value)}\n        />\n        {errors.password && <p id="password-error">{errors.password}</p>}\n        <input\n          id="terms"\n          type="checkbox"\n          checked={terms}\n          onChange={(e) => setTerms(e.target.checked)}\n        />\n        {errors.terms && <p id="terms-error">{errors.terms}</p>}\n        <button type="submit">Sign up</button>\n      </form>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Showing errors while typing, before the person has tried to submit",
      "Stopping at the first problem instead of showing all of them",
      "Checking only for an @ in the email",
      "Moving on to the welcome even when there are errors",
      "Reading a checkbox with e.target.value instead of e.target.checked",
    ],
  },
  "react-4-hard": {
    hiddenChecks: [
      scenario(
        "Quantity 0 switches the button off",
        [{ type: "#qty", text: "0" }],
        [
          { selector: "#order", disabled: true },
          { selector: "#total", text: "Total: ₹0" },
        ],
      ),
      scenario(
        "Quantity 11 is too many",
        [{ type: "#qty", text: "11" }],
        [
          { selector: "#order", disabled: true },
          { selector: "#total", text: "Total: ₹0" },
        ],
      ),
      scenario(
        "An empty quantity is not valid",
        [{ type: "#qty", text: "" }],
        [
          { selector: "#order", disabled: true },
          { selector: "#total", text: "Total: ₹0" },
        ],
      ),
      scenario(
        "A part of an item is not valid",
        [{ type: "#qty", text: "2.5" }],
        [
          { selector: "#order", disabled: true },
          { selector: "#total", text: "Total: ₹0" },
        ],
      ),
      scenario(
        "Ten is the most allowed",
        [{ type: "#qty", text: "10" }],
        [
          { selector: "#order", disabled: false },
          { selector: "#total", text: "Total: ₹1000" },
        ],
      ),
      scenario(
        "Gift wrap is charged once, not for each item",
        [{ type: "#qty", text: "3" }, { click: "#gift" }],
        [{ selector: "#total", text: "Total: ₹320" }],
      ),
      scenario(
        "A medium costs ₹150",
        [{ select: "#size", value: "m" }],
        [{ selector: "#total", text: "Total: ₹150" }],
      ),
      scenario(
        "A receipt without gift wrap",
        [{ select: "#size", value: "l" }, { type: "#qty", text: "3" }, { submit: "#order-form" }],
        [
          { selector: "#receipt", text: "Ordered 3 x Large" },
          { selector: "#total", text: "Total: ₹600" },
        ],
      ),
      scenario(
        "A wrong order gets no receipt",
        [{ type: "#qty", text: "0" }, { submit: "#order-form" }],
        [{ selector: "#receipt", exists: false }],
      ),
      scenario(
        "Gift wrap can be taken off again",
        [{ click: "#gift" }, { click: "#gift" }],
        [{ selector: "#total", text: "Total: ₹100" }],
      ),
    ],
    solution: app(
      `import { useState } from "react";\n\nconst PRICES = { s: 100, m: 150, l: 200 };\nconst NAMES = { s: "Small", m: "Medium", l: "Large" };\n\nexport default function App() {\n  const [size, setSize] = useState("s");\n  const [qty, setQty] = useState("1");\n  const [gift, setGift] = useState(false);\n  const [receipt, setReceipt] = useState("");\n\n  const count = Number(qty);\n  const valid = qty !== "" && Number.isInteger(count) && count >= 1 && count <= 10;\n  const total = valid ? PRICES[size] * count + (gift ? 20 : 0) : 0;\n\n  function handleSubmit(event) {\n    event.preventDefault();\n    if (!valid) return;\n    setReceipt("Ordered " + count + " x " + NAMES[size] + (gift ? ", gift wrapped" : ""));\n  }\n\n  return (\n    <main>\n      <form id="order-form" onSubmit={handleSubmit}>\n        <select id="size" value={size} onChange={(e) => setSize(e.target.value)}>\n          <option value="s">Small</option>\n          <option value="m">Medium</option>\n          <option value="l">Large</option>\n        </select>\n        <input id="qty" type="number" value={qty} onChange={(e) => setQty(e.target.value)} />\n        <input\n          id="gift"\n          type="checkbox"\n          checked={gift}\n          onChange={(e) => setGift(e.target.checked)}\n        />\n        <button id="order" type="submit" disabled={!valid}>\n          Order\n        </button>\n      </form>\n      <p id="total">Total: ₹{total}</p>\n      {receipt && <p id="receipt">{receipt}</p>}\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Charging the gift wrap for every item",
      "Treating an empty quantity as 0 items and calling it valid",
      "Using the quantity as text, so '2' + 1 becomes '21'",
      "Storing the total in state, so it falls out of step with the choices",
    ],
  },

  /* ------------------------------------------------------------ Module 5: fetching data */
  "react-5-easy": {
    hiddenChecks: [
      scenarioWith(
        "It shows what the server sent, not a fixed list",
        [{ respond: true }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Zoya" },
        ],
        { api: { "GET /api/students": { body: [{ id: 7, name: "Zoya" }] } } },
      ),
      scenarioWith(
        "An empty list shows no items, and no loading message",
        [{ respond: true }],
        [
          { selector: "li", count: 0 },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/students": { body: [] } } },
      ),
      scenarioWith(
        "Every student is shown, in order",
        [{ respond: true }],
        [
          { selector: "li:nth-of-type(2)", text: "Ravi" },
          { selector: "li:nth-of-type(3)", text: "Meena" },
        ],
        { api: { "GET /api/students": { body: STUDENTS } } },
      ),
    ],
    solution: app(
      `import { useEffect, useState } from "react";\n\nexport default function App() {\n  const [students, setStudents] = useState([]);\n  const [loading, setLoading] = useState(true);\n\n  useEffect(() => {\n    fetch("/api/students")\n      .then((response) => response.json())\n      .then((data) => {\n        setStudents(data);\n        setLoading(false);\n      });\n  }, []);\n\n  return (\n    <main>\n      {loading && <p id="status">Loading...</p>}\n      <ul>\n        {students.map((student) => (\n          <li key={student.id}>{student.name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Typing the students into the page instead of using the server's answer",
      "Leaving the Loading message on after the data arrives",
      "Calling fetch outside useEffect, so it asks again on every draw",
    ],
  },
  "react-5-medium": {
    hiddenChecks: [
      scenarioWith(
        "A 404 is an error too",
        [{ respond: true }],
        [{ selector: "#error", text: "Could not load students" }],
        { api: { "GET /api/students": { status: 404, body: {} } } },
      ),
      scenarioWith(
        "A network failure is an error",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load students" },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/students": { error: true } } },
      ),
      scenarioWith(
        "Try again loads again, and fails again here",
        [
          { respond: true },
          { click: "#retry" },
          {
            expect: [
              { selector: "#status", text: "Loading..." },
              { selector: "#error", exists: false },
              { selector: "#retry", exists: false },
            ],
          },
          { respond: true },
        ],
        [{ selector: "#error", text: "Could not load students" }],
        { api: { "GET /api/students": { status: 500, body: {} } } },
      ),
      scenarioWith(
        "A good list has no error, no retry button and no empty message",
        [{ respond: true }],
        [
          { selector: "#error", exists: false },
          { selector: "#retry", exists: false },
          { selector: "#empty", exists: false },
          { selector: "li:nth-of-type(3)", text: "Meena" },
        ],
        { api: { "GET /api/students": { body: STUDENTS } } },
      ),
      scenarioWith(
        "While loading, only the loading message shows",
        [],
        [
          { selector: "#status", text: "Loading..." },
          { selector: "#error", exists: false },
          { selector: "#empty", exists: false },
          { selector: "ul", exists: false },
        ],
        { api: { "GET /api/students": { body: STUDENTS } } },
      ),
    ],
    solution: app(
      `import { useEffect, useState } from "react";\n\nexport default function App() {\n  const [students, setStudents] = useState([]);\n  const [status, setStatus] = useState("loading");\n\n  function load() {\n    setStatus("loading");\n    fetch("/api/students")\n      .then((response) => {\n        if (!response.ok) throw new Error("bad status");\n        return response.json();\n      })\n      .then((data) => {\n        setStudents(data);\n        setStatus("ready");\n      })\n      .catch(() => setStatus("error"));\n  }\n\n  useEffect(() => {\n    load();\n  }, []);\n\n  if (status === "loading") return <p id="status">Loading...</p>;\n  if (status === "error") {\n    return (\n      <main>\n        <p id="error">Could not load students</p>\n        <button id="retry" onClick={load}>\n          Try again\n        </button>\n      </main>\n    );\n  }\n  if (students.length === 0) return <p id="empty">No students yet</p>;\n  return (\n    <ul>\n      {students.map((student) => (\n        <li key={student.id}>{student.name}</li>\n      ))}\n    </ul>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Not checking response.ok, so a 500 shows an empty page or a crash",
      "Having a retry button that only sets the status back to loading, and never asks again",
      "Leaving the old error on screen while loading again",
    ],
  },
  "react-5-hard": {
    hiddenChecks: [
      scenarioWith(
        "The note the server sends back is the one shown",
        [
          { respond: true },
          { type: "#text", text: "Pay fees" },
          { submit: "#add" },
          { respond: true },
        ],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(3)", text: "Pay fees!" },
        ],
        {
          api: {
            "GET /api/notes": { body: NOTES },
            "POST /api/notes": { status: 201, body: { id: 9, text: "Pay fees!" } },
          },
        },
      ),
      scenarioWith(
        "The text is trimmed before it is sent",
        [
          { respond: true },
          { type: "#text", text: "  Pay fees  " },
          { submit: "#add" },
          { respond: true },
        ],
        [{ selector: "li", count: 3 }],
        {
          api: {
            "GET /api/notes": { body: NOTES },
            "POST /api/notes": { status: 201, body: { id: 3, text: "Pay fees" } },
          },
          sent: [{ method: "POST", url: "/api/notes", body: { text: "Pay fees" } }],
        },
      ),
      scenarioWith(
        "A blank note is ignored: nothing is sent, nothing is added",
        [{ respond: true }, { type: "#text", text: "   " }, { submit: "#add" }, { respond: true }],
        [
          { selector: "li", count: 2 },
          { selector: "#save", disabled: false },
          { selector: "#save", text: "Add note" },
        ],
        {
          api: {
            "GET /api/notes": { body: NOTES },
            "POST /api/notes": { status: 201, body: { id: 3, text: "" } },
          },
        },
      ),
      scenarioWith(
        "A failed save keeps the text and says so",
        [
          { respond: true },
          { type: "#text", text: "Pay fees" },
          { submit: "#add" },
          { respond: true },
        ],
        [
          { selector: "#save-error", text: "Could not save" },
          { selector: "li", count: 2 },
          { selector: "#text", value: "Pay fees" },
          { selector: "#save", disabled: false },
        ],
        {
          api: {
            "GET /api/notes": { body: NOTES },
            "POST /api/notes": { status: 500, body: { error: "oops" } },
          },
        },
      ),
      scenarioWith(
        "A network failure while saving is handled too",
        [
          { respond: true },
          { type: "#text", text: "Pay fees" },
          { submit: "#add" },
          { respond: true },
        ],
        [
          { selector: "#save-error", text: "Could not save" },
          { selector: "#save", disabled: false },
        ],
        {
          api: {
            "GET /api/notes": { body: NOTES },
            "POST /api/notes": { error: true },
          },
        },
      ),
      scenarioWith(
        "No error is shown when nothing has gone wrong",
        [{ respond: true }],
        [{ selector: "#save-error", exists: false }],
        { api: { "GET /api/notes": { body: NOTES } } },
      ),
    ],
    solution: app(
      `import { useEffect, useState } from "react";\n\nexport default function App() {\n  const [notes, setNotes] = useState([]);\n  const [text, setText] = useState("");\n  const [saving, setSaving] = useState(false);\n  const [failed, setFailed] = useState(false);\n\n  useEffect(() => {\n    fetch("/api/notes")\n      .then((response) => response.json())\n      .then((data) => setNotes(data));\n  }, []);\n\n  function handleSubmit(event) {\n    event.preventDefault();\n    const clean = text.trim();\n    if (clean === "" || saving) return;\n    setSaving(true);\n    setFailed(false);\n    fetch("/api/notes", {\n      method: "POST",\n      headers: { "Content-Type": "application/json" },\n      body: JSON.stringify({ text: clean }),\n    })\n      .then((response) => {\n        if (!response.ok) throw new Error("bad status");\n        return response.json();\n      })\n      .then((note) => {\n        setNotes((now) => [...now, note]);\n        setText("");\n      })\n      .catch(() => setFailed(true))\n      .finally(() => setSaving(false));\n  }\n\n  return (\n    <main>\n      <ul>\n        {notes.map((note) => (\n          <li key={note.id}>{note.text}</li>\n        ))}\n      </ul>\n      <form id="add" onSubmit={handleSubmit}>\n        <input id="text" value={text} onChange={(e) => setText(e.target.value)} />\n        <button id="save" type="submit" disabled={saving}>\n          {saving ? "Saving..." : "Add note"}\n        </button>\n      </form>\n      {failed && <p id="save-error">Could not save</p>}\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Adding the note that was typed, not the one the server sent back",
      "Forgetting to switch the button back on after an error",
      "Using notes.push(note), which React does not notice",
      "Sending a blank note",
      "Clearing the box even when the save failed",
    ],
  },

  /* ------------------------------------------------------------------ Module 6: routing */
  "react-6-easy": {
    hiddenChecks: [
      scenarioWith(
        "The links are on the About page too",
        [],
        [
          { selector: "#home-link", exists: true },
          { selector: "#about-link", exists: true },
        ],
        { at: "/about" },
      ),
      scenarioWith(
        "The Home link goes back home",
        [{ click: "#home-link" }],
        [
          { selector: "h1", text: "Home" },
          { selector: "h1", count: 1 },
        ],
        { at: "/about" },
      ),
      scenario("The home link points at /", [], [{ selector: "#home-link", attr: ["href", "/"] }]),
      scenario(
        "Going there and back again works",
        [{ click: "#about-link" }, { click: "#home-link" }, { click: "#about-link" }],
        [{ selector: "h1", text: "About" }],
      ),
    ],
    solution: app(
      `import { BrowserRouter, Routes, Route, Link } from "react-router-dom";\n\nexport default function App() {\n  return (\n    <BrowserRouter>\n      <nav>\n        <Link id="home-link" to="/">\n          Home\n        </Link>\n        <Link id="about-link" to="/about">\n          About\n        </Link>\n      </nav>\n      <Routes>\n        <Route path="/" element={<h1>Home</h1>} />\n        <Route path="/about" element={<h1>About</h1>} />\n      </Routes>\n    </BrowserRouter>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Using <a href> instead of Link, so the page reloads and loses its state",
      "Putting the links inside a Route, so they vanish on the other page",
      "Forgetting to wrap the app in BrowserRouter",
    ],
  },
  "react-6-medium": {
    hiddenChecks: [
      scenarioWith(
        "Back returns to the list",
        [{ click: "#back" }],
        [
          { selector: "li", count: 3 },
          { selector: "h1", exists: false },
        ],
        { at: "/students/2" },
      ),
      scenarioWith(
        "The students link is active on the list",
        [],
        [{ selector: "#students-link", hasClass: "active" }],
        { at: "/students" },
      ),
      scenarioWith(
        "The students link is active on a student page too",
        [],
        [{ selector: "#students-link", hasClass: "active" }],
        { at: "/students/1" },
      ),
      scenarioWith(
        "A student page does not also show the list",
        [],
        [
          { selector: "li", count: 0 },
          { selector: "#course", text: "Course: SQL" },
        ],
        { at: "/students/3" },
      ),
      scenario(
        "Going out and in again, student after student",
        [{ click: "li:nth-of-type(2) a" }, { click: "#back" }, { click: "li:nth-of-type(3) a" }],
        [{ selector: "h1", text: "Meena" }],
      ),
      scenarioWith(
        "The first student's course",
        [],
        [{ selector: "#course", text: "Course: React" }],
        { at: "/students/1" },
      ),
      scenario(
        "The list links point at each student",
        [],
        [{ selector: "li:nth-of-type(3) a", attr: ["href", "/students/3"] }],
      ),
    ],
    solution: app(
      `import { BrowserRouter, Routes, Route, Link, NavLink, Navigate, useParams } from "react-router-dom";\n\nconst STUDENTS = [\n  { id: 1, name: "Asha", course: "React" },\n  { id: 2, name: "Ravi", course: "Node" },\n  { id: 3, name: "Meena", course: "SQL" },\n];\n\nfunction StudentList() {\n  return (\n    <ul>\n      {STUDENTS.map((student) => (\n        <li key={student.id}>\n          <Link to={"/students/" + student.id}>{student.name}</Link>\n        </li>\n      ))}\n    </ul>\n  );\n}\n\nfunction StudentPage() {\n  const { id } = useParams();\n  const student = STUDENTS.find((item) => item.id === Number(id));\n  if (!student) return <p id="missing">No student with that id</p>;\n  return (\n    <div>\n      <h1>{student.name}</h1>\n      <p id="course">Course: {student.course}</p>\n      <Link id="back" to="/students">\n        Back to students\n      </Link>\n    </div>\n  );\n}\n\nexport default function App() {\n  return (\n    <BrowserRouter>\n      <nav>\n        <NavLink id="students-link" to="/students">\n          Students\n        </NavLink>\n      </nav>\n      <Routes>\n        <Route path="/" element={<Navigate to="/students" replace />} />\n        <Route path="/students" element={<StudentList />} />\n        <Route path="/students/:id" element={<StudentPage />} />\n      </Routes>\n    </BrowserRouter>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Comparing the text id from the address with a number id, so no student is ever found",
      "Using Link instead of NavLink for the menu, so it is never marked active",
      "Writing a route for each student instead of one with :id",
    ],
  },
  "react-6-hard": {
    hiddenChecks: [
      scenarioWith(
        "The home address ends up at the login form when nobody is signed in",
        [],
        [
          { selector: "#login", exists: true },
          { selector: "h1", exists: false },
        ],
        { at: "/" },
      ),
      scenarioWith(
        "A name of only spaces is refused",
        [{ type: "#username", text: "   " }, { submit: "#login" }],
        [
          { selector: "#login-error", text: "Enter your name" },
          { selector: "h1", exists: false },
        ],
        { at: "/login" },
      ),
      scenarioWith(
        "The name is trimmed",
        [{ type: "#username", text: "  Ravi " }, { submit: "#login" }],
        [{ selector: "h1", text: "Dashboard for Ravi" }],
        { at: "/login" },
      ),
      scenarioWith(
        "After logging out, the dashboard link sends you to the login form again",
        [
          { type: "#username", text: "Asha" },
          { submit: "#login" },
          { click: "#logout" },
          { click: "#dash-link" },
        ],
        [
          { selector: "#login", exists: true },
          { selector: "h1", exists: false },
        ],
        { at: "/login" },
      ),
      scenarioWith(
        "The login form is not the dashboard",
        [],
        [
          { selector: "#logout", exists: false },
          { selector: "#login-error", exists: false },
        ],
        { at: "/login" },
      ),
      scenarioWith(
        "Signed in, the dashboard shows the same name every time",
        [{ type: "#username", text: "Asha" }, { submit: "#login" }, { click: "#dash-link" }],
        [{ selector: "h1", text: "Dashboard for Asha" }],
        { at: "/login" },
      ),
    ],
    solution: app(
      `import { useState } from "react";\nimport { BrowserRouter, Routes, Route, Link, Navigate, useNavigate } from "react-router-dom";\n\nfunction Login({ onLogin }) {\n  const navigate = useNavigate();\n  const [name, setName] = useState("");\n  const [error, setError] = useState(false);\n\n  function handleSubmit(event) {\n    event.preventDefault();\n    const clean = name.trim();\n    if (clean === "") {\n      setError(true);\n      return;\n    }\n    onLogin(clean);\n    navigate("/dashboard");\n  }\n\n  return (\n    <form id="login" onSubmit={handleSubmit}>\n      <input id="username" value={name} onChange={(e) => setName(e.target.value)} />\n      <button type="submit">Log in</button>\n      {error && <p id="login-error">Enter your name</p>}\n    </form>\n  );\n}\n\nfunction Dashboard({ user, onLogout }) {\n  const navigate = useNavigate();\n  if (!user) return <Navigate to="/login" replace />;\n  return (\n    <div>\n      <h1>Dashboard for {user}</h1>\n      <button\n        id="logout"\n        onClick={() => {\n          onLogout();\n          navigate("/login");\n        }}\n      >\n        Log out\n      </button>\n    </div>\n  );\n}\n\nexport default function App() {\n  const [user, setUser] = useState(null);\n\n  return (\n    <BrowserRouter>\n      <nav>\n        <Link id="dash-link" to="/dashboard">\n          Dashboard\n        </Link>\n      </nav>\n      <Routes>\n        <Route path="/" element={<Navigate to="/dashboard" replace />} />\n        <Route path="/login" element={<Login onLogin={setUser} />} />\n        <Route\n          path="/dashboard"\n          element={<Dashboard user={user} onLogout={() => setUser(null)} />}\n        />\n      </Routes>\n    </BrowserRouter>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Keeping the name inside Login, so the dashboard cannot see it",
      "Forgetting to forget the name on log out, so the dashboard is still open",
      "Not trimming the name, so a name of spaces gets in",
      "Using navigate during drawing instead of returning a Navigate",
    ],
  },

  /* ------------------------------------------------------------------ Test questions */
  "react-it-1": {
    hiddenChecks: [
      scenario(
        "Capitals, and the box keeps what was typed",
        [{ type: "#box", text: "Asha Rao" }],
        [
          { selector: "#echo", text: "ASHA RAO" },
          { selector: "#box", value: "Asha Rao" },
        ],
      ),
    ],
    solution: app(
      `import { useState } from "react";\n\nexport default function App() {\n  const [text, setText] = useState("");\n  return (\n    <main>\n      <input id="box" value={text} onChange={(event) => setText(event.target.value)} />\n      <p id="echo">{text.toUpperCase()}</p>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: ["Changing the input's own text to capitals instead of only the paragraph"],
  },
  "react-it-2": {
    hiddenChecks: [
      scenarioWith(
        "It uses the city and temperature that came back",
        [{ respond: true }],
        [{ selector: "#weather", text: "Delhi: 38 degrees" }],
        { api: { "GET /api/weather": { body: { city: "Delhi", temp: 38 } } } },
      ),
    ],
    solution: app(
      `import { useEffect, useState } from "react";\n\nexport default function App() {\n  const [weather, setWeather] = useState(null);\n\n  useEffect(() => {\n    fetch("/api/weather")\n      .then((response) => response.json())\n      .then((data) => setWeather(data));\n  }, []);\n\n  if (!weather) return <p id="status">Loading...</p>;\n  return (\n    <p id="weather">\n      {weather.city}: {weather.temp} degrees\n    </p>\n  );\n}\n`,
    ),
    commonMistakes: ["Typing Pune and 31 into the page instead of using the answer"],
  },
  "react-it-3": {
    hiddenChecks: [
      scenarioWith(
        "The contact page has the links too",
        [{ click: "#to-home" }],
        [
          { selector: "h1", text: "Welcome" },
          { selector: "#to-contact", exists: true },
        ],
        { at: "/contact" },
      ),
      scenarioWith(
        "The address opens the contact page",
        [],
        [
          { selector: "h1", text: "Contact us" },
          { selector: "#to-home", exists: true },
        ],
        { at: "/contact" },
      ),
    ],
    solution: app(
      `import { BrowserRouter, Routes, Route, Link } from "react-router-dom";\n\nfunction Page({ title }) {\n  return (\n    <div>\n      <Link id="to-contact" to="/contact">\n        Contact\n      </Link>\n      <Link id="to-home" to="/">\n        Home\n      </Link>\n      <h1>{title}</h1>\n    </div>\n  );\n}\n\nexport default function App() {\n  return (\n    <BrowserRouter>\n      <Routes>\n        <Route path="/" element={<Page title="Welcome" />} />\n        <Route path="/contact" element={<Page title="Contact us" />} />\n      </Routes>\n    </BrowserRouter>\n  );\n}\n`,
    ),
    commonMistakes: ["Putting the links on the home page only"],
  },
  "react-it-4": {
    hiddenChecks: [
      scenario(
        "Ticking twice turns it off again",
        [{ click: "#sub" }, { click: "#sub" }],
        [
          { selector: "#state", text: "Not subscribed" },
          { selector: "#send", disabled: true },
          { selector: "#sub", checked: false },
        ],
      ),
    ],
    solution: app(
      `import { useState } from "react";\n\nexport default function App() {\n  const [on, setOn] = useState(false);\n  return (\n    <main>\n      <input\n        id="sub"\n        type="checkbox"\n        checked={on}\n        onChange={(event) => setOn(event.target.checked)}\n      />\n      <p id="state">{on ? "Subscribed" : "Not subscribed"}</p>\n      <button id="send" disabled={!on}>\n        Send\n      </button>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: ["Reading event.target.value of a checkbox instead of event.target.checked"],
  },
  "react-it-5": {
    hiddenChecks: [
      scenarioWith(
        "A network failure is explained",
        [{ respond: true }],
        [{ selector: "#error", text: "Something went wrong" }],
        { api: { "GET /api/quote": { error: true } } },
      ),
      scenarioWith(
        "A 404 is explained",
        [{ respond: true }],
        [
          { selector: "#error", text: "Something went wrong" },
          { selector: "#quote", exists: false },
        ],
        { api: { "GET /api/quote": { status: 404, body: {} } } },
      ),
      scenarioWith(
        "The quote is the one the server sent",
        [{ respond: true }],
        [
          { selector: "#quote", text: "Practice daily" },
          { selector: "#error", exists: false },
        ],
        { api: { "GET /api/quote": { body: { text: "Practice daily" } } } },
      ),
    ],
    solution: app(
      `import { useEffect, useState } from "react";\n\nexport default function App() {\n  const [quote, setQuote] = useState(null);\n  const [failed, setFailed] = useState(false);\n\n  useEffect(() => {\n    fetch("/api/quote")\n      .then((response) => {\n        if (!response.ok) throw new Error("bad status");\n        return response.json();\n      })\n      .then((data) => setQuote(data))\n      .catch(() => setFailed(true));\n  }, []);\n\n  if (failed) return <p id="error">Something went wrong</p>;\n  if (!quote) return <p>Loading...</p>;\n  return <p id="quote">{quote.text}</p>;\n}\n`,
    ),
    commonMistakes: ["Not checking response.ok, so a 404 is treated as a quote"],
  },
  "react-it-6": {
    hiddenChecks: [
      scenarioWith("The address gives any name", [], [{ selector: "h1", text: "Hello, Meena!" }], {
        at: "/hello/Meena",
      }),
      scenario(
        "The home page asks for a name, and links to Asha",
        [],
        [
          { selector: "#pick", text: "Pick a name" },
          { selector: "#asha", attr: ["href", "/hello/Asha"] },
          { selector: "h1", exists: false },
        ],
      ),
    ],
    solution: app(
      `import { BrowserRouter, Routes, Route, Link, useParams } from "react-router-dom";\n\nfunction Hello() {\n  const { name } = useParams();\n  return <h1>Hello, {name}!</h1>;\n}\n\nfunction Home() {\n  return (\n    <div>\n      <p id="pick">Pick a name</p>\n      <Link id="asha" to="/hello/Asha">\n        Asha\n      </Link>\n    </div>\n  );\n}\n\nexport default function App() {\n  return (\n    <BrowserRouter>\n      <Routes>\n        <Route path="/" element={<Home />} />\n        <Route path="/hello/:name" element={<Hello />} />\n      </Routes>\n    </BrowserRouter>\n  );\n}\n`,
    ),
    commonMistakes: ["Writing one route for each name instead of /hello/:name"],
  },
};
