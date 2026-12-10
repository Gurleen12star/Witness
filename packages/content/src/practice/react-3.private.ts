import type { Check, TaskPrivate } from "@witness/shared";
import { scenario } from "../helpers.js";
import { pageSecret, practiceId } from "./build.js";
import { app } from "./react.js";

const click = (selector: string) => ({ click: selector });
const type = (selector: string, text: string) => ({ type: selector, text });
const times = (n: number, selector: string) => Array.from({ length: n }, () => click(selector));

type Row = [hidden: Check[], solution: string, mistake: string];

const secrets: Record<string, Row> = {
  "toggle-switch": [
    [
      scenario(
        "Two clicks go back to Off",
        [...times(2, "#sw")],
        [{ selector: "#sw", text: "Off" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [on, setOn] = useState(false);\n  return (\n    <main>\n      <button id="sw" onClick={() => setOn(!on)}>{on ? "On" : "Off"}</button>\n    </main>\n  );\n}\n',
    "Keeping the flag in a plain variable, so the page never updates",
  ],
  "plus-minus": [
    [
      scenario("Minus goes below zero", [...times(2, "#dec")], [{ selector: "#n", text: "-2" }]),
      scenario(
        "Mixed clicks",
        [...times(3, "#inc"), click("#dec")],
        [{ selector: "#n", text: "2" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [n, setN] = useState(0);\n  return (\n    <main>\n      <p id="n">{n}</p>\n      <button id="inc" onClick={() => setN(n + 1)}>+</button>\n      <button id="dec" onClick={() => setN(n - 1)}>-</button>\n    </main>\n  );\n}\n',
    "Writing n++ on the state variable",
  ],
  "double-it": [
    [scenario("Four clicks make 16", [...times(4, "#go")], [{ selector: "#n", text: "16" }])],
    'import { useState } from "react";\n\nexport default function App() {\n  const [n, setN] = useState(1);\n  return (\n    <main>\n      <p id="n">{n}</p>\n      <button id="go" onClick={() => setN(n * 2)}>Double</button>\n    </main>\n  );\n}\n',
    "Adding 2 instead of doubling",
  ],
  "plus-three": [
    [scenario("Two clicks add 6", [...times(2, "#go")], [{ selector: "#n", text: "6" }])],
    'import { useState } from "react";\n\nexport default function App() {\n  const [n, setN] = useState(0);\n  const add3 = () => {\n    setN((v) => v + 1);\n    setN((v) => v + 1);\n    setN((v) => v + 1);\n  };\n  return (\n    <main>\n      <p id="n">{n}</p>\n      <button id="go" onClick={add3}>+3</button>\n    </main>\n  );\n}\n',
    "Calling setN(n + 1) three times, which only adds 1",
  ],
  "max-ten": [
    [
      scenario(
        "Nine clicks leave it enabled",
        [...times(9, "#inc")],
        [
          { selector: "#n", text: "9" },
          { selector: "#inc", disabled: false },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [n, setN] = useState(0);\n  return (\n    <main>\n      <p id="n">{n}</p>\n      <button id="inc" disabled={n >= 10} onClick={() => setN(n + 1)}>Add</button>\n    </main>\n  );\n}\n',
    "Hiding the button instead of disabling it",
  ],
  "stepper-limits": [
    [
      scenario(
        "It stops at 5",
        [...times(4, "#plus")],
        [
          { selector: "#qty", text: "5" },
          { selector: "#plus", disabled: true },
          { selector: "#minus", disabled: false },
        ],
      ),
      scenario(
        "Back to the start",
        [...times(3, "#plus"), ...times(3, "#minus")],
        [{ selector: "#qty", text: "1" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [qty, setQty] = useState(1);\n  return (\n    <main>\n      <button id="minus" disabled={qty <= 1} onClick={() => setQty(qty - 1)}>-</button>\n      <span id="qty">{qty}</span>\n      <button id="plus" disabled={qty >= 5} onClick={() => setQty(qty + 1)}>+</button>\n    </main>\n  );\n}\n',
    "Only checking the limit inside the handler, so the buttons never look disabled",
  ],
  "toggle-class": [
    [
      scenario(
        "Two clicks remove it",
        [...times(2, "#t")],
        [{ selector: "#box.active", exists: false }],
      ),
      scenario(
        "Three clicks add it again",
        [...times(3, "#t")],
        [{ selector: "#box", hasClass: "active" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [active, setActive] = useState(false);\n  return (\n    <main>\n      <div id="box" className={active ? "active" : ""}>Box</div>\n      <button id="t" onClick={() => setActive(!active)}>Toggle</button>\n    </main>\n  );\n}\n',
    "Writing class instead of className",
  ],
  "read-more": [
    [
      scenario(
        "Another click collapses",
        [...times(2, "#more")],
        [{ selector: "#text", text: "Witness teaches coding." }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [open, setOpen] = useState(false);\n  return (\n    <main>\n      <p id="text">{open ? "Witness teaches coding. Practise daily with Witty." : "Witness teaches coding."}</p>\n      <button id="more" onClick={() => setOpen(!open)}>{open ? "Read less" : "Read more"}</button>\n    </main>\n  );\n}\n',
    "Changing the text with document.getElementById",
  ],
  "hello-on-click": [
    [
      scenario(
        "Typing alone doesn't greet",
        [type("#name", "Ravi")],
        [{ selector: "#msg", text: "" }],
      ),
      scenario(
        "Typing again keeps the old greeting",
        [type("#name", "Ravi"), click("#go"), type("#name", "Meena")],
        [{ selector: "#msg", text: "Hello, Ravi!" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [name, setName] = useState("");\n  const [msg, setMsg] = useState("");\n  return (\n    <main>\n      <input id="name" value={name} onChange={(e) => setName(e.target.value)} />\n      <button id="go" onClick={() => setMsg("Hello, " + name + "!")}>Greet</button>\n      <p id="msg">{msg}</p>\n    </main>\n  );\n}\n',
    "Writing the greeting straight from the input, so it changes while typing",
  ],
  "colour-label": [
    [
      scenario(
        "The last click wins",
        [click("#red"), click("#blue")],
        [{ selector: "#pick", text: "Blue" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [pick, setPick] = useState("None");\n  return (\n    <main>\n      <button id="red" onClick={() => setPick("Red")}>Red</button>\n      <button id="green" onClick={() => setPick("Green")}>Green</button>\n      <button id="blue" onClick={() => setPick("Blue")}>Blue</button>\n      <p id="pick">{pick}</p>\n    </main>\n  );\n}\n',
    "Making three separate states",
  ],
  "object-state": [
    [
      scenario(
        "The name stays",
        [...times(3, "#birthday")],
        [
          { selector: "#name", text: "Asha" },
          { selector: "#age", text: "23" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [user, setUser] = useState({ name: "Asha", age: 20 });\n  return (\n    <main>\n      <p id="name">{user.name}</p>\n      <p id="age">{user.age}</p>\n      <button id="birthday" onClick={() => setUser({ ...user, age: user.age + 1 })}>Birthday</button>\n    </main>\n  );\n}\n',
    "Setting the state to { age: ... } and losing the name",
  ],
  "array-prepend": [
    [
      scenario(
        "Three items",
        [...times(3, "#add")],
        [
          { selector: "#list li", count: 3 },
          { selector: "#list li:last-child", text: "Item 1" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [items, setItems] = useState([]);\n  return (\n    <main>\n      <ul id="list">\n        {items.map((label) => (\n          <li key={label}>{label}</li>\n        ))}\n      </ul>\n      <button id="add" onClick={() => setItems([`Item ${items.length + 1}`, ...items])}>Add</button>\n    </main>\n  );\n}\n',
    "Using items.unshift, which changes the array in place",
  ],
  "emoji-counts": [
    [
      scenario(
        "Each is independent",
        [click("#up"), ...times(3, "#heart")],
        [
          { selector: "#up", text: "👍 1" },
          { selector: "#heart", text: "❤️ 3" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [up, setUp] = useState(0);\n  const [heart, setHeart] = useState(0);\n  return (\n    <main>\n      <button id="up" onClick={() => setUp(up + 1)}>👍 {up}</button>\n      <button id="heart" onClick={() => setHeart(heart + 1)}>❤️ {heart}</button>\n    </main>\n  );\n}\n',
    "Sharing one counter between both buttons",
  ],
  "bank-balance": [
    [
      scenario(
        "Too much",
        [type("#amt", "500"), click("#wd")],
        [
          { selector: "#balance", text: "100" },
          { selector: "#err", text: "Not enough money" },
        ],
      ),
      scenario(
        "The error clears",
        [type("#amt", "500"), click("#wd"), type("#amt", "10"), click("#wd")],
        [
          { selector: "#err", text: "" },
          { selector: "#balance", text: "90" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [balance, setBalance] = useState(100);\n  const [amt, setAmt] = useState("");\n  const [err, setErr] = useState("");\n  const value = Number(amt);\n  const deposit = () => {\n    setBalance(balance + value);\n    setErr("");\n  };\n  const withdraw = () => {\n    if (value > balance) {\n      setErr("Not enough money");\n      return;\n    }\n    setBalance(balance - value);\n    setErr("");\n  };\n  return (\n    <main>\n      <p id="balance">{balance}</p>\n      <input id="amt" type="number" value={amt} onChange={(e) => setAmt(e.target.value)} />\n      <button id="dep" onClick={deposit}>Deposit</button>\n      <button id="wd" onClick={withdraw}>Withdraw</button>\n      <p id="err">{err}</p>\n    </main>\n  );\n}\n',
    "Letting the balance go negative",
  ],
  "split-bill": [
    [
      scenario(
        "Rounding",
        [type("#total", "100"), type("#people", "3")],
        [{ selector: "#each", text: "Each pays 33.33" }],
      ),
      scenario(
        "Zero people",
        [type("#total", "100"), type("#people", "0")],
        [{ selector: "#each", text: "Each pays 0.00" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [total, setTotal] = useState("");\n  const [people, setPeople] = useState("");\n  const n = Number(people);\n  const each = n > 0 ? Number(total) / n : 0;\n  return (\n    <main>\n      <input id="total" type="number" value={total} onChange={(e) => setTotal(e.target.value)} />\n      <input id="people" type="number" value={people} onChange={(e) => setPeople(e.target.value)} />\n      <p id="each">Each pays {each.toFixed(2)}</p>\n    </main>\n  );\n}\n',
    "Dividing by zero and showing Infinity",
  ],
  "km-to-miles": [
    [scenario("42 km", [type("#km", "42")], [{ selector: "#mi", text: "26.1 miles" }])],
    'import { useState } from "react";\n\nexport default function App() {\n  const [km, setKm] = useState("");\n  const miles = Number(km) * 0.621371;\n  return (\n    <main>\n      <input id="km" type="number" value={km} onChange={(e) => setKm(e.target.value)} />\n      <p id="mi">{miles.toFixed(1)} miles</p>\n    </main>\n  );\n}\n',
    "Storing miles in state too, which can fall out of sync",
  ],
  bmi: [
    [
      scenario(
        "One field is not enough",
        [type("#kg", "70")],
        [{ selector: "#bmi", text: "BMI -" }],
      ),
      scenario(
        "Another person",
        [type("#kg", "55"), type("#cm", "160")],
        [{ selector: "#bmi", text: "BMI 21.5" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [kg, setKg] = useState("");\n  const [cm, setCm] = useState("");\n  const m = Number(cm) / 100;\n  const bmi = kg && cm ? (Number(kg) / (m * m)).toFixed(1) : "-";\n  return (\n    <main>\n      <input id="kg" type="number" value={kg} onChange={(e) => setKg(e.target.value)} />\n      <input id="cm" type="number" value={cm} onChange={(e) => setCm(e.target.value)} />\n      <p id="bmi">BMI {bmi}</p>\n    </main>\n  );\n}\n',
    "Forgetting to convert centimetres to metres",
  ],
  "grade-letter": [
    [
      scenario("75 is B", [type("#marks", "75")], [{ selector: "#grade", text: "B" }]),
      scenario("60 is C", [type("#marks", "60")], [{ selector: "#grade", text: "C" }]),
      scenario("12 is D", [type("#marks", "12")], [{ selector: "#grade", text: "D" }]),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [marks, setMarks] = useState("");\n  const m = Number(marks);\n  let grade = "-";\n  if (marks !== "") {\n    grade = m >= 90 ? "A" : m >= 75 ? "B" : m >= 60 ? "C" : "D";\n  }\n  return (\n    <main>\n      <input id="marks" type="number" value={marks} onChange={(e) => setMarks(e.target.value)} />\n      <p id="grade">{grade}</p>\n    </main>\n  );\n}\n',
    "Treating an empty box as 0 and showing D",
  ],
  "temperature-mood": [
    [
      scenario("Slide to 10", [type("#t", "10")], [{ selector: "#mood", text: "Cold" }]),
      scenario("30 is hot", [type("#t", "30")], [{ selector: "#mood", text: "Hot" }]),
      scenario("15 is warm", [type("#t", "15")], [{ selector: "#mood", text: "Warm" }]),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [t, setT] = useState(25);\n  const mood = t < 15 ? "Cold" : t < 30 ? "Warm" : "Hot";\n  return (\n    <main>\n      <input id="t" type="range" min="0" max="50" value={t} onChange={(e) => setT(Number(e.target.value))} />\n      <p id="deg">{t}°C</p>\n      <p id="mood">{mood}</p>\n    </main>\n  );\n}\n',
    "Comparing the string '30' with a number using the wrong operator",
  ],
  "email-lowercase": [
    [
      scenario(
        "Spaces trimmed",
        [type("#email", "  Ravi@X.in  ")],
        [{ selector: "#preview", text: "ravi@x.in" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [email, setEmail] = useState("");\n  return (\n    <main>\n      <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />\n      <p id="preview">{email.trim().toLowerCase()}</p>\n    </main>\n  );\n}\n',
    "Changing the typed value in state, so the input changes under the user",
  ],
  "checkbox-label": [
    [
      scenario(
        "Untick again",
        [...times(2, "#sub")],
        [{ selector: "#status", text: "Not subscribed" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [sub, setSub] = useState(false);\n  return (\n    <main>\n      <input id="sub" type="checkbox" checked={sub} onChange={(e) => setSub(e.target.checked)} />\n      <p id="status">{sub ? "Subscribed" : "Not subscribed"}</p>\n    </main>\n  );\n}\n',
    "Reading e.target.value instead of e.target.checked",
  ],
  "radio-size": [
    [
      scenario(
        "Only one at a time",
        [click("#s"), click("#m")],
        [
          { selector: "#chosen", text: "Size: M" },
          { selector: "#s", checked: false },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [size, setSize] = useState("");\n  const sizes = [["s", "S"], ["m", "M"], ["l", "L"]];\n  return (\n    <main>\n      {sizes.map(([id, value]) => (\n        <label key={id}>\n          <input id={id} type="radio" name="size" value={value} checked={size === value} onChange={() => setSize(value)} />\n          {value}\n        </label>\n      ))}\n      <p id="chosen">Size: {size || "none"}</p>\n    </main>\n  );\n}\n',
    "Giving each radio its own state",
  ],
  "select-city": [
    [
      scenario(
        "Then Chennai",
        [
          { select: "#city", value: "Delhi" },
          { select: "#city", value: "Chennai" },
        ],
        [{ selector: "#live", text: "You live in Chennai" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [city, setCity] = useState("Pune");\n  return (\n    <main>\n      <select id="city" value={city} onChange={(e) => setCity(e.target.value)}>\n        <option>Pune</option>\n        <option>Delhi</option>\n        <option>Chennai</option>\n      </select>\n      <p id="live">You live in {city}</p>\n    </main>\n  );\n}\n',
    "Using defaultValue so React never knows the choice",
  ],
  "full-name": [
    [
      scenario("Only the first", [type("#first", "Asha")], [{ selector: "#full", text: "Asha" }]),
      scenario("Only the last", [type("#last", "Rao")], [{ selector: "#full", text: "Rao" }]),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [first, setFirst] = useState("");\n  const [last, setLast] = useState("");\n  const full = [first, last].filter(Boolean).join(" ");\n  return (\n    <main>\n      <input id="first" value={first} onChange={(e) => setFirst(e.target.value)} />\n      <input id="last" value={last} onChange={(e) => setLast(e.target.value)} />\n      <h2 id="full">{full}</h2>\n    </main>\n  );\n}\n',
    "Joining with a space even when one name is empty",
  ],
  "password-match": [
    [
      scenario(
        "Differ",
        [type("#pw", "secret1"), type("#again", "secret2")],
        [
          { selector: "#note", text: "Passwords differ" },
          { selector: "#go", disabled: true },
        ],
      ),
      scenario(
        "Match but short",
        [type("#pw", "abc"), type("#again", "abc")],
        [
          { selector: "#note", text: "Passwords match" },
          { selector: "#go", disabled: true },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [pw, setPw] = useState("");\n  const [again, setAgain] = useState("");\n  const match = pw === again;\n  const note = !pw && !again ? "" : match ? "Passwords match" : "Passwords differ";\n  return (\n    <main>\n      <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} />\n      <input id="again" type="password" value={again} onChange={(e) => setAgain(e.target.value)} />\n      <p id="note">{note}</p>\n      <button id="go" disabled={!match || pw.length < 6}>Create</button>\n    </main>\n  );\n}\n',
    "Counting two empty boxes as a match",
  ],
  "clear-after-add": [
    [
      scenario("Blank is ignored", [{ submit: "#f" }], [{ selector: "#list li", count: 0 }]),
      scenario(
        "Spaces only is blank",
        [type("#item", "   "), { submit: "#f" }],
        [{ selector: "#list li", count: 0 }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [text, setText] = useState("");\n  const [items, setItems] = useState([]);\n  const add = (e) => {\n    e.preventDefault();\n    if (!text.trim()) return;\n    setItems([...items, text.trim()]);\n    setText("");\n  };\n  return (\n    <main>\n      <form id="f" onSubmit={add}>\n        <input id="item" value={text} onChange={(e) => setText(e.target.value)} />\n        <button>Add</button>\n      </form>\n      <ul id="list">\n        {items.map((item, i) => (\n          <li key={i}>{item}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Forgetting preventDefault, so the page reloads",
  ],
  "remaining-chars": [
    [scenario("Type ten", [type("#bio", "0123456789")], [{ selector: "#left", text: "90 left" }])],
    'import { useState } from "react";\n\nexport default function App() {\n  const [bio, setBio] = useState("");\n  return (\n    <main>\n      <textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} />\n      <p id="left">{100 - bio.length} left</p>\n    </main>\n  );\n}\n',
    "Counting the number of words",
  ],
  "age-gate": [
    [
      scenario("17 is minor", [type("#age", "17")], [{ selector: "#msg", text: "Minor" }]),
      scenario("18 is adult", [type("#age", "18")], [{ selector: "#msg", text: "Adult" }]),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [age, setAge] = useState("");\n  const msg = age === "" ? "" : Number(age) >= 18 ? "Adult" : "Minor";\n  return (\n    <main>\n      <input id="age" type="number" value={age} onChange={(e) => setAge(e.target.value)} />\n      <p id="msg">{msg}</p>\n    </main>\n  );\n}\n',
    "Comparing the string with 18 and reading empty as 0",
  ],
  "show-password": [
    [
      scenario(
        "Hidden again",
        [...times(2, "#eye")],
        [{ selector: "#pw", attr: ["type", "password"] }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [show, setShow] = useState(false);\n  return (\n    <main>\n      <input id="pw" type={show ? "text" : "password"} />\n      <button id="eye" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>\n    </main>\n  );\n}\n',
    "Changing the type with element.type in an event",
  ],
  "two-errors": [
    [
      scenario("No errors before submit", [type("#name", "A")], [{ selector: "#e1", text: "" }]),
      scenario(
        "Only the email is wrong",
        [type("#name", "Asha"), type("#email", "nope"), { submit: "#f" }],
        [
          { selector: "#e1", text: "" },
          { selector: "#e2", text: "Email must contain @" },
          { selector: "#ok", text: "" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [name, setName] = useState("");\n  const [email, setEmail] = useState("");\n  const [e1, setE1] = useState("");\n  const [e2, setE2] = useState("");\n  const [ok, setOk] = useState("");\n  const submit = (e) => {\n    e.preventDefault();\n    const bad1 = name.trim() === "";\n    const bad2 = !email.includes("@");\n    setE1(bad1 ? "Name is required" : "");\n    setE2(bad2 ? "Email must contain @" : "");\n    setOk(!bad1 && !bad2 ? "Thanks!" : "");\n  };\n  return (\n    <main>\n      <form id="f" onSubmit={submit}>\n        <input id="name" value={name} onChange={(e) => setName(e.target.value)} />\n        <p id="e1">{e1}</p>\n        <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} />\n        <p id="e2">{e2}</p>\n        <button>Join</button>\n      </form>\n      <p id="ok">{ok}</p>\n    </main>\n  );\n}\n',
    "Showing errors while typing, before the first submit",
  ],
  "names-list": [
    [scenario("The last one", [], [{ selector: "#list li:last-child", text: "Arjun" }])],
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  return (\n    <main>\n      <ul id="list">\n        {NAMES.map((name) => (\n          <li key={name}>{name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Writing the four li elements by hand",
  ],
  "numbered-names": [
    [scenario("Last", [], [{ selector: "#list li:last-child", text: "4. Arjun" }])],
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  return (\n    <main>\n      <ol id="list">\n        {NAMES.map((name, i) => (\n          <li key={name}>{i + 1}. {name}</li>\n        ))}\n      </ol>\n    </main>\n  );\n}\n',
    "Starting the count at 0",
  ],
  "long-names": [
    [
      scenario("The last one", [], [{ selector: "#list li:last-child", text: "Arjun" }]),
      scenario(
        "Not the short ones",
        [],
        [
          { selector: "#list li", text: "Meena" },
          { selector: "#list li", count: 2 },
        ],
      ),
    ],
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  return (\n    <main>\n      <ul id="list">\n        {NAMES.filter((name) => name.length > 4).map((name) => (\n          <li key={name}>{name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Using a filter condition of >= 4, which keeps Ravi and Asha",
  ],
  "count-heading": [
    [scenario("The list empties", [click("#clear")], [{ selector: "#list li", count: 0 }])],
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  const [names, setNames] = useState(NAMES);\n  const label = names.length === 0 ? "No names" : names.length === 1 ? "1 name" : `${names.length} names`;\n  return (\n    <main>\n      <h2 id="count">{label}</h2>\n      <ul id="list">\n        {names.map((name) => (\n          <li key={name}>{name}</li>\n        ))}\n      </ul>\n      <button id="clear" onClick={() => setNames([])}>Clear</button>\n    </main>\n  );\n}\n',
    "Writing 1 names with an s",
  ],
  "reverse-order": [
    [scenario("Back to normal", [...times(2, "#flip")], [{ selector: "#list li", text: "Ravi" }])],
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  const [flipped, setFlipped] = useState(false);\n  const shown = flipped ? [...NAMES].reverse() : NAMES;\n  return (\n    <main>\n      <ul id="list">\n        {shown.map((name) => (\n          <li key={name}>{name}</li>\n        ))}\n      </ul>\n      <button id="flip" onClick={() => setFlipped(!flipped)}>Reverse</button>\n    </main>\n  );\n}\n',
    "Calling NAMES.reverse(), which changes the original array",
  ],
  "delete-item": [
    [
      scenario(
        "Remove the second then the first",
        [click("#list li:nth-child(2) .del"), click("#list li:first-child .del")],
        [
          { selector: "#list li", count: 2 },
          { selector: "#list li", includes: "Meena" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  const [names, setNames] = useState(NAMES);\n  return (\n    <main>\n      <ul id="list">\n        {names.map((name) => (\n          <li key={name}>\n            {name} <button className="del" onClick={() => setNames(names.filter((n) => n !== name))}>x</button>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Splicing the array in place",
  ],
  "no-duplicates": [
    [
      scenario("Blank ignored", [click("#add")], [{ selector: "#list li", count: 0 }]),
      scenario(
        "The message clears",
        [
          type("#item", "pen"),
          click("#add"),
          type("#item", "PEN"),
          click("#add"),
          type("#item", "ink"),
          click("#add"),
        ],
        [
          { selector: "#msg", text: "" },
          { selector: "#list li", count: 2 },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [text, setText] = useState("");\n  const [items, setItems] = useState([]);\n  const [msg, setMsg] = useState("");\n  const add = () => {\n    const word = text.trim();\n    if (!word) return;\n    if (items.some((x) => x.toLowerCase() === word.toLowerCase())) {\n      setMsg("Already added");\n      return;\n    }\n    setItems([...items, word]);\n    setMsg("");\n    setText("");\n  };\n  return (\n    <main>\n      <input id="item" value={text} onChange={(e) => setText(e.target.value)} />\n      <button id="add" onClick={add}>Add</button>\n      <p id="msg">{msg}</p>\n      <ul id="list">\n        {items.map((item) => (\n          <li key={item}>{item}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Comparing without lowercasing both sides",
  ],
  "mark-done": [
    [
      scenario(
        "Untick it",
        [...times(2, "#list li:nth-child(2)")],
        [
          { selector: "#left", text: "3 left" },
          { selector: "#list li.done", exists: false },
        ],
      ),
      scenario(
        "Tick all",
        [
          click("#list li:nth-child(1)"),
          click("#list li:nth-child(2)"),
          click("#list li:nth-child(3)"),
        ],
        [{ selector: "#left", text: "0 left" }],
      ),
    ],
    'import { useState } from "react";\n\nconst TASKS = ["Read", "Code", "Rest"];\n\nexport default function App() {\n  const [done, setDone] = useState([]);\n  const toggle = (task) => setDone(done.includes(task) ? done.filter((t) => t !== task) : [...done, task]);\n  return (\n    <main>\n      <ul id="list">\n        {TASKS.map((task) => (\n          <li key={task} className={done.includes(task) ? "done" : ""} onClick={() => toggle(task)}>{task}</li>\n        ))}\n      </ul>\n      <p id="left">{TASKS.length - done.length} left</p>\n    </main>\n  );\n}\n',
    "Tracking done on the TASKS array itself",
  ],
  "select-one": [
    [
      scenario(
        "Pick another",
        [click("#list li:nth-child(2)"), click("#list li:nth-child(3)")],
        [
          { selector: "#list li.selected", count: 1 },
          { selector: "#list li.selected", text: "JS" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nconst COURSES = ["HTML", "CSS", "JS"];\n\nexport default function App() {\n  const [pick, setPick] = useState("");\n  return (\n    <main>\n      <ul id="list">\n        {COURSES.map((c) => (\n          <li key={c} className={pick === c ? "selected" : ""} onClick={() => setPick(c)}>{c}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Setting a class by hand with classList",
  ],
  "price-total": [
    [scenario("Last line", [], [{ selector: "#list li:last-child", text: "Bag - 60" }])],
    'import { useState } from "react";\n\nconst ITEMS = [\n  { name: "Pen", price: 10 },\n  { name: "Book", price: 15 },\n  { name: "Bag", price: 60 },\n];\n\nexport default function App() {\n  const total = ITEMS.reduce((sum, item) => sum + item.price, 0);\n  return (\n    <main>\n      <ul id="list">\n        {ITEMS.map((item) => (\n          <li key={item.name}>{item.name} - {item.price}</li>\n        ))}\n      </ul>\n      <p id="total">Total: {total}</p>\n    </main>\n  );\n}\n',
    "Storing the total in state and forgetting to update it",
  ],
  "page-through": [
    [
      scenario(
        "Last page",
        [...times(3, "#next")],
        [
          { selector: "#list li", count: 1 },
          { selector: "#list li", text: "10" },
          { selector: "#next", disabled: true },
        ],
      ),
      scenario(
        "Back one",
        [...times(2, "#next"), click("#prev")],
        [{ selector: "#list li", text: "4" }],
      ),
    ],
    'import { useState } from "react";\n\nconst NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];\n\nexport default function App() {\n  const [page, setPage] = useState(0);\n  const pages = Math.ceil(NUMBERS.length / 3);\n  const shown = NUMBERS.slice(page * 3, page * 3 + 3);\n  return (\n    <main>\n      <ul id="list">\n        {shown.map((n) => (\n          <li key={n}>{n}</li>\n        ))}\n      </ul>\n      <button id="prev" disabled={page === 0} onClick={() => setPage(page - 1)}>Prev</button>\n      <p id="page">Page {page + 1} of {pages}</p>\n      <button id="next" disabled={page === pages - 1} onClick={() => setPage(page + 1)}>Next</button>\n    </main>\n  );\n}\n',
    "Showing page 0 to the user",
  ],
  "load-more": [
    [
      scenario(
        "All ten, and no button",
        [...times(3, "#more")],
        [
          { selector: "#list li", count: 10 },
          { selector: "#more", exists: false },
        ],
      ),
    ],
    'import { useState } from "react";\n\nconst NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];\n\nexport default function App() {\n  const [shown, setShown] = useState(3);\n  return (\n    <main>\n      <ul id="list">\n        {NUMBERS.slice(0, shown).map((n) => (\n          <li key={n}>{n}</li>\n        ))}\n      </ul>\n      {shown < NUMBERS.length && <button id="more" onClick={() => setShown(shown + 3)}>Load more</button>}\n    </main>\n  );\n}\n',
    "Letting shown go beyond the end and keeping the button",
  ],
  "sort-toggle": [
    [
      scenario(
        "Z to A",
        [...times(2, "#sort")],
        [
          { selector: "#list li", text: "pear" },
          { selector: "#list li:last-child", text: "apple" },
          { selector: "#sort", text: "Original order" },
        ],
      ),
      scenario(
        "Original",
        [...times(3, "#sort")],
        [
          { selector: "#list li", text: "pear" },
          { selector: "#list li:last-child", text: "kiwi" },
          { selector: "#sort", text: "Sort A-Z" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nconst WORDS = ["pear", "apple", "mango", "kiwi"];\n\nexport default function App() {\n  const [mode, setMode] = useState(0);\n  const shown = mode === 1 ? [...WORDS].sort() : mode === 2 ? [...WORDS].sort().reverse() : WORDS;\n  const labels = ["Sort A-Z", "Sort Z-A", "Original order"];\n  return (\n    <main>\n      <ul id="list">\n        {shown.map((w) => (\n          <li key={w}>{w}</li>\n        ))}\n      </ul>\n      <button id="sort" onClick={() => setMode((mode + 1) % 3)}>{labels[mode]}</button>\n    </main>\n  );\n}\n',
    "Sorting the original array in place",
  ],
  "nested-lists": [
    [
      scenario(
        "The second group",
        [],
        [
          { selector: "section:last-child h3", text: "Veg" },
          { selector: "section:last-child li", count: 2 },
        ],
      ),
    ],
    'import { useState } from "react";\n\nconst GROUPS = [\n  { title: "Fruit", items: ["Mango", "Guava", "Banana"] },\n  { title: "Veg", items: ["Okra", "Peas"] },\n];\n\nexport default function App() {\n  return (\n    <main>\n      {GROUPS.map((group) => (\n        <section key={group.title}>\n          <h3>{group.title}</h3>\n          <ul>\n            {group.items.map((item) => (\n              <li key={item}>{item}</li>\n            ))}\n          </ul>\n        </section>\n      ))}\n    </main>\n  );\n}\n',
    "Putting every li in one flat list",
  ],
  "search-count": [
    [
      scenario(
        "No match",
        [type("#q", "zzz")],
        [
          { selector: "#n", text: "0 results" },
          { selector: "#list li", count: 0 },
        ],
      ),
      scenario(
        "Case does not matter",
        [type("#q", "MEE")],
        [{ selector: "#list li", text: "Meena" }],
      ),
    ],
    'import { useState } from "react";\n\nconst NAMES = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  const [q, setQ] = useState("");\n  const found = NAMES.filter((name) => name.toLowerCase().includes(q.toLowerCase()));\n  return (\n    <main>\n      <input id="q" value={q} onChange={(e) => setQ(e.target.value)} />\n      <p id="n">{found.length} {found.length === 1 ? "result" : "results"}</p>\n      <ul id="list">\n        {found.map((name) => (\n          <li key={name}>{name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Searching case-sensitively",
  ],
  "table-rows": [
    [scenario("Last marks", [], [{ selector: "#t tr:last-child td:last-child", text: "62" }])],
    'import { useState } from "react";\n\nconst ROWS = [\n  { name: "Asha", marks: 91 },\n  { name: "Ravi", marks: 78 },\n  { name: "Karan", marks: 62 },\n];\n\nexport default function App() {\n  return (\n    <main>\n      <table id="t">\n        <tbody>\n          <tr><th>Name</th><th>Marks</th></tr>\n          {ROWS.map((r) => (\n            <tr key={r.name}>\n              <td>{r.name}</td>\n              <td>{r.marks}</td>\n            </tr>\n          ))}\n        </tbody>\n      </table>\n    </main>\n  );\n}\n',
    "Putting tr elements directly inside table",
  ],
  "greeting-component": [
    [scenario("The last one", [], [{ selector: ".hi:last-child", text: "Hello, Meena!" }])],
    'import { useState } from "react";\n\nfunction Greeting({ name }) {\n  return <p className="hi">Hello, {name}!</p>;\n}\n\nexport default function App() {\n  return (\n    <main>\n      <Greeting name="Asha" />\n      <Greeting name="Ravi" />\n      <Greeting name="Meena" />\n    </main>\n  );\n}\n',
    "Calling Greeting as a plain function",
  ],
  "card-children": [
    [scenario("The second card", [], [{ selector: ".card:last-child p", text: "Second" }])],
    'import { useState } from "react";\n\nfunction Card({ children }) {\n  return <div className="card">{children}</div>;\n}\n\nexport default function App() {\n  return (\n    <main>\n      <Card>\n        <h2>Witty</h2>\n        <p>Your coach</p>\n      </Card>\n      <Card>\n        <p>Second</p>\n      </Card>\n    </main>\n  );\n}\n',
    "Rendering children as a string",
  ],
  "badge-default": [
    [scenario("The second", [], [{ selector: ".badge:last-child", text: "Hot" }])],
    'import { useState } from "react";\n\nfunction Badge({ label = "New" }) {\n  return <span className="badge">{label}</span>;\n}\n\nexport default function App() {\n  return (\n    <main>\n      <Badge />\n      <Badge label="Hot" />\n    </main>\n  );\n}\n',
    "Leaving the first badge empty",
  ],
  "child-callback": [
    [
      scenario(
        "Both buttons",
        [click(".add:first-of-type"), click(".add:last-of-type")],
        [{ selector: "#n", text: "2" }],
      ),
    ],
    'import { useState } from "react";\n\nfunction AddButton({ onAdd }) {\n  return (\n    <button className="add" onClick={onAdd}>\n      Add\n    </button>\n  );\n}\n\nexport default function App() {\n  const [n, setN] = useState(0);\n  return (\n    <main>\n      <p id="n">{n}</p>\n      <AddButton onAdd={() => setN(n + 1)} />\n      <AddButton onAdd={() => setN(n + 1)} />\n    </main>\n  );\n}\n',
    "Giving the child its own copy of the count",
  ],
  "lifted-state": [
    [scenario("Down twice", [...times(2, "#down")], [{ selector: "#n", text: "3" }])],
    'import { useState } from "react";\n\nfunction Display({ n }) {\n  return <p id="n">{n}</p>;\n}\n\nfunction Controls({ onUp, onDown }) {\n  return (\n    <div>\n      <button id="up" onClick={onUp}>+</button>\n      <button id="down" onClick={onDown}>-</button>\n    </div>\n  );\n}\n\nexport default function App() {\n  const [n, setN] = useState(5);\n  return (\n    <main>\n      <Display n={n} />\n      <Controls onUp={() => setN(n + 1)} onDown={() => setN(n - 1)} />\n    </main>\n  );\n}\n',
    "Putting separate state inside each component",
  ],
  "own-state-each": [
    [
      scenario(
        "The last one is still 0",
        [click(".b:first-of-type")],
        [{ selector: "main > div:last-child .c", text: "0" }],
      ),
    ],
    'import { useState } from "react";\n\nfunction Counter() {\n  const [n, setN] = useState(0);\n  return (\n    <div>\n      <span className="c">{n}</span>\n      <button className="b" onClick={() => setN(n + 1)}>+</button>\n    </div>\n  );\n}\n\nexport default function App() {\n  return (\n    <main>\n      <Counter />\n      <Counter />\n      <Counter />\n    </main>\n  );\n}\n',
    "Keeping one number in App and sharing it",
  ],
  "todo-item-prop": [
    [scenario("Which one is done", [], [{ selector: ".todo.done", text: "Code" }])],
    'import { useState } from "react";\n\nconst TODOS = [\n  { text: "Read", done: false },\n  { text: "Code", done: true },\n  { text: "Rest", done: false },\n];\n\nfunction TodoItem({ text, done }) {\n  return <li className={done ? "todo done" : "todo"}>{text}</li>;\n}\n\nexport default function App() {\n  return (\n    <main>\n      <ul>\n        {TODOS.map((t) => (\n          <TodoItem key={t.text} text={t.text} done={t.done} />\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Putting done on every item",
  ],
  "accordion-each": [
    [
      scenario(
        "Open both",
        [click("section:first-child .head"), click("section:last-child .head")],
        [{ selector: ".body", count: 2 }],
      ),
      scenario(
        "Close again",
        [...times(2, "section:first-child .head")],
        [{ selector: ".body", exists: false }],
      ),
    ],
    'import { useState } from "react";\n\nfunction Panel({ title, children }) {\n  const [open, setOpen] = useState(false);\n  return (\n    <section>\n      <button className="head" onClick={() => setOpen(!open)}>{title}</button>\n      {open && <div className="body">{children}</div>}\n    </section>\n  );\n}\n\nexport default function App() {\n  return (\n    <main>\n      <Panel title="One">First text</Panel>\n      <Panel title="Two">Second text</Panel>\n    </main>\n  );\n}\n',
    "Sharing one open flag between both panels",
  ],
  "effect-sync": [
    [
      scenario(
        "Type then change",
        [type("#t", "abcdef"), type("#t", "ab")],
        [{ selector: "#len", text: "Length: 2" }],
      ),
    ],
    'import { useState, useEffect } from "react";\n\nexport default function App() {\n  const [text, setText] = useState("");\n  const [len, setLen] = useState(0);\n  useEffect(() => {\n    setLen(text.length);\n  }, [text]);\n  return (\n    <main>\n      <input id="t" value={text} onChange={(e) => setText(e.target.value)} />\n      <p id="len">Length: {len}</p>\n    </main>\n  );\n}\n',
    "Leaving out the dependency list, which loops forever",
  ],
  "ref-counter": [
    [
      scenario(
        "Hitting alone changes nothing",
        [...times(4, "#hit")],
        [{ selector: "#out", text: "" }],
      ),
      scenario(
        "Show again later",
        [...times(2, "#hit"), click("#show"), ...times(2, "#hit"), click("#show")],
        [{ selector: "#out", text: "4" }],
      ),
    ],
    'import { useState, useRef } from "react";\n\nexport default function App() {\n  const hits = useRef(0);\n  const [out, setOut] = useState("");\n  return (\n    <main>\n      <button id="hit" onClick={() => { hits.current += 1; }}>Hit</button>\n      <button id="show" onClick={() => setOut(String(hits.current))}>Show</button>\n      <p id="out">{out}</p>\n    </main>\n  );\n}\n',
    "Using state for the hits, which re-renders on every click",
  ],
  "reducer-counter": [
    [
      scenario("Down once", [click("#dec")], [{ selector: "#n", text: "-1" }]),
      scenario("Reset", [...times(3, "#inc"), click("#reset")], [{ selector: "#n", text: "0" }]),
    ],
    'import { useState, useReducer } from "react";\n\nexport default function App() {\n  const reducer = (state, action) => {\n    if (action === "inc") return state + 1;\n    if (action === "dec") return state - 1;\n    if (action === "reset") return 0;\n    return state;\n  };\n  const [n, dispatch] = useReducer(reducer, 0);\n  return (\n    <main>\n      <p id="n">{n}</p>\n      <button id="inc" onClick={() => dispatch("inc")}>+</button>\n      <button id="dec" onClick={() => dispatch("dec")}>-</button>\n      <button id="reset" onClick={() => dispatch("reset")}>Reset</button>\n    </main>\n  );\n}\n',
    "Changing state inside the reducer",
  ],
  "memo-total": [
    [
      scenario("Above 0", [type("#min", "0")], [{ selector: "#sum", text: "55" }]),
      scenario("Above 10", [type("#min", "10")], [{ selector: "#sum", text: "0" }]),
    ],
    'import { useState, useMemo } from "react";\n\nconst NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];\n\nexport default function App() {\n  const [min, setMin] = useState(5);\n  const sum = useMemo(() => NUMBERS.filter((n) => n > min).reduce((a, n) => a + n, 0), [min]);\n  return (\n    <main>\n      <input id="min" type="number" value={min} onChange={(e) => setMin(Number(e.target.value))} />\n      <p id="sum">{sum}</p>\n    </main>\n  );\n}\n',
    "Using >= so the limit counts too",
  ],
  "custom-hook": [
    [
      scenario(
        "Both on then A off",
        [click("#a"), click("#b"), click("#a")],
        [
          { selector: "#a", text: "Off" },
          { selector: "#b", text: "On" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nfunction useToggle() {\n  const [on, setOn] = useState(false);\n  return [on, () => setOn(!on)];\n}\n\nexport default function App() {\n  const [a, toggleA] = useToggle();\n  const [b, toggleB] = useToggle();\n  return (\n    <main>\n      <button id="a" onClick={toggleA}>{a ? "On" : "Off"}</button>\n      <button id="b" onClick={toggleB}>{b ? "On" : "Off"}</button>\n    </main>\n  );\n}\n',
    "Sharing one state between both switches",
  ],
  "context-theme": [
    [scenario("Flip twice", [...times(2, "#flip")], [{ selector: "#theme", text: "light" }])],
    'import { useState, useContext, createContext } from "react";\n\nconst ThemeContext = createContext("light");\n\nfunction Label() {\n  const theme = useContext(ThemeContext);\n  return <p id="theme">{theme}</p>;\n}\n\nexport default function App() {\n  const [theme, setTheme] = useState("light");\n  return (\n    <ThemeContext.Provider value={theme}>\n      <main>\n        <Label />\n        <button id="flip" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>Flip</button>\n      </main>\n    </ThemeContext.Provider>\n  );\n}\n',
    "Passing the theme down as props through every level",
  ],
  "uncontrolled-ref": [
    [
      scenario(
        "Typing alone does nothing",
        [type("#name", "Ravi")],
        [{ selector: "#out", text: "" }],
      ),
      scenario(
        "Read twice",
        [type("#name", "A"), click("#read"), type("#name", "B"), click("#read")],
        [{ selector: "#out", text: "B" }],
      ),
    ],
    'import { useState, useRef } from "react";\n\nexport default function App() {\n  const inputRef = useRef(null);\n  const [out, setOut] = useState("");\n  return (\n    <main>\n      <input id="name" ref={inputRef} />\n      <button id="read" onClick={() => setOut(inputRef.current.value)}>Read</button>\n      <p id="out">{out}</p>\n    </main>\n  );\n}\n',
    "Making the input controlled, which re-renders on every key",
  ],
  "object-list-state": [
    [
      scenario(
        "Others stay",
        [click("#list li:nth-child(2) .up")],
        [{ selector: "#list li:first-child", includes: "Asha: 0" }],
      ),
      scenario(
        "Twice on Meena",
        [...times(2, "#list li:nth-child(3) .up")],
        [{ selector: "#list li:nth-child(3)", includes: "Meena: 2" }],
      ),
    ],
    'import { useState } from "react";\n\nconst PEOPLE = [\n  { name: "Asha", score: 0 },\n  { name: "Ravi", score: 0 },\n  { name: "Meena", score: 0 },\n];\n\nexport default function App() {\n  const [people, setPeople] = useState(PEOPLE);\n  const bump = (name) =>\n    setPeople(people.map((p) => (p.name === name ? { ...p, score: p.score + 1 } : p)));\n  return (\n    <main>\n      <ul id="list">\n        {people.map((p) => (\n          <li key={p.name}>\n            {p.name}: {p.score} <button className="up" onClick={() => bump(p.name)}>+1</button>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Changing p.score in place",
  ],
  "ttt-turns": [
    [
      scenario(
        "O plays second",
        [click("#board button:nth-child(1)"), click("#board button:nth-child(5)")],
        [
          { selector: "#board button:nth-child(5)", text: "O" },
          { selector: "#turn", text: "Next: X" },
        ],
      ),
      scenario(
        "A taken cell is ignored",
        [click("#board button:nth-child(1)"), click("#board button:nth-child(1)")],
        [
          { selector: "#board button:nth-child(1)", text: "X" },
          { selector: "#turn", text: "Next: O" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [cells, setCells] = useState(Array(9).fill(""));\n  const [xTurn, setXTurn] = useState(true);\n  const play = (i) => {\n    if (cells[i]) return;\n    const next = [...cells];\n    next[i] = xTurn ? "X" : "O";\n    setCells(next);\n    setXTurn(!xTurn);\n  };\n  return (\n    <main>\n      <p id="turn">Next: {xTurn ? "X" : "O"}</p>\n      <div id="board">\n        {cells.map((c, i) => (\n          <button key={i} className="cell" onClick={() => play(i)}>{c}</button>\n        ))}\n      </div>\n    </main>\n  );\n}\n',
    "Changing the cells array in place",
  ],
  "ttt-winner": [
    [
      scenario(
        "The board freezes",
        [
          click("#board button:nth-child(1)"),
          click("#board button:nth-child(4)"),
          click("#board button:nth-child(2)"),
          click("#board button:nth-child(5)"),
          click("#board button:nth-child(3)"),
          click("#board button:nth-child(9)"),
        ],
        [
          { selector: "#board button:nth-child(9)", text: "" },
          { selector: "#winner", text: "Winner: X" },
        ],
      ),
      scenario(
        "O can win too",
        [
          click("#board button:nth-child(1)"),
          click("#board button:nth-child(4)"),
          click("#board button:nth-child(2)"),
          click("#board button:nth-child(5)"),
          click("#board button:nth-child(9)"),
          click("#board button:nth-child(6)"),
        ],
        [{ selector: "#winner", text: "Winner: O" }],
      ),
    ],
    'import { useState } from "react";\n\nconst LINES = [\n  [0, 1, 2],\n  [3, 4, 5],\n  [6, 7, 8],\n  [0, 3, 6],\n  [1, 4, 7],\n  [2, 5, 8],\n  [0, 4, 8],\n  [2, 4, 6],\n];\n\nexport default function App() {\n  const [cells, setCells] = useState(Array(9).fill(""));\n  const [xTurn, setXTurn] = useState(true);\n  let winner = "";\n  for (const [a, b, c] of LINES) {\n    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) winner = cells[a];\n  }\n  const play = (i) => {\n    if (cells[i] || winner) return;\n    const next = [...cells];\n    next[i] = xTurn ? "X" : "O";\n    setCells(next);\n    setXTurn(!xTurn);\n  };\n  return (\n    <main>\n      <p id="winner">{winner ? `Winner: ${winner}` : ""}</p>\n      <div id="board">\n        {cells.map((c, i) => (\n          <button key={i} className="cell" onClick={() => play(i)}>{c}</button>\n        ))}\n      </div>\n    </main>\n  );\n}\n',
    "Checking for a winner only in the click handler, so it is stale",
  ],
  "mini-quiz": [
    [
      scenario(
        "Wrong answer",
        [click("#opts button:nth-child(1)")],
        [{ selector: "#result", text: "Wrong" }],
      ),
      scenario(
        "Second answer is ignored",
        [click("#opts button:nth-child(2)"), click("#opts button:nth-child(1)")],
        [{ selector: "#result", text: "Correct!" }],
      ),
      scenario(
        "Full run: one right, one wrong",
        [
          click("#opts button:nth-child(2)"),
          click("#next"),
          click("#opts button:nth-child(2)"),
          click("#next"),
        ],
        [
          { selector: "#score", text: "Score: 1 of 2" },
          { selector: "#q", exists: false },
        ],
      ),
      scenario(
        "Second question",
        [click("#opts button:nth-child(2)"), click("#next")],
        [
          { selector: "#q", text: "Capital of India?" },
          { selector: "#result", text: "" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nconst QUESTIONS = [\n  { q: "What is 2 + 2?", options: ["3", "4", "5"], answer: 1 },\n  { q: "Capital of India?", options: ["Delhi", "Pune"], answer: 0 },\n];\n\nexport default function App() {\n  const [idx, setIdx] = useState(0);\n  const [picked, setPicked] = useState(null);\n  const [score, setScore] = useState(0);\n  const [done, setDone] = useState(false);\n  const q = QUESTIONS[idx];\n  const pick = (i) => {\n    if (picked !== null) return;\n    setPicked(i);\n    if (i === q.answer) setScore(score + 1);\n  };\n  const next = () => {\n    if (idx + 1 < QUESTIONS.length) {\n      setIdx(idx + 1);\n      setPicked(null);\n    } else {\n      setDone(true);\n    }\n  };\n  if (done) {\n    return (\n      <main>\n        <p id="score">Score: {score} of {QUESTIONS.length}</p>\n      </main>\n    );\n  }\n  return (\n    <main>\n      <h2 id="q">{q.q}</h2>\n      <div id="opts">\n        {q.options.map((o, i) => (\n          <button key={o} className="opt" onClick={() => pick(i)}>{o}</button>\n        ))}\n      </div>\n      <p id="result">{picked === null ? "" : picked === q.answer ? "Correct!" : "Wrong"}</p>\n      {picked !== null && <button id="next" onClick={next}>Next</button>}\n    </main>\n  );\n}\n',
    "Adding to the score on every click, even repeated ones",
  ],
  "rock-paper": [
    [
      scenario("Paper wins", [click("#paper")], [{ selector: "#result", text: "You win" }]),
      scenario("Scissors lose", [click("#scissors")], [{ selector: "#result", text: "You lose" }]),
      scenario(
        "The last click counts",
        [click("#paper"), click("#rock")],
        [{ selector: "#result", text: "Draw" }],
      ),
    ],
    'import { useState } from "react";\n\nconst COMPUTER = "Rock";\nconst BEATS = { Rock: "Scissors", Paper: "Rock", Scissors: "Paper" };\n\nexport default function App() {\n  const [result, setResult] = useState("");\n  const play = (mine) => {\n    if (mine === COMPUTER) setResult("Draw");\n    else if (BEATS[mine] === COMPUTER) setResult("You win");\n    else setResult("You lose");\n  };\n  return (\n    <main>\n      <button id="rock" onClick={() => play("Rock")}>Rock</button>\n      <button id="paper" onClick={() => play("Paper")}>Paper</button>\n      <button id="scissors" onClick={() => play("Scissors")}>Scissors</button>\n      <p id="result">{result}</p>\n    </main>\n  );\n}\n',
    "Writing nine if statements",
  ],
  "wizard-steps": [
    [
      scenario(
        "Finish",
        [...times(2, "#next")],
        [
          { selector: "#step", text: "Step 3 of 3" },
          { selector: "#next", text: "Finish" },
          { selector: "#done", exists: false },
        ],
      ),
      scenario("Done", [...times(3, "#next")], [{ selector: "#done", text: "All done!" }]),
      scenario(
        "Back down",
        [...times(2, "#next"), click("#back")],
        [
          { selector: "#step", text: "Step 2 of 3" },
          { selector: "#next", text: "Next" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [step, setStep] = useState(1);\n  const [done, setDone] = useState(false);\n  const next = () => (step === 3 ? setDone(true) : setStep(step + 1));\n  return (\n    <main>\n      <h2 id="step">Step {step} of 3</h2>\n      <button id="back" disabled={step === 1} onClick={() => setStep(step - 1)}>Back</button>\n      <button id="next" onClick={next}>{step === 3 ? "Finish" : "Next"}</button>\n      {done && <p id="done">All done!</p>}\n    </main>\n  );\n}\n',
    "Letting the step go to 4",
  ],
  "flash-cards": [
    [
      scenario(
        "Flip back",
        [...times(2, "#flip")],
        [{ selector: "#card", text: "HTML stands for?" }],
      ),
      scenario(
        "Next shows a question",
        [click("#flip"), click("#next")],
        [{ selector: "#card", text: "CSS is for?" }],
      ),
      scenario(
        "Wraps round",
        [...times(3, "#next")],
        [{ selector: "#card", text: "HTML stands for?" }],
      ),
    ],
    'import { useState } from "react";\n\nconst CARDS = [\n  { q: "HTML stands for?", a: "HyperText Markup Language" },\n  { q: "CSS is for?", a: "Styling pages" },\n  { q: "JS runs where?", a: "In the browser and on servers" },\n];\n\nexport default function App() {\n  const [i, setI] = useState(0);\n  const [showAnswer, setShowAnswer] = useState(false);\n  const card = CARDS[i];\n  return (\n    <main>\n      <p id="card">{showAnswer ? card.a : card.q}</p>\n      <button id="flip" onClick={() => setShowAnswer(!showAnswer)}>Flip</button>\n      <button id="next" onClick={() => { setI((i + 1) % CARDS.length); setShowAnswer(false); }}>Next</button>\n    </main>\n  );\n}\n',
    "Staying on the answer side after Next",
  ],
  "poll-votes": [
    [
      scenario(
        "One vote",
        [click(".opt:nth-child(3) .vote")],
        [
          { selector: "#total", text: "1 vote" },
          { selector: ".opt:nth-child(1) .count", text: "0" },
        ],
      ),
      scenario(
        "Two options",
        [click(".opt:nth-child(1) .vote"), ...times(2, ".opt:nth-child(3) .vote")],
        [
          { selector: ".opt:nth-child(1) .count", text: "1" },
          { selector: ".opt:nth-child(3) .count", text: "2" },
          { selector: "#total", text: "3 votes" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nconst OPTIONS = ["Python", "JS", "Go"];\n\nexport default function App() {\n  const [votes, setVotes] = useState(OPTIONS.map(() => 0));\n  const total = votes.reduce((a, b) => a + b, 0);\n  const vote = (i) => setVotes(votes.map((v, j) => (j === i ? v + 1 : v)));\n  return (\n    <main>\n      {OPTIONS.map((name, i) => (\n        <div key={name} className="opt">\n          <button className="vote" onClick={() => vote(i)}>{name}</button>\n          <span className="count">{votes[i]}</span>\n        </div>\n      ))}\n      <p id="total">{total} {total === 1 ? "vote" : "votes"}</p>\n    </main>\n  );\n}\n',
    "Changing votes[i] in place",
  ],
  attendance: [
    [
      scenario(
        "Untick",
        [...times(2, "#list li:nth-child(1) input")],
        [
          { selector: "#present", text: "Present: 0 of 4" },
          { selector: "#list li:nth-child(1) input", checked: false },
        ],
      ),
      scenario(
        "All four",
        [
          click("#list li:nth-child(1) input"),
          click("#list li:nth-child(2) input"),
          click("#list li:nth-child(3) input"),
          click("#list li:nth-child(4) input"),
        ],
        [{ selector: "#present", text: "Present: 4 of 4" }],
      ),
    ],
    'import { useState } from "react";\n\nconst STUDENTS = ["Ravi", "Asha", "Meena", "Arjun"];\n\nexport default function App() {\n  const [present, setPresent] = useState([]);\n  const toggle = (name) => setPresent(present.includes(name) ? present.filter((n) => n !== name) : [...present, name]);\n  return (\n    <main>\n      <ul id="list">\n        {STUDENTS.map((name) => (\n          <li key={name}>\n            <label>\n              <input type="checkbox" checked={present.includes(name)} onChange={() => toggle(name)} /> {name}\n            </label>\n          </li>\n        ))}\n      </ul>\n      <p id="present">Present: {present.length} of {STUDENTS.length}</p>\n    </main>\n  );\n}\n',
    "Counting ticked boxes by reading the page",
  ],
  "pin-notes": [
    [
      scenario(
        "Unpin",
        [
          type("#note", "a"),
          click("#add"),
          type("#note", "b"),
          click("#add"),
          click("#list li:last-child .pin"),
          click("#list li:first-child .pin"),
        ],
        [
          { selector: "#list li:first-child .t", text: "a" },
          { selector: "#list li.pinned", exists: false },
        ],
      ),
      scenario("Blank ignored", [click("#add")], [{ selector: "#list li", count: 0 }]),
      scenario(
        "Three notes, pin the last",
        [
          type("#note", "a"),
          click("#add"),
          type("#note", "b"),
          click("#add"),
          type("#note", "c"),
          click("#add"),
          click("#list li:last-child .pin"),
        ],
        [
          { selector: "#list li:first-child .t", text: "c" },
          { selector: "#list li:nth-child(2) .t", text: "a" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [text, setText] = useState("");\n  const [notes, setNotes] = useState([]);\n  const add = () => {\n    if (!text.trim()) return;\n    setNotes([...notes, { id: notes.length + 1, text: text.trim(), pinned: false }]);\n    setText("");\n  };\n  const pin = (id) => setNotes(notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));\n  const shown = [...notes.filter((n) => n.pinned), ...notes.filter((n) => !n.pinned)];\n  return (\n    <main>\n      <input id="note" value={text} onChange={(e) => setText(e.target.value)} />\n      <button id="add" onClick={add}>Add</button>\n      <ul id="list">\n        {shown.map((n) => (\n          <li key={n.id} className={n.pinned ? "pinned" : ""}>\n            <span className="t">{n.text}</span> <button className="pin" onClick={() => pin(n.id)}>Pin</button>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Moving the array item to the front and losing its place when unpinned",
  ],
  "colour-mixer": [
    [
      scenario(
        "All three",
        [type("#r", "10"), type("#g", "20"), type("#b", "30")],
        [{ selector: "#rgb", text: "rgb(10, 20, 30)" }],
      ),
      scenario("Max", [type("#g", "255")], [{ selector: "#rgb", text: "rgb(0, 255, 0)" }]),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [r, setR] = useState(0);\n  const [g, setG] = useState(0);\n  const [b, setB] = useState(0);\n  return (\n    <main>\n      <input id="r" type="range" min="0" max="255" value={r} onChange={(e) => setR(Number(e.target.value))} />\n      <input id="g" type="range" min="0" max="255" value={g} onChange={(e) => setG(Number(e.target.value))} />\n      <input id="b" type="range" min="0" max="255" value={b} onChange={(e) => setB(Number(e.target.value))} />\n      <p id="rgb">rgb({r}, {g}, {b})</p>\n    </main>\n  );\n}\n',
    "Keeping the three numbers as one string",
  ],
  "open-modal": [
    [
      scenario(
        "Close it",
        [click("#open"), click("#close")],
        [{ selector: "#modal", exists: false }],
      ),
      scenario(
        "Open again",
        [click("#open"), click("#close"), click("#open")],
        [{ selector: "#modal", exists: true }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [open, setOpen] = useState(false);\n  return (\n    <main>\n      <button id="open" onClick={() => setOpen(true)}>Open</button>\n      {open && (\n        <div id="modal">\n          <p>Hello!</p>\n          <button id="close" onClick={() => setOpen(false)}>Close</button>\n        </div>\n      )}\n    </main>\n  );\n}\n',
    "Hiding it with CSS only, so it stays in the page",
  ],
  "limit-warning": [
    [
      scenario(
        "Plenty left",
        [type("#t", "ten chars!!")],
        [
          { selector: "#left", text: "9 left" },
          { selector: "#left.warn", exists: false },
        ],
      ),
      scenario(
        "Cut at 20",
        [type("#t", "abcdefghijklmnopqrstuvwxyz")],
        [
          { selector: "#left", text: "0 left" },
          { selector: "#t", value: "abcdefghijklmnopqrst" },
        ],
      ),
      scenario(
        "Exactly five left",
        [type("#t", "123456789012345")],
        [{ selector: "#left", hasClass: "warn" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [t, setT] = useState("");\n  const left = 20 - t.length;\n  return (\n    <main>\n      <textarea id="t" value={t} onChange={(e) => setT(e.target.value.slice(0, 20))} />\n      <p id="left" className={left <= 5 ? "warn" : ""}>{left} left</p>\n    </main>\n  );\n}\n',
    "Counting words instead of characters",
  ],
  "todo-filter": [
    [
      scenario(
        "Only open",
        [click("#open")],
        [
          { selector: "#list li", count: 2 },
          { selector: "#list li", text: "Read" },
          { selector: "#all.on", exists: false },
        ],
      ),
      scenario(
        "Back to all",
        [click("#done"), click("#all")],
        [
          { selector: "#list li", count: 4 },
          { selector: "#done.on", exists: false },
        ],
      ),
    ],
    'import { useState } from "react";\n\nconst TODOS = [\n  { text: "Read", done: false },\n  { text: "Code", done: true },\n  { text: "Rest", done: false },\n  { text: "Test", done: true },\n];\n\nexport default function App() {\n  const [filter, setFilter] = useState("all");\n  const shown = TODOS.filter((t) => filter === "all" || (filter === "done" ? t.done : !t.done));\n  return (\n    <main>\n      <button id="all" className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>All</button>\n      <button id="done" className={filter === "done" ? "on" : ""} onClick={() => setFilter("done")}>Done</button>\n      <button id="open" className={filter === "open" ? "on" : ""} onClick={() => setFilter("open")}>Open</button>\n      <ul id="list">\n        {shown.map((t) => (\n          <li key={t.text}>{t.text}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Removing items from TODOS when filtering",
  ],
  "cart-quantities": [
    [
      scenario(
        "A pen and a book",
        [click("#list li:nth-child(1) .plus"), click("#list li:nth-child(2) .plus")],
        [{ selector: "#total", text: "Total: 60" }],
      ),
      scenario(
        "Never below zero",
        [click("#list li:nth-child(1) .minus"), click("#list li:nth-child(1) .minus")],
        [
          { selector: "#list li:nth-child(1) .qty", text: "0" },
          { selector: "#total", text: "Total: 0" },
        ],
      ),
      scenario(
        "Take one off",
        [...times(3, "#list li:nth-child(2) .plus"), click("#list li:nth-child(2) .minus")],
        [{ selector: "#total", text: "Total: 100" }],
      ),
    ],
    'import { useState } from "react";\n\nconst PRODUCTS = [\n  { name: "Pen", price: 10 },\n  { name: "Book", price: 50 },\n];\n\nexport default function App() {\n  const [qty, setQty] = useState(PRODUCTS.map(() => 0));\n  const change = (i, by) => setQty(qty.map((q, j) => (j === i ? Math.max(0, q + by) : q)));\n  const total = PRODUCTS.reduce((sum, p, i) => sum + p.price * qty[i], 0);\n  return (\n    <main>\n      <ul id="list">\n        {PRODUCTS.map((p, i) => (\n          <li key={p.name}>\n            {p.name} <button className="minus" onClick={() => change(i, -1)}>-</button>\n            <span className="qty">{qty[i]}</span>\n            <button className="plus" onClick={() => change(i, 1)}>+</button>\n          </li>\n        ))}\n      </ul>\n      <p id="total">Total: {total}</p>\n    </main>\n  );\n}\n',
    "Storing the total and forgetting to update it on minus",
  ],
  "like-posts": [
    [
      scenario(
        "Unlike",
        [...times(2, "#list li:nth-child(2) .like")],
        [{ selector: "#list li:nth-child(2) .like", text: "Like 7" }],
      ),
      scenario(
        "Both",
        [click("#list li:nth-child(1) .like"), click("#list li:nth-child(2) .like")],
        [{ selector: "#list li:nth-child(2) .like", text: "Unlike 8" }],
      ),
    ],
    'import { useState } from "react";\n\nconst POSTS = [\n  { id: 1, title: "Exam tips", likes: 3 },\n  { id: 2, title: "Study plan", likes: 7 },\n];\n\nexport default function App() {\n  const [liked, setLiked] = useState([]);\n  const toggle = (id) => setLiked(liked.includes(id) ? liked.filter((x) => x !== id) : [...liked, id]);\n  return (\n    <main>\n      <ul id="list">\n        {POSTS.map((p) => {\n          const on = liked.includes(p.id);\n          return (\n            <li key={p.id}>\n              {p.title} <button className="like" onClick={() => toggle(p.id)}>{on ? "Unlike" : "Like"} {p.likes + (on ? 1 : 0)}</button>\n            </li>\n          );\n        })}\n      </ul>\n    </main>\n  );\n}\n',
    "Sharing one liked flag between all posts",
  ],
  palindrome: [
    [
      scenario(
        "Not one",
        [type("#w", "Witness")],
        [
          { selector: "#rev", text: "ssentiW" },
          { selector: "#pal", text: "Not a palindrome" },
        ],
      ),
      scenario("Single letter", [type("#w", "a")], [{ selector: "#pal", text: "Palindrome" }]),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [w, setW] = useState("");\n  const rev = w.split("").reverse().join("");\n  const pal = w === "" ? "" : rev.toLowerCase() === w.toLowerCase() ? "Palindrome" : "Not a palindrome";\n  return (\n    <main>\n      <input id="w" value={w} onChange={(e) => setW(e.target.value)} />\n      <p id="rev">{rev}</p>\n      <p id="pal">{pal}</p>\n    </main>\n  );\n}\n',
    "Calling an empty word a palindrome",
  ],
  "vowel-count": [
    [
      scenario("Capitals count", [type("#w", "AEIOU")], [{ selector: "#n", text: "Vowels: 5" }]),
      scenario("None", [type("#w", "rhythm")], [{ selector: "#n", text: "Vowels: 0" }]),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [w, setW] = useState("");\n  const n = w.toLowerCase().split("").filter((ch) => "aeiou".includes(ch)).length;\n  return (\n    <main>\n      <input id="w" value={w} onChange={(e) => setW(e.target.value)} />\n      <p id="n">Vowels: {n}</p>\n    </main>\n  );\n}\n',
    "Forgetting capital letters",
  ],
  "fizzbuzz-list": [
    [
      scenario("FizzBuzz", [], [{ selector: "#list li:nth-child(15)", text: "FizzBuzz" }]),
      scenario(
        "A plain number",
        [],
        [
          { selector: "#list li:nth-child(7)", text: "7" },
          { selector: "#list li:nth-child(1)", text: "1" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const items = Array.from({ length: 15 }, (_, i) => i + 1);\n  const label = (n) => (n % 15 === 0 ? "FizzBuzz" : n % 3 === 0 ? "Fizz" : n % 5 === 0 ? "Buzz" : String(n));\n  return (\n    <main>\n      <ul id="list">\n        {items.map((n) => (\n          <li key={n}>{label(n)}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Checking 3 before 15, so 15 shows Fizz",
  ],
  "times-table": [
    [
      scenario("Empty box", [type("#n", "")], [{ selector: "#rows li", count: 0 }]),
      scenario(
        "Middle row",
        [type("#n", "9")],
        [{ selector: "#rows li:nth-child(4)", text: "9 x 4 = 36" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [n, setN] = useState("2");\n  const rows = n === "" ? [] : Array.from({ length: 10 }, (_, i) => i + 1);\n  return (\n    <main>\n      <input id="n" type="number" value={n} onChange={(e) => setN(e.target.value)} />\n      <ul id="rows">\n        {rows.map((i) => (\n          <li key={i}>{n} x {i} = {Number(n) * i}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Starting the state at the number 2 and then comparing with an empty string",
  ],
  "average-marks": [
    [
      scenario(
        "Rounded",
        [
          type("#m", "70"),
          click("#add"),
          type("#m", "90"),
          click("#add"),
          type("#m", "85"),
          click("#add"),
        ],
        [{ selector: "#avg", text: "Average 81.7" }],
      ),
      scenario(
        "Blank is ignored",
        [click("#add")],
        [
          { selector: "#list li", count: 0 },
          { selector: "#avg", text: "No marks" },
        ],
      ),
      scenario(
        "The box clears",
        [type("#m", "50"), click("#add")],
        [{ selector: "#m", value: "" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [m, setM] = useState("");\n  const [marks, setMarks] = useState([]);\n  const add = () => {\n    if (m === "") return;\n    setMarks([...marks, Number(m)]);\n    setM("");\n  };\n  const avg = marks.reduce((a, b) => a + b, 0) / marks.length;\n  return (\n    <main>\n      <input id="m" type="number" value={m} onChange={(e) => setM(e.target.value)} />\n      <button id="add" onClick={add}>Add</button>\n      <ul id="list">\n        {marks.map((x, i) => (\n          <li key={i}>{x}</li>\n        ))}\n      </ul>\n      <p id="avg">{marks.length === 0 ? "No marks" : `Average ${avg.toFixed(1)}`}</p>\n    </main>\n  );\n}\n',
    "Dividing by zero when there are no marks",
  ],
  "tip-buttons": [
    [
      scenario(
        "20 percent",
        [type("#bill", "200"), click("#t20")],
        [
          { selector: "#total", text: "Total: 240.00" },
          { selector: "#t10.on", exists: false },
          { selector: "#t20", hasClass: "on" },
        ],
      ),
      scenario(
        "15 percent",
        [type("#bill", "99"), click("#t15")],
        [{ selector: "#total", text: "Total: 113.85" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [bill, setBill] = useState("");\n  const [tip, setTip] = useState(10);\n  const total = Number(bill) * (1 + tip / 100);\n  const btn = (n) => (\n    <button id={"t" + n} className={tip === n ? "on" : ""} onClick={() => setTip(n)}>{n}%</button>\n  );\n  return (\n    <main>\n      <input id="bill" type="number" value={bill} onChange={(e) => setBill(e.target.value)} />\n      {btn(10)}\n      {btn(15)}\n      {btn(20)}\n      <p id="total">Total: {total.toFixed(2)}</p>\n    </main>\n  );\n}\n',
    "Adding the percentage number to the bill",
  ],
  "unit-toggle": [
    [scenario("Back", [...times(2, "#unit")], [{ selector: "#temp", text: "100°C" }])],
    'import { useState } from "react";\n\nexport default function App() {\n  const [f, setF] = useState(false);\n  const c = 100;\n  return (\n    <main>\n      <p id="temp">{f ? `${(c * 9) / 5 + 32}°F` : `${c}°C`}</p>\n      <button id="unit" onClick={() => setF(!f)}>{f ? "Show °C" : "Show °F"}</button>\n    </main>\n  );\n}\n',
    "Storing the converted number in state",
  ],
  "chips-filter": [
    [
      scenario(
        "Fruit and veg",
        [click("#fruit"), click("#veg")],
        [{ selector: "#list li", count: 3 }],
      ),
      scenario(
        "All off again",
        [click("#fruit"), click("#fruit")],
        [
          { selector: "#list li", count: 4 },
          { selector: "#fruit.on", exists: false },
        ],
      ),
      scenario(
        "Grain only",
        [click("#grain")],
        [
          { selector: "#list li", count: 1 },
          { selector: "#list li", text: "Rice" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nconst ITEMS = [\n  { name: "Mango", kind: "fruit" },\n  { name: "Okra", kind: "veg" },\n  { name: "Guava", kind: "fruit" },\n  { name: "Rice", kind: "grain" },\n];\n\nexport default function App() {\n  const [on, setOn] = useState([]);\n  const flip = (kind) => setOn(on.includes(kind) ? on.filter((k) => k !== kind) : [...on, kind]);\n  const shown = on.length === 0 ? ITEMS : ITEMS.filter((item) => on.includes(item.kind));\n  const chip = (kind) => (\n    <button id={kind} className={on.includes(kind) ? "on" : ""} onClick={() => flip(kind)}>{kind}</button>\n  );\n  return (\n    <main>\n      {chip("fruit")}\n      {chip("veg")}\n      {chip("grain")}\n      <ul id="list">\n        {shown.map((item) => (\n          <li key={item.name}>{item.name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Hiding everything when no chip is on",
  ],
  "rating-average": [
    [
      scenario(
        "Two ratings",
        [click("#stars button:nth-child(5)"), click("#stars button:nth-child(3)")],
        [{ selector: "#avg", text: "Average 4.0 (2 ratings)" }],
      ),
      scenario(
        "Rounding",
        [
          click("#stars button:nth-child(5)"),
          click("#stars button:nth-child(4)"),
          click("#stars button:nth-child(4)"),
        ],
        [{ selector: "#avg", text: "Average 4.3 (3 ratings)" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [ratings, setRatings] = useState([]);\n  const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;\n  return (\n    <main>\n      <div id="stars">\n        {[1, 2, 3, 4, 5].map((n) => (\n          <button key={n} className="r" onClick={() => setRatings([...ratings, n])}>{n}</button>\n        ))}\n      </div>\n      <p id="avg">\n        {ratings.length === 0 ? "No ratings" : `Average ${avg.toFixed(1)} (${ratings.length} ${ratings.length === 1 ? "rating" : "ratings"})`}\n      </p>\n    </main>\n  );\n}\n',
    "Keeping only the last rating",
  ],
  "inline-edit": [
    [
      scenario(
        "Save the change",
        [click("#list li:first-child .edit"), type(".e", "Read twice"), click(".save")],
        [
          { selector: "#list li:first-child .t", text: "Read twice" },
          { selector: ".e", exists: false },
        ],
      ),
      scenario(
        "An empty draft keeps the text",
        [click("#list li:first-child .edit"), type(".e", "   "), click(".save")],
        [{ selector: "#list li:first-child .t", text: "Read" }],
      ),
      scenario(
        "The other item is untouched",
        [click("#list li:first-child .edit"), type(".e", "X"), click(".save")],
        [{ selector: "#list li:last-child .t", text: "Code" }],
      ),
    ],
    'import { useState } from "react";\n\nconst TASKS = ["Read", "Code"];\n\nexport default function App() {\n  const [tasks, setTasks] = useState(TASKS);\n  const [editing, setEditing] = useState(null);\n  const [draft, setDraft] = useState("");\n  const start = (i) => {\n    setEditing(i);\n    setDraft(tasks[i]);\n  };\n  const save = () => {\n    if (draft.trim()) setTasks(tasks.map((t, i) => (i === editing ? draft.trim() : t)));\n    setEditing(null);\n  };\n  return (\n    <main>\n      <ul id="list">\n        {tasks.map((t, i) => (\n          <li key={i}>\n            {editing === i ? (\n              <>\n                <input className="e" value={draft} onChange={(e) => setDraft(e.target.value)} />\n                <button className="save" onClick={save}>Save</button>\n              </>\n            ) : (\n              <>\n                <span className="t">{t}</span> <button className="edit" onClick={() => start(i)}>Edit</button>\n              </>\n            )}\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n',
    "Editing the task in place while typing, so Save can't be undone",
  ],
  "undo-last": [
    [
      scenario(
        "Undo all",
        [type("#w", "a"), click("#add"), type("#w", "b"), click("#add"), ...times(2, "#undo")],
        [
          { selector: "#list li", count: 0 },
          { selector: "#undo", disabled: true },
        ],
      ),
      scenario("Blank ignored", [click("#add")], [{ selector: "#list li", count: 0 }]),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [w, setW] = useState("");\n  const [items, setItems] = useState([]);\n  const add = () => {\n    if (!w.trim()) return;\n    setItems([...items, w.trim()]);\n    setW("");\n  };\n  return (\n    <main>\n      <input id="w" value={w} onChange={(e) => setW(e.target.value)} />\n      <button id="add" onClick={add}>Add</button>\n      <ul id="list">\n        {items.map((x, i) => (\n          <li key={i}>{x}</li>\n        ))}\n      </ul>\n      <button id="undo" disabled={items.length === 0} onClick={() => setItems(items.slice(0, -1))}>Undo</button>\n    </main>\n  );\n}\n',
    "Using pop(), which changes the array in place",
  ],
  "move-lists": [
    [
      scenario(
        "Send it back in order",
        [click("#shop li:first-child"), click("#cart li:first-child")],
        [
          { selector: "#shop li", count: 3 },
          { selector: "#shop li", text: "Pen" },
          { selector: "#n", text: "Cart: 0" },
        ],
      ),
      scenario(
        "Two in the cart",
        [click("#shop li:nth-child(2)"), click("#shop li:nth-child(2)")],
        [
          { selector: "#cart li", count: 2 },
          { selector: "#shop li", text: "Pen" },
        ],
      ),
    ],
    'import { useState } from "react";\n\nconst GOODS = ["Pen", "Book", "Bag"];\n\nexport default function App() {\n  const [cart, setCart] = useState([]);\n  const shop = GOODS.filter((g) => !cart.includes(g));\n  return (\n    <main>\n      <ul id="shop">\n        {shop.map((g) => (\n          <li key={g} onClick={() => setCart([...cart, g])}>{g}</li>\n        ))}\n      </ul>\n      <ul id="cart">\n        {cart.map((g) => (\n          <li key={g} onClick={() => setCart(cart.filter((x) => x !== g))}>{g}</li>\n        ))}\n      </ul>\n      <p id="n">Cart: {cart.length}</p>\n    </main>\n  );\n}\n',
    "Keeping two lists in state that fall out of sync",
  ],
  "login-check": [
    [
      scenario(
        "Wrong password",
        [type("#user", "asha"), type("#pw", "nope"), { submit: "#f" }],
        [{ selector: "#msg", text: "Wrong username or password" }],
      ),
      scenario("Empty", [{ submit: "#f" }], [{ selector: "#msg", text: "Enter both fields" }]),
      scenario(
        "One field only",
        [type("#user", "asha"), { submit: "#f" }],
        [{ selector: "#msg", text: "Enter both fields" }],
      ),
      scenario(
        "Typing alone does not log in",
        [type("#user", "asha"), type("#pw", "wit123")],
        [{ selector: "#msg", text: "" }],
      ),
    ],
    'import { useState } from "react";\n\nexport default function App() {\n  const [user, setUser] = useState("");\n  const [pw, setPw] = useState("");\n  const [msg, setMsg] = useState("");\n  const submit = (e) => {\n    e.preventDefault();\n    if (!user || !pw) setMsg("Enter both fields");\n    else if (user === "asha" && pw === "wit123") setMsg(`Welcome, ${user}!`);\n    else setMsg("Wrong username or password");\n  };\n  return (\n    <main>\n      <form id="f" onSubmit={submit}>\n        <input id="user" value={user} onChange={(e) => setUser(e.target.value)} />\n        <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} />\n        <button>Log in</button>\n      </form>\n      <p id="msg">{msg}</p>\n    </main>\n  );\n}\n',
    "Checking the login on every keystroke",
  ],
};

export const reactPractice3Private: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, [hidden, solution, mistake]]) => [
    practiceId("react", slug),
    pageSecret({ hidden, solution: app(solution), mistakes: [mistake] }),
  ]),
);
