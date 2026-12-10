import { scenario, scenarioWith } from "../helpers.js";
import type { NextSpec } from "./kit.js";

const NONE: [string, string, string] = ["", "", ""];

const COURSES_LIB =
  'export const COURSES = [\n  { id: 1, title: "HTML basics", level: "foundation" },\n  { id: 2, title: "CSS layouts", level: "foundation" },\n  { id: 3, title: "JavaScript logic", level: "intermediate" },\n  { id: 4, title: "React components", level: "intermediate" },\n  { id: 5, title: "Next.js apps", level: "advanced" },\n];\n';
const PRODUCTS_LIB =
  'export const PRODUCTS = [\n  { id: 1, name: "Pen", price: 20 },\n  { id: 2, name: "Book", price: 150 },\n  { id: 3, name: "Bag", price: 600 },\n];\n';
const PRODUCTS_ROUTE =
  'import { PRODUCTS } from "../../../lib/products";\n\nexport async function GET() {\n  return Response.json(PRODUCTS);\n}\n';
const HOME = "export default function Home() {\n  return <h1>Home</h1>;\n}\n";

/** Next.js Advanced: forms and server actions, images and performance, a complete project; and the level test. */
export const advancedSpecs: NextSpec[] = [
  /* ----------------------------------------------------------- 7: forms and server actions */
  {
    id: "next-7-easy",
    module: "next-7",
    difficulty: "easy",
    title: "A guestbook",
    text: [
      '`lib/guestbook.js` keeps the names (`entries()` gives the list `{ id, name }`, `addEntry(name)` adds one). Write the page: a `<form id="form" action={add}>` with `<input name="name" id="name">` and a button; `add` is a **server action** that reads `formData.get("name")`, trims it, ignores it when empty, and otherwise calls `addEntry`, then `revalidatePath("/")`.',
      'The page shows the names as `<li>` items, or `<p id="empty">No signatures yet</p>` when there are none.',
    ],
    starter: {
      "lib/guestbook.js":
        "const list = [];\nlet next = 1;\n\nexport function entries() {\n  return list;\n}\n\nexport function addEntry(name) {\n  list.push({ id: next++, name });\n}\n",
      "app/page.jsx":
        'import { entries, addEntry } from "../lib/guestbook";\nimport { revalidatePath } from "next/cache";\n\nexport default function Page() {\n  return <main></main>;\n}\n',
    },
    visible: [
      scenario(
        "Empty at first",
        [],
        [
          { selector: "#empty", text: "No signatures yet" },
          { selector: "li", count: 0 },
        ],
      ),
      scenario(
        "Signing",
        [{ type: "#name", text: "Asha" }, { submit: "#form" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Asha" },
          { selector: "#empty", exists: false },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Spaces alone are ignored",
        [{ type: "#name", text: "   " }, { submit: "#form" }],
        [
          { selector: "li", count: 0 },
          { selector: "#empty", exists: true },
        ],
      ),
      scenario(
        "The name is trimmed",
        [{ type: "#name", text: "  Ravi " }, { submit: "#form" }],
        [{ selector: "li", text: "Ravi" }],
      ),
      scenario(
        "Two names",
        [
          { type: "#name", text: "A" },
          { submit: "#form" },
          { type: "#name", text: "B" },
          { submit: "#form" },
        ],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(2)", text: "B" },
        ],
      ),
    ],
    solution: {
      "lib/guestbook.js":
        "const list = [];\nlet next = 1;\n\nexport function entries() {\n  return list;\n}\n\nexport function addEntry(name) {\n  list.push({ id: next++, name });\n}\n",
      "app/page.jsx":
        'import { entries, addEntry } from "../lib/guestbook";\nimport { revalidatePath } from "next/cache";\n\nexport default function Page() {\n  async function add(formData) {\n    "use server";\n    const name = String(formData.get("name") ?? "").trim();\n    if (!name) return;\n    addEntry(name);\n    revalidatePath("/");\n  }\n\n  const list = entries();\n  return (\n    <main>\n      <form id="form" action={add}>\n        <input id="name" name="name" />\n        <button>Sign</button>\n      </form>\n      {list.length === 0 && <p id="empty">No signatures yet</p>}\n      <ul>\n        {list.map((e) => (\n          <li key={e.id}>{e.name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    },
    hints: [
      'A server action is a function whose first line is "use server". The form gets it as its action.',
      'The input needs a name attribute: formData.get("name") reads it.',
      "After addEntry, revalidatePath('/') makes the page build again with the new list.",
    ],
    mistakes: [
      "Leaving out the name attribute, so formData.get gives null",
      "Saving the name without trimming it",
    ],
  },
  {
    id: "next-7-medium",
    module: "next-7",
    difficulty: "medium",
    title: "A to-do list of actions",
    text: [
      "`lib/todos.js` is the data: `getTodos()` (`{ id, text, done }`), `addTodo(text)`, `toggleTodo(id)` and `removeTodo(id)`. Write the page with three kinds of form, each with its own server action:",
      '`<form id="add-form">` with `<input id="text" name="text">`: adds a todo (trim; ignore empty). In every `<li>`: `<form className="toggle-form">` with a hidden `id` input and `<button className="toggle">` (flips done), and `<form className="remove-form">` with a hidden `id` input and `<button className="remove">`. A finished todo shows `Done: ` before its text. Remember a hidden input\'s value is text: use `Number()`.',
    ],
    starter: {
      "lib/todos.js":
        'let todos = [{ id: 1, text: "Read", done: false }];\nlet next = 2;\n\nexport function getTodos() {\n  return todos;\n}\nexport function addTodo(text) {\n  todos.push({ id: next++, text, done: false });\n}\nexport function toggleTodo(id) {\n  const t = todos.find((x) => x.id === id);\n  if (t) t.done = !t.done;\n}\nexport function removeTodo(id) {\n  todos = todos.filter((x) => x.id !== id);\n}\n',
      "app/page.jsx":
        'import { getTodos, addTodo, toggleTodo, removeTodo } from "../lib/todos";\nimport { revalidatePath } from "next/cache";\n\nexport default function Page() {\n  return <main></main>;\n}\n',
    },
    visible: [
      scenario(
        "The first todo",
        [],
        [
          { selector: "li", count: 1 },
          { selector: "li", includes: "Read" },
        ],
      ),
      scenario(
        "Adding one",
        [{ type: "#text", text: "Write" }, { submit: "#add-form" }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(2)", includes: "Write" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Toggling",
        [{ submit: "li:nth-of-type(1) .toggle-form" }],
        [{ selector: "li:nth-of-type(1)", includes: "Done: Read" }],
      ),
      scenario(
        "Toggling twice",
        [
          { submit: "li:nth-of-type(1) .toggle-form" },
          { submit: "li:nth-of-type(1) .toggle-form" },
        ],
        [{ selector: "li:nth-of-type(1)", text: "ReadToggleRemove" }],
      ),
      scenario(
        "Removing",
        [
          { type: "#text", text: "B" },
          { submit: "#add-form" },
          { submit: "li:nth-of-type(1) .remove-form" },
        ],
        [
          { selector: "li", count: 1 },
          { selector: "li", includes: "B" },
        ],
      ),
      scenario(
        "Empty text is ignored",
        [{ type: "#text", text: " " }, { submit: "#add-form" }],
        [{ selector: "li", count: 1 }],
      ),
    ],
    solution: {
      "lib/todos.js":
        'let todos = [{ id: 1, text: "Read", done: false }];\nlet next = 2;\n\nexport function getTodos() {\n  return todos;\n}\nexport function addTodo(text) {\n  todos.push({ id: next++, text, done: false });\n}\nexport function toggleTodo(id) {\n  const t = todos.find((x) => x.id === id);\n  if (t) t.done = !t.done;\n}\nexport function removeTodo(id) {\n  todos = todos.filter((x) => x.id !== id);\n}\n',
      "app/page.jsx":
        'import { getTodos, addTodo, toggleTodo, removeTodo } from "../lib/todos";\nimport { revalidatePath } from "next/cache";\n\nexport default function Page() {\n  async function add(formData) {\n    "use server";\n    const text = String(formData.get("text") ?? "").trim();\n    if (!text) return;\n    addTodo(text);\n    revalidatePath("/");\n  }\n  async function toggle(formData) {\n    "use server";\n    toggleTodo(Number(formData.get("id")));\n    revalidatePath("/");\n  }\n  async function remove(formData) {\n    "use server";\n    removeTodo(Number(formData.get("id")));\n    revalidatePath("/");\n  }\n\n  return (\n    <main>\n      <form id="add-form" action={add}>\n        <input id="text" name="text" />\n        <button>Add</button>\n      </form>\n      <ul>\n        {getTodos().map((t) => (\n          <li key={t.id}>\n            {t.done ? "Done: " : ""}\n            {t.text}\n            <form className="toggle-form" action={toggle}>\n              <input type="hidden" name="id" value={t.id} />\n              <button className="toggle">Toggle</button>\n            </form>\n            <form className="remove-form" action={remove}>\n              <input type="hidden" name="id" value={t.id} />\n              <button className="remove">Remove</button>\n            </form>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    },
    hints: [
      'Three actions, each one a function with "use server" that takes formData.',
      'To say which todo, put <input type="hidden" name="id" value={t.id} /> in its form.',
      'Convert with Number(formData.get("id")) and call revalidatePath("/") at the end of each action.',
    ],
    mistakes: [
      "Forgetting that formData values are text, so the id never matches",
      "Forgetting revalidatePath, so the page does not change",
    ],
  },
  {
    id: "next-7-hard",
    module: "next-7",
    difficulty: "hard",
    title: "A contact form with a checked server action",
    text: [
      'Write the server action `send` in `app/actions.js` (it starts with `"use server"`). It gets the form data and checks: the name needs at least 2 characters, the email must contain an `@`, and the message needs at least 10 characters (all after trimming). If something is wrong it answers `{ error: "..." }`: `Name is too short`, `Email is not valid` or `Message is too short` (the first problem found, in that order). Otherwise it calls `addMessage(name)` from `lib/inbox.js` and answers `{ ok: true }`.',
      'The client form (given) shows the error in `<p id="error">`, or `<p id="sent">Thank you</p>`; the page counts `Messages: N` from the inbox.',
    ],
    starter: {
      "lib/inbox.js":
        "const messages = [];\n\nexport function addMessage(name) {\n  messages.push(name);\n}\nexport function count() {\n  return messages.length;\n}\n",
      "app/actions.js":
        '"use server";\n\nexport async function send(formData) {\n  return { ok: true };\n}\n',
      "components/ContactForm.jsx":
        '"use client";\nimport { useState } from "react";\nimport { useRouter } from "next/navigation";\nimport { send } from "../app/actions";\n\nexport default function ContactForm() {\n  const router = useRouter();\n  const [result, setResult] = useState(null);\n\n  async function submit(event) {\n    event.preventDefault();\n    const data = new FormData(event.currentTarget);\n    const answer = await send(data);\n    setResult(answer);\n    if (answer.ok) router.refresh();\n  }\n\n  return (\n    <form id="form" onSubmit={submit}>\n      <input id="name" name="name" />\n      <input id="email" name="email" />\n      <textarea id="message" name="message"></textarea>\n      <button>Send</button>\n      {result?.error && <p id="error">{result.error}</p>}\n      {result?.ok && <p id="sent">Thank you</p>}\n    </form>\n  );\n}\n',
      "app/page.jsx":
        'import ContactForm from "../components/ContactForm";\nimport { count } from "../lib/inbox";\n\nexport default function Page() {\n  return (\n    <main>\n      <ContactForm />\n      <p id="count">Messages: {count()}</p>\n    </main>\n  );\n}\n',
    },
    visible: [
      scenario(
        "A good message",
        [
          { type: "#name", text: "Asha" },
          { type: "#email", text: "a@b.in" },
          { type: "#message", text: "Hello there, friend" },
          { submit: "#form" },
        ],
        [
          { selector: "#sent", text: "Thank you" },
          { selector: "#error", exists: false },
          { selector: "#count", text: "Messages: 1" },
        ],
      ),
      scenario(
        "A short name",
        [
          { type: "#name", text: "A" },
          { type: "#email", text: "a@b.in" },
          { type: "#message", text: "Hello there, friend" },
          { submit: "#form" },
        ],
        [
          { selector: "#error", text: "Name is too short" },
          { selector: "#count", text: "Messages: 0" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "A bad email",
        [
          { type: "#name", text: "Asha" },
          { type: "#email", text: "ab.in" },
          { type: "#message", text: "Hello there, friend" },
          { submit: "#form" },
        ],
        [{ selector: "#error", text: "Email is not valid" }],
      ),
      scenario(
        "A short message",
        [
          { type: "#name", text: "Asha" },
          { type: "#email", text: "a@b.in" },
          { type: "#message", text: "Hi" },
          { submit: "#form" },
        ],
        [
          { selector: "#error", text: "Message is too short" },
          { selector: "#sent", exists: false },
        ],
      ),
      scenario(
        "The first problem is reported",
        [
          { type: "#name", text: "" },
          { type: "#email", text: "nope" },
          { type: "#message", text: "x" },
          { submit: "#form" },
        ],
        [{ selector: "#error", text: "Name is too short" }],
      ),
      scenario(
        "Spaces do not count",
        [
          { type: "#name", text: "  A  " },
          { type: "#email", text: "a@b.in" },
          { type: "#message", text: "Hello there, friend" },
          { submit: "#form" },
        ],
        [{ selector: "#error", text: "Name is too short" }],
      ),
      scenario(
        "Two messages",
        [
          { type: "#name", text: "Asha" },
          { type: "#email", text: "a@b.in" },
          { type: "#message", text: "Hello there, friend" },
          { submit: "#form" },
          { submit: "#form" },
        ],
        [{ selector: "#count", text: "Messages: 2" }],
      ),
    ],
    solution: {
      "lib/inbox.js":
        "const messages = [];\n\nexport function addMessage(name) {\n  messages.push(name);\n}\nexport function count() {\n  return messages.length;\n}\n",
      "app/actions.js":
        '"use server";\nimport { addMessage } from "../lib/inbox";\n\nexport async function send(formData) {\n  const name = String(formData.get("name") ?? "").trim();\n  const email = String(formData.get("email") ?? "").trim();\n  const message = String(formData.get("message") ?? "").trim();\n  if (name.length < 2) return { error: "Name is too short" };\n  if (!email.includes("@")) return { error: "Email is not valid" };\n  if (message.length < 10) return { error: "Message is too short" };\n  addMessage(name);\n  return { ok: true };\n}\n',
      "components/ContactForm.jsx":
        '"use client";\nimport { useState } from "react";\nimport { useRouter } from "next/navigation";\nimport { send } from "../app/actions";\n\nexport default function ContactForm() {\n  const router = useRouter();\n  const [result, setResult] = useState(null);\n\n  async function submit(event) {\n    event.preventDefault();\n    const data = new FormData(event.currentTarget);\n    const answer = await send(data);\n    setResult(answer);\n    if (answer.ok) router.refresh();\n  }\n\n  return (\n    <form id="form" onSubmit={submit}>\n      <input id="name" name="name" />\n      <input id="email" name="email" />\n      <textarea id="message" name="message"></textarea>\n      <button>Send</button>\n      {result?.error && <p id="error">{result.error}</p>}\n      {result?.ok && <p id="sent">Thank you</p>}\n    </form>\n  );\n}\n',
      "app/page.jsx":
        'import ContactForm from "../components/ContactForm";\nimport { count } from "../lib/inbox";\n\nexport default function Page() {\n  return (\n    <main>\n      <ContactForm />\n      <p id="count">Messages: {count()}</p>\n    </main>\n  );\n}\n',
    },
    hints: [
      "Read each field with formData.get, convert to a string and trim it before checking its length.",
      "Check in the order: name, email, message, and return at the first problem.",
      "Only when everything is fine call addMessage and return { ok: true }.",
    ],
    mistakes: [
      "Checking the untrimmed text, so spaces count as characters",
      "Returning every error at once instead of the first",
    ],
  },

  /* ----------------------------------------------------------- 8: images and performance */
  {
    id: "next-8-easy",
    module: "next-8",
    difficulty: "easy",
    title: "A proper image",
    text: [
      'The page shows `<h1>Welcome</h1>` and the logo with `next/image`: `src="/logo.png"`, `alt="Witness logo"`, `width={120}` and `height={40}`, and the id `logo`. The starter forgot the size and the description, and Next.js refuses it.',
    ],
    starter: {
      "app/page.jsx":
        'import Image from "next/image";\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Welcome</h1>\n      <Image id="logo" src="/logo.png" />\n    </main>\n  );\n}\n',
    },
    visible: [
      scenario(
        "The logo",
        [],
        [
          { selector: "#logo", attr: ["src", "/logo.png"] },
          { selector: "#logo", attr: ["alt", "Witness logo"] },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Its size",
        [],
        [
          { selector: "#logo", attr: ["width", "120"] },
          { selector: "#logo", attr: ["height", "40"] },
          { selector: "h1", text: "Welcome" },
        ],
      ),
    ],
    solution: {
      "app/page.jsx":
        'import Image from "next/image";\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Welcome</h1>\n      <Image id="logo" src="/logo.png" alt="Witness logo" width={120} height={40} />\n    </main>\n  );\n}\n',
    },
    hints: [
      "next/image needs alt, width and height (or fill).",
      "alt describes the picture for people who cannot see it.",
      "width={120} and height={40}, with curly braces so they are numbers.",
    ],
    mistakes: ["Leaving out alt or the size", 'Writing width="120px"'],
  },
  {
    id: "next-8-medium",
    module: "next-8",
    difficulty: "medium",
    title: "Load the chart only when asked",
    text: [
      '`components/Chart.jsx` (given) is a heavy client component that shows `<div id="chart">Chart</div>`. The page is a client component with `<button id="toggle">`. It says `Show chart` and `Hide chart`; the chart is not on the page at first and appears when the button is clicked (and goes away when it is clicked again). Load the chart with `next/dynamic`, so its code is only fetched when it is needed.',
    ],
    starter: {
      "components/Chart.jsx":
        '"use client";\n\nexport default function Chart() {\n  return <div id="chart">Chart</div>;\n}\n',
      "app/page.jsx":
        '"use client";\nimport { useState } from "react";\nimport Chart from "../components/Chart";\n\nexport default function Page() {\n  const [show, setShow] = useState(false);\n  return (\n    <main>\n      <button id="toggle" onClick={() => setShow(!show)}>Show chart</button>\n      <Chart />\n    </main>\n  );\n}\n',
    },
    visible: [
      scenario(
        "No chart at first",
        [],
        [
          { selector: "#chart", exists: false },
          { selector: "#toggle", text: "Show chart" },
        ],
      ),
      scenario(
        "Showing it",
        [{ click: "#toggle" }],
        [
          { selector: "#chart", text: "Chart" },
          { selector: "#toggle", text: "Hide chart" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Hiding it again",
        [{ click: "#toggle" }, { click: "#toggle" }],
        [
          { selector: "#chart", exists: false },
          { selector: "#toggle", text: "Show chart" },
        ],
      ),
    ],
    solution: {
      "components/Chart.jsx":
        '"use client";\n\nexport default function Chart() {\n  return <div id="chart">Chart</div>;\n}\n',
      "app/page.jsx":
        '"use client";\nimport { useState } from "react";\nimport dynamic from "next/dynamic";\n\nconst Chart = dynamic(() => import("../components/Chart"), {\n  loading: () => <p>Loading chart...</p>,\n});\n\nexport default function Page() {\n  const [show, setShow] = useState(false);\n  return (\n    <main>\n      <button id="toggle" onClick={() => setShow(!show)}>\n        {show ? "Hide chart" : "Show chart"}\n      </button>\n      {show && <Chart />}\n    </main>\n  );\n}\n',
    },
    hints: [
      'Replace the import with: const Chart = dynamic(() => import("../components/Chart")).',
      "Render the chart only when show is true.",
      "The button text depends on show.",
    ],
    mistakes: [
      "Importing the chart at the top, so it is always loaded",
      "Rendering <Chart /> without checking show",
    ],
  },
  {
    id: "next-8-hard",
    module: "next-8",
    difficulty: "hard",
    title: "Pages of results",
    text: [
      '`lib/courses.js` has five courses. The page `/courses` shows 2 courses per page, chosen by the query `?page=N` (the first page is 1). It shows them as `<li>` items, `<p id="page">Page P of T</p>`, a `<Link id="prev">` to the previous page when there is one and a `<Link id="next">` to the next page when there is one (leave the link out when there is none).',
      "A page number that is missing, not a number, or outside the range is treated as the nearest valid page (so `?page=99` is the last page). The links go to `/courses?page=N`.",
    ],
    starter: {
      "lib/courses.js": COURSES_LIB,
      "app/courses/page.jsx":
        'import Link from "next/link";\nimport { COURSES } from "../../lib/courses";\n\nexport default async function Courses({ searchParams }) {\n  return <main></main>;\n}\n',
    },
    visible: [
      scenarioWith(
        "The first page",
        [],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1)", text: "HTML basics" },
          { selector: "#page", text: "Page 1 of 3" },
          { selector: "#prev", exists: false },
          { selector: "#next", attr: ["href", "/courses?page=2"] },
        ],
        { at: "/courses" },
      ),
      scenarioWith(
        "The last page",
        [],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Next.js apps" },
          { selector: "#next", exists: false },
          { selector: "#prev", attr: ["href", "/courses?page=2"] },
        ],
        { at: "/courses?page=3" },
      ),
    ],
    hidden: [
      scenarioWith(
        "The middle",
        [],
        [
          { selector: "li:nth-of-type(1)", text: "JavaScript logic" },
          { selector: "#prev", attr: ["href", "/courses?page=1"] },
          { selector: "#next", attr: ["href", "/courses?page=3"] },
        ],
        { at: "/courses?page=2" },
      ),
      scenarioWith("Too far", [], [{ selector: "#page", text: "Page 3 of 3" }], {
        at: "/courses?page=99",
      }),
      scenarioWith("Not a number", [], [{ selector: "#page", text: "Page 1 of 3" }], {
        at: "/courses?page=abc",
      }),
      scenarioWith("Below one", [], [{ selector: "#page", text: "Page 1 of 3" }], {
        at: "/courses?page=-4",
      }),
      scenarioWith(
        "Following next",
        [{ click: "#next" }],
        [{ selector: "#page", text: "Page 2 of 3" }],
        { at: "/courses" },
      ),
    ],
    solution: {
      "lib/courses.js": COURSES_LIB,
      "app/courses/page.jsx":
        'import Link from "next/link";\nimport { COURSES } from "../../lib/courses";\n\nconst SIZE = 2;\n\nexport default async function Courses({ searchParams }) {\n  const { page } = await searchParams;\n  const total = Math.ceil(COURSES.length / SIZE);\n  const wanted = Number.parseInt(page ?? "1", 10);\n  const current = Number.isNaN(wanted) ? 1 : Math.min(Math.max(wanted, 1), total);\n  const shown = COURSES.slice((current - 1) * SIZE, current * SIZE);\n  return (\n    <main>\n      <ul>\n        {shown.map((c) => (\n          <li key={c.id}>{c.title}</li>\n        ))}\n      </ul>\n      <p id="page">Page {current} of {total}</p>\n      {current > 1 && (\n        <Link id="prev" href={`/courses?page=${current - 1}`}>Previous</Link>\n      )}\n      {current < total && (\n        <Link id="next" href={`/courses?page=${current + 1}`}>Next</Link>\n      )}\n    </main>\n  );\n}\n',
    },
    hints: [
      "Work out the total pages with Math.ceil(length / size) and clamp the wanted page between 1 and the total.",
      "slice((current - 1) * size, current * size) gives the courses for the page.",
      "Show each Link only when current is above 1 (prev) or below the total (next).",
    ],
    mistakes: [
      "Not clamping, so ?page=99 shows an empty page",
      "Forgetting that searchParams is a promise",
    ],
  },

  /* ---------------------------------------------------------------- 9: a complete project */
  {
    id: "next-9-easy",
    module: "next-9",
    difficulty: "easy",
    title: "A course catalogue",
    text: [
      '`lib/courses.js` has five courses. Build the site: the root layout (given) has the menu. `/` shows `<h1>Learn to build</h1>` and `<Link id="browse" href="/courses">Browse courses</Link>`. `/courses` shows `<h1>Courses</h1>`, `<p id="count">5 courses</p>` (the number comes from the list) and one `<li>` for each course with its title. The `/courses` page has the title `Courses` (the layout\'s template is given).',
    ],
    starter: {
      "lib/courses.js": COURSES_LIB,
      "app/layout.jsx":
        'import Link from "next/link";\n\nexport const metadata = { title: { template: "%s | Witness", default: "Witness" } };\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <nav id="nav">\n          <Link href="/">Home</Link>\n          <Link href="/courses">Courses</Link>\n        </nav>\n        {children}\n      </body>\n    </html>\n  );\n}\n',
      "app/page.jsx": "export default function Home() {\n  return <main></main>;\n}\n",
      "app/courses/page.jsx": "export default function Courses() {\n  return <main></main>;\n}\n",
    },
    visible: [
      scenario(
        "The home page",
        [],
        [
          { selector: "h1", text: "Learn to build" },
          { selector: "title", text: "Witness" },
        ],
      ),
      scenario(
        "Browsing",
        [{ click: "#browse" }],
        [
          { selector: "h1", text: "Courses" },
          { selector: "li", count: 5 },
          { selector: "#count", text: "5 courses" },
        ],
      ),
    ],
    hidden: [
      scenarioWith("The title", [], [{ selector: "title", text: "Courses | Witness" }], {
        at: "/courses",
      }),
      scenarioWith(
        "The titles",
        [],
        [
          { selector: "li:nth-of-type(5)", text: "Next.js apps" },
          { selector: "li:nth-of-type(1)", text: "HTML basics" },
        ],
        { at: "/courses" },
      ),
      scenarioWith("The menu stays", [], [{ selector: "#nav a", count: 2 }], { at: "/courses" }),
    ],
    solution: {
      "lib/courses.js": COURSES_LIB,
      "app/layout.jsx":
        'import Link from "next/link";\n\nexport const metadata = { title: { template: "%s | Witness", default: "Witness" } };\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <nav id="nav">\n          <Link href="/">Home</Link>\n          <Link href="/courses">Courses</Link>\n        </nav>\n        {children}\n      </body>\n    </html>\n  );\n}\n',
      "app/page.jsx":
        'import Link from "next/link";\n\nexport default function Home() {\n  return (\n    <main>\n      <h1>Learn to build</h1>\n      <Link id="browse" href="/courses">Browse courses</Link>\n    </main>\n  );\n}\n',
      "app/courses/page.jsx":
        'import { COURSES } from "../../lib/courses";\n\nexport const metadata = { title: "Courses" };\n\nexport default function Courses() {\n  return (\n    <main>\n      <h1>Courses</h1>\n      <p id="count">{COURSES.length} courses</p>\n      <ul>\n        {COURSES.map((c) => (\n          <li key={c.id}>{c.title}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    },
    hints: [
      "The layout is done: do the two pages.",
      "On the courses page import COURSES, show COURSES.length, and map to li items.",
      'Export const metadata = { title: "Courses" } from the courses page for its title.',
    ],
    mistakes: ["Typing the number 5 instead of using the length", "Forgetting the page's metadata"],
  },
  {
    id: "next-9-medium",
    module: "next-9",
    difficulty: "medium",
    title: "A student directory",
    text: [
      "The data and API are given: `lib/students.js` and the route handlers `app/api/students/route.js` and `app/api/students/[id]/route.js` (the second answers 404 for an unknown id). You build the pages:",
      '`/students` is an **async server component** that fetches `/api/students` and passes the list to `components/StudentSearch.jsx`, a **client component** with `<input id="q">` that filters by name (ignoring capitals and spaces at the ends); each student is an `<li>` with a `<Link>` to `/students/ID`. `/students/[id]` fetches `/api/students/ID`, shows `<h1>` with the name and `<p id="course">Course: COURSE</p>`, and calls `notFound()` on a 404 (`not-found.jsx` is given). `loading.jsx` is given.',
    ],
    starter: {
      "lib/students.js":
        'export const STUDENTS = [\n  { id: 1, name: "Asha", course: "Next.js" },\n  { id: 2, name: "Ravi", course: "CSS" },\n  { id: 3, name: "Bina", course: "HTML" },\n];\n',
      "app/api/students/route.js":
        'import { STUDENTS } from "../../../lib/students";\n\nexport async function GET() {\n  return Response.json(STUDENTS);\n}\n',
      "app/api/students/[id]/route.js":
        'import { STUDENTS } from "../../../../lib/students";\n\nexport async function GET(request, { params }) {\n  const { id } = await params;\n  const student = STUDENTS.find((s) => s.id === Number(id));\n  if (!student) return Response.json({ error: "Not found" }, { status: 404 });\n  return Response.json(student);\n}\n',
      "app/not-found.jsx":
        'export default function NotFound() {\n  return <p id="nf">No such student</p>;\n}\n',
      "app/loading.jsx":
        'export default function Loading() {\n  return <p id="status">Loading...</p>;\n}\n',
      "app/page.jsx": HOME,
      "app/students/page.jsx":
        "export default async function Students() {\n  return <main></main>;\n}\n",
      "components/StudentSearch.jsx":
        "export default function StudentSearch({ students }) {\n  return <div></div>;\n}\n",
      "app/students/[id]/page.jsx":
        "export default async function Student({ params }) {\n  return <main></main>;\n}\n",
    },
    visible: [
      scenarioWith("Loading", [], [{ selector: "#status", text: "Loading..." }], {
        at: "/students",
      }),
      scenarioWith("The list", [{ respond: true }], [{ selector: "li", count: 3 }], {
        at: "/students",
      }),
      scenarioWith(
        "Searching",
        [{ respond: true }, { type: "#q", text: "RA" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", includes: "Ravi" },
        ],
        { at: "/students" },
      ),
    ],
    hidden: [
      scenarioWith(
        "A student page",
        [{ respond: true }],
        [
          { selector: "h1", text: "Bina" },
          { selector: "#course", text: "Course: HTML" },
        ],
        { at: "/students/3" },
      ),
      scenarioWith(
        "An unknown student",
        [{ respond: true }],
        [
          { selector: "#nf", text: "No such student" },
          { selector: "h1", exists: false },
        ],
        { at: "/students/42" },
      ),
      scenarioWith(
        "Following a link",
        [{ respond: true }, { click: "li:nth-of-type(1) a" }, { respond: true }],
        [{ selector: "h1", text: "Asha" }],
        { at: "/students" },
      ),
      scenarioWith(
        "The link addresses",
        [{ respond: true }],
        [{ selector: "li:nth-of-type(2) a", attr: ["href", "/students/2"] }],
        { at: "/students" },
      ),
      scenarioWith(
        "Clearing the search",
        [{ respond: true }, { type: "#q", text: "zzz" }, { type: "#q", text: "" }],
        [{ selector: "li", count: 3 }],
        { at: "/students" },
      ),
    ],
    solution: {
      "lib/students.js":
        'export const STUDENTS = [\n  { id: 1, name: "Asha", course: "Next.js" },\n  { id: 2, name: "Ravi", course: "CSS" },\n  { id: 3, name: "Bina", course: "HTML" },\n];\n',
      "app/api/students/route.js":
        'import { STUDENTS } from "../../../lib/students";\n\nexport async function GET() {\n  return Response.json(STUDENTS);\n}\n',
      "app/api/students/[id]/route.js":
        'import { STUDENTS } from "../../../../lib/students";\n\nexport async function GET(request, { params }) {\n  const { id } = await params;\n  const student = STUDENTS.find((s) => s.id === Number(id));\n  if (!student) return Response.json({ error: "Not found" }, { status: 404 });\n  return Response.json(student);\n}\n',
      "app/not-found.jsx":
        'export default function NotFound() {\n  return <p id="nf">No such student</p>;\n}\n',
      "app/loading.jsx":
        'export default function Loading() {\n  return <p id="status">Loading...</p>;\n}\n',
      "app/page.jsx": HOME,
      "app/students/page.jsx":
        'import StudentSearch from "../../components/StudentSearch";\n\nexport default async function Students() {\n  const res = await fetch("/api/students");\n  if (!res.ok) throw new Error("Could not load students");\n  const students = await res.json();\n  return (\n    <main>\n      <StudentSearch students={students} />\n    </main>\n  );\n}\n',
      "components/StudentSearch.jsx":
        '"use client";\nimport { useState } from "react";\nimport Link from "next/link";\n\nexport default function StudentSearch({ students }) {\n  const [q, setQ] = useState("");\n  const term = q.trim().toLowerCase();\n  const shown = students.filter((s) => s.name.toLowerCase().includes(term));\n  return (\n    <div>\n      <input id="q" value={q} onChange={(e) => setQ(e.target.value)} />\n      <ul>\n        {shown.map((s) => (\n          <li key={s.id}>\n            <Link href={`/students/${s.id}`}>{s.name}</Link>\n          </li>\n        ))}\n      </ul>\n    </div>\n  );\n}\n',
      "app/students/[id]/page.jsx":
        'import { notFound } from "next/navigation";\n\nexport default async function Student({ params }) {\n  const { id } = await params;\n  const res = await fetch(`/api/students/${id}`);\n  if (res.status === 404) notFound();\n  if (!res.ok) throw new Error("Could not load the student");\n  const student = await res.json();\n  return (\n    <main>\n      <h1>{student.name}</h1>\n      <p id="course">Course: {student.course}</p>\n    </main>\n  );\n}\n',
    },
    hints: [
      "The list page is a server component: it fetches and passes the data on as a prop.",
      'The search box needs state, so StudentSearch starts with "use client". It holds the Links too.',
      "The detail page fetches one student: 404 means notFound(), another failure throws.",
    ],
    mistakes: [
      "Making the whole students page a client component",
      "Treating every non-ok answer as not found",
    ],
  },
  {
    id: "next-9-hard",
    module: "next-9",
    difficulty: "hard",
    title: "A small shop with a cart",
    text: [
      "Build a shop. The products and their API are given (`lib/products.js`, `app/api/products/route.js`), and so is `app/layout.jsx`, which wraps every page in your `CartProvider` and shows your `Header`. The cart must live in the layout, so it **survives moving between pages**.",
      '`components/CartProvider.jsx` (client): a context with `items` (each added product is a separate item), `add(product)`, `remove(index)` and `clear()`, and a `useCart()` hook. `components/Header.jsx` (client): `<Link id="cart-link" href="/cart">Cart (N)</Link>` and `<Link id="shop-link" href="/">Shop</Link>`.',
      '`/` (async **server** page) fetches `/api/products` and shows an `<li>` for each: `NAME - PRICE` and `components/AddButton.jsx` (client, `<button className="add">Add</button>` that adds that product). `/cart` (client page): an `<li>` for each item (name and a `<button className="remove">`), `<p id="total">Total: N</p>`, `<button id="clear">Clear</button>`, and `<p id="empty">Your cart is empty</p>` when there is nothing.',
    ],
    starter: {
      "lib/products.js": PRODUCTS_LIB,
      "app/api/products/route.js": PRODUCTS_ROUTE,
      "app/layout.jsx":
        'import CartProvider from "../components/CartProvider";\nimport Header from "../components/Header";\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <CartProvider>\n          <Header />\n          {children}\n        </CartProvider>\n      </body>\n    </html>\n  );\n}\n',
      "components/CartProvider.jsx":
        "export default function CartProvider({ children }) {\n  return children;\n}\n\nexport function useCart() {\n  return { items: [], add() {}, remove() {}, clear() {} };\n}\n",
      "components/Header.jsx": "export default function Header() {\n  return <nav></nav>;\n}\n",
      "components/AddButton.jsx":
        'export default function AddButton({ product }) {\n  return <button className="add">Add</button>;\n}\n',
      "app/page.jsx": "export default async function Page() {\n  return <main></main>;\n}\n",
      "app/cart/page.jsx": "export default function Cart() {\n  return <main></main>;\n}\n",
    },
    visible: [
      scenario(
        "The products",
        [{ respond: true }],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(2)", includes: "Book - 150" },
          { selector: "#cart-link", text: "Cart (0)" },
        ],
      ),
      scenario(
        "Adding to the cart",
        [
          { respond: true },
          { click: "li:nth-of-type(2) .add" },
          { click: "li:nth-of-type(3) .add" },
        ],
        [{ selector: "#cart-link", text: "Cart (2)" }],
      ),
    ],
    hidden: [
      scenario(
        "The cart page",
        [
          { respond: true },
          { click: "li:nth-of-type(1) .add" },
          { click: "li:nth-of-type(3) .add" },
          { click: "#cart-link" },
        ],
        [
          { selector: "li", count: 2 },
          { selector: "#total", text: "Total: 620" },
          { selector: "#empty", exists: false },
        ],
      ),
      scenario(
        "The cart survives moving between pages",
        [
          { respond: true },
          { click: "li:nth-of-type(1) .add" },
          { click: "#cart-link" },
          { click: "#shop-link" },
          { respond: true },
        ],
        [{ selector: "#cart-link", text: "Cart (1)" }],
      ),
      scenario(
        "Removing",
        [
          { respond: true },
          { click: "li:nth-of-type(2) .add" },
          { click: "li:nth-of-type(3) .add" },
          { click: "#cart-link" },
          { click: "li:nth-of-type(1) .remove" },
        ],
        [
          { selector: "li", count: 1 },
          { selector: "#total", text: "Total: 600" },
          { selector: "#cart-link", text: "Cart (1)" },
        ],
      ),
      scenarioWith(
        "An empty cart",
        [],
        [
          { selector: "#empty", text: "Your cart is empty" },
          { selector: "#total", text: "Total: 0" },
          { selector: "li", count: 0 },
        ],
        { at: "/cart" },
      ),
      scenario(
        "Clearing",
        [
          { respond: true },
          { click: "li:nth-of-type(1) .add" },
          { click: "#cart-link" },
          { click: "#clear" },
        ],
        [
          { selector: "#empty", exists: true },
          { selector: "#cart-link", text: "Cart (0)" },
        ],
      ),
      scenario(
        "The same product twice",
        [
          { respond: true },
          { click: "li:nth-of-type(2) .add" },
          { click: "li:nth-of-type(2) .add" },
          { click: "#cart-link" },
        ],
        [
          { selector: "li", count: 2 },
          { selector: "#total", text: "Total: 300" },
        ],
      ),
    ],
    solution: {
      "lib/products.js": PRODUCTS_LIB,
      "app/api/products/route.js": PRODUCTS_ROUTE,
      "app/layout.jsx":
        'import CartProvider from "../components/CartProvider";\nimport Header from "../components/Header";\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <CartProvider>\n          <Header />\n          {children}\n        </CartProvider>\n      </body>\n    </html>\n  );\n}\n',
      "components/CartProvider.jsx":
        '"use client";\nimport { createContext, useContext, useState } from "react";\n\nconst CartContext = createContext(null);\n\nexport default function CartProvider({ children }) {\n  const [items, setItems] = useState([]);\n  const value = {\n    items,\n    add: (product) => setItems((now) => [...now, product]),\n    remove: (index) => setItems((now) => now.filter((_, i) => i !== index)),\n    clear: () => setItems([]),\n  };\n  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;\n}\n\nexport function useCart() {\n  return useContext(CartContext);\n}\n',
      "components/Header.jsx":
        '"use client";\nimport Link from "next/link";\nimport { useCart } from "./CartProvider";\n\nexport default function Header() {\n  const { items } = useCart();\n  return (\n    <nav>\n      <Link id="shop-link" href="/">Shop</Link>\n      <Link id="cart-link" href="/cart">Cart ({items.length})</Link>\n    </nav>\n  );\n}\n',
      "components/AddButton.jsx":
        '"use client";\nimport { useCart } from "./CartProvider";\n\nexport default function AddButton({ product }) {\n  const { add } = useCart();\n  return <button className="add" onClick={() => add(product)}>Add</button>;\n}\n',
      "app/page.jsx":
        'import AddButton from "../components/AddButton";\n\nexport default async function Page() {\n  const res = await fetch("/api/products");\n  const products = await res.json();\n  return (\n    <main>\n      <ul>\n        {products.map((p) => (\n          <li key={p.id}>\n            {p.name} - {p.price}\n            <AddButton product={p} />\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
      "app/cart/page.jsx":
        '"use client";\nimport { useCart } from "../../components/CartProvider";\n\nexport default function Cart() {\n  const { items, remove, clear } = useCart();\n  const total = items.reduce((sum, p) => sum + p.price, 0);\n  return (\n    <main>\n      {items.length === 0 && <p id="empty">Your cart is empty</p>}\n      <ul>\n        {items.map((p, i) => (\n          <li key={i}>\n            {p.name}\n            <button className="remove" onClick={() => remove(i)}>x</button>\n          </li>\n        ))}\n      </ul>\n      <p id="total">Total: {total}</p>\n      <button id="clear" onClick={clear}>Clear</button>\n    </main>\n  );\n}\n',
    },
    hints: [
      "Start with CartProvider: a client component with state and a context. It is in the layout, so it never unmounts.",
      "Header, AddButton and the cart page all use useCart(), so they share the same cart.",
      "The products page is a server component: it fetches, and uses the client AddButton for each product.",
    ],
    mistakes: [
      "Keeping the cart in each page, so it is lost when you move",
      "Using the product id as the key and the remove index, so two of the same product clash",
    ],
  },

  /* ------------------------------------------------------------------ level test */
  {
    id: "next-at-1",
    module: "next-test",
    difficulty: "easy",
    title: "A hero image",
    text: [
      'Show `<h1>Hero</h1>` and an `<Image id="hero">` with `src="/hero.jpg"`, the description `A teacher and a student`, width 640 and height 400.',
    ],
    starter: {
      "app/page.jsx":
        'import Image from "next/image";\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Hero</h1>\n      <Image id="hero" src="/hero.jpg" />\n    </main>\n  );\n}\n',
    },
    visible: [
      scenario(
        "The image",
        [],
        [
          { selector: "#hero", attr: ["src", "/hero.jpg"] },
          { selector: "#hero", attr: ["alt", "A teacher and a student"] },
        ],
      ),
    ],
    hidden: [
      scenario(
        "The size",
        [],
        [
          { selector: "#hero", attr: ["width", "640"] },
          { selector: "#hero", attr: ["height", "400"] },
        ],
      ),
    ],
    solution: {
      "app/page.jsx":
        'import Image from "next/image";\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Hero</h1>\n      <Image id="hero" src="/hero.jpg" alt="A teacher and a student" width={640} height={400} />\n    </main>\n  );\n}\n',
    },
    hints: NONE,
    mistakes: ["No alt"],
  },
  {
    id: "next-at-2",
    module: "next-test",
    difficulty: "easy",
    title: "A word list with an action",
    text: [
      '`lib/words.js` has `words()` and `addWord(word)`. The page shows each word as an `<li>` and a `<form id="form" action={add}>` with `<input id="word" name="word">`. The server action `add` ignores empty text (after trimming), otherwise adds the trimmed word and revalidates `/`.',
    ],
    starter: {
      "lib/words.js":
        "const list = [];\nexport function words() {\n  return list;\n}\nexport function addWord(word) {\n  list.push(word);\n}\n",
      "app/page.jsx": "",
    },
    visible: [
      scenario("Empty", [], [{ selector: "li", count: 0 }]),
      scenario(
        "Adding",
        [{ type: "#word", text: "vue" }, { submit: "#form" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "vue" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Empty text",
        [{ type: "#word", text: "  " }, { submit: "#form" }],
        [{ selector: "li", count: 0 }],
      ),
      scenario(
        "Trimmed",
        [{ type: "#word", text: " next " }, { submit: "#form" }],
        [{ selector: "li", text: "next" }],
      ),
    ],
    solution: {
      "lib/words.js":
        "const list = [];\nexport function words() {\n  return list;\n}\nexport function addWord(word) {\n  list.push(word);\n}\n",
      "app/page.jsx":
        'import { words, addWord } from "../lib/words";\nimport { revalidatePath } from "next/cache";\n\nexport default function Page() {\n  async function add(formData) {\n    "use server";\n    const word = String(formData.get("word") ?? "").trim();\n    if (!word) return;\n    addWord(word);\n    revalidatePath("/");\n  }\n  return (\n    <main>\n      <form id="form" action={add}>\n        <input id="word" name="word" />\n        <button>Add</button>\n      </form>\n      <ul>\n        {words().map((w, i) => (\n          <li key={i}>{w}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    },
    hints: NONE,
    mistakes: ["No name on the input"],
  },
  {
    id: "next-at-3",
    module: "next-test",
    difficulty: "medium",
    title: "Lazy editor",
    text: [
      '`components/Editor.jsx` (given) shows `<textarea id="editor">`. The client page has `<button id="open">Open editor</button>`: until it is clicked there is no editor; after it, the editor shows and the button is gone. Load the editor with `next/dynamic`.',
    ],
    starter: {
      "components/Editor.jsx":
        '"use client";\n\nexport default function Editor() {\n  return <textarea id="editor"></textarea>;\n}\n',
      "app/page.jsx":
        '"use client";\nimport Editor from "../components/Editor";\n\nexport default function Page() {\n  return (\n    <main>\n      <button id="open">Open editor</button>\n      <Editor />\n    </main>\n  );\n}\n',
    },
    visible: [
      scenario(
        "No editor at first",
        [],
        [
          { selector: "#editor", exists: false },
          { selector: "#open", exists: true },
        ],
      ),
      scenario(
        "Opening",
        [{ click: "#open" }],
        [
          { selector: "#editor", exists: true },
          { selector: "#open", exists: false },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Typing works",
        [{ click: "#open" }, { type: "#editor", text: "hello" }],
        [{ selector: "#editor", value: "hello" }],
      ),
    ],
    solution: {
      "components/Editor.jsx":
        '"use client";\n\nexport default function Editor() {\n  return <textarea id="editor"></textarea>;\n}\n',
      "app/page.jsx":
        '"use client";\nimport { useState } from "react";\nimport dynamic from "next/dynamic";\n\nconst Editor = dynamic(() => import("../components/Editor"));\n\nexport default function Page() {\n  const [open, setOpen] = useState(false);\n  return (\n    <main>\n      {!open && <button id="open" onClick={() => setOpen(true)}>Open editor</button>}\n      {open && <Editor />}\n    </main>\n  );\n}\n',
    },
    hints: NONE,
    mistakes: ["Importing Editor at the top"],
  },
  {
    id: "next-at-4",
    module: "next-test",
    difficulty: "medium",
    title: "Show a slice",
    text: [
      '`lib/items.js` has `ITEMS` (8 names). `/items?from=N` shows 3 items starting at the Nth (1 is the first) as `<li>`, and `<p id="range">Items A to B</p>`. A missing or invalid `from` is 1, and a `from` that is too high is the last full page start: the last 3 items (6 to 8).',
    ],
    starter: {
      "lib/items.js": 'export const ITEMS = ["a", "b", "c", "d", "e", "f", "g", "h"];\n',
      "app/items/page.jsx": "",
    },
    visible: [
      scenarioWith(
        "The start",
        [],
        [
          { selector: "li", count: 3 },
          { selector: "#range", text: "Items 1 to 3" },
        ],
        { at: "/items" },
      ),
      scenarioWith(
        "From 4",
        [],
        [
          { selector: "li:nth-of-type(1)", text: "d" },
          { selector: "#range", text: "Items 4 to 6" },
        ],
        { at: "/items?from=4" },
      ),
    ],
    hidden: [
      scenarioWith(
        "Too high",
        [],
        [
          { selector: "#range", text: "Items 6 to 8" },
          { selector: "li", count: 3 },
        ],
        { at: "/items?from=50" },
      ),
      scenarioWith("Invalid", [], [{ selector: "#range", text: "Items 1 to 3" }], {
        at: "/items?from=x",
      }),
      scenarioWith("The end", [], [{ selector: "li:nth-of-type(3)", text: "h" }], {
        at: "/items?from=6",
      }),
    ],
    solution: {
      "lib/items.js": 'export const ITEMS = ["a", "b", "c", "d", "e", "f", "g", "h"];\n',
      "app/items/page.jsx":
        'import { ITEMS } from "../../lib/items";\n\nexport default async function Items({ searchParams }) {\n  const { from } = await searchParams;\n  const last = ITEMS.length - 2;\n  const wanted = Number.parseInt(from ?? "1", 10);\n  const start = Number.isNaN(wanted) ? 1 : Math.min(Math.max(wanted, 1), last);\n  const shown = ITEMS.slice(start - 1, start + 2);\n  return (\n    <main>\n      <p id="range">Items {start} to {start + 2}</p>\n      <ul>\n        {shown.map((item) => (\n          <li key={item}>{item}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    },
    hints: NONE,
    mistakes: ["Forgetting to clamp"],
  },
  {
    id: "next-at-5",
    module: "next-test",
    difficulty: "medium",
    title: "A counter on the server",
    text: [
      '`lib/counter.js` has `get()`, `inc()` and `reset()`. The page shows `<p id="value">N</p>` and two forms with server actions: `<form id="inc-form">` (adds one) and `<form id="reset-form">` (goes back to 0). Revalidate `/` in both.',
    ],
    starter: {
      "lib/counter.js":
        "let n = 0;\nexport function get() {\n  return n;\n}\nexport function inc() {\n  n += 1;\n}\nexport function reset() {\n  n = 0;\n}\n",
      "app/page.jsx": "",
    },
    visible: [
      scenario("Zero", [], [{ selector: "#value", text: "0" }]),
      scenario(
        "Adding",
        [{ submit: "#inc-form" }, { submit: "#inc-form" }],
        [{ selector: "#value", text: "2" }],
      ),
    ],
    hidden: [
      scenario(
        "Reset",
        [{ submit: "#inc-form" }, { submit: "#reset-form" }],
        [{ selector: "#value", text: "0" }],
      ),
      scenario(
        "Again after reset",
        [{ submit: "#inc-form" }, { submit: "#reset-form" }, { submit: "#inc-form" }],
        [{ selector: "#value", text: "1" }],
      ),
    ],
    solution: {
      "lib/counter.js":
        "let n = 0;\nexport function get() {\n  return n;\n}\nexport function inc() {\n  n += 1;\n}\nexport function reset() {\n  n = 0;\n}\n",
      "app/page.jsx":
        'import { get, inc, reset } from "../lib/counter";\nimport { revalidatePath } from "next/cache";\n\nexport default function Page() {\n  async function add() {\n    "use server";\n    inc();\n    revalidatePath("/");\n  }\n  async function clear() {\n    "use server";\n    reset();\n    revalidatePath("/");\n  }\n  return (\n    <main>\n      <p id="value">{get()}</p>\n      <form id="inc-form" action={add}>\n        <button>+1</button>\n      </form>\n      <form id="reset-form" action={clear}>\n        <button>Reset</button>\n      </form>\n    </main>\n  );\n}\n',
    },
    hints: NONE,
    mistakes: ["No revalidatePath"],
  },
  {
    id: "next-at-6",
    module: "next-test",
    difficulty: "hard",
    title: "A wish list that follows you",
    text: [
      'The layout (given) wraps pages in `WishProvider` and shows `Header`. Write `components/WishProvider.jsx` (client): context with `wishes`, `toggle(name)` (adds the name, or removes it if it is there) and `useWishes()`. `Header` shows `<Link id="wishes-link" href="/wishes">Wishes (N)</Link>`. The home page lists `THINGS` (`Pen`, `Book`, `Bag`) as `<li>` with a `<button className="wish">` that says `Wish` or `Unwish`. `/wishes` lists the wished names as `<li>`.',
    ],
    starter: {
      "app/layout.jsx":
        'import WishProvider from "../components/WishProvider";\nimport Header from "../components/Header";\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <WishProvider>\n          <Header />\n          {children}\n        </WishProvider>\n      </body>\n    </html>\n  );\n}\n',
      "components/WishProvider.jsx":
        "export default function WishProvider({ children }) {\n  return children;\n}\n\nexport function useWishes() {\n  return { wishes: [], toggle() {} };\n}\n",
      "components/Header.jsx": "export default function Header() {\n  return <nav></nav>;\n}\n",
      "components/Things.jsx": "export default function Things() {\n  return <ul></ul>;\n}\n",
      "app/page.jsx":
        'import Things from "../components/Things";\n\nexport default function Page() {\n  return <Things />;\n}\n',
      "app/wishes/page.jsx": "export default function Wishes() {\n  return <ul></ul>;\n}\n",
    },
    visible: [
      scenario(
        "The things",
        [],
        [
          { selector: "li", count: 3 },
          { selector: "#wishes-link", text: "Wishes (0)" },
        ],
      ),
      scenario(
        "Wishing",
        [{ click: "li:nth-of-type(2) .wish" }],
        [
          { selector: "#wishes-link", text: "Wishes (1)" },
          { selector: "li:nth-of-type(2) .wish", text: "Unwish" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Unwishing",
        [{ click: "li:nth-of-type(2) .wish" }, { click: "li:nth-of-type(2) .wish" }],
        [
          { selector: "#wishes-link", text: "Wishes (0)" },
          { selector: "li:nth-of-type(2) .wish", text: "Wish" },
        ],
      ),
      scenario(
        "The wishes page",
        [
          { click: "li:nth-of-type(1) .wish" },
          { click: "li:nth-of-type(3) .wish" },
          { click: "#wishes-link" },
        ],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1)", text: "Pen" },
          { selector: "li:nth-of-type(2)", text: "Bag" },
        ],
      ),
      scenarioWith("Empty wishes", [], [{ selector: "li", count: 0 }], { at: "/wishes" }),
    ],
    solution: {
      "app/layout.jsx":
        'import WishProvider from "../components/WishProvider";\nimport Header from "../components/Header";\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <WishProvider>\n          <Header />\n          {children}\n        </WishProvider>\n      </body>\n    </html>\n  );\n}\n',
      "components/WishProvider.jsx":
        '"use client";\nimport { createContext, useContext, useState } from "react";\n\nconst WishContext = createContext(null);\n\nexport default function WishProvider({ children }) {\n  const [wishes, setWishes] = useState([]);\n  const toggle = (name) =>\n    setWishes((now) => (now.includes(name) ? now.filter((w) => w !== name) : [...now, name]));\n  return <WishContext.Provider value={{ wishes, toggle }}>{children}</WishContext.Provider>;\n}\n\nexport function useWishes() {\n  return useContext(WishContext);\n}\n',
      "components/Header.jsx":
        '"use client";\nimport Link from "next/link";\nimport { useWishes } from "./WishProvider";\n\nexport default function Header() {\n  const { wishes } = useWishes();\n  return (\n    <nav>\n      <Link id="wishes-link" href="/wishes">Wishes ({wishes.length})</Link>\n    </nav>\n  );\n}\n',
      "components/Things.jsx":
        '"use client";\nimport { useWishes } from "./WishProvider";\n\nconst THINGS = ["Pen", "Book", "Bag"];\n\nexport default function Things() {\n  const { wishes, toggle } = useWishes();\n  return (\n    <ul>\n      {THINGS.map((name) => (\n        <li key={name}>\n          {name}\n          <button className="wish" onClick={() => toggle(name)}>\n            {wishes.includes(name) ? "Unwish" : "Wish"}\n          </button>\n        </li>\n      ))}\n    </ul>\n  );\n}\n',
      "app/page.jsx":
        'import Things from "../components/Things";\n\nexport default function Page() {\n  return <Things />;\n}\n',
      "app/wishes/page.jsx":
        '"use client";\nimport { useWishes } from "../../components/WishProvider";\n\nexport default function Wishes() {\n  const { wishes } = useWishes();\n  return (\n    <ul>\n      {wishes.map((w) => (\n        <li key={w}>{w}</li>\n      ))}\n    </ul>\n  );\n}\n',
    },
    hints: NONE,
    mistakes: ["The wish list is in a page, so it is lost on navigation"],
  },
];
