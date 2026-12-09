import type { Task } from "@witness/shared";
import { p, page, scenario } from "../helpers.js";

const SCRIPT = '<script src="script.js"></script>';
const files = (body: string, script: string) => ({
  "index.html": page("Practice", `${body}\n${SCRIPT}`),
  "script.js": script,
});

/**
 * JavaScript, Intermediate: the DOM (module 7) and events (module 8). These tasks are pages with a
 * script; the checks use the page the way a person would and look at what it shows.
 */
export const jsDomTasks: Task[] = [
  /* ---------------------------------------------------------------- Module 7: the DOM */
  {
    id: "js-7-easy",
    moduleId: "js-7",
    difficulty: "easy",
    title: "Welcome the student",
    language: "html",
    statement: [
      p("The page is built, and `script.js` runs once it is. Use it to make three changes:"),
      p(
        "Change the heading `#title` to say `Welcome, Asha!`. Add the class `ready` to the paragraph `#note`. Set the `href` of the link `#docs` to `https://example.com/guide`.",
      ),
    ],
    examples: [{ input: "#title", output: "Welcome, Asha!" }],
    starter: files(
      '<h1 id="title">Loading...</h1>\n<p id="note">Check your marks below.</p>\n<a id="docs" href="#">Read the guide</a>',
      "// Find each element with document.querySelector, then change it\n",
    ),
    visibleChecks: [
      scenario("The heading welcomes Asha", [], [{ selector: "#title", text: "Welcome, Asha!" }]),
      scenario("The note has the class ready", [], [{ selector: "#note", hasClass: "ready" }]),
      scenario(
        "The link goes to the guide",
        [],
        [{ selector: "#docs", attr: ["href", "https://example.com/guide"] }],
      ),
    ],
    hints: [
      'document.querySelector("#title") gives you the heading. What property holds its text?',
      "textContent changes the words; classList.add adds a class; setAttribute changes an attribute.",
      'document.querySelector("#title").textContent = "Welcome, Asha!"; then classList.add("ready") on #note, and setAttribute("href", ...) on #docs.',
    ],
    flowchartRequired: false,
  },
  {
    id: "js-7-medium",
    moduleId: "js-7",
    difficulty: "medium",
    title: "A list from an array",
    language: "html",
    statement: [
      p(
        "`script.js` has an array of marks. For each one, add an `<li>` to the list `#marks` with the text `Mark: 72` (using that mark). A mark **below 50** also gets the class `fail`.",
      ),
      p("The list starts empty: your script must build every item."),
    ],
    examples: [{ input: "[72, 85, 40, 91]", output: "4 items, the third with the class fail" }],
    starter: files(
      '<h1>Marks</h1>\n<ul id="marks"></ul>',
      "const marks = [72, 85, 40, 91];\n\n// Make one li for each mark, and put it in #marks\n",
    ),
    visibleChecks: [
      scenario("There is one item for each mark", [], [{ selector: "#marks li", count: 4 }]),
      scenario("The first item says Mark: 72", [], [{ selector: "#marks li", text: "Mark: 72" }]),
      scenario(
        "The mark below 50 has the class fail",
        [],
        [{ selector: "#marks li.fail", count: 1 }],
      ),
    ],
    hints: [
      "Go through the array with a loop. Each round makes one element.",
      'document.createElement("li") makes it, textContent fills it, and append puts it in the list.',
      'for (const mark of marks) { const item = document.createElement("li"); item.textContent = "Mark: " + mark; if (mark < 50) item.classList.add("fail"); list.append(item); }',
    ],
    flowchartRequired: false,
  },
  {
    id: "js-7-hard",
    moduleId: "js-7",
    difficulty: "hard",
    title: "The cart total",
    language: "html",
    statement: [
      p(
        "The table `#cart` lists what is being bought: each row has a price (class `price`) and a quantity (class `qty`) in its cells.",
      ),
      p(
        "Write the total of **price × quantity** for all rows into the paragraph `#total`, as `Total: 820`. Every row whose own price × quantity is **100 or more** gets the class `big`. The header row is not a row of the cart.",
      ),
    ],
    examples: [
      {
        input: "40 × 3, 10 × 5, 650 × 1",
        output: "Total: 820, and the first and third rows are big",
      },
    ],
    starter: files(
      '<table id="cart">\n  <thead><tr><th>Item</th><th>Price</th><th>Qty</th></tr></thead>\n  <tbody>\n    <tr><td>Notebook</td><td class="price">40</td><td class="qty">3</td></tr>\n    <tr><td>Pen</td><td class="price">10</td><td class="qty">5</td></tr>\n    <tr><td>Calculator</td><td class="price">650</td><td class="qty">1</td></tr>\n  </tbody>\n</table>\n<p id="total">Total: 0</p>',
      "// Read the numbers from the table: their text is text, so turn it into numbers first\n",
    ),
    visibleChecks: [
      scenario("The total is 820", [], [{ selector: "#total", text: "Total: 820" }]),
      scenario(
        "The rows of 100 or more are big, and no others",
        [],
        [
          { selector: "#cart tbody tr.big", count: 2 },
          { selector: "#cart tbody tr:nth-child(2).big", exists: false },
        ],
      ),
    ],
    hints: [
      'querySelectorAll("#cart tbody tr") gives every row of the cart, and not the header.',
      'Inside a row, row.querySelector(".price").textContent is text. Number(...) makes it a number.',
      'let total = 0; for (const row of rows) { const line = Number(row.querySelector(".price").textContent) * Number(row.querySelector(".qty").textContent); total += line; if (line >= 100) row.classList.add("big"); } then set #total.',
    ],
    flowchartRequired: false,
  },

  /* ---------------------------------------------------------------- Module 8: events */
  {
    id: "js-8-easy",
    moduleId: "js-8",
    difficulty: "easy",
    title: "Click counter",
    language: "html",
    statement: [
      p(
        "Make the button `#plus` add one to the number in `#count` each time it is clicked, and the button `#reset` set it back to 0.",
      ),
    ],
    examples: [{ input: "3 clicks, then Reset", output: "3, then 0" }],
    starter: files(
      '<p>Clicks: <span id="count">0</span></p>\n<button id="plus">Add one</button>\n<button id="reset">Reset</button>',
      "// Keep the count in a variable, and listen for clicks on each button\n",
    ),
    visibleChecks: [
      scenario(
        "Three clicks make 3",
        [{ click: "#plus" }, { click: "#plus" }, { click: "#plus" }],
        [{ selector: "#count", text: "3" }],
      ),
      scenario(
        "After a reset, it counts from 0 again",
        [{ click: "#plus" }, { click: "#plus" }, { click: "#reset" }, { click: "#plus" }],
        [{ selector: "#count", text: "1" }],
      ),
    ],
    hints: [
      "The count lives in a variable outside the handlers, so it survives from one click to the next.",
      'document.querySelector("#plus").addEventListener("click", ...) runs the function on every click.',
      'let n = 0; plus.addEventListener("click", () => { n = n + 1; count.textContent = n; }); reset.addEventListener("click", () => { n = 0; count.textContent = n; });',
    ],
    flowchartRequired: false,
  },
  {
    id: "js-8-medium",
    moduleId: "js-8",
    difficulty: "medium",
    title: "Characters left",
    language: "html",
    statement: [
      p(
        "A message box allows **40** characters. As the user types in `#msg`, show how many are left in `#left`, as `35 left`. If they go over, the number goes negative (`-3 left`) and `#left` also gets the class `over`; it has no `over` class otherwise.",
      ),
    ],
    examples: [
      { input: 'type "Hello"', output: "35 left" },
      { input: "43 characters", output: "-3 left, and the class over" },
    ],
    starter: files(
      '<label for="msg">Message</label>\n<textarea id="msg"></textarea>\n<p id="left">40 left</p>',
      "// Listen for the input event on the box, and work out how many are left\n",
    ),
    visibleChecks: [
      scenario(
        "Typing Hello leaves 35",
        [{ type: "#msg", text: "Hello" }],
        [{ selector: "#left", text: "35 left" }],
      ),
      scenario(
        "Typing more counts again from the start",
        [
          { type: "#msg", text: "Hello" },
          { type: "#msg", text: "Hello, world" },
        ],
        [{ selector: "#left", text: "28 left" }],
      ),
      scenario(
        "Going over shows a negative number",
        [{ type: "#msg", text: "x".repeat(43) }],
        [{ selector: "#left", text: "-3 left" }],
      ),
    ],
    hints: [
      "Listen for the input event on the box. It fires on every change.",
      "Read box.value.length inside the handler, and subtract it from 40.",
      'box.addEventListener("input", () => { const left = 40 - box.value.length; out.textContent = left + " left"; out.classList.toggle("over", left < 0); });',
    ],
    flowchartRequired: false,
  },
  {
    id: "js-8-hard",
    moduleId: "js-8",
    difficulty: "hard",
    title: "A to-do list",
    language: "html",
    statement: [
      p(
        "Build the behaviour of a to-do list. When the form `#add-form` is sent with a task typed in `#task`:",
      ),
      p(
        "Add an `<li>` to `#tasks` with the task text (without spaces at either end) in a `<span>`, and a button with the class `remove`. Then empty the box. A task that is blank once trimmed is ignored.",
      ),
      p(
        "The button removes its own task. The paragraph `#left` always says how many tasks there are: `0 tasks left`, `1 task left`, `2 tasks left`. Buttons on tasks added later must work too.",
      ),
    ],
    examples: [
      { input: 'add "Buy milk"', output: "one li, with the span Buy milk, and 1 task left" },
      { input: 'add "   "', output: "nothing added" },
    ],
    starter: files(
      '<form id="add-form">\n  <label for="task">New task</label>\n  <input id="task" type="text" />\n  <button type="submit">Add</button>\n</form>\n<ul id="tasks"></ul>\n<p id="left">0 tasks left</p>',
      "// Handle the form's submit event yourself, and keep #left right after every change\n",
    ),
    visibleChecks: [
      scenario(
        "A task is added and the box is emptied",
        [{ type: "#task", text: "Buy milk" }, { submit: "#add-form" }],
        [
          { selector: "#tasks li", count: 1 },
          { selector: "#tasks li span", text: "Buy milk" },
          { selector: "#task", value: "" },
        ],
      ),
      scenario(
        "A blank task is ignored",
        [
          { type: "#task", text: "One" },
          { submit: "#add-form" },
          { type: "#task", text: "   " },
          { submit: "#add-form" },
        ],
        [{ selector: "#tasks li", count: 1 }],
      ),
      scenario(
        "The count follows the list",
        [
          { type: "#task", text: "One" },
          { submit: "#add-form" },
          { type: "#task", text: "Two" },
          { submit: "#add-form" },
        ],
        [{ selector: "#left", text: "2 tasks left" }],
      ),
      scenario(
        "Remove takes a task away",
        [
          { type: "#task", text: "One" },
          { submit: "#add-form" },
          { type: "#task", text: "Two" },
          { submit: "#add-form" },
          { click: "#tasks li:first-child .remove" },
        ],
        [
          { selector: "#tasks li", count: 1 },
          { selector: "#tasks li span", text: "Two" },
          { selector: "#left", text: "1 task left" },
        ],
      ),
    ],
    hints: [
      "Listen for submit on the form, and call event.preventDefault() first so the page doesn't reload.",
      "Make the li, span and button with createElement. Work the count out from #tasks.children.length after every change.",
      'One click listener on the list can handle every Remove button: if (event.target.classList.contains("remove")) event.target.closest("li").remove(); then update the count.',
    ],
    flowchartRequired: false,
  },
];
