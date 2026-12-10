import type { Task } from "@witness/shared";
import { scenario } from "../helpers.js";
import { pageTask } from "./build.js";

export const app = (code: string) => ({ "App.jsx": code });

const START =
  'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n';

/** React practice: state, events, lists, forms and conditional rendering. */
export const reactPractice: Task[] = [
  pageTask("react", {
    slug: "counter",
    title: "Counter",
    difficulty: "easy",
    tags: ["state", "events"],
    text: [
      'Show a count in `<p id="count">`, starting at 0, and a button `+1` that adds one each time it\'s clicked.',
    ],
    starter: app(START),
    checks: [
      scenario("It starts at 0", [], [{ selector: "#count", text: "0" }]),
      scenario(
        "Two clicks make 2",
        [{ click: "button" }, { click: "button" }],
        [{ selector: "#count", text: "2" }],
      ),
    ],
    result: "A number that goes up when the button is clicked",
    hints: [
      "A value that changes and must show on screen is state.",
      "const [count, setCount] = useState(0);",
      "onClick={() => setCount(count + 1)} on the button.",
    ],
  }),
  pageTask("react", {
    slug: "show-hide",
    title: "Show and hide",
    difficulty: "easy",
    tags: ["state", "conditional rendering"],
    text: [
      'Show a button that says `Show answer`. Clicking it shows `<p id="answer">42</p>` and changes the button to `Hide answer`; clicking again hides it.',
    ],
    starter: app(START),
    checks: [
      scenario("The answer starts hidden", [], [{ selector: "#answer", exists: false }]),
      scenario(
        "Clicking shows it",
        [{ click: "button" }],
        [
          { selector: "#answer", text: "42" },
          { selector: "button", text: "Hide answer" },
        ],
      ),
    ],
    result: "A button that shows and hides an answer",
    hints: [
      "Keep a true/false in state.",
      '{open && <p id="answer">42</p>} shows the paragraph only when open is true.',
      "setOpen(!open) flips it; the button's text can depend on open too.",
    ],
  }),
  pageTask("react", {
    slug: "list-courses",
    title: "List the courses",
    difficulty: "easy",
    tags: ["lists", "keys"],
    text: [
      'Given `const courses = ["HTML", "CSS", "React"];` at the top of the file, show them as a `<ul>` with one `<li>` each, made with `map`. Give each item a key.',
    ],
    starter: app(
      'const courses = ["HTML", "CSS", "React"];\n\nexport default function App() {\n  return <main>{/* Your list goes here */}</main>;\n}\n',
    ),
    checks: [
      scenario("Three items", [], [{ selector: "ul li", count: 3 }]),
      scenario("The first is HTML", [], [{ selector: "ul li", text: "HTML" }]),
    ],
    result: "A list made from an array",
    hints: [
      "map turns each item of an array into something else: here, an li.",
      "Inside JSX, wrap the map in curly braces.",
      "{courses.map((c) => <li key={c}>{c}</li>)} inside a ul.",
    ],
  }),
  pageTask("react", {
    slug: "live-greeting",
    title: "Live greeting",
    difficulty: "medium",
    tags: ["forms", "controlled inputs"],
    text: [
      'Show a text box `<input id="name">` and under it `<p id="greeting">`. While the box is empty the greeting says `Hello, stranger`; as the student types, it says `Hello, ` and what they typed.',
    ],
    starter: app(START),
    checks: [
      scenario("Empty greets a stranger", [], [{ selector: "#greeting", text: "Hello, stranger" }]),
      scenario(
        "Typing greets by name",
        [{ type: "#name", text: "Asha" }],
        [{ selector: "#greeting", text: "Hello, Asha" }],
      ),
    ],
    result: "A greeting that follows what's typed",
    hints: [
      "The box's text lives in state; the box shows it with value and changes it with onChange.",
      "onChange={(e) => setName(e.target.value)}.",
      'Hello, {name || "stranger"}.',
    ],
  }),
  pageTask("react", {
    slug: "char-counter",
    title: "Character counter",
    difficulty: "medium",
    tags: ["forms", "derived values"],
    text: [
      'Show a `<textarea id="bio">` and a `<p id="left">` saying how many of 100 characters are left, as in `100 characters left`. When more than 100 are typed, the paragraph gets the class `over`.',
    ],
    starter: app(START),
    checks: [
      scenario("100 left at the start", [], [{ selector: "#left", text: "100 characters left" }]),
      scenario(
        "Counts what's typed",
        [{ type: "#bio", text: "Namaste" }],
        [{ selector: "#left", text: "93 characters left" }],
      ),
    ],
    result: "A text box with a live character count",
    hints: [
      "Keep only the text in state. Work out what's left from it while rendering.",
      "const left = 100 - text.length;",
      'className={left < 0 ? "over" : ""} on the paragraph.',
    ],
  }),
  pageTask("react", {
    slug: "todo-add",
    title: "Add to-dos",
    difficulty: "medium",
    tags: ["lists", "forms", "state"],
    text: [
      'Show a text box `<input id="task">`, a button `Add`, and a `<ul>`. Clicking Add puts the text at the end of the list and empties the box. Empty or spaces-only text is ignored.',
    ],
    starter: app(START),
    checks: [
      scenario(
        "Adding puts it in the list",
        [{ type: "#task", text: "Revise DBMS" }, { click: "button" }],
        [
          { selector: "ul li", text: "Revise DBMS" },
          { selector: "#task", value: "" },
        ],
      ),
    ],
    result: "A to-do list that grows",
    hints: [
      "Two pieces of state: the box's text and the list.",
      "Make a new array: setItems([...items, text]). Never push into the old one.",
      'Check text.trim() !== "" before adding, then setText("").',
    ],
  }),
  pageTask("react", {
    slug: "search-filter",
    title: "Search the list",
    difficulty: "medium",
    tags: ["lists", "forms", "derived values"],
    text: [
      'Given `const names = ["Asha", "Ravi", "Meena", "Arjun"];`, show a search box `<input id="q">` and a `<ul>` of the names that contain what\'s typed, ignoring case.',
    ],
    starter: app(
      'import { useState } from "react";\n\nconst names = ["Asha", "Ravi", "Meena", "Arjun"];\n\nexport default function App() {\n  return <main>{/* Your search goes here */}</main>;\n}\n',
    ),
    checks: [
      scenario("All four at first", [], [{ selector: "ul li", count: 4 }]),
      scenario(
        "Typing ar keeps Arjun",
        [{ type: "#q", text: "ar" }],
        [
          { selector: "ul li", count: 1 },
          { selector: "ul li", text: "Arjun" },
        ],
      ),
    ],
    result: "A list that narrows as you type",
    hints: [
      "Don't keep the filtered list in state; work it out from the query each render.",
      "names.filter((n) => n.toLowerCase().includes(q.toLowerCase())).",
      "Then map what's left to li elements.",
    ],
  }),
  pageTask("react", {
    slug: "tabs",
    title: "Tabs",
    difficulty: "medium",
    tags: ["state", "conditional rendering"],
    text: [
      'Show three buttons, `Lessons`, `Tasks` and `Tests`, and under them `<p id="panel">` saying which is open, as in `Lessons are open`. Lessons is open at first. The open tab\'s button has the class `active`.',
    ],
    starter: app(START),
    checks: [
      scenario("Lessons first", [], [{ selector: "#panel", text: "Lessons are open" }]),
      scenario(
        "Clicking Tasks opens it",
        [{ click: "button:nth-of-type(2)" }],
        [{ selector: "#panel", text: "Tasks are open" }],
      ),
    ],
    result: "Three tabs that switch the panel",
    hints: [
      "State holds the name of the open tab.",
      'Make the buttons with map over ["Lessons", "Tasks", "Tests"].',
      'className={tab === name ? "active" : ""} and onClick={() => setTab(name)}.',
    ],
  }),
  pageTask("react", {
    slug: "signup-errors",
    title: "Form errors",
    difficulty: "hard",
    tags: ["forms", "validation"],
    text: [
      'Make a `<form>` with `<input id="email">` and a submit button `Join`. On submit, don\'t reload the page. If the email has no `@`, show `<p id="error">Enter a valid email</p>`; if it does, remove any error and show `<p id="done">Welcome aboard!</p>`.',
    ],
    starter: app(START),
    checks: [
      scenario(
        "A bad email shows the error",
        [{ type: "#email", text: "asha" }, { submit: "form" }],
        [{ selector: "#error", text: "Enter a valid email" }],
      ),
      scenario(
        "A good email is welcomed",
        [{ type: "#email", text: "asha@college.in" }, { submit: "form" }],
        [{ selector: "#done", text: "Welcome aboard!" }],
      ),
    ],
    result: "A form that checks the email",
    hints: [
      "onSubmit on the form; call e.preventDefault() first.",
      'Keep the email and a status ("error", "done" or nothing) in state.',
      "Show each paragraph only when the status matches.",
    ],
  }),
  pageTask("react", {
    slug: "cart-total",
    title: "Cart total",
    difficulty: "hard",
    tags: ["state", "lists", "derived values"],
    text: [
      'Given `const items = [{ id: 1, name: "Pen", price: 10 }, { id: 2, name: "Book", price: 120 }];`, show each item in an `<li>` with a `+` button and its quantity in a `<span class="qty">` (starting at 0). Show the total price in `<p id="total">` as `Total: ₹N`.',
    ],
    starter: app(
      'import { useState } from "react";\n\nconst items = [\n  { id: 1, name: "Pen", price: 10 },\n  { id: 2, name: "Book", price: 120 },\n];\n\nexport default function App() {\n  return <main>{/* Your cart goes here */}</main>;\n}\n',
    ),
    checks: [
      scenario("Empty cart totals 0", [], [{ selector: "#total", text: "Total: ₹0" }]),
      scenario(
        "Two pens and a book",
        [
          { click: "li:nth-of-type(1) button" },
          { click: "li:nth-of-type(1) button" },
          { click: "li:nth-of-type(2) button" },
        ],
        [{ selector: "#total", text: "Total: ₹140" }],
      ),
    ],
    result: "A cart that adds up as you click",
    hints: [
      "Keep the quantities in state, as an object from item id to number.",
      "setQty({ ...qty, [id]: (qty[id] ?? 0) + 1 }) makes a new object.",
      "The total is items.reduce((sum, item) => sum + item.price * (qty[item.id] ?? 0), 0).",
    ],
  }),
];
