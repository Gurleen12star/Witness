import type { Check, Task } from "@witness/shared";
import { scenario } from "../helpers.js";
import { pageTask } from "./build.js";
import { app } from "./react.js";

const START =
  'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n';

/** A starter with some data above the component. */
export const withData = (data: string) =>
  `import { useState } from "react";\n\n${data}\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n`;

export const FRUITS = 'const FRUITS = ["Mango", "Banana", "Guava"];';
export const NAMES = 'const NAMES = ["Ravi", "Asha", "Meena", "Arjun"];';
export const NUMBERS = "const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];";
export const FAQ =
  'const FAQ = [\n  { q: "Is it free?", a: "Yes, for students." },\n  { q: "Do I need a laptop?", a: "A phone works too." },\n  { q: "Is there a certificate?", a: "Yes, after each course." },\n];';

type Row = [
  slug: string,
  title: string,
  difficulty: "easy" | "medium" | "hard",
  tags: string[],
  text: string,
  starter: string,
  checks: Check[],
  result: string,
  hints: [string, string, string],
];

const rows = (list: Row[]): Task[] =>
  list.map(([slug, title, difficulty, tags, problem, starter, checks, result, hints]) =>
    pageTask("react", {
      slug,
      title,
      difficulty,
      tags,
      text: problem.split("\n\n"),
      starter: app(starter),
      checks,
      result,
      hints,
    }),
  );

const click = (selector: string) => ({ click: selector });
const type = (selector: string, text: string) => ({ type: selector, text });

/** React practice, second set: state, events, inputs, lists and values worked out while rendering. */
export const reactPractice2: Task[] = rows([
  [
    "countdown",
    "Count down",
    "easy",
    ["state", "events"],
    'Show a number in `<p id="count">` starting at 3, and a button `-1` that takes one off. It must never go below 0.',
    START,
    [
      scenario("It starts at 3", [], [{ selector: "#count", text: "3" }]),
      scenario("One click makes 2", [click("button")], [{ selector: "#count", text: "2" }]),
    ],
    "A number that counts down and stops at 0",
    [
      "The number is state.",
      "Take one off only when it's above 0.",
      "setCount(count > 0 ? count - 1 : 0)",
    ],
  ],
  [
    "like-button",
    "Like",
    "easy",
    ["state", "events"],
    'Show a button `Like` and `<p id="likes">0 likes</p>`. Clicking makes the button say `Liked` and the paragraph `1 like`; clicking again undoes it.',
    START,
    [
      scenario(
        "It starts unliked",
        [],
        [
          { selector: "button", text: "Like" },
          { selector: "#likes", text: "0 likes" },
        ],
      ),
      scenario(
        "A click likes it",
        [click("button")],
        [
          { selector: "button", text: "Liked" },
          { selector: "#likes", text: "1 like" },
        ],
      ),
    ],
    "A like button that toggles",
    [
      "One true/false in state is enough.",
      "The button's text and the count both come from it.",
      '{liked ? "Liked" : "Like"} and {liked ? "1 like" : "0 likes"}',
    ],
  ],
  [
    "step-five",
    "Steps of five",
    "easy",
    ["state", "events"],
    'Show a count in `<p id="count">` starting at 0, a button `+5` that adds five, and a button `Reset` that sets it back to 0.',
    START,
    [
      scenario(
        "Two clicks make 10",
        [click("button:first-of-type"), click("button:first-of-type")],
        [{ selector: "#count", text: "10" }],
      ),
    ],
    "A counter in fives with a reset",
    [
      "Two buttons, one piece of state.",
      "Each button calls the setter with a different value.",
      "onClick={() => setCount(0)} resets.",
    ],
  ],
  [
    "dark-mode",
    "Dark mode",
    "medium",
    ["state", "events"],
    "Show a button `Dark mode` inside `<main>`. Clicking adds the class `dark` to the `<main>` and changes the button to `Light mode`; clicking again removes it.",
    START,
    [
      scenario(
        "A click turns it dark",
        [click("button")],
        [
          { selector: "main", hasClass: "dark" },
          { selector: "button", text: "Light mode" },
        ],
      ),
    ],
    "A page that switches theme",
    [
      "className can depend on state.",
      'className={dark ? "dark" : ""}',
      "setDark(!dark) on click.",
    ],
  ],
  [
    "live-hello",
    "Hello as you type",
    "easy",
    ["controlled inputs", "state"],
    'Show an input with id `name` and `<p id="hello">`. The paragraph says `Hello, stranger!` while the box is empty, and `Hello, <name>!` once something is typed.',
    START,
    [
      scenario("Empty box", [], [{ selector: "#hello", text: "Hello, stranger!" }]),
      scenario(
        "Typing Asha",
        [type("#name", "Asha")],
        [{ selector: "#hello", text: "Hello, Asha!" }],
      ),
    ],
    "A greeting that follows the input",
    [
      "Keep what's typed in state.",
      "value={name} and onChange={(e) => setName(e.target.value)}",
      '{name || "stranger"} picks the fallback.',
    ],
  ],
  [
    "shout",
    "Shout it",
    "easy",
    ["controlled inputs", "derived values"],
    'Show an input with id `words` and `<p id="shout">` that shows what is typed in capital letters.',
    START,
    [scenario("Typing hello", [type("#words", "hello")], [{ selector: "#shout", text: "HELLO" }])],
    "Text that shows in capitals",
    [
      "Store the typed text, not the capitals.",
      "Work out the capitals while rendering.",
      "{words.toUpperCase()}",
    ],
  ],
  [
    "pick-level",
    "Pick a level",
    "medium",
    ["forms", "controlled inputs"],
    'Show a `<select id="level">` with the options `Beginner`, `Intermediate` and `Advanced`, and `<p id="chosen">` saying `You chose Beginner` (or whichever is picked).',
    START,
    [
      scenario("It starts at Beginner", [], [{ selector: "#chosen", text: "You chose Beginner" }]),
      scenario(
        "Picking Advanced",
        [{ select: "#level", value: "Advanced" }],
        [{ selector: "#chosen", text: "You chose Advanced" }],
      ),
    ],
    "A drop-down and what was picked",
    [
      "A select is controlled like an input.",
      "value={level} and onChange={(e) => setLevel(e.target.value)}",
      'Start the state at "Beginner".',
    ],
  ],
  [
    "agree-first",
    "Agree before you go",
    "medium",
    ["forms", "validation"],
    "Show a checkbox with id `agree` and a button `Continue` that stays disabled until the box is ticked.",
    START,
    [
      scenario("Disabled at first", [], [{ selector: "button", disabled: true }]),
      scenario("Ticking enables it", [click("#agree")], [{ selector: "button", disabled: false }]),
    ],
    "A button that waits for a tick",
    [
      "A checkbox's state is its checked value.",
      "checked={agree} onChange={(e) => setAgree(e.target.checked)}",
      "disabled={!agree} on the button.",
    ],
  ],
  [
    "celsius",
    "Celsius to Fahrenheit",
    "medium",
    ["derived values", "controlled inputs"],
    'Show a number input with id `c` (starting at 0) and `<p id="f">` that shows the temperature in Fahrenheit: `32°F` for 0. Fahrenheit is C × 9 / 5 + 32.',
    START,
    [
      scenario("0 is 32°F", [], [{ selector: "#f", text: "32°F" }]),
      scenario("100 is 212°F", [type("#c", "100")], [{ selector: "#f", text: "212°F" }]),
    ],
    "A live temperature converter",
    [
      "Store the Celsius value only.",
      "Inputs give text: Number(c) turns it into a number.",
      "{Number(c) * 9 / 5 + 32}°F",
    ],
  ],
  [
    "word-counter",
    "Word counter",
    "medium",
    ["derived values", "controlled inputs"],
    'Show a `<textarea id="text">` and `<p id="words">` saying how many words are typed, like `3 words`. An empty box is `0 words`.',
    START,
    [
      scenario("Empty", [], [{ selector: "#words", text: "0 words" }]),
      scenario(
        "Three words",
        [type("#text", "learn to code")],
        [{ selector: "#words", text: "3 words" }],
      ),
    ],
    "A live word count",
    [
      "Count from the text while rendering.",
      "Trim, then split on spaces; an empty string has no words.",
      "text.trim() ? text.trim().split(/\\s+/).length : 0",
    ],
  ],
  [
    "only-even",
    "Only the even ones",
    "medium",
    ["lists", "conditional rendering"],
    "Show `NUMBERS` as a `<ul>`, and a button `Only even`. Clicking shows only the even numbers and changes the button to `Show all`.",
    withData(NUMBERS),
    [
      scenario("Ten at first", [], [{ selector: "li", count: 10 }]),
      scenario(
        "Five after a click",
        [click("button")],
        [
          { selector: "li", count: 5 },
          { selector: "button", text: "Show all" },
        ],
      ),
    ],
    "A list you can filter",
    [
      "Keep the choice in state, not a second list.",
      "Filter while rendering when the choice is on.",
      "(even ? NUMBERS.filter((n) => n % 2 === 0) : NUMBERS).map(…)",
    ],
  ],
  [
    "empty-state",
    "Nothing to do",
    "medium",
    ["conditional rendering", "lists"],
    'Show an input with id `task`, a button `Add`, and a list of added tasks in a `<ul>`. While the list is empty, show `<p id="empty">Nothing to do</p>` instead of the list.',
    START,
    [
      scenario(
        "Empty at first",
        [],
        [
          { selector: "#empty", text: "Nothing to do" },
          { selector: "li", count: 0 },
        ],
      ),
      scenario(
        "Adding one",
        [type("#task", "Revise SQL"), click("button")],
        [
          { selector: "#empty", exists: false },
          { selector: "li", text: "Revise SQL" },
        ],
      ),
    ],
    "A list with an empty message",
    [
      "The tasks are an array in state.",
      "Add with setTasks([...tasks, task]).",
      '{tasks.length === 0 ? <p id="empty">…</p> : <ul>…</ul>}',
    ],
  ],
  [
    "remove-fruit",
    "Remove from a list",
    "medium",
    ["lists", "keys", "state"],
    "Show `FRUITS` as a list. Each `<li>` holds the fruit's name in a `<span>` and a button `Remove` that takes that fruit out.",
    withData(FRUITS),
    [
      scenario("Three at first", [], [{ selector: "li", count: 3 }]),
      scenario(
        "Removing the first",
        [click("li:first-child button")],
        [
          { selector: "li", count: 2 },
          { selector: "li:first-child span", text: "Banana" },
        ],
      ),
    ],
    "A list with remove buttons",
    [
      "The list must be state so it can change.",
      "useState(FRUITS), then filter out the one clicked.",
      "setFruits(fruits.filter((f) => f !== fruit))",
    ],
  ],
  [
    "sort-names",
    "Sort the names",
    "medium",
    ["lists", "state"],
    "Show `NAMES` as a list in the order given, and a button `Sort A–Z` that sorts them alphabetically.",
    withData(NAMES),
    [
      scenario("In order given", [], [{ selector: "li:first-child", text: "Ravi" }]),
      scenario(
        "Sorted",
        [click("button")],
        [
          { selector: "li:first-child", text: "Arjun" },
          { selector: "li:last-child", text: "Ravi" },
        ],
      ),
    ],
    "A list that sorts on click",
    [
      "Never sort the array in state in place.",
      "Copy it first: [...names].sort()",
      "setNames([...names].sort())",
    ],
  ],
  [
    "one-open",
    "One answer at a time",
    "hard",
    ["state", "conditional rendering", "lists"],
    'Show `FAQ` as a `<ul>`. Each `<li>` holds a `<button>` with the question; clicking it shows the answer in `<p class="answer">` inside the same `<li>`. Only one answer is open at a time; clicking the open question closes it.',
    withData(FAQ),
    [
      scenario("All closed", [], [{ selector: ".answer", count: 0 }]),
      scenario(
        "Opening the second",
        [click("li:nth-child(2) button")],
        [
          { selector: ".answer", count: 1 },
          { selector: ".answer", text: "A phone works too." },
        ],
      ),
    ],
    "An accordion of questions",
    [
      "Store which one is open: an index, or null.",
      "open === index decides whether to show the answer.",
      "setOpen(open === index ? null : index)",
    ],
  ],
  [
    "stars",
    "Star rating",
    "hard",
    ["state", "events", "lists"],
    'Show five buttons `★`. Clicking the third makes the first three have the class `on`, and `<p id="rating">` says `3 of 5`. It starts at `0 of 5`.',
    START,
    [
      scenario(
        "Starts at 0",
        [],
        [
          { selector: "#rating", text: "0 of 5" },
          { selector: "button.on", count: 0 },
        ],
      ),
      scenario(
        "Three stars",
        [click("button:nth-of-type(3)")],
        [
          { selector: "#rating", text: "3 of 5" },
          { selector: "button.on", count: 3 },
        ],
      ),
    ],
    "Five stars you can pick",
    [
      "Store the rating as a number.",
      "[1, 2, 3, 4, 5].map((n) => …) makes the buttons.",
      'className={n <= rating ? "on" : ""}',
    ],
  ],
  [
    "quantity",
    "Quantity and total",
    "medium",
    ["state", "derived values"],
    'A notebook costs ₹120. Show buttons `-` and `+`, the quantity in `<span id="qty">` (starting at 1, between 1 and 5), and `<p id="total">Total: ₹120</p>`.',
    START,
    [
      scenario(
        "Starts at 1",
        [],
        [
          { selector: "#qty", text: "1" },
          { selector: "#total", text: "Total: ₹120" },
        ],
      ),
      scenario(
        "Two more",
        [click("button:last-of-type"), click("button:last-of-type")],
        [
          { selector: "#qty", text: "3" },
          { selector: "#total", text: "Total: ₹360" },
        ],
      ),
    ],
    "A quantity picker with a total",
    [
      "Only the quantity is state; the total is worked out.",
      "Math.min and Math.max keep it in range.",
      "setQty(Math.min(5, qty + 1))",
    ],
  ],
  [
    "password-strength",
    "Password strength",
    "medium",
    ["derived values", "validation"],
    'Show a password input with id `pw` and `<p id="strength">`: `weak` under 6 characters, `ok` for 6 to 9, `strong` for 10 or more.',
    START,
    [
      scenario("Empty is weak", [], [{ selector: "#strength", text: "weak" }]),
      scenario(
        "Ten characters",
        [type("#pw", "abcdefghij")],
        [{ selector: "#strength", text: "strong" }],
      ),
    ],
    "A live strength meter",
    [
      "Work the label out from the length.",
      "pw.length < 6 ? … : pw.length < 10 ? … : …",
      "Don't store the label in state.",
    ],
  ],
  [
    "required-email",
    "Email is required",
    "medium",
    ["validation", "forms"],
    'Show a `<form>` with an input id `email` and a button `Sign in`. Submitting with an empty email shows `<p class="error">Email is required</p>`; submitting with an email shows `<p id="ok">Signed in</p>` instead.',
    START,
    [
      scenario(
        "Empty submit",
        [{ submit: "form" }],
        [{ selector: ".error", text: "Email is required" }],
      ),
      scenario(
        "With an email",
        [type("#email", "asha@college.in"), { submit: "form" }],
        [
          { selector: ".error", exists: false },
          { selector: "#ok", text: "Signed in" },
        ],
      ),
    ],
    "A form that checks before it goes",
    [
      "Handle onSubmit on the form and call e.preventDefault().",
      "Store an error and whether it worked.",
      'if (!email) setError("Email is required")',
    ],
  ],
  [
    "tip",
    "Split the tip",
    "hard",
    ["derived values", "forms"],
    'Show a number input id `bill` (starting at 0), a `<select id="tip">` with `10`, `15` and `20` (per cent, starting at 10), and `<p id="total">` with the bill plus tip, like `Total: 110` for a bill of 100. Round to a whole number.',
    START,
    [
      scenario("100 at 10%", [type("#bill", "100")], [{ selector: "#total", text: "Total: 110" }]),
      scenario(
        "200 at 20%",
        [type("#bill", "200"), { select: "#tip", value: "20" }],
        [{ selector: "#total", text: "Total: 240" }],
      ),
    ],
    "A tip calculator",
    [
      "Two pieces of state, one result.",
      "bill + bill × tip / 100, with both as numbers",
      "Math.round(…) for a whole number.",
    ],
  ],
  [
    "guess",
    "Guess the number",
    "hard",
    ["state", "conditional rendering", "forms"],
    'The secret is 7. Show an input id `guess`, a button `Check`, and after each check `<p id="result">` with `Too low`, `Too high` or `Correct!`.',
    START,
    [
      scenario("No result before checking", [], [{ selector: "#result", exists: false }]),
      scenario(
        "Guessing 3",
        [type("#guess", "3"), click("button")],
        [{ selector: "#result", text: "Too low" }],
      ),
    ],
    "A number guessing game",
    [
      "The result appears only after a check, so store it.",
      "Compare Number(guess) with 7 when the button is clicked.",
      '{result && <p id="result">{result}</p>}',
    ],
  ],
  [
    "tweet-limit",
    "Fifty characters",
    "hard",
    ["validation", "derived values"],
    'Show a `<textarea id="post">`, `<p id="left">` with how many of 50 characters are left (like `50 left`), and a button `Post` that is disabled when the box is empty or over 50.',
    START,
    [
      scenario(
        "Empty",
        [],
        [
          { selector: "#left", text: "50 left" },
          { selector: "button", disabled: true },
        ],
      ),
      scenario(
        "Five characters",
        [type("#post", "hello")],
        [
          { selector: "#left", text: "45 left" },
          { selector: "button", disabled: false },
        ],
      ),
    ],
    "A limited text box with a counter",
    [
      "Everything comes from the text's length.",
      "50 - post.length is what's left.",
      "disabled={post.length === 0 || post.length > 50}",
    ],
  ],
]);
