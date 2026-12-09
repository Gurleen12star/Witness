import type { Task } from "@witness/shared";
import { p, scenario } from "../helpers.js";

const app = (code: string) => ({ "App.jsx": code });

const STATE_IMPORT = 'import { useState } from "react";\n\n';

/** React Foundation: components, props and state, lists and conditions. */
export const reactTasks: Task[] = [
  /* ------------------------------------------------------------ Module 1: components */
  {
    id: "react-1-easy",
    moduleId: "react-1",
    difficulty: "easy",
    title: "Say hello",
    language: "react",
    statement: [
      p(
        "Make `App` show a heading `<h1>` that says `Hello, Witness`, and a paragraph `<p>` that says `6 x 7 = 42`. Work out the 42 inside curly braces, from `6 * 7`.",
      ),
    ],
    examples: [{ input: "App()", output: "A heading, then a paragraph with the sum worked out" }],
    starter: app(
      "export default function App() {\n  return (\n    <main>\n      {/* Your heading and paragraph go here. */}\n    </main>\n  );\n}\n",
    ),
    visibleChecks: [
      scenario("The heading says hello", [], [{ selector: "h1", text: "Hello, Witness" }]),
      scenario("The paragraph shows the sum", [], [{ selector: "p", text: "6 x 7 = 42" }]),
    ],
    hints: [
      "A component returns markup. Put the heading and the paragraph inside the main tag.",
      "To show a calculation, put it between curly braces inside the paragraph, after the words 6 x 7 =.",
      "The heading is a plain h1. The paragraph holds the text 6 x 7 = followed by a braces expression that multiplies 6 by 7.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-1-medium",
    moduleId: "react-1",
    difficulty: "medium",
    title: "Header, main and footer",
    language: "react",
    statement: [
      p(
        "Build a page from three pieces. Write a `Header` component that returns a `<header>` holding `<h1>Witness</h1>`, and a `Footer` component that returns a `<footer>` holding `<p>Made in India</p>`.",
      ),
      p(
        "`App` returns a `<div>` with the `Header`, then a `<main>` holding `<p>Welcome back.</p>`, then the `Footer`, in that order.",
      ),
    ],
    examples: [{ input: "App()", output: "header, then main, then footer, each in its place" }],
    starter: app(
      "// Write Header and Footer above App, then use them inside it.\n\nexport default function App() {\n  return (\n    <div>\n      <main>\n        <p>Welcome back.</p>\n      </main>\n    </div>\n  );\n}\n",
    ),
    visibleChecks: [
      scenario("The header shows the name", [], [{ selector: "header h1", text: "Witness" }]),
      scenario(
        "The footer says where it was made",
        [],
        [{ selector: "footer p", text: "Made in India" }],
      ),
      scenario("They come in the right order", [], [{ selector: "header + main + footer" }]),
    ],
    hints: [
      "Each piece is a function with a capital letter that returns its markup. Write them above App.",
      "Inside App, use your components like tags, one on each side of the main element.",
      "Header returns a header element with the h1. Footer returns a footer element with the p. App uses <Header /> before main and <Footer /> after it.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-1-hard",
    moduleId: "react-1",
    difficulty: "hard",
    title: "A report card",
    language: "react",
    statement: [
      p(
        "`App` has three marks as variables. Build a report card in a `<main>`: an `<h1>` saying `Report card`, and a `<ul>` with three `<li>` lines in the form `Maths: 82`, `Science: 74` and `English: 90`, using the variables.",
      ),
      p(
        'Then write a `Summary` component that returns two paragraphs **without a wrapper element**: `<p id="total">` saying `Total: 246` and `<p id="average">` saying `Average: 82`. Work them out from the variables, and give `Summary` the numbers it needs as props. The two paragraphs must be direct children of `<main>`.',
      ),
    ],
    examples: [{ input: "82, 74, 90", output: "Total: 246, Average: 82" }],
    starter: app(
      "export default function App() {\n  const maths = 82;\n  const science = 74;\n  const english = 90;\n\n  return (\n    <main>\n      {/* Heading, the list, and <Summary /> go here. */}\n    </main>\n  );\n}\n",
    ),
    visibleChecks: [
      scenario("The heading is there", [], [{ selector: "h1", text: "Report card" }]),
      scenario(
        "The three subjects are listed",
        [],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(1)", text: "Maths: 82" },
        ],
      ),
      scenario("The total is added up", [], [{ selector: "#total", text: "Total: 246" }]),
      scenario("The average is worked out", [], [{ selector: "#average", text: "Average: 82" }]),
    ],
    hints: [
      "The list is one li for each subject, and each li shows the name, a colon, and the variable in braces.",
      "Summary needs the three marks. Pass them in as props, and add and divide inside the braces. A fragment lets it return two paragraphs.",
      "Write function Summary with the three marks in its brackets, return a fragment with the two p elements, and use <Summary /> inside main with the three marks given to it.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------- Module 2: props and state */
  {
    id: "react-2-easy",
    moduleId: "react-2",
    difficulty: "easy",
    title: "Greet three people",
    language: "react",
    statement: [
      p(
        'Write a `Greeting` component that takes a `name` prop and returns `<p className="greeting">Hello, NAME!</p>`. Then make `App` show three of them, for `Asha`, `Ravi` and `Meena`, inside a `<main>`.',
      ),
    ],
    examples: [{ input: '<Greeting name="Asha" />', output: "Hello, Asha!" }],
    starter: app(
      "// Write Greeting here, then use it three times.\n\nexport default function App() {\n  return <main></main>;\n}\n",
    ),
    visibleChecks: [
      scenario("There are three greetings", [], [{ selector: "p.greeting", count: 3 }]),
      scenario(
        "The first greets Asha",
        [],
        [{ selector: "p.greeting:nth-of-type(1)", text: "Hello, Asha!" }],
      ),
      scenario(
        "The second greets Ravi",
        [],
        [{ selector: "p.greeting:nth-of-type(2)", text: "Hello, Ravi!" }],
      ),
    ],
    hints: [
      "A component takes its props in brackets. Pick name out with curly braces.",
      "Show the name inside the paragraph with braces, and give each Greeting its own name as an attribute.",
      "function Greeting with name picked out of its props, returns a p with the class greeting. In App, use Greeting three times, each with name set to a different person.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-2-medium",
    moduleId: "react-2",
    difficulty: "medium",
    title: "A like button",
    language: "react",
    statement: [
      p(
        'Build a button `<button id="like">` that says `Like (0)` and goes up by one on every click: `Like (1)`, `Like (2)`.',
      ),
      p(
        'Below it, a paragraph `<p id="status">` says `Be the first to like this.` while there are no likes, `1 person likes this` for one, and `N people like this` for two or more (for example `3 people like this`).',
      ),
    ],
    examples: [
      { input: "No clicks", output: "Like (0), Be the first to like this." },
      { input: "3 clicks", output: "Like (3), 3 people like this" },
    ],
    starter: app(
      `${STATE_IMPORT}export default function App() {\n  return (\n    <main>\n      <button id="like">Like (0)</button>\n      <p id="status">Be the first to like this.</p>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "It starts at zero",
        [],
        [
          { selector: "#like", text: "Like (0)" },
          { selector: "#status", text: "Be the first to like this." },
        ],
      ),
      scenario(
        "One click, and one person likes it",
        [{ click: "#like" }],
        [
          { selector: "#like", text: "Like (1)" },
          { selector: "#status", text: "1 person likes this" },
        ],
      ),
      scenario(
        "Three clicks",
        [{ click: "#like" }, { click: "#like" }, { click: "#like" }],
        [
          { selector: "#like", text: "Like (3)" },
          { selector: "#status", text: "3 people like this" },
        ],
      ),
    ],
    hints: [
      "The count is something the page must remember, so it lives in state. Start it at 0.",
      "The button's text and the paragraph both depend on the count. A click adds one to it.",
      "Use useState(0). The status is a choice of three texts: no likes, exactly one like, and more than one. onClick calls the setter with count + 1.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-2-hard",
    moduleId: "react-2",
    difficulty: "hard",
    title: "Counters that keep their own count",
    language: "react",
    statement: [
      p(
        'Write a `Counter` component that takes a `label` prop and returns a `<section className="counter">` holding an `<h3>` with the label, a `<span className="count">` starting at `0`, a `<button className="plus">` saying `+` that adds one, and a `<button className="reset">` saying `Reset` that sets it back to 0.',
      ),
      p(
        "`App` shows two counters in a `<main>`, one with the label `Tea` and one with the label `Coffee`. They must count **separately**: pressing the plus on Tea never changes Coffee.",
      ),
    ],
    examples: [{ input: "Tea + twice", output: "Tea is 2, Coffee is still 0" }],
    starter: app(
      `${STATE_IMPORT}// Write Counter here. It has its own state.\n\nexport default function App() {\n  return <main></main>;\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "Both start at zero, with their labels",
        [],
        [
          { selector: "section.counter:nth-of-type(1) h3", text: "Tea" },
          { selector: "section.counter:nth-of-type(2) h3", text: "Coffee" },
          { selector: "section.counter:nth-of-type(1) .count", text: "0" },
        ],
      ),
      scenario(
        "Tea counts up",
        [
          { click: "section.counter:nth-of-type(1) .plus" },
          { click: "section.counter:nth-of-type(1) .plus" },
        ],
        [{ selector: "section.counter:nth-of-type(1) .count", text: "2" }],
      ),
      scenario(
        "Coffee has not moved",
        [{ click: "section.counter:nth-of-type(1) .plus" }],
        [{ selector: "section.counter:nth-of-type(2) .count", text: "0" }],
      ),
    ],
    hints: [
      "State belongs inside Counter. Every Counter on the page gets its own copy.",
      "The label is a prop, the count is state. Plus sets it to count + 1, and Reset sets it to 0.",
      "Counter picks label out of its props, calls useState(0) for count, and returns a section with the h3, the span, and two buttons. App uses Counter twice, with a different label each time.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------- Module 3: lists and conditions */
  {
    id: "react-3-easy",
    moduleId: "react-3",
    difficulty: "easy",
    title: "A shopping list",
    language: "react",
    statement: [
      p(
        "`App` has an array of items. Show them in a `<ul>`, one `<li>` for each item, with its `name` as the text. Use `map`, and give each `<li>` a `key` from its `id`.",
      ),
    ],
    examples: [{ input: "Rice, Dal, Tea", output: "Three list items, in that order" }],
    starter: app(
      'const items = [\n  { id: 1, name: "Rice" },\n  { id: 2, name: "Dal" },\n  { id: 3, name: "Tea" },\n];\n\nexport default function App() {\n  return (\n    <ul>\n      {/* One li for each item. */}\n    </ul>\n  );\n}\n',
    ),
    visibleChecks: [
      scenario("There is one li for each item", [], [{ selector: "li", count: 3 }]),
      scenario("The first is Rice", [], [{ selector: "li:nth-of-type(1)", text: "Rice" }]),
    ],
    hints: [
      "An array has a map method that turns each item into something else.",
      "Inside the ul, put curly braces and map over items, returning an li for each one.",
      "items.map takes a function that gets one item and returns an li with key set to item.id and the item's name shown inside.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-3-medium",
    moduleId: "react-3",
    difficulty: "medium",
    title: "Add to the list",
    language: "react",
    statement: [
      p(
        'Build a list you can add to. A `<form id="add">` has an `<input id="item">` and a submit button. Submitting adds what was typed as a new `<li>` in a `<ul>` and clears the box.',
      ),
      p(
        'Spaces around the text are trimmed, and a blank entry is ignored. While the list is empty, show `<p id="empty">No items yet</p>`; once there is an item, that paragraph goes away.',
      ),
    ],
    examples: [
      { input: 'Type "Tea", submit', output: "One li saying Tea, and an empty box" },
      { input: "Type only spaces, submit", output: "Nothing is added" },
    ],
    starter: app(
      `${STATE_IMPORT}export default function App() {\n  return (\n    <main>\n      <form id="add">\n        <input id="item" />\n        <button type="submit">Add</button>\n      </form>\n      <ul></ul>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "An empty list says so",
        [],
        [
          { selector: "#empty", text: "No items yet" },
          { selector: "li", count: 0 },
        ],
      ),
      scenario(
        "Adding Tea shows it, and clears the box",
        [{ type: "#item", text: "Tea" }, { submit: "#add" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Tea" },
          { selector: "#item", value: "" },
          { selector: "#empty", exists: false },
        ],
      ),
      scenario(
        "Two items, in the order they were added",
        [
          { type: "#item", text: "Tea" },
          { submit: "#add" },
          { type: "#item", text: "Rice" },
          { submit: "#add" },
        ],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(2)", text: "Rice" },
        ],
      ),
      scenario(
        "A blank entry is ignored",
        [{ submit: "#add" }],
        [
          { selector: "li", count: 0 },
          { selector: "#empty", text: "No items yet" },
        ],
      ),
    ],
    hints: [
      "You need two pieces of state: what is typed in the box, and the list of items.",
      "The submit handler must stop the page reloading, check the trimmed text isn't empty, add it to the list, and clear the box.",
      "In onSubmit, call preventDefault, trim the text, return if it is empty, then set the list to a new array holding the old items and the new one. Show the empty message only when the list has no items.",
    ],
    flowchartRequired: false,
  },
  {
    id: "react-3-hard",
    moduleId: "react-3",
    difficulty: "hard",
    title: "A to-do list",
    language: "react",
    statement: [
      p(
        'Start with two tasks, `Read the lesson` and `Do the task`, both not done. Show them in a `<ul>`. Each `<li>` holds a `<span className="title">` with the title, a `<button className="toggle">` and a `<button className="remove">` saying `Remove`.',
      ),
      p(
        "The toggle button says `Done` for a task that is not done, and `Undo` for one that is. Pressing it flips the task. A task that is done gets the class `done` on its `<li>`. Pressing Remove takes the task out of the list.",
      ),
      p(
        'A paragraph `<p id="left">` says how many tasks are not done: `2 left`, `1 left`. When none are left, including when the list is empty, it says `All done`.',
      ),
    ],
    examples: [
      { input: "Start", output: "2 left" },
      { input: "Press Done on the first task", output: "1 left, and that task has the class done" },
    ],
    starter: app(
      `${STATE_IMPORT}export default function App() {\n  return (\n    <main>\n      <ul></ul>\n      <p id="left"></p>\n    </main>\n  );\n}\n`,
    ),
    visibleChecks: [
      scenario(
        "Two tasks to start, and two left",
        [],
        [
          { selector: "li", count: 2 },
          { selector: "li:nth-of-type(1) .title", text: "Read the lesson" },
          { selector: "#left", text: "2 left" },
          { selector: "li:nth-of-type(1) .toggle", text: "Done" },
        ],
      ),
      scenario(
        "Pressing Done flips the task",
        [{ click: "li:nth-of-type(1) .toggle" }],
        [
          { selector: "li.done", count: 1 },
          { selector: "li:nth-of-type(1).done" },
          { selector: "li:nth-of-type(1) .toggle", text: "Undo" },
          { selector: "#left", text: "1 left" },
        ],
      ),
      scenario(
        "Pressing it again undoes it",
        [{ click: "li:nth-of-type(1) .toggle" }, { click: "li:nth-of-type(1) .toggle" }],
        [
          { selector: "li.done", exists: false },
          { selector: "#left", text: "2 left" },
        ],
      ),
      scenario(
        "Remove takes the task out",
        [{ click: "li:nth-of-type(1) .remove" }],
        [
          { selector: "li", count: 1 },
          { selector: "li .title", text: "Do the task" },
        ],
      ),
    ],
    hints: [
      "Keep the tasks in state, as objects with an id, a title and a done flag.",
      "Toggling means making a new array where only the chosen task has its flag flipped. Removing means keeping every task except the chosen one.",
      "Use map for the toggle, comparing ids, and filter for remove. The count left is the number of tasks whose done flag is false. Use the id as the key.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Test questions */
  {
    id: "react-ft-1",
    moduleId: "react-test",
    difficulty: "easy",
    title: "A welcome page with a footer",
    language: "react",
    statement: [
      p(
        "Write a `Footer` component that returns `<footer><p>Made by Witness</p></footer>`. `App` shows `<h1>Welcome</h1>` and then the `Footer`, inside a `<div>`.",
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario("The heading is there", [], [{ selector: "h1", text: "Welcome" }]),
      scenario(
        "The footer comes after it",
        [],
        [{ selector: "h1 + footer p", text: "Made by Witness" }],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-ft-2",
    moduleId: "react-test",
    difficulty: "medium",
    title: "Show and hide details",
    language: "react",
    statement: [
      p(
        'Make a button `<button id="toggle">` that says `Show details`. Pressing it shows `<p id="details">Details: bring a pen.</p>` and the button now says `Hide details`. Pressing again hides the paragraph.',
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario(
        "The details start hidden",
        [],
        [
          { selector: "#toggle", text: "Show details" },
          { selector: "#details", exists: false },
        ],
      ),
      scenario(
        "Pressing shows them",
        [{ click: "#toggle" }],
        [
          { selector: "#details", text: "Details: bring a pen." },
          { selector: "#toggle", text: "Hide details" },
        ],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-ft-3",
    moduleId: "react-test",
    difficulty: "medium",
    title: "Top students",
    language: "react",
    statement: [
      p(
        "Show these students in a `<ul>`, one `<li>` each, as `NAME: MARKS`: Asha 91, Ravi 78, Meena 85, Karan 62. Students with 85 or more also get the class `top` on their `<li>`. Keep them in an array and use `map`.",
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario(
        "Four students are listed",
        [],
        [
          { selector: "li", count: 4 },
          { selector: "li:nth-of-type(1)", text: "Asha: 91" },
        ],
      ),
      scenario("Asha is a top student", [], [{ selector: "li:nth-of-type(1).top" }]),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-ft-4",
    moduleId: "react-test",
    difficulty: "easy",
    title: "A badge with a tone",
    language: "react",
    statement: [
      p(
        'Write a `Badge` component that takes `label` and `tone` props and returns `<span className="badge" data-tone={tone}>{label}</span>`. `App` shows `<Badge label="New" tone="green" />` and `<Badge label="Closed" tone="red" />` inside a `<main>`.',
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario(
        "The first badge is green",
        [],
        [
          { selector: ".badge:nth-of-type(1)", text: "New" },
          { selector: ".badge:nth-of-type(1)", attr: ["data-tone", "green"] },
        ],
      ),
      scenario(
        "The second badge is red",
        [],
        [{ selector: ".badge:nth-of-type(2)", attr: ["data-tone", "red"] }],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-ft-5",
    moduleId: "react-test",
    difficulty: "medium",
    title: "Book a seat",
    language: "react",
    statement: [
      p(
        'A hall has 3 seats. `<p id="seats">` says `Seats left: 3`. `<button id="book">Book</button>` takes one seat, and `<button id="cancel">Cancel</button>` gives one back, but never above 3. When no seats are left, the Book button is disabled.',
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario("Three seats to start", [], [{ selector: "#seats", text: "Seats left: 3" }]),
      scenario(
        "Booking takes one",
        [{ click: "#book" }],
        [{ selector: "#seats", text: "Seats left: 2" }],
      ),
      scenario(
        "The last seat disables Book",
        [{ click: "#book" }, { click: "#book" }, { click: "#book" }],
        [
          { selector: "#seats", text: "Seats left: 0" },
          { selector: "#book", disabled: true },
        ],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "react-ft-6",
    moduleId: "react-test",
    difficulty: "hard",
    title: "Search the names",
    language: "react",
    statement: [
      p(
        'Keep these names in an array: Asha, Ravi, Meena, Karan, Divya. Show them in a `<ul>`. A `<input id="search">` filters the list as you type: only names that contain the typed text (ignoring capital letters) are shown. If none match, show `<p id="none">No matches</p>` instead.',
      ),
    ],
    examples: [],
    starter: app(""),
    visibleChecks: [
      scenario("All five names show at first", [], [{ selector: "li", count: 5 }]),
      scenario(
        "Typing narrows the list",
        [{ type: "#search", text: "an" }],
        [
          { selector: "li", count: 1 },
          { selector: "li", text: "Karan" },
        ],
      ),
      scenario(
        "A search that finds nothing says so",
        [{ type: "#search", text: "zzz" }],
        [
          { selector: "li", count: 0 },
          { selector: "#none", text: "No matches" },
        ],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
];
