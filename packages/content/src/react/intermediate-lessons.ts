import type { Lesson } from "@witness/shared";
import { check, jsx, list, p, tip, warn } from "../helpers.js";

/** React, Intermediate: forms, fetching data, and routing. */
export const reactIntermediateLessons: Lesson[] = [
  /* ------------------------------------------------------------------ Module 4: forms */
  {
    id: "react-4-1",
    title: "Inputs that React controls",
    minutes: 12,
    blocks: [
      p(
        "On a plain web page, an input keeps its own text and you ask it for the text when you need it. In React the **state** holds the text, and the input just shows it. This is called a **controlled input**, and it is how almost every form in React is built.",
      ),
      p(
        "Two props make it work: `value` says what the input shows, and `onChange` runs on every keystroke so you can store what was typed.",
      ),
      jsx(
        'import { useState } from "react";\n\nexport default function App() {\n  const [name, setName] = useState("");\n  return (\n    <main>\n      <input value={name} onChange={(event) => setName(event.target.value)} />\n      <p>Hello, {name || "stranger"}!</p>\n    </main>\n  );\n}',
        "The page changes as you type, because the state does",
      ),
      p(
        "`event.target` is the input that changed, and `event.target.value` is its text. Because the state always holds the text, you can use it anywhere: show it, check it, shout it in capitals, count its letters.",
      ),
      warn(
        "If you give an input a `value` but no `onChange`, it becomes read-only: you type and nothing happens. Give it both, or use `defaultValue` when you only want a starting text.",
      ),
      p("Other inputs follow the same idea, with their own prop:"),
      list([
        "A **checkbox** uses `checked` and reads `event.target.checked` (true or false), not `value`.",
        "A **select** uses `value` on the `<select>` itself, and reads `event.target.value`.",
        "A **textarea** is written `<textarea value={text} onChange={...} />`, like an input.",
        "A **radio** group has one `checked={choice === 'a'}` for each option.",
      ]),
      jsx(
        'const [agree, setAgree] = useState(false);\nconst [size, setSize] = useState("m");\n\n<input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />\n<select value={size} onChange={(e) => setSize(e.target.value)}>\n  <option value="s">Small</option>\n  <option value="m">Medium</option>\n</select>',
        "A checkbox is true or false, a select is one of its option values",
      ),
      tip(
        'A number input still gives you **text**. `event.target.value` is `"3"`, not 3. Turn it into a number with `Number(...)` before you add or compare it.',
      ),
      {
        type: "tryit",
        language: "react",
        code: 'import { useState } from "react";\n\nexport default function App() {\n  const [text, setText] = useState("");\n  return (\n    <main>\n      <textarea value={text} onChange={(e) => setText(e.target.value)} />\n      <p>{text.length} characters</p>\n    </main>\n  );\n}',
        prompt: "Show the text in capital letters under the counter, using `toUpperCase()`.",
      },
      check(
        "react-4-1-a",
        "An input has `value={name}` and no `onChange`. What happens when you type?",
        [
          "The text appears normally",
          "Nothing changes: the input is stuck on the state's value",
          "The state updates by itself",
          "React shows an error and stops",
        ],
        1,
        "React shows whatever the state says. Without onChange, nothing ever updates the state, so the box stays as it was.",
      ),
      check(
        "react-4-1-b",
        "Which handler stores whether a checkbox is ticked?",
        [
          "onChange={(e) => setOn(e.target.value)}",
          "onChange={(e) => setOn(e.target.checked)}",
          "onClick={setOn}",
          "onChange={setOn(true)}",
        ],
        1,
        "A checkbox's state is its `checked` property. `value` is the text sent with a form, not whether it is ticked.",
      ),
    ],
  },
  {
    id: "react-4-2",
    title: "Submitting and checking a form",
    minutes: 14,
    blocks: [
      p(
        "A form is more than inputs: it has a **submit**, and it should say what is wrong before accepting the data. Wrap the inputs in a `<form>` and give it an `onSubmit` handler.",
      ),
      p(
        "A browser's own submit reloads the page. In a React app you never want that, so the first line of the handler is `event.preventDefault()`.",
      ),
      jsx(
        'function handleSubmit(event) {\n  event.preventDefault();\n  // check the values, then save them or show errors\n}\n\n<form onSubmit={handleSubmit}>\n  <input value={email} onChange={(e) => setEmail(e.target.value)} />\n  <button type="submit">Sign up</button>\n</form>',
        "preventDefault stops the page reloading",
      ),
      p(
        "To check the form, work out an object of **errors**, one message for each wrong field. If it is empty the form is fine. Keep the errors in state so the page can show them:",
      ),
      jsx(
        'const [errors, setErrors] = useState({});\n\nfunction handleSubmit(event) {\n  event.preventDefault();\n  const found = {};\n  if (!email.includes("@")) found.email = "Enter a valid email";\n  if (password.length < 8) found.password = "Use at least 8 characters";\n  setErrors(found);\n  if (Object.keys(found).length === 0) setDone(true);\n}\n\n{errors.email && <p className="error">{errors.email}</p>}',
        "Collect every problem, show them all, and only continue when there are none",
      ),
      p(
        "Show errors **after** the person has tried to submit, not while they are still typing their first letter. Someone halfway through an email address has not made a mistake yet.",
      ),
      warn(
        "Always show **all** the problems at once. A form that reveals one error at a time makes people submit again and again.",
      ),
      tip(
        "A button can switch itself off while the form can't be sent: `<button disabled={!valid}>`. This works well for simple rules, such as 'a quantity between 1 and 10'.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'import { useState } from "react";\n\nexport default function App() {\n  const [name, setName] = useState("");\n  const [error, setError] = useState("");\n  const [saved, setSaved] = useState("");\n\n  function handleSubmit(event) {\n    event.preventDefault();\n    if (name.trim() === "") {\n      setError("Enter your name");\n      setSaved("");\n      return;\n    }\n    setError("");\n    setSaved("Saved " + name.trim());\n  }\n\n  return (\n    <form onSubmit={handleSubmit}>\n      <input value={name} onChange={(e) => setName(e.target.value)} />\n      <button type="submit">Save</button>\n      {error && <p>{error}</p>}\n      {saved && <p>{saved}</p>}\n    </form>\n  );\n}',
        prompt: "Add a rule: the name must be at least 3 letters long, with its own message.",
      },
      check(
        "react-4-2-a",
        "What does `event.preventDefault()` do in a submit handler?",
        [
          "Stops the form being checked",
          "Stops the browser reloading the page",
          "Clears all the inputs",
          "Sends the form to a server",
        ],
        1,
        "Without it, the browser submits the form the old way and reloads the page, throwing away your state.",
      ),
      check(
        "react-4-2-b",
        "When should a sign-up form first show 'Enter a valid email'?",
        [
          "As soon as the page loads",
          "After the first letter is typed",
          "After the person tries to submit",
          "Never: the server decides",
        ],
        2,
        "An error shown before the person has tried anything feels like being scolded. Check on submit, then show every problem.",
      ),
    ],
  },

  /* ------------------------------------------------------------ Module 5: fetching data */
  {
    id: "react-5-1",
    title: "Loading data with useEffect",
    minutes: 14,
    blocks: [
      p(
        "Real apps show data that lives on a server: students, products, messages. The page asks the server with **fetch**, and shows the answer when it arrives. That takes time, so the page needs a way to say 'one moment' first.",
      ),
      p(
        "Fetching is a **side effect**: something your component does that is not just drawing. React has a hook for those, `useEffect`. It runs a function **after** the component has appeared on the screen.",
      ),
      jsx(
        'import { useEffect, useState } from "react";\n\nexport default function App() {\n  const [students, setStudents] = useState([]);\n  const [loading, setLoading] = useState(true);\n\n  useEffect(() => {\n    fetch("/api/students")\n      .then((response) => response.json())\n      .then((data) => {\n        setStudents(data);\n        setLoading(false);\n      });\n  }, []);\n\n  if (loading) return <p>Loading...</p>;\n  return (\n    <ul>\n      {students.map((s) => (\n        <li key={s.id}>{s.name}</li>\n      ))}\n    </ul>\n  );\n}',
        "Start as loading, ask the server, then show what came back",
      ),
      p("Take it in order:"),
      list(
        [
          "The page first appears with `loading` true and no students, so it says **Loading...**.",
          "Right after, `useEffect` runs and calls `fetch`. The page stays as it is.",
          "When the answer arrives, the two `set` calls change the state, and React draws the list.",
        ],
        true,
      ),
      p(
        "The `[]` at the end of `useEffect` is the **dependency list**. An empty list means 'run once, when the component first appears'. Leave it out and the effect runs after every draw: it fetches, sets state, draws, fetches again, and never stops.",
      ),
      warn(
        "Never call `fetch` straight in the body of the component. It would run on every draw, and setting state there would start an endless loop. It belongs in `useEffect`.",
      ),
      tip(
        "While you practise, your server is pretend: the task tells you which addresses answer, and the answers are held until the checker lets them through. That is how Witness can test the 'Loading...' moment.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'import { useEffect, useState } from "react";\n\nexport default function App() {\n  const [quote, setQuote] = useState(null);\n\n  useEffect(() => {\n    fetch("/api/quote")\n      .then((response) => response.json())\n      .then((data) => setQuote(data));\n  }, []);\n\n  if (!quote) return <p>Loading...</p>;\n  return <p>{quote.text}</p>;\n}',
        prompt:
          "The server isn't set up for this one, so it fails. Read the Output to see how a failure looks.",
      },
      check(
        "react-5-1-a",
        "What does the empty `[]` in `useEffect(() => { ... }, [])` mean?",
        [
          "Never run the effect",
          "Run the effect once, when the component first appears",
          "Run the effect on every draw",
          "Run the effect for every item in an array",
        ],
        1,
        "The dependency list says when to run again. Empty means nothing can change, so it runs once.",
      ),
      check(
        "react-5-1-b",
        "Why is a `loading` state useful?",
        [
          "It makes the server faster",
          "It lets the page say something while it waits for the answer",
          "fetch needs it to work",
          "It stops useEffect running twice",
        ],
        1,
        "The answer takes time. The loading state lets the page show a message instead of an empty or half-drawn screen.",
      ),
    ],
  },
  {
    id: "react-5-2",
    title: "When things go wrong, and sending data",
    minutes: 14,
    blocks: [
      p(
        "Servers fail. The network drops, the address is wrong, the server has a bad day. A page that only handles the happy path shows **Loading...** forever, which is worse than an error. A well-made list has **four** states: loading, error, empty and ready.",
      ),
      p(
        "`fetch` has a trap: it only fails when the network does. A server saying `500 Internal Server Error` still **succeeds**, as far as `fetch` is concerned. Check `response.ok` yourself, and throw if it is false.",
      ),
      jsx(
        'const [status, setStatus] = useState("loading");\nconst [students, setStudents] = useState([]);\n\nfunction load() {\n  setStatus("loading");\n  fetch("/api/students")\n    .then((response) => {\n      if (!response.ok) throw new Error("bad status");\n      return response.json();\n    })\n    .then((data) => {\n      setStudents(data);\n      setStatus("ready");\n    })\n    .catch(() => setStatus("error"));\n}',
        "One status says which of the states the page is in",
      ),
      jsx(
        'if (status === "loading") return <p>Loading...</p>;\nif (status === "error") {\n  return (\n    <div>\n      <p>Could not load students</p>\n      <button onClick={load}>Try again</button>\n    </div>\n  );\n}\nif (students.length === 0) return <p>No students yet</p>;\nreturn <ul>{/* the list */}</ul>;',
        "Each state gets its own message, and a way out of the error",
      ),
      p(
        "A **Try again** button calls the same `load` function again. Because `load` starts by setting the status back to loading, the person sees that something is happening.",
      ),
      p(
        "To **send** data, give `fetch` a second argument: the method, a header that says the body is JSON, and the body itself as text.",
      ),
      jsx(
        'fetch("/api/notes", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify({ text: "Buy milk" }),\n})\n  .then((response) => response.json())\n  .then((note) => setNotes([...notes, note]));',
        "POST a new note, then add the note the server sends back",
      ),
      p(
        "Use the note the **server sends back**, not the one you typed. The server decides the `id` and may clean the text up. Also switch the button off while the request is on its way (`disabled={saving}`), so a nervous double-click does not save twice.",
      ),
      warn(
        "Add the new note to a **copy** of the array: `[...notes, note]`. `notes.push(note)` changes the old array, and React will not notice.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'import { useState } from "react";\n\nexport default function App() {\n  const [saving, setSaving] = useState(false);\n  const [message, setMessage] = useState("");\n\n  function save() {\n    setSaving(true);\n    setTimeout(() => {\n      setSaving(false);\n      setMessage("Saved");\n    }, 800);\n  }\n\n  return (\n    <main>\n      <button disabled={saving} onClick={save}>\n        {saving ? "Saving..." : "Save"}\n      </button>\n      <p>{message}</p>\n    </main>\n  );\n}',
        prompt: "Make the message clear itself when you press Save again.",
      },
      check(
        "react-5-2-a",
        "The server answers `500`. What does `fetch` do?",
        [
          "Rejects, so `.catch` runs",
          "Succeeds, with `response.ok` set to false",
          "Retries by itself",
          "Throws an error you cannot catch",
        ],
        1,
        "fetch only rejects when the network fails. An error status still arrives as a normal response, so you must check `ok`.",
      ),
      check(
        "react-5-2-b",
        "Why use the note the server sends back after a POST, instead of the one you typed?",
        [
          "It is faster",
          "The server decides the id and may change the data",
          "fetch requires it",
          "It avoids needing state",
        ],
        1,
        "Only the server knows the final id and the saved text. Showing its answer keeps the page and the server in agreement.",
      ),
    ],
  },

  /* ------------------------------------------------------------------ Module 6: routing */
  {
    id: "react-6-1",
    title: "Pages and links",
    minutes: 12,
    blocks: [
      p(
        "A React app is one page, but people expect addresses: `/about`, `/students/2`. They want to bookmark a page, share it, press Back. **Routing** gives each address its own component, without reloading anything.",
      ),
      p(
        "Witness teaches the same router most React projects use, **React Router**. You import its pieces from `react-router-dom`:",
      ),
      jsx(
        'import { BrowserRouter, Routes, Route, Link } from "react-router-dom";\n\nfunction Home() {\n  return <h1>Home</h1>;\n}\nfunction About() {\n  return <h1>About</h1>;\n}\n\nexport default function App() {\n  return (\n    <BrowserRouter>\n      <nav>\n        <Link to="/">Home</Link>\n        <Link to="/about">About</Link>\n      </nav>\n      <Routes>\n        <Route path="/" element={<Home />} />\n        <Route path="/about" element={<About />} />\n      </Routes>\n    </BrowserRouter>\n  );\n}',
        "Two pages, and the links between them",
      ),
      list([
        "`BrowserRouter` goes around everything. It keeps track of the current address.",
        "`Routes` holds the list of pages, and shows the **one** whose `path` matches the address.",
        "`Route` pairs a `path` with the `element` to show there.",
        "`Link` is the router's version of `<a>`. It changes the address and the page **without reloading**.",
      ]),
      p(
        "Things outside `Routes`, like the `nav` above, stay on screen on every page. That is how a header and menu are shared.",
      ),
      p(
        '`NavLink` is a `Link` that knows whether it points at the page you are on. It gets the class `active` and `aria-current="page"` automatically, so your CSS can highlight the current page.',
      ),
      jsx(
        '<NavLink to="/students">Students</NavLink>\n<NavLink to="/" end>Home</NavLink>',
        "end stops Home being active on every page that starts with /",
      ),
      warn(
        "Use `Link`, not `<a href>`, for pages of your own app. A plain `<a>` makes the browser load a new page, and everything in state is lost.",
      ),
      tip(
        "A route with `path=\"*\"` matches anything nobody else did. Put your 'Page not found' message there.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'import { BrowserRouter, Routes, Route, Link } from "react-router-dom";\n\nexport default function App() {\n  return (\n    <BrowserRouter>\n      <nav>\n        <Link to="/">Home</Link> <Link to="/help">Help</Link>\n      </nav>\n      <Routes>\n        <Route path="/" element={<h1>Home</h1>} />\n        <Route path="/help" element={<h1>Help</h1>} />\n        <Route path="*" element={<h1>Not found</h1>} />\n      </Routes>\n    </BrowserRouter>\n  );\n}',
        prompt: "Add a third page at /contact, with a link to it.",
      },
      check(
        "react-6-1-a",
        'Why use `<Link to="/about">` instead of `<a href="/about">`?',
        [
          "Link looks nicer",
          "Link changes the page without reloading, so state is kept",
          "a does not work in React",
          "Link is required for CSS",
        ],
        1,
        "A plain anchor asks the browser for a new page. Link just changes the address and lets React draw the new component.",
      ),
      check(
        "react-6-1-b",
        'What does `<Route path="*" element={<NotFound />} />` match?',
        [
          "Only the home page",
          "Every address, even ones that other routes also match",
          "Any address that no other route matches",
          "Nothing: * is not allowed",
        ],
        2,
        "The star is the last resort. Routes with a more exact path win, and the star only shows when none of them fit.",
      ),
    ],
  },
  {
    id: "react-6-2",
    title: "Parameters, layouts and redirects",
    minutes: 14,
    blocks: [
      p(
        "You will not write one route for each student. A path can have a **parameter**: a part that changes, written with a colon. `/students/:id` matches `/students/1` and `/students/2`.",
      ),
      jsx(
        'import { useParams } from "react-router-dom";\n\n<Route path="/students/:id" element={<StudentPage />} />\n\nfunction StudentPage() {\n  const { id } = useParams();\n  const student = STUDENTS.find((s) => s.id === Number(id));\n  if (!student) return <p>No student with that id</p>;\n  return <h1>{student.name}</h1>;\n}',
        "useParams gives the changing part of the address",
      ),
      warn(
        'Parameters are always **text**. `useParams()` gives `"2"`, and `2 === "2"` is false. Turn it into a number with `Number(id)` before you compare it with a number.',
      ),
      p("To change the page from code, such as after a form is saved, use `useNavigate`:"),
      jsx(
        'import { useNavigate } from "react-router-dom";\n\nconst navigate = useNavigate();\nnavigate("/dashboard");   // go to a page\nnavigate(-1);             // go back, like the Back button',
        "navigate goes to a path, or back in the history",
      ),
      p(
        "To send someone away **while drawing**, return a `<Navigate>`. It is how you protect a page: if nobody is signed in, show the login page instead.",
      ),
      jsx(
        'function Dashboard({ user }) {\n  if (!user) return <Navigate to="/login" replace />;\n  return <h1>Welcome, {user}</h1>;\n}',
        "replace swaps the address instead of adding to the history, so Back does not bounce",
      ),
      p(
        "Finally, pages often share a frame: the same header around every page. Make the frame a route with children, and put an `<Outlet />` where the child page goes.",
      ),
      jsx(
        'function Layout() {\n  return (\n    <div>\n      <nav>{/* links */}</nav>\n      <Outlet />\n    </div>\n  );\n}\n\n<Routes>\n  <Route element={<Layout />}>\n    <Route path="/" element={<Home />} />\n    <Route path="/about" element={<About />} />\n  </Route>\n</Routes>',
        "Layout is drawn for every child route; Outlet is where the child appears",
      ),
      tip(
        "The part after `?` in an address is the **search**: `/students?course=react`. Read and change it with `useSearchParams()`. It works like state, but it lives in the address, so a search can be bookmarked.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'import { BrowserRouter, Routes, Route, Link, useParams } from "react-router-dom";\n\nfunction Hello() {\n  const { name } = useParams();\n  return <h1>Hello, {name}!</h1>;\n}\n\nexport default function App() {\n  return (\n    <BrowserRouter>\n      <Link to="/hello/Asha">Asha</Link> <Link to="/hello/Ravi">Ravi</Link>\n      <Routes>\n        <Route path="/hello/:name" element={<Hello />} />\n      </Routes>\n    </BrowserRouter>\n  );\n}',
        prompt: "Add a third name, and a home page at / that says 'Pick a name'.",
      },
      check(
        "react-6-2-a",
        "On `/students/2`, why does `students.find((s) => s.id === id)` find nothing?",
        [
          "find does not work on arrays of objects",
          'id from useParams is the text "2", and the ids are numbers',
          "The route has no element",
          "useParams only works in a Layout",
        ],
        1,
        'Parameters come from the address, so they are text. Strict comparison between "2" and 2 is false: use Number(id).',
      ),
      check(
        "react-6-2-b",
        "What does `<Outlet />` do inside a layout route?",
        [
          "Shows the child route that matches the address",
          "Opens a new browser window",
          "Redirects to the home page",
          "Lists every route in the app",
        ],
        0,
        "The layout draws its frame, and Outlet is the hole where the matching child route's element appears.",
      ),
    ],
  },
];
