import type { TaskPrivate } from "@witness/shared";
import { scenario, scenarioWith } from "../helpers.js";

const app = (code: string) => ({ "App.jsx": code });

const TASKS = [
  { id: 1, text: "Read", done: true },
  { id: 2, text: "Write", done: false },
];

/** Server-only: hidden checks, reference answers and common mistakes for React Advanced. */
export const reactAdvancedTasksPrivate: Record<string, TaskPrivate> = {
  /* ------------------------------------------------------------------ Module 7: performance */
  "react-7-easy": {
    hiddenChecks: [
      scenario(
        "Many keystrokes still draw no row",
        [
          { type: "#note", text: "a" },
          { type: "#note", text: "ab" },
          { type: "#note", text: "abc" },
        ],
        [
          { selector: "#note", value: "abc" },
          { selector: "li:nth-of-type(1)", text: "Asha (drawn 1x)" },
          { selector: "li:nth-of-type(2)", text: "Ravi (drawn 1x)" },
        ],
      ),
      scenario(
        "Clearing the note works, and the rows are still there",
        [
          { type: "#note", text: "hello" },
          { type: "#note", text: "" },
        ],
        [
          { selector: "#note", value: "" },
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1)", text: "Asha (drawn 1x)" },
        ],
      ),
    ],
    solution: app(
      `import { memo, useRef, useState } from "react";\n\nconst Row = memo(function Row({ name }) {\n  const renders = useRef(0);\n  renders.current += 1;\n  return (\n    <li>\n      {name} (drawn {renders.current}x)\n    </li>\n  );\n});\n\nexport default function App() {\n  const [note, setNote] = useState("");\n  return (\n    <main>\n      <input id="note" value={note} onChange={(event) => setNote(event.target.value)} />\n      <ul>\n        <Row name="Asha" />\n        <Row name="Ravi" />\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Wrapping the App, not the Row, in memo",
      "Removing the render counter instead of stopping the redraw",
      "Passing a new object or function as a prop, which defeats memo",
    ],
  },
  "react-7-medium": {
    hiddenChecks: [
      scenario(
        "Typing then pressing the button searches only for the typing",
        [{ type: "#query", text: "r" }, { click: "#bump" }, { click: "#bump" }],
        [
          { selector: "#searches", text: "Searches run: 2" },
          { selector: "#bump", text: "Clicked 2" },
          { selector: "li", count: 3 },
        ],
      ),
      scenario(
        "The search ignores spaces and capital letters",
        [{ type: "#query", text: " R " }],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(2)", text: "Kabir" },
        ],
      ),
      scenario(
        "No match shows no names, and clearing brings them all back",
        [
          { type: "#query", text: "zzz" },
          { expect: [{ selector: "li", exists: false }] },
          { type: "#query", text: "" },
        ],
        [
          { selector: "li", count: 6 },
          { selector: "#searches", text: "Searches run: 3" },
        ],
      ),
    ],
    solution: app(
      `import { useMemo, useState } from "react";\n\nconst NAMES = ["Asha", "Ravi", "Meena", "Kabir", "Ananya", "Arjun"];\nlet searches = 0;\n\nfunction findNames(query) {\n  searches += 1;\n  const wanted = query.trim().toLowerCase();\n  return NAMES.filter((name) => name.toLowerCase().includes(wanted));\n}\n\nexport default function App() {\n  const [query, setQuery] = useState("");\n  const [clicks, setClicks] = useState(0);\n  const matches = useMemo(() => findNames(query), [query]);\n\n  return (\n    <main>\n      <input id="query" value={query} onChange={(event) => setQuery(event.target.value)} />\n      <button id="bump" onClick={() => setClicks(clicks + 1)}>\n        Clicked {clicks}\n      </button>\n      <p id="searches">Searches run: {searches}</p>\n      <ul>\n        {matches.map((name) => (\n          <li key={name}>{name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "An empty dependency list, so the list never changes when the text does",
      "Leaving query out of the dependencies, which keeps an old answer",
      "Wrapping the whole App in useMemo instead of the search",
    ],
  },
  "react-7-hard": {
    hiddenChecks: [
      scenario(
        "Removing two items in a row works, and the last one stays undisturbed",
        [{ click: "li:nth-of-type(2) .remove" }, { click: "li:nth-of-type(1) .remove" }],
        [
          { selector: "li", count: 1 },
          { selector: "li .label", text: "Milk (drawn 1x)" },
        ],
      ),
      scenario(
        "Typing after a removal draws no row",
        [{ click: "li:nth-of-type(1) .remove" }, { type: "#note", text: "more" }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1) .label", text: "Biscuits (drawn 1x)" },
          { selector: "li:nth-of-type(2) .label", text: "Milk (drawn 1x)" },
        ],
      ),
      scenario(
        "Removing everything leaves an empty list",
        [
          { click: "li:nth-of-type(1) .remove" },
          { click: "li:nth-of-type(1) .remove" },
          { click: "li:nth-of-type(1) .remove" },
        ],
        [{ selector: "li", exists: false }],
      ),
    ],
    solution: app(
      `import { memo, useCallback, useRef, useState } from "react";\n\nconst Row = memo(function Row({ item, onRemove }) {\n  const renders = useRef(0);\n  renders.current += 1;\n  return (\n    <li>\n      <span className="label">\n        {item.name} (drawn {renders.current}x)\n      </span>\n      <button className="remove" onClick={() => onRemove(item.id)}>\n        Remove\n      </button>\n    </li>\n  );\n});\n\nexport default function App() {\n  const [items, setItems] = useState([\n    { id: 1, name: "Tea" },\n    { id: 2, name: "Biscuits" },\n    { id: 3, name: "Milk" },\n  ]);\n  const [note, setNote] = useState("");\n\n  const remove = useCallback((id) => {\n    setItems((current) => current.filter((item) => item.id !== id));\n  }, []);\n\n  return (\n    <main>\n      <input id="note" value={note} onChange={(event) => setNote(event.target.value)} />\n      <ul>\n        {items.map((item) => (\n          <Row key={item.id} item={item} onRemove={remove} />\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "memo on Row but remove is a new function every render",
      "useCallback with [items] as dependencies, so every removal makes a new function",
      "Using the index as the key",
    ],
  },

  /* ------------------------------------------------------------------ Module 8: testing components */
  "react-8-easy": {
    hiddenChecks: [
      scenario("The old div button is gone", [], [{ selector: ".btn", exists: false }]),
      scenario(
        "Spaces around the name are left out",
        [{ type: "#name", text: "  Ravi " }, { submit: "#join-form" }],
        [{ selector: '[role="status"]', text: "Welcome, Ravi!" }],
      ),
      scenario(
        "An empty name welcomes nobody",
        [{ type: "#email", text: "a@b.co" }, { submit: "#join-form" }],
        [{ selector: '[role="status"]', exists: false }],
      ),
      scenario(
        "Each label is next to its own input",
        [],
        [
          { selector: "label", count: 2 },
          { selector: 'label[for="name"]', text: "Name" },
          { selector: 'label[for="email"]', text: "Email" },
        ],
      ),
    ],
    solution: app(
      `import { useState } from "react";\n\nexport default function App() {\n  const [name, setName] = useState("");\n  const [email, setEmail] = useState("");\n  const [welcome, setWelcome] = useState("");\n\n  function join(event) {\n    event.preventDefault();\n    if (name.trim()) setWelcome("Welcome, " + name.trim() + "!");\n  }\n\n  return (\n    <main>\n      <form id="join-form" onSubmit={join}>\n        <label htmlFor="name">Name</label>\n        <input id="name" value={name} onChange={(e) => setName(e.target.value)} />\n        <label htmlFor="email">Email</label>\n        <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />\n        <button type="submit">Join</button>\n      </form>\n      {welcome && <p role="status">{welcome}</p>}\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "A label whose htmlFor does not match the input's id",
      "A placeholder instead of a label",
      "Leaving the div, so there is no real button",
    ],
  },
  "react-8-medium": {
    hiddenChecks: [
      scenario(
        "The input is not invalid to begin with",
        [],
        [
          { selector: "#email", attr: ["aria-invalid", "false"] },
          { selector: '[role="alert"]', exists: false },
          { selector: '[role="status"]', exists: false },
        ],
      ),
      scenarioWith(
        "A good email after a bad one clears the message and the flag",
        [
          { type: "#email", text: "nope" },
          { submit: "#subscribe" },
          { type: "#email", text: "asha@example.com" },
          { submit: "#subscribe" },
          { expect: [{ selector: "#send", text: "Saving..." }] },
          { respond: true },
        ],
        [
          { selector: '[role="alert"]', exists: false },
          { selector: "#email", attr: ["aria-invalid", "false"] },
          { selector: '[role="status"]', text: "Subscribed!" },
        ],
        {
          api: { "POST /api/subscribe": { status: 201, body: { ok: true } } },
          sent: [{ method: "POST", url: "/api/subscribe", body: { email: "asha@example.com" } }],
        },
      ),
      scenarioWith(
        "Nothing is sent for a bad email",
        [{ type: "#email", text: "asha.example.com" }, { submit: "#subscribe" }, { respond: true }],
        [
          { selector: '[role="alert"]', text: "Enter a valid email" },
          { selector: '[role="status"]', exists: false },
          { selector: "#send", text: "Subscribe" },
        ],
        { api: { "POST /api/subscribe": { status: 201, body: { ok: true } } } },
      ),
      scenarioWith(
        "A network failure is told to the person too",
        [{ type: "#email", text: "asha@example.com" }, { submit: "#subscribe" }, { respond: true }],
        [
          { selector: '[role="alert"]', text: "Could not subscribe, try again" },
          { selector: "#send", disabled: false },
        ],
        { api: { "POST /api/subscribe": { error: true } } },
      ),
    ],
    solution: app(
      `import { useState } from "react";\n\nexport default function App() {\n  const [email, setEmail] = useState("");\n  const [error, setError] = useState("");\n  const [status, setStatus] = useState("idle");\n\n  function submit(event) {\n    event.preventDefault();\n    setError("");\n    setStatus("idle");\n    if (!email.includes("@")) {\n      setError("Enter a valid email");\n      return;\n    }\n    setStatus("saving");\n    fetch("/api/subscribe", {\n      method: "POST",\n      headers: { "Content-Type": "application/json" },\n      body: JSON.stringify({ email }),\n    })\n      .then((response) => setStatus(response.ok ? "done" : "failed"))\n      .catch(() => setStatus("failed"));\n  }\n\n  return (\n    <main>\n      <form id="subscribe" onSubmit={submit}>\n        <label htmlFor="email">Email</label>\n        <input\n          id="email"\n          value={email}\n          aria-invalid={Boolean(error)}\n          onChange={(event) => setEmail(event.target.value)}\n        />\n        <button id="send" type="submit" disabled={status === "saving"}>\n          {status === "saving" ? "Saving..." : "Subscribe"}\n        </button>\n      </form>\n      {error && <p role="alert">{error}</p>}\n      {status === "done" && <p role="status">Subscribed!</p>}\n      {status === "failed" && <p role="alert">Could not subscribe, try again</p>}\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Showing the message with no role, so a test or screen reader cannot find it",
      "Sending the request even when the email is wrong",
      "Leaving the old message on the page when a new attempt starts",
    ],
  },
  "react-8-hard": {
    hiddenChecks: [
      scenario(
        "An empty cart says so",
        [],
        [
          { selector: "#empty", text: "Your cart is empty" },
          { selector: "#total", text: "Total: ₹0" },
          { selector: ".line", exists: false },
        ],
      ),
      scenario(
        "The empty message goes away when something is added",
        [{ click: "#products li:nth-of-type(3) .add" }],
        [
          { selector: "#empty", exists: false },
          { selector: ".line .name", text: "Milk × 1" },
          { selector: "#total", text: "Total: ₹25" },
        ],
      ),
      scenario(
        "Removing everything brings the empty message back",
        [
          { click: "#products li:nth-of-type(1) .add" },
          { click: "#products li:nth-of-type(2) .add" },
          { click: "#cart li:nth-of-type(1) .remove" },
          { click: "#cart li:nth-of-type(1) .remove" },
        ],
        [
          { selector: ".line", exists: false },
          { selector: "#empty", text: "Your cart is empty" },
          { selector: "#total", text: "Total: ₹0" },
        ],
      ),
      scenario(
        "Totals add up across several products and amounts",
        [
          { click: "#products li:nth-of-type(1) .add" },
          { click: "#products li:nth-of-type(3) .add" },
          { click: "#products li:nth-of-type(1) .add" },
          { click: "#products li:nth-of-type(2) .add" },
        ],
        [
          { selector: ".line", count: 3 },
          { selector: "#cart li:nth-of-type(1) .name", text: "Tea × 2" },
          { selector: "#cart li:nth-of-type(2) .name", text: "Milk × 1" },
          { selector: "#cart li:nth-of-type(3) .name", text: "Biscuits × 1" },
          { selector: "#total", text: "Total: ₹105" },
        ],
      ),
      scenario(
        "Removing from the middle takes away the right line",
        [
          { click: "#products li:nth-of-type(1) .add" },
          { click: "#products li:nth-of-type(2) .add" },
          { click: "#products li:nth-of-type(3) .add" },
          { click: "#cart li:nth-of-type(2) .remove" },
        ],
        [
          { selector: ".line", count: 2 },
          { selector: "#cart li:nth-of-type(1) .name", text: "Tea × 1" },
          { selector: "#cart li:nth-of-type(2) .name", text: "Milk × 1" },
          { selector: "#total", text: "Total: ₹55" },
        ],
      ),
      scenario(
        "A product can be added again after its line is gone",
        [
          { click: "#products li:nth-of-type(1) .add" },
          { click: "#cart li:nth-of-type(1) .remove" },
          { click: "#products li:nth-of-type(1) .add" },
        ],
        [
          { selector: ".line", count: 1 },
          { selector: ".line .name", text: "Tea × 1" },
          { selector: "#total", text: "Total: ₹30" },
        ],
      ),
    ],
    solution: app(
      `import { useState } from "react";\n\nconst PRODUCTS = [\n  { id: "tea", name: "Tea", price: 30 },\n  { id: "biscuits", name: "Biscuits", price: 20 },\n  { id: "milk", name: "Milk", price: 25 },\n];\n\nexport default function App() {\n  const [cart, setCart] = useState([]);\n  const total = cart.reduce((sum, line) => sum + line.price * line.qty, 0);\n\n  function add(product) {\n    setCart((current) => {\n      if (current.some((line) => line.id === product.id)) {\n        return current.map((line) => (line.id === product.id ? { ...line, qty: line.qty + 1 } : line));\n      }\n      return [...current, { id: product.id, name: product.name, price: product.price, qty: 1 }];\n    });\n  }\n\n  function remove(id) {\n    setCart((current) =>\n      current.map((line) => (line.id === id ? { ...line, qty: line.qty - 1 } : line)).filter((line) => line.qty > 0),\n    );\n  }\n\n  return (\n    <main>\n      <ul id="products">\n        {PRODUCTS.map((product) => (\n          <li key={product.id}>\n            {product.name} ₹{product.price}\n            <button className="add" onClick={() => add(product)}>\n              Add\n            </button>\n          </li>\n        ))}\n      </ul>\n      {cart.length === 0 && <p id="empty">Your cart is empty</p>}\n      <ul id="cart">\n        {cart.map((line) => (\n          <li key={line.id} className="line">\n            <span className="name">\n              {line.name} × {line.qty}\n            </span>\n            <button className="remove" onClick={() => remove(line.id)}>\n              Remove\n            </button>\n          </li>\n        ))}\n      </ul>\n      <p id="total">Total: ₹{total}</p>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Changing the cart in place with push, so React does not draw",
      "Keeping the total in its own state, which falls out of step with the cart",
      "Making a second line for the same product instead of adding one to its quantity",
      "Removing the whole line instead of one",
    ],
  },

  /* ------------------------------------------------------------------ Module 9: a complete project */
  "react-9-easy": {
    hiddenChecks: [
      scenarioWith(
        "Network failure is an error too",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load students" },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/students": { error: true } } },
      ),
      scenarioWith(
        "Changing the address loads again, and shows Loading in between",
        [
          { respond: true },
          { click: "#show-teachers" },
          {
            expect: [
              { selector: "#status", text: "Loading..." },
              { selector: "li", exists: false },
            ],
          },
          { respond: true },
        ],
        [
          { selector: "#status", exists: false },
          { selector: "li", count: 1 },
          { selector: "li", text: "Mr Rao" },
        ],
        {
          api: {
            "GET /api/students": { body: [{ id: 1, name: "Asha" }] },
            "GET /api/teachers": { body: [{ id: 9, name: "Mr Rao" }] },
          },
        },
      ),
      scenarioWith(
        "An error clears when the next address loads well",
        [{ respond: true }, { click: "#show-teachers" }, { respond: true }],
        [
          { selector: "#error", exists: false },
          { selector: "li", text: "Mr Rao" },
        ],
        {
          api: {
            "GET /api/students": { status: 500, body: {} },
            "GET /api/teachers": { body: [{ id: 9, name: "Mr Rao" }] },
          },
        },
      ),
    ],
    solution: app(
      `import { useEffect, useState } from "react";\n\nfunction useFetch(url) {\n  const [state, setState] = useState({ data: null, error: null, loading: true });\n\n  useEffect(() => {\n    setState({ data: null, error: null, loading: true });\n    fetch(url)\n      .then((response) => {\n        if (!response.ok) throw new Error("Request failed");\n        return response.json();\n      })\n      .then((data) => setState({ data, error: null, loading: false }))\n      .catch((problem) => setState({ data: null, error: problem.message, loading: false }));\n  }, [url]);\n\n  return state;\n}\n\nexport default function App() {\n  const [kind, setKind] = useState("students");\n  const { data, error, loading } = useFetch("/api/" + kind);\n\n  return (\n    <main>\n      <button id="show-students" onClick={() => setKind("students")}>\n        Students\n      </button>\n      <button id="show-teachers" onClick={() => setKind("teachers")}>\n        Teachers\n      </button>\n      {loading && <p id="status">Loading...</p>}\n      {error && <p id="error">Could not load {kind}</p>}\n      {data && (\n        <ul>\n          {data.map((person) => (\n            <li key={person.id}>{person.name}</li>\n          ))}\n        </ul>\n      )}\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Leaving url out of the effect's dependencies, so a new address is never loaded",
      "Not checking response.ok, so an error page is treated as data",
      "Not setting loading back to true when the address changes",
    ],
  },
  "react-9-medium": {
    hiddenChecks: [
      scenario(
        "A blank text adds nothing",
        [{ type: "#text", text: "   " }, { submit: "#add" }],
        [
          { selector: ".task", exists: false },
          { selector: "#left", text: "0 left" },
        ],
      ),
      scenario(
        "Ticking twice puts a task back to open",
        [
          { type: "#text", text: "Wash clothes" },
          { submit: "#add" },
          { click: ".task input" },
          { click: ".task input" },
        ],
        [
          { selector: ".task input", checked: false },
          { selector: "#left", text: "1 left" },
        ],
      ),
      scenario(
        "Remove takes out only that task",
        [
          { type: "#text", text: "A" },
          { submit: "#add" },
          { type: "#text", text: "B" },
          { submit: "#add" },
          { type: "#text", text: "C" },
          { submit: "#add" },
          { click: ".task:nth-of-type(2) .remove" },
        ],
        [
          { selector: ".task", count: 2 },
          { selector: ".task:nth-of-type(1) .text", text: "A" },
          { selector: ".task:nth-of-type(2) .text", text: "C" },
          { selector: "#left", text: "2 left" },
        ],
      ),
      scenario(
        "Clear done removes every done task, and keeps the rest in order",
        [
          { type: "#text", text: "A" },
          { submit: "#add" },
          { type: "#text", text: "B" },
          { submit: "#add" },
          { type: "#text", text: "C" },
          { submit: "#add" },
          { click: ".task:nth-of-type(1) input" },
          { click: ".task:nth-of-type(3) input" },
          { click: "#clear" },
        ],
        [
          { selector: ".task", count: 1 },
          { selector: ".task .text", text: "B" },
          { selector: "#left", text: "1 left" },
        ],
      ),
      scenario(
        "Clear done with nothing done changes nothing",
        [{ type: "#text", text: "A" }, { submit: "#add" }, { click: "#clear" }],
        [{ selector: ".task", count: 1 }],
      ),
    ],
    solution: app(
      `import { useReducer, useRef, useState } from "react";\n\nfunction reducer(state, action) {\n  switch (action.type) {\n    case "add":\n      return [...state, { id: action.id, text: action.text, done: false }];\n    case "toggle":\n      return state.map((task) => (task.id === action.id ? { ...task, done: !task.done } : task));\n    case "remove":\n      return state.filter((task) => task.id !== action.id);\n    case "clear-done":\n      return state.filter((task) => !task.done);\n    default:\n      return state;\n  }\n}\n\nexport default function App() {\n  const [tasks, dispatch] = useReducer(reducer, []);\n  const [text, setText] = useState("");\n  const nextId = useRef(1);\n  const left = tasks.filter((task) => !task.done).length;\n\n  function submit(event) {\n    event.preventDefault();\n    const trimmed = text.trim();\n    if (!trimmed) return;\n    dispatch({ type: "add", id: nextId.current, text: trimmed });\n    nextId.current += 1;\n    setText("");\n  }\n\n  return (\n    <main>\n      <form id="add" onSubmit={submit}>\n        <input id="text" value={text} onChange={(e) => setText(e.target.value)} />\n        <button type="submit">Add</button>\n      </form>\n      <ul>\n        {tasks.map((task) => (\n          <li key={task.id} className="task">\n            <input\n              type="checkbox"\n              checked={task.done}\n              onChange={() => dispatch({ type: "toggle", id: task.id })}\n            />\n            <span className="text">{task.text}</span>\n            <button className="remove" onClick={() => dispatch({ type: "remove", id: task.id })}>\n              Remove\n            </button>\n          </li>\n        ))}\n      </ul>\n      <p id="left">{left} left</p>\n      <button id="clear" onClick={() => dispatch({ type: "clear-done" })}>\n        Clear done\n      </button>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Changing the old state in the reducer (state.push, task.done = !task.done)",
      "Forgetting the default case, so an unknown action returns undefined",
      "Keeping the left count in its own state instead of working it out",
    ],
  },
  "react-9-hard": {
    hiddenChecks: [
      scenarioWith(
        "An empty list says so",
        [{ respond: true }],
        [
          { selector: "#empty", text: "Nothing to do yet" },
          { selector: ".task", exists: false },
          { selector: "#open", text: "0 open" },
        ],
        { api: { "GET /api/tasks": { body: [] } } },
      ),
      scenarioWith(
        "A failed load says so",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load tasks" },
          { selector: "#status", exists: false },
          { selector: "#empty", exists: false },
        ],
        { api: { "GET /api/tasks": { status: 500, body: {} } } },
      ),
      scenarioWith(
        "A blank task sends nothing and adds nothing",
        [{ respond: true }, { type: "#text", text: "   " }, { submit: "#add" }],
        [
          { selector: ".task", count: 2 },
          { selector: "#save", disabled: false },
        ],
        { api: { "GET /api/tasks": { body: TASKS } } },
      ),
      scenarioWith(
        "A failed save keeps the text, adds nothing and says so",
        [
          { respond: true },
          { type: "#text", text: "Revise" },
          { submit: "#add" },
          { respond: true },
        ],
        [
          { selector: "#save-error", text: "Could not save" },
          { selector: "#text", value: "Revise" },
          { selector: ".task", count: 2 },
          { selector: "#save", disabled: false },
          { selector: "#save", text: "Add task" },
        ],
        {
          api: {
            "GET /api/tasks": { body: TASKS },
            "POST /api/tasks": { status: 500, body: {} },
          },
        },
      ),
      scenarioWith(
        "The text is trimmed before it is sent",
        [
          { respond: true },
          { type: "#text", text: "  Revise  " },
          { submit: "#add" },
          { respond: true },
        ],
        [{ selector: ".task:nth-of-type(3) .text", text: "Revise" }],
        {
          api: {
            "GET /api/tasks": { body: TASKS },
            "POST /api/tasks": { status: 201, body: { id: 3, text: "Revise", done: false } },
          },
          sent: [{ method: "POST", url: "/api/tasks", body: { text: "Revise" } }],
        },
      ),
      scenarioWith(
        "Un-ticking a done task sends done false",
        [{ respond: true }, { click: ".task:nth-of-type(1) input" }, { respond: true }],
        [
          { selector: ".task:nth-of-type(1) input", checked: false },
          { selector: "#open", text: "2 open" },
        ],
        {
          api: {
            "GET /api/tasks": { body: TASKS },
            "PATCH /api/tasks/1": { body: { id: 1, text: "Read", done: false } },
          },
          sent: [{ method: "PATCH", url: "/api/tasks/1", body: { done: false } }],
        },
      ),
      scenarioWith(
        "The Done filter lists only done tasks, and All brings the rest back",
        [
          { respond: true },
          { click: "#show-done" },
          {
            expect: [
              { selector: ".task", count: 1 },
              { selector: ".task .text", text: "Read" },
              { selector: "#show-done", attr: ["aria-pressed", "true"] },
              { selector: "#show-open", attr: ["aria-pressed", "false"] },
              { selector: "#open", text: "1 open" },
            ],
          },
          { click: "#show-all" },
        ],
        [
          { selector: ".task", count: 2 },
          { selector: "#show-all", attr: ["aria-pressed", "true"] },
          { selector: "#show-done", attr: ["aria-pressed", "false"] },
        ],
        { api: { "GET /api/tasks": { body: TASKS } } },
      ),
      scenarioWith(
        "It starts on All",
        [{ respond: true }],
        [
          { selector: "#show-all", attr: ["aria-pressed", "true"] },
          { selector: "#show-open", attr: ["aria-pressed", "false"] },
          { selector: "#show-done", attr: ["aria-pressed", "false"] },
          { selector: ".task", count: 2 },
        ],
        { api: { "GET /api/tasks": { body: TASKS } } },
      ),
      scenarioWith(
        "A task added while the Open filter is on is listed, and the count stays about all tasks",
        [
          { respond: true },
          { click: "#show-open" },
          { type: "#text", text: "Revise" },
          { submit: "#add" },
          { respond: true },
        ],
        [
          { selector: ".task", count: 2 },
          { selector: ".task:nth-of-type(2) .text", text: "Revise" },
          { selector: "#open", text: "2 open" },
        ],
        {
          api: {
            "GET /api/tasks": { body: TASKS },
            "POST /api/tasks": { status: 201, body: { id: 3, text: "Revise", done: false } },
          },
        },
      ),
    ],
    solution: app(
      `import { useEffect, useReducer, useState } from "react";\n\nfunction reducer(state, action) {\n  switch (action.type) {\n    case "loaded":\n      return { ...state, status: "ready", tasks: action.tasks };\n    case "failed":\n      return { ...state, status: "failed" };\n    case "added":\n      return { ...state, tasks: [...state.tasks, action.task] };\n    case "replaced":\n      return {\n        ...state,\n        tasks: state.tasks.map((task) => (task.id === action.task.id ? action.task : task)),\n      };\n    default:\n      return state;\n  }\n}\n\nfunction send(method, url, body) {\n  return fetch(url, {\n    method,\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify(body),\n  }).then((response) => {\n    if (!response.ok) throw new Error("Request failed");\n    return response.json();\n  });\n}\n\nexport default function App() {\n  const [state, dispatch] = useReducer(reducer, { status: "loading", tasks: [] });\n  const [filter, setFilter] = useState("all");\n  const [text, setText] = useState("");\n  const [saving, setSaving] = useState(false);\n  const [saveFailed, setSaveFailed] = useState(false);\n\n  useEffect(() => {\n    fetch("/api/tasks")\n      .then((response) => {\n        if (!response.ok) throw new Error("Request failed");\n        return response.json();\n      })\n      .then((tasks) => dispatch({ type: "loaded", tasks }))\n      .catch(() => dispatch({ type: "failed" }));\n  }, []);\n\n  function add(event) {\n    event.preventDefault();\n    const trimmed = text.trim();\n    if (!trimmed) return;\n    setSaving(true);\n    setSaveFailed(false);\n    send("POST", "/api/tasks", { text: trimmed })\n      .then((task) => {\n        dispatch({ type: "added", task });\n        setText("");\n      })\n      .catch(() => setSaveFailed(true))\n      .then(() => setSaving(false));\n  }\n\n  function tick(task) {\n    send("PATCH", "/api/tasks/" + task.id, { done: !task.done })\n      .then((updated) => dispatch({ type: "replaced", task: updated }))\n      .catch(() => {});\n  }\n\n  const open = state.tasks.filter((task) => !task.done).length;\n  const shown = state.tasks.filter(\n    (task) => filter === "all" || (filter === "done" ? task.done : !task.done),\n  );\n  const filters = [\n    ["all", "All"],\n    ["open", "Open"],\n    ["done", "Done"],\n  ];\n\n  return (\n    <main>\n      <form id="add" onSubmit={add}>\n        <input id="text" value={text} onChange={(event) => setText(event.target.value)} />\n        <button id="save" type="submit" disabled={saving}>\n          {saving ? "Saving..." : "Add task"}\n        </button>\n      </form>\n      {saveFailed && <p id="save-error">Could not save</p>}\n      <div>\n        {filters.map(([key, label]) => (\n          <button\n            key={key}\n            id={"show-" + key}\n            aria-pressed={filter === key}\n            onClick={() => setFilter(key)}\n          >\n            {label}\n          </button>\n        ))}\n      </div>\n      <p id="open">{open} open</p>\n      {state.status === "loading" && <p id="status">Loading...</p>}\n      {state.status === "failed" && <p id="error">Could not load tasks</p>}\n      {state.status === "ready" && state.tasks.length === 0 && <p id="empty">Nothing to do yet</p>}\n      <ul>\n        {shown.map((task) => (\n          <li key={task.id} className="task">\n            <input type="checkbox" checked={task.done} onChange={() => tick(task)} />\n            <span className="text">{task.text}</span>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Guessing the new done value on the page without using the server's answer",
      "Counting only the visible tasks as open, so the count changes with the filter",
      "Adding the new task before the server has saved it",
      "Not trimming the text before sending it",
    ],
  },

  /* ------------------------------------------------------------------ Test questions */
  "react-at-1": {
    hiddenChecks: [
      scenario(
        "Many presses still draw the greeting once",
        [{ click: "#clicks" }, { click: "#clicks" }, { click: "#clicks" }, { click: "#clicks" }],
        [
          { selector: "#clicks", text: "Clicked 4" },
          { selector: "#greeting", text: "Hello, Asha (drawn 1x)" },
        ],
      ),
    ],
    solution: app(
      `import { memo, useRef, useState } from "react";\n\nconst Greeting = memo(function Greeting({ name }) {\n  const renders = useRef(0);\n  renders.current += 1;\n  return (\n    <p id="greeting">\n      Hello, {name} (drawn {renders.current}x)\n    </p>\n  );\n});\n\nexport default function App() {\n  const [clicks, setClicks] = useState(0);\n  return (\n    <main>\n      <Greeting name="Asha" />\n      <button id="clicks" onClick={() => setClicks(clicks + 1)}>\n        Clicked {clicks}\n      </button>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: ["Memoising the App instead of the Greeting"],
  },
  "react-at-2": {
    hiddenChecks: [
      scenario(
        "A tick follows its person",
        [{ click: "li:nth-of-type(2) input" }, { click: "#remove-first" }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1) .name", text: "Ravi" },
          { selector: "li:nth-of-type(1) input", checked: true },
          { selector: "li:nth-of-type(2) input", checked: false },
        ],
      ),
      scenario(
        "Removing every row works",
        [{ click: "#remove-first" }, { click: "#remove-first" }, { click: "#remove-first" }],
        [{ selector: "li", exists: false }],
      ),
    ],
    solution: app(
      `import { useState } from "react";\n\nfunction Person({ name }) {\n  const [ticked, setTicked] = useState(false);\n  return (\n    <li>\n      <input type="checkbox" checked={ticked} onChange={() => setTicked(!ticked)} />\n      <span className="name">{name}</span>\n    </li>\n  );\n}\n\nexport default function App() {\n  const [people, setPeople] = useState([\n    { id: 1, name: "Asha" },\n    { id: 2, name: "Ravi" },\n    { id: 3, name: "Meena" },\n  ]);\n  return (\n    <main>\n      <button id="remove-first" onClick={() => setPeople(people.slice(1))}>\n        Remove first\n      </button>\n      <ul>\n        {people.map((person) => (\n          <Person key={person.id} name={person.name} />\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: [
      "Using the position in the list as the key",
      "Using a random number as the key",
    ],
  },
  "react-at-3": {
    hiddenChecks: [
      scenario(
        "One press shows ten",
        [{ click: "#more" }],
        [
          { selector: "li", count: 10 },
          { selector: "#shown", text: "Showing 10 of 12" },
          { selector: "#more", exists: true },
          { selector: "li:nth-of-type(10)", text: "10" },
        ],
      ),
      scenario("The first item is 1", [], [{ selector: "li:nth-of-type(1)", text: "1" }]),
    ],
    solution: app(
      `import { useState } from "react";\n\nconst NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];\n\nexport default function App() {\n  const [shown, setShown] = useState(5);\n  return (\n    <main>\n      <ul>\n        {NUMBERS.slice(0, shown).map((n) => (\n          <li key={n}>{n}</li>\n        ))}\n      </ul>\n      <p id="shown">\n        Showing {Math.min(shown, NUMBERS.length)} of {NUMBERS.length}\n      </p>\n      {shown < NUMBERS.length && (\n        <button id="more" onClick={() => setShown((n) => n + 5)}>\n          Show more\n        </button>\n      )}\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: ["Saying Showing 15 of 12 at the end, by not stopping at the length"],
  },
  "react-at-4": {
    hiddenChecks: [
      scenario(
        "There is no thanks before submitting",
        [],
        [{ selector: '[role="status"]', exists: false }],
      ),
    ],
    solution: app(
      `import { useState } from "react";\n\nexport default function App() {\n  const [email, setEmail] = useState("");\n  const [done, setDone] = useState(false);\n  return (\n    <main>\n      <form\n        id="news"\n        onSubmit={(event) => {\n          event.preventDefault();\n          setDone(true);\n        }}\n      >\n        <label htmlFor="email">Email</label>\n        <input id="email" value={email} onChange={(event) => setEmail(event.target.value)} />\n        <button type="submit">Subscribe</button>\n      </form>\n      {done && <p role="status">Thanks, you are subscribed!</p>}\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: ["A placeholder in place of the label"],
  },
  "react-at-5": {
    hiddenChecks: [
      scenario(
        "Reset goes back to zero",
        [{ click: "#inc" }, { click: "#inc" }, { click: "#reset" }],
        [{ selector: "#value", text: "0" }],
      ),
      scenario(
        "It starts at zero and counts down from three",
        [{ click: "#inc" }, { click: "#inc" }, { click: "#inc" }, { click: "#dec" }],
        [{ selector: "#value", text: "2" }],
      ),
    ],
    solution: app(
      `import { useReducer } from "react";\n\nfunction reducer(count, action) {\n  switch (action) {\n    case "inc":\n      return count + 1;\n    case "dec":\n      return Math.max(0, count - 1);\n    case "reset":\n      return 0;\n    default:\n      return count;\n  }\n}\n\nexport default function App() {\n  const [count, dispatch] = useReducer(reducer, 0);\n  return (\n    <main>\n      <p id="value">{count}</p>\n      <button id="dec" onClick={() => dispatch("dec")}>\n        -\n      </button>\n      <button id="inc" onClick={() => dispatch("inc")}>\n        +\n      </button>\n      <button id="reset" onClick={() => dispatch("reset")}>\n        Reset\n      </button>\n    </main>\n  );\n}\n`,
    ),
    commonMistakes: ["Letting the count go to -1"],
  },
  "react-at-6": {
    hiddenChecks: [
      scenario(
        "Milk first keeps the order it was added",
        [{ click: "#add-milk" }, { click: "#add-tea" }, { click: "#add-milk" }],
        [
          { selector: "#badge", text: "Cart: 3" },
          { selector: "#lines li:nth-of-type(1)", text: "Milk × 2" },
          { selector: "#lines li:nth-of-type(2)", text: "Tea × 1" },
        ],
      ),
    ],
    solution: app(
      `import { createContext, useContext, useState } from "react";\n\nconst CartContext = createContext(null);\n\nfunction CartProvider({ children }) {\n  const [cart, setCart] = useState({});\n  const add = (name) => setCart((current) => ({ ...current, [name]: (current[name] || 0) + 1 }));\n  return <CartContext.Provider value={{ cart, add }}>{children}</CartContext.Provider>;\n}\n\nfunction useCart() {\n  return useContext(CartContext);\n}\n\nfunction Header() {\n  const { cart } = useCart();\n  const count = Object.values(cart).reduce((sum, n) => sum + n, 0);\n  return <p id="badge">Cart: {count}</p>;\n}\n\nfunction Shop() {\n  const { cart, add } = useCart();\n  return (\n    <section>\n      <button id="add-tea" onClick={() => add("Tea")}>\n        Add tea\n      </button>\n      <button id="add-milk" onClick={() => add("Milk")}>\n        Add milk\n      </button>\n      <ul id="lines">\n        {Object.entries(cart).map(([name, qty]) => (\n          <li key={name}>\n            {name} × {qty}\n          </li>\n        ))}\n      </ul>\n    </section>\n  );\n}\n\nexport default function App() {\n  return (\n    <CartProvider>\n      <main>\n        <Header />\n        <Shop />\n      </main>\n    </CartProvider>\n  );\n}\n`,
    ),
    commonMistakes: ["Each component still keeps its own copy of the cart"],
  },
};
