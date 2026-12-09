import type { Lesson } from "@witness/shared";
import { check, jsx, list, p, tip, warn } from "../helpers.js";

/** React, Foundation: components, props and state, lists and conditions. */
export const reactLessons: Lesson[] = [
  /* ------------------------------------------------------------ Module 1: components */
  {
    id: "react-1-1",
    title: "Your first component",
    minutes: 10,
    blocks: [
      p(
        "A web page built by hand grows tangled fast: the same header is copied onto ten pages, and one change means ten edits. **React** fixes this by letting you build a page out of small, reusable pieces called **components**.",
      ),
      p(
        "A component is just a JavaScript function that returns what should appear on the page. The markup inside it is called **JSX**: it looks like HTML, and lives inside your JavaScript.",
      ),
      jsx(
        "export default function App() {\n  return (\n    <main>\n      <h1>Hello, Witness</h1>\n      <p>This page is a component.</p>\n    </main>\n  );\n}",
        "A component that shows a heading and a paragraph",
      ),
      p("A few rules make JSX different from HTML:"),
      list([
        "A component's name starts with a **capital letter**: `App`, not `app`. That is how React tells your components from plain tags like `<p>`.",
        "A component returns **one** thing. To return several, wrap them in one parent such as `<main>` or `<div>`.",
        "Every tag is closed, including ones that have no content: write `<br />` and `<input />`.",
        "`class` is spelled `className`, because `class` already means something in JavaScript.",
      ]),
      p(
        "Curly braces `{ }` let you put JavaScript **inside** the markup. Whatever is inside is worked out, and its result is shown:",
      ),
      jsx(
        'export default function App() {\n  const course = "React";\n  return (\n    <main>\n      <h1>Learning {course}</h1>\n      <p>2 + 3 is {2 + 3}.</p>\n    </main>\n  );\n}',
        "Braces show the result of any expression",
      ),
      warn(
        "You can put a value or a calculation in braces, but not a statement such as `if` or `for`. Those go above the `return`, or you use `? :` (you will meet it in lesson 3).",
      ),
      tip(
        "If the page goes blank, read the error shown under Output. React names the file and the line. The usual causes are a missing closing tag, two things returned without a parent, and a lower-case component name.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'export default function App() {\n  const name = "Asha";\n  return (\n    <main>\n      <h1>Hello, {name}</h1>\n      <p>Change the name, then run it again.</p>\n    </main>\n  );\n}',
        prompt: "Change the name, and add a second paragraph that shows `10 * 4`.",
      },
      check(
        "react-1-1-a",
        "Which line is the correct way to show the value of `score` inside a heading?",
        ["<h1>score</h1>", "<h1>{score}</h1>", "<h1>(score)</h1>", "<h1>${score}</h1>"],
        1,
        "Braces mean 'work this out'. Without them, the page shows the word score.",
      ),
      check(
        "react-1-1-b",
        "Why does `function app() { return <p>Hi</p>; }` not work as a component?",
        [
          "It returns a paragraph",
          "Its name starts with a lower-case letter",
          "It has no props",
          "It uses a function",
        ],
        1,
        "React treats lower-case names as plain HTML tags. A component's name starts with a capital letter.",
      ),
    ],
  },
  {
    id: "react-1-2",
    title: "Components inside components",
    minutes: 10,
    blocks: [
      p(
        "The point of components is that you can use one **inside** another, as if it were a tag. You write each piece once, and use it wherever you need it.",
      ),
      jsx(
        "function Header() {\n  return <header><h1>Witness</h1></header>;\n}\n\nfunction Footer() {\n  return <footer><p>Made in India</p></footer>;\n}\n\nexport default function App() {\n  return (\n    <div>\n      <Header />\n      <main><p>Welcome back.</p></main>\n      <Footer />\n    </div>\n  );\n}",
        "App is built from Header and Footer",
      ),
      p(
        "Your own components are written like tags: `<Header />`. Every one needs its own capitalised name, and `App` is the one that sits at the top and holds the rest.",
      ),
      p(
        "A page is a **tree**: `App` contains `Header`, `main` and `Footer`, and each can contain more. Reading a React app means reading that tree from the top down.",
      ),
      p(
        "When you don't want an extra wrapper in the page, wrap things in an empty tag called a **fragment**, `<>` and `</>`. It groups its children and adds nothing to the HTML:",
      ),
      jsx(
        "function Contact() {\n  return (\n    <>\n      <p>Email: hello@witness.in</p>\n      <p>Phone: 080 1234 5678</p>\n    </>\n  );\n}",
        "A fragment lets a component return two paragraphs",
      ),
      p(
        "Components can live in their own files. A file exports its component with `export default`, and another file brings it in with `import`:",
      ),
      jsx(
        'import Header from "./Header";\n\nexport default function App() {\n  return <Header />;\n}',
        "Using a component from another file",
      ),
      tip(
        "Keep one component per file once a page grows, and name the file after the component: `Header.jsx` holds `Header`. The Witness editor lets you add files for this.",
      ),
      {
        type: "tryit",
        language: "react",
        code: "function Badge() {\n  return <span>New</span>;\n}\n\nexport default function App() {\n  return (\n    <main>\n      <h1>Lessons <Badge /></h1>\n      <p>Components inside components.</p>\n    </main>\n  );\n}",
        prompt: "Use `Badge` a second time, in the paragraph.",
      },
      check(
        "react-1-2-a",
        "How do you show a component called `Footer` inside `App`?",
        ["<footer>", "Footer()", "<Footer />", "{Footer}"],
        2,
        "A component is used like a tag, with a capital letter, and closed with />.",
      ),
      check(
        "react-1-2-b",
        "What does an empty `<>...</>` (a fragment) add to the page?",
        ["A div", "A span", "A section", "Nothing"],
        3,
        "A fragment only groups its children. No extra element appears in the HTML.",
      ),
    ],
  },

  /* ------------------------------------------------------- Module 2: props and state */
  {
    id: "react-2-1",
    title: "Props: giving a component its data",
    minutes: 10,
    blocks: [
      p(
        "A component that always shows the same thing isn't very useful. To reuse a component with different content, you pass it **props** (short for properties): values you give it, the way you give a tag an attribute.",
      ),
      jsx(
        'function Greeting({ name }) {\n  return <p>Hello, {name}!</p>;\n}\n\nexport default function App() {\n  return (\n    <main>\n      <Greeting name="Asha" />\n      <Greeting name="Ravi" />\n    </main>\n  );\n}',
        "One component, two different greetings",
      ),
      p(
        "Inside `Greeting`, the curly braces in `({ name })` pick `name` out of everything it was given. You can pass as many props as you like, and numbers or other expressions go in braces:",
      ),
      jsx(
        'function Card({ title, marks }) {\n  return (\n    <article>\n      <h2>{title}</h2>\n      <p>Marks: {marks}</p>\n    </article>\n  );\n}\n\n// used like this:\n// <Card title="Maths" marks={82} />',
        "Text goes in quotes, other values in braces",
      ),
      warn(
        "Props flow **down**, from parent to child, and a component must never change its own props. If something needs to change, it belongs in **state**, which is the next lesson.",
      ),
      tip(
        "A good question to ask when you write a component: what will be different each time I use it? Those differences are its props.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'function Course({ name, weeks }) {\n  return <li>{name}: {weeks} weeks</li>;\n}\n\nexport default function App() {\n  return (\n    <ul>\n      <Course name="HTML" weeks={2} />\n      <Course name="CSS" weeks={3} />\n    </ul>\n  );\n}',
        prompt: "Add a third course, JavaScript, for 6 weeks.",
      },
      check(
        "react-2-1-a",
        "How do you pass the number 82 to a prop called `marks`?",
        ['marks="82"', "marks={82}", "marks=(82)", "marks: 82"],
        1,
        'Quotes make a text value ("82" is text). Braces pass the number itself.',
      ),
      check(
        "react-2-1-b",
        "Who is allowed to change a prop's value?",
        [
          "The component that receives it",
          "The component that passes it",
          "Any component",
          "Nobody, it is fixed forever",
        ],
        1,
        "Props belong to the parent that passes them. A child only reads them.",
      ),
    ],
  },
  {
    id: "react-2-2",
    title: "State: remembering things",
    minutes: 12,
    blocks: [
      p(
        "Props come in from outside. **State** is a component's own memory: a value that can change while the page is open, such as how many times a button was clicked. When state changes, React draws the component again, so the page always matches the state.",
      ),
      jsx(
        'import { useState } from "react";\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n\n  return (\n    <main>\n      <h1>Clicked {count} times</h1>\n      <button onClick={() => setCount(count + 1)}>Click me</button>\n    </main>\n  );\n}',
        "A counter",
      ),
      p(
        "`useState(0)` gives back a pair: the **current value** (`count`) and a **function to change it** (`setCount`). The `0` is the value to start from.",
      ),
      list([
        "Show the value in braces, as you would any variable: `{count}`.",
        "Change it only through the function: `setCount(count + 1)`. Writing `count = count + 1` does nothing, because React is never told.",
        "`onClick` takes a function. Write `onClick={() => setCount(count + 1)}`, with the arrow, so it runs on a click. Writing `onClick={setCount(count + 1)}` runs it straight away, on every draw.",
      ]),
      p("State can hold text too. Typing into an input is the classic case:"),
      jsx(
        'import { useState } from "react";\n\nexport default function App() {\n  const [name, setName] = useState("");\n\n  return (\n    <main>\n      <input value={name} onChange={(e) => setName(e.target.value)} />\n      <p>Hello, {name}</p>\n    </main>\n  );\n}',
        "The input shows state, and every key press updates it",
      ),
      p(
        "An input like this is called **controlled**: its value always comes from state, and each key press goes through `onChange` to update it.",
      ),
      warn(
        "Every use of a component has **its own** state. Two `Counter` components on one page count separately, which is exactly what you want.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'import { useState } from "react";\n\nexport default function App() {\n  const [likes, setLikes] = useState(0);\n  return (\n    <main>\n      <button onClick={() => setLikes(likes + 1)}>Like ({likes})</button>\n    </main>\n  );\n}',
        prompt: "Add a Reset button that sets the likes back to 0.",
      },
      check(
        "react-2-2-a",
        "What does `const [count, setCount] = useState(0)` give you?",
        [
          "A number called count that you change directly",
          "The current value, and a function to change it",
          "Two copies of 0",
          "A component called count",
        ],
        1,
        "useState returns a pair: the value, and the function that updates it and redraws the page.",
      ),
      check(
        "react-2-2-b",
        "Which button adds one to the count when it is clicked?",
        [
          "<button onClick={setCount(count + 1)}>",
          "<button onClick={() => setCount(count + 1)}>",
          "<button onClick={count + 1}>",
          "<button onClick={count++}>",
        ],
        1,
        "onClick needs a function. Without the arrow, setCount runs while the page is being drawn.",
      ),
    ],
  },

  /* ------------------------------------------------- Module 3: lists and conditions */
  {
    id: "react-3-1",
    title: "Showing a list",
    minutes: 10,
    blocks: [
      p(
        "Real pages show lists: students, products, messages. You don't write each item by hand. You keep the data in an **array**, and turn each item into markup with `map`.",
      ),
      jsx(
        'const students = ["Asha", "Ravi", "Meena"];\n\nexport default function App() {\n  return (\n    <ul>\n      {students.map((name) => (\n        <li key={name}>{name}</li>\n      ))}\n    </ul>\n  );\n}',
        "map turns each name into an li",
      ),
      p(
        "`map` goes through the array and returns a new array, here one `<li>` for every name. React shows an array of elements one after another.",
      ),
      p(
        "Each item needs a **key**: a value that is different for every item and doesn't change. It lets React know which item is which when the list changes, so it updates only what it must. Use an id from the data:",
      ),
      jsx(
        'const tasks = [\n  { id: 1, title: "Read the lesson" },\n  { id: 2, title: "Do the task" },\n];\n\nexport default function App() {\n  return (\n    <ul>\n      {tasks.map((task) => (\n        <li key={task.id}>{task.title}</li>\n      ))}\n    </ul>\n  );\n}',
        "Objects in the array, and their id as the key",
      ),
      warn(
        "Use the item's own id as the key. The position in the array (`index`) works until you add, remove or reorder items, and then React mixes up which row is which, and the wrong text can stay in the wrong row.",
      ),
      p(
        "To **add** to a list kept in state, make a new array rather than changing the old one. The spread, `...`, copies the old items:",
      ),
      jsx(
        "setTodos([...todos, newTodo]);                     // add\nsetTodos(todos.filter((todo) => todo.id !== id));  // remove",
        "Adding and removing without changing the old array",
      ),
      tip(
        "`filter` keeps the items for which the function says true, so removing one is 'keep everything except this one'.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'const marks = [\n  { id: 1, subject: "Maths", score: 82 },\n  { id: 2, subject: "Science", score: 74 },\n];\n\nexport default function App() {\n  return (\n    <ul>\n      {marks.map((m) => (\n        <li key={m.id}>{m.subject}: {m.score}</li>\n      ))}\n    </ul>\n  );\n}',
        prompt: "Add English with 90 to the array and watch the list grow.",
      },
      check(
        "react-3-1-a",
        "What does every item in a list need?",
        ["A class", "A key that is different for each item", "A button", "A fragment"],
        1,
        "The key lets React tell items apart when the list changes.",
      ),
      check(
        "react-3-1-b",
        "How do you remove the task with id 2 from the array kept in state?",
        [
          "tasks.pop(2)",
          "setTasks(tasks.filter((t) => t.id !== 2))",
          "tasks = []",
          "setTasks(tasks.map((t) => t.id !== 2))",
        ],
        1,
        "filter keeps everything except the task you remove, and setTasks stores the new array.",
      ),
    ],
  },
  {
    id: "react-3-2",
    title: "Showing things only sometimes",
    minutes: 10,
    blocks: [
      p(
        "Pages change what they show: a message appears when a list is empty, a button turns off when it can't be used. In React this is plain JavaScript: you decide, and show the result.",
      ),
      p(
        "The most common way is the **ternary** operator, `condition ? a : b`: if the condition is true you get `a`, otherwise `b`.",
      ),
      jsx(
        'export default function App() {\n  const [loggedIn, setLoggedIn] = useState(false);\n  return (\n    <main>\n      <h1>{loggedIn ? "Welcome back" : "Please log in"}</h1>\n      <button onClick={() => setLoggedIn(!loggedIn)}>\n        {loggedIn ? "Log out" : "Log in"}\n      </button>\n    </main>\n  );\n}',
        "The text depends on the state",
      ),
      p(
        "When there is nothing to show in the other case, use `&&`: the right-hand side appears only if the left is true.",
      ),
      jsx("{items.length === 0 && <p>No items yet</p>}", "A message only when the list is empty"),
      p("Conditions can also change attributes, such as a class or whether a button is disabled:"),
      jsx(
        '<li className={task.done ? "done" : ""}>{task.title}</li>\n<button disabled={seats === 0}>Book</button>',
        "A class that depends on the data, and a button that turns off",
      ),
      warn(
        "`&&` with a number can print the number. `{count && <p>Some</p>}` shows a 0 when the count is 0, because 0 is a value React can show. Write the comparison out: `{count > 0 && <p>Some</p>}`.",
      ),
      tip(
        "Decide what to show above the `return`, in a variable, when it gets long. The markup then stays easy to read.",
      ),
      {
        type: "tryit",
        language: "react",
        code: 'import { useState } from "react";\n\nexport default function App() {\n  const [open, setOpen] = useState(false);\n  return (\n    <main>\n      <button onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"} answer</button>\n      {open && <p>Because components can be reused.</p>}\n    </main>\n  );\n}',
        prompt: "Add a second button and a second hidden answer of your own.",
      },
      check(
        "react-3-2-a",
        'What does `{seats > 0 ? "Book" : "Full"}` show when `seats` is 0?',
        ["Book", "Full", "Nothing", "An error"],
        1,
        "The condition is false, so the part after the colon is used.",
      ),
      check(
        "react-3-2-b",
        "Which line shows a message only when `items` is empty?",
        [
          "{items.length === 0 && <p>Empty</p>}",
          "{items && <p>Empty</p>}",
          "{items.length ? <p>Empty</p>}",
          "if (items) <p>Empty</p>",
        ],
        0,
        "&& shows the right side only when the left side is true. An empty array is still truthy, so the length must be compared.",
      ),
    ],
  },
];
