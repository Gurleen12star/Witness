import type { Check, Task } from "@witness/shared";
import { scenario } from "../helpers.js";
import { pageTask } from "./build.js";
import { app } from "./react.js";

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
const times = (n: number, selector: string) => Array.from({ length: n }, () => click(selector));

/** React practice, third set: state, forms, lists, components, hooks and small apps. */
export const reactPractice3: Task[] = rows([
  [
    "toggle-switch",
    "A switch",
    "easy",
    ["state", "events"],
    'Show a button `<button id="sw">` that says `Off`. Each click flips it between `Off` and `On`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("It starts Off", [], [{ selector: "#sw", text: "Off" }]),
      scenario("One click makes On", [click("#sw")], [{ selector: "#sw", text: "On" }]),
    ],
    "A switch",
    [
      "A true or false value is state.",
      "The label comes from the state.",
      "Flip it with setOn(!on).",
    ],
  ],
  [
    "plus-minus",
    "Plus and minus",
    "easy",
    ["state", "events"],
    'Show `<p id="n">0</p>` with two buttons: `<button id="inc">+</button>` adds one and `<button id="dec">-</button>` takes one off.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("It starts at 0", [], [{ selector: "#n", text: "0" }]),
      scenario("Plus makes 1", [click("#inc")], [{ selector: "#n", text: "1" }]),
    ],
    "Plus and minus",
    ["One number in state.", "Each button sets the number from the current one.", "setN(n + 1)"],
  ],
  [
    "double-it",
    "Double it",
    "easy",
    ["state", "events"],
    'Show `<p id="n">1</p>` and a button `<button id="go">Double</button>` that doubles the number each time.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("It starts at 1", [], [{ selector: "#n", text: "1" }]),
      scenario("One click makes 2", [click("#go")], [{ selector: "#n", text: "2" }]),
    ],
    "Double it",
    ["State holds the number.", "The new value is built from the old one.", "setN(n * 2)"],
  ],
  [
    "plus-three",
    "Three at once",
    "medium",
    ["state", "events"],
    'Show `<p id="n">0</p>` and a button `<button id="go">+3</button>`. One click must add 3 using **three separate updates** in the handler (`setN` called three times). Use the updater form so all three count.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [scenario("One click adds 3", [click("#go")], [{ selector: "#n", text: "3" }])],
    "Three at once",
    [
      "React batches updates made in one handler.",
      "Pass a function to the setter to build on the latest value.",
      "setN((v) => v + 1)",
    ],
  ],
  [
    "max-ten",
    "Stop at ten",
    "medium",
    ["state", "events"],
    'Show `<p id="n">0</p>` and a button `<button id="inc">Add</button>`. The number stops at 10 and the button becomes disabled.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "It starts at 0",
        [],
        [
          { selector: "#n", text: "0" },
          { selector: "#inc", disabled: false },
        ],
      ),
      scenario(
        "It reaches 10 and stops",
        [...times(10, "#inc")],
        [
          { selector: "#n", text: "10" },
          { selector: "#inc", disabled: true },
        ],
      ),
    ],
    "Stop at ten",
    [
      "disabled takes a true or false value.",
      "Work out disabled from the number.",
      "disabled={n >= 10}",
    ],
  ],
  [
    "stepper-limits",
    "A quantity stepper",
    "medium",
    ["state", "events"],
    'Show `<span id="qty">1</span>` with `<button id="minus">-</button>` and `<button id="plus">+</button>`. The quantity stays between 1 and 5, and each button is disabled at its limit.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Minus is disabled at 1",
        [],
        [
          { selector: "#qty", text: "1" },
          { selector: "#minus", disabled: true },
          { selector: "#plus", disabled: false },
        ],
      ),
      scenario(
        "Plus works",
        [click("#plus")],
        [
          { selector: "#qty", text: "2" },
          { selector: "#minus", disabled: false },
        ],
      ),
    ],
    "A quantity stepper",
    [
      "Two comparisons, one for each end.",
      "Use the same state for both disabled values.",
      "disabled={qty <= 1}",
    ],
  ],
  [
    "toggle-class",
    "Switch a class",
    "medium",
    ["state", "conditional"],
    'Show `<div id="box">Box</div>` and `<button id="t">Toggle</button>`. The box has the class `active` only after an odd number of clicks.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "It starts plain",
        [],
        [
          { selector: "#box", text: "Box" },
          { selector: "#box.active", exists: false },
        ],
      ),
      scenario("One click adds active", [click("#t")], [{ selector: "#box", hasClass: "active" }]),
    ],
    "Switch a class",
    [
      "A class name can come from state.",
      "className takes a string.",
      'className={active ? "active" : ""}',
    ],
  ],
  [
    "read-more",
    "Read more",
    "easy",
    ["state", "conditional"],
    'Show `<p id="text">` with `Witness teaches coding.` and a button `<button id="more">Read more</button>`. Clicking shows `Witness teaches coding. Practise daily with Witty.` and the button says `Read less`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "It starts short",
        [],
        [
          { selector: "#text", text: "Witness teaches coding." },
          { selector: "#more", text: "Read more" },
        ],
      ),
      scenario(
        "One click expands",
        [click("#more")],
        [
          { selector: "#text", text: "Witness teaches coding. Practise daily with Witty." },
          { selector: "#more", text: "Read less" },
        ],
      ),
    ],
    "Read more",
    [
      "Show or hide with a conditional.",
      "One boolean decides both the text and the label.",
      "{open ? ... : ...}",
    ],
  ],
  [
    "hello-on-click",
    "Greet on click",
    "medium",
    ["state", "forms"],
    'Show an input `<input id="name">`, a button `<button id="go">Greet</button>` and `<p id="msg">`. Only when the button is clicked, the message becomes `Hello, <name>!`. Typing alone must not change it.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("It starts empty", [], [{ selector: "#msg", text: "" }]),
      scenario(
        "Click greets",
        [type("#name", "Asha"), click("#go")],
        [{ selector: "#msg", text: "Hello, Asha!" }],
      ),
    ],
    "Greet on click",
    [
      "Two pieces of state: what is typed and what was greeted.",
      "The button copies one into the other.",
      'setMsg("Hello, " + name + "!")',
    ],
  ],
  [
    "colour-label",
    "Pick a colour",
    "easy",
    ["state", "events"],
    'Show three buttons `<button id="red">Red</button>`, `<button id="green">Green</button>`, `<button id="blue">Blue</button>` and `<p id="pick">None</p>`. Clicking a button shows its colour name in the paragraph.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Starts with None", [], [{ selector: "#pick", text: "None" }]),
      scenario("Green", [click("#green")], [{ selector: "#pick", text: "Green" }]),
    ],
    "Pick a colour",
    [
      "One state value can hold the choice.",
      "Each button sets it to a different string.",
      'onClick={() => setPick("Red")}',
    ],
  ],
  [
    "object-state",
    "Update one field",
    "hard",
    ["state", "objects"],
    'Keep a user object `{ name: "Asha", age: 20 }` in one state value. Show `<p id="name">` and `<p id="age">`. A button `<button id="birthday">Birthday</button>` adds one to the age without losing the name.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "It starts as given",
        [],
        [
          { selector: "#name", text: "Asha" },
          { selector: "#age", text: "20" },
        ],
      ),
      scenario("A birthday", [click("#birthday")], [{ selector: "#age", text: "21" }]),
    ],
    "Update one field",
    [
      "Never change state in place; make a new object.",
      "Spread the old object and override one field.",
      "setUser({ ...user, age: user.age + 1 })",
    ],
  ],
  [
    "array-prepend",
    "Newest first",
    "medium",
    ["state", "lists"],
    'Show `<ul id="list">` and a button `<button id="add">Add</button>`. Each click adds a new item `Item 1`, `Item 2`, … at the top of the list, so the newest is first.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("It starts empty", [], [{ selector: "#list li", count: 0 }]),
      scenario(
        "Two items, newest first",
        [...times(2, "#add")],
        [
          { selector: "#list li", count: 2 },
          { selector: "#list li", text: "Item 2" },
        ],
      ),
    ],
    "Newest first",
    [
      "Make a new array each time.",
      "Put the new item first, then spread the rest.",
      "setItems([newItem, ...items])",
    ],
  ],
  [
    "emoji-counts",
    "Reactions",
    "medium",
    ["state", "events"],
    'Show two reaction buttons, `<button id="up">👍 0</button>` and `<button id="heart">❤️ 0</button>`. Each counts its own clicks and shows the count after the emoji.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Both start at 0",
        [],
        [
          { selector: "#up", text: "👍 0" },
          { selector: "#heart", text: "❤️ 0" },
        ],
      ),
      scenario(
        "Thumbs up twice",
        [...times(2, "#up")],
        [
          { selector: "#up", text: "👍 2" },
          { selector: "#heart", text: "❤️ 0" },
        ],
      ),
    ],
    "Reactions",
    ["One state per counter.", "Each button updates its own.", "const [up, setUp] = useState(0)"],
  ],
  [
    "bank-balance",
    "Deposit and withdraw",
    "hard",
    ["state", "forms"],
    'Show `<p id="balance">100</p>`, an input `<input id="amt" type="number">`, `<button id="dep">Deposit</button>`, `<button id="wd">Withdraw</button>` and `<p id="err">`. Withdrawing more than the balance leaves it unchanged and shows `Not enough money`. Otherwise the error is empty.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("It starts at 100", [], [{ selector: "#balance", text: "100" }]),
      scenario(
        "Deposit 50",
        [type("#amt", "50"), click("#dep")],
        [{ selector: "#balance", text: "150" }],
      ),
      scenario(
        "Withdraw 30",
        [type("#amt", "30"), click("#wd")],
        [{ selector: "#balance", text: "70" }],
      ),
    ],
    "Deposit and withdraw",
    [
      "An input's value is a string; turn it into a number.",
      "Check before you subtract.",
      "if (value > balance) { setErr(...); return; }",
    ],
  ],
  [
    "split-bill",
    "Split the bill",
    "medium",
    ["state", "derived"],
    'Show two number inputs `<input id="total">` and `<input id="people">` and `<p id="each">`. Show what each person pays, to two decimal places, like `Each pays 250.00`. If people is empty or 0 show `Each pays 0.00`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Starts at zero", [], [{ selector: "#each", text: "Each pays 0.00" }]),
      scenario(
        "1000 for 4",
        [type("#total", "1000"), type("#people", "4")],
        [{ selector: "#each", text: "Each pays 250.00" }],
      ),
    ],
    "Split the bill",
    [
      "The answer is worked out while rendering, not stored.",
      "Guard against dividing by zero.",
      "each.toFixed(2)",
    ],
  ],
  [
    "km-to-miles",
    "Kilometres to miles",
    "easy",
    ["state", "derived"],
    'Show `<input id="km" type="number">` and `<p id="mi">`. The paragraph shows the distance in miles with one decimal place, like `6.2 miles` for `10` km (1 km = 0.621371 miles). Empty input shows `0.0 miles`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Empty shows zero", [], [{ selector: "#mi", text: "0.0 miles" }]),
      scenario("10 km", [type("#km", "10")], [{ selector: "#mi", text: "6.2 miles" }]),
    ],
    "Kilometres to miles",
    [
      "Don't keep both values in state.",
      "Work out miles from km each time.",
      "Number(km) * 0.621371",
    ],
  ],
  [
    "bmi",
    "BMI",
    "hard",
    ["state", "derived"],
    'Show `<input id="kg">`, `<input id="cm">` and `<p id="bmi">`. BMI is kg divided by height in metres squared, to one decimal: `BMI 22.9` for 70 kg and 175 cm. Until both are filled in show `BMI -`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Starts with a dash", [], [{ selector: "#bmi", text: "BMI -" }]),
      scenario(
        "70 and 175",
        [type("#kg", "70"), type("#cm", "175")],
        [{ selector: "#bmi", text: "BMI 22.9" }],
      ),
    ],
    "BMI",
    [
      "Convert cm to metres first.",
      "Show a dash until both fields have something.",
      "kg && cm ? ... : '-'",
    ],
  ],
  [
    "grade-letter",
    "Marks to grade",
    "medium",
    ["state", "conditional"],
    'Show `<input id="marks" type="number">` and `<p id="grade">`. 90 and above is `A`, 75 and above `B`, 60 and above `C`, anything else `D`. With nothing typed show `-`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Empty shows a dash", [], [{ selector: "#grade", text: "-" }]),
      scenario("91 is A", [type("#marks", "91")], [{ selector: "#grade", text: "A" }]),
    ],
    "Marks to grade",
    [
      "Check the highest limit first.",
      "An empty string is not a number.",
      "m >= 90 ? 'A' : m >= 75 ? 'B' : ...",
    ],
  ],
  [
    "temperature-mood",
    "How hot is it",
    "medium",
    ["state", "conditional"],
    'Show `<input id="t" type="range" min="0" max="50" value=...>` starting at 25 and `<p id="mood">`. Below 15 says `Cold`, 15 to 29 `Warm`, 30 and above `Hot`. Show the number in `<p id="deg">` too, like `25°C`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "It starts Warm",
        [],
        [
          { selector: "#mood", text: "Warm" },
          { selector: "#deg", text: "25°C" },
        ],
      ),
      scenario(
        "Slide to 40",
        [type("#t", "40")],
        [
          { selector: "#mood", text: "Hot" },
          { selector: "#deg", text: "40°C" },
        ],
      ),
    ],
    "How hot is it",
    [
      "A range input still gives a string.",
      "Convert it to a number when you save it.",
      "Number(e.target.value)",
    ],
  ],
  [
    "email-lowercase",
    "Lower-case preview",
    "easy",
    ["forms", "state"],
    'Show `<input id="email">` and `<p id="preview">`. The paragraph shows what is typed in lower case, tidied of spaces at both ends.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Mixed case",
        [type("#email", "Asha@Mail.COM")],
        [{ selector: "#preview", text: "asha@mail.com" }],
      ),
    ],
    "Lower-case preview",
    [
      "Keep what was typed; change only what you show.",
      "toLowerCase() and trim().",
      "email.trim().toLowerCase()",
    ],
  ],
  [
    "checkbox-label",
    "A subscribe box",
    "easy",
    ["forms", "state"],
    'Show a checkbox `<input id="sub" type="checkbox">` and `<p id="status">Not subscribed</p>`. Ticking it shows `Subscribed`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Starts unticked",
        [],
        [
          { selector: "#sub", checked: false },
          { selector: "#status", text: "Not subscribed" },
        ],
      ),
      scenario(
        "Tick it",
        [click("#sub")],
        [
          { selector: "#sub", checked: true },
          { selector: "#status", text: "Subscribed" },
        ],
      ),
    ],
    "A subscribe box",
    [
      "Checkboxes use checked, not value.",
      "Read e.target.checked.",
      "onChange={(e) => setSub(e.target.checked)}",
    ],
  ],
  [
    "radio-size",
    "Pick a size",
    "medium",
    ["forms", "state"],
    'Show three radio buttons named `size` with ids `s`, `m`, `l` (values `S`, `M`, `L`) and `<p id="chosen">`. The paragraph says `Size: M` for the chosen one; before anything is chosen it says `Size: none`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Starts with none", [], [{ selector: "#chosen", text: "Size: none" }]),
      scenario(
        "Choose L",
        [click("#l")],
        [
          { selector: "#chosen", text: "Size: L" },
          { selector: "#l", checked: true },
        ],
      ),
    ],
    "Pick a size",
    [
      "One state holds the chosen value.",
      "A radio is checked when its value equals the state.",
      "checked={size === value}",
    ],
  ],
  [
    "select-city",
    "Choose a city",
    "easy",
    ["forms", "state"],
    'Show `<select id="city">` with options `Pune`, `Delhi`, `Chennai` (the first is chosen) and `<p id="live">You live in Pune</p>`. Changing the select updates the paragraph.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Starts with Pune", [], [{ selector: "#live", text: "You live in Pune" }]),
      scenario(
        "Choose Delhi",
        [{ select: "#city", value: "Delhi" }],
        [{ selector: "#live", text: "You live in Delhi" }],
      ),
    ],
    "Choose a city",
    [
      "A select is controlled with value and onChange.",
      "Start the state at the first option.",
      "<select value={city} onChange={...}>",
    ],
  ],
  [
    "full-name",
    "A full name",
    "medium",
    ["forms", "state"],
    'Show `<input id="first">`, `<input id="last">` and `<h2 id="full">`. The heading shows both names with one space between, with nothing extra if one is empty: `Asha Rao`, `Asha`, `Rao`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Both names",
        [type("#first", "Asha"), type("#last", "Rao")],
        [{ selector: "#full", text: "Asha Rao" }],
      ),
    ],
    "A full name",
    [
      "Join only the parts that exist.",
      "filter(Boolean) drops empty strings.",
      '[first, last].filter(Boolean).join(" ")',
    ],
  ],
  [
    "password-match",
    "Matching passwords",
    "hard",
    ["forms", "state"],
    'Show `<input id="pw">`, `<input id="again">`, `<p id="note">` and `<button id="go">Create</button>`. The note says `Passwords match` when both are the same, otherwise `Passwords differ`; with both empty it says nothing. The button is disabled unless they match and are at least 6 characters long.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Empty: no note, button disabled",
        [],
        [
          { selector: "#note", text: "" },
          { selector: "#go", disabled: true },
        ],
      ),
      scenario(
        "Match and long enough",
        [type("#pw", "secret1"), type("#again", "secret1")],
        [
          { selector: "#note", text: "Passwords match" },
          { selector: "#go", disabled: false },
        ],
      ),
    ],
    "Matching passwords",
    [
      "Work out values from the two states.",
      "Disabled when they differ or are short.",
      "disabled={!match || pw.length < 6}",
    ],
  ],
  [
    "clear-after-add",
    "Add and clear",
    "medium",
    ["forms", "lists"],
    'Show a form `<form id="f">` with `<input id="item">` and a submit button, and `<ul id="list">`. Submitting adds the item to the list and clears the box. A blank submit adds nothing.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Adds one",
        [type("#item", "Pen"), { submit: "#f" }],
        [
          { selector: "#list li", count: 1 },
          { selector: "#list li", text: "Pen" },
          { selector: "#item", value: "" },
        ],
      ),
      scenario(
        "Adds two",
        [type("#item", "Pen"), { submit: "#f" }, type("#item", "Book"), { submit: "#f" }],
        [{ selector: "#list li", count: 2 }],
      ),
    ],
    "Add and clear",
    ["A form's onSubmit gets the event.", "Call e.preventDefault() first.", "e.preventDefault()"],
  ],
  [
    "remaining-chars",
    "Characters left",
    "easy",
    ["forms", "derived"],
    'Show `<textarea id="bio">` and `<p id="left">100 left</p>`. The paragraph counts down from 100 as you type.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Starts at 100", [], [{ selector: "#left", text: "100 left" }]),
      scenario("Type five", [type("#bio", "hello")], [{ selector: "#left", text: "95 left" }]),
    ],
    "Characters left",
    ["The count comes from the text's length.", "100 minus the length.", "100 - bio.length"],
  ],
  [
    "age-gate",
    "Adult or minor",
    "easy",
    ["forms", "conditional"],
    'Show `<input id="age" type="number">` and `<p id="msg">`. 18 or more says `Adult`, below 18 says `Minor`. With nothing typed it shows nothing.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Empty shows nothing", [], [{ selector: "#msg", text: "" }]),
      scenario("20 is adult", [type("#age", "20")], [{ selector: "#msg", text: "Adult" }]),
    ],
    "Adult or minor",
    ["Check the empty case first.", "Convert to a number before comparing.", "Number(age) >= 18"],
  ],
  [
    "show-password",
    "Show the password",
    "medium",
    ["forms", "state"],
    'Show `<input id="pw" type="password">` and `<button id="eye">Show</button>`. Clicking the button changes the input to `type="text"` and the button to `Hide`; clicking again hides it.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Hidden at first",
        [],
        [
          { selector: "#pw", attr: ["type", "password"] },
          { selector: "#eye", text: "Show" },
        ],
      ),
      scenario(
        "Shown after a click",
        [click("#eye")],
        [
          { selector: "#pw", attr: ["type", "text"] },
          { selector: "#eye", text: "Hide" },
        ],
      ),
    ],
    "Show the password",
    [
      "The type attribute can come from state.",
      "Pick it with a ternary.",
      'type={show ? "text" : "password"}',
    ],
  ],
  [
    "two-errors",
    "Two rules",
    "hard",
    ["forms", "validation"],
    'Show a form `<form id="f">` with `<input id="name">`, `<input id="email">`, `<p id="e1">`, `<p id="e2">` and a submit button, plus `<p id="ok">`. On submit: an empty name sets `e1` to `Name is required`; an email without `@` sets `e2` to `Email must contain @`. If both are fine show `Thanks!` in `ok`. Errors are empty before the first submit.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Both wrong",
        [{ submit: "#f" }],
        [
          { selector: "#e1", text: "Name is required" },
          { selector: "#e2", text: "Email must contain @" },
          { selector: "#ok", text: "" },
        ],
      ),
      scenario(
        "All good",
        [type("#name", "Asha"), type("#email", "a@b.in"), { submit: "#f" }],
        [
          { selector: "#e1", text: "" },
          { selector: "#e2", text: "" },
          { selector: "#ok", text: "Thanks!" },
        ],
      ),
    ],
    "Two rules",
    [
      "Validate inside the submit handler.",
      "Set each error from its own rule.",
      "setE2(email.includes('@') ? '' : '...')",
    ],
  ],
  [
    "names-list",
    "Show the names",
    "easy",
    ["lists"],
    'Show the `NAMES` as `<li>` items inside `<ul id="list">`, in the same order.',
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Four items",
        [],
        [
          { selector: "#list li", count: 4 },
          { selector: "#list li", text: "Ravi" },
        ],
      ),
    ],
    "Show the names",
    [
      "map turns each item into an element.",
      "Give every item a key.",
      "NAMES.map((name) => <li key={name}>{name}</li>)",
    ],
  ],
  [
    "numbered-names",
    "Numbered names",
    "easy",
    ["lists"],
    'Show `NAMES` in `<ol id="list">` where each item reads like `1. Ravi`, `2. Asha`: its position (from 1), a dot, a space and the name. Put the position in the text yourself.',
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("First", [], [{ selector: "#list li", text: "1. Ravi" }]),
      scenario("Four items", [], [{ selector: "#list li", count: 4 }]),
    ],
    "Numbered names",
    [
      "map gives you the index as a second argument.",
      "Add one to it.",
      "NAMES.map((name, i) => ...{i + 1}...)",
    ],
  ],
  [
    "long-names",
    "Longer names only",
    "medium",
    ["lists", "derived"],
    'Show only the names in `NAMES` with more than 4 letters, as `<li>` items in `<ul id="list">`.',
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Two names",
        [],
        [
          { selector: "#list li", count: 2 },
          { selector: "#list li", text: "Meena" },
        ],
      ),
    ],
    "Longer names only",
    [
      "filter first, then map.",
      "Longer than 4 means length > 4.",
      "NAMES.filter((n) => n.length > 4).map(...)",
    ],
  ],
  [
    "count-heading",
    "How many",
    "easy",
    ["lists", "conditional"],
    'Show `<h2 id="count">` that says `4 names` for the list (written from `NAMES.length`), and a button `<button id="clear">Clear</button>` that empties the list. With one name it says `1 name`, with none `No names`.',
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Four names",
        [],
        [
          { selector: "#count", text: "4 names" },
          { selector: "#list li", count: 4 },
        ],
      ),
      scenario(
        "Clear",
        [click("#clear")],
        [
          { selector: "#count", text: "No names" },
          { selector: "#list li", count: 0 },
        ],
      ),
    ],
    "How many",
    [
      "The list itself is state.",
      "Choose the label from the length.",
      "names.length === 1 ? '1 name' : ...",
    ],
  ],
  [
    "reverse-order",
    "Flip the order",
    "medium",
    ["lists", "state"],
    'Show `NAMES` in `<ul id="list">` and a button `<button id="flip">Reverse</button>`. Each click flips the order of the whole list, back and forth.',
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Normal order", [], [{ selector: "#list li", text: "Ravi" }]),
      scenario(
        "Reversed",
        [click("#flip")],
        [
          { selector: "#list li", text: "Arjun" },
          { selector: "#list li:last-child", text: "Ravi" },
        ],
      ),
    ],
    "Flip the order",
    ["Never change the original array.", "Copy it first with [...NAMES].", "[...NAMES].reverse()"],
  ],
  [
    "delete-item",
    "Remove one",
    "medium",
    ["lists", "state"],
    'Show `NAMES` as `<li>` items in `<ul id="list">`. Each item has a `<button class="del">x</button>` that removes only that name.',
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Four to start", [], [{ selector: "#list li", count: 4 }]),
      scenario(
        "Remove the first",
        [click("#list li:first-child .del")],
        [
          { selector: "#list li", count: 3 },
          { selector: "#list li", includes: "Asha" },
        ],
      ),
    ],
    "Remove one",
    [
      "filter makes a new array without the one item.",
      "Use the item's name as its key.",
      "setNames(names.filter((n) => n !== name))",
    ],
  ],
  [
    "no-duplicates",
    "No repeats",
    "hard",
    ["lists", "forms"],
    'Show `<input id="item">`, `<button id="add">Add</button>`, `<ul id="list">` and `<p id="msg">`. Adding a new word appends it. Adding a word that is already there (ignoring upper and lower case) is skipped, and `msg` says `Already added`. Otherwise `msg` is empty. Blank words are ignored.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Adds two",
        [type("#item", "pen"), click("#add"), type("#item", "book"), click("#add")],
        [
          { selector: "#list li", count: 2 },
          { selector: "#msg", text: "" },
        ],
      ),
      scenario(
        "Repeat is refused",
        [type("#item", "pen"), click("#add"), type("#item", "Pen"), click("#add")],
        [
          { selector: "#list li", count: 1 },
          { selector: "#msg", text: "Already added" },
        ],
      ),
    ],
    "No repeats",
    [
      "some() asks whether any item matches.",
      "Lower-case both sides before comparing.",
      "items.some((x) => x.toLowerCase() === word.toLowerCase())",
    ],
  ],
  [
    "mark-done",
    "Tick a task",
    "medium",
    ["lists", "state"],
    'Show tasks `["Read", "Code", "Rest"]` as `<li>` items in `<ul id="list">` plus `<p id="left">3 left</p>`. Clicking a task toggles the class `done` on it; `left` counts the tasks that are not done, like `2 left`.',
    'import { useState } from "react";\n\nconst TASKS = ["Read", "Code", "Rest"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Three left",
        [],
        [
          { selector: "#list li", count: 3 },
          { selector: "#left", text: "3 left" },
        ],
      ),
      scenario(
        "Tick the second",
        [click("#list li:nth-child(2)")],
        [
          { selector: "#list li:nth-child(2)", hasClass: "done" },
          { selector: "#left", text: "2 left" },
        ],
      ),
    ],
    "Tick a task",
    [
      "Store which tasks are done, not new copies of them.",
      "left is the total minus done.",
      "done.includes(task) ? 'done' : ''",
    ],
  ],
  [
    "select-one",
    "Pick one card",
    "medium",
    ["lists", "state"],
    'Show courses `["HTML", "CSS", "JS"]` as `<li>` items in `<ul id="list">`. Clicking one gives it the class `selected` and removes it from the others. Only one is selected at a time.',
    'import { useState } from "react";\n\nconst COURSES = ["HTML", "CSS", "JS"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("None selected", [], [{ selector: "#list li.selected", exists: false }]),
      scenario(
        "Pick CSS",
        [click("#list li:nth-child(2)")],
        [
          { selector: "#list li.selected", count: 1 },
          { selector: "#list li.selected", text: "CSS" },
        ],
      ),
    ],
    "Pick one card",
    [
      "One state holds the chosen name.",
      "Compare each item with it.",
      "className={pick === c ? 'selected' : ''}",
    ],
  ],
  [
    "price-total",
    "A bill",
    "medium",
    ["lists", "derived"],
    'Show `ITEMS` (name and price) as `<li>` items like `Pen - 10` in `<ul id="list">` and `<p id="total">Total: 85</p>` with the sum.',
    'import { useState } from "react";\n\nconst ITEMS = [\n  { name: "Pen", price: 10 },\n  { name: "Book", price: 15 },\n  { name: "Bag", price: 60 },\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Three lines",
        [],
        [
          { selector: "#list li", count: 3 },
          { selector: "#list li", text: "Pen - 10" },
        ],
      ),
      scenario("The total", [], [{ selector: "#total", text: "Total: 85" }]),
    ],
    "A bill",
    [
      "A total is worked out, not stored.",
      "reduce adds the prices up.",
      "ITEMS.reduce((sum, item) => sum + item.price, 0)",
    ],
  ],
  [
    "page-through",
    "Pages of three",
    "hard",
    ["lists", "state"],
    'Show `NUMBERS` three at a time in `<ul id="list">` with `<button id="prev">Prev</button>`, `<button id="next">Next</button>` and `<p id="page">Page 1 of 4</p>`. Prev is disabled on the first page and Next on the last. The last page holds just the one number 10.',
    'import { useState } from "react";\n\nconst NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "First page",
        [],
        [
          { selector: "#list li", count: 3 },
          { selector: "#list li", text: "1" },
          { selector: "#page", text: "Page 1 of 4" },
          { selector: "#prev", disabled: true },
        ],
      ),
      scenario(
        "Second page",
        [click("#next")],
        [
          { selector: "#list li", text: "4" },
          { selector: "#page", text: "Page 2 of 4" },
          { selector: "#prev", disabled: false },
        ],
      ),
    ],
    "Pages of three",
    [
      "slice(start, end) cuts a page out.",
      "The number of pages is the length divided by 3, rounded up.",
      "NUMBERS.slice(page * 3, page * 3 + 3)",
    ],
  ],
  [
    "load-more",
    "Load more",
    "medium",
    ["lists", "state"],
    'Show the first 3 of `NUMBERS` in `<ul id="list">`. A button `<button id="more">Load more</button>` shows 3 more each time. When everything is shown, the button disappears.',
    'import { useState } from "react";\n\nconst NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Three to start",
        [],
        [
          { selector: "#list li", count: 3 },
          { selector: "#more", exists: true },
        ],
      ),
      scenario("Six after a click", [click("#more")], [{ selector: "#list li", count: 6 }]),
    ],
    "Load more",
    [
      "Keep how many are shown in state.",
      "Render the button only while some are hidden.",
      "{shown < NUMBERS.length && <button>…</button>}",
    ],
  ],
  [
    "sort-toggle",
    "Sort both ways",
    "medium",
    ["lists", "state"],
    'Show `WORDS` as `<li>` items in `<ul id="list">` in their given order and a button `<button id="sort">Sort A-Z</button>`. Click sorts them A to Z and the button says `Sort Z-A`; click again sorts Z to A and it says `Original order`; one more click restores the original.',
    'import { useState } from "react";\n\nconst WORDS = ["pear", "apple", "mango", "kiwi"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Given order",
        [],
        [
          { selector: "#list li", text: "pear" },
          { selector: "#sort", text: "Sort A-Z" },
        ],
      ),
      scenario(
        "A to Z",
        [click("#sort")],
        [
          { selector: "#list li", text: "apple" },
          { selector: "#sort", text: "Sort Z-A" },
        ],
      ),
    ],
    "Sort both ways",
    [
      "Three modes, so a number works better than true/false.",
      "(mode + 1) % 3 cycles.",
      "[...WORDS].sort()",
    ],
  ],
  [
    "nested-lists",
    "Groups of items",
    "medium",
    ["lists"],
    "Show `GROUPS` (each has a title and items) as a `<section>` per group with an `<h3>` for the title and a `<ul>` of its items. There are 2 sections and 5 `li` in all.",
    'import { useState } from "react";\n\nconst GROUPS = [\n  { title: "Fruit", items: ["Mango", "Guava", "Banana"] },\n  { title: "Veg", items: ["Okra", "Peas"] },\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Two sections",
        [],
        [
          { selector: "section", count: 2 },
          { selector: "section h3", text: "Fruit" },
        ],
      ),
      scenario("Five items", [], [{ selector: "section li", count: 5 }]),
    ],
    "Groups of items",
    [
      "One map inside another.",
      "Each map needs keys.",
      "group.items.map((item) => <li key={item}>…)",
    ],
  ],
  [
    "search-count",
    "Results found",
    "medium",
    ["lists", "forms"],
    'Show `<input id="q">`, `<p id="n">4 results</p>` and `<ul id="list">` with all `NAMES`. Typing narrows the list to names that include what is typed (ignoring case) and updates the count: `1 result`, `0 results`.',
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "All four",
        [],
        [
          { selector: "#n", text: "4 results" },
          { selector: "#list li", count: 4 },
        ],
      ),
      scenario(
        "Search 'a'",
        [type("#q", "ra")],
        [
          { selector: "#n", text: "1 result" },
          { selector: "#list li", text: "Ravi" },
        ],
      ),
    ],
    "Results found",
    [
      "Filter while rendering.",
      "Lower-case both sides.",
      "name.toLowerCase().includes(q.toLowerCase())",
    ],
  ],
  [
    "table-rows",
    "A table from data",
    "easy",
    ["lists"],
    'Show `ROWS` in a `<table id="t">` with one `<tr>` per row and two `<td>` cells: the name and the marks. Add a header row with `<th>Name</th><th>Marks</th>`.',
    'import { useState } from "react";\n\nconst ROWS = [\n  { name: "Asha", marks: 91 },\n  { name: "Ravi", marks: 78 },\n  { name: "Karan", marks: 62 },\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Header and three rows",
        [],
        [
          { selector: "#t tr", count: 4 },
          { selector: "#t th", count: 2 },
        ],
      ),
      scenario("First row", [], [{ selector: "#t tr:nth-child(2) td", text: "Asha" }]),
    ],
    "A table from data",
    ["One tr per row from map.", "Put the rows inside a tbody.", "<tbody>{ROWS.map(…)}</tbody>"],
  ],
  [
    "greeting-component",
    "A Greeting component",
    "easy",
    ["components", "props"],
    'Write a component `Greeting` that takes a `name` prop and shows `<p class="hi">Hello, {name}!</p>`. Render it for `Asha`, `Ravi` and `Meena` inside App.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Three greetings",
        [],
        [
          { selector: ".hi", count: 3 },
          { selector: ".hi", text: "Hello, Asha!" },
        ],
      ),
    ],
    "A Greeting component",
    [
      "A component is a function that takes props.",
      "Props arrive as one object.",
      'function Greeting({ name }) { return <p className="hi">…</p>; }',
    ],
  ],
  [
    "card-children",
    "A Card with children",
    "medium",
    ["components", "props"],
    'Write a component `Card` that wraps whatever is put inside it in `<div class="card">`. In App, show `<Card><h2>Witty</h2><p>Your coach</p></Card>` and a second Card with `<p>Second</p>`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Two cards",
        [],
        [
          { selector: ".card", count: 2 },
          { selector: ".card h2", text: "Witty" },
        ],
      ),
    ],
    "A Card with children",
    [
      "Whatever is between the tags arrives as props.children.",
      "Render {children} inside the div.",
      'function Card({ children }) { return <div className="card">{children}</div>; }',
    ],
  ],
  [
    "badge-default",
    "A default label",
    "medium",
    ["components", "props"],
    'Write a `Badge` component that shows `<span class="badge">{label}</span>` and uses `New` when no label is given. In App show `<Badge />` and `<Badge label="Hot" />`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Two badges",
        [],
        [
          { selector: ".badge", count: 2 },
          { selector: ".badge", text: "New" },
        ],
      ),
    ],
    "A default label",
    [
      "Props can have defaults.",
      "Destructure with a default value.",
      "function Badge({ label = 'New' })",
    ],
  ],
  [
    "child-callback",
    "A child tells the parent",
    "hard",
    ["components", "props", "state"],
    'Write `AddButton({ onAdd })` that renders `<button class="add">Add</button>` and calls `onAdd` when clicked. In App keep a count in state, show `<p id="n">0</p>` and use two AddButtons: both add one to the count.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Starts at 0",
        [],
        [
          { selector: "#n", text: "0" },
          { selector: ".add", count: 2 },
        ],
      ),
      scenario("First button", [click(".add:first-of-type")], [{ selector: "#n", text: "1" }]),
    ],
    "A child tells the parent",
    [
      "State lives in the parent.",
      "The child gets a function as a prop.",
      "<AddButton onAdd={() => setN(n + 1)} />",
    ],
  ],
  [
    "lifted-state",
    "Share the count",
    "hard",
    ["components", "state"],
    'Two components must show and change the same number. `Display({ n })` and `Controls({ onUp, onDown })` are given. In App keep the number in state (starting at 5), show `<Display n={...} />` and `<Controls ... />`, so `+` and `-` change the number shown in `<p id="n">`.',
    'import { useState } from "react";\n\nfunction Display({ n }) {\n  return <p id="n">{n}</p>;\n}\n\nfunction Controls({ onUp, onDown }) {\n  return (\n    <div>\n      <button id="up" onClick={onUp}>+</button>\n      <button id="down" onClick={onDown}>-</button>\n    </div>\n  );\n}\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Starts at 5", [], [{ selector: "#n", text: "5" }]),
      scenario("Up", [click("#up")], [{ selector: "#n", text: "6" }]),
    ],
    "Share the count",
    [
      "When two components need the same value, move the state up.",
      "Give both what they need as props.",
      "<Controls onUp={() => setN(n + 1)} onDown={...} />",
    ],
  ],
  [
    "own-state-each",
    "Each has its own",
    "medium",
    ["components", "state"],
    'Write a `Counter` component with its own state that shows `<span class="c">0</span>` and a `<button class="b">+</button>`. Show three Counters in App; clicking one must not change the others.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Three counters", [], [{ selector: ".c", count: 3 }]),
      scenario("First goes up", [click(".b:first-of-type")], [{ selector: ".c", text: "1" }]),
    ],
    "Each has its own",
    [
      "State inside a component belongs to each copy.",
      "useState inside Counter.",
      "function Counter() { const [n, setN] = useState(0); … }",
    ],
  ],
  [
    "todo-item-prop",
    "A TodoItem",
    "medium",
    ["components", "props"],
    'Write `TodoItem({ text, done })` that renders `<li class="todo">` with the text, and the extra class `done` when done is true. In App render items from `TODOS`.',
    'import { useState } from "react";\n\nconst TODOS = [\n  { text: "Read", done: false },\n  { text: "Code", done: true },\n  { text: "Rest", done: false },\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Three items",
        [],
        [
          { selector: ".todo", count: 3 },
          { selector: ".todo", text: "Read" },
        ],
      ),
      scenario("One is done", [], [{ selector: ".todo.done", count: 1 }]),
    ],
    "A TodoItem",
    [
      "A prop can be a boolean.",
      "Build the class name from it.",
      "className={done ? 'todo done' : 'todo'}",
    ],
  ],
  [
    "accordion-each",
    "Independent accordions",
    "hard",
    ["components", "state"],
    'Write `Panel({ title, children })` that shows a `<button class="head">{title}</button>` and, only while open, a `<div class="body">{children}</div>`. It starts closed; clicking the head opens or closes it. Render two Panels (`One`, `Two`) that work independently.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "All closed",
        [],
        [
          { selector: ".body", exists: false },
          { selector: ".head", count: 2 },
        ],
      ),
      scenario("Open the first", [click(".head:first-of-type")], [{ selector: ".body", count: 1 }]),
    ],
    "Independent accordions",
    [
      "Each Panel owns its open flag.",
      "Show the body only when open.",
      '{open && <div className="body">{children}</div>}',
    ],
  ],
  [
    "effect-sync",
    "Run after change",
    "hard",
    ["hooks"],
    'Show `<input id="t">` and `<p id="len">Length: 0</p>`. Use `useEffect` so that whenever the text changes, a second piece of state `len` is set to its length and shown in `len`. (In a real app you wouldn\'t need an effect for this: here you practise the dependency list.)',
    'import { useState, useEffect } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Starts at 0", [], [{ selector: "#len", text: "Length: 0" }]),
      scenario("Type four", [type("#t", "abcd")], [{ selector: "#len", text: "Length: 4" }]),
    ],
    "Length kept in sync by an effect",
    [
      "An effect runs after the render.",
      "The second argument lists what it depends on.",
      "useEffect(() => { setLen(text.length) }, [text])",
    ],
  ],
  [
    "ref-counter",
    "A count without re-rendering",
    "hard",
    ["hooks"],
    'Use a ref, not state, to count clicks on `<button id="hit">Hit</button>`. A second button `<button id="show">Show</button>` writes the current ref value into `<p id="out">` (state). Hitting alone changes nothing on screen.',
    'import { useState, useRef } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Nothing shown at first", [], [{ selector: "#out", text: "" }]),
      scenario(
        "Hit three times then show",
        [...times(3, "#hit"), click("#show")],
        [{ selector: "#out", text: "3" }],
      ),
    ],
    "A ref that counts silently",
    [
      "useRef gives a box whose .current survives renders.",
      "Changing it doesn't re-render.",
      "const hits = useRef(0); hits.current += 1;",
    ],
  ],
  [
    "reducer-counter",
    "A reducer",
    "hard",
    ["hooks"],
    'Use `useReducer` for a counter with actions `inc`, `dec` and `reset`. Show `<p id="n">0</p>` and buttons `<button id="inc">`, `<button id="dec">`, `<button id="reset">`.',
    'import { useState, useReducer } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Starts at 0", [], [{ selector: "#n", text: "0" }]),
      scenario("Up twice", [...times(2, "#inc")], [{ selector: "#n", text: "2" }]),
    ],
    "A counter driven by a reducer",
    [
      "A reducer takes the old state and an action.",
      "It returns the new state.",
      "const [n, dispatch] = useReducer(reducer, 0)",
    ],
  ],
  [
    "memo-total",
    "Remember a result",
    "hard",
    ["hooks"],
    'Use `useMemo` to work out the sum of `NUMBERS` that are above a limit. Show `<input id="min" type="number">` (starts at 5) and `<p id="sum">`. The paragraph shows the sum of the numbers strictly greater than the limit: for 5 that is 6+7+8+9+10 = 40.',
    'import { useState, useMemo } from "react";\n\nconst NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Above 5", [], [{ selector: "#sum", text: "40" }]),
      scenario("Above 8", [type("#min", "8")], [{ selector: "#sum", text: "19" }]),
    ],
    "A remembered sum",
    [
      "useMemo takes a function and a list of dependencies.",
      "Filter above the limit, then add.",
      "useMemo(() => ..., [min])",
    ],
  ],
  [
    "custom-hook",
    "Your own hook",
    "hard",
    ["hooks"],
    'A custom hook `useToggle` is given. Use it twice in App for two independent switches: `<button id="a">` and `<button id="b">`, each saying `Off` or `On`. Clicking one must not change the other.',
    'import { useState } from "react";\n\nfunction useToggle() {\n  const [on, setOn] = useState(false);\n  return [on, () => setOn(!on)];\n}\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Both Off",
        [],
        [
          { selector: "#a", text: "Off" },
          { selector: "#b", text: "Off" },
        ],
      ),
      scenario(
        "A on",
        [click("#a")],
        [
          { selector: "#a", text: "On" },
          { selector: "#b", text: "Off" },
        ],
      ),
    ],
    "Two switches from one hook",
    [
      "Each call to the hook has its own state.",
      "A hook returns whatever you design.",
      "const [a, toggleA] = useToggle();",
    ],
  ],
  [
    "context-theme",
    "Theme from context",
    "hard",
    ["hooks", "context"],
    'A `ThemeContext` is given. Wrap the app in its Provider with the value `"light"` kept in state, show `<p id="theme">` with the current theme read in a child component `Label` with `useContext`, and a button `<button id="flip">Flip</button>` that switches between `light` and `dark`.',
    'import { useState, useContext, createContext } from "react";\n\nconst ThemeContext = createContext("light");\n\nfunction Label() {\n  const theme = useContext(ThemeContext);\n  return <p id="theme">{theme}</p>;\n}\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Starts light", [], [{ selector: "#theme", text: "light" }]),
      scenario("Flip", [click("#flip")], [{ selector: "#theme", text: "dark" }]),
    ],
    "A theme shared through context",
    [
      "A Provider makes a value available to everything inside.",
      "The child reads it with useContext.",
      "<ThemeContext.Provider value={theme}>",
    ],
  ],
  [
    "uncontrolled-ref",
    "Read it when you need it",
    "hard",
    ["hooks", "forms"],
    'Use an uncontrolled input with a ref. Show `<input id="name">`, `<button id="read">Read</button>` and `<p id="out">`. Clicking the button copies the input\'s current text into the paragraph. Typing alone changes nothing.',
    'import { useState, useRef } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Empty at first", [], [{ selector: "#out", text: "" }]),
      scenario(
        "Read after typing",
        [type("#name", "Asha"), click("#read")],
        [{ selector: "#out", text: "Asha" }],
      ),
    ],
    "An input read through a ref",
    [
      "A ref points at the real element.",
      "Read .current.value only when needed.",
      "inputRef.current.value",
    ],
  ],
  [
    "object-list-state",
    "Edit one item",
    "hard",
    ["state", "lists"],
    'Show `PEOPLE` as `<li>` items in `<ul id="list">`, each like `Asha: 0`, with a button `<button class="up">+1</button>` that adds one to that person\'s score only.',
    'import { useState } from "react";\n\nconst PEOPLE = [\n  { name: "Asha", score: 0 },\n  { name: "Ravi", score: 0 },\n  { name: "Meena", score: 0 },\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Starts",
        [],
        [
          { selector: "#list li", count: 3 },
          { selector: "#list li", includes: "Asha: 0" },
        ],
      ),
      scenario(
        "Add to Ravi",
        [click("#list li:nth-child(2) .up")],
        [{ selector: "#list li:nth-child(2)", includes: "Ravi: 1" }],
      ),
    ],
    "Edit one item",
    [
      "map can build a changed copy of one item.",
      "Spread the person and override the score.",
      "{ ...p, score: p.score + 1 }",
    ],
  ],
  [
    "ttt-turns",
    "Take turns",
    "medium",
    ["state", "games"],
    'Build the board of a noughts-and-crosses game: nine `<button class="cell">` in `<div id="board">` and `<p id="turn">Next: X</p>`. Clicking an empty cell writes the player\'s mark in it (X first, then O, and so on) and updates `turn`. Clicking a cell that is taken changes nothing.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Nine cells",
        [],
        [
          { selector: "#board .cell", count: 9 },
          { selector: "#turn", text: "Next: X" },
        ],
      ),
      scenario(
        "X plays first",
        [click("#board button:nth-child(1)")],
        [
          { selector: "#board button:nth-child(1)", text: "X" },
          { selector: "#turn", text: "Next: O" },
        ],
      ),
    ],
    "Take turns",
    [
      "A board is an array of nine strings.",
      "Copy the array, change one cell, set it.",
      "next[i] = xTurn ? 'X' : 'O'; setCells(next);",
    ],
  ],
  [
    "ttt-winner",
    "Who won",
    "hard",
    ["state", "games"],
    'Build noughts-and-crosses with a winner. `LINES` lists the eight winning rows. Nine `<button class="cell">` in `<div id="board">`, `<p id="winner">` empty until someone has three in a row, then `Winner: X` (or `O`). After a win the board is frozen.',
    'import { useState } from "react";\n\nconst LINES = [\n  [0, 1, 2],\n  [3, 4, 5],\n  [6, 7, 8],\n  [0, 3, 6],\n  [1, 4, 7],\n  [2, 5, 8],\n  [0, 4, 8],\n  [2, 4, 6],\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("No winner yet", [], [{ selector: "#winner", text: "" }]),
      scenario(
        "X takes the top row",
        [
          click("#board button:nth-child(1)"),
          click("#board button:nth-child(4)"),
          click("#board button:nth-child(2)"),
          click("#board button:nth-child(5)"),
          click("#board button:nth-child(3)"),
        ],
        [{ selector: "#winner", text: "Winner: X" }],
      ),
    ],
    "Who won",
    [
      "The winner is worked out from the cells each render.",
      "Ignore clicks once there is a winner.",
      "if (cells[i] || winner) return;",
    ],
  ],
  [
    "mini-quiz",
    "A two-question quiz",
    "hard",
    ["state", "games"],
    'Use `QUESTIONS` to run a quiz. Show `<h2 id="q">` with the current question and its options as `<button class="opt">` in `<div id="opts">`. Clicking an option shows `<p id="result">` as `Correct!` or `Wrong`; later clicks on the same question are ignored. After answering, a `<button id="next">Next</button>` appears. On the last question Next shows `<p id="score">Score: 1 of 2</p>` (with your real score) and hides the question.',
    'import { useState } from "react";\n\nconst QUESTIONS = [\n  { q: "What is 2 + 2?", options: ["3", "4", "5"], answer: 1 },\n  { q: "Capital of India?", options: ["Delhi", "Pune"], answer: 0 },\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "First question",
        [],
        [
          { selector: "#q", text: "What is 2 + 2?" },
          { selector: "#opts .opt", count: 3 },
          { selector: "#next", exists: false },
        ],
      ),
      scenario(
        "Right answer",
        [click("#opts button:nth-child(2)")],
        [
          { selector: "#result", text: "Correct!" },
          { selector: "#next", exists: true },
        ],
      ),
    ],
    "A two-question quiz",
    [
      "Keep the picked answer in state; null means not answered.",
      "Ignore a pick if it is already set.",
      "if (picked !== null) return;",
    ],
  ],
  [
    "rock-paper",
    "Rock, paper, scissors",
    "medium",
    ["state", "games"],
    'The computer always plays `COMPUTER` (given). Show buttons `<button id="rock">Rock</button>`, `<button id="paper">Paper</button>`, `<button id="scissors">Scissors</button>` and `<p id="result">`. After a click show `You win`, `You lose` or `Draw`. Paper beats rock, rock beats scissors, scissors beat paper. Before any click it is empty.',
    'import { useState } from "react";\n\nconst COMPUTER = "Rock";\nconst BEATS = { Rock: "Scissors", Paper: "Rock", Scissors: "Paper" };\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Empty at first", [], [{ selector: "#result", text: "" }]),
      scenario("Rock is a draw", [click("#rock")], [{ selector: "#result", text: "Draw" }]),
    ],
    "Rock, paper, scissors",
    [
      "A small object can say what beats what.",
      "BEATS[mine] is what mine defeats.",
      "BEATS[mine] === COMPUTER",
    ],
  ],
  [
    "wizard-steps",
    "Three steps",
    "medium",
    ["state", "events"],
    'Build a three-step wizard. `<h2 id="step">Step 1 of 3</h2>`, `<button id="back">Back</button>` (disabled on step 1) and `<button id="next">Next</button>`. On step 3 Next says `Finish`, and clicking it shows `<p id="done">All done!</p>`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Step one",
        [],
        [
          { selector: "#step", text: "Step 1 of 3" },
          { selector: "#back", disabled: true },
          { selector: "#next", text: "Next" },
        ],
      ),
      scenario(
        "Step two",
        [click("#next")],
        [
          { selector: "#step", text: "Step 2 of 3" },
          { selector: "#back", disabled: false },
        ],
      ),
    ],
    "Three steps",
    [
      "The step is a number in state.",
      "The last Next does something different.",
      'step === 3 ? "Finish" : "Next"',
    ],
  ],
  [
    "flash-cards",
    "Flash cards",
    "medium",
    ["state", "events"],
    'Use `CARDS` to show one card at a time in `<p id="card">`: first its question. `<button id="flip">Flip</button>` toggles between the question and the answer; `<button id="next">Next</button>` goes to the next card (showing its question) and wraps to the first after the last.',
    'import { useState } from "react";\n\nconst CARDS = [\n  { q: "HTML stands for?", a: "HyperText Markup Language" },\n  { q: "CSS is for?", a: "Styling pages" },\n  { q: "JS runs where?", a: "In the browser and on servers" },\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("First question", [], [{ selector: "#card", text: "HTML stands for?" }]),
      scenario(
        "Flip shows the answer",
        [click("#flip")],
        [{ selector: "#card", text: "HyperText Markup Language" }],
      ),
    ],
    "Flash cards",
    [
      "Two state values: which card, and which side.",
      "Reset the side when you move on.",
      "setI((i + 1) % CARDS.length); setShowAnswer(false);",
    ],
  ],
  [
    "poll-votes",
    "A poll",
    "medium",
    ["state", "lists"],
    'Show each of `OPTIONS` as `<div class="opt">` holding `<button class="vote">` with its name and `<span class="count">0</span>`. Voting adds one to that option only. Show `<p id="total">0 votes</p>` (`1 vote` for one).',
    'import { useState } from "react";\n\nconst OPTIONS = ["Python", "JS", "Go"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Three options",
        [],
        [
          { selector: ".opt", count: 3 },
          { selector: "#total", text: "0 votes" },
        ],
      ),
      scenario(
        "Vote for JS twice",
        [...times(2, ".opt:nth-child(2) .vote")],
        [
          { selector: ".opt:nth-child(2) .count", text: "2" },
          { selector: "#total", text: "2 votes" },
        ],
      ),
    ],
    "A poll",
    [
      "Keep one array of numbers in state.",
      "map builds the changed copy.",
      "votes.map((v, j) => (j === i ? v + 1 : v))",
    ],
  ],
  [
    "attendance",
    "Mark present",
    "medium",
    ["state", "forms"],
    'Show each of `STUDENTS` as an `<li>` with a checkbox in `<ul id="list">` and `<p id="present">Present: 0 of 4</p>`. Ticking a box counts that student as present.',
    'import { useState } from "react";\n\nconst STUDENTS = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Nobody present",
        [],
        [
          { selector: "#list li", count: 4 },
          { selector: "#present", text: "Present: 0 of 4" },
        ],
      ),
      scenario(
        "Tick two",
        [click("#list li:nth-child(2) input"), click("#list li:nth-child(4) input")],
        [
          { selector: "#present", text: "Present: 2 of 4" },
          { selector: "#list li:nth-child(2) input", checked: true },
        ],
      ),
    ],
    "Mark present",
    [
      "Keep a list of who is present.",
      "A box is checked when its name is in the list.",
      "checked={present.includes(name)}",
    ],
  ],
  [
    "pin-notes",
    "Pin a note",
    "hard",
    ["state", "lists"],
    'Show `<input id="note">`, `<button id="add">Add</button>` and `<ul id="list">`. Each note is an `<li>` with `<span class="t">` for its text and `<button class="pin">Pin</button>`. Pinning moves the note to the top and gives the li the class `pinned`; pinning again unpins it. Unpinned notes stay in the order they were added. Blank notes are ignored.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Two notes in order",
        [type("#note", "a"), click("#add"), type("#note", "b"), click("#add")],
        [
          { selector: "#list li", count: 2 },
          { selector: "#list li:first-child .t", text: "a" },
        ],
      ),
      scenario(
        "Pin the second",
        [
          type("#note", "a"),
          click("#add"),
          type("#note", "b"),
          click("#add"),
          click("#list li:last-child .pin"),
        ],
        [
          { selector: "#list li:first-child .t", text: "b" },
          { selector: "#list li:first-child", hasClass: "pinned" },
        ],
      ),
    ],
    "Pin a note",
    [
      "Keep the order of adding; only reorder for display.",
      "Show pinned ones first, then the rest.",
      "[...notes.filter(pinned), ...notes.filter(not pinned)]",
    ],
  ],
  [
    "colour-mixer",
    "Mix a colour",
    "easy",
    ["state", "forms"],
    'Show three sliders `<input id="r" type="range" min="0" max="255">`, `#g` and `#b`, all starting at 0, and `<p id="rgb">rgb(0, 0, 0)</p>` that shows their current values in that format.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("All zero", [], [{ selector: "#rgb", text: "rgb(0, 0, 0)" }]),
      scenario("Red up", [type("#r", "200")], [{ selector: "#rgb", text: "rgb(200, 0, 0)" }]),
    ],
    "Mix a colour",
    ["Three numbers, three states.", "Build the text while rendering.", "rgb({r}, {g}, {b})"],
  ],
  [
    "open-modal",
    "A modal",
    "medium",
    ["state", "conditional"],
    'Show `<button id="open">Open</button>`. Clicking it shows `<div id="modal">` with `<p>Hello!</p>` and `<button id="close">Close</button>`. Close hides it again. The modal is not in the page while closed.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Closed at first", [], [{ selector: "#modal", exists: false }]),
      scenario("Open it", [click("#open")], [{ selector: "#modal p", text: "Hello!" }]),
    ],
    "A modal",
    [
      "Render the modal only when open is true.",
      "&& shows the right side only if the left is true.",
      '{open && <div id="modal">…</div>}',
    ],
  ],
  [
    "limit-warning",
    "A text limit",
    "hard",
    ["forms", "state"],
    'Show `<textarea id="t">` and `<p id="left">20 left</p>`. The text can be at most 20 characters (longer text is cut to 20). When 5 or fewer are left the paragraph also has the class `warn`.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("20 left", [], [{ selector: "#left", text: "20 left" }]),
      scenario(
        "Four left",
        [type("#t", "sixteen letters!!")],
        [
          { selector: "#left", text: "3 left" },
          { selector: "#left", hasClass: "warn" },
        ],
      ),
    ],
    "A text limit",
    [
      "slice(0, 20) keeps the first 20 characters.",
      "The class comes from the number left.",
      "className={left <= 5 ? 'warn' : ''}",
    ],
  ],
  [
    "todo-filter",
    "All, done or open",
    "hard",
    ["state", "lists"],
    'Show `TODOS` as `<li>` items in `<ul id="list">` and three buttons `<button id="all">`, `<button id="done">`, `<button id="open">` that filter the list: all, only done, only not done. The chosen button has the class `on`. It starts on All.',
    'import { useState } from "react";\n\nconst TODOS = [\n  { text: "Read", done: false },\n  { text: "Code", done: true },\n  { text: "Rest", done: false },\n  { text: "Test", done: true },\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "All four",
        [],
        [
          { selector: "#list li", count: 4 },
          { selector: "#all", hasClass: "on" },
        ],
      ),
      scenario(
        "Only done",
        [click("#done")],
        [
          { selector: "#list li", count: 2 },
          { selector: "#list li", text: "Code" },
        ],
      ),
    ],
    "All, done or open",
    [
      "Store the filter, not a filtered list.",
      "Filter while rendering.",
      "TODOS.filter((t) => ...)",
    ],
  ],
  [
    "cart-quantities",
    "Quantities and total",
    "hard",
    ["state", "lists"],
    'Show each of `PRODUCTS` as an `<li>` with `<button class="minus">-</button>`, `<span class="qty">0</span>` and `<button class="plus">+</button>`, and `<p id="total">Total: 0</p>`. The total is the sum of price × quantity. A quantity never goes below 0.',
    'import { useState } from "react";\n\nconst PRODUCTS = [\n  { name: "Pen", price: 10 },\n  { name: "Book", price: 50 },\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Starts empty",
        [],
        [
          { selector: "#list li", count: 2 },
          { selector: "#total", text: "Total: 0" },
        ],
      ),
      scenario(
        "Two pens",
        [...times(2, "#list li:nth-child(1) .plus")],
        [
          { selector: "#list li:nth-child(1) .qty", text: "2" },
          { selector: "#total", text: "Total: 20" },
        ],
      ),
    ],
    "Quantities and total",
    [
      "Quantities are state; the total is worked out.",
      "Math.max(0, …) stops it going negative.",
      "Math.max(0, q + by)",
    ],
  ],
  [
    "like-posts",
    "Like a post",
    "medium",
    ["state", "lists"],
    'Show each of `POSTS` as an `<li>` with its title and `<button class="like">`. The button says `Like 3` (with the post\'s likes) and after a click `Unlike 4`. A second click goes back. Each post is independent.',
    'import { useState } from "react";\n\nconst POSTS = [\n  { id: 1, title: "Exam tips", likes: 3 },\n  { id: 2, title: "Study plan", likes: 7 },\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Two posts",
        [],
        [
          { selector: "#list li", count: 2 },
          { selector: "#list li:nth-child(1) .like", text: "Like 3" },
        ],
      ),
      scenario(
        "Like the first",
        [click("#list li:nth-child(1) .like")],
        [
          { selector: "#list li:nth-child(1) .like", text: "Unlike 4" },
          { selector: "#list li:nth-child(2) .like", text: "Like 7" },
        ],
      ),
    ],
    "Like a post",
    [
      "Remember which posts are liked.",
      "The count is the base plus one if liked.",
      "p.likes + (on ? 1 : 0)",
    ],
  ],
  [
    "palindrome",
    "Palindrome or not",
    "medium",
    ["state", "derived"],
    'Show `<input id="w">`, `<p id="rev">` and `<p id="pal">`. `rev` shows the word backwards. `pal` says `Palindrome` when the word reads the same backwards (ignoring upper and lower case), `Not a palindrome` otherwise, and nothing for an empty box.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Empty",
        [],
        [
          { selector: "#rev", text: "" },
          { selector: "#pal", text: "" },
        ],
      ),
      scenario(
        "Level",
        [type("#w", "Level")],
        [
          { selector: "#rev", text: "leveL" },
          { selector: "#pal", text: "Palindrome" },
        ],
      ),
    ],
    "Palindrome or not",
    ["split, reverse, join.", "Compare lower-case versions.", 'w.split("").reverse().join("")'],
  ],
  [
    "vowel-count",
    "Count the vowels",
    "easy",
    ["state", "derived"],
    'Show `<input id="w">` and `<p id="n">Vowels: 0</p>`. The paragraph counts the vowels `a e i o u` in the text, ignoring case.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Starts at 0", [], [{ selector: "#n", text: "Vowels: 0" }]),
      scenario("Education", [type("#w", "Education")], [{ selector: "#n", text: "Vowels: 5" }]),
    ],
    "Count the vowels",
    ["Count with filter and length.", "Lower-case the text first.", '"aeiou".includes(ch)'],
  ],
  [
    "fizzbuzz-list",
    "FizzBuzz",
    "easy",
    ["lists", "conditional"],
    'Show the numbers 1 to 15 as `<li>` items in `<ul id="list">`, but write `Fizz` for multiples of 3, `Buzz` for multiples of 5 and `FizzBuzz` for multiples of both.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Fifteen items",
        [],
        [
          { selector: "#list li", count: 15 },
          { selector: "#list li:nth-child(3)", text: "Fizz" },
        ],
      ),
      scenario("Buzz", [], [{ selector: "#list li:nth-child(5)", text: "Buzz" }]),
    ],
    "FizzBuzz",
    [
      "Check the combined case first.",
      "Array.from({ length: 15 }, …) makes 1 to 15.",
      "n % 15 === 0 ? 'FizzBuzz' : ...",
    ],
  ],
  [
    "times-table",
    "A times table",
    "medium",
    ["lists", "forms"],
    'Show `<input id="n" type="number">` starting at 2 and `<ul id="rows">` with ten items like `2 x 1 = 2`, up to `2 x 10 = 20`. Change the number and the rows change. With an empty box show no rows.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Table of 2",
        [],
        [
          { selector: "#rows li", count: 10 },
          { selector: "#rows li", text: "2 x 1 = 2" },
        ],
      ),
      scenario(
        "Table of 7",
        [type("#n", "7")],
        [{ selector: "#rows li:last-child", text: "7 x 10 = 70" }],
      ),
    ],
    "A times table",
    ["Keep the input's text in state.", "Build the rows while rendering.", "Number(n) * i"],
  ],
  [
    "average-marks",
    "Average mark",
    "medium",
    ["state", "derived"],
    'Show `<input id="m" type="number">`, `<button id="add">Add</button>`, `<ul id="list">` of marks added, and `<p id="avg">`. With no marks it says `No marks`, otherwise `Average 80.0` (one decimal). A blank box adds nothing.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("No marks", [], [{ selector: "#avg", text: "No marks" }]),
      scenario(
        "Two marks",
        [type("#m", "70"), click("#add"), type("#m", "90"), click("#add")],
        [
          { selector: "#list li", count: 2 },
          { selector: "#avg", text: "Average 80.0" },
        ],
      ),
    ],
    "Average mark",
    [
      "Average = sum divided by count.",
      "Handle the empty list separately.",
      "marks.length === 0 ? 'No marks' : ...",
    ],
  ],
  [
    "tip-buttons",
    "A tip",
    "medium",
    ["state", "derived"],
    'Show `<input id="bill" type="number">`, three buttons `<button id="t10">10%</button>`, `<button id="t15">15%</button>`, `<button id="t20">20%</button>` and `<p id="total">Total: 0.00</p>`. 10% is chosen at first; the chosen button has the class `on`. The total is the bill plus the tip, to two decimals.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Starts at 10%",
        [],
        [
          { selector: "#t10", hasClass: "on" },
          { selector: "#total", text: "Total: 0.00" },
        ],
      ),
      scenario(
        "A 200 bill",
        [type("#bill", "200")],
        [{ selector: "#total", text: "Total: 220.00" }],
      ),
    ],
    "A tip",
    [
      "Keep the chosen percentage in state.",
      "bill × (1 + tip / 100).",
      "Number(bill) * (1 + tip / 100)",
    ],
  ],
  [
    "unit-toggle",
    "Celsius or Fahrenheit",
    "medium",
    ["state", "derived"],
    'Show `<p id="temp">100°C</p>` and `<button id="unit">Show °F</button>`. Clicking changes the paragraph to `212°F` and the button to `Show °C`; clicking again goes back. (F = C × 9 / 5 + 32.)',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Starts in Celsius",
        [],
        [
          { selector: "#temp", text: "100°C" },
          { selector: "#unit", text: "Show °F" },
        ],
      ),
      scenario(
        "Fahrenheit",
        [click("#unit")],
        [
          { selector: "#temp", text: "212°F" },
          { selector: "#unit", text: "Show °C" },
        ],
      ),
    ],
    "Celsius or Fahrenheit",
    ["Keep one fixed value and one flag.", "Convert while rendering.", "(c * 9) / 5 + 32"],
  ],
  [
    "chips-filter",
    "Filter chips",
    "hard",
    ["state", "lists"],
    'Show `ITEMS` as `<li>` in `<ul id="list">` and three chips `<button id="fruit">`, `<button id="veg">`, `<button id="grain">`. Clicking a chip turns it on or off (class `on`). The list shows items whose kind is switched on. With no chip on, it shows everything.',
    'import { useState } from "react";\n\nconst ITEMS = [\n  { name: "Mango", kind: "fruit" },\n  { name: "Okra", kind: "veg" },\n  { name: "Guava", kind: "fruit" },\n  { name: "Rice", kind: "grain" },\n];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("All four", [], [{ selector: "#list li", count: 4 }]),
      scenario(
        "Fruit only",
        [click("#fruit")],
        [
          { selector: "#list li", count: 2 },
          { selector: "#fruit", hasClass: "on" },
        ],
      ),
    ],
    "Filter chips",
    [
      "Keep the list of switched-on kinds.",
      "No chips on means show all.",
      "on.length === 0 ? ITEMS : ITEMS.filter(...)",
    ],
  ],
  [
    "rating-average",
    "Average rating",
    "medium",
    ["state", "derived"],
    'Show five buttons `<button class="r">` numbered 1 to 5 in `<div id="stars">`. Each click records that rating. Show `<p id="avg">` as `No ratings`, or `Average 4.0 (2 ratings)` with one decimal (`1 rating` for one).',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "No ratings",
        [],
        [
          { selector: "#avg", text: "No ratings" },
          { selector: "#stars .r", count: 5 },
        ],
      ),
      scenario(
        "One rating",
        [click("#stars button:nth-child(4)")],
        [{ selector: "#avg", text: "Average 4.0 (1 rating)" }],
      ),
    ],
    "Average rating",
    [
      "Keep every rating in an array.",
      "The average is worked out while rendering.",
      "ratings.reduce((a, b) => a + b, 0) / ratings.length",
    ],
  ],
  [
    "inline-edit",
    "Edit in place",
    "hard",
    ["state", "lists"],
    'Show `TASKS` as `<li>` items in `<ul id="list">`. Each has `<span class="t">` with its text and `<button class="edit">Edit</button>`. Clicking Edit turns that item into `<input class="e">` (holding the text) and a `<button class="save">Save</button>`; typing changes the draft; Save writes it back (and trims it; an empty draft is ignored and keeps the old text).',
    'import { useState } from "react";\n\nconst TASKS = ["Read", "Code"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Two items",
        [],
        [
          { selector: "#list li", count: 2 },
          { selector: "#list li:first-child .t", text: "Read" },
        ],
      ),
      scenario(
        "Edit shows an input",
        [click("#list li:first-child .edit")],
        [
          { selector: ".e", count: 1 },
          { selector: ".e", value: "Read" },
          { selector: "#list li:first-child .t", exists: false },
        ],
      ),
    ],
    "Edit in place",
    [
      "Keep which item is edited, and the draft.",
      "Show an input for the edited one only.",
      "editing === i ? <input /> : <span />",
    ],
  ],
  [
    "undo-last",
    "Undo",
    "medium",
    ["state", "lists"],
    'Show `<input id="w">`, `<button id="add">Add</button>`, `<ul id="list">` and `<button id="undo">Undo</button>`. Add appends the text (ignore blank text) and clears the box. Undo removes the most recently added item; it is disabled when the list is empty.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Undo starts disabled", [], [{ selector: "#undo", disabled: true }]),
      scenario(
        "Add two, undo one",
        [type("#w", "a"), click("#add"), type("#w", "b"), click("#add"), click("#undo")],
        [
          { selector: "#list li", count: 1 },
          { selector: "#list li", text: "a" },
          { selector: "#undo", disabled: false },
        ],
      ),
    ],
    "Undo",
    [
      "slice(0, -1) is the array without its last item.",
      "Disable when empty.",
      "setItems(items.slice(0, -1))",
    ],
  ],
  [
    "move-lists",
    "Shop and cart",
    "hard",
    ["state", "lists"],
    'Show `GOODS` in `<ul id="shop">` and an empty `<ul id="cart">` with `<p id="n">Cart: 0</p>`. Clicking an item in the shop moves it to the cart; clicking one in the cart sends it back. The shop keeps the original order.',
    'import { useState } from "react";\n\nconst GOODS = ["Pen", "Book", "Bag"];\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario(
        "Three in the shop",
        [],
        [
          { selector: "#shop li", count: 3 },
          { selector: "#cart li", count: 0 },
          { selector: "#n", text: "Cart: 0" },
        ],
      ),
      scenario(
        "Move one",
        [click("#shop li:first-child")],
        [
          { selector: "#shop li", count: 2 },
          { selector: "#cart li", text: "Pen" },
          { selector: "#n", text: "Cart: 1" },
        ],
      ),
    ],
    "Shop and cart",
    [
      "One list (the cart) is enough.",
      "The shop is everything not in the cart.",
      "GOODS.filter((g) => !cart.includes(g))",
    ],
  ],
  [
    "login-check",
    "Log in",
    "hard",
    ["forms", "validation"],
    'Show `<form id="f">` with `<input id="user">`, `<input id="pw" type="password">` and a submit button, and `<p id="msg">`. On submit: if either box is empty show `Enter both fields`; if the user is `asha` and the password `wit123` show `Welcome, asha!`; otherwise `Wrong username or password`. Before any submit the message is empty.',
    'import { useState } from "react";\n\nexport default function App() {\n  return <main>{/* Your app goes here */}</main>;\n}\n',
    [
      scenario("Nothing at first", [], [{ selector: "#msg", text: "" }]),
      scenario(
        "Right login",
        [type("#user", "asha"), type("#pw", "wit123"), { submit: "#f" }],
        [{ selector: "#msg", text: "Welcome, asha!" }],
      ),
    ],
    "Log in",
    [
      "Decide inside the submit handler.",
      "Check empty fields first.",
      "e.preventDefault(); if (!user || !pw) …",
    ],
  ],
]);
