import type { Lesson } from "@witness/shared";
import { check, jsx, list, p, tip, warn } from "../helpers.js";

/** React, Advanced: performance, testing components, and a complete project. */
export const reactAdvancedLessons: Lesson[] = [
  /* ------------------------------------------------------------------ Module 7: performance */
  {
    id: "react-7-1",
    title: "Why a page redraws, and how to redraw less",
    minutes: 13,
    blocks: [
      p(
        "React is fast because it only changes the parts of the page that changed. But before it can find out what changed, it has to **call your components again**. That call is a *render*. A render is cheap, until a page has hundreds of rows, or a row does real work.",
      ),
      p(
        "A component renders again when its own state changes, when its **parent** renders, or when a context it reads changes. The second reason surprises people: a child re-renders whenever its parent does, even if the child's props are exactly the same.",
      ),
      jsx(
        'function Row({ name }) {\n  const renders = useRef(0);\n  renders.current += 1;\n  return (\n    <li>\n      {name} (drawn {renders.current}x)\n    </li>\n  );\n}\n\nexport default function App() {\n  const [note, setNote] = useState("");\n  return (\n    <main>\n      <input value={note} onChange={(e) => setNote(e.target.value)} />\n      <ul>\n        <Row name="Asha" />\n        <Row name="Ravi" />\n      </ul>\n    </main>\n  );\n}',
        "Every key you type in the note box draws every Row again",
      ),
      p(
        "The `useRef` counter above is a handy way to **see** renders: it keeps its number between renders and does not cause one. Type in the box and watch the counts climb, although no Row has anything new to show.",
      ),
      p(
        "`memo` fixes that. `memo(Row)` makes a version of Row that remembers its last props, and skips the render when the new props are the same.",
      ),
      jsx(
        'import { memo } from "react";\n\nconst Row = memo(function Row({ name }) {\n  // same body as before\n});',
        "Now typing in the box leaves every Row alone",
      ),
      p(
        '"The same" means compared with `===`. Strings and numbers are the same when they look the same. But an object, an array or a function is a **new one** every render, even if it holds the same things. That is why `memo` sometimes seems to do nothing.',
      ),
      list([
        "`useMemo(() => work(), [a, b])` remembers the **result** of work, and redoes it only when `a` or `b` changed.",
        "`useCallback(fn, [a, b])` remembers a **function**, so a memo child receives the same one each time.",
        "Both take a list of dependencies, just like `useEffect`.",
      ]),
      jsx(
        "const visible = useMemo(() => students.filter((s) => s.name.includes(query)), [students, query]);\n\nconst remove = useCallback((id) => {\n  setStudents((current) => current.filter((s) => s.id !== id));\n}, []);",
        "The function uses the newest list through setStudents(current => ...), so it needs no dependencies",
      ),
      warn(
        "Do not wrap everything. `memo`, `useMemo` and `useCallback` cost a little each time, and they make code harder to read. Measure first: add them where a slow or busy part is redrawn for no reason.",
      ),
      tip(
        "The best fix is often to **move state down**. If only one small component needs the text of a search box, keep the state inside that component, and the rest of the page never redraws as you type.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'import { memo, useRef, useState } from "react";\n\nconst Row = function Row({ name }) {\n  const renders = useRef(0);\n  renders.current += 1;\n  return (\n    <li>\n      {name} (drawn {renders.current}x)\n    </li>\n  );\n};\n\nexport default function App() {\n  const [note, setNote] = useState("");\n  return (\n    <main>\n      <input value={note} onChange={(e) => setNote(e.target.value)} />\n      <ul>\n        <Row name="Asha" />\n        <Row name="Ravi" />\n      </ul>\n    </main>\n  );\n}',
        prompt:
          "Type in the box and watch the counts. Then wrap Row in `memo(...)` and type again.",
      },
      check(
        "react-7-1-a",
        "A parent renders. Its child, which is **not** wrapped in memo, gets exactly the same props as before. What happens to the child?",
        [
          "Nothing: React sees the props are the same",
          "It renders again, because its parent rendered",
          "It renders only if it has state",
          "React shows an error",
        ],
        1,
        "Without memo, React does not compare props at all. A child draws again every time its parent does.",
      ),
      check(
        "react-7-1-b",
        "A Row is wrapped in `memo`, but its parent passes `style={{ color: 'red' }}`. Why does memo seem to fail?",
        [
          "memo only works on numbers",
          "The style object is a new object on every render, so the props are never the same",
          "Inline styles are not allowed with memo",
          "memo needs a second argument",
        ],
        1,
        "memo compares each prop with ===. A freshly written object is never === the old one, even if it holds the same values.",
      ),
    ],
  },
  {
    id: "react-7-2",
    title: "Expensive work, long lists and big pages",
    minutes: 13,
    blocks: [
      p(
        "Some renders are slow for a different reason: a component does a **lot of work** in its body, like sorting thousands of items or searching through them. That work is repeated on every render, even when its inputs are unchanged.",
      ),
      jsx(
        'function Search({ items }) {\n  const [query, setQuery] = useState("");\n  const [dark, setDark] = useState(false);\n\n  // runs on every render, even when only "dark" changed\n  const matches = items.filter((item) => item.toLowerCase().includes(query.toLowerCase()));\n  // ...\n}',
        "Flipping the dark switch repeats a search that has the same answer",
      ),
      p(
        "Wrap the work in `useMemo`, with the values it **reads** as dependencies. The search then runs when `items` or `query` change, and not when `dark` does.",
      ),
      jsx(
        "const matches = useMemo(\n  () => items.filter((item) => item.toLowerCase().includes(query.toLowerCase())),\n  [items, query],\n);",
        "The dependency list is the list of values the function reads",
      ),
      p(
        "If a dependency is missing, you get a **stale** answer: the memo keeps returning an old result because it never noticed the change. If a dependency is an object written inline, it changes every render and the memo never helps.",
      ),
      warn(
        "`useMemo` is a hint, not a promise. React may throw a remembered value away. Never put code in it that must run exactly once, like sending a request. That belongs in an event handler or `useEffect`.",
      ),
      p(
        "**Keys** matter for performance too. When a list changes, React uses each item's `key` to decide which row is which.",
      ),
      list([
        "A **stable, unique** key, such as a database id, lets React move, add and remove just the rows that changed.",
        "An **index** as a key goes wrong when the list is reordered or an item is removed: the rows below change places with their state.",
        "A **random** key (`Math.random()`) is the worst: every render makes brand new rows, and every row loses its state.",
      ]),
      jsx(
        "{students.map((student) => (\n  <Row key={student.id} student={student} />\n))}",
        "The id belongs to the student, so it follows the student wherever the list goes",
      ),
      p(
        "For very long lists, the best answer is not to draw the rows nobody can see. Show 20 at a time with a **Show more** button, or use a *windowing* library that only draws the rows on screen. A thousand rows you never see are a thousand rows of work for nothing.",
      ),
      jsx(
        "const [shown, setShown] = useState(20);\n\n{items.slice(0, shown).map((item) => <Row key={item.id} item={item} />)}\n{shown < items.length && (\n  <button onClick={() => setShown((n) => n + 20)}>Show more</button>\n)}",
        "Draw twenty rows, and twenty more when asked",
      ),
      tip(
        "Load big pieces of an app only when they are needed. `lazy(() => import('./Chart'))` inside a `Suspense` fetches the code for a heavy screen the first time someone opens it, so the first page loads faster.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'import { useMemo, useState } from "react";\n\nlet searches = 0;\n\nexport default function App() {\n  const [query, setQuery] = useState("");\n  const [dark, setDark] = useState(false);\n  const names = ["Asha", "Ravi", "Meena", "Kabir"];\n\n  searches += 1;\n  const matches = names.filter((n) => n.toLowerCase().includes(query.toLowerCase()));\n\n  return (\n    <main>\n      <input value={query} onChange={(e) => setQuery(e.target.value)} />\n      <button onClick={() => setDark(!dark)}>{dark ? "Dark" : "Light"}</button>\n      <p>Searches run: {searches}</p>\n      <p>{matches.join(", ")}</p>\n    </main>\n  );\n}',
        prompt:
          "Press the button and watch the count go up for no reason. Wrap the filter in `useMemo` with the right dependencies so only typing runs a search.",
      },
      check(
        "react-7-2-a",
        "`useMemo(() => sortStudents(students), [])` is written with an empty dependency list. What goes wrong?",
        [
          "It sorts on every render",
          "It sorts once, so later changes to students never show in the sorted list",
          "It throws an error",
          "It sorts the list backwards",
        ],
        1,
        "An empty list means 'never recompute'. The first answer is kept forever, even after `students` changes.",
      ),
      check(
        "react-7-2-b",
        "A list of students can be reordered and have items removed. Which key is right for each row?",
        [
          "The row's position in the list",
          "A random number made while rendering",
          "The student's id",
          "The student's name, even if two students share one",
        ],
        2,
        "An id belongs to the student and is unique. A position changes when the list does, and a random number changes every render.",
      ),
    ],
  },

  /* ------------------------------------------------------------------ Module 8: testing components */
  {
    id: "react-8-1",
    title: "Tests that use the page like a person",
    minutes: 12,
    blocks: [
      p(
        "A test is a small program that uses your code and checks the result, so you find out about a bug **before** your users do. For a React component, the best tests behave like a person: they find things on the page, click, type, and then look at what is shown.",
      ),
      p("Every test has the same three parts, often called **arrange, act, assert**:"),
      list(
        [
          "**Arrange**: show the component, with the data it needs.",
          "**Act**: do what a person does: click, type, submit.",
          "**Assert**: check what the page now says.",
        ],
        true,
      ),
      jsx(
        'test("adding a student shows it in the list", async () => {\n  // arrange\n  render(<Roster />);\n\n  // act\n  await user.type(screen.getByLabelText("Name"), "Asha");\n  await user.click(screen.getByRole("button", { name: "Add" }));\n\n  // assert\n  expect(screen.getByText("Asha")).toBeInTheDocument();\n});',
        "This is how the popular React Testing Library reads: find by label and role, not by class name",
      ),
      p(
        "Look at how the test finds things: by the **label** on an input and the **role and name** of a button. That is how a person (and a screen reader) finds them. It is also why this kind of test lasts: you can rewrite the inside of the component, rename every variable and class, and the test still passes, because the page still behaves the same.",
      ),
      warn(
        "Do not test **how** a component is built (the name of a state variable, which function was called). Test what a person sees and does. Tests of the inside break when you tidy the code, and they pass when the page is broken.",
      ),
      p("That means a testable component is also a **usable** one. Three habits make both better:"),
      list([
        "Give every input a real `label` joined with `htmlFor` and `id`. A test, and a person using a screen reader, can then find it by name.",
        "Use a real `button` for things that click, not a clickable `div`. Buttons have a role, can be reached with the keyboard, and can be `disabled`.",
        "Say what happened in text: an error or a success message, not only a change of colour.",
      ]),
      jsx(
        '<label htmlFor="email">Email</label>\n<input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />\n<button type="submit">Join</button>',
        "A labelled input and a real button can both be found by a person, and by a test",
      ),
      tip(
        "A good name for a test says what a person can do: 'shows an error when the email is wrong', not 'test 3'. When it fails, the name tells you what stopped working.",
      ),
      check(
        "react-8-1-a",
        "Which of these is the best thing for a component test to check?",
        [
          "That `setCount` was called once",
          "That the paragraph says `Count: 1` after a click on the button",
          "That the component has a state variable called count",
          "That the button has the class `btn-primary`",
        ],
        1,
        "A person sees the text on the page. Checking it means the test still passes if you rewrite how the count is stored.",
      ),
      check(
        "react-8-1-b",
        "Why is `<div onClick={save}>Save</div>` a poor choice for a button?",
        [
          "It is slower than a button",
          "It has no button role, cannot be reached with the keyboard, and a test cannot find it as a button",
          "divs cannot have onClick",
          "It cannot show text",
        ],
        1,
        "A real `button` comes with its role, keyboard use and disabled state for free. A div has none of them.",
      ),
    ],
  },
  {
    id: "react-8-2",
    title: "Saying what happened, and finding bugs",
    minutes: 13,
    blocks: [
      p(
        "Tests, and people, need to be **told** what happened. A form that quietly does nothing looks broken. Plain words in the page, with the right **role**, make a message easy to find, and screen readers read it out.",
      ),
      list([
        '`role="alert"` is for something wrong that the person must notice now, such as a form error. It is read out at once.',
        "`role=\"status\"` is for something good or neutral, like 'Saved' or 'Loading'. It is read out politely.",
        "`aria-invalid={true}` on an input says that its text is not accepted.",
        "`disabled` on a button that must not be pressed, for example while saving.",
      ]),
      jsx(
        '<input id="email" aria-invalid={Boolean(error)} value={email} onChange={...} />\n{error && <p role="alert">{error}</p>}\n{saved && <p role="status">Saved</p>}\n<button type="submit" disabled={saving}>\n  {saving ? "Saving..." : "Save"}\n</button>',
        "Every state the person can be in is written down in the page",
      ),
      p(
        "When someone reports a bug, a good habit is to **write the test first**. Turn what they did into steps, watch the test fail, then fix the component until it passes. That way you know the bug is really gone, and it can never quietly come back.",
      ),
      jsx(
        "// the report: 'my cart total is wrong after I remove something'\n// the steps:\n//   1. Add Tea (₹30) and Biscuits (₹20)\n//   2. Remove Tea\n//   3. The total should be ₹20, but it says ₹50",
        "A bug report is already a test: the steps, and what should have happened",
      ),
      p(
        "Read bugs in this order. First **reproduce** it, with the smallest steps you can. Then find **which value is wrong**: is it in state, or only in what is shown? Then fix that one thing. Many bugs in components come from a handful of causes:",
      ),
      list([
        "Changing state **in place** (`items.push(x)`) instead of making a new array. React does not notice, so nothing redraws.",
        "Using the state from an **old render** inside a handler. Use the function form, `setCount((n) => n + 1)`, when the new value depends on the old.",
        "A **derived** value kept in state, which then goes out of date. Work it out while rendering instead: `const total = items.reduce(...)`.",
        "A missing **key**, or a changing one, so rows mix up their state.",
      ]),
      jsx(
        "// wrong: the same array, so React sees no change\nitems.push(newItem);\nsetItems(items);\n\n// right: a new array\nsetItems([...items, newItem]);",
        "State must be replaced, never changed in place",
      ),
      warn(
        "Do not keep a total, a count or a filtered list in state next to the list it comes from. Two copies drift apart. Keep the list in state, and calculate the rest while rendering.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'import { useState } from "react";\n\nexport default function App() {\n  const [items, setItems] = useState(["Tea"]);\n\n  function add() {\n    items.push("Biscuits");\n    setItems(items);\n  }\n\n  return (\n    <main>\n      <button onClick={add}>Add biscuits</button>\n      <p>{items.length} item(s): {items.join(", ")}</p>\n    </main>\n  );\n}',
        prompt:
          "Press the button: nothing changes. Fix it so React notices, by giving setItems a new array.",
      },
      check(
        "react-8-2-a",
        "A form must tell a person their email is wrong. Which is best?",
        [
          "Turn the input's border red and say nothing",
          "Show the words 'Enter a valid email' in a paragraph with role=\"alert\"",
          "Use an alert() popup every keystroke",
          "Hide the submit button",
        ],
        1,
        "Words are found by people, screen readers and tests. A colour alone is invisible to many people, and to tests.",
      ),
      check(
        "react-8-2-b",
        "A click handler does `setCount(count + 1)` twice in a row, and the count only goes up by 1. How do you make it go up by 2?",
        [
          "Call setCount three times",
          "Use setCount((n) => n + 1) both times",
          "Write count = count + 2",
          "Wrap the handler in memo",
        ],
        1,
        "Both calls saw the same old `count`. The function form always starts from the newest value.",
      ),
    ],
  },

  /* ------------------------------------------------------------------ Module 9: a complete project */
  {
    id: "react-9-1",
    title: "Sharing state: reducers, context and hooks",
    minutes: 14,
    blocks: [
      p(
        "A small app keeps state in `App` and passes it down as props. A bigger one runs into two problems: the **state logic** is spread over many handlers, and some data is needed **deep** in the tree, so props must be passed through components that do not use them.",
      ),
      p(
        "Both have tidy answers. `useReducer` puts every change to the state in **one function**. Context lets any component read shared data without passing it down by hand. And a **custom hook** packages a piece of logic so many components can reuse it.",
      ),
      p(
        "A **reducer** is a plain function: it takes the current state and an *action* (an object saying what happened) and returns the next state. It never changes the old state.",
      ),
      jsx(
        'function reducer(state, action) {\n  switch (action.type) {\n    case "add":\n      return [...state, { id: action.id, text: action.text, done: false }];\n    case "toggle":\n      return state.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t));\n    case "remove":\n      return state.filter((t) => t.id !== action.id);\n    default:\n      return state;\n  }\n}\n\nconst [tasks, dispatch] = useReducer(reducer, []);\n\ndispatch({ type: "toggle", id: 3 });',
        "Every way the list can change is written in one place, and dispatch asks for one of them",
      ),
      p(
        "Because the reducer is a plain function, it is easy to test on its own: give it a state and an action and compare the answer. No page needed.",
      ),
      p(
        "**Context** has three parts: create it, provide a value above the components that need it, and read it with `useContext`.",
      ),
      jsx(
        'const TasksContext = createContext(null);\n\nfunction TasksProvider({ children }) {\n  const [tasks, dispatch] = useReducer(reducer, []);\n  return (\n    <TasksContext.Provider value={{ tasks, dispatch }}>{children}</TasksContext.Provider>\n  );\n}\n\nfunction useTasks() {\n  const value = useContext(TasksContext);\n  if (!value) throw new Error("useTasks must be used inside a TasksProvider");\n  return value;\n}',
        "useTasks is a custom hook: a function whose name starts with use, and that calls other hooks",
      ),
      p(
        "Any component under the provider now writes `const { tasks, dispatch } = useTasks();`. The rule for **hooks** still holds: call them at the top of a component or another hook, never inside an `if`, a loop or a nested function.",
      ),
      warn(
        "Every component that reads a context draws again when its value changes. A `value={{ tasks, dispatch }}` written inline is a new object each time the provider renders. For a big app, wrap it in `useMemo`, or split what changes often from what does not.",
      ),
      tip(
        "Reach for the simplest tool first. State inside one component is fine. Lift it up to a parent when two components need it. Use context when passing it down by hand gets painful. Use a reducer when the ways to change it multiply.",
      ),
      check(
        "react-9-1-a",
        "What must a reducer **never** do?",
        [
          "Return a new array",
          "Change the old state in place, like state.push(...)",
          "Look at action.type",
          "Return the old state for an action it does not know",
        ],
        1,
        "React decides whether to redraw by comparing the old and new state. Changing the old one in place hides the change.",
      ),
      check(
        "react-9-1-b",
        "What makes a function a custom hook?",
        [
          "It is exported from its own file",
          "Its name starts with `use`, and it calls other hooks",
          "It returns JSX",
          "It is wrapped in memo",
        ],
        1,
        "A custom hook is just a function that uses hooks. Starting the name with `use` lets React's tools check the rules of hooks for it.",
      ),
    ],
  },
  {
    id: "react-9-2",
    title: "From plan to a finished app",
    minutes: 13,
    blocks: [
      p(
        "A finished app is not the one with the most features. It is the one that **works every time**, for the person using it. A good way to get there is to grow the app in small, working steps, and to plan before you type.",
      ),
      list(
        [
          "**Say what it does** in a sentence or two, and list what a person can do: add a task, mark it done, filter by done or open.",
          "**Sketch the screens**, and underline the data on each: what is shown, and what changes.",
          "**Choose where each piece of state lives**: in one component, a parent, or shared.",
          "**Build the smallest working version** first, then add one feature at a time, checking each.",
          "**Handle the unhappy paths**: loading, an error from the server, an empty list.",
          "**Check it like a person**, on a small phone screen too, then ship.",
        ],
        true,
      ),
      p(
        "Organise the folders by what the code is **for**. A common shape: `components/` for the pieces of the page, `hooks/` for custom hooks, `state/` for the reducer and context, and `api/` for the functions that call the server. Each file does one job, and its name says which.",
      ),
      jsx(
        "src/\n  App.jsx\n  components/\n    TaskList.jsx\n    TaskForm.jsx\n  state/\n    tasksReducer.js\n    TasksContext.jsx\n  api/\n    tasks.js",
        "Anyone opening the project can guess where to look",
      ),
      p(
        "Put the talking to the server in one place. A function such as `saveTask(text)` that calls `fetch` and returns the saved task keeps the components short, and when the address of the server changes you change one file.",
      ),
      jsx(
        'export async function saveTask(text) {\n  const response = await fetch("/api/tasks", {\n    method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify({ text }),\n  });\n  if (!response.ok) throw new Error("Could not save");\n  return response.json();\n}',
        "The component only has to say what it wants, and what to show if it fails",
      ),
      p("Then there is **shipping**. Before you put an app online:"),
      list([
        "Run the **production build** (`npm run build`). It makes small, fast files in a `dist` folder. Open them and check the app really works from there.",
        "Keep **settings that change** between your laptop and the real site, like the address of the API, in environment variables. In Vite they start with `VITE_`. Never put secret keys in a front end: anyone can read them.",
        "Check the page with the keyboard only, at a narrow width, and with the network switched off to see the error you wrote.",
        "Deploy to a host such as Netlify, Vercel or GitHub Pages, and open the **live** address yourself.",
      ]),
      warn(
        "A single-page app with routes needs the host to send `index.html` for every address. If a page works when you click a link but shows 'not found' when you refresh, the host needs that rule.",
      ),
      tip(
        "Keep a short list of the things the app does and run through it by hand before every release. Better still, turn each one into a test as you go, and let the computer do the remembering.",
      ),
      check(
        "react-9-2-a",
        "You are building an app. What is the best first step after planning?",
        [
          "Build every feature, then run it once at the end",
          "Build the smallest version that works, check it, then add one feature at a time",
          "Style everything first",
          "Deploy it before it does anything",
        ],
        1,
        "Small working steps mean a bug is always in the last thing you did. Everything-at-once hides where it came from.",
      ),
      check(
        "react-9-2-b",
        "Where does the API key for a paid service belong in a React app?",
        [
          "In a VITE_ variable, so the app can read it",
          "In the code, in a constant",
          "On a server you control, which makes the request for the app",
          "In localStorage",
        ],
        2,
        "Everything shipped to the browser can be read by anyone. A secret has to stay on a server, which calls the service for you.",
      ),
    ],
  },
];
