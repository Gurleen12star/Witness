import type { Check, TaskPrivate } from "@witness/shared";
import { scenario } from "../helpers.js";
import { pageSecret, practiceId } from "./build.js";
import { app } from "./react.js";
import { FAQ, FRUITS, NAMES, NUMBERS } from "./react-2.js";

const click = (selector: string) => ({ click: selector });
const type = (selector: string, text: string) => ({ type: selector, text });
const times = (n: number, selector: string) => Array.from({ length: n }, () => click(selector));

/** A whole App.jsx: useState imported, any data, then the component. */
const code = (body: string, data = "") =>
  `import { useState } from "react";\n\n${data ? `${data}\n\n` : ""}export default function App() {\n${body}\n}\n`;

type Row = [hidden: Check[], solution: string, mistake: string];

const secrets: Record<string, Row> = {
  countdown: [
    [scenario("Never below 0", times(5, "button"), [{ selector: "#count", text: "0" }])],
    code(
      '  const [count, setCount] = useState(3);\n  return (\n    <main>\n      <p id="count">{count}</p>\n      <button onClick={() => setCount(count > 0 ? count - 1 : 0)}>-1</button>\n    </main>\n  );',
    ),
    "Letting it go to -1",
  ],
  "like-button": [
    [
      scenario("Two clicks undo it", times(2, "button"), [
        { selector: "button", text: "Like" },
        { selector: "#likes", text: "0 likes" },
      ]),
    ],
    code(
      '  const [liked, setLiked] = useState(false);\n  return (\n    <main>\n      <button onClick={() => setLiked(!liked)}>{liked ? "Liked" : "Like"}</button>\n      <p id="likes">{liked ? "1 like" : "0 likes"}</p>\n    </main>\n  );',
    ),
    "Adding one on every click, so it reaches 2 likes",
  ],
  "step-five": [
    [
      scenario(
        "Reset goes back to 0",
        [click("button:first-of-type"), click("button:last-of-type")],
        [{ selector: "#count", text: "0" }],
      ),
      scenario("It starts at 0", [], [{ selector: "#count", text: "0" }]),
    ],
    code(
      '  const [count, setCount] = useState(0);\n  return (\n    <main>\n      <p id="count">{count}</p>\n      <button onClick={() => setCount(count + 5)}>+5</button>\n      <button onClick={() => setCount(0)}>Reset</button>\n    </main>\n  );',
    ),
    "Making Reset reload the page",
  ],
  "dark-mode": [
    [
      scenario("Light at first", [], [{ selector: "button", text: "Dark mode" }]),
      scenario("Two clicks go back", times(2, "button"), [
        { selector: "main.dark", exists: false },
      ]),
    ],
    code(
      '  const [dark, setDark] = useState(false);\n  return (\n    <main className={dark ? "dark" : ""}>\n      <button onClick={() => setDark(!dark)}>{dark ? "Light mode" : "Dark mode"}</button>\n    </main>\n  );',
    ),
    "Changing document.body directly, which React doesn't know about",
  ],
  "live-hello": [
    [
      scenario(
        "Typing then clearing",
        [type("#name", "Ravi"), type("#name", "")],
        [{ selector: "#hello", text: "Hello, stranger!" }],
      ),
    ],
    code(
      '  const [name, setName] = useState("");\n  return (\n    <main>\n      <input id="name" value={name} onChange={(e) => setName(e.target.value)} />\n      <p id="hello">Hello, {name || "stranger"}!</p>\n    </main>\n  );',
    ),
    "Showing Hello, ! when the box is empty",
  ],
  shout: [
    [
      scenario(
        "Mixed case",
        [type("#words", "Hi Witty")],
        [
          { selector: "#shout", text: "HI WITTY" },
          { selector: "#words", value: "Hi Witty" },
        ],
      ),
    ],
    code(
      '  const [words, setWords] = useState("");\n  return (\n    <main>\n      <input id="words" value={words} onChange={(e) => setWords(e.target.value)} />\n      <p id="shout">{words.toUpperCase()}</p>\n    </main>\n  );',
    ),
    "Changing the input's own text to capitals",
  ],
  "pick-level": [
    [
      scenario(
        "Picking Intermediate",
        [{ select: "#level", value: "Intermediate" }],
        [
          { selector: "#chosen", text: "You chose Intermediate" },
          { selector: "#level option", count: 3 },
        ],
      ),
    ],
    code(
      '  const [level, setLevel] = useState("Beginner");\n  return (\n    <main>\n      <select id="level" value={level} onChange={(e) => setLevel(e.target.value)}>\n        <option>Beginner</option>\n        <option>Intermediate</option>\n        <option>Advanced</option>\n      </select>\n      <p id="chosen">You chose {level}</p>\n    </main>\n  );',
    ),
    "Starting the state empty, so it says You chose at first",
  ],
  "agree-first": [
    [
      scenario(
        "Unticking disables it again",
        [click("#agree"), click("#agree")],
        [
          { selector: "button", disabled: true },
          { selector: "#agree", checked: false },
        ],
      ),
    ],
    code(
      '  const [agree, setAgree] = useState(false);\n  return (\n    <main>\n      <label>\n        <input id="agree" type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I agree\n      </label>\n      <button disabled={!agree}>Continue</button>\n    </main>\n  );',
    ),
    'Reading e.target.value, which is always "on"',
  ],
  celsius: [
    [
      scenario("-40 is -40°F", [type("#c", "-40")], [{ selector: "#f", text: "-40°F" }]),
      scenario("10 is 50°F", [type("#c", "10")], [{ selector: "#f", text: "50°F" }]),
    ],
    code(
      '  const [c, setC] = useState("0");\n  return (\n    <main>\n      <input id="c" type="number" value={c} onChange={(e) => setC(e.target.value)} />\n      <p id="f">{(Number(c) * 9) / 5 + 32}°F</p>\n    </main>\n  );',
    ),
    "Adding 32 to text, which joins instead of adding",
  ],
  "word-counter": [
    [
      scenario("Spaces only", [type("#text", "   ")], [{ selector: "#words", text: "0 words" }]),
      scenario(
        "Extra spaces",
        [type("#text", " a  b ")],
        [{ selector: "#words", text: "2 words" }],
      ),
    ],
    code(
      '  const [text, setText] = useState("");\n  const words = text.trim() ? text.trim().split(/\\s+/).length : 0;\n  return (\n    <main>\n      <textarea id="text" value={text} onChange={(e) => setText(e.target.value)} />\n      <p id="words">{words} words</p>\n    </main>\n  );',
    ),
    'split(" "), which counts empty words between spaces',
  ],
  "only-even": [
    [
      scenario("Show all again", times(2, "button"), [
        { selector: "li", count: 10 },
        { selector: "button", text: "Only even" },
      ]),
      scenario(
        "The first even is 2",
        [click("button")],
        [{ selector: "li:first-child", text: "2" }],
      ),
    ],
    code(
      '  const [even, setEven] = useState(false);\n  const shown = even ? NUMBERS.filter((n) => n % 2 === 0) : NUMBERS;\n  return (\n    <main>\n      <button onClick={() => setEven(!even)}>{even ? "Show all" : "Only even"}</button>\n      <ul>\n        {shown.map((n) => (\n          <li key={n}>{n}</li>\n        ))}\n      </ul>\n    </main>\n  );',
      NUMBERS,
    ),
    "Filtering the list in state, so Show all can't bring them back",
  ],
  "empty-state": [
    [
      scenario(
        "Two tasks",
        [type("#task", "A"), click("button"), type("#task", "B"), click("button")],
        [
          { selector: "li", count: 2 },
          { selector: "li:last-child", text: "B" },
        ],
      ),
    ],
    code(
      '  const [task, setTask] = useState("");\n  const [tasks, setTasks] = useState([]);\n  return (\n    <main>\n      <input id="task" value={task} onChange={(e) => setTask(e.target.value)} />\n      <button onClick={() => { setTasks([...tasks, task]); setTask(""); }}>Add</button>\n      {tasks.length === 0 ? (\n        <p id="empty">Nothing to do</p>\n      ) : (\n        <ul>\n          {tasks.map((t, i) => (\n            <li key={i}>{t}</li>\n          ))}\n        </ul>\n      )}\n    </main>\n  );',
    ),
    "tasks.push(task), which changes the array without telling React",
  ],
  "remove-fruit": [
    [
      scenario(
        "Removing all",
        [
          click("li:first-child button"),
          click("li:first-child button"),
          click("li:first-child button"),
        ],
        [{ selector: "li", count: 0 }],
      ),
      scenario(
        "Removing the last",
        [click("li:last-child button")],
        [{ selector: "li:last-child span", text: "Banana" }],
      ),
    ],
    code(
      "  const [fruits, setFruits] = useState(FRUITS);\n  return (\n    <main>\n      <ul>\n        {fruits.map((fruit) => (\n          <li key={fruit}>\n            <span>{fruit}</span>\n            <button onClick={() => setFruits(fruits.filter((f) => f !== fruit))}>Remove</button>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );",
      FRUITS,
    ),
    "Using splice, which changes the array in place",
  ],
  "sort-names": [
    [
      scenario(
        "Second after sorting",
        [click("button")],
        [
          { selector: "li:nth-child(2)", text: "Asha" },
          { selector: "li", count: 4 },
        ],
      ),
    ],
    code(
      "  const [names, setNames] = useState(NAMES);\n  return (\n    <main>\n      <button onClick={() => setNames([...names].sort())}>Sort A–Z</button>\n      <ul>\n        {names.map((name) => (\n          <li key={name}>{name}</li>\n        ))}\n      </ul>\n    </main>\n  );",
      NAMES,
    ),
    "names.sort(), which sorts the same array so React sees no change",
  ],
  "one-open": [
    [
      scenario(
        "Opening another closes the first",
        [click("li:nth-child(1) button"), click("li:nth-child(3) button")],
        [
          { selector: ".answer", count: 1 },
          { selector: ".answer", text: "Yes, after each course." },
        ],
      ),
      scenario(
        "Clicking again closes it",
        [click("li:nth-child(1) button"), click("li:nth-child(1) button")],
        [{ selector: ".answer", count: 0 }],
      ),
    ],
    code(
      '  const [open, setOpen] = useState(null);\n  return (\n    <main>\n      <ul>\n        {FAQ.map((item, index) => (\n          <li key={item.q}>\n            <button onClick={() => setOpen(open === index ? null : index)}>{item.q}</button>\n            {open === index && <p className="answer">{item.a}</p>}\n          </li>\n        ))}\n      </ul>\n    </main>\n  );',
      FAQ,
    ),
    "A separate true/false for each question, so several stay open",
  ],
  stars: [
    [
      scenario(
        "Changing your mind",
        [click("button:nth-of-type(5)"), click("button:nth-of-type(2)")],
        [
          { selector: "#rating", text: "2 of 5" },
          { selector: "button.on", count: 2 },
        ],
      ),
    ],
    code(
      '  const [rating, setRating] = useState(0);\n  return (\n    <main>\n      {[1, 2, 3, 4, 5].map((n) => (\n        <button key={n} className={n <= rating ? "on" : ""} onClick={() => setRating(n)}>\n          ★\n        </button>\n      ))}\n      <p id="rating">{rating} of 5</p>\n    </main>\n  );',
    ),
    "Marking only the clicked star as on",
  ],
  quantity: [
    [
      scenario("Never above 5", times(7, "button:last-of-type"), [
        { selector: "#qty", text: "5" },
        { selector: "#total", text: "Total: ₹600" },
      ]),
      scenario("Never below 1", times(2, "button:first-of-type"), [
        { selector: "#qty", text: "1" },
      ]),
    ],
    code(
      '  const [qty, setQty] = useState(1);\n  return (\n    <main>\n      <button onClick={() => setQty(Math.max(1, qty - 1))}>-</button>\n      <span id="qty">{qty}</span>\n      <button onClick={() => setQty(Math.min(5, qty + 1))}>+</button>\n      <p id="total">Total: ₹{qty * 120}</p>\n    </main>\n  );',
    ),
    "Storing the total in state too, so it falls out of step",
  ],
  "password-strength": [
    [
      scenario("Six is ok", [type("#pw", "abcdef")], [{ selector: "#strength", text: "ok" }]),
      scenario("Five is weak", [type("#pw", "abcde")], [{ selector: "#strength", text: "weak" }]),
      scenario("Nine is ok", [type("#pw", "abcdefghi")], [{ selector: "#strength", text: "ok" }]),
    ],
    code(
      '  const [pw, setPw] = useState("");\n  const strength = pw.length < 6 ? "weak" : pw.length < 10 ? "ok" : "strong";\n  return (\n    <main>\n      <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} />\n      <p id="strength">{strength}</p>\n    </main>\n  );',
    ),
    "<= 6 for weak, so six characters is weak",
  ],
  "required-email": [
    [
      scenario(
        "Fixing the error",
        [{ submit: "form" }, type("#email", "a@b.in"), { submit: "form" }],
        [
          { selector: ".error", exists: false },
          { selector: "#ok", exists: true },
        ],
      ),
      scenario(
        "Nothing before submitting",
        [],
        [
          { selector: ".error", exists: false },
          { selector: "#ok", exists: false },
        ],
      ),
    ],
    code(
      '  const [email, setEmail] = useState("");\n  const [error, setError] = useState("");\n  const [done, setDone] = useState(false);\n  function submit(e) {\n    e.preventDefault();\n    if (!email) {\n      setError("Email is required");\n      setDone(false);\n    } else {\n      setError("");\n      setDone(true);\n    }\n  }\n  return (\n    <main>\n      <form onSubmit={submit}>\n        <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />\n        <button>Sign in</button>\n      </form>\n      {error && <p className="error">{error}</p>}\n      {done && <p id="ok">Signed in</p>}\n    </main>\n  );',
    ),
    "Forgetting e.preventDefault(), so the page reloads",
  ],
  tip: [
    [
      scenario("Nothing typed", [], [{ selector: "#total", text: "Total: 0" }]),
      scenario(
        "150 at 15%",
        [type("#bill", "150"), { select: "#tip", value: "15" }],
        [{ selector: "#total", text: "Total: 173" }],
      ),
    ],
    code(
      '  const [bill, setBill] = useState("0");\n  const [tip, setTip] = useState("10");\n  const total = Math.round(Number(bill) + (Number(bill) * Number(tip)) / 100);\n  return (\n    <main>\n      <input id="bill" type="number" value={bill} onChange={(e) => setBill(e.target.value)} />\n      <select id="tip" value={tip} onChange={(e) => setTip(e.target.value)}>\n        <option value="10">10</option>\n        <option value="15">15</option>\n        <option value="20">20</option>\n      </select>\n      <p id="total">Total: {total}</p>\n    </main>\n  );',
    ),
    "Adding the tip per cent itself instead of that share of the bill",
  ],
  guess: [
    [
      scenario(
        "Too high",
        [type("#guess", "9"), click("button")],
        [{ selector: "#result", text: "Too high" }],
      ),
      scenario(
        "Right",
        [type("#guess", "7"), click("button")],
        [{ selector: "#result", text: "Correct!" }],
      ),
    ],
    code(
      '  const [guess, setGuess] = useState("");\n  const [result, setResult] = useState("");\n  function check() {\n    const n = Number(guess);\n    setResult(n < 7 ? "Too low" : n > 7 ? "Too high" : "Correct!");\n  }\n  return (\n    <main>\n      <input id="guess" type="number" value={guess} onChange={(e) => setGuess(e.target.value)} />\n      <button onClick={check}>Check</button>\n      {result && <p id="result">{result}</p>}\n    </main>\n  );',
    ),
    'Comparing the text "10" with 7, which compares as text',
  ],
  "tweet-limit": [
    [
      scenario(
        "Over the limit",
        [type("#post", "x".repeat(51))],
        [
          { selector: "#left", text: "-1 left" },
          { selector: "button", disabled: true },
        ],
      ),
      scenario(
        "Exactly fifty",
        [type("#post", "y".repeat(50))],
        [
          { selector: "#left", text: "0 left" },
          { selector: "button", disabled: false },
        ],
      ),
    ],
    code(
      '  const [post, setPost] = useState("");\n  return (\n    <main>\n      <textarea id="post" value={post} onChange={(e) => setPost(e.target.value)} />\n      <p id="left">{50 - post.length} left</p>\n      <button disabled={post.length === 0 || post.length > 50}>Post</button>\n    </main>\n  );',
    ),
    "> 49, which blocks a post of exactly 50",
  ],
};

export const reactPractice2Private: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, [hidden, solution, mistake]]) => [
    practiceId("react", slug),
    pageSecret({ hidden, solution: app(solution), mistakes: [mistake] }),
  ]),
);
