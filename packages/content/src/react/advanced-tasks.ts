import type { Task } from "@witness/shared";
import { p, scenario, scenarioWith } from "../helpers.js";

const app = (code: string) => ({ "App.jsx": code });

/** React Advanced: performance, testing components, and a complete project. */
export const reactAdvancedTasks: Task[] = [
  /* ------------------------------------------------------------------ Module 7: performance */
  {
    id: "react-7-easy",
    moduleId: "react-7",
    difficulty: "easy",
    title: "Rows that do not repeat themselves",
    language: "react",
    statement: [
      p(
        "Each `Row` counts how many times it is drawn and shows it: `Asha (drawn 1x)`. Right now every key you type in the note box draws both rows again, so the counts climb.",
      ),
      p(
        'Change the app so that typing in `<input id="note">` does **not** draw the rows again: after typing, both rows still say `drawn 1x`. The box must keep working, and you must not remove the counter.',
      ),
    ],
    examples: [
      { input: "Before typing", output: "Asha (drawn 1x)" },
      { input: "After typing hello", output: "Asha (drawn 1x), still" },
    ],
    starter: app(
      `import { useRef, useState } from "react";\n\nfunction Row({ name }) {\n  const renders = useRef(0);\n  renders.current += 1;\n  return (\n    <li>\n      {name} (drawn {renders.current}x)\n    </li>\n  );\n}\n\nexport default function App() {\n  const [note, setNote] = useState("");\n  return (\n    <main>\n      <input id="note" value={note} onChange={(event) => setNote(event.target.value)} />\n      <ul>\n        <Row name="Asha" />\n        <Row name="Ravi" />\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "Both rows start drawn once",
        [],
        [
          { selector: "li:nth-of-type(1)", text: "Asha (drawn 1x)" },
          { selector: "li:nth-of-type(2)", text: "Ravi (drawn 1x)" },
        ],
      ),
      scenario(
        "Typing in the note does not draw the rows again",
        [{ type: "#note", text: "hello" }],
        [
          { selector: "#note", value: "hello" },
          { selector: "li:nth-of-type(1)", text: "Asha (drawn 1x)" },
          { selector: "li:nth-of-type(2)", text: "Ravi (drawn 1x)" },
        ],
      ),
    ],
    hints: [
      "A child draws again whenever its parent does. React can skip that if the child's props have not changed.",
      "Wrap the Row component in memo, which you import from react.",
      'Write const Row = memo(function Row({ name }) { ... }) with the same body, and add memo to the import: import { memo, useRef, useState } from "react".',
    ],
    flowchartRequired: false,
  },
  {
    id: "react-7-medium",
    moduleId: "react-7",
    difficulty: "medium",
    title: "A search that does not repeat itself",
    language: "react",
    statement: [
      p(
        'The name search runs every time the page draws: even when you press `<button id="bump">`, which has nothing to do with it. `<p id="searches">` shows how many times it ran, and it climbs on every click.',
      ),
      p(
        'Make the search run **only** when the text in `<input id="query">` changes. Pressing the button must leave the count where it was. The list of matching names, and the button\'s own count, keep working as they do now.',
      ),
    ],
    examples: [
      { input: "Page opens", output: "Searches run: 1" },
      { input: "Press the button three times", output: "Searches run: 1, still" },
    ],
    starter: app(
      `import { useState } from "react";\n\nconst NAMES = ["Asha", "Ravi", "Meena", "Kabir", "Ananya", "Arjun"];\nlet searches = 0;\n\nfunction findNames(query) {\n  searches += 1;\n  const wanted = query.trim().toLowerCase();\n  return NAMES.filter((name) => name.toLowerCase().includes(wanted));\n}\n\nexport default function App() {\n  const [query, setQuery] = useState("");\n  const [clicks, setClicks] = useState(0);\n  const matches = findNames(query);\n\n  return (\n    <main>\n      <input id="query" value={query} onChange={(event) => setQuery(event.target.value)} />\n      <button id="bump" onClick={() => setClicks(clicks + 1)}>\n        Clicked {clicks}\n      </button>\n      <p id="searches">Searches run: {searches}</p>\n      <ul>\n        {matches.map((name) => (\n          <li key={name}>{name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "One search when the page opens",
        [],
        [
          { selector: "#searches", text: "Searches run: 1" },
          { selector: "li", count: 6 },
        ],
      ),
      scenario(
        "Pressing the button does not search again",
        [{ click: "#bump" }, { click: "#bump" }, { click: "#bump" }],
        [
          { selector: "#bump", text: "Clicked 3" },
          { selector: "#searches", text: "Searches run: 1" },
        ],
      ),
      scenario(
        "Typing searches once, and finds the names",
        [{ type: "#query", text: "r" }],
        [
          { selector: "#searches", text: "Searches run: 2" },
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(1)", text: "Ravi" },
        ],
      ),
    ],
    hints: [
      "The search is work with a known input: the text. It only needs to run again when the text changes.",
      "useMemo remembers the result of a function until something in its dependency list changes.",
      "Write const matches = useMemo(() => findNames(query), [query]); and import useMemo from react.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-7-hard",
    moduleId: "react-7",
    difficulty: "hard",
    title: "Remove one, redraw none of the others",
    language: "react",
    statement: [
      p(
        'A shopping list shows each `Row` with how many times it was drawn, like `Tea (drawn 1x)`. Each row has a `Remove` button. Today, typing in `<input id="note">` or removing one item draws **every** row again.',
      ),
      p(
        "Fix both. Typing in the note box must draw no row. Removing an item must draw **none** of the rows that are left: they keep saying `drawn 1x`. Removing must still work, even for two items one after the other.",
      ),
      p(
        "Keep the `Row` markup: a `span.label` with the text and a `button.remove`. Do not remove the counter.",
      ),
    ],
    examples: [
      {
        input: "Remove Biscuits from Tea, Biscuits, Milk",
        output: "Tea (drawn 1x), Milk (drawn 1x)",
      },
    ],
    starter: app(
      `import { useRef, useState } from "react";\n\nfunction Row({ item, onRemove }) {\n  const renders = useRef(0);\n  renders.current += 1;\n  return (\n    <li>\n      <span className="label">\n        {item.name} (drawn {renders.current}x)\n      </span>\n      <button className="remove" onClick={() => onRemove(item.id)}>\n        Remove\n      </button>\n    </li>\n  );\n}\n\nexport default function App() {\n  const [items, setItems] = useState([\n    { id: 1, name: "Tea" },\n    { id: 2, name: "Biscuits" },\n    { id: 3, name: "Milk" },\n  ]);\n  const [note, setNote] = useState("");\n\n  function remove(id) {\n    setItems(items.filter((item) => item.id !== id));\n  }\n\n  return (\n    <main>\n      <input id="note" value={note} onChange={(event) => setNote(event.target.value)} />\n      <ul>\n        {items.map((item) => (\n          <Row key={item.id} item={item} onRemove={remove} />\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "Typing in the note draws no row",
        [{ type: "#note", text: "milk" }],
        [
          { selector: "li:nth-of-type(1) .label", text: "Tea (drawn 1x)" },
          { selector: "li:nth-of-type(3) .label", text: "Milk (drawn 1x)" },
        ],
      ),
      scenario(
        "Removing one item leaves the others undisturbed",
        [{ click: "li:nth-of-type(2) .remove" }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1) .label", text: "Tea (drawn 1x)" },
          { selector: "li:nth-of-type(2) .label", text: "Milk (drawn 1x)" },
        ],
      ),
    ],
    hints: [
      "Two things make a row draw again: it is not memoised, and the remove function is a new function every time App draws.",
      "Wrap Row in memo, and wrap remove in useCallback so Row receives the same function each time.",
      "Write remove with the function form of setItems, so it never needs the current items: const remove = useCallback((id) => setItems((current) => current.filter((item) => item.id !== id)), []). Then const Row = memo(function Row(...) { ... }).",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Module 8: testing components */
  {
    id: "react-8-easy",
    moduleId: "react-8",
    difficulty: "easy",
    title: "Inputs a person can find",
    language: "react",
    statement: [
      p(
        'This join form works for a mouse, but a test (and a screen reader) cannot find anything in it: the inputs have only a placeholder, and the "button" is a `div`.',
      ),
      p(
        'Fix it. Give `<input id="name">` a `<label htmlFor="name">Name</label>`, and `<input id="email">` a `<label htmlFor="email">Email</label>`. Make the join control a real `<button type="submit">Join</button>`.',
      ),
      p(
        'Submitting the form (`#join-form`) with a name shows `<p role="status">Welcome, NAME!</p>`. With an empty name, nothing is shown.',
      ),
    ],
    examples: [{ input: "Name Asha, press Join", output: "Welcome, Asha!" }],
    starter: app(
      `import { useState } from "react";\n\nexport default function App() {\n  const [name, setName] = useState("");\n  const [email, setEmail] = useState("");\n  const [welcome, setWelcome] = useState("");\n\n  function join(event) {\n    if (event) event.preventDefault();\n    if (name.trim()) setWelcome("Welcome, " + name.trim() + "!");\n  }\n\n  return (\n    <main>\n      <form id="join-form" onSubmit={join}>\n        <input id="name" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />\n        <input id="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />\n        <div className="btn" onClick={join}>\n          Join\n        </div>\n      </form>\n      {welcome && <p>{welcome}</p>}\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "The name input has a label",
        [],
        [
          { selector: 'label[for="name"]', text: "Name" },
          { selector: "input#name", exists: true },
        ],
      ),
      scenario(
        "The email input has a label",
        [],
        [
          { selector: 'label[for="email"]', text: "Email" },
          { selector: "input#email", exists: true },
        ],
      ),
      scenario(
        "Joining is a real button",
        [],
        [{ selector: 'button[type="submit"]', text: "Join" }],
      ),
      scenario(
        "Submitting welcomes the name",
        [{ type: "#name", text: "Asha" }, { submit: "#join-form" }],
        [{ selector: '[role="status"]', text: "Welcome, Asha!" }],
      ),
    ],
    hints: [
      "A label is joined to an input when the label's htmlFor matches the input's id.",
      "Replace the div with a button of type submit. A submit button needs no onClick: the form's onSubmit already runs.",
      'Add <label htmlFor="name">Name</label> before the name input and <label htmlFor="email">Email</label> before the email input. Replace the div with <button type="submit">Join</button>. Show the welcome as <p role="status">{welcome}</p>.',
    ],
    flowchartRequired: false,
  },
  {
    id: "react-8-medium",
    moduleId: "react-8",
    difficulty: "medium",
    title: "Say what happened",
    language: "react",
    statement: [
      p(
        'Build a subscribe form: `<form id="subscribe">` with a label `Email` joined to `<input id="email">`, and `<button id="send" type="submit">Subscribe</button>`.',
      ),
      p(
        'On submit, an email without an `@` shows `<p role="alert">Enter a valid email</p>`, and the input gets `aria-invalid="true"`. Nothing is sent.',
      ),
      p(
        'A good email sends `POST /api/subscribe` with `{ "email": "..." }`. While the request is on its way the button is disabled and says `Saving...`. When it works, show `<p role="status">Subscribed!</p>`. When the server answers with an error, show `<p role="alert">Could not subscribe, try again</p>`, and the button goes back to `Subscribe`.',
      ),
      p(
        'The input says `aria-invalid="false"` whenever its text is fine, and any old message goes away when a new attempt starts.',
      ),
    ],
    examples: [
      { input: "nope, submit", output: "Enter a valid email" },
      { input: "asha@example.com, submit", output: "Saving..., then Subscribed!" },
    ],
    starter: app(
      `export default function App() {\n  return (\n    <main>\n      <form id="subscribe">\n        <input id="email" />\n        <button id="send" type="submit">\n          Subscribe\n        </button>\n      </form>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario("The input has a label", [], [{ selector: 'label[for="email"]', text: "Email" }]),
      scenario(
        "A bad email is called out",
        [{ type: "#email", text: "nope" }, { submit: "#subscribe" }],
        [
          { selector: '[role="alert"]', text: "Enter a valid email" },
          { selector: "#email", attr: ["aria-invalid", "true"] },
          { selector: '[role="status"]', exists: false },
        ],
      ),
      scenarioWith(
        "A good email saves, and says so",
        [
          { type: "#email", text: "asha@example.com" },
          { submit: "#subscribe" },
          {
            expect: [
              { selector: "#send", disabled: true },
              { selector: "#send", text: "Saving..." },
            ],
          },
          { respond: true },
        ],
        [
          { selector: '[role="status"]', text: "Subscribed!" },
          { selector: '[role="alert"]', exists: false },
          { selector: "#send", disabled: false },
          { selector: "#send", text: "Subscribe" },
        ],
        {
          api: { "POST /api/subscribe": { status: 201, body: { ok: true } } },
          sent: [{ method: "POST", url: "/api/subscribe", body: { email: "asha@example.com" } }],
        },
      ),
      scenarioWith(
        "A server error is told to the person",
        [{ type: "#email", text: "asha@example.com" }, { submit: "#subscribe" }, { respond: true }],
        [
          { selector: '[role="alert"]', text: "Could not subscribe, try again" },
          { selector: '[role="status"]', exists: false },
          { selector: "#send", text: "Subscribe" },
        ],
        { api: { "POST /api/subscribe": { status: 500, body: {} } } },
      ),
    ],
    hints: [
      "Keep the email, a message, and a status (idle, saving, done, failed) in state. What is shown comes from those.",
      "Mark each message with its role: alert for a problem, status for good news. Set aria-invalid from whether the email was refused.",
      'In the submit handler: preventDefault, then if the email has no @, set the error and stop. Otherwise set status to saving, call fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }), and on response.ok set done, else failed (catch too).',
    ],
    flowchartRequired: false,
  },
  {
    id: "react-8-hard",
    moduleId: "react-8",
    difficulty: "hard",
    title: "Fix the cart",
    language: "react",
    statement: [
      p(
        "A customer reported that the cart is wrong. Here is what they did, and what should have happened. Reproduce each step, find the cause, and fix the component.",
      ),
      {
        type: "list",
        ordered: true,
        items: [
          "Add Tea. The cart shows `Tea × 1` and the total `Total: ₹30`.",
          "Add Tea again. There is still **one** line, now `Tea × 2`, and `Total: ₹60`.",
          "Add Biscuits (₹20). A second line `Biscuits × 1`, and `Total: ₹80`.",
          "Press Remove on Tea. It goes down by **one**: `Tea × 1` and `Total: ₹50`.",
          "Press Remove on Tea again. The line goes, and `Total: ₹20`.",
          'Remove Biscuits too. The cart shows `<p id="empty">Your cart is empty</p>` and `Total: ₹0`.',
        ],
      },
      p(
        "Keep the markup: each product `li` has a `button.add`, each cart line is `li.line` with a `span.name` (like `Tea × 2`) and a `button.remove`, and the total is `#total`.",
      ),
    ],
    examples: [{ input: "Add Tea twice, remove once", output: "Tea × 1, Total: ₹30" }],
    starter: app(
      `import { useState } from "react";\n\nconst PRODUCTS = [\n  { id: "tea", name: "Tea", price: 30 },\n  { id: "biscuits", name: "Biscuits", price: 20 },\n  { id: "milk", name: "Milk", price: 25 },\n];\n\nexport default function App() {\n  const [cart, setCart] = useState([]);\n  const [total, setTotal] = useState(0);\n\n  function add(product) {\n    cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });\n    setCart(cart);\n    setTotal(total + product.price);\n  }\n\n  function remove(id) {\n    setCart(cart.filter((line) => line.id !== id));\n  }\n\n  return (\n    <main>\n      <ul id="products">\n        {PRODUCTS.map((product) => (\n          <li key={product.id}>\n            {product.name} ₹{product.price}\n            <button className="add" onClick={() => add(product)}>\n              Add\n            </button>\n          </li>\n        ))}\n      </ul>\n      <ul id="cart">\n        {cart.map((line) => (\n          <li key={line.id} className="line">\n            <span className="name">\n              {line.name} × {line.qty}\n            </span>\n            <button className="remove" onClick={() => remove(line.id)}>\n              Remove\n            </button>\n          </li>\n        ))}\n      </ul>\n      <p id="total">Total: ₹{total}</p>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "Adding Tea once",
        [{ click: "#products li:nth-of-type(1) .add" }],
        [
          { selector: ".line", count: 1 },
          { selector: ".line .name", text: "Tea × 1" },
          { selector: "#total", text: "Total: ₹30" },
        ],
      ),
      scenario(
        "Adding Tea twice makes one line",
        [
          { click: "#products li:nth-of-type(1) .add" },
          { click: "#products li:nth-of-type(1) .add" },
        ],
        [
          { selector: ".line", count: 1 },
          { selector: ".line .name", text: "Tea × 2" },
          { selector: "#total", text: "Total: ₹60" },
        ],
      ),
      scenario(
        "Remove takes one away, then the line goes",
        [
          { click: "#products li:nth-of-type(1) .add" },
          { click: "#products li:nth-of-type(1) .add" },
          { click: "#products li:nth-of-type(2) .add" },
          { click: "#cart li:nth-of-type(1) .remove" },
          {
            expect: [
              { selector: "#cart li:nth-of-type(1) .name", text: "Tea × 1" },
              { selector: "#total", text: "Total: ₹50" },
            ],
          },
          { click: "#cart li:nth-of-type(1) .remove" },
        ],
        [
          { selector: ".line", count: 1 },
          { selector: ".line .name", text: "Biscuits × 1" },
          { selector: "#total", text: "Total: ₹20" },
        ],
      ),
    ],
    hints: [
      "Reproduce it first. Three things are wrong: the cart is changed in place, a second Add makes a second line, and the total is stored separately so it goes out of date.",
      "Never change state in place: make new arrays and objects. And do not store the total: work it out from the cart while drawing.",
      "Add: if a line with that id exists, map the cart to a copy with qty + 1, else append a new line. Remove: map to qty - 1, then filter out lines with qty 0. Compute the total with cart.reduce((sum, line) => sum + line.price * line.qty, 0). When the cart is empty, show the empty message.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Module 9: a complete project */
  {
    id: "react-9-easy",
    moduleId: "react-9",
    difficulty: "easy",
    title: "A hook of your own",
    language: "react",
    statement: [
      p(
        "The page below is finished, but the hook it calls, `useFetch(url)`, does not exist yet. Write it in the same file, above `App`.",
      ),
      p(
        "`useFetch` loads `url` and returns an object `{ data, error, loading }`. At first `loading` is true and `data` and `error` are `null`. When the server answers well, `data` is the JSON and `loading` is false. When it answers with an error status or cannot be reached, `error` is a message and `loading` is false.",
      ),
      p(
        "When `url` **changes**, the hook loads again: `loading` goes back to true until the new answer arrives. The page's Teachers button changes the address.",
      ),
    ],
    examples: [{ input: "GET /api/students gives [{ id, name }]", output: "A list of names" }],
    starter: app(
      `import { useEffect, useState } from "react";\n\n// Write useFetch(url) here: it returns { data, error, loading }.\n\nexport default function App() {\n  const [kind, setKind] = useState("students");\n  const { data, error, loading } = useFetch("/api/" + kind);\n\n  return (\n    <main>\n      <button id="show-students" onClick={() => setKind("students")}>\n        Students\n      </button>\n      <button id="show-teachers" onClick={() => setKind("teachers")}>\n        Teachers\n      </button>\n      {loading && <p id="status">Loading...</p>}\n      {error && <p id="error">Could not load {kind}</p>}\n      {data && (\n        <ul>\n          {data.map((person) => (\n            <li key={person.id}>{person.name}</li>\n          ))}\n        </ul>\n      )}\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenarioWith(
        "It says Loading, then lists the students",
        [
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
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1)", text: "Asha" },
        ],
        {
          api: {
            "GET /api/students": {
              body: [
                { id: 1, name: "Asha" },
                { id: 2, name: "Ravi" },
              ],
            },
          },
        },
      ),
      scenarioWith(
        "A server error is reported",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load students" },
          { selector: "#status", exists: false },
          { selector: "li", exists: false },
        ],
        { api: { "GET /api/students": { status: 500, body: {} } } },
      ),
    ],
    hints: [
      "A hook is a function that uses other hooks. This one needs state for data, error and loading, and an effect that calls fetch.",
      "The effect depends on url, so it runs again when the address changes. Set loading back to true at the start of the effect.",
      'function useFetch(url) { const [state, setState] = useState({ data: null, error: null, loading: true }); useEffect(() => { setState({ data: null, error: null, loading: true }); fetch(url).then((r) => { if (!r.ok) throw new Error("Request failed"); return r.json(); }).then((data) => setState({ data, error: null, loading: false })).catch((e) => setState({ data: null, error: e.message, loading: false })); }, [url]); return state; }',
    ],
    flowchartRequired: false,
  },
  {
    id: "react-9-medium",
    moduleId: "react-9",
    difficulty: "medium",
    title: "One reducer for the whole list",
    language: "react",
    statement: [
      p(
        "A to-do list keeps its tasks with `useReducer`, and every button already sends an action. But the reducer, which should answer them, does nothing. Write it.",
      ),
      {
        type: "list",
        items: [
          '`{ type: "add", id, text }` adds `{ id, text, done: false }` to the end of the list.',
          '`{ type: "toggle", id }` flips `done` for the task with that id.',
          '`{ type: "remove", id }` takes that task out.',
          '`{ type: "clear-done" }` takes out every task that is done.',
          "Any other action leaves the list as it is.",
        ],
      },
      p(
        'A reducer must return a **new** list and never change the old one. Also fill in `<p id="left">` so it says how many tasks are not done yet, like `2 left`, worked out while drawing.',
      ),
    ],
    examples: [{ input: "Add Wash, add Cook, tick Wash", output: "1 left" }],
    starter: app(
      `import { useReducer, useRef, useState } from "react";\n\nfunction reducer(state, action) {\n  // handle: add, toggle, remove, clear-done\n  return state;\n}\n\nexport default function App() {\n  const [tasks, dispatch] = useReducer(reducer, []);\n  const [text, setText] = useState("");\n  const nextId = useRef(1);\n\n  function submit(event) {\n    event.preventDefault();\n    const trimmed = text.trim();\n    if (!trimmed) return;\n    dispatch({ type: "add", id: nextId.current, text: trimmed });\n    nextId.current += 1;\n    setText("");\n  }\n\n  return (\n    <main>\n      <form id="add" onSubmit={submit}>\n        <input id="text" value={text} onChange={(e) => setText(e.target.value)} />\n        <button type="submit">Add</button>\n      </form>\n      <ul>\n        {tasks.map((task) => (\n          <li key={task.id} className="task">\n            <input\n              type="checkbox"\n              checked={task.done}\n              onChange={() => dispatch({ type: "toggle", id: task.id })}\n            />\n            <span className="text">{task.text}</span>\n            <button className="remove" onClick={() => dispatch({ type: "remove", id: task.id })}>\n              Remove\n            </button>\n          </li>\n        ))}\n      </ul>\n      <p id="left">0 left</p>\n      <button id="clear" onClick={() => dispatch({ type: "clear-done" })}>\n        Clear done\n      </button>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "Adding tasks puts them in the list",
        [
          { type: "#text", text: "Wash clothes" },
          { submit: "#add" },
          { type: "#text", text: "Cook" },
          { submit: "#add" },
        ],
        [
          { selector: ".task", count: 2 },
          { selector: ".task:nth-of-type(1) .text", text: "Wash clothes" },
          { selector: ".task:nth-of-type(2) .text", text: "Cook" },
          { selector: "#left", text: "2 left" },
          { selector: "#text", value: "" },
        ],
      ),
      scenario(
        "Ticking a task counts it as done",
        [
          { type: "#text", text: "Wash clothes" },
          { submit: "#add" },
          { type: "#text", text: "Cook" },
          { submit: "#add" },
          { click: ".task:nth-of-type(1) input" },
        ],
        [
          { selector: ".task:nth-of-type(1) input", checked: true },
          { selector: ".task:nth-of-type(2) input", checked: false },
          { selector: "#left", text: "1 left" },
        ],
      ),
      scenario(
        "Clear done keeps only the open tasks",
        [
          { type: "#text", text: "Wash clothes" },
          { submit: "#add" },
          { type: "#text", text: "Cook" },
          { submit: "#add" },
          { click: ".task:nth-of-type(1) input" },
          { click: "#clear" },
        ],
        [
          { selector: ".task", count: 1 },
          { selector: ".task .text", text: "Cook" },
          { selector: "#left", text: "1 left" },
        ],
      ),
    ],
    hints: [
      "A reducer is a switch on action.type. Each case returns the next list.",
      "Add: [...state, {...}]. Toggle: state.map and copy the matching task with done flipped. Remove and clear-done: state.filter.",
      "Work out left in App: const left = tasks.filter((task) => !task.done).length, and show {left} left.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-9-hard",
    moduleId: "react-9",
    difficulty: "hard",
    title: "The study planner",
    language: "react",
    statement: [
      p(
        "Build a small app that keeps its tasks on a server: a **study planner**. Put together everything from this course: state, effects, forms, a reducer or other shared state, and care for the unhappy paths.",
      ),
      {
        type: "list",
        items: [
          '**Load.** `GET /api/tasks` answers a list of `{ id, text, done }`. Until it answers show `<p id="status">Loading...</p>`. If it fails show `<p id="error">Could not load tasks</p>`. If the list is empty show `<p id="empty">Nothing to do yet</p>`.',
          '**Show.** Each task is `<li class="task">` with a checkbox, a `<span class="text">`, and the checkbox is ticked when the task is done.',
          '**Add.** `<form id="add">` with `<input id="text">` and `<button id="save" type="submit">Add task</button>`. A blank text is ignored. Otherwise send `POST /api/tasks` with `{ "text": "..." }` (spaces trimmed). The server answers the saved task, which you add to the **end** of the list. While waiting, the button is disabled and says `Saving...`. On an error show `<p id="save-error">Could not save</p>` and keep the text in the box.',
          '**Tick.** Clicking a task\'s checkbox sends `PATCH /api/tasks/ID` with `{ "done": true }` (or `false` when un-ticking). The server answers the updated task: show **that** one.',
          '**Filter.** Buttons `#show-all`, `#show-open` and `#show-done` choose which tasks are listed. The chosen button has `aria-pressed="true"` and the others `"false"`. It starts on All.',
          '**Count.** `<p id="open">` always says how many tasks, out of **all** of them, are not done, such as `2 open`.',
        ],
      },
    ],
    examples: [{ input: "Tasks: Read (done), Write", output: "1 open; Open shows only Write" }],
    starter: app(
      `import { useEffect, useState } from "react";\n\nexport default function App() {\n  return (\n    <main>\n      <form id="add">\n        <input id="text" />\n        <button id="save" type="submit">\n          Add task\n        </button>\n      </form>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenarioWith(
        "It loads and shows the tasks",
        [{ expect: [{ selector: "#status", text: "Loading..." }] }, { respond: true }],
        [
          { selector: "#status", exists: false },
          { selector: ".task", count: 2 },
          { selector: ".task:nth-of-type(1) .text", text: "Read" },
          { selector: ".task:nth-of-type(1) input", checked: true },
          { selector: ".task:nth-of-type(2) input", checked: false },
          { selector: "#open", text: "1 open" },
        ],
        {
          api: {
            "GET /api/tasks": {
              body: [
                { id: 1, text: "Read", done: true },
                { id: 2, text: "Write", done: false },
              ],
            },
          },
        },
      ),
      scenarioWith(
        "Adding a task saves it and lists it last",
        [
          { respond: true },
          { type: "#text", text: "Revise" },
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
          { selector: ".task", count: 3 },
          { selector: ".task:nth-of-type(3) .text", text: "Revise" },
          { selector: "#text", value: "" },
          { selector: "#open", text: "2 open" },
          { selector: "#save", text: "Add task" },
        ],
        {
          api: {
            "GET /api/tasks": {
              body: [
                { id: 1, text: "Read", done: true },
                { id: 2, text: "Write", done: false },
              ],
            },
            "POST /api/tasks": { status: 201, body: { id: 3, text: "Revise", done: false } },
          },
          sent: [{ method: "POST", url: "/api/tasks", body: { text: "Revise" } }],
        },
      ),
      scenarioWith(
        "Ticking a task asks the server, then shows its answer",
        [{ respond: true }, { click: ".task:nth-of-type(2) input" }, { respond: true }],
        [
          { selector: ".task:nth-of-type(2) input", checked: true },
          { selector: "#open", text: "0 open" },
        ],
        {
          api: {
            "GET /api/tasks": {
              body: [
                { id: 1, text: "Read", done: true },
                { id: 2, text: "Write", done: false },
              ],
            },
            "PATCH /api/tasks/2": { body: { id: 2, text: "Write", done: true } },
          },
          sent: [{ method: "PATCH", url: "/api/tasks/2", body: { done: true } }],
        },
      ),
      scenarioWith(
        "The filters choose what is listed",
        [{ respond: true }, { click: "#show-open" }],
        [
          { selector: ".task", count: 1 },
          { selector: ".task .text", text: "Write" },
          { selector: "#show-open", attr: ["aria-pressed", "true"] },
          { selector: "#show-all", attr: ["aria-pressed", "false"] },
          { selector: "#open", text: "1 open" },
        ],
        {
          api: {
            "GET /api/tasks": {
              body: [
                { id: 1, text: "Read", done: true },
                { id: 2, text: "Write", done: false },
              ],
            },
          },
        },
      ),
    ],
    hints: [
      "Plan the state: the tasks, whether they are loading or failed, which filter is chosen, and whether a save is on its way. What you show comes from these.",
      "Load in a useEffect with an empty list. Keep the tasks in one place, such as a reducer with actions loaded, added and replaced. Work out the visible tasks and the open count while drawing.",
      "For add and tick, use the answer the server sends: append the saved task, or replace the task with the same id. Do not guess the new value on your own.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Test questions */
  {
    id: "react-at-1",
    moduleId: "react-test",
    difficulty: "easy",
    title: "Do not draw the greeting again",
    language: "react",
    statement: [
      p(
        'The `Greeting` shows how many times it was drawn: `Hello, Asha (drawn 1x)`. Pressing `<button id="clicks">` draws it again for no reason.',
      ),
      p(
        "Fix it so pressing the button, which shows `Clicked N`, leaves the greeting at `drawn 1x`.",
      ),
    ],
    examples: [],
    starter: app(
      `import { useRef, useState } from "react";\n\nfunction Greeting({ name }) {\n  const renders = useRef(0);\n  renders.current += 1;\n  return (\n    <p id="greeting">\n      Hello, {name} (drawn {renders.current}x)\n    </p>\n  );\n}\n\nexport default function App() {\n  const [clicks, setClicks] = useState(0);\n  return (\n    <main>\n      <Greeting name="Asha" />\n      <button id="clicks" onClick={() => setClicks(clicks + 1)}>\n        Clicked {clicks}\n      </button>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "The greeting is drawn once",
        [],
        [{ selector: "#greeting", text: "Hello, Asha (drawn 1x)" }],
      ),
      scenario(
        "Pressing the button does not draw it again",
        [{ click: "#clicks" }, { click: "#clicks" }],
        [
          { selector: "#clicks", text: "Clicked 2" },
          { selector: "#greeting", text: "Hello, Asha (drawn 1x)" },
        ],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-at-2",
    moduleId: "react-test",
    difficulty: "medium",
    title: "Rows that keep their own ticks",
    language: "react",
    statement: [
      p(
        'Each row has its own tick box, with its own state. Tick **Asha**, then press `<button id="remove-first">`: the first row goes. But the tick seems to move to **Ravi**.',
      ),
      p(
        "Fix it, so that each person keeps their own tick, and the rows that are left are as they were.",
      ),
    ],
    examples: [],
    starter: app(
      `import { useState } from "react";\n\nfunction Person({ name }) {\n  const [ticked, setTicked] = useState(false);\n  return (\n    <li>\n      <input type="checkbox" checked={ticked} onChange={() => setTicked(!ticked)} />\n      <span className="name">{name}</span>\n    </li>\n  );\n}\n\nexport default function App() {\n  const [people, setPeople] = useState([\n    { id: 1, name: "Asha" },\n    { id: 2, name: "Ravi" },\n    { id: 3, name: "Meena" },\n  ]);\n  return (\n    <main>\n      <button id="remove-first" onClick={() => setPeople(people.slice(1))}>\n        Remove first\n      </button>\n      <ul>\n        {people.map((person, index) => (\n          <Person key={index} name={person.name} />\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "Removing the first row leaves the others unticked",
        [{ click: "li:nth-of-type(1) input" }, { click: "#remove-first" }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1) .name", text: "Ravi" },
          { selector: "li:nth-of-type(1) input", checked: false },
        ],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-at-3",
    moduleId: "react-test",
    difficulty: "medium",
    title: "Show five more",
    language: "react",
    statement: [
      p(
        'There are twelve numbers, 1 to 12, in a `<ul>` of `<li>`s. Show only the first **5**, with `<p id="shown">Showing 5 of 12</p>`.',
      ),
      p(
        'Each press of `<button id="more">Show more</button>` shows 5 more, and the text follows (`Showing 10 of 12`, then `Showing 12 of 12`). Once all twelve are shown, the button is no longer on the page.',
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario(
        "Five show at first",
        [],
        [
          { selector: "li", count: 5 },
          { selector: "#shown", text: "Showing 5 of 12" },
          { selector: "#more", exists: true },
        ],
      ),
      scenario(
        "Show more adds five, then the last two",
        [{ click: "#more" }, { click: "#more" }],
        [
          { selector: "li", count: 12 },
          { selector: "#shown", text: "Showing 12 of 12" },
          { selector: "#more", exists: false },
        ],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-at-4",
    moduleId: "react-test",
    difficulty: "easy",
    title: "A newsletter form to find",
    language: "react",
    statement: [
      p(
        'Build `<form id="news">` with a label `Email` joined to `<input id="email">`, and a real `<button type="submit">Subscribe</button>`.',
      ),
      p('Submitting shows `<p role="status">Thanks, you are subscribed!</p>`.'),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario(
        "The input has a label and the button is a button",
        [],
        [
          { selector: 'label[for="email"]', text: "Email" },
          { selector: 'button[type="submit"]', text: "Subscribe" },
        ],
      ),
      scenario(
        "Submitting says thanks",
        [{ type: "#email", text: "asha@example.com" }, { submit: "#news" }],
        [{ selector: '[role="status"]', text: "Thanks, you are subscribed!" }],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-at-5",
    moduleId: "react-test",
    difficulty: "medium",
    title: "A counter with a reducer",
    language: "react",
    statement: [
      p(
        'Use `useReducer` to build a counter. `<p id="value">` shows the number, starting at 0. `<button id="inc">` adds 1, `<button id="dec">` takes 1 away, and `<button id="reset">` goes back to 0.',
      ),
      p("The number never goes below 0: pressing the minus button at 0 leaves it at 0."),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario(
        "It counts up and resets",
        [{ click: "#inc" }, { click: "#inc" }, { click: "#inc" }],
        [{ selector: "#value", text: "3" }],
      ),
      scenario(
        "It never goes below zero",
        [{ click: "#dec" }, { click: "#inc" }, { click: "#dec" }, { click: "#dec" }],
        [{ selector: "#value", text: "0" }],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-at-6",
    moduleId: "react-test",
    difficulty: "hard",
    title: "A cart badge that is always right",
    language: "react",
    statement: [
      p(
        'The page has a `Header` with `<p id="badge">Cart: 0</p>`, and a `Shop` with two buttons: `<button id="add-tea">` and `<button id="add-milk">`. Pressing a button adds one of that product, but today the badge does not notice, because each part keeps its own count.',
      ),
      p(
        'Make them share one cart. The badge always says `Cart: N`, with N the number of items added in total. Under the buttons, `<ul id="lines">` has an `<li>` for each product added, such as `Tea × 2` or `Milk × 1`, in the order they were first added.',
      ),
    ],
    examples: [],
    starter: app(
      `import { useState } from "react";\n\nfunction Header() {\n  const [count] = useState(0);\n  return <p id="badge">Cart: {count}</p>;\n}\n\nfunction Shop() {\n  const [cart, setCart] = useState({});\n  return (\n    <section>\n      <button id="add-tea" onClick={() => setCart({ ...cart, Tea: (cart.Tea || 0) + 1 })}>\n        Add tea\n      </button>\n      <button id="add-milk" onClick={() => setCart({ ...cart, Milk: (cart.Milk || 0) + 1 })}>\n        Add milk\n      </button>\n      <ul id="lines"></ul>\n    </section>\n  );\n}\n\nexport default function App() {\n  return (\n    <main>\n      <Header />\n      <Shop />\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario("The cart starts empty", [], [{ selector: "#badge", text: "Cart: 0" }]),
      scenario(
        "Adding updates the badge and the lines",
        [{ click: "#add-tea" }, { click: "#add-tea" }, { click: "#add-milk" }],
        [
          { selector: "#badge", text: "Cart: 3" },
          { selector: "#lines li", count: 2 },
          { selector: "#lines li:nth-of-type(1)", text: "Tea × 2" },
          { selector: "#lines li:nth-of-type(2)", text: "Milk × 1" },
        ],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
];
