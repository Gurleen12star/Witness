import { scenario, scenarioWith } from "../helpers.js";
import { page, type NextSpec } from "./kit.js";

const NONE: [string, string, string] = ["", "", ""];

const STUDENTS_LIB =
  'export const STUDENTS = [\n  { id: 1, name: "Asha", course: "Next.js" },\n  { id: 2, name: "Ravi", course: "CSS" },\n  { id: 3, name: "Bina", course: "HTML" },\n];\n';

const NOT_FOUND = page('  return <p id="nf">Nothing here</p>;').replace(
  "export default function Page()",
  "export default function NotFound()",
);

const PLAIN = (name: string, body: string) =>
  `export default function ${name}() {\n  return ${body};\n}\n`;

/** Next.js Foundation: pages and routes, layouts and navigation, dynamic routes; and the level test. */
export const foundationSpecs: NextSpec[] = [
  /* ------------------------------------------------------------- 1: pages and routes */
  {
    id: "next-1-easy",
    module: "next-1",
    difficulty: "easy",
    title: "Home and About",
    text: [
      'Make two pages. `app/page.jsx` (the address `/`) shows `<h1>Home</h1>` and a `<Link id="about-link" href="/about">About us</Link>`. `app/about/page.jsx` (the address `/about`) shows `<h1>About</h1>`.',
    ],
    example: ["Click About us", "The heading says About"],
    starter: {
      "app/page.jsx":
        'import Link from "next/link";\n\nexport default function Home() {\n  return <main>{/* A heading and a link. */}</main>;\n}\n',
      "app/about/page.jsx":
        "export default function About() {\n  return <main>{/* A heading. */}</main>;\n}\n",
    },
    visible: [
      scenario("The home page", [], [{ selector: "h1", text: "Home" }]),
      scenario(
        "The link goes to About",
        [{ click: "#about-link" }],
        [
          { selector: "h1", text: "About" },
          { selector: "h1", count: 1 },
        ],
      ),
      scenarioWith("The address /about", [], [{ selector: "h1", text: "About" }], { at: "/about" }),
    ],
    hidden: [
      scenario(
        "The link is a real link",
        [],
        [
          { selector: "#about-link", attr: ["href", "/about"] },
          { selector: "#about-link", text: "About us" },
        ],
      ),
    ],
    solution: {
      "app/page.jsx":
        'import Link from "next/link";\n\nexport default function Home() {\n  return (\n    <main>\n      <h1>Home</h1>\n      <Link id="about-link" href="/about">About us</Link>\n    </main>\n  );\n}\n',
      "app/about/page.jsx":
        "export default function About() {\n  return (\n    <main>\n      <h1>About</h1>\n    </main>\n  );\n}\n",
    },
    hints: [
      "Each page is a component that is the default export of a page.jsx file.",
      'Import Link from "next/link" and use <Link href="/about">. Give it the id about-link.',
      "The heading in app/about/page.jsx is <h1>About</h1>.",
    ],
    mistakes: ["Using a plain <a> tag, which reloads the page", "Leaving out the default export"],
  },
  {
    id: "next-1-medium",
    module: "next-1",
    difficulty: "medium",
    title: "Three course pages",
    text: [
      "`/courses` shows `<h1>Courses</h1>` and a list: one `<li>` for each course, with a `<Link>` to the course page. The courses are HTML (`/courses/html`), CSS (`/courses/css`) and JavaScript (`/courses/js`).",
      'Each course page shows `<h1>NAME course</h1>` (for example `HTML course`) and `<Link id="back" href="/courses">All courses</Link>`.',
    ],
    example: ["Click CSS", "CSS course, with a link back"],
    starter: {
      "app/courses/page.jsx":
        'import Link from "next/link";\n\nexport default function Courses() {\n  return <main>{/* The list. */}</main>;\n}\n',
      "app/courses/html/page.jsx":
        "export default function Html() {\n  return <main>{/* HTML course */}</main>;\n}\n",
      "app/courses/css/page.jsx":
        "export default function Css() {\n  return <main>{/* CSS course */}</main>;\n}\n",
      "app/courses/js/page.jsx":
        "export default function Js() {\n  return <main>{/* JavaScript course */}</main>;\n}\n",
      "app/page.jsx":
        'import Link from "next/link";\n\nexport default function Home() {\n  return <Link id="start" href="/courses">Courses</Link>;\n}\n',
    },
    visible: [
      scenarioWith(
        "The list",
        [],
        [
          { selector: "h1", text: "Courses" },
          { selector: "li", count: 3 },
        ],
        { at: "/courses" },
      ),
      scenarioWith(
        "A course page",
        [{ click: "li:nth-of-type(2) a" }],
        [{ selector: "h1", text: "CSS course" }],
        { at: "/courses" },
      ),
      scenarioWith("Direct address", [], [{ selector: "h1", text: "HTML course" }], {
        at: "/courses/html",
      }),
    ],
    hidden: [
      scenarioWith("JavaScript", [], [{ selector: "h1", text: "JavaScript course" }], {
        at: "/courses/js",
      }),
      scenarioWith("Back to the list", [{ click: "#back" }], [{ selector: "li", count: 3 }], {
        at: "/courses/css",
      }),
      scenarioWith(
        "Links go to the right place",
        [],
        [
          { selector: "li:nth-of-type(3) a", attr: ["href", "/courses/js"] },
          { selector: "li:nth-of-type(1) a", attr: ["href", "/courses/html"] },
        ],
        { at: "/courses" },
      ),
    ],
    solution: {
      "app/courses/page.jsx":
        'import Link from "next/link";\n\nexport default function Courses() {\n  return (\n    <main>\n      <h1>Courses</h1>\n      <ul>\n        <li><Link href="/courses/html">HTML</Link></li>\n        <li><Link href="/courses/css">CSS</Link></li>\n        <li><Link href="/courses/js">JavaScript</Link></li>\n      </ul>\n    </main>\n  );\n}\n',
      "app/courses/html/page.jsx":
        'import Link from "next/link";\n\nexport default function Html() {\n  return (\n    <main>\n      <h1>HTML course</h1>\n      <Link id="back" href="/courses">All courses</Link>\n    </main>\n  );\n}\n',
      "app/courses/css/page.jsx":
        'import Link from "next/link";\n\nexport default function Css() {\n  return (\n    <main>\n      <h1>CSS course</h1>\n      <Link id="back" href="/courses">All courses</Link>\n    </main>\n  );\n}\n',
      "app/courses/js/page.jsx":
        'import Link from "next/link";\n\nexport default function Js() {\n  return (\n    <main>\n      <h1>JavaScript course</h1>\n      <Link id="back" href="/courses">All courses</Link>\n    </main>\n  );\n}\n',
      "app/page.jsx":
        'import Link from "next/link";\n\nexport default function Home() {\n  return <Link id="start" href="/courses">Courses</Link>;\n}\n',
    },
    hints: [
      "The folder names are the addresses: courses, then html, css and js inside it.",
      "The list page needs three Links inside three li elements.",
      'Every course page imports Link and has <Link id="back" href="/courses">.',
    ],
    mistakes: [
      "Linking to the folder name with a wrong address, like /course/html",
      "Forgetting the link back on one of the pages",
    ],
  },
  {
    id: "next-1-hard",
    module: "next-1",
    difficulty: "hard",
    title: "A docs section",
    text: [
      'Build a small documentation section. `/` shows `<h1>Witness</h1>` and `<Link id="docs-link" href="/docs">Documentation</Link>`.',
      '`/docs` shows `<h1>Documentation</h1>` and a `<ul>` with two `<li>` links: `Getting started` (to `/docs/start`) and `API` (to `/docs/api`). `/docs/start` shows `<h1>Getting started</h1>` and `/docs/api` shows `<h1>API</h1>`; each of these two has `<Link id="up" href="/docs">Back to documentation</Link>`. Every page except `/` has `<Link id="home" href="/">Home</Link>`.',
    ],
    starter: {
      "app/page.jsx": "export default function Home() {\n  return <main></main>;\n}\n",
      "app/docs/page.jsx": "export default function Docs() {\n  return <main></main>;\n}\n",
      "app/docs/start/page.jsx": "export default function Start() {\n  return <main></main>;\n}\n",
      "app/docs/api/page.jsx": "export default function Api() {\n  return <main></main>;\n}\n",
    },
    visible: [
      scenario(
        "The home page",
        [],
        [
          { selector: "h1", text: "Witness" },
          { selector: "#home", exists: false },
        ],
      ),
      scenario(
        "Into the docs",
        [{ click: "#docs-link" }],
        [
          { selector: "h1", text: "Documentation" },
          { selector: "li", count: 2 },
          { selector: "#home", exists: true },
        ],
      ),
      scenarioWith(
        "The start page",
        [],
        [
          { selector: "h1", text: "Getting started" },
          { selector: "#up", attr: ["href", "/docs"] },
        ],
        { at: "/docs/start" },
      ),
    ],
    hidden: [
      scenarioWith(
        "The API page",
        [],
        [
          { selector: "h1", text: "API" },
          { selector: "#up", exists: true },
          { selector: "#home", exists: true },
        ],
        { at: "/docs/api" },
      ),
      scenarioWith(
        "From the list to a page and back",
        [{ click: "li:nth-of-type(2) a" }, { click: "#up" }],
        [{ selector: "h1", text: "Documentation" }],
        { at: "/docs" },
      ),
      scenarioWith(
        "Home from the docs",
        [{ click: "#home" }],
        [{ selector: "h1", text: "Witness" }],
        { at: "/docs" },
      ),
    ],
    solution: {
      "app/page.jsx":
        'import Link from "next/link";\n\nexport default function Home() {\n  return (\n    <main>\n      <h1>Witness</h1>\n      <Link id="docs-link" href="/docs">Documentation</Link>\n    </main>\n  );\n}\n',
      "app/docs/page.jsx":
        'import Link from "next/link";\n\nexport default function Docs() {\n  return (\n    <main>\n      <Link id="home" href="/">Home</Link>\n      <h1>Documentation</h1>\n      <ul>\n        <li><Link href="/docs/start">Getting started</Link></li>\n        <li><Link href="/docs/api">API</Link></li>\n      </ul>\n    </main>\n  );\n}\n',
      "app/docs/start/page.jsx":
        'import Link from "next/link";\n\nexport default function Start() {\n  return (\n    <main>\n      <Link id="home" href="/">Home</Link>\n      <h1>Getting started</h1>\n      <Link id="up" href="/docs">Back to documentation</Link>\n    </main>\n  );\n}\n',
      "app/docs/api/page.jsx":
        'import Link from "next/link";\n\nexport default function Api() {\n  return (\n    <main>\n      <Link id="home" href="/">Home</Link>\n      <h1>API</h1>\n      <Link id="up" href="/docs">Back to documentation</Link>\n    </main>\n  );\n}\n',
    },
    hints: [
      "Four pages, four folders: app, app/docs, app/docs/start and app/docs/api.",
      "Every page needs to import Link from next/link.",
      "Only the home page has no #home link. The two doc pages also have #up.",
    ],
    mistakes: [
      "Forgetting the home link on one of the pages",
      "Putting the up link on the list page as well",
    ],
  },

  /* ------------------------------------------------------- 2: layouts and navigation */
  {
    id: "next-2-easy",
    module: "next-2",
    difficulty: "easy",
    title: "A shared menu",
    text: [
      'Write the root layout in `app/layout.jsx`. It has `<html lang="en">` and `<body>`; in the body a `<nav id="nav">` with two links, `<Link href="/">Home</Link>` and `<Link href="/about">About</Link>`, then the `children`, then `<footer><p>Made in India</p></footer>`.',
    ],
    starter: {
      "app/layout.jsx":
        'import Link from "next/link";\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  );\n}\n',
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/about/page.jsx": PLAIN("About", "<h1>About</h1>"),
    },
    visible: [
      scenario(
        "The menu on the home page",
        [],
        [
          { selector: "#nav a", count: 2 },
          { selector: "h1", text: "Home" },
        ],
      ),
      scenarioWith(
        "The menu on About",
        [],
        [
          { selector: "#nav a", count: 2 },
          { selector: "h1", text: "About" },
        ],
        { at: "/about" },
      ),
    ],
    hidden: [
      scenario("The footer", [], [{ selector: "footer p", text: "Made in India" }]),
      scenario(
        "The menu stays while the page changes",
        [{ click: "#nav a:nth-of-type(2)" }],
        [
          { selector: "#nav", count: 1 },
          { selector: "h1", text: "About" },
          { selector: "footer", count: 1 },
        ],
      ),
      scenario(
        "The links",
        [],
        [
          { selector: "#nav a:nth-of-type(1)", attr: ["href", "/"] },
          { selector: "#nav a:nth-of-type(2)", attr: ["href", "/about"] },
        ],
      ),
    ],
    solution: {
      "app/layout.jsx":
        'import Link from "next/link";\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <nav id="nav">\n          <Link href="/">Home</Link>\n          <Link href="/about">About</Link>\n        </nav>\n        {children}\n        <footer>\n          <p>Made in India</p>\n        </footer>\n      </body>\n    </html>\n  );\n}\n',
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/about/page.jsx": PLAIN("About", "<h1>About</h1>"),
    },
    hints: [
      "A layout receives the page as children. Put children where the page should appear.",
      "Put the nav before children and the footer after it, inside the body.",
      "The two links are Link components with href / and /about.",
    ],
    mistakes: [
      "Putting the menu in each page instead of in the layout",
      "Forgetting to render {children}, so no page shows",
    ],
  },
  {
    id: "next-2-medium",
    module: "next-2",
    difficulty: "medium",
    title: "A layout for one section",
    text: [
      'The root layout is done. Add a layout only for the pages under `/courses`: `app/courses/layout.jsx`. It shows `<aside id="side">` with two links, `<Link href="/courses/basics">Basics</Link>` and `<Link href="/courses/advanced">Advanced</Link>`, and then the page (`children`) in a `<section id="content">`.',
      "The pages `/courses/basics` (`<h1>Basics</h1>`) and `/courses/advanced` (`<h1>Advanced</h1>`) are given. The side menu must **not** show on other pages like `/`.",
    ],
    starter: {
      "app/layout.jsx":
        'export default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <header id="top">Witness</header>\n        {children}\n      </body>\n    </html>\n  );\n}\n',
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/courses/layout.jsx":
        "export default function CoursesLayout({ children }) {\n  return <div>{children}</div>;\n}\n",
      "app/courses/basics/page.jsx": PLAIN("Basics", "<h1>Basics</h1>"),
      "app/courses/advanced/page.jsx": PLAIN("Advanced", "<h1>Advanced</h1>"),
    },
    visible: [
      scenarioWith(
        "The side menu",
        [],
        [
          { selector: "#side a", count: 2 },
          { selector: "#content h1", text: "Basics" },
          { selector: "#top", text: "Witness" },
        ],
        { at: "/courses/basics" },
      ),
      scenarioWith("The other page", [], [{ selector: "#content h1", text: "Advanced" }], {
        at: "/courses/advanced",
      }),
      scenario(
        "No side menu on the home page",
        [],
        [
          { selector: "#side", exists: false },
          { selector: "#top", exists: true },
        ],
      ),
    ],
    hidden: [
      scenarioWith(
        "The menu stays when moving between the pages",
        [{ click: "#side a:nth-of-type(2)" }],
        [
          { selector: "#side", count: 1 },
          { selector: "#content h1", text: "Advanced" },
        ],
        { at: "/courses/basics" },
      ),
      scenarioWith(
        "The links",
        [],
        [
          { selector: "#side a:nth-of-type(1)", attr: ["href", "/courses/basics"] },
          { selector: "#side a:nth-of-type(2)", attr: ["href", "/courses/advanced"] },
        ],
        { at: "/courses/basics" },
      ),
    ],
    solution: {
      "app/layout.jsx":
        'export default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <header id="top">Witness</header>\n        {children}\n      </body>\n    </html>\n  );\n}\n',
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/courses/layout.jsx":
        'import Link from "next/link";\n\nexport default function CoursesLayout({ children }) {\n  return (\n    <div>\n      <aside id="side">\n        <Link href="/courses/basics">Basics</Link>\n        <Link href="/courses/advanced">Advanced</Link>\n      </aside>\n      <section id="content">{children}</section>\n    </div>\n  );\n}\n',
      "app/courses/basics/page.jsx": PLAIN("Basics", "<h1>Basics</h1>"),
      "app/courses/advanced/page.jsx": PLAIN("Advanced", "<h1>Advanced</h1>"),
    },
    hints: [
      "A layout in a folder wraps only the pages in that folder.",
      "The layout is a function with children, like the root one, but without html and body.",
      "Put the aside with two Links first, then the children inside the section.",
    ],
    mistakes: [
      "Adding html and body to the nested layout (only the root layout has them)",
      "Putting the side menu in the root layout, so it shows everywhere",
    ],
  },
  {
    id: "next-2-hard",
    module: "next-2",
    difficulty: "hard",
    title: "Titles and a 404 page",
    text: [
      'In `app/layout.jsx` export `metadata` with a title template: `{ title: { template: "%s | Witness", default: "Witness" } }`. Give the page `app/about/page.jsx` the title `About` and `app/courses/page.jsx` the title `Courses` (so the tab says `About | Witness`). The home page has no title of its own, so it shows `Witness`.',
      'Write `app/not-found.jsx`: it shows `<p id="nf">We could not find that page.</p>` and `<Link id="back" href="/">Go home</Link>`. It appears inside the root layout, so the `<nav id="nav">` stays.',
    ],
    starter: {
      "app/layout.jsx":
        'import Link from "next/link";\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <nav id="nav">\n          <Link href="/">Home</Link>\n        </nav>\n        {children}\n      </body>\n    </html>\n  );\n}\n',
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/about/page.jsx": PLAIN("About", "<h1>About</h1>"),
      "app/courses/page.jsx": PLAIN("Courses", "<h1>Courses</h1>"),
      "app/not-found.jsx": PLAIN("NotFound", "<p>Missing</p>"),
    },
    visible: [
      scenario("The home title", [], [{ selector: "title", text: "Witness" }]),
      scenarioWith("The About title", [], [{ selector: "title", text: "About | Witness" }], {
        at: "/about",
      }),
      scenarioWith(
        "A missing page",
        [],
        [
          { selector: "#nf", text: "We could not find that page." },
          { selector: "#nav", exists: true },
        ],
        { at: "/nope" },
      ),
    ],
    hidden: [
      scenarioWith("The Courses title", [], [{ selector: "title", text: "Courses | Witness" }], {
        at: "/courses",
      }),
      scenarioWith(
        "The link leads home",
        [{ click: "#back" }],
        [{ selector: "h1", text: "Home" }],
        { at: "/nowhere/at/all" },
      ),
    ],
    solution: {
      "app/layout.jsx":
        'import Link from "next/link";\n\nexport const metadata = {\n  title: { template: "%s | Witness", default: "Witness" },\n};\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <nav id="nav">\n          <Link href="/">Home</Link>\n        </nav>\n        {children}\n      </body>\n    </html>\n  );\n}\n',
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/about/page.jsx":
        'export const metadata = { title: "About" };\n\nexport default function About() {\n  return <h1>About</h1>;\n}\n',
      "app/courses/page.jsx":
        'export const metadata = { title: "Courses" };\n\nexport default function Courses() {\n  return <h1>Courses</h1>;\n}\n',
      "app/not-found.jsx":
        'import Link from "next/link";\n\nexport default function NotFound() {\n  return (\n    <main>\n      <p id="nf">We could not find that page.</p>\n      <Link id="back" href="/">Go home</Link>\n    </main>\n  );\n}\n',
    },
    hints: [
      "metadata is a plain object exported next to the default export. Pages and layouts can both have one.",
      'The template is "%s | Witness": the page title replaces %s. The default is for pages with no title.',
      "not-found.jsx is an ordinary component with a Link back to /.",
    ],
    mistakes: [
      "Writing the title in a <title> tag inside the page",
      "Exporting metadata from a client component (it must be a server file)",
    ],
  },

  /* ----------------------------------------------------------------- 3: dynamic routes */
  {
    id: "next-3-easy",
    module: "next-3",
    difficulty: "easy",
    title: "One page for every student",
    text: [
      "Make the page `app/students/[id]/page.jsx`. For `/students/7` it shows `<h1>Student 7</h1>`. The id comes from `params`, which you `await`.",
    ],
    example: ["/students/12", "Student 12"],
    starter: {
      "app/students/[id]/page.jsx":
        "export default async function Student({ params }) {\n  return <h1>Student</h1>;\n}\n",
    },
    visible: [
      scenarioWith("Student 7", [], [{ selector: "h1", text: "Student 7" }], { at: "/students/7" }),
      scenarioWith("Student 12", [], [{ selector: "h1", text: "Student 12" }], {
        at: "/students/12",
      }),
    ],
    hidden: [
      scenarioWith("A word as an id", [], [{ selector: "h1", text: "Student asha" }], {
        at: "/students/asha",
      }),
    ],
    solution: {
      "app/students/[id]/page.jsx":
        "export default async function Student({ params }) {\n  const { id } = await params;\n  return <h1>Student {id}</h1>;\n}\n",
    },
    hints: [
      "The folder name in square brackets makes id a param.",
      "params is a promise: const { id } = await params;",
      "Show it in the heading with {id}.",
    ],
    mistakes: ["Forgetting to await params", "Naming the folder [student] but reading id"],
  },
  {
    id: "next-3-medium",
    module: "next-3",
    difficulty: "medium",
    title: "A student, or not found",
    text: [
      "The students are in `lib/students.js` (`STUDENTS`, each with `id`, `name` and `course`). `/students` shows a `<ul>` with one `<li>` for each student, with a `<Link>` to `/students/ID` showing the name.",
      '`/students/[id]` shows `<h1>` with the name and `<p id="course">Course: COURSE</p>`. The id in the address is text: convert it with `Number()`. If there is no such student, call `notFound()` (from `next/navigation`); `app/not-found.jsx` is done for you.',
    ],
    starter: {
      "lib/students.js": STUDENTS_LIB,
      "app/not-found.jsx": NOT_FOUND,
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/students/page.jsx":
        'import Link from "next/link";\nimport { STUDENTS } from "../../lib/students";\n\nexport default function Students() {\n  return <main></main>;\n}\n',
      "app/students/[id]/page.jsx":
        'import { notFound } from "next/navigation";\nimport { STUDENTS } from "../../../lib/students";\n\nexport default async function Student({ params }) {\n  return <main></main>;\n}\n',
    },
    visible: [
      scenarioWith("The list", [], [{ selector: "li", count: 3 }], { at: "/students" }),
      scenarioWith(
        "A student page",
        [{ click: "li:nth-of-type(2) a" }],
        [
          { selector: "h1", text: "Ravi" },
          { selector: "#course", text: "Course: CSS" },
        ],
        { at: "/students" },
      ),
      scenarioWith(
        "An unknown id",
        [],
        [
          { selector: "#nf", text: "Nothing here" },
          { selector: "h1", exists: false },
        ],
        { at: "/students/99" },
      ),
    ],
    hidden: [
      scenarioWith(
        "Another student",
        [],
        [
          { selector: "h1", text: "Bina" },
          { selector: "#course", text: "Course: HTML" },
        ],
        { at: "/students/3" },
      ),
      scenarioWith(
        "The link addresses",
        [],
        [{ selector: "li:nth-of-type(1) a", attr: ["href", "/students/1"] }],
        { at: "/students" },
      ),
      scenarioWith("Text is not a student", [], [{ selector: "#nf", exists: true }], {
        at: "/students/abc",
      }),
    ],
    solution: {
      "lib/students.js": STUDENTS_LIB,
      "app/not-found.jsx": NOT_FOUND,
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/students/page.jsx":
        'import Link from "next/link";\nimport { STUDENTS } from "../../lib/students";\n\nexport default function Students() {\n  return (\n    <main>\n      <ul>\n        {STUDENTS.map((s) => (\n          <li key={s.id}>\n            <Link href={`/students/${s.id}`}>{s.name}</Link>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
      "app/students/[id]/page.jsx":
        'import { notFound } from "next/navigation";\nimport { STUDENTS } from "../../../lib/students";\n\nexport default async function Student({ params }) {\n  const { id } = await params;\n  const student = STUDENTS.find((s) => s.id === Number(id));\n  if (!student) notFound();\n  return (\n    <main>\n      <h1>{student.name}</h1>\n      <p id="course">Course: {student.course}</p>\n    </main>\n  );\n}\n',
    },
    hints: [
      "The list is a normal map over STUDENTS, with a Link for each one.",
      "In the student page: const { id } = await params, then STUDENTS.find with Number(id).",
      "If find gives undefined, call notFound(). Code after it does not run.",
    ],
    mistakes: [
      "Comparing the text id with a number using ===, so nothing is found",
      "Rendering an empty page for an unknown id instead of calling notFound()",
    ],
  },
  {
    id: "next-3-hard",
    module: "next-3",
    difficulty: "hard",
    title: "A path of any length, and a query",
    text: [
      'Make `app/docs/[...slug]/page.jsx`, which matches any path under `/docs`: `/docs/intro/start` has the slug `["intro", "start"]`. It shows `<p id="path">docs/intro/start</p>` (the slug joined with `/`, after `docs/`), and `<li>` items, one for each piece of the slug.',
      'It also reads the query: `?lang=hi` shows `<p id="lang">Language: hi</p>`. With no `lang`, it shows `Language: en`. Read it from `searchParams`, which you `await`.',
    ],
    starter: {
      "app/docs/[...slug]/page.jsx":
        "export default async function Doc({ params, searchParams }) {\n  return <main></main>;\n}\n",
    },
    visible: [
      scenarioWith(
        "Two pieces",
        [],
        [
          { selector: "#path", text: "docs/intro/start" },
          { selector: "li", count: 2 },
          { selector: "#lang", text: "Language: en" },
        ],
        { at: "/docs/intro/start" },
      ),
      scenarioWith("A query", [], [{ selector: "#lang", text: "Language: hi" }], {
        at: "/docs/intro/start?lang=hi",
      }),
    ],
    hidden: [
      scenarioWith(
        "One piece",
        [],
        [
          { selector: "#path", text: "docs/api" },
          { selector: "li", count: 1 },
        ],
        { at: "/docs/api" },
      ),
      scenarioWith(
        "Four pieces",
        [],
        [
          { selector: "li", count: 4 },
          { selector: "li:nth-of-type(4)", text: "d" },
        ],
        { at: "/docs/a/b/c/d" },
      ),
    ],
    solution: {
      "app/docs/[...slug]/page.jsx":
        'export default async function Doc({ params, searchParams }) {\n  const { slug } = await params;\n  const { lang = "en" } = await searchParams;\n  return (\n    <main>\n      <p id="path">docs/{slug.join("/")}</p>\n      <ul>\n        {slug.map((piece, i) => (\n          <li key={i}>{piece}</li>\n        ))}\n      </ul>\n      <p id="lang">Language: {lang}</p>\n    </main>\n  );\n}\n',
    },
    hints: [
      "[...slug] gives an array of the pieces after /docs.",
      'slug.join("/") makes the path text. Map over slug for the list items.',
      'const { lang = "en" } = await searchParams; gives the default.',
    ],
    mistakes: [
      "Treating slug as a string, so join is not a function",
      "Forgetting to await searchParams",
    ],
  },

  /* ------------------------------------------------------------------ level test */
  {
    id: "next-ft-1",
    module: "next-test",
    difficulty: "easy",
    title: "Two pages",
    text: [
      '`/` shows `<h1>Hello</h1>` and `<Link id="help" href="/help">Help</Link>`. `/help` shows `<h1>Help</h1>`.',
    ],
    starter: { "app/page.jsx": "", "app/help/page.jsx": "" },
    visible: [
      scenario("Home", [], [{ selector: "h1", text: "Hello" }]),
      scenario("Help", [{ click: "#help" }], [{ selector: "h1", text: "Help" }]),
    ],
    hidden: [
      scenarioWith("Help directly", [], [{ selector: "h1", text: "Help" }], { at: "/help" }),
    ],
    solution: {
      "app/page.jsx":
        'import Link from "next/link";\n\nexport default function Home() {\n  return (\n    <main>\n      <h1>Hello</h1>\n      <Link id="help" href="/help">Help</Link>\n    </main>\n  );\n}\n',
      "app/help/page.jsx": PLAIN("Help", "<h1>Help</h1>"),
    },
    hints: NONE,
    mistakes: ["A plain <a> instead of Link"],
  },
  {
    id: "next-ft-2",
    module: "next-test",
    difficulty: "easy",
    title: "A header on every page",
    text: [
      'The root layout shows `<header id="top">Witness</header>` above every page. Pages: `/` (`<h1>Home</h1>`) and `/contact` (`<h1>Contact</h1>`).',
    ],
    starter: {
      "app/layout.jsx": "",
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/contact/page.jsx": PLAIN("Contact", "<h1>Contact</h1>"),
    },
    visible: [
      scenario("On the home page", [], [{ selector: "#top", text: "Witness" }]),
      scenarioWith(
        "On contact",
        [],
        [
          { selector: "#top", text: "Witness" },
          { selector: "h1", text: "Contact" },
        ],
        { at: "/contact" },
      ),
    ],
    hidden: [scenario("Only one header", [], [{ selector: "#top", count: 1 }])],
    solution: {
      "app/layout.jsx":
        'export default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>\n        <header id="top">Witness</header>\n        {children}\n      </body>\n    </html>\n  );\n}\n',
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/contact/page.jsx": PLAIN("Contact", "<h1>Contact</h1>"),
    },
    hints: NONE,
    mistakes: ["Forgetting {children}"],
  },
  {
    id: "next-ft-3",
    module: "next-test",
    difficulty: "medium",
    title: "A page for each course",
    text: [
      "`/courses/[slug]` shows `<h1>Course: SLUG</h1>`, where SLUG is the text in the address (`/courses/vue` shows `Course: vue`). `/courses` shows `<li>` links to `/courses/vue` and `/courses/react` (names `Vue` and `React`).",
    ],
    starter: { "app/courses/page.jsx": "", "app/courses/[slug]/page.jsx": "" },
    visible: [
      scenarioWith("A course", [], [{ selector: "h1", text: "Course: vue" }], {
        at: "/courses/vue",
      }),
      scenarioWith("The list", [], [{ selector: "li", count: 2 }], { at: "/courses" }),
    ],
    hidden: [
      scenarioWith(
        "Following a link",
        [{ click: "li:nth-of-type(2) a" }],
        [{ selector: "h1", text: "Course: react" }],
        { at: "/courses" },
      ),
    ],
    solution: {
      "app/courses/page.jsx":
        'import Link from "next/link";\n\nexport default function Courses() {\n  return (\n    <ul>\n      <li><Link href="/courses/vue">Vue</Link></li>\n      <li><Link href="/courses/react">React</Link></li>\n    </ul>\n  );\n}\n',
      "app/courses/[slug]/page.jsx":
        "export default async function Course({ params }) {\n  const { slug } = await params;\n  return <h1>Course: {slug}</h1>;\n}\n",
    },
    hints: NONE,
    mistakes: ["Not awaiting params"],
  },
  {
    id: "next-ft-4",
    module: "next-test",
    difficulty: "medium",
    title: "Unknown students",
    text: [
      "`lib/students.js` has three students. `/students/[id]` shows `<h1>NAME</h1>`; an id that is not a student calls `notFound()`. `app/not-found.jsx` is done.",
    ],
    starter: {
      "lib/students.js": STUDENTS_LIB,
      "app/not-found.jsx": NOT_FOUND,
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/students/[id]/page.jsx": "",
    },
    visible: [
      scenarioWith("A student", [], [{ selector: "h1", text: "Asha" }], { at: "/students/1" }),
      scenarioWith("Unknown", [], [{ selector: "#nf", exists: true }], { at: "/students/7" }),
    ],
    hidden: [
      scenarioWith("Another", [], [{ selector: "h1", text: "Bina" }], { at: "/students/3" }),
      scenarioWith("Zero", [], [{ selector: "#nf", exists: true }], { at: "/students/0" }),
    ],
    solution: {
      "lib/students.js": STUDENTS_LIB,
      "app/not-found.jsx": NOT_FOUND,
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/students/[id]/page.jsx":
        'import { notFound } from "next/navigation";\nimport { STUDENTS } from "../../../lib/students";\n\nexport default async function Student({ params }) {\n  const { id } = await params;\n  const student = STUDENTS.find((s) => s.id === Number(id));\n  if (!student) notFound();\n  return <h1>{student.name}</h1>;\n}\n',
    },
    hints: NONE,
    mistakes: ["Comparing a string with a number"],
  },
  {
    id: "next-ft-5",
    module: "next-test",
    difficulty: "medium",
    title: "Page titles",
    text: [
      'The layout exports `metadata` with the template `"%s | Shop"` and the default `"Shop"`. `/` has no title of its own. `/cart` has the title `Cart`.',
    ],
    starter: {
      "app/layout.jsx":
        'export default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  );\n}\n',
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/cart/page.jsx": PLAIN("Cart", "<h1>Cart</h1>"),
    },
    visible: [
      scenario("The default title", [], [{ selector: "title", text: "Shop" }]),
      scenarioWith("The cart title", [], [{ selector: "title", text: "Cart | Shop" }], {
        at: "/cart",
      }),
    ],
    hidden: [scenario("The page still shows", [], [{ selector: "h1", text: "Home" }])],
    solution: {
      "app/layout.jsx":
        'export const metadata = { title: { template: "%s | Shop", default: "Shop" } };\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  );\n}\n',
      "app/page.jsx": PLAIN("Home", "<h1>Home</h1>"),
      "app/cart/page.jsx":
        'export const metadata = { title: "Cart" };\n\nexport default function Cart() {\n  return <h1>Cart</h1>;\n}\n',
    },
    hints: NONE,
    mistakes: ["Putting the template in the page"],
  },
  {
    id: "next-ft-6",
    module: "next-test",
    difficulty: "hard",
    title: "Sort from the address",
    text: [
      '`lib/products.js` has `PRODUCTS` (name, price). `/shop` shows `<li>` for each, as `NAME - PRICE`, and `<p id="sort">Sorted by SORT</p>`. With `?sort=price` the list goes from the lowest price up and SORT is `price`; with `?sort=name` it is A to Z and SORT is `name`; otherwise it is as given and SORT is `default`.',
    ],
    starter: {
      "lib/products.js":
        'export const PRODUCTS = [\n  { name: "Pen", price: 20 },\n  { name: "Bag", price: 600 },\n  { name: "Book", price: 150 },\n];\n',
      "app/shop/page.jsx": "",
    },
    visible: [
      scenarioWith(
        "Default order",
        [],
        [
          { selector: "li:nth-of-type(1)", text: "Pen - 20" },
          { selector: "#sort", text: "Sorted by default" },
        ],
        { at: "/shop" },
      ),
      scenarioWith(
        "By price",
        [],
        [
          { selector: "li:nth-of-type(2)", text: "Book - 150" },
          { selector: "li:nth-of-type(3)", text: "Bag - 600" },
          { selector: "#sort", text: "Sorted by price" },
        ],
        { at: "/shop?sort=price" },
      ),
    ],
    hidden: [
      scenarioWith(
        "By name",
        [],
        [
          { selector: "li:nth-of-type(1)", text: "Bag - 600" },
          { selector: "li:nth-of-type(3)", text: "Pen - 20" },
          { selector: "#sort", text: "Sorted by name" },
        ],
        { at: "/shop?sort=name" },
      ),
      scenarioWith(
        "Something else",
        [],
        [
          { selector: "#sort", text: "Sorted by default" },
          { selector: "li:nth-of-type(1)", text: "Pen - 20" },
        ],
        { at: "/shop?sort=colour" },
      ),
    ],
    solution: {
      "lib/products.js":
        'export const PRODUCTS = [\n  { name: "Pen", price: 20 },\n  { name: "Bag", price: 600 },\n  { name: "Book", price: 150 },\n];\n',
      "app/shop/page.jsx":
        'import { PRODUCTS } from "../../lib/products";\n\nexport default async function Shop({ searchParams }) {\n  const { sort } = await searchParams;\n  const list = [...PRODUCTS];\n  let by = "default";\n  if (sort === "price") {\n    list.sort((a, b) => a.price - b.price);\n    by = "price";\n  } else if (sort === "name") {\n    list.sort((a, b) => a.name.localeCompare(b.name));\n    by = "name";\n  }\n  return (\n    <main>\n      <p id="sort">Sorted by {by}</p>\n      <ul>\n        {list.map((p) => (\n          <li key={p.name}>{p.name} - {p.price}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    },
    hints: NONE,
    mistakes: ["Sorting the shared PRODUCTS array in place", "Not handling an unknown sort value"],
  },
];
