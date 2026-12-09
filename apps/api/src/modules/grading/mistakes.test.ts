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
      // A broken file would fail every check and prove nothing: a React mistake must still run.
      if (task.language === "react")
        expect(
          results.some((result) => result.passed),
          `${id}: the mistake breaks the app so badly that nothing runs`,
        ).toBe(true);
    },
    120_000,
  );
});
