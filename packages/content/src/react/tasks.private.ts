import type { TaskPrivate } from "@witness/shared";
import { scenario } from "../helpers.js";

const app = (code: string) => ({ "App.jsx": code });

/** Server-only: hidden checks, reference answers and common mistakes for React Foundation. */
export const reactTasksPrivate: Record<string, TaskPrivate> = {
  "react-1-easy": {
    hiddenChecks: [
      scenario(
        "There is exactly one heading and one paragraph",
        [],
        [
          { selector: "h1", count: 1 },
          { selector: "p", count: 1 },
        ],
      ),
    ],
    solution: app(
      "export default function App() {\n  return (\n    <main>\n      <h1>Hello, Witness</h1>\n      <p>6 x 7 = {6 * 7}</p>\n    </main>\n  );\n}\n",
    ),
    commonMistakes: [
      "Writing {6 * 7} outside the paragraph, or in quotes, so it prints as text",
      "Returning two elements without a parent",
    ],
  },
  "react-1-medium": {
    hiddenChecks: [
      scenario(
        "Each piece appears once, and the welcome text is exact",
        [],
        [
          { selector: "header", count: 1 },
          { selector: "footer", count: 1 },
          { selector: "main p", text: "Welcome back." },
        ],
      ),
    ],
    solution: app(
      "function Header() {\n  return (\n    <header>\n      <h1>Witness</h1>\n    </header>\n  );\n}\n\nfunction Footer() {\n  return (\n    <footer>\n      <p>Made in India</p>\n    </footer>\n  );\n}\n\nexport default function App() {\n  return (\n    <div>\n      <Header />\n      <main>\n        <p>Welcome back.</p>\n      </main>\n      <Footer />\n    </div>\n  );\n}\n",
    ),
    commonMistakes: [
      "Putting the footer before the main element",
      "Calling Header() as a function instead of using <Header />",
      "Naming a component in lower case, so React treats it as an unknown tag",
    ],
  },
  "react-1-hard": {
    hiddenChecks: [
      scenario(
        "The other lines are right too",
        [],
        [
          { selector: "li:nth-of-type(2)", text: "Science: 74" },
          { selector: "li:nth-of-type(3)", text: "English: 90" },
        ],
      ),
      scenario(
        "Summary adds no wrapper: its paragraphs sit directly in main",
        [],
        [
          { selector: "main > #total" },
          { selector: "main > #average" },
          { selector: "#total + #average" },
        ],
      ),
    ],
    solution: app(
      'function Summary({ maths, science, english }) {\n  const total = maths + science + english;\n  return (\n    <>\n      <p id="total">Total: {total}</p>\n      <p id="average">Average: {total / 3}</p>\n    </>\n  );\n}\n\nexport default function App() {\n  const maths = 82;\n  const science = 74;\n  const english = 90;\n\n  return (\n    <main>\n      <h1>Report card</h1>\n      <ul>\n        <li>Maths: {maths}</li>\n        <li>Science: {science}</li>\n        <li>English: {english}</li>\n      </ul>\n      <Summary maths={maths} science={science} english={english} />\n    </main>\n  );\n}\n',
    ),
    commonMistakes: [
      "Wrapping the summary in a div, so the paragraphs are not direct children of main",
      "Writing the numbers into the text instead of working them out",
      "Forgetting that average needs the total divided by 3",
    ],
  },

  "react-2-easy": {
    hiddenChecks: [
      scenario(
        "The third greets Meena, and nothing else is a greeting",
        [],
        [
          { selector: "p.greeting:nth-of-type(3)", text: "Hello, Meena!" },
          { selector: "main > p.greeting", count: 3 },
        ],
      ),
    ],
    solution: app(
      'function Greeting({ name }) {\n  return <p className="greeting">Hello, {name}!</p>;\n}\n\nexport default function App() {\n  return (\n    <main>\n      <Greeting name="Asha" />\n      <Greeting name="Ravi" />\n      <Greeting name="Meena" />\n    </main>\n  );\n}\n',
    ),
    commonMistakes: [
      "Using class instead of className",
      "Writing Hello, name! so the word name is printed, instead of {name}",
      "Forgetting the curly braces around name in the component's brackets",
    ],
  },
  "react-2-medium": {
    hiddenChecks: [
      scenario(
        "Many clicks, with the plural",
        Array.from({ length: 12 }, () => ({ click: "#like" })),
        [
          { selector: "#like", text: "Like (12)" },
          { selector: "#status", text: "12 people like this" },
        ],
      ),
      scenario(
        "Two clicks is already plural",
        [{ click: "#like" }, { click: "#like" }],
        [{ selector: "#status", text: "2 people like this" }],
      ),
    ],
    solution: app(
      'import { useState } from "react";\n\nexport default function App() {\n  const [likes, setLikes] = useState(0);\n\n  let status = "Be the first to like this.";\n  if (likes === 1) status = "1 person likes this";\n  else if (likes > 1) status = `${likes} people like this`;\n\n  return (\n    <main>\n      <button id="like" onClick={() => setLikes(likes + 1)}>\n        Like ({likes})\n      </button>\n      <p id="status">{status}</p>\n    </main>\n  );\n}\n',
    ),
    commonMistakes: [
      "onClick={setLikes(likes + 1)}, which runs while drawing",
      "Writing 1 people like this",
      "Changing likes directly with likes = likes + 1",
    ],
  },
  "react-2-hard": {
    hiddenChecks: [
      scenario(
        "Coffee counts on its own, and Tea stays at zero",
        [
          { click: "section.counter:nth-of-type(2) .plus" },
          { click: "section.counter:nth-of-type(2) .plus" },
          { click: "section.counter:nth-of-type(2) .plus" },
        ],
        [
          { selector: "section.counter:nth-of-type(2) .count", text: "3" },
          { selector: "section.counter:nth-of-type(1) .count", text: "0" },
        ],
      ),
      scenario(
        "Reset only resets its own counter",
        [
          { click: "section.counter:nth-of-type(1) .plus" },
          { click: "section.counter:nth-of-type(1) .plus" },
          { click: "section.counter:nth-of-type(2) .plus" },
          { click: "section.counter:nth-of-type(2) .reset" },
        ],
        [
          { selector: "section.counter:nth-of-type(2) .count", text: "0" },
          { selector: "section.counter:nth-of-type(1) .count", text: "2" },
        ],
      ),
      scenario(
        "The buttons say what they do",
        [],
        [
          { selector: "section.counter:nth-of-type(1) .plus", text: "+" },
          { selector: "section.counter:nth-of-type(2) .reset", text: "Reset" },
        ],
      ),
    ],
    solution: app(
      'import { useState } from "react";\n\nfunction Counter({ label }) {\n  const [count, setCount] = useState(0);\n  return (\n    <section className="counter">\n      <h3>{label}</h3>\n      <span className="count">{count}</span>\n      <button className="plus" onClick={() => setCount(count + 1)}>\n        +\n      </button>\n      <button className="reset" onClick={() => setCount(0)}>\n        Reset\n      </button>\n    </section>\n  );\n}\n\nexport default function App() {\n  return (\n    <main>\n      <Counter label="Tea" />\n      <Counter label="Coffee" />\n    </main>\n  );\n}\n',
    ),
    commonMistakes: [
      "Keeping one count in App and passing it to both counters, so they move together",
      "Calling useState outside the Counter function",
      "Making Reset change the other counter as well",
    ],
  },

  "react-3-easy": {
    hiddenChecks: [
      scenario(
        "The other two items are listed in order",
        [],
        [
          { selector: "li:nth-of-type(2)", text: "Dal" },
          { selector: "li:nth-of-type(3)", text: "Tea" },
          { selector: "ul > li", count: 3 },
        ],
      ),
    ],
    solution: app(
      'const items = [\n  { id: 1, name: "Rice" },\n  { id: 2, name: "Dal" },\n  { id: 3, name: "Tea" },\n];\n\nexport default function App() {\n  return (\n    <ul>\n      {items.map((item) => (\n        <li key={item.id}>{item.name}</li>\n      ))}\n    </ul>\n  );\n}\n',
    ),
    commonMistakes: [
      "Showing {items} directly, which React can't draw for objects",
      "Forgetting the key",
      "Using a block body with braces and no return",
    ],
  },
  "react-3-medium": {
    hiddenChecks: [
      scenario(
        "Spaces alone are ignored",
        [{ type: "#item", text: "   " }, { submit: "#add" }],
        [
          { selector: "li", count: 0 },
          { selector: "#empty", text: "No items yet" },
        ],
      ),
      scenario(
        "Spaces around a name are trimmed",
        [{ type: "#item", text: "  Chai " }, { submit: "#add" }],
        [{ selector: "li", text: "Chai" }],
      ),
      scenario(
        "Three items keep their order, and the box is cleared each time",
        [
          { type: "#item", text: "A" },
          { submit: "#add" },
          { type: "#item", text: "B" },
          { submit: "#add" },
          { type: "#item", text: "C" },
          { submit: "#add" },
        ],
        [
          { selector: "li:nth-of-type(1)", text: "A" },
          { selector: "li:nth-of-type(2)", text: "B" },
          { selector: "li:nth-of-type(3)", text: "C" },
          { selector: "#item", value: "" },
        ],
      ),
    ],
    solution: app(
      'import { useState } from "react";\n\nexport default function App() {\n  const [text, setText] = useState("");\n  const [items, setItems] = useState([]);\n\n  function add(event) {\n    event.preventDefault();\n    const clean = text.trim();\n    if (!clean) return;\n    setItems([...items, { id: items.length + 1, name: clean }]);\n    setText("");\n  }\n\n  return (\n    <main>\n      <form id="add" onSubmit={add}>\n        <input id="item" value={text} onChange={(e) => setText(e.target.value)} />\n        <button type="submit">Add</button>\n      </form>\n      {items.length === 0 && <p id="empty">No items yet</p>}\n      <ul>\n        {items.map((item) => (\n          <li key={item.id}>{item.name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    ),
    commonMistakes: [
      "Forgetting event.preventDefault(), so the page reloads",
      "items.push(text), which changes the old array so React doesn't redraw",
      "Not clearing the box, or not trimming before checking if it is blank",
    ],
  },
  "react-3-hard": {
    hiddenChecks: [
      scenario(
        "Finishing everything says all done",
        [{ click: "li:nth-of-type(1) .toggle" }, { click: "li:nth-of-type(2) .toggle" }],
        [
          { selector: "#left", text: "All done" },
          { selector: "li.done", count: 2 },
        ],
      ),
      scenario(
        "Removing everything also says all done",
        [{ click: "li:nth-of-type(1) .remove" }, { click: "li:nth-of-type(1) .remove" }],
        [
          { selector: "li", count: 0 },
          { selector: "#left", text: "All done" },
        ],
      ),
      scenario(
        "A removed task takes its own state with it, and the others keep theirs",
        [{ click: "li:nth-of-type(2) .toggle" }, { click: "li:nth-of-type(1) .remove" }],
        [
          { selector: "li", count: 1 },
          { selector: "li .title", text: "Do the task" },
          { selector: "li.done", count: 1 },
          { selector: "li .toggle", text: "Undo" },
          { selector: "#left", text: "All done" },
        ],
      ),
    ],
    solution: app(
      'import { useState } from "react";\n\nconst START = [\n  { id: 1, title: "Read the lesson", done: false },\n  { id: 2, title: "Do the task", done: false },\n];\n\nexport default function App() {\n  const [tasks, setTasks] = useState(START);\n\n  const toggle = (id) =>\n    setTasks(tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));\n  const remove = (id) => setTasks(tasks.filter((task) => task.id !== id));\n\n  const left = tasks.filter((task) => !task.done).length;\n\n  return (\n    <main>\n      <ul>\n        {tasks.map((task) => (\n          <li key={task.id} className={task.done ? "done" : undefined}>\n            <span className="title">{task.title}</span>\n            <button className="toggle" onClick={() => toggle(task.id)}>\n              {task.done ? "Undo" : "Done"}\n            </button>\n            <button className="remove" onClick={() => remove(task.id)}>\n              Remove\n            </button>\n          </li>\n        ))}\n      </ul>\n      <p id="left">{left === 0 ? "All done" : `${left} left`}</p>\n    </main>\n  );\n}\n',
    ),
    commonMistakes: [
      "Using the position in the array as the key, so rows get mixed up after a removal",
      "Flipping the task by changing it directly instead of making a new object",
      "Saying 0 left instead of All done",
    ],
  },

  "react-ft-1": {
    hiddenChecks: [
      scenario(
        "There is one footer, and it sits last in the div",
        [],
        [{ selector: "footer", count: 1 }, { selector: "div > footer:last-child" }],
      ),
    ],
    solution: app(
      "function Footer() {\n  return (\n    <footer>\n      <p>Made by Witness</p>\n    </footer>\n  );\n}\n\nexport default function App() {\n  return (\n    <div>\n      <h1>Welcome</h1>\n      <Footer />\n    </div>\n  );\n}\n",
    ),
    commonMistakes: ["Putting the footer before the heading"],
  },
  "react-ft-2": {
    hiddenChecks: [
      scenario(
        "Pressing twice hides them again",
        [{ click: "#toggle" }, { click: "#toggle" }],
        [
          { selector: "#details", exists: false },
          { selector: "#toggle", text: "Show details" },
        ],
      ),
      scenario(
        "Three presses show them again",
        [{ click: "#toggle" }, { click: "#toggle" }, { click: "#toggle" }],
        [{ selector: "#details", text: "Details: bring a pen." }],
      ),
    ],
    solution: app(
      'import { useState } from "react";\n\nexport default function App() {\n  const [open, setOpen] = useState(false);\n  return (\n    <main>\n      <button id="toggle" onClick={() => setOpen(!open)}>\n        {open ? "Hide details" : "Show details"}\n      </button>\n      {open && <p id="details">Details: bring a pen.</p>}\n    </main>\n  );\n}\n',
    ),
    commonMistakes: [
      "Hiding the paragraph with CSS rather than leaving it out",
      "Not flipping back on the second press",
    ],
  },
  "react-ft-3": {
    hiddenChecks: [
      scenario(
        "Only 85 and above are top: Meena is, Ravi and Karan are not",
        [],
        [
          { selector: "li:nth-of-type(3).top" },
          { selector: "li:nth-of-type(2).top", exists: false },
          { selector: "li:nth-of-type(4).top", exists: false },
          { selector: "li:nth-of-type(4)", text: "Karan: 62" },
        ],
      ),
    ],
    solution: app(
      'const students = [\n  { id: 1, name: "Asha", marks: 91 },\n  { id: 2, name: "Ravi", marks: 78 },\n  { id: 3, name: "Meena", marks: 85 },\n  { id: 4, name: "Karan", marks: 62 },\n];\n\nexport default function App() {\n  return (\n    <ul>\n      {students.map((student) => (\n        <li key={student.id} className={student.marks >= 85 ? "top" : undefined}>\n          {student.name}: {student.marks}\n        </li>\n      ))}\n    </ul>\n  );\n}\n',
    ),
    commonMistakes: ["marks > 85, which leaves Meena out"],
  },
  "react-ft-4": {
    hiddenChecks: [
      scenario(
        "The second badge says Closed",
        [],
        [
          { selector: ".badge:nth-of-type(2)", text: "Closed" },
          { selector: ".badge", count: 2 },
        ],
      ),
    ],
    solution: app(
      'function Badge({ label, tone }) {\n  return (\n    <span className="badge" data-tone={tone}>\n      {label}\n    </span>\n  );\n}\n\nexport default function App() {\n  return (\n    <main>\n      <Badge label="New" tone="green" />\n      <Badge label="Closed" tone="red" />\n    </main>\n  );\n}\n',
    ),
    commonMistakes: ['Writing data-tone="tone", which gives every badge the text tone'],
  },
  "react-ft-5": {
    hiddenChecks: [
      scenario(
        "Cancelling gives a seat back, but never above three",
        [{ click: "#book" }, { click: "#cancel" }, { click: "#cancel" }, { click: "#cancel" }],
        [
          { selector: "#seats", text: "Seats left: 3" },
          { selector: "#book", disabled: false },
        ],
      ),
      scenario(
        "A cancel after the last seat frees one, and Book works again",
        [{ click: "#book" }, { click: "#book" }, { click: "#book" }, { click: "#cancel" }],
        [
          { selector: "#seats", text: "Seats left: 1" },
          { selector: "#book", disabled: false },
        ],
      ),
    ],
    solution: app(
      'import { useState } from "react";\n\nconst SEATS = 3;\n\nexport default function App() {\n  const [left, setLeft] = useState(SEATS);\n  return (\n    <main>\n      <p id="seats">Seats left: {left}</p>\n      <button id="book" disabled={left === 0} onClick={() => setLeft(left - 1)}>\n        Book\n      </button>\n      <button id="cancel" onClick={() => setLeft(Math.min(SEATS, left + 1))}>\n        Cancel\n      </button>\n    </main>\n  );\n}\n',
    ),
    commonMistakes: [
      "Letting Cancel go above 3",
      "Disabling the button when left is 1 instead of 0",
    ],
  },
  "react-ft-6": {
    hiddenChecks: [
      scenario(
        "Capital letters don't matter",
        [{ type: "#search", text: "MEE" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Meena" },
        ],
      ),
      scenario(
        "Clearing the search brings every name back",
        [
          { type: "#search", text: "zzz" },
          { type: "#search", text: "" },
        ],
        [
          { selector: "li", count: 5 },
          { selector: "#none", exists: false },
        ],
      ),
      scenario(
        "A name found in the middle still matches, and several can match",
        [{ type: "#search", text: "A" }],
        [
          { selector: "li", count: 5 },
          { selector: "li:nth-of-type(4)", text: "Karan" },
        ],
      ),
    ],
    solution: app(
      'import { useState } from "react";\n\nconst NAMES = ["Asha", "Ravi", "Meena", "Karan", "Divya"];\n\nexport default function App() {\n  const [search, setSearch] = useState("");\n  const shown = NAMES.filter((name) => name.toLowerCase().includes(search.toLowerCase()));\n\n  return (\n    <main>\n      <input id="search" value={search} onChange={(e) => setSearch(e.target.value)} />\n      {shown.length === 0 ? (\n        <p id="none">No matches</p>\n      ) : (\n        <ul>\n          {shown.map((name) => (\n            <li key={name}>{name}</li>\n          ))}\n        </ul>\n      )}\n    </main>\n  );\n}\n',
    ),
    commonMistakes: [
      "Comparing without lower-casing both sides",
      "Using startsWith instead of includes",
    ],
  },
};
