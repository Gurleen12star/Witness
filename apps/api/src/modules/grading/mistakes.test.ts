import { getTask } from "@witness/content";
import { TASKS_PRIVATE } from "@witness/content/private";
import type { Files } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { quickjsGrader } from "./grader.js";

/**
 * Each case takes a task's reference answer, makes the mistake students really make, and checks the
 * grader notices it. A hidden check that passes a wrong answer is worth nothing.
 */
type Mistake = {
  id: string;
  why: string;
  file: string;
  from: string;
  to: string;
  /** More changes to the same file, when one mistake touches several places. */
  also?: [from: string, to: string][];
};

const MISTAKES: Mistake[] = [
  {
    id: "node-2-hard",
    why: "if (!marks) refuses a mark of 0",
    file: "server.js",
    from: 'typeof marks !== "number" || marks < 0',
    to: "!marks || marks < 0",
  },
  {
    id: "node-2-hard",
    why: "the id is counted before the checks",
    file: "server.js",
    from: "const { name, marks } = req.body;\n",
    to: "const { name, marks } = req.body;\n  const id = ++counter;\n",
    also: [
      ["const students = [];", "const students = [];\nlet counter = 0;"],
      ["id: students.length + 1,", "id,"],
    ],
  },
  {
    id: "node-2-hard",
    why: "minMarks leaves out the student with exactly that mark",
    file: "server.js",
    from: "student.marks >= Number(minMarks)",
    to: "student.marks > Number(minMarks)",
  },
  {
    id: "node-2-medium",
    why: "an empty value is accepted as 0",
    file: "server.js",
    from: 'value === undefined || value === "" ||',
    to: "value === undefined ||",
  },
  {
    id: "node-3-hard",
    why: "withdrawing the exact balance is refused",
    file: "server.js",
    from: "req.body.amount > account.balance",
    to: "req.body.amount >= account.balance",
  },
  {
    id: "node-3-hard",
    why: "a text amount is accepted",
    file: "server.js",
    from: 'typeof amount === "number" && amount > 0',
    to: "amount > 0",
  },
  {
    id: "node-3-medium",
    why: "the 404 handler is above the routes",
    file: "server.js",
    from: 'app.get("/ok", (req, res) => res.json({ ok: true }));',
    to: 'app.use((req, res) => res.status(404).json({ error: "Route not found" }));\napp.get("/ok", (req, res) => res.json({ ok: true }));',
  },
  {
    id: "node-1-hard",
    why: "the count lives inside the route",
    file: "server.js",
    from: 'app.post("/count/increment", (req, res) => {\n  count += 1;',
    to: 'app.post("/count/increment", (req, res) => {\n  let count = 0;\n  count += 1;',
  },
  {
    id: "react-2-hard",
    why: "one count in App is shared by both counters",
    file: "App.jsx",
    from: "function Counter({ label }) {\n  const [count, setCount] = useState(0);",
    to: "function Counter({ label, count, setCount }) {",
    also: [
      [
        "export default function App() {\n  return (",
        "export default function App() {\n  const [count, setCount] = useState(0);\n  return (",
      ],
      ['<Counter label="Tea" />', '<Counter label="Tea" count={count} setCount={setCount} />'],
      [
        '<Counter label="Coffee" />',
        '<Counter label="Coffee" count={count} setCount={setCount} />',
      ],
    ],
  },
  {
    id: "react-3-medium",
    why: "blank text is added",
    file: "App.jsx",
    from: "if (!clean) return;",
    to: "",
  },
  {
    id: "react-3-hard",
    why: "the list says 0 left instead of All done",
    file: "App.jsx",
    from: 'left === 0 ? "All done" : `${left} left`',
    to: "`${left} left`",
  },
  {
    id: "react-ft-5",
    why: "Cancel goes above the number of seats",
    file: "App.jsx",
    from: "Math.min(SEATS, left + 1)",
    to: "left + 1",
  },
  {
    id: "pg-3-medium",
    why: "the update has no where, so it changes every row",
    file: "answer.sql",
    from: "update students set marks = marks + 5 where marks < 40;",
    to: "update students set marks = marks + 5;",
  },
  {
    id: "pg-2-hard",
    why: "count(*) counts students with no marks",
    file: "answer.sql",
    from: "having count(marks) >= 3",
    to: "having count(*) >= 3",
  },
  {
    id: "pg-1-medium",
    why: "a price of 0 or less is refused wrongly, or negative is allowed",
    file: "answer.sql",
    from: "check (price >= 0)",
    to: "",
  },
  {
    id: "pg-4-medium",
    why: "a plain join leaves out the department with no students",
    file: "answer.sql",
    from: "left join",
    to: "join",
  },
  {
    id: "pg-4-hard",
    why: "no cascade, so a student with enrollments can't be deleted",
    file: "answer.sql",
    from: " on delete cascade",
    to: "",
  },
  {
    id: "pg-5-medium",
    why: "a unique index on email lets a different capitalisation in",
    file: "answer.sql",
    from: "(lower(email))",
    to: "(email)",
  },
  {
    id: "pg-5-hard",
    why: "two single-column indexes still need a sort",
    file: "answer.sql",
    from: "create index orders_customer_created_idx on orders (customer_id, created_at);",
    to: "create index a on orders (customer_id);\ncreate index b on orders (created_at);",
  },
  {
    id: "pg-6-easy",
    why: "the transaction is never committed",
    file: "answer.sql",
    from: "commit;",
    to: "",
  },
  {
    id: "pg-6-hard",
    why: "the where doesn't check the seat is free, so a second booking takes it",
    file: "answer.sql",
    from: "where id = 7 and taken = false",
    to: "where id = 7",
  },
  /* ------------------------------------------------------------ React: forms */
  {
    id: "react-4-easy",
    why: "the spaces are not trimmed, so the greeting has them",
    file: "App.jsx",
    from: 'name.trim() || "stranger"',
    to: 'name || "stranger"',
  },
  {
    id: "react-4-easy",
    why: "an empty box greets nobody ('Hello, !')",
    file: "App.jsx",
    from: 'name.trim() || "stranger"',
    to: "name.trim()",
  },
  {
    id: "react-4-medium",
    why: "an email only has to contain an @",
    file: "App.jsx",
    from: "/^\\S+@\\S+\\.\\S+$/.test(email)",
    to: 'email.includes("@")',
  },
  {
    id: "react-4-medium",
    why: "a password of 6 characters is accepted",
    file: "App.jsx",
    from: "password.length < 8",
    to: "password.length < 6",
  },
  {
    id: "react-4-medium",
    why: "the welcome shows even when there are errors",
    file: "App.jsx",
    from: "if (Object.keys(found).length === 0) setDone(true);",
    to: "setDone(true);",
  },
  {
    id: "react-4-medium",
    why: "the terms box is never checked",
    file: "App.jsx",
    from: 'if (!terms) found.terms = "Accept the terms to continue";',
    to: "",
  },
  {
    id: "react-4-medium",
    why: "only the first problem is shown",
    file: "App.jsx",
    from: "if (password.length < 8)",
    to: "else if (password.length < 8)",
  },
  {
    id: "react-4-medium",
    why: "the email is flagged while it is still being typed",
    file: "App.jsx",
    from: '<input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />',
    to: '<input id="email" value={email} onChange={(e) => { setEmail(e.target.value); setErrors({ email: "Enter a valid email" }); }} />',
  },
  {
    id: "react-4-hard",
    why: "gift wrap is charged for every item",
    file: "App.jsx",
    from: "PRICES[size] * count + (gift ? 20 : 0)",
    to: "(PRICES[size] + (gift ? 20 : 0)) * count",
  },
  {
    id: "react-4-hard",
    why: "a quantity of 2.5 is accepted",
    file: "App.jsx",
    from: "Number.isInteger(count) && ",
    to: "",
  },
  {
    id: "react-4-hard",
    why: "11 is accepted",
    file: "App.jsx",
    from: "count <= 10",
    to: "count <= 11",
  },
  {
    id: "react-4-hard",
    why: "the total is not zero for a wrong quantity",
    file: "App.jsx",
    from: "valid ? PRICES[size] * count + (gift ? 20 : 0) : 0",
    to: "PRICES[size] * count + (gift ? 20 : 0)",
  },
  {
    id: "react-4-hard",
    why: "the receipt leaves out the gift wrap",
    file: "App.jsx",
    from: '(gift ? ", gift wrapped" : "")',
    to: '""',
  },
  {
    id: "react-4-hard",
    why: "a wrong order still gets a receipt",
    file: "App.jsx",
    from: "if (!valid) return;\n    setReceipt",
    to: "setReceipt",
  },

  /* ------------------------------------------------------- React: fetching data */
  {
    id: "react-5-easy",
    why: "the loading message never goes",
    file: "App.jsx",
    from: '{loading && <p id="status">Loading...</p>}',
    to: '<p id="status">Loading...</p>',
  },
  {
    id: "react-5-medium",
    why: "an error status is not treated as an error",
    file: "App.jsx",
    from: 'if (!response.ok) throw new Error("bad status");',
    to: "",
  },
  {
    id: "react-5-medium",
    why: "Try again only shows Loading, and never asks again",
    file: "App.jsx",
    from: "onClick={load}",
    to: 'onClick={() => setStatus("loading")}',
  },
  {
    id: "react-5-hard",
    why: "the typed text is added instead of the note the server sent",
    file: "App.jsx",
    from: "setNotes((now) => [...now, note]);",
    to: "setNotes((now) => [...now, { id: now.length + 100, text: clean }]);",
  },
  {
    id: "react-5-hard",
    why: "the text is not trimmed, so a blank note is sent",
    file: "App.jsx",
    from: "const clean = text.trim();",
    to: "const clean = text;",
  },
  {
    id: "react-5-hard",
    why: "the button stays disabled after saving",
    file: "App.jsx",
    from: ".catch(() => setFailed(true))\n      .finally(() => setSaving(false));",
    to: ".catch(() => setFailed(true));",
  },
  {
    id: "react-5-hard",
    why: "the box is cleared even when the save fails",
    file: "App.jsx",
    from: ".catch(() => setFailed(true))",
    to: '.catch(() => { setFailed(true); setText(""); })',
  },
  {
    id: "react-5-hard",
    why: "a failed save is added to the list anyway",
    file: "App.jsx",
    from: 'if (!response.ok) throw new Error("bad status");',
    to: "",
  },

  /* ------------------------------------------------------------ React: routing */
  {
    id: "react-6-easy",
    why: "an anchor reloads the page instead of using a Link",
    file: "App.jsx",
    from: '<Link id="about-link" to="/about">\n          About\n        </Link>',
    to: '<a id="about-link" href="/about">About</a>',
  },
  {
    id: "react-6-medium",
    why: "the id from the address is compared as text",
    file: "App.jsx",
    from: "item.id === Number(id)",
    to: "item.id === id",
  },
  {
    id: "react-6-medium",
    why: "the menu link is a Link, so it never shows as active",
    file: "App.jsx",
    from: '<NavLink id="students-link" to="/students">\n          Students\n        </NavLink>',
    to: '<Link id="students-link" to="/students">Students</Link>',
  },
  {
    id: "react-6-hard",
    why: "a name of spaces gets in",
    file: "App.jsx",
    from: "const clean = name.trim();",
    to: "const clean = name;",
  },
  {
    id: "react-6-hard",
    why: "logging out leaves the name, so the dashboard stays open",
    file: "App.jsx",
    from: "onLogout={() => setUser(null)}",
    to: "onLogout={() => {}}",
  },
  {
    id: "react-6-hard",
    why: "the dashboard is open to anyone",
    file: "App.jsx",
    from: 'if (!user) return <Navigate to="/login" replace />;',
    to: "",
  },
  {
    id: "react-it-5",
    why: "an error status is shown as a quote",
    file: "App.jsx",
    from: 'if (!response.ok) throw new Error("bad status");',
    to: "",
  },
  /* ----------------------------------------------------------- React: advanced */
  {
    id: "react-7-easy",
    why: "Row is not memoised",
    file: "App.jsx",
    from: "const Row = memo(function Row({ name }) {",
    to: "const Row = (function Row({ name }) {",
  },
  {
    id: "react-7-medium",
    why: "an empty dependency list never searches again",
    file: "App.jsx",
    from: "useMemo(() => findNames(query), [query])",
    to: "useMemo(() => findNames(query), [])",
  },
  {
    id: "react-7-medium",
    why: "no useMemo at all",
    file: "App.jsx",
    from: "useMemo(() => findNames(query), [query])",
    to: "findNames(query)",
  },
  {
    id: "react-7-hard",
    why: "Row is not memoised",
    file: "App.jsx",
    from: "const Row = memo(function Row({ item, onRemove }) {",
    to: "const Row = (function Row({ item, onRemove }) {",
  },
  {
    id: "react-7-hard",
    why: "remove depends on the items, so it is new after each removal",
    file: "App.jsx",
    from: "current.filter((item) => item.id !== id));\n  }, []);",
    to: "current.filter((item) => item.id !== id));\n  }, [items]);",
  },
  {
    id: "react-8-easy",
    why: "a label whose for matches no input",
    file: "App.jsx",
    from: '<label htmlFor="name">Name</label>',
    to: '<label htmlFor="nam">Name</label>',
  },
  {
    id: "react-8-easy",
    why: "the welcome has no role",
    file: "App.jsx",
    from: '<p role="status">{welcome}</p>',
    to: "<p>{welcome}</p>",
  },
  {
    id: "react-8-medium",
    why: "a bad email is sent anyway",
    file: "App.jsx",
    from: 'if (!email.includes("@")) {',
    to: "if (false) {",
  },
  {
    id: "react-8-medium",
    why: "the error has no role",
    file: "App.jsx",
    from: '{error && <p role="alert">{error}</p>}',
    to: "{error && <p>{error}</p>}",
  },
  {
    id: "react-8-medium",
    why: "the input is never marked invalid",
    file: "App.jsx",
    from: "aria-invalid={Boolean(error)}",
    to: "aria-invalid={false}",
  },
  {
    id: "react-8-hard",
    why: "Add never joins lines",
    file: "App.jsx",
    from: "if (current.some((line) => line.id === product.id)) {",
    to: "if (false) {",
  },
  {
    id: "react-8-hard",
    why: "Remove drops the whole line",
    file: "App.jsx",
    from: "{ ...line, qty: line.qty - 1 }",
    to: "{ ...line, qty: 0 }",
  },
  {
    id: "react-8-hard",
    why: "the total ignores quantities",
    file: "App.jsx",
    from: "sum + line.price * line.qty",
    to: "sum + line.price",
  },
  {
    id: "react-8-hard",
    why: "no empty message",
    file: "App.jsx",
    from: '{cart.length === 0 && <p id="empty">Your cart is empty</p>}',
    to: "",
  },
  {
    id: "react-9-easy",
    why: "a new address is never loaded",
    file: "App.jsx",
    from: "  }, [url]);",
    to: "  }, []);",
  },
  {
    id: "react-9-easy",
    why: "an error status is shown as data",
    file: "App.jsx",
    from: 'if (!response.ok) throw new Error("Request failed");',
    to: "",
  },
  {
    id: "react-9-medium",
    why: "clear-done keeps everything",
    file: "App.jsx",
    from: 'case "clear-done":\n      return state.filter((task) => !task.done);',
    to: 'case "clear-done":\n      return state;',
  },
  {
    id: "react-9-medium",
    why: "toggle changes the old state in place",
    file: "App.jsx",
    from: "return state.map((task) => (task.id === action.id ? { ...task, done: !task.done } : task));",
    to: "state.forEach((task) => {\n        if (task.id === action.id) task.done = !task.done;\n      });\n      return state;",
  },
  {
    id: "react-9-medium",
    why: "a blank task gets in",
    file: "App.jsx",
    from: "const trimmed = text.trim();",
    to: "const trimmed = text;",
  },
  {
    id: "react-9-hard",
    why: "un-ticking sends done true",
    file: "App.jsx",
    from: "{ done: !task.done }",
    to: "{ done: true }",
  },
  {
    id: "react-9-hard",
    why: "the text is not trimmed",
    file: "App.jsx",
    from: "const trimmed = text.trim();",
    to: "const trimmed = text;",
  },
  {
    id: "react-9-hard",
    why: "the open count follows the filter",
    file: "App.jsx",
    from: "const open = state.tasks.filter((task) => !task.done).length;",
    to: 'const open = state.tasks.filter((task) => !task.done && filter !== "done").length;',
  },
  {
    id: "react-at-1",
    why: "Greeting is not memoised",
    file: "App.jsx",
    from: "const Greeting = memo(function Greeting({ name }) {",
    to: "const Greeting = (function Greeting({ name }) {",
  },
  {
    id: "react-at-2",
    why: "a random key",
    file: "App.jsx",
    from: "key={person.id}",
    to: "key={Math.random()}",
  },
  {
    id: "react-at-2",
    why: "the position as the key",
    file: "App.jsx",
    from: "key={person.id}",
    to: "key={people.indexOf(person)}",
  },
  {
    id: "react-at-3",
    why: "the text counts past the end",
    file: "App.jsx",
    from: "Showing {Math.min(shown, NUMBERS.length)} of",
    to: "Showing {shown} of",
  },
  {
    id: "react-at-4",
    why: "a label whose for matches no input",
    file: "App.jsx",
    from: 'htmlFor="email"',
    to: 'htmlFor="mail"',
  },
  {
    id: "react-at-5",
    why: "it counts below zero",
    file: "App.jsx",
    from: "Math.max(0, count - 1)",
    to: "count - 1",
  },
  {
    id: "react-at-6",
    why: "it never counts above one",
    file: "App.jsx",
    from: "(current[name] || 0) + 1",
    to: "1",
  },
  /* ----------------------------------------------------------- Node: intermediate */
  {
    id: "node-4-easy",
    why: "the database call is not awaited",
    file: "server.js",
    from: "res.json(await db.all());",
    to: "res.json(db.all());",
  },
  {
    id: "node-4-easy",
    why: "the id from the address is not turned into a number",
    file: "server.js",
    from: "db.get(Number(req.params.id))",
    to: "db.get(req.params.id)",
  },
  {
    id: "node-4-medium",
    why: "a mark of 0 is refused",
    file: "server.js",
    from: 'typeof marks !== "number" || marks < 0 || marks > 100',
    to: "!marks || marks > 100",
  },
  {
    id: "node-4-medium",
    why: "the answer is the request body, not the saved student",
    file: "server.js",
    from: "res.status(201).json(student);",
    to: "res.status(201).json(req.body);",
  },
  {
    id: "node-4-medium",
    why: "the name is saved with its spaces",
    file: "server.js",
    from: "db.insert({ name: name.trim(), marks })",
    to: "db.insert({ name, marks })",
  },
  {
    id: "node-4-hard",
    why: "the :id route is written above /students/stats, so stats is taken for an id",
    file: "server.js",
    from: 'app.get("/students/stats", async (req, res) => {',
    to: 'app.get("/students/:id", async (req, res) => {\n  const student = await db.get(Number(req.params.id));\n  if (!student) {\n    return res.status(404).json({ error: "Student not found" });\n  }\n  res.json(student);\n});\n\napp.get("/students/stats", async (req, res) => {',
    also: [
      [
        'app.get("/students/:id", async (req, res) => {\n  const student = await db.get(Number(req.params.id));\n  if (!student) {\n    return res.status(404).json({ error: "Student not found" });\n  }\n  res.json(student);\n});\n\napp.use((req, res) => {',
        "app.use((req, res) => {",
      ],
    ],
  },
  {
    id: "node-4-hard",
    why: "the real error is shown to the caller",
    file: "server.js",
    from: 'res.status(500).json({ error: "Something went wrong" });',
    to: "res.status(500).json({ error: err.message });",
  },
  {
    id: "node-4-hard",
    why: "an empty minMarks is let through",
    file: "server.js",
    from: 'minMarks === "" || ',
    to: "",
  },
  {
    id: "node-4-hard",
    why: "the average is not rounded",
    file: "server.js",
    from: "Math.round((total / students.length) * 10) / 10",
    to: "total / students.length",
  },
  {
    id: "node-4-hard",
    why: "an unknown path has no friendly 404",
    file: "server.js",
    from: 'app.use((req, res) => {\n  res.status(404).json({ error: "Route not found" });\n});',
    to: "",
  },
  {
    id: "node-4-hard",
    why: "a limit of 2.5 or abc is let through",
    file: "server.js",
    from: "!Number.isInteger(count) || ",
    to: "",
  },
  {
    id: "node-5-easy",
    why: "any scheme is accepted",
    file: "server.js",
    from: 'scheme === "Bearer" ? auth.readToken(token) : null',
    to: "auth.readToken(token)",
  },
  {
    id: "node-5-easy",
    why: "the open route is guarded",
    file: "server.js",
    from: 'app.get("/public", (req, res) => {',
    to: 'app.get("/public", requireLogin, (req, res) => {',
  },
  {
    id: "node-5-medium",
    why: "emails are compared with case",
    file: "server.js",
    from: "const clean = email.trim().toLowerCase();",
    to: "const clean = email.trim();",
  },
  {
    id: "node-5-medium",
    why: "the whole user, hash included, is sent back",
    file: "server.js",
    from: "res.status(201).json({ id: user.id, email: user.email });",
    to: "res.status(201).json(user);",
  },
  {
    id: "node-5-medium",
    why: "an unknown email is told apart from a wrong password",
    file: "server.js",
    from: 'if (!user || typeof password !== "string" || !auth.checkPassword(password, user.passwordHash)) {',
    to: 'if (!user) {\n    return res.status(404).json({ error: "No such user" });\n  }\n  if (typeof password !== "string" || !auth.checkPassword(password, user.passwordHash)) {',
  },
  {
    id: "node-5-hard",
    why: "ids come from the array's length, so they repeat",
    file: "server.js",
    from: "id: nextId++,",
    to: "id: notes.length + 1,",
  },
  {
    id: "node-5-hard",
    why: "the owner is taken from the body",
    file: "server.js",
    from: "ownerId: req.user.id };",
    to: "ownerId: req.body.ownerId ?? req.user.id };",
  },
  {
    id: "node-5-hard",
    why: "an admin may not delete any note",
    file: "server.js",
    from: ' && req.user.role !== "admin"',
    to: "",
  },
  {
    id: "node-5-hard",
    why: "the admin page is open to every user",
    file: "server.js",
    from: 'app.get("/admin/users", requireLogin, requireAdmin,',
    to: 'app.get("/admin/users", requireLogin,',
  },
  {
    id: "node-6-easy",
    why: "parseInt is still used",
    file: "server.js",
    from: 'raw === undefined || raw === "" ? NaN : Number(raw)',
    to: "parseInt(raw)",
  },
  {
    id: "node-6-medium",
    why: "the first page is skipped",
    file: "server.js",
    from: "const start = (page - 1) * used;",
    to: "const start = page * used;",
  },
  {
    id: "node-6-medium",
    why: "the last partial page is rounded away",
    file: "server.js",
    from: "Math.ceil(items.length / used)",
    to: "Math.floor(items.length / used)",
  },
  {
    id: "node-6-medium",
    why: "the size is not brought down to 20",
    file: "server.js",
    from: "Math.min(size, 20)",
    to: "size",
  },
  {
    id: "node-6-medium",
    why: "1.5 counts as a page",
    file: "server.js",
    from: 'return text !== "" && Number.isInteger(n) ? n : NaN;',
    to: 'return text !== "" ? n : NaN;',
  },
  {
    id: "node-6-hard",
    why: "a text age is accepted",
    file: "server.js",
    from: "!Number.isInteger(age) || ",
    to: "!Number(age) || ",
  },
  {
    id: "node-6-hard",
    why: "repeated tags are not collapsed",
    file: "server.js",
    from: "[...new Set(tags.map((tag) => tag.trim().toLowerCase()))]",
    to: "tags.map((tag) => tag.trim().toLowerCase())",
  },
  {
    id: "node-6-hard",
    why: "usernames are compared with case",
    file: "server.js",
    from: "user.username.toLowerCase() === name.toLowerCase()",
    to: "user.username === name",
  },
  {
    id: "node-6-hard",
    why: "only the first problem is listed",
    file: "server.js",
    from: "return res.status(400).json({ errors });",
    to: "return res.status(400).json({ errors: [errors[0]] });",
  },
  {
    id: "node-it-3",
    why: "the numbers are joined",
    file: "server.js",
    from: "res.json({ sum: a + b });",
    to: "res.json({ sum: String(a) + String(b) });",
  },
  {
    id: "node-it-5",
    why: "any email with the right password is let in",
    file: "server.js",
    from: "email !== user.email || ",
    to: "",
  },
  {
    id: "node-it-6",
    why: "90 is a B",
    file: "server.js",
    from: "marks >= 90",
    to: "marks > 90",
  },
];

describe("hidden checks catch the mistakes students really make", () => {
  it.each(MISTAKES)(
    "$id: $why",
    async ({ id, file, from, to, also = [] }) => {
      const task = getTask(id);
      const secret = TASKS_PRIVATE[id];
      if (!task || !secret) throw new Error(id);
      const reference = secret.solution[file];
      if (reference === undefined || !reference.includes(from)) {
        throw new Error(
          `${id}: the reference answer no longer contains the text this test changes`,
        );
      }
      let changed = reference.replace(from, to);
      for (const [extraFrom, extraTo] of also) {
        if (!changed.includes(extraFrom)) throw new Error(`${id}: cannot find ${extraFrom}`);
        changed = changed.replace(extraFrom, extraTo);
      }
      const wrong: Files = { ...secret.solution, [file]: changed };
      const results = await quickjsGrader.grade(
        wrong,
        [...task.visibleChecks, ...secret.hiddenChecks],
        task.language,
      );
      expect(results.some((result) => !result.passed)).toBe(true);
      // A broken file would fail every check and prove nothing: a mistake must still run.
      if (task.language === "react" || task.language === "node")
        expect(
          results.some((result) => result.passed),
          `${id}: the mistake breaks the app so badly that nothing runs`,
        ).toBe(true);
    },
    120_000,
  );
});
