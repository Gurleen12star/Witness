import type { TaskPrivate } from "@witness/shared";
import { scenario } from "../helpers.js";
import { pageSecret, practiceId, type PageSecret } from "./build.js";
import { app } from "./react.js";

const STATE = 'import { useState } from "react";\n\n';

const secrets: Record<string, PageSecret> = {
  counter: {
    hidden: [
      scenario(
        "Five clicks make 5",
        [
          { click: "button" },
          { click: "button" },
          { click: "button" },
          { click: "button" },
          { click: "button" },
        ],
        [
          { selector: "#count", text: "5" },
          { selector: "button", text: "+1" },
        ],
      ),
    ],
    solution: app(
      `${STATE}export default function App() {\n  const [count, setCount] = useState(0);\n  return (\n    <main>\n      <p id="count">{count}</p>\n      <button onClick={() => setCount(count + 1)}>+1</button>\n    </main>\n  );\n}\n`,
    ),
    mistakes: ["Using a plain variable, which resets on every render"],
  },
  "show-hide": {
    hidden: [
      scenario(
        "The button starts as Show answer",
        [],
        [{ selector: "button", text: "Show answer" }],
      ),
      scenario(
        "A second click hides it again",
        [{ click: "button" }, { click: "button" }],
        [
          { selector: "#answer", exists: false },
          { selector: "button", text: "Show answer" },
        ],
      ),
    ],
    solution: app(
      `${STATE}export default function App() {\n  const [open, setOpen] = useState(false);\n  return (\n    <main>\n      <button onClick={() => setOpen(!open)}>{open ? "Hide answer" : "Show answer"}</button>\n      {open && <p id="answer">42</p>}\n    </main>\n  );\n}\n`,
    ),
    mistakes: ["Hiding with CSS but leaving the paragraph in the page"],
  },
  "list-courses": {
    hidden: [
      scenario(
        "The last is React",
        [],
        [
          { selector: "ul li:last-child", text: "React" },
          { selector: "ul", count: 1 },
        ],
      ),
    ],
    solution: app(
      'const courses = ["HTML", "CSS", "React"];\n\nexport default function App() {\n  return (\n    <main>\n      <ul>\n        {courses.map((course) => (\n          <li key={course}>{course}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    ),
    mistakes: ["Forgetting the key", "Writing the three items out by hand"],
  },
  "live-greeting": {
    hidden: [
      scenario(
        "Follows a longer name",
        [{ type: "#name", text: "Ravi Kumar" }],
        [{ selector: "#greeting", text: "Hello, Ravi Kumar" }],
      ),
    ],
    solution: app(
      `${STATE}export default function App() {\n  const [name, setName] = useState("");\n  return (\n    <main>\n      <input id="name" value={name} onChange={(e) => setName(e.target.value)} />\n      <p id="greeting">Hello, {name || "stranger"}</p>\n    </main>\n  );\n}\n`,
    ),
    mistakes: ["Reading the box once instead of keeping it in state"],
  },
  "char-counter": {
    hidden: [
      scenario(
        "Going over adds the class",
        [{ type: "#bio", text: "x".repeat(103) }],
        [{ selector: "#left", text: "-3 characters left", hasClass: "over" }],
      ),
    ],
    solution: app(
      `${STATE}export default function App() {\n  const [text, setText] = useState("");\n  const left = 100 - text.length;\n  return (\n    <main>\n      <textarea id="bio" value={text} onChange={(e) => setText(e.target.value)} />\n      <p id="left" className={left < 0 ? "over" : ""}>{left} characters left</p>\n    </main>\n  );\n}\n`,
    ),
    mistakes: ["Keeping the count in its own state, which drifts from the text"],
  },
  "todo-add": {
    hidden: [
      scenario(
        "Spaces only are ignored",
        [{ type: "#task", text: "   " }, { click: "button" }],
        [{ selector: "ul li", count: 0 }],
      ),
      scenario(
        "Items keep their order",
        [
          { type: "#task", text: "One" },
          { click: "button" },
          { type: "#task", text: "Two" },
          { click: "button" },
        ],
        [
          { selector: "ul li", count: 2 },
          { selector: "ul li:last-child", text: "Two" },
        ],
      ),
    ],
    solution: app(
      `${STATE}export default function App() {\n  const [text, setText] = useState("");\n  const [items, setItems] = useState([]);\n  function add() {\n    if (text.trim() === "") return;\n    setItems([...items, text]);\n    setText("");\n  }\n  return (\n    <main>\n      <input id="task" value={text} onChange={(e) => setText(e.target.value)} />\n      <button onClick={add}>Add</button>\n      <ul>\n        {items.map((item, index) => (\n          <li key={index}>{item}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    mistakes: ["items.push(text), which changes the old array so React doesn't redraw"],
  },
  "search-filter": {
    hidden: [
      scenario(
        "Case doesn't matter",
        [{ type: "#q", text: "MEE" }],
        [
          { selector: "ul li", count: 1 },
          { selector: "ul li", text: "Meena" },
        ],
      ),
      scenario(
        "No match, no items",
        [{ type: "#q", text: "zz" }],
        [{ selector: "ul li", count: 0 }],
      ),
    ],
    solution: app(
      `${STATE}const names = ["Asha", "Ravi", "Meena", "Arjun"];\n\nexport default function App() {\n  const [q, setQ] = useState("");\n  const shown = names.filter((n) => n.toLowerCase().includes(q.toLowerCase()));\n  return (\n    <main>\n      <input id="q" value={q} onChange={(e) => setQ(e.target.value)} />\n      <ul>\n        {shown.map((n) => (\n          <li key={n}>{n}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    mistakes: ["Filtering the list in state, so deleting letters can't bring names back"],
  },
  tabs: {
    hidden: [
      scenario(
        "Tests opens too",
        [{ click: "button:nth-of-type(3)" }],
        [
          { selector: "#panel", text: "Tests are open" },
          { selector: "button.active", text: "Tests" },
        ],
      ),
      scenario(
        "Only one tab is active",
        [{ click: "button:nth-of-type(2)" }],
        [{ selector: "button.active", count: 1 }],
      ),
    ],
    solution: app(
      `${STATE}const TABS = ["Lessons", "Tasks", "Tests"];\n\nexport default function App() {\n  const [tab, setTab] = useState("Lessons");\n  return (\n    <main>\n      {TABS.map((name) => (\n        <button key={name} className={tab === name ? "active" : ""} onClick={() => setTab(name)}>\n          {name}\n        </button>\n      ))}\n      <p id="panel">{tab} are open</p>\n    </main>\n  );\n}\n`,
    ),
    mistakes: ["Three separate true/false states that can all be true at once"],
  },
  "signup-errors": {
    hidden: [
      scenario(
        "Fixing the email removes the error",
        [
          { type: "#email", text: "x" },
          { submit: "form" },
          { type: "#email", text: "x@y.in" },
          { submit: "form" },
        ],
        [
          { selector: "#error", exists: false },
          { selector: "#done", text: "Welcome aboard!" },
        ],
      ),
    ],
    solution: app(
      `${STATE}export default function App() {\n  const [email, setEmail] = useState("");\n  const [status, setStatus] = useState("");\n  function submit(e) {\n    e.preventDefault();\n    setStatus(email.includes("@") ? "done" : "error");\n  }\n  return (\n    <main>\n      <form onSubmit={submit}>\n        <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />\n        <button type="submit">Join</button>\n      </form>\n      {status === "error" && <p id="error">Enter a valid email</p>}\n      {status === "done" && <p id="done">Welcome aboard!</p>}\n    </main>\n  );\n}\n`,
    ),
    mistakes: [
      "Forgetting preventDefault, so the page reloads",
      "Leaving the error up after success",
    ],
  },
  "cart-total": {
    hidden: [
      scenario(
        "Quantities show per item",
        [{ click: "li:nth-of-type(2) button" }, { click: "li:nth-of-type(2) button" }],
        [
          { selector: "li:nth-of-type(2) .qty", text: "2" },
          { selector: "li:nth-of-type(1) .qty", text: "0" },
          { selector: "#total", text: "Total: ₹240" },
        ],
      ),
    ],
    solution: app(
      `${STATE}const items = [\n  { id: 1, name: "Pen", price: 10 },\n  { id: 2, name: "Book", price: 120 },\n];\n\nexport default function App() {\n  const [qty, setQty] = useState({});\n  const total = items.reduce((sum, item) => sum + item.price * (qty[item.id] ?? 0), 0);\n  return (\n    <main>\n      <ul>\n        {items.map((item) => (\n          <li key={item.id}>\n            {item.name} <span className="qty">{qty[item.id] ?? 0}</span>\n            <button onClick={() => setQty({ ...qty, [item.id]: (qty[item.id] ?? 0) + 1 })}>+</button>\n          </li>\n        ))}\n      </ul>\n      <p id="total">Total: ₹{total}</p>\n    </main>\n  );\n}\n`,
    ),
    mistakes: ["Keeping the total in its own state, which gets out of step"],
  },
};

export const reactPracticePrivate: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, secret]) => [practiceId("react", slug), pageSecret(secret)]),
);
