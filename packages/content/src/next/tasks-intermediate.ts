import { scenario, scenarioWith } from "../helpers.js";
import type { NextSpec } from "./kit.js";

const NONE: [string, string, string] = ["", "", ""];

const STUDENTS = [
  { id: 1, name: "Asha" },
  { id: 2, name: "Ravi" },
  { id: 3, name: "Bina" },
];
const HOME = "export default function Home() {\n  return <h1>Home</h1>;\n}\n";
const LOADING = 'export default function Loading() {\n  return <p id="status">Loading...</p>;\n}\n';

/** Next.js Intermediate: server and client components, data fetching, route handlers; and the level test. */
export const intermediateSpecs: NextSpec[] = [
  /* ------------------------------------------------- 4: server and client components */
  {
    id: "next-4-easy",
    module: "next-4",
    difficulty: "easy",
    title: "A like button",
    text: [
      "The page `app/page.jsx` is a server component and shows `<h1>Post</h1>` and the `LikeButton`. The button in `components/LikeButton.jsx` shows `Likes: 0`, and each click adds one. It needs state and a click handler, so it must be a client component: finish it.",
    ],
    starter: {
      "app/page.jsx":
        'import LikeButton from "../components/LikeButton";\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Post</h1>\n      <LikeButton />\n    </main>\n  );\n}\n',
      "components/LikeButton.jsx":
        'import { useState } from "react";\n\nexport default function LikeButton() {\n  const [likes, setLikes] = useState(0);\n  return <button id="like" onClick={() => setLikes(likes + 1)}>Likes: {likes}</button>;\n}\n',
    },
    visible: [
      scenario(
        "It starts at zero",
        [],
        [
          { selector: "#like", text: "Likes: 0" },
          { selector: "h1", text: "Post" },
        ],
      ),
      scenario(
        "Clicking adds one",
        [{ click: "#like" }, { click: "#like" }],
        [{ selector: "#like", text: "Likes: 2" }],
      ),
    ],
    hidden: [scenario("The page stays", [{ click: "#like" }], [{ selector: "h1", count: 1 }])],
    solution: {
      "app/page.jsx":
        'import LikeButton from "../components/LikeButton";\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Post</h1>\n      <LikeButton />\n    </main>\n  );\n}\n',
      "components/LikeButton.jsx":
        '"use client";\nimport { useState } from "react";\n\nexport default function LikeButton() {\n  const [likes, setLikes] = useState(0);\n  return <button id="like" onClick={() => setLikes(likes + 1)}>Likes: {likes}</button>;\n}\n',
    },
    hints: [
      "Components are server components unless the file says otherwise.",
      'Add "use client"; as the very first line of components/LikeButton.jsx.',
      "Keep the page as it is: only the button needs the browser.",
    ],
    mistakes: [
      'Adding "use client" to the page instead of the button',
      'Putting "use client" after the imports',
    ],
  },
  {
    id: "next-4-medium",
    module: "next-4",
    difficulty: "medium",
    title: "Filter in the browser, data on the server",
    text: [
      'The page is a server component and already has `COURSES` (a list of `{ id, title }`). It passes them to `CourseFilter` as the `courses` prop. Write `components/CourseFilter.jsx`, a client component with `<input id="q">` and a `<ul>` of `<li>` items with the titles that contain the typed text (ignoring capitals and spaces at the ends).',
      'If nothing matches, show `<p id="none">No courses match</p>`.',
    ],
    starter: {
      "app/page.jsx":
        'import CourseFilter from "../components/CourseFilter";\n\nconst COURSES = [\n  { id: 1, title: "HTML basics" },\n  { id: 2, title: "CSS layouts" },\n  { id: 3, title: "Vue components" },\n  { id: 4, title: "Next.js apps" },\n];\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Courses</h1>\n      <CourseFilter courses={COURSES} />\n    </main>\n  );\n}\n',
      "components/CourseFilter.jsx":
        "export default function CourseFilter({ courses }) {\n  return <div></div>;\n}\n",
    },
    visible: [
      scenario(
        "All of them at first",
        [],
        [
          { selector: "li", count: 4 },
          { selector: "#none", exists: false },
        ],
      ),
      scenario(
        "Filtering",
        [{ type: "#q", text: "css" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "CSS layouts" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Capitals and spaces",
        [{ type: "#q", text: "  NEXT " }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Next.js apps" },
        ],
      ),
      scenario(
        "No match",
        [{ type: "#q", text: "zzz" }],
        [
          { selector: "li", count: 0 },
          { selector: "#none", text: "No courses match" },
        ],
      ),
      scenario(
        "Clearing",
        [
          { type: "#q", text: "css" },
          { type: "#q", text: "" },
        ],
        [{ selector: "li", count: 4 }],
      ),
    ],
    solution: {
      "app/page.jsx":
        'import CourseFilter from "../components/CourseFilter";\n\nconst COURSES = [\n  { id: 1, title: "HTML basics" },\n  { id: 2, title: "CSS layouts" },\n  { id: 3, title: "Vue components" },\n  { id: 4, title: "Next.js apps" },\n];\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Courses</h1>\n      <CourseFilter courses={COURSES} />\n    </main>\n  );\n}\n',
      "components/CourseFilter.jsx":
        '"use client";\nimport { useState } from "react";\n\nexport default function CourseFilter({ courses }) {\n  const [q, setQ] = useState("");\n  const term = q.trim().toLowerCase();\n  const shown = courses.filter((c) => c.title.toLowerCase().includes(term));\n  return (\n    <div>\n      <input id="q" value={q} onChange={(e) => setQ(e.target.value)} />\n      {shown.length === 0 && <p id="none">No courses match</p>}\n      <ul>\n        {shown.map((c) => (\n          <li key={c.id}>{c.title}</li>\n        ))}\n      </ul>\n    </div>\n  );\n}\n',
    },
    hints: [
      'The input needs state, so the file starts with "use client".',
      "Keep the typed text in state, and work out the shown list from courses and the text.",
      "Show the none message when the shown list is empty.",
    ],
    mistakes: [
      "Fetching or filtering in the page, which cannot react to typing",
      "Mutating the courses prop",
    ],
  },
  {
    id: "next-4-hard",
    module: "next-4",
    difficulty: "hard",
    title: "A shell with state that wraps server content",
    text: [
      'Write `components/Shell.jsx`, a client component that renders `<div id="shell" className={theme}>` with `<button id="theme">` and the `children`. The theme starts as `light`; the button toggles it between `light` and `dark`, and its text says `Switch to dark` or `Switch to light`.',
      'The page (a server component) renders `<Shell>` around `<h1>Welcome</h1>` and `<p id="server">Rendered on the server</p>`. These two are passed in as `children`, so they stay server content while the shell has state. The page is given: finish the shell.',
    ],
    starter: {
      "app/page.jsx":
        'import Shell from "../components/Shell";\n\nexport default function Page() {\n  return (\n    <Shell>\n      <h1>Welcome</h1>\n      <p id="server">Rendered on the server</p>\n    </Shell>\n  );\n}\n',
      "components/Shell.jsx":
        'export default function Shell({ children }) {\n  return <div id="shell">{children}</div>;\n}\n',
    },
    visible: [
      scenario(
        "Light at first",
        [],
        [
          { selector: "#shell", hasClass: "light" },
          { selector: "#theme", text: "Switch to dark" },
          { selector: "h1", text: "Welcome" },
        ],
      ),
      scenario(
        "Switching",
        [{ click: "#theme" }],
        [
          { selector: "#shell", hasClass: "dark" },
          { selector: "#theme", text: "Switch to light" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Switching back",
        [{ click: "#theme" }, { click: "#theme" }],
        [
          { selector: "#shell", hasClass: "light" },
          { selector: "#server", text: "Rendered on the server" },
        ],
      ),
      scenario("The children are inside", [], [{ selector: "#shell #server", exists: true }]),
    ],
    solution: {
      "app/page.jsx":
        'import Shell from "../components/Shell";\n\nexport default function Page() {\n  return (\n    <Shell>\n      <h1>Welcome</h1>\n      <p id="server">Rendered on the server</p>\n    </Shell>\n  );\n}\n',
      "components/Shell.jsx":
        '"use client";\nimport { useState } from "react";\n\nexport default function Shell({ children }) {\n  const [theme, setTheme] = useState("light");\n  return (\n    <div id="shell" className={theme}>\n      <button id="theme" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>\n        Switch to {theme === "light" ? "dark" : "light"}\n      </button>\n      {children}\n    </div>\n  );\n}\n',
    },
    hints: [
      "The shell needs state and a click handler, so it is a client component.",
      "Show {children} inside the div: that is how the server content gets in.",
      "The class and the button text both come from the theme state.",
    ],
    mistakes: [
      "Importing the server content into the client component (it can only receive it as children)",
      "Making the page a client component too",
    ],
  },

  /* ----------------------------------------------------------------- 5: data fetching */
  {
    id: "next-5-easy",
    module: "next-5",
    difficulty: "easy",
    title: "A message from the server",
    text: [
      'Write an `async` page that fetches `/api/hello` (it answers `{ "message": "..." }`) and shows `<p id="msg">` with the message. While it waits, `app/loading.jsx` (given) shows `Loading...`.',
    ],
    starter: {
      "app/loading.jsx": LOADING,
      "app/page.jsx": 'export default function Page() {\n  return <p id="msg"></p>;\n}\n',
    },
    visible: [
      scenarioWith(
        "Loading first",
        [],
        [
          { selector: "#status", text: "Loading..." },
          { selector: "#msg", exists: false },
        ],
        { api: { "GET /api/hello": { body: { message: "Namaste" } } } },
      ),
      scenarioWith(
        "Then the message",
        [{ respond: true }],
        [
          { selector: "#msg", text: "Namaste" },
          { selector: "#status", exists: false },
        ],
        { api: { "GET /api/hello": { body: { message: "Namaste" } } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "Another message",
        [{ respond: true }],
        [{ selector: "#msg", text: "Vanakkam" }],
        { api: { "GET /api/hello": { body: { message: "Vanakkam" } } } },
      ),
    ],
    solution: {
      "app/loading.jsx": LOADING,
      "app/page.jsx":
        'export default async function Page() {\n  const res = await fetch("/api/hello");\n  const data = await res.json();\n  return <p id="msg">{data.message}</p>;\n}\n',
    },
    hints: [
      "A server component can be async, so use async function Page().",
      'const res = await fetch("/api/hello"); then await res.json().',
      "Show data.message in the paragraph.",
    ],
    mistakes: [
      "Using useEffect, which a server component cannot use",
      "Forgetting the async keyword",
    ],
  },
  {
    id: "next-5-medium",
    module: "next-5",
    difficulty: "medium",
    title: "Loading, error and empty",
    text: [
      'The students page `app/students/page.jsx` is `async`: it fetches `/api/students`. If the answer is not ok, **throw an error** (`Could not load students`). If the list is empty it shows `<p id="empty">No students yet</p>`. Otherwise a `<ul>` with an `<li>` for each name.',
      'Write `app/students/error.jsx`, a client component that shows `<p id="error">Could not load students</p>` and `<button id="retry">Try again</button>` which calls `reset()`. `loading.jsx` is given.',
    ],
    starter: {
      "app/page.jsx": HOME,
      "app/students/loading.jsx": LOADING,
      "app/students/page.jsx":
        "export default async function Students() {\n  return <main></main>;\n}\n",
      "app/students/error.jsx":
        "export default function Error({ error, reset }) {\n  return <div></div>;\n}\n",
    },
    visible: [
      scenarioWith(
        "A good answer shows the list",
        [{ respond: true }],
        [
          { selector: "li", count: 3 },
          { selector: "#status", exists: false },
          { selector: "#error", exists: false },
        ],
        { at: "/students", api: { "GET /api/students": { body: STUDENTS } } },
      ),
      scenarioWith(
        "An error shows the error page",
        [{ respond: true }],
        [
          { selector: "#error", text: "Could not load students" },
          { selector: "#retry", text: "Try again" },
          { selector: "li", count: 0 },
        ],
        { at: "/students", api: { "GET /api/students": { status: 500, body: {} } } },
      ),
      scenarioWith(
        "An empty list",
        [{ respond: true }],
        [{ selector: "#empty", text: "No students yet" }],
        { at: "/students", api: { "GET /api/students": { body: [] } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "The names",
        [{ respond: true }],
        [{ selector: "li:nth-of-type(2)", text: "Ravi" }],
        { at: "/students", api: { "GET /api/students": { body: STUDENTS } } },
      ),
      scenarioWith("Loading is shown first", [], [{ selector: "#status", text: "Loading..." }], {
        at: "/students",
        api: { "GET /api/students": { body: STUDENTS } },
      }),
      scenarioWith(
        "Trying again asks again",
        [
          { respond: true },
          { click: "#retry" },
          {
            expect: [
              { selector: "#status", text: "Loading..." },
              { selector: "#error", exists: false },
            ],
          },
        ],
        [],
        { at: "/students", api: { "GET /api/students": { status: 500, body: {} } } },
      ),
      scenarioWith(
        "A network failure is an error too",
        [{ respond: true }],
        [{ selector: "#error", exists: true }],
        { at: "/students", api: { "GET /api/students": { error: true } } },
      ),
    ],
    solution: {
      "app/page.jsx": HOME,
      "app/students/loading.jsx": LOADING,
      "app/students/page.jsx":
        'export default async function Students() {\n  const res = await fetch("/api/students");\n  if (!res.ok) throw new Error("Could not load students");\n  const students = await res.json();\n  if (students.length === 0) return <p id="empty">No students yet</p>;\n  return (\n    <ul>\n      {students.map((s) => (\n        <li key={s.id}>{s.name}</li>\n      ))}\n    </ul>\n  );\n}\n',
      "app/students/error.jsx":
        '"use client";\n\nexport default function Error({ error, reset }) {\n  return (\n    <div>\n      <p id="error">Could not load students</p>\n      <button id="retry" onClick={() => reset()}>Try again</button>\n    </div>\n  );\n}\n',
    },
    hints: [
      "fetch does not throw on a 500, so check res.ok yourself and throw.",
      "A thrown error is shown by the nearest error.jsx. That file must be a client component.",
      "reset() draws the page again, which loads the data again.",
    ],
    mistakes: [
      "Not checking res.ok, so a 500 renders an empty page",
      'Forgetting "use client" in error.jsx',
    ],
  },
  {
    id: "next-5-hard",
    module: "next-5",
    difficulty: "hard",
    title: "A product page with every state",
    text: [
      '`/products/[id]` fetches `/api/products/ID`. For a good answer it shows `<h1>` with the name and `<p id="price">Price: PRICE</p>`. If the server answers 404, call `notFound()` (the given `not-found.jsx` shows `#nf`). Any other error status throws, and `error.jsx` (given) shows it. Await `params` to get the id.',
    ],
    starter: {
      "app/page.jsx": HOME,
      "app/not-found.jsx":
        'export default function NotFound() {\n  return <p id="nf">No such product</p>;\n}\n',
      "app/products/[id]/loading.jsx": LOADING,
      "app/products/[id]/error.jsx":
        '"use client";\n\nexport default function Error({ reset }) {\n  return (\n    <div>\n      <p id="error">Something went wrong</p>\n      <button id="retry" onClick={() => reset()}>Try again</button>\n    </div>\n  );\n}\n',
      "app/products/[id]/page.jsx":
        'import { notFound } from "next/navigation";\n\nexport default async function Product({ params }) {\n  return <main></main>;\n}\n',
    },
    visible: [
      scenarioWith(
        "A product",
        [{ respond: true }],
        [
          { selector: "h1", text: "Book" },
          { selector: "#price", text: "Price: 150" },
        ],
        {
          at: "/products/2",
          api: { "GET /api/products/2": { body: { id: 2, name: "Book", price: 150 } } },
        },
      ),
      scenarioWith(
        "Unknown",
        [{ respond: true }],
        [
          { selector: "#nf", text: "No such product" },
          { selector: "h1", exists: false },
        ],
        { at: "/products/9", api: { "GET /api/products/9": { status: 404, body: {} } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "A server error",
        [{ respond: true }],
        [
          { selector: "#error", text: "Something went wrong" },
          { selector: "#nf", exists: false },
        ],
        { at: "/products/2", api: { "GET /api/products/2": { status: 500, body: {} } } },
      ),
      scenarioWith("Loading", [], [{ selector: "#status", text: "Loading..." }], {
        at: "/products/1",
        api: { "GET /api/products/1": { body: { id: 1, name: "Pen", price: 20 } } },
      }),
      scenarioWith(
        "Another product",
        [{ respond: true }],
        [
          { selector: "h1", text: "Pen" },
          { selector: "#price", text: "Price: 20" },
        ],
        {
          at: "/products/1",
          api: { "GET /api/products/1": { body: { id: 1, name: "Pen", price: 20 } } },
        },
      ),
    ],
    solution: {
      "app/page.jsx": HOME,
      "app/not-found.jsx":
        'export default function NotFound() {\n  return <p id="nf">No such product</p>;\n}\n',
      "app/products/[id]/loading.jsx": LOADING,
      "app/products/[id]/error.jsx":
        '"use client";\n\nexport default function Error({ reset }) {\n  return (\n    <div>\n      <p id="error">Something went wrong</p>\n      <button id="retry" onClick={() => reset()}>Try again</button>\n    </div>\n  );\n}\n',
      "app/products/[id]/page.jsx":
        'import { notFound } from "next/navigation";\n\nexport default async function Product({ params }) {\n  const { id } = await params;\n  const res = await fetch(`/api/products/${id}`);\n  if (res.status === 404) notFound();\n  if (!res.ok) throw new Error("Could not load the product");\n  const product = await res.json();\n  return (\n    <main>\n      <h1>{product.name}</h1>\n      <p id="price">Price: {product.price}</p>\n    </main>\n  );\n}\n',
    },
    hints: [
      "Three outcomes: ok (show it), 404 (notFound) and any other failure (throw).",
      "Check res.status === 404 before you check res.ok.",
      "The id comes from await params. Build the address with a template string.",
    ],
    mistakes: [
      "Treating every failure as not found",
      "Checking res.ok first, so a 404 becomes an error instead of notFound()",
    ],
  },

  /* ------------------------------------------------------------------ 6: route handlers */
  {
    id: "next-6-easy",
    module: "next-6",
    difficulty: "easy",
    title: "Your first API",
    text: [
      'The page (given) is a client component that fetches `/api/hello` and shows `<p id="msg">`. Write the route handler in `app/api/hello/route.js`: a `GET` that answers the JSON `{ "message": "Hello, Witness" }`.',
    ],
    starter: {
      "app/page.jsx":
        '"use client";\nimport { useEffect, useState } from "react";\n\nexport default function Page() {\n  const [message, setMessage] = useState("");\n  useEffect(() => {\n    fetch("/api/hello")\n      .then((res) => res.json())\n      .then((data) => setMessage(data.message));\n  }, []);\n  return <p id="msg">{message}</p>;\n}\n',
      "app/api/hello/route.js": "export async function GET() {\n  // Answer with some JSON.\n}\n",
    },
    visible: [
      scenario(
        "The page shows the message",
        [{ respond: true }],
        [{ selector: "#msg", text: "Hello, Witness" }],
      ),
    ],
    hidden: [
      scenarioWith(
        "The same from the address",
        [{ respond: true }],
        [{ selector: "#msg", text: "Hello, Witness" }],
        { at: "/" },
      ),
    ],
    solution: {
      "app/page.jsx":
        '"use client";\nimport { useEffect, useState } from "react";\n\nexport default function Page() {\n  const [message, setMessage] = useState("");\n  useEffect(() => {\n    fetch("/api/hello")\n      .then((res) => res.json())\n      .then((data) => setMessage(data.message));\n  }, []);\n  return <p id="msg">{message}</p>;\n}\n',
      "app/api/hello/route.js":
        'export async function GET() {\n  return Response.json({ message: "Hello, Witness" });\n}\n',
    },
    hints: [
      "A route handler exports a function named after the method: GET.",
      "Return a Response. Response.json(data) makes one with JSON.",
      'return Response.json({ message: "Hello, Witness" });',
    ],
    mistakes: [
      "Returning a plain object instead of a Response",
      "Naming the function get in lower case",
    ],
  },
  {
    id: "next-6-medium",
    module: "next-6",
    difficulty: "medium",
    title: "List and add",
    text: [
      "The page (given) lists the students from `GET /api/students` and has a form that sends `POST /api/students` with `{ name }`. Write `app/api/students/route.js`:",
      '`GET` answers the list. `POST` reads the JSON body, **trims** the name, and if it is empty answers `{ error: "Name is required" }` with status **400**. Otherwise it adds `{ id, name }` (ids go 1, 2, 3...) and answers the new student with status **201**. The list starts with `Asha` and `Ravi`.',
    ],
    starter: {
      "app/page.jsx":
        '"use client";\nimport { useEffect, useState } from "react";\n\nexport default function Page() {\n  const [students, setStudents] = useState([]);\n  const [name, setName] = useState("");\n  const [error, setError] = useState("");\n\n  async function load() {\n    const res = await fetch("/api/students");\n    setStudents(await res.json());\n  }\n  useEffect(() => {\n    load();\n  }, []);\n\n  async function add(event) {\n    event.preventDefault();\n    setError("");\n    const res = await fetch("/api/students", {\n      method: "POST",\n      headers: { "Content-Type": "application/json" },\n      body: JSON.stringify({ name }),\n    });\n    const data = await res.json();\n    if (!res.ok) return setError(data.error);\n    setName("");\n    load();\n  }\n\n  return (\n    <main>\n      <form id="form" onSubmit={add}>\n        <input id="name" value={name} onChange={(e) => setName(e.target.value)} />\n        <button>Add</button>\n      </form>\n      {error && <p id="error">{error}</p>}\n      <ul>\n        {students.map((s) => (\n          <li key={s.id}>{s.name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
      "app/api/students/route.js":
        "export async function GET() {\n  return Response.json([]);\n}\n",
    },
    visible: [
      scenario(
        "The list loads",
        [{ respond: true }],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1)", text: "Asha" },
        ],
      ),
      scenario(
        "Adding a student",
        [
          { respond: true },
          { type: "#name", text: "Bina" },
          { submit: "#form" },
          { respond: true },
          { respond: true },
        ],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(3)", text: "Bina" },
          { selector: "#name", value: "" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "An empty name is refused",
        [{ respond: true }, { type: "#name", text: "   " }, { submit: "#form" }, { respond: true }],
        [
          { selector: "#error", text: "Name is required" },
          { selector: "li", count: 2 },
        ],
      ),
      scenario(
        "The name is trimmed",
        [
          { respond: true },
          { type: "#name", text: "  Meena " },
          { submit: "#form" },
          { respond: true },
          { respond: true },
        ],
        [{ selector: "li:nth-of-type(3)", text: "Meena" }],
      ),
      scenario(
        "The ids count up",
        [
          { respond: true },
          { type: "#name", text: "A" },
          { submit: "#form" },
          { respond: true },
          { respond: true },
          { type: "#name", text: "B" },
          { submit: "#form" },
          { respond: true },
          { respond: true },
        ],
        [
          { selector: "li", count: 4 },
          { selector: "li:nth-of-type(4)", text: "B" },
        ],
      ),
    ],
    solution: {
      "app/page.jsx":
        '"use client";\nimport { useEffect, useState } from "react";\n\nexport default function Page() {\n  const [students, setStudents] = useState([]);\n  const [name, setName] = useState("");\n  const [error, setError] = useState("");\n\n  async function load() {\n    const res = await fetch("/api/students");\n    setStudents(await res.json());\n  }\n  useEffect(() => {\n    load();\n  }, []);\n\n  async function add(event) {\n    event.preventDefault();\n    setError("");\n    const res = await fetch("/api/students", {\n      method: "POST",\n      headers: { "Content-Type": "application/json" },\n      body: JSON.stringify({ name }),\n    });\n    const data = await res.json();\n    if (!res.ok) return setError(data.error);\n    setName("");\n    load();\n  }\n\n  return (\n    <main>\n      <form id="form" onSubmit={add}>\n        <input id="name" value={name} onChange={(e) => setName(e.target.value)} />\n        <button>Add</button>\n      </form>\n      {error && <p id="error">{error}</p>}\n      <ul>\n        {students.map((s) => (\n          <li key={s.id}>{s.name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
      "app/api/students/route.js":
        'const students = [\n  { id: 1, name: "Asha" },\n  { id: 2, name: "Ravi" },\n];\nlet next = 3;\n\nexport async function GET() {\n  return Response.json(students);\n}\n\nexport async function POST(request) {\n  const body = await request.json();\n  const name = String(body?.name ?? "").trim();\n  if (!name) return Response.json({ error: "Name is required" }, { status: 400 });\n  const student = { id: next++, name };\n  students.push(student);\n  return Response.json(student, { status: 201 });\n}\n',
    },
    hints: [
      "Keep the list in a variable outside the functions, so it lasts between requests.",
      "In POST: const body = await request.json(), then trim the name.",
      "Response.json(data, { status: 400 }) sets the status. Use 201 for the created student.",
    ],
    mistakes: [
      "Keeping the list inside GET, so POST adds to a different list",
      "Forgetting the status, so errors answer 200",
    ],
  },
  {
    id: "next-6-hard",
    module: "next-6",
    difficulty: "hard",
    title: "One student: view and delete",
    text: [
      '`lib/db.js` holds the students (`students`) and is shared. `app/api/students/route.js` (given) lists them. The page (given) lists them with a `View` button (`.view`, shows `<p id="detail">NAME (ID)</p>`) and a `Delete` button (`.remove`).',
      'Write `app/api/students/[id]/route.js`: `GET` answers the student, or `{ error: "Not found" }` with status **404**; `DELETE` removes the student and answers `{ ok: true }`, or the same 404 if there is none. The id in the address is text: convert it with `Number()`. `params` is a promise you `await`.',
    ],
    starter: {
      "lib/db.js":
        'export const students = [\n  { id: 1, name: "Asha" },\n  { id: 2, name: "Ravi" },\n  { id: 3, name: "Bina" },\n];\n',
      "app/api/students/route.js":
        'import { students } from "../../../lib/db";\n\nexport async function GET() {\n  return Response.json(students);\n}\n',
      "app/api/students/[id]/route.js":
        "export async function GET(request, { params }) {\n  return Response.json({});\n}\n",
      "app/page.jsx":
        '"use client";\nimport { useEffect, useState } from "react";\n\nexport default function Page() {\n  const [students, setStudents] = useState([]);\n  const [detail, setDetail] = useState("");\n\n  async function load() {\n    const res = await fetch("/api/students");\n    setStudents(await res.json());\n  }\n  useEffect(() => {\n    load();\n  }, []);\n\n  async function view(id) {\n    const res = await fetch(`/api/students/${id}`);\n    const data = await res.json();\n    setDetail(res.ok ? `${data.name} (${data.id})` : data.error);\n  }\n  async function remove(id) {\n    await fetch(`/api/students/${id}`, { method: "DELETE" });\n    load();\n  }\n\n  return (\n    <main>\n      <ul>\n        {students.map((s) => (\n          <li key={s.id}>\n            {s.name}\n            <button className="view" onClick={() => view(s.id)}>View</button>\n            <button className="remove" onClick={() => remove(s.id)}>Delete</button>\n          </li>\n        ))}\n      </ul>\n      <p id="detail">{detail}</p>\n    </main>\n  );\n}\n',
    },
    visible: [
      scenario("The list", [{ respond: true }], [{ selector: "li", count: 3 }]),
      scenario(
        "Viewing one",
        [{ respond: true }, { click: "li:nth-of-type(2) .view" }, { respond: true }],
        [{ selector: "#detail", text: "Ravi (2)" }],
      ),
    ],
    hidden: [
      scenario(
        "Deleting one",
        [
          { respond: true },
          { click: "li:nth-of-type(1) .remove" },
          { respond: true },
          { respond: true },
        ],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1)", includes: "Ravi" },
        ],
      ),
      scenario(
        "A deleted student is gone",
        [
          { respond: true },
          { click: "li:nth-of-type(3) .remove" },
          { respond: true },
          { respond: true },
        ],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(2)", includes: "Ravi" },
        ],
      ),
      scenario(
        "Viewing after a delete",
        [
          { respond: true },
          { click: "li:nth-of-type(1) .remove" },
          { respond: true },
          { respond: true },
          { click: "li:nth-of-type(1) .view" },
          { respond: true },
        ],
        [{ selector: "#detail", text: "Ravi (2)" }],
      ),
    ],
    solution: {
      "lib/db.js":
        'export const students = [\n  { id: 1, name: "Asha" },\n  { id: 2, name: "Ravi" },\n  { id: 3, name: "Bina" },\n];\n',
      "app/api/students/route.js":
        'import { students } from "../../../lib/db";\n\nexport async function GET() {\n  return Response.json(students);\n}\n',
      "app/api/students/[id]/route.js":
        'import { students } from "../../../../lib/db";\n\nexport async function GET(request, { params }) {\n  const { id } = await params;\n  const student = students.find((s) => s.id === Number(id));\n  if (!student) return Response.json({ error: "Not found" }, { status: 404 });\n  return Response.json(student);\n}\n\nexport async function DELETE(request, { params }) {\n  const { id } = await params;\n  const at = students.findIndex((s) => s.id === Number(id));\n  if (at < 0) return Response.json({ error: "Not found" }, { status: 404 });\n  students.splice(at, 1);\n  return Response.json({ ok: true });\n}\n',
      "app/page.jsx":
        '"use client";\nimport { useEffect, useState } from "react";\n\nexport default function Page() {\n  const [students, setStudents] = useState([]);\n  const [detail, setDetail] = useState("");\n\n  async function load() {\n    const res = await fetch("/api/students");\n    setStudents(await res.json());\n  }\n  useEffect(() => {\n    load();\n  }, []);\n\n  async function view(id) {\n    const res = await fetch(`/api/students/${id}`);\n    const data = await res.json();\n    setDetail(res.ok ? `${data.name} (${data.id})` : data.error);\n  }\n  async function remove(id) {\n    await fetch(`/api/students/${id}`, { method: "DELETE" });\n    load();\n  }\n\n  return (\n    <main>\n      <ul>\n        {students.map((s) => (\n          <li key={s.id}>\n            {s.name}\n            <button className="view" onClick={() => view(s.id)}>View</button>\n            <button className="remove" onClick={() => remove(s.id)}>Delete</button>\n          </li>\n        ))}\n      </ul>\n      <p id="detail">{detail}</p>\n    </main>\n  );\n}\n',
    },
    hints: [
      "Import the shared students list from lib/db. From app/api/students/[id] the path goes up four folders.",
      "In both functions: const { id } = await params, then find by Number(id).",
      "For DELETE, find the index and splice it out. Return the 404 answer when there is none.",
    ],
    mistakes: ["Deleting by position instead of by id", "Comparing the text id with a number"],
  },

  /* ------------------------------------------------------------------ level test */
  {
    id: "next-it-1",
    module: "next-test",
    difficulty: "easy",
    title: "A counter in a server page",
    text: [
      'The page shows `<h1>Counter</h1>` and `Counter` from `components/Counter.jsx`, a client component: `<button id="c">Count N</button>`, starting at 0, adding one per click.',
    ],
    starter: {
      "app/page.jsx":
        'import Counter from "../components/Counter";\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Counter</h1>\n      <Counter />\n    </main>\n  );\n}\n',
      "components/Counter.jsx": "",
    },
    visible: [
      scenario("It starts at 0", [], [{ selector: "#c", text: "Count 0" }]),
      scenario(
        "Clicks",
        [{ click: "#c" }, { click: "#c" }, { click: "#c" }],
        [{ selector: "#c", text: "Count 3" }],
      ),
    ],
    hidden: [scenario("The heading is there", [], [{ selector: "h1", text: "Counter" }])],
    solution: {
      "app/page.jsx":
        'import Counter from "../components/Counter";\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Counter</h1>\n      <Counter />\n    </main>\n  );\n}\n',
      "components/Counter.jsx":
        '"use client";\nimport { useState } from "react";\n\nexport default function Counter() {\n  const [n, setN] = useState(0);\n  return <button id="c" onClick={() => setN(n + 1)}>Count {n}</button>;\n}\n',
    },
    hints: NONE,
    mistakes: ["Forgetting use client"],
  },
  {
    id: "next-it-2",
    module: "next-test",
    difficulty: "easy",
    title: "Who am I",
    text: [
      'An async page fetches `/api/me` (`{ name, plan }`) and shows `<p id="name">` and `<p id="plan">Plan: PLAN</p>`. `loading.jsx` shows `<p id="status">Loading...</p>`.',
    ],
    starter: { "app/loading.jsx": LOADING, "app/page.jsx": "" },
    visible: [
      scenarioWith("Loading", [], [{ selector: "#status", text: "Loading..." }], {
        api: { "GET /api/me": { body: { name: "Asha", plan: "pro" } } },
      }),
      scenarioWith(
        "Loaded",
        [{ respond: true }],
        [
          { selector: "#name", text: "Asha" },
          { selector: "#plan", text: "Plan: pro" },
        ],
        { api: { "GET /api/me": { body: { name: "Asha", plan: "pro" } } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "Another person",
        [{ respond: true }],
        [
          { selector: "#name", text: "Ravi" },
          { selector: "#plan", text: "Plan: free" },
        ],
        { api: { "GET /api/me": { body: { name: "Ravi", plan: "free" } } } },
      ),
    ],
    solution: {
      "app/loading.jsx": LOADING,
      "app/page.jsx":
        'export default async function Page() {\n  const res = await fetch("/api/me");\n  const me = await res.json();\n  return (\n    <main>\n      <p id="name">{me.name}</p>\n      <p id="plan">Plan: {me.plan}</p>\n    </main>\n  );\n}\n',
    },
    hints: NONE,
    mistakes: ["Using useEffect in a server page"],
  },
  {
    id: "next-it-3",
    module: "next-test",
    difficulty: "medium",
    title: "A square API",
    text: [
      'Write `app/api/square/route.js`. `GET /api/square?n=5` answers `{ "result": 25 }`. If `n` is missing or not a number, answer `{ "error": "n must be a number" }` with status 400. The page (given) has `<input id="n">`, `<button id="go">` and shows `<p id="out">`.',
    ],
    starter: {
      "app/page.jsx":
        '"use client";\nimport { useState } from "react";\n\nexport default function Page() {\n  const [n, setN] = useState("");\n  const [out, setOut] = useState("");\n  async function go() {\n    const res = await fetch(`/api/square?n=${n}`);\n    const data = await res.json();\n    setOut(res.ok ? String(data.result) : data.error);\n  }\n  return (\n    <main>\n      <input id="n" value={n} onChange={(e) => setN(e.target.value)} />\n      <button id="go" onClick={go}>Square</button>\n      <p id="out">{out}</p>\n    </main>\n  );\n}\n',
      "app/api/square/route.js":
        "export async function GET(request) {\n  return Response.json({});\n}\n",
    },
    visible: [
      scenario(
        "Five",
        [{ type: "#n", text: "5" }, { click: "#go" }, { respond: true }],
        [{ selector: "#out", text: "25" }],
      ),
      scenario(
        "Not a number",
        [{ type: "#n", text: "abc" }, { click: "#go" }, { respond: true }],
        [{ selector: "#out", text: "n must be a number" }],
      ),
    ],
    hidden: [
      scenario(
        "Negative",
        [{ type: "#n", text: "-3" }, { click: "#go" }, { respond: true }],
        [{ selector: "#out", text: "9" }],
      ),
      scenario(
        "Missing",
        [{ click: "#go" }, { respond: true }],
        [{ selector: "#out", text: "n must be a number" }],
      ),
      scenario(
        "Decimal",
        [{ type: "#n", text: "1.5" }, { click: "#go" }, { respond: true }],
        [{ selector: "#out", text: "2.25" }],
      ),
    ],
    solution: {
      "app/page.jsx":
        '"use client";\nimport { useState } from "react";\n\nexport default function Page() {\n  const [n, setN] = useState("");\n  const [out, setOut] = useState("");\n  async function go() {\n    const res = await fetch(`/api/square?n=${n}`);\n    const data = await res.json();\n    setOut(res.ok ? String(data.result) : data.error);\n  }\n  return (\n    <main>\n      <input id="n" value={n} onChange={(e) => setN(e.target.value)} />\n      <button id="go" onClick={go}>Square</button>\n      <p id="out">{out}</p>\n    </main>\n  );\n}\n',
      "app/api/square/route.js":
        'export async function GET(request) {\n  const raw = request.nextUrl.searchParams.get("n");\n  const n = raw === null || raw.trim() === "" ? NaN : Number(raw);\n  if (Number.isNaN(n)) return Response.json({ error: "n must be a number" }, { status: 400 });\n  return Response.json({ result: n * n });\n}\n',
    },
    hints: NONE,
    mistakes: ['Number("") is 0, so an empty n looks valid'],
  },
  {
    id: "next-it-4",
    module: "next-test",
    difficulty: "medium",
    title: "Stats with an error page",
    text: [
      'An async page `/` fetches `/api/stats` (`{ visits }`) and shows `<p id="visits">Visits: N</p>`. If the answer is not ok it throws. Write `app/error.jsx` (client): `<p id="error">Could not load stats</p>` and a `<button id="retry">` that calls `reset()`. `loading.jsx` is given.',
    ],
    starter: { "app/loading.jsx": LOADING, "app/page.jsx": "", "app/error.jsx": "" },
    visible: [
      scenarioWith(
        "The stats",
        [{ respond: true }],
        [{ selector: "#visits", text: "Visits: 42" }],
        { api: { "GET /api/stats": { body: { visits: 42 } } } },
      ),
      scenarioWith(
        "An error",
        [{ respond: true }],
        [{ selector: "#error", text: "Could not load stats" }],
        { api: { "GET /api/stats": { status: 500, body: {} } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "Retry loads again",
        [
          { respond: true },
          { click: "#retry" },
          { expect: [{ selector: "#status", exists: true }] },
        ],
        [],
        { api: { "GET /api/stats": { status: 500, body: {} } } },
      ),
      scenarioWith(
        "Zero visits",
        [{ respond: true }],
        [{ selector: "#visits", text: "Visits: 0" }],
        { api: { "GET /api/stats": { body: { visits: 0 } } } },
      ),
    ],
    solution: {
      "app/loading.jsx": LOADING,
      "app/page.jsx":
        'export default async function Page() {\n  const res = await fetch("/api/stats");\n  if (!res.ok) throw new Error("Could not load stats");\n  const { visits } = await res.json();\n  return <p id="visits">Visits: {visits}</p>;\n}\n',
      "app/error.jsx":
        '"use client";\n\nexport default function Error({ reset }) {\n  return (\n    <div>\n      <p id="error">Could not load stats</p>\n      <button id="retry" onClick={() => reset()}>Try again</button>\n    </div>\n  );\n}\n',
    },
    hints: NONE,
    mistakes: ["Forgetting use client in error.jsx"],
  },
  {
    id: "next-it-5",
    module: "next-test",
    difficulty: "medium",
    title: "A tab bar in the browser",
    text: [
      'The server page passes `TABS` (`[{ id, label, body }]`) to `Tabs` in `components/Tabs.jsx`. Write it: one `<button className="tab">` for each tab, and `<p id="panel">` showing the body of the chosen tab. The first tab is chosen at first, and the chosen button also has the class `active`.',
    ],
    starter: {
      "app/page.jsx":
        'import Tabs from "../components/Tabs";\n\nconst TABS = [\n  { id: "a", label: "One", body: "First panel" },\n  { id: "b", label: "Two", body: "Second panel" },\n  { id: "c", label: "Three", body: "Third panel" },\n];\n\nexport default function Page() {\n  return <Tabs tabs={TABS} />;\n}\n',
      "components/Tabs.jsx": "",
    },
    visible: [
      scenario(
        "The first tab",
        [],
        [
          { selector: ".tab", count: 3 },
          { selector: "#panel", text: "First panel" },
          { selector: ".tab:nth-of-type(1)", hasClass: "active" },
        ],
      ),
      scenario(
        "The third tab",
        [{ click: ".tab:nth-of-type(3)" }],
        [{ selector: "#panel", text: "Third panel" }],
      ),
    ],
    hidden: [
      scenario(
        "Only one is active",
        [{ click: ".tab:nth-of-type(2)" }],
        [
          { selector: ".active", count: 1 },
          { selector: ".tab:nth-of-type(2)", hasClass: "active" },
        ],
      ),
    ],
    solution: {
      "app/page.jsx":
        'import Tabs from "../components/Tabs";\n\nconst TABS = [\n  { id: "a", label: "One", body: "First panel" },\n  { id: "b", label: "Two", body: "Second panel" },\n  { id: "c", label: "Three", body: "Third panel" },\n];\n\nexport default function Page() {\n  return <Tabs tabs={TABS} />;\n}\n',
      "components/Tabs.jsx":
        '"use client";\nimport { useState } from "react";\n\nexport default function Tabs({ tabs }) {\n  const [current, setCurrent] = useState(tabs[0].id);\n  const chosen = tabs.find((t) => t.id === current);\n  return (\n    <div>\n      {tabs.map((t) => (\n        <button key={t.id} className={t.id === current ? "tab active" : "tab"} onClick={() => setCurrent(t.id)}>\n          {t.label}\n        </button>\n      ))}\n      <p id="panel">{chosen.body}</p>\n    </div>\n  );\n}\n',
    },
    hints: NONE,
    mistakes: ["Keeping the chosen tab in the server page"],
  },
  {
    id: "next-it-6",
    module: "next-test",
    difficulty: "hard",
    title: "A notes API",
    text: [
      'Write `app/api/notes/route.js`: `GET` answers the notes (empty at first); `POST` reads `{ text }`, trims it, and answers `{ error: "Text is required" }` with status 400 if it is empty or longer than 100 characters, otherwise adds `{ id, text }` (ids from 1) and answers it with status 201. The page (given) shows the list `<li>`, an error `<p id="error">`, and a form (`#form`, `<input id="text">`).',
    ],
    starter: {
      "app/page.jsx":
        '"use client";\nimport { useEffect, useState } from "react";\n\nexport default function Page() {\n  const [notes, setNotes] = useState([]);\n  const [text, setText] = useState("");\n  const [error, setError] = useState("");\n  async function load() {\n    setNotes(await (await fetch("/api/notes")).json());\n  }\n  useEffect(() => {\n    load();\n  }, []);\n  async function add(event) {\n    event.preventDefault();\n    setError("");\n    const res = await fetch("/api/notes", {\n      method: "POST",\n      headers: { "Content-Type": "application/json" },\n      body: JSON.stringify({ text }),\n    });\n    const data = await res.json();\n    if (!res.ok) return setError(data.error);\n    setText("");\n    load();\n  }\n  return (\n    <main>\n      <form id="form" onSubmit={add}>\n        <input id="text" value={text} onChange={(e) => setText(e.target.value)} />\n        <button>Add</button>\n      </form>\n      {error && <p id="error">{error}</p>}\n      <ul>\n        {notes.map((n) => (\n          <li key={n.id}>{n.text}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
      "app/api/notes/route.js": "export async function GET() {\n  return Response.json([]);\n}\n",
    },
    visible: [
      scenario("Empty at first", [{ respond: true }], [{ selector: "li", count: 0 }]),
      scenario(
        "Adding a note",
        [
          { respond: true },
          { type: "#text", text: "Buy milk" },
          { submit: "#form" },
          { respond: true },
          { respond: true },
        ],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Buy milk" },
        ],
      ),
    ],
    hidden: [
      scenario(
        "Empty text",
        [{ respond: true }, { type: "#text", text: "  " }, { submit: "#form" }, { respond: true }],
        [
          { selector: "#error", text: "Text is required" },
          { selector: "li", count: 0 },
        ],
      ),
      scenario(
        "Too long",
        [
          { respond: true },
          { type: "#text", text: "x".repeat(101) },
          { submit: "#form" },
          { respond: true },
        ],
        [{ selector: "#error", text: "Text is required" }],
      ),
      scenario(
        "Exactly 100",
        [
          { respond: true },
          { type: "#text", text: "y".repeat(100) },
          { submit: "#form" },
          { respond: true },
          { respond: true },
        ],
        [{ selector: "li", count: 1 }],
      ),
      scenario(
        "Two notes",
        [
          { respond: true },
          { type: "#text", text: "one" },
          { submit: "#form" },
          { respond: true },
          { respond: true },
          { type: "#text", text: "two" },
          { submit: "#form" },
          { respond: true },
          { respond: true },
        ],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(2)", text: "two" },
        ],
      ),
    ],
    solution: {
      "app/page.jsx":
        '"use client";\nimport { useEffect, useState } from "react";\n\nexport default function Page() {\n  const [notes, setNotes] = useState([]);\n  const [text, setText] = useState("");\n  const [error, setError] = useState("");\n  async function load() {\n    setNotes(await (await fetch("/api/notes")).json());\n  }\n  useEffect(() => {\n    load();\n  }, []);\n  async function add(event) {\n    event.preventDefault();\n    setError("");\n    const res = await fetch("/api/notes", {\n      method: "POST",\n      headers: { "Content-Type": "application/json" },\n      body: JSON.stringify({ text }),\n    });\n    const data = await res.json();\n    if (!res.ok) return setError(data.error);\n    setText("");\n    load();\n  }\n  return (\n    <main>\n      <form id="form" onSubmit={add}>\n        <input id="text" value={text} onChange={(e) => setText(e.target.value)} />\n        <button>Add</button>\n      </form>\n      {error && <p id="error">{error}</p>}\n      <ul>\n        {notes.map((n) => (\n          <li key={n.id}>{n.text}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
      "app/api/notes/route.js":
        'const notes = [];\nlet next = 1;\n\nexport async function GET() {\n  return Response.json(notes);\n}\n\nexport async function POST(request) {\n  const body = await request.json();\n  const text = String(body?.text ?? "").trim();\n  if (!text || text.length > 100)\n    return Response.json({ error: "Text is required" }, { status: 400 });\n  const note = { id: next++, text };\n  notes.push(note);\n  return Response.json(note, { status: 201 });\n}\n',
    },
    hints: NONE,
    mistakes: ["Allowing 101 characters"],
  },
];
