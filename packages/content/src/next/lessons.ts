import type { Lesson } from "@witness/shared";
import { list, p, tip, warn } from "../helpers.js";
import { file, jsxCode, lesson } from "./kit.js";

/** Next.js (App Router): nine modules, two lessons each. */
export const nextLessons: Lesson[] = [
  /* ------------------------------------------------------------ 1: pages and routes */
  lesson(
    "next-1-1",
    "Folders are pages",
    10,
    [
      p(
        "**Next.js** is React with a router, a server and a build tool built in. The big idea of its App Router is that **the folders in `app/` are the addresses of your site**. You do not write a list of routes: you make a folder, and put a file called `page.jsx` in it.",
      ),
      file(
        "app/page.jsx   ->  /",
        "export default function Home() {\n  return <h1>Welcome to Witness</h1>;\n}",
      ),
      file(
        "app/about/page.jsx   ->  /about",
        "export default function About() {\n  return <h1>About us</h1>;\n}",
      ),
      list([
        "`app/page.jsx` is the home page, at `/`.",
        "`app/about/page.jsx` is the page at `/about`; `app/courses/react/page.jsx` is `/courses/react`.",
        "A page is a React component that is the **default export** of `page.jsx`.",
        "Only a file named `page.jsx` becomes a page. Other files in the folder (such as `Card.jsx`) are ordinary components that pages can import.",
      ]),
      warn(
        "A folder without a `page.jsx` is not a page. Visiting its address shows the 404 page, even if it has other files in it.",
      ),
    ],
    {
      code: "export default function Home() {\n  return (\n    <main>\n      <h1>Welcome to Witness</h1>\n      <p>This is app/page.jsx, the page at /.</p>\n    </main>\n  );\n}\n",
      prompt: "Change the heading, then add a second paragraph.",
    },
    [
      [
        "Which file is the page at `/courses`?",
        ["app/courses.jsx", "app/courses/page.jsx", "app/courses/index.jsx", "pages/courses.jsx"],
        1,
        "The folder gives the address, and the file inside must be called page.jsx.",
      ],
      [
        "What does a `page.jsx` file export?",
        [
          "A named function",
          "A React component as its default export",
          "A route object",
          "A string",
        ],
        1,
        "The page is the default export, an ordinary React component.",
      ],
    ],
  ),
  lesson(
    "next-1-2",
    "Moving between pages",
    10,
    [
      p(
        "A plain `<a href>` asks the server for a whole new page. In Next.js you use `<Link>` from `next/link`: it changes the page **without reloading**, and keeps the parts that stay the same.",
      ),
      file(
        "app/page.jsx",
        'import Link from "next/link";\n\nexport default function Home() {\n  return (\n    <main>\n      <h1>Home</h1>\n      <Link href="/about">About us</Link>\n    </main>\n  );\n}',
      ),
      list([
        "`href` is the address, as written in the browser: `/about`, `/courses/react`.",
        "`<Link>` draws a normal `<a>`, so it is a real link: it can be opened in a new tab and search engines can follow it.",
        "Use a plain `<a>` only for addresses on other websites.",
      ]),
      p(
        "Code can also move the visitor, for example after a form is sent: `useRouter()` from `next/navigation` gives `push('/path')`. That is a **client** feature, so the file needs `\"use client\"` (module 4).",
      ),
      tip(
        "Making a page is two steps: a folder with a `page.jsx`, then a `<Link>` that points to it.",
      ),
    ],
    {
      code: 'import Link from "next/link";\n\nexport default function Home() {\n  return (\n    <main>\n      <h1>Home</h1>\n      <Link href="/about">About us</Link>\n    </main>\n  );\n}\n',
      prompt:
        "Add a second link to `/contact`. (The page does not exist yet, so the link shows the 404 page.)",
    },
    [
      [
        "Why use `<Link>` and not `<a href>` for your own pages?",
        [
          "It looks nicer",
          "It changes the page without reloading the whole app",
          "`a` is not allowed in React",
          "It is required for SEO",
        ],
        1,
        "Link keeps the app running and swaps only what changed.",
      ],
      [
        "Where do you import `Link` from?",
        ['"react"', '"next/link"', '"next/router"', '"next/navigation"'],
        1,
        '`import Link from "next/link"`: it is a default export.',
      ],
    ],
  ),

  /* ----------------------------------------------------- 2: layouts and navigation */
  lesson(
    "next-2-1",
    "Layouts: the frame around pages",
    12,
    [
      p(
        "Every page of a site usually shares a frame: a header, a menu, a footer. A **layout** is that frame. `app/layout.jsx` wraps every page, and it **stays on screen while the page inside it changes**.",
      ),
      file(
        "app/layout.jsx",
        'import Link from "next/link";\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <nav>\n          <Link href="/">Home</Link>\n          <Link href="/about">About</Link>\n        </nav>\n        {children}\n      </body>\n    </html>\n  );\n}',
        "The root layout",
      ),
      list([
        "The **root layout** must have the `<html>` and `<body>` tags. It is the only place they are written.",
        "`children` is the page (or the next layout) inside. Put it where the page should appear.",
        "A folder can have its own `layout.jsx` too: `app/courses/layout.jsx` wraps only the pages under `/courses`, inside the root layout.",
      ]),
      p(
        "Because a layout is not rebuilt when you move between pages, anything in it (a typed search box, an open menu) keeps its state.",
      ),
    ],
    {
      code: "export default function Page() {\n  return (\n    <main>\n      <h1>A page</h1>\n      <p>In a real project, app/layout.jsx adds the menu around this page.</p>\n    </main>\n  );\n}\n",
      prompt:
        "Think about what you would put in a layout, then try the tasks, where you write one.",
    },
    [
      [
        "What is `children` in a layout?",
        [
          "The layout's CSS",
          "The page (or nested layout) that goes inside",
          "A list of links",
          "The page title",
        ],
        1,
        "A layout receives the page it wraps as `children`.",
      ],
      [
        "Which layout must contain `<html>` and `<body>`?",
        ["Every layout", "The root layout, app/layout.jsx", "Only pages", "No layout"],
        1,
        "There is one html and one body, so only the root layout writes them.",
      ],
    ],
  ),
  lesson(
    "next-2-2",
    "Titles, loading and not found",
    10,
    [
      p(
        "Besides `page.jsx` and `layout.jsx`, Next.js reads a few other special file names. Each does one job.",
      ),
      list([
        '`metadata` (an exported object) sets the page title and description. A layout can give a **template**: `title: { template: "%s | Witness", default: "Witness" }`.',
        "`loading.jsx` is shown while the page is fetching its data.",
        "`not-found.jsx` is shown when no page matches the address, or when a page calls `notFound()`.",
        "`error.jsx` is shown if the page crashes, with a button to try again.",
      ]),
      file(
        "app/courses/page.jsx",
        'export const metadata = { title: "Courses" };\n\nexport default function Courses() {\n  return <h1>Courses</h1>;\n}',
        "The tab says: Courses | Witness",
      ),
      file(
        "app/not-found.jsx",
        "export default function NotFound() {\n  return <p>We could not find that page.</p>;\n}",
      ),
      tip(
        "A good 404 page says what happened and where to go next. A link to the home page is enough.",
      ),
    ],
    {
      code: 'export const metadata = { title: "My page" };\n\nexport default function Page() {\n  return <h1>Look at the tab title</h1>;\n}\n',
      prompt: "Change the title and run it again.",
    },
    [
      [
        "Which file is shown while a page is loading its data?",
        ["wait.jsx", "loading.jsx", "spinner.jsx", "suspense.jsx"],
        1,
        "loading.jsx sits next to page.jsx and shows until the page is ready.",
      ],
      [
        "What does `notFound()` do?",
        [
          "Deletes the page",
          "Shows the nearest not-found.jsx",
          "Redirects to the home page",
          "Writes a log",
        ],
        1,
        "Call it when something does not exist, such as a student with an unknown id.",
      ],
    ],
  ),

  /* -------------------------------------------------------------- 3: dynamic routes */
  lesson(
    "next-3-1",
    "Dynamic routes",
    12,
    [
      p(
        "You cannot make a folder for every student. A folder named in **square brackets** matches any value, and gives the value to the page as a **param**.",
      ),
      file(
        "app/students/[id]/page.jsx   ->  /students/1, /students/2, ...",
        "export default async function Student({ params }) {\n  const { id } = await params;\n  return <h1>Student {id}</h1>;\n}",
      ),
      list([
        '`[id]` matches one piece of the address: `/students/7` gives `id` of `"7"`.',
        "In recent versions of Next.js `params` is a **promise**, so you `await` it. (Here it also works as a plain object.)",
        "Params are always **text**. Convert with `Number(id)` when you need a number.",
        '`[...slug]` matches many pieces: `/docs/a/b` gives `slug` of `["a", "b"]`.',
      ]),
      p(
        'The page gets a second prop, `searchParams`, for the part after the `?`: `/students?sort=name` gives `{ sort: "name" }`.',
      ),
      warn(
        "A param is whatever the visitor typed. Never trust it: check that the student exists, and call `notFound()` if not.",
      ),
    ],
    {
      code: "export default function Page() {\n  return <p>Dynamic routes need a folder like app/students/[id]/page.jsx. Try the tasks to build one.</p>;\n}\n",
      prompt: "Read the lesson, then try the first task of this module.",
    },
    [
      [
        "Which folder matches `/students/7`?",
        [
          "app/students/page.jsx",
          "app/students/[id]/page.jsx",
          "app/students/:id/page.jsx",
          "app/students/id/page.jsx",
        ],
        1,
        "Square brackets make the folder a dynamic segment.",
      ],
      [
        "What type is `id` in `/students/7`?",
        ["A number", "A string", "A boolean", "An array"],
        1,
        "Addresses are text. Convert it yourself.",
      ],
    ],
  ),
  lesson(
    "next-3-2",
    "Search params and links to pages",
    10,
    [
      p(
        "Not everything belongs in the path. Filters, sorting and page numbers go in the **query**: `/courses?level=advanced&page=2`.",
      ),
      file(
        "app/courses/page.jsx",
        'export default async function Courses({ searchParams }) {\n  const { level = "all" } = await searchParams;\n  return <h1>Level: {level}</h1>;\n}',
      ),
      list([
        "A page that reads `searchParams` is built **when it is asked for**, since it depends on the address.",
        'Link to a filtered list with `<Link href="/courses?level=advanced">`, or with an object: `href={{ pathname: "/courses", query: { level: "advanced" } }}`.',
        "In a client component, read the query with `useSearchParams()` from `next/navigation`.",
        "`usePathname()` gives the path, handy to highlight the menu link of the current page.",
      ]),
      tip(
        "Put it in the path if it names a thing (a student, a course). Put it in the query if it only changes how a list looks.",
      ),
    ],
    {
      code: "export default function Page() {\n  return <p>Pages that read searchParams get them as a prop.</p>;\n}\n",
      prompt: "Think of two examples that belong in the query and two that belong in the path.",
    },
    [
      [
        "Where does `?sort=name` end up in a page?",
        ["In `params`", "In `searchParams`", "In `children`", "In `metadata`"],
        1,
        "params is for the path segments, searchParams for the query.",
      ],
      [
        "Which is a good use of the query?",
        [
          "The id of a student",
          "Sorting a list by name",
          "The name of a course page",
          "The home page",
        ],
        1,
        "A query changes how a page looks; the path says which page it is.",
      ],
    ],
  ),

  /* ------------------------------------------------- 4: server and client components */
  lesson(
    "next-4-1",
    "Server components, the default",
    12,
    [
      p(
        "In the App Router every component is a **Server Component** unless you say otherwise. It runs on the server, once, and sends the finished HTML. The visitor downloads no JavaScript for it.",
      ),
      list([
        "A server component can be `async`: it can `await` a database or a `fetch` right in the component.",
        "It can read secrets (an API key) because its code never reaches the browser.",
        "It **cannot** use state, effects or event handlers: there is no browser to click in.",
      ]),
      jsxCode(
        '// A server component: fetches data, no state, no clicks\nexport default async function Courses() {\n  const res = await fetch("https://example.com/api/courses");\n  const courses = await res.json();\n  return (\n    <ul>\n      {courses.map((c) => (\n        <li key={c.id}>{c.title}</li>\n      ))}\n    </ul>\n  );\n}',
      ),
      warn(
        'Using `useState` or `onClick` in a server component is an error: "You\'re importing a component that needs useState. It only works in a Client Component".',
      ),
    ],
    {
      code: 'export default function Page() {\n  const now = "built on the server";\n  return <p>This page is a server component, {now}.</p>;\n}\n',
      prompt:
        "Try adding `onClick={() => alert(1)}` to the paragraph and see the error, then undo it.",
    },
    [
      [
        "What can a server component do that a client component cannot?",
        [
          "Use `useState`",
          "Be `async` and fetch data directly",
          "Handle clicks",
          "Read the window size",
        ],
        1,
        "Server components run before the page is sent, so they can await data.",
      ],
      [
        "Which of these is NOT allowed in a server component?",
        ["`await fetch(...)`", "Reading an environment secret", "`useState`", "Returning JSX"],
        2,
        "State belongs to client components.",
      ],
    ],
  ),
  lesson(
    "next-4-2",
    "Client components",
    12,
    [
      p(
        'When a piece needs a browser (a click, a typed value, state), mark its file with `"use client"` as the **first line**.',
      ),
      file(
        "components/LikeButton.jsx",
        '"use client";\nimport { useState } from "react";\n\nexport default function LikeButton() {\n  const [likes, setLikes] = useState(0);\n  return <button onClick={() => setLikes(likes + 1)}>Likes: {likes}</button>;\n}',
        "A client component",
      ),
      list([
        '`"use client"` marks a **boundary**: this file, and everything it imports, is sent to the browser.',
        "A server component can import and render a client component. The server component stays on the server.",
        "Keep client components **small and low** in the tree: make the button a client component, not the whole page.",
        "A client component cannot import a server component, but it can receive one as `children`.",
      ]),
      tip(
        'Start with server components, and add "use client" only to the smallest piece that needs it.',
      ),
    ],
    {
      code: '"use client";\nimport { useState } from "react";\n\nexport default function Page() {\n  const [n, setN] = useState(0);\n  return <button onClick={() => setN(n + 1)}>Count {n}</button>;\n}\n',
      prompt: "Remove the first line and see the error that Next.js gives. Put it back.",
    },
    [
      [
        'Where does `"use client"` go?',
        [
          "At the end of the file",
          "As the first line of the file",
          "In next.config.js",
          "On each hook",
        ],
        1,
        "It must come before everything else, even imports.",
      ],
      [
        "A page needs one like button. What is the best choice?",
        [
          "Make the whole page a client component",
          "Make only the like button a client component",
          "Use `onClick` in the page",
          "Put the button in the layout",
        ],
        1,
        "Keeping the boundary small sends less JavaScript.",
      ],
    ],
  ),

  /* ----------------------------------------------------------------- 5: data fetching */
  lesson(
    "next-5-1",
    "Fetching data on the server",
    12,
    [
      p(
        "Because a server component can be `async`, getting data is as plain as reading a file: `await` it.",
      ),
      file(
        "app/students/page.jsx",
        'export default async function Students() {\n  const res = await fetch("/api/students");\n  if (!res.ok) throw new Error("Could not load students");\n  const students = await res.json();\n  if (students.length === 0) return <p>No students yet.</p>;\n  return (\n    <ul>\n      {students.map((s) => (\n        <li key={s.id}>{s.name}</li>\n      ))}\n    </ul>\n  );\n}',
      ),
      list([
        "No `useEffect`, no loading flag: the data is there when the HTML is made.",
        "Put a `loading.jsx` beside the page to show something while it waits.",
        "Put an `error.jsx` beside the page to show a message (with a **Try again** button) when the `throw` runs.",
        "Fetch in the component that needs the data. Next.js removes duplicate requests for the same address.",
      ]),
      warn(
        "`fetch` does not throw on a 404 or 500. Check `res.ok` and throw (or call `notFound()`) yourself.",
      ),
    ],
    {
      code: 'export default async function Page() {\n  const value = await Promise.resolve("loaded");\n  return <p>The page is {value}.</p>;\n}\n',
      prompt: "A page can be async. Change the awaited value and run it again.",
    },
    [
      [
        "How does a server component get data?",
        [
          "With `useEffect`",
          "By being `async` and using `await`",
          "With `getData()`",
          "Through `props.data`",
        ],
        1,
        "It can await directly in the function body.",
      ],
      [
        "What shows while an async page waits for data?",
        ["Nothing, always", "The nearest loading.jsx", "error.jsx", "not-found.jsx"],
        1,
        "loading.jsx is the fallback while the page is pending.",
      ],
    ],
  ),
  lesson(
    "next-5-2",
    "Loading, errors and caching",
    12,
    [
      p(
        "A page that fetches can be in four states: waiting, failed, empty or ready. Next.js gives each of the first two its own file.",
      ),
      file(
        "app/students/loading.jsx",
        "export default function Loading() {\n  return <p>Loading students...</p>;\n}",
      ),
      file(
        "app/students/error.jsx",
        '"use client";\n\nexport default function Error({ error, reset }) {\n  return (\n    <div>\n      <p>Something went wrong.</p>\n      <button onClick={() => reset()}>Try again</button>\n    </div>\n  );\n}',
        "An error page is a client component",
      ),
      list([
        "`reset()` tries to draw the page again.",
        "**Caching**: Next.js can keep the result of a page or a fetch so it is not rebuilt for every visitor. Data that rarely changes (a course list) benefits; a user's own data should not be cached.",
        'After you change data, tell Next.js with `revalidatePath("/students")` from `next/cache` so the page is built again.',
      ]),
      tip(
        "Always handle the empty state separately from the error state: 'no students yet' is not a failure.",
      ),
    ],
    {
      code: "export default function Page() {\n  return <p>Loading and error files sit beside page.jsx in the same folder.</p>;\n}\n",
      prompt: "Think about which of your pages should be cached, and which should not.",
    },
    [
      [
        "Why is `error.jsx` a client component?",
        [
          "It is a rule with no reason",
          "Its Try again button needs a click handler",
          "It runs on the server",
          "It fetches data",
        ],
        1,
        'A button with onClick needs the browser, so the file uses "use client".',
      ],
      [
        "After saving new data, how do you refresh a cached page?",
        ["Restart the server", "Call `revalidatePath`", "Delete the page", "Use `useEffect`"],
        1,
        "revalidatePath marks the page's cache as old.",
      ],
    ],
  ),

  /* ------------------------------------------------------------------ 6: route handlers */
  lesson(
    "next-6-1",
    "Route handlers: your own API",
    12,
    [
      p(
        "Next.js can also be a backend. A file named `route.js` in a folder answers **requests** at that address, with a function for each HTTP method.",
      ),
      file(
        "app/api/students/route.js",
        'let students = [{ id: 1, name: "Asha" }, { id: 2, name: "Ravi" }];\n\nexport async function GET() {\n  return Response.json(students);\n}\n\nexport async function POST(request) {\n  const { name } = await request.json();\n  if (!name) return Response.json({ error: "Name is required" }, { status: 400 });\n  const student = { id: students.length + 1, name };\n  students.push(student);\n  return Response.json(student, { status: 201 });\n}',
      ),
      list([
        "The exported function is named after the method: `GET`, `POST`, `PUT`, `DELETE`.",
        "`request.json()` reads the body; the answer is a `Response`, usually `Response.json(data, { status })`.",
        "A folder cannot have both a `page.jsx` and a `route.js`.",
        "`app/api/students/[id]/route.js` handles `/api/students/7`, with `params` as the second argument.",
      ]),
      warn(
        "Check what you are sent. A route handler is open to the world: reject missing or invalid input with a 400.",
      ),
    ],
    {
      code: "export default function Page() {\n  return <p>Route handlers are files named route.js. Open the tasks to write one.</p>;\n}\n",
      prompt: "Think about what status you would send for: created, missing input, not found.",
    },
    [
      [
        "Which function answers `POST /api/students`?",
        ["`post`", "An exported `POST` in route.js", "`default`", "`handler`"],
        1,
        "Route handlers export one function per HTTP method, in capitals.",
      ],
      [
        "Which status means 'created'?",
        ["200", "201", "204", "404"],
        1,
        "201 Created is the answer to a successful POST that makes something.",
      ],
    ],
  ),
  lesson(
    "next-6-2",
    "Using your API from a page",
    10,
    [
      p(
        "A page can call your own route handlers like any other API, from the server or from a client component.",
      ),
      jsxCode(
        '"use client";\nimport { useState } from "react";\n\nexport default function AddStudent() {\n  const [name, setName] = useState("");\n  const [message, setMessage] = useState("");\n\n  async function save(event) {\n    event.preventDefault();\n    const res = await fetch("/api/students", {\n      method: "POST",\n      headers: { "Content-Type": "application/json" },\n      body: JSON.stringify({ name }),\n    });\n    setMessage(res.ok ? "Saved" : "Could not save");\n  }\n\n  return (\n    <form onSubmit={save}>\n      <input value={name} onChange={(e) => setName(e.target.value)} />\n      <button>Add</button>\n      <p>{message}</p>\n    </form>\n  );\n}',
        "A client form that posts to your own API",
      ),
      list([
        "In a **client** component use `fetch` in an event handler, as in any React app.",
        "In a **server** component you may call the same data function directly instead of going through HTTP.",
        "Keep the data code (the list, a database) in one module, so the route handler and the page share it.",
      ]),
      tip(
        "A route handler is for other programs and for client components. A server component does not need one to reach its own data.",
      ),
    ],
    {
      code: '"use client";\nimport { useState } from "react";\n\nexport default function Page() {\n  const [message, setMessage] = useState("Not saved yet");\n  return (\n    <main>\n      <button onClick={() => setMessage("Saved")}>Save</button>\n      <p>{message}</p>\n    </main>\n  );\n}\n',
      prompt:
        "Make the message say `Saving...` for a moment before it says `Saved` (use setTimeout).",
    },
    [
      [
        "A server component needs data from your own database. Best way?",
        [
          "Fetch your own route handler over HTTP",
          "Call the data function directly",
          "Use `useEffect`",
          "Use `localStorage`",
        ],
        1,
        "On the server you can skip the extra HTTP step.",
      ],
      [
        "A client form must save data. What does it use?",
        [
          "`fetch` in an event handler",
          "`await` in the component body",
          "A `route.js` import",
          "`notFound()`",
        ],
        0,
        "Client components call the API from handlers and effects.",
      ],
    ],
  ),

  /* ------------------------------------------------------- 7: forms and server actions */
  lesson(
    "next-7-1",
    "Server actions",
    12,
    [
      p(
        "A **server action** is a function that runs on the server, and a form can call it directly. There is no route handler and no `fetch`: the form's `action` is the function.",
      ),
      file(
        "app/guestbook/page.jsx",
        'import { addEntry, entries } from "../../lib/guestbook";\n\nexport default async function Guestbook() {\n  async function add(formData) {\n    "use server";\n    addEntry(formData.get("name"));\n  }\n\n  return (\n    <main>\n      <form action={add}>\n        <input name="name" />\n        <button>Sign</button>\n      </form>\n      <ul>\n        {entries().map((e) => (\n          <li key={e.id}>{e.name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}',
      ),
      list([
        '`"use server"` as the first line of the function (or of a whole file) marks it as a server action.',
        'The function receives **FormData**: `formData.get("name")` reads the field with that `name` attribute. Every field needs a `name`.',
        "It works in a server component: no JavaScript is needed in the browser for the form to work.",
        'After the action finishes, call `revalidatePath("/guestbook")` so the list shows the new entry.',
      ]),
      warn(
        "A server action is a public endpoint. Check who is asking and what they sent, as you would in a route handler.",
      ),
    ],
    {
      code: "export default function Page() {\n  return <p>A form that has an action calls a server function. Try the tasks to build one.</p>;\n}\n",
      prompt: "Think of two checks a server action should do before it saves.",
    },
    [
      [
        "How does a server action read a text field?",
        [
          "`event.target.value`",
          '`formData.get("name")`',
          "`useState`",
          "`document.getElementById`",
        ],
        1,
        "The form gives the action a FormData object keyed by field name.",
      ],
      [
        "What must each input have for the action to see it?",
        ["An `id`", "A `name`", "A `key`", "A `ref`"],
        1,
        "FormData is built from the `name` attributes.",
      ],
    ],
  ),
  lesson(
    "next-7-2",
    "Validation and feedback",
    12,
    [
      p(
        "Real forms must say when something is wrong. Check the data in the action, and give the person a reason.",
      ),
      jsxCode(
        '// lib/actions.js\n"use server";\nimport { revalidatePath } from "next/cache";\n\nexport async function addComment(formData) {\n  const text = String(formData.get("text") ?? "").trim();\n  if (text.length < 3) return { error: "Write at least 3 characters" };\n  save(text);\n  revalidatePath("/comments");\n  return { ok: true };\n}',
        "An action that checks its input",
      ),
      list([
        "Return a small object (`{ error }` or `{ ok }`) and show it in the page.",
        "Trim text and check its length: an empty name saved by mistake is hard to find later.",
        "Make the form easy to use: a label for each field, a button that says what it does, and a message when it worked.",
        "`useFormStatus()` (client) tells a button whether its form is being sent, so you can disable it.",
      ]),
      tip(
        "Check on the server even if you also check in the browser. Browser checks can be skipped; server checks cannot.",
      ),
    ],
    {
      code: '"use client";\nimport { useState } from "react";\n\nexport default function Page() {\n  const [text, setText] = useState("");\n  const error = text.trim().length < 3 ? "Write at least 3 characters" : "";\n  return (\n    <main>\n      <input value={text} onChange={(e) => setText(e.target.value)} />\n      {error && <p>{error}</p>}\n    </main>\n  );\n}\n',
      prompt: "Add a button that is disabled while there is an error.",
    },
    [
      [
        "Why validate in the server action as well as in the browser?",
        [
          "It is faster",
          "Browser checks can be skipped; the server is the last line of defence",
          "The browser cannot validate",
          "Next.js requires it",
        ],
        1,
        "Anyone can send a request without your form.",
      ],
      [
        "What does a good action return when the input is wrong?",
        ["Nothing", "A small object with the reason", "A crash", "The whole database"],
        1,
        "Return the reason so the page can show it.",
      ],
    ],
  ),

  /* ------------------------------------------------------- 8: images and performance */
  lesson(
    "next-8-1",
    "Images and fonts",
    10,
    [
      p(
        "Images are usually the heaviest part of a page. `next/image` is a better `<img>`: it asks for a **size**, it loads images only when they come near the screen, and it avoids the page jumping when they appear.",
      ),
      jsxCode(
        'import Image from "next/image";\n\nexport default function Hero() {\n  return (\n    <Image\n      src="/teacher.jpg"\n      alt="A teacher helping a student at a laptop"\n      width={640}\n      height={400}\n    />\n  );\n}',
        "A sized image",
      ),
      list([
        "`width` and `height` are required (or `fill`, to fill the parent). They reserve space so the page does not jump.",
        '`alt` is required: it is read to people who cannot see the image. Describe what matters; use `alt=""` for decoration.',
        "Put images in `public/` and refer to them from the root: `/teacher.jpg`.",
        "`next/font` loads a font once, from your own site, with no flash of other text.",
      ]),
      warn(
        "A missing `width`, `height` or `alt` is an error in Next.js, on purpose: it catches problems before visitors see them.",
      ),
    ],
    {
      code: 'import Image from "next/image";\n\nexport default function Page() {\n  return (\n    <main>\n      <Image src="/logo.png" alt="Witness logo" width={120} height={40} />\n    </main>\n  );\n}\n',
      prompt: "Remove the alt attribute and read the error. Put it back.",
    },
    [
      [
        "Which props does `next/image` require for a normal image?",
        ["`src` only", "`src`, `alt`, `width` and `height`", "`src` and `title`", "`href`"],
        1,
        "Size and alt text are required so the page is stable and accessible.",
      ],
      [
        "What is `alt` for?",
        [
          "A tooltip",
          "A text description for people who cannot see the image",
          "A filename",
          "Lazy loading",
        ],
        1,
        "Screen readers read the alt text.",
      ],
    ],
  ),
  lesson(
    "next-8-2",
    "Sending less to the browser",
    12,
    [
      p("A fast site sends little. Next.js helps, if you let it."),
      list([
        "**Server components** send HTML and no JavaScript. Keep most of the page as server components.",
        '**Small client components.** Each `"use client"` file adds JavaScript. A like button yes; a whole page no.',
        '**`next/dynamic`** loads a heavy client component only when it is used: `const Chart = dynamic(() => import("./Chart"))`.',
        "**Cache** data that rarely changes, and `revalidatePath` after you change it.",
        "**`loading.jsx`** lets the rest of the page appear while a slow part waits.",
      ]),
      jsxCode(
        '"use client";\nimport dynamic from "next/dynamic";\n\nconst Chart = dynamic(() => import("./Chart"), {\n  loading: () => <p>Loading chart...</p>,\n});\n\nexport default function Report() {\n  return <Chart />;\n}',
        "Loading a heavy component later",
      ),
      tip(
        "Measure with the browser's Network tab before and after. The size of what is sent is the number to watch.",
      ),
    ],
    {
      code: "export default function Page() {\n  return <p>Most of this page can stay a server component.</p>;\n}\n",
      prompt: "List which parts of a shop page need to be client components and which do not.",
    },
    [
      [
        "What does `next/dynamic` do?",
        [
          "Makes a page dynamic",
          "Loads a component only when it is needed",
          "Fetches data",
          "Adds a route",
        ],
        1,
        "It splits the component into a separate file loaded later.",
      ],
      [
        "Which part of a page should be a client component?",
        ["All of it", "Only the pieces that need state or clicks", "None, ever", "The layout"],
        1,
        "Keep the browser's share as small as possible.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 9: a complete project */
  lesson(
    "next-9-1",
    "Planning a Next.js project",
    10,
    [
      p(
        "Plan the **addresses** first. For every page ask: what is it called in the address, what data does it need, and what can the visitor do there?",
      ),
      list([
        "`/` : a welcome, and links to the courses.",
        "`/courses` : the list (a server component, data from the server). Filter with `?level=`.",
        "`/courses/[id]` : one course, with `notFound()` for an unknown id.",
        "`/api/courses` : a route handler for other programs and client components.",
        "A layout for the menu, a `loading.jsx` and a `not-found.jsx`.",
      ]),
      p(
        "Then decide where the browser is needed. Almost nothing is: a **filter box** and an **enrol button** are client components, the rest is server.",
      ),
      p("Build in this order:"),
      list(
        [
          "Folders and a plain `page.jsx` for each address, with links between them.",
          "The layout (menu and titles).",
          "The data: one module, used by pages and route handlers.",
          "The dynamic page, the empty and not-found cases.",
          "Client pieces last.",
        ],
        true,
      ),
    ],
    {
      code: 'import Link from "next/link";\n\nexport default function Page() {\n  return (\n    <main>\n      <h1>Courses</h1>\n      <Link href="/courses/1">Vue</Link>\n    </main>\n  );\n}\n',
      prompt: "Add links to two more courses, then write the address of each on a comment.",
    },
    [
      [
        "What do you decide first when planning a Next.js app?",
        [
          "The colours",
          "The addresses (routes) and the data each needs",
          "The database",
          "The fonts",
        ],
        1,
        "The folders are the routes, so plan them first.",
      ],
      [
        "A course page needs a filter box. How should it be built?",
        [
          "Make the whole page a client component",
          "Make only the filter box a client component",
          "Use a route handler for the page",
          "Avoid filters",
        ],
        1,
        "Keep the browser boundary as small as possible.",
      ],
    ],
  ),
  lesson(
    "next-9-2",
    "Finishing and deploying",
    10,
    [
      p("A finished app handles the unhappy paths, works for everyone and can be shipped."),
      list([
        "**Every state:** loading, empty, error and not found each have a clear message.",
        "**Titles:** each page has a `metadata` title; the layout gives a template.",
        "**Everyone can use it:** `alt` text, labels on fields, a keyboard can reach everything, good contrast.",
        "**Checked:** click through it, with a very long name, a slow network, and an id that does not exist.",
        "**Built:** `next build` makes the production app, and warns about problems. Look at its list of routes and their sizes.",
        "**Deployed:** a host that runs Next.js (Vercel, or any Node server with `next start`).",
      ]),
      p("Before you call it done:"),
      list(
        [
          "Open a made-up address. Is the 404 helpful?",
          "Break the data on purpose. Does `error.jsx` show, and does Try again work?",
          "Disable JavaScript. Does the server-rendered page still show its content?",
          "Look at the page titles in the tab for each route.",
        ],
        true,
      ),
    ],
    {
      code: 'export const metadata = { title: "Done" };\n\nexport default function Page() {\n  return <h1>Ready to ship</h1>;\n}\n',
      prompt:
        "Add a `not-found` message of your own in a new file, `app/not-found.jsx`, in the tasks.",
    },
    [
      [
        "Which command makes the production version of the app?",
        ["`next dev`", "`next build`", "`next start`", "`next lint`"],
        1,
        "`next build` compiles and optimises the app, and `next start` serves it.",
      ],
      [
        "Why test with an address that does not exist?",
        [
          "To check the 404 page helps the visitor",
          "To make the build slower",
          "To test the router",
          "Because it is required",
        ],
        0,
        "Visitors will type wrong addresses; the page should help them.",
      ],
    ],
  ),
];
