import { h, jsx, js, list, p, scenario, scenarioWith, tip, warn } from "../helpers.js";
import { a, cap, listOf, people, readme, some, STYLES, words, type StackFamily } from "./kit.js";
import type { Domain } from "../repo/domains.js";

/** The React rounds: six kinds of ticket, each for four companies. */

const start = (extra: Record<string, string>) => ({ ...extra, "styles.css": STYLES });
const ROW = (d: Domain) => {
  const { T, C, N } = words(d);
  return { T, C, N, unit: d.num.label };
};

/* --------------------------------------------------------------------------- 1: find */

const find: StackFamily = {
  id: "find",
  kind: "extend",
  stack: "react",
  difficulty: "medium",
  minutes: 35,
  domains: ["books", "movies", "courses", "plants"],
  title: (d) => `Find ${a(d.one)} quickly`,
  hook: (d) => `Add a search box, a filter and a count to ${d.company}'s list of ${d.path}.`,
  skills: ["React State", "Derived Data", "Forms"],
  write: ["App.jsx", "components/Toolbar.jsx", "lib/find.js"],
  starter: (d) => {
    const { P, ONE, T, C, F } = words(d);
    const { N, unit } = ROW(d);
    return start({
      "README.md": readme(
        d,
        `This page lists our ${P}.`,
        `## Files

- \`App.jsx\`: the page. It holds the list.
- \`components/Toolbar.jsx\`: the row above the list. It's empty so far.
- \`components/Card.jsx\`: one ${ONE}.
- \`lib/find.js\`: works out which ${P} to show.
- \`data/${P}.js\`: the ${P}.

## The ids the page needs

- \`#query\`: the search box
- \`#category\`: the select, with "all" as its first value
- \`#only\`: the checkbox "${cap(d.flag.label)}"
- \`#count\`: "3 of 12 ${P}"
- \`#none\`: shown when nothing fits, with the button \`#clear\` inside`,
      ),
      [`data/${P}.js`]: `export const ${P} = [\n${listOf(some(d, 12))}\n];\n\nexport const CATEGORIES = ${JSON.stringify(d.cat.values)};\n`,
      "lib/find.js": `// Which ${P} fit what the visitor asked for? Give back a new list.\nexport function find(${P}, filters) {\n  return ${P};\n}\n`,
      "components/Card.jsx": `export function Card({ item }) {\n  return (\n    <li>\n      <b>{item.${T}}</b>\n      <small>\n        {item.${C}}, {item.${N}} ${unit}\n        {item.${F} ? ", ${d.flag.label}" : ""}\n      </small>\n    </li>\n  );\n}\n`,
      "components/Toolbar.jsx": `// The search box, the category and the checkbox belong here.\nexport function Toolbar() {\n  return <div className="row"></div>;\n}\n`,
      "App.jsx": `import { ${P} } from "./data/${P}.js";\nimport { Card } from "./components/Card.jsx";\nimport { Toolbar } from "./components/Toolbar.jsx";\n\nexport default function App() {\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <Toolbar />\n      <ul>\n        {${P}.map((item) => (\n          <Card key={item.id} item={item} />\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    });
  },
  visible: (d) => {
    const all = some(d, 12);
    const word = String(all[3]?.[d.title]).slice(0, 5);
    const hits = all.filter((row) =>
      String(row[d.title]).toLowerCase().includes(word.toLowerCase()),
    ).length;
    return [
      scenario(
        `Every ${d.one} shows at first, with the count`,
        [],
        [
          { selector: "li", count: 12 },
          { selector: "#count", text: `12 of 12 ${d.path}` },
        ],
      ),
      scenario(
        `Searching for "${word.toUpperCase()}" ignores capitals`,
        [{ type: "#query", text: word.toUpperCase() }],
        [
          { selector: "li", count: hits },
          { selector: "li", includes: String(all[3]?.[d.title]) },
        ],
      ),
      scenario(
        `Choosing ${d.cat.values[1]} shows only those`,
        [{ select: "#category", value: d.cat.values[1] }],
        [
          { selector: "li", count: 4 },
          { selector: "#count", text: `4 of 12 ${d.path}` },
        ],
      ),
    ];
  },
  hints: [
    "What has the visitor chosen? Only that is state. Which rows to show follows from it, so work it out while drawing.",
    "Keep one object { query, category, only } in App, hand it to the toolbar together with a function to change it, and give it to find().",
    "In find(), trim the query and turn both sides into small letters. A row stays if all three questions are answered with yes.",
  ],
  plan: [
    "Keep what the visitor chose as state in App",
    "Fill the toolbar: search box, select and checkbox, all controlled",
    "Write find() and test it with each filter alone, then together",
    "Show the count, and what to do when nothing fits",
  ],
  tour: [
    ["App.jsx", "The page, and the place for the state"],
    ["components/Toolbar.jsx", "Empty: your search box and filters"],
    ["components/Card.jsx", "One row"],
    ["lib/find.js", "Which rows fit"],
  ],
  room: (d) => {
    const { P, C, F } = words(d);
    return {
      story: [
        `${d.company} shows ${d.about} as one long list. People scroll, give up and call.`,
        "They want a search box, a category and one checkbox above the list. Everything happens in the page. The server stays as it is.",
      ],
      goals: [
        `You find ${a(d.one)} in a few seconds.`,
        "It's always clear why a list is short or empty.",
      ],
      must: [
        "The search ignores capitals, and spaces before and after.",
        `The search, \`${C}\` and \`${F}\` work together: a row has to fit all of them.`,
        `Show how many fit, as in \`3 of 12 ${P}\`.`,
        "If nothing fits, say so and offer a button that clears all filters.",
      ],
      theory: [
        h("State, or worked out?"),
        p(
          "State is what you can't work out from anything else: here, what the visitor typed and chose. The list that fits **follows** from it. If you keep that list as state too, you have two truths, and one day they disagree.",
        ),
        jsx(
          "const [filters, setFilters] = useState(EMPTY);\nconst shown = find(items, filters);   // worked out each time, never stored",
        ),
        h("State goes up"),
        p(
          "The toolbar changes the filters and the list reads them. Both are children of `App`, so the state lives there. It goes down as a prop, and the changes come back through a function.",
        ),
        jsx(
          "<input\n  value={filters.query}\n  onChange={(event) => onChange({ ...filters, query: event.target.value })}\n/>",
        ),
        tip(
          "For 12 rows, or for 1,000, filtering takes less than a millisecond. There's no need to remember the result.",
        ),
      ],
      client: [
        ...people(d),
        [
          "Where to search",
          "which field, what fields, search in, only title",
          `Only in the ${d.title}. Searching everywhere confused people when we tried it.`,
        ],
        ["Order", "order, sort, sorted, ranking", "Leave the order alone, please."],
      ],
      traps: [
        "Someone types two spaces. That isn't a search.",
        "The clear button has to empty the box and the select on screen too, not only the list.",
      ],
      examples: [
        [
          "Type `  QUI  ` or `qui`",
          "The same rows both times",
          "Spaces around it and capitals don't matter.",
        ],
        [
          `Choose ${d.cat.values[0]} and tick the box`,
          `Only ${d.cat.values[0]} that are ${d.flag.label}`,
          "Two filters together are stricter than one. That's what people expect.",
        ],
      ],
      bad: [
        "The list is empty, and the page says nothing",
        "The visitor takes the page for broken. Say what happened, and give them one click out of it.",
      ],
      play: [
        [
          "Look for one yourself",
          `Start it and find “${String(some(d, 12)[8]?.[d.title])}”. How long does it take on a phone?`,
          [],
          "You have to read nine rows. With 300 rows, nobody would.",
        ],
        [
          "Count the truths",
          "Where does the page keep its rows today? How many places would know about them after your change?",
          [],
          "One: the data. The shown rows are worked out from it, so they can't be out of date.",
        ],
      ],
      needs: [
        [
          "The visitor",
          ["user"],
          "visitor, user, person, customer",
          "Everything starts with what they type.",
        ],
        [
          "The state in App",
          ["memory", "app", "data"],
          "state, filters, query",
          "One owner for the filters.",
        ],
        [
          "The toolbar",
          ["app", "tool"],
          "toolbar, search, box, filters",
          "Shows the state and asks for changes.",
        ],
        [
          "Working out the rows",
          ["tool", "app"],
          "find, work out, derive, filter",
          "Not stored, worked out.",
        ],
        [
          "The list with its empty message",
          ["app"],
          "list, cards, count, empty",
          "What the visitor sees.",
        ],
      ],
      board: [
        [
          "user:Visitor types",
          "app:Toolbar",
          "memory:Filters in App",
          "tool:find() works out the rows",
          "app:List, count, empty message",
        ],
      ],
      ask: [
        [
          "state, where",
          "In `App`. The toolbar and the list both need it, and App is their nearest shared parent.",
        ],
        [
          "clear, reset",
          "Set the filters back to the same empty object that you started with. Controlled inputs follow by themselves.",
        ],
      ],
      changes: [
        {
          title: "Match the text",
          file: "lib/find.js",
          code: `  const wanted = filters.query.trim().toLowerCase();\n  return ${P}.filter((item) => item.${d.title}.toLowerCase().includes(wanted));`,
          replaces: [`return ${P};`],
          note: "Finds rows whose text holds the query. The category and the checkbox are still missing, and App has to pass the filters.",
        },
        {
          title: "Keep the shown rows as state",
          file: "App.jsx",
          code: `import { useState } from "react";\nimport { ${P} } from "./data/${P}.js";\nimport { find } from "./lib/find.js";\nimport { Card } from "./components/Card.jsx";\n\nexport default function App() {\n  const [query, setQuery] = useState("");\n  const [shown, setShown] = useState(${P});\n  const search = (text) => {\n    setQuery(text);\n    setShown(find(${P}, { query }));\n  };`,
          replaces: [
            `import { ${P} } from "./data/${P}.js";`,
            'import { Card } from "./components/Card.jsx";',
            'import { Toolbar } from "./components/Toolbar.jsx";',
            "",
            "export default function App() {",
          ],
          note: "Searches whenever the text changes, and keeps the result.",
          flaw: "It searches with `query`, which still holds the text from before this key, so the list is always one letter behind. Work the rows out while drawing, and there's nothing to get out of step.",
        },
      ],
      defend: [
        [
          "Why aren't the filtered rows state?",
          [
            [
              "They follow from the data and the filters",
              "follow",
              "derive*",
              "work* out",
              "computed",
              "calculat*",
              "from the",
            ],
            [
              "Two copies get out of step",
              "two",
              "out of step",
              "sync",
              "stale",
              "disagree",
              "behind",
              "duplicate",
            ],
          ],
          "They follow from the data and the filters, so I work them out while drawing. If I stored them too, there would be two truths that can get out of step, for example one letter behind.",
        ],
        [
          `The list grows to 20,000 ${P}. What breaks first, and what do you do?`,
          [
            ["Drawing or loading so many rows is slow", "draw*", "render*", "dom", "slow", "load*"],
            [
              "Show only some of them",
              "page*",
              "virtual*",
              "window*",
              "only some",
              "first 50",
              "limit",
            ],
            ["Or search on the server", "server", "api", "backend", "database"],
          ],
          "The filtering is still fast. Drawing 20,000 rows is slow, and so is loading them. I'd first show only one page or a virtual list. Then I'd move the search to the server, so the phone never downloads all of them.",
        ],
      ],
    };
  },
};

/* --------------------------------------------------------------------------- 2: form */

const form: StackFamily = {
  id: "form",
  kind: "feature",
  stack: "react",
  difficulty: "medium",
  minutes: 40,
  domains: ["events", "recipes", "workshops", "podcasts"],
  title: (d) => `A form to add ${a(d.one)}`,
  hook: () => `Check it, send it, and show what the server says, without losing what was typed.`,
  skills: ["React Forms", "Fetch", "Validation"],
  write: ["App.jsx", "components/AddForm.jsx", "lib/check.js"],
  starter: (d) => {
    const { P, ONE, T, C, N, CATS } = words(d);
    return start({
      "README.md": readme(
        d,
        `This page lists our ${P} and will let the team add one.`,
        `## Files

- \`App.jsx\`: the page. It loads the list from \`GET /api/${P}\`.
- \`components/AddForm.jsx\`: the form. It has its fields and does nothing yet.
- \`lib/check.js\`: finds mistakes before anything is sent.

## The server

\`POST /api/${P}\` takes \`{ "${T}": "...", "${C}": "...", "${N}": 40 }\`. \`${N}\` is a number.

- \`201\` with the saved ${ONE}
- \`409\` with \`{ "error": "..." }\` when it exists already

## Messages

- \`#${T}-error\`: "Give it a ${T}"
- \`#${N}-error\`: "Enter a whole number of 1 or more"
- \`#form-error\`: what the server said, or "Can't reach the server. Try again."`,
      ),
      "lib/check.js": `// What's wrong with these values? Give back { field: message }, or {} if all is well.\nexport function check(values) {\n  return {};\n}\n`,
      "components/AddForm.jsx": `import { useState } from "react";\n\nconst CATEGORIES = ${CATS};\nconst EMPTY = { ${T}: "", ${C}: CATEGORIES[0], ${N}: "" };\n\nexport function AddForm({ onAdded }) {\n  const [values, setValues] = useState(EMPTY);\n  const change = (event) => setValues({ ...values, [event.target.name]: event.target.value });\n\n  const submit = (event) => {\n    event.preventDefault();\n  };\n\n  return (\n    <form id="add" onSubmit={submit} noValidate>\n      <label>\n        ${cap(T)}\n        <input id="${T}" name="${T}" value={values.${T}} onChange={change} />\n      </label>\n      <label>\n        ${cap(C)}\n        <select id="${C}" name="${C}" value={values.${C}} onChange={change}>\n          {CATEGORIES.map((name) => (\n            <option key={name} value={name}>\n              {name}\n            </option>\n          ))}\n        </select>\n      </label>\n      <label>\n        ${cap(d.num.label)}\n        <input id="${N}" name="${N}" inputMode="numeric" value={values.${N}} onChange={change} />\n      </label>\n      <button id="save" type="submit">\n        Add\n      </button>\n    </form>\n  );\n}\n`,
      "App.jsx": `import { useEffect, useState } from "react";\nimport { AddForm } from "./components/AddForm.jsx";\n\nexport default function App() {\n  const [items, setItems] = useState([]);\n\n  useEffect(() => {\n    fetch("/api/${P}")\n      .then((response) => response.json())\n      .then((data) => setItems(data.items));\n  }, []);\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <AddForm />\n      <ul>\n        {items.map((item) => (\n          <li key={item.id}>\n            <b>{item.${T}}</b>\n            <small>{item.${C}}</small>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    });
  },
  visible: (d) => formChecks(d).visible,
  hints: [
    "Follow one click on Add: check the values, stop if something is wrong, send, and then one of three things comes back.",
    "You need the errors, the server's message and whether it's saving as state. Clear the form only when the server said 201.",
    `fetch only fails when there's no answer at all. For a 409, look at response.ok yourself. And turn the number field into a number before you send it.`,
  ],
  plan: [
    "Write check() and show its messages beside the fields",
    "Send the values, with the number as a number",
    "Tell the three endings apart: saved, refused, no answer",
    "Lock the button while it's saving",
    "Add the saved row to the list that App owns",
  ],
  tour: [
    ["App.jsx", "Loads and owns the list"],
    ["components/AddForm.jsx", "Fields, and an empty submit"],
    ["lib/check.js", "Finds mistakes, for you to write"],
  ],
  room: (d) => {
    const { P, ONE, T, N } = words(d);
    return {
      story: [
        `The team at ${d.company} adds ${P} by writing to a developer. That's you, and it's the fourth one today.`,
        "The form is drawn already, and does nothing. The server is ready.",
      ],
      goals: [
        "The team never has to write to you again.",
        "Nobody types the same thing twice because of an error.",
      ],
      must: [
        `Check \`${T}\` and \`${N}\` before sending, with the messages from the README, and send nothing while one is wrong.`,
        `While it's saving, the button says "Saving..." and can't be clicked.`,
        "After a 201, the new row stands in the list, and the form is empty.",
        "If the server refuses or can't be reached, show it and **keep** what was typed.",
      ],
      theory: [
        h("The three endings of a request"),
        list([
          "**Saved**: a status from 200 to 299.",
          "**Refused**: an answer with 400, 409 or 500. `fetch` does **not** treat that as an error.",
          "**No answer**: no network. Only this one makes `fetch` fail, so only this lands in `catch`.",
        ]),
        js(
          "const response = await fetch(url, options);\nif (!response.ok) { /* refused: read the message */ }",
        ),
        h("What an input gives you"),
        p(
          'An input always holds text. The server wants `40` and not `"40"`, so turn it into a number just before you send it, and not while the user is typing.',
        ),
        warn(
          "If two clicks reach the server, you get two rows. A locked button prevents that, and also shows that something is happening.",
        ),
      ],
      client: [
        ...people(d),
        [
          "When to show mistakes",
          "when, while typing, live, on blur, on submit",
          "When they press Add. Red text while you're still typing is rude.",
        ],
        [
          "Where the new row goes",
          "where, top, bottom, order, end",
          "At the end of the list is fine.",
        ],
      ],
      traps: [
        '`Number("")` is 0, not an error. An empty field needs its own check.',
        "A message from the last try must go away on the next one.",
      ],
      examples: [
        [
          `Press Add with everything empty`,
          `Both messages show, and nothing is sent`,
          "Show every mistake at once, so they can be corrected in one go.",
        ],
        [
          "The server answers 409",
          "Its message shows, and the fields still hold the text",
          "Usually one word has to change. Don't make them type the rest again.",
        ],
      ],
      bad: [
        "The form clears, and no row appears",
        "It cleared before the answer came. The server had refused it, and now the text is gone.",
      ],
      play: [
        [
          "Add one today",
          "Start it, fill in the form and press Add. What happens?",
          [],
          "Nothing. `preventDefault` keeps the page from reloading, and then the function ends.",
        ],
        [
          "Think of a slow network",
          "What would you do if the answer took five seconds and you saw nothing?",
          [],
          "Click again, like everyone. That's why the button has to be locked and say what it's doing.",
        ],
      ],
      needs: [
        [
          "The person with the form",
          ["user", "app"],
          "team, user, form, person",
          "What they type is precious.",
        ],
        [
          "The check in the page",
          ["check"],
          "check, valid, mistakes, errors",
          "It saves a trip to the server.",
        ],
        ["The request", ["app", "tool"], "post, send, request, server, save", "One at a time."],
        [
          "What happens when it's refused",
          ["check", "app"],
          "refused, 409, error, message, failed",
          "The ending that gets forgotten.",
        ],
        [
          "The list",
          ["app", "data", "memory"],
          "list, row, app",
          "App owns it, so App adds the row.",
        ],
      ],
      board: [
        [
          "user:Team fills in the form",
          "check:Check the fields",
          "tool:POST to the server",
          "check:Refused? Show the message",
          "app:App adds the row to the list",
        ],
      ],
      ask: [
        [
          "ok, status, 409",
          "`response.ok` is true for 200 to 299 only. A 409 is an answer, so `catch` never sees it.",
        ],
        [
          "list, onadded, parent",
          "`App` owns the list. Give the form a function, `onAdded`, and call it with the saved row.",
        ],
      ],
      changes: [
        {
          title: "Check the fields",
          file: "lib/check.js",
          code: `  const errors = {};\n  if (!values.${T}.trim()) errors.${T} = "Give it a ${T}";\n  if (!/^[1-9]\\d*$/.test(values.${N}.trim())) errors.${N} = "Enter a whole number of 1 or more";\n  return errors;`,
          replaces: ["return {};"],
          note: "Finds both mistakes. The form still has to call it and show the messages.",
        },
        {
          title: "Send the form",
          file: "components/AddForm.jsx",
          code: `  const submit = async (event) => {\n    event.preventDefault();\n    try {\n      const response = await fetch("/api/${P}", { method: "POST", body: JSON.stringify(values) });\n      onAdded(await response.json());\n      setValues(EMPTY);\n    } catch {\n      alert("Something went wrong");\n    }\n  };`,
          replaces: ["const submit = (event) => {", "event.preventDefault();", "};"],
          note: "Sends the values, adds the row and clears the form.",
          flaw: `A 409 isn't an exception, so the refusal lands in the list as if it were ${a(ONE)}, and the form is cleared. It also sends the number as text, and says nothing about JSON in the headers.`,
        },
      ],
      defend: [
        [
          "The server checks everything too. Why check in the page as well?",
          [
            [
              "Quick help without a request",
              "quick",
              "fast",
              "at once",
              "immediate*",
              "without a request",
              "no request",
              "round trip",
            ],
            [
              "The server's check is the one that protects the data",
              "server",
              "protect*",
              "trust",
              "bypass",
              "safety",
              "still needed",
            ],
          ],
          "The check in the page is there for the person: they see their mistakes at once, without a request. It protects nothing, as anyone can send a request without it. So the server's check is still needed.",
        ],
        [
          "What do you do if the answer never comes?",
          [
            ["A time limit", "timeout", "time limit", "abort*", "seconds", "after a while"],
            [
              "Unlock the button and keep the text",
              "unlock",
              "enable",
              "again",
              "keep",
              "text",
              "retry",
            ],
            [
              "It may have been saved all the same",
              "may have",
              "twice",
              "duplicate",
              "idempot*",
              "already saved",
            ],
          ],
          "I'd stop after about ten seconds with an AbortController, unlock the button, keep the text and say that it may not have worked. As the row may have been saved all the same, the server should recognise a second try, for example by a key that's sent along.",
        ],
      ],
    };
  },
};

export function formChecks(d: Domain) {
  const { P, T, C, N } = words(d);
  const items = some(d, 3);
  const [first] = items;
  const sent = { [T]: "Sunrise", [C]: d.cat.values[1], [N]: 40 };
  const saved = { id: 4, ...sent };
  const api = { [`GET /api/${P}`]: { body: { items } } };
  const fill = [
    { type: `#${T}`, text: " Sunrise " },
    { select: `#${C}`, value: d.cat.values[1] },
    { type: `#${N}`, text: "40" },
  ];
  const TAKEN = `That ${T} is taken`;
  return {
    visible: [
      scenarioWith(
        "Empty fields show both messages, and nothing is sent",
        [{ respond: true }, { submit: "#add" }],
        [
          { selector: `#${T}-error`, text: `Give it a ${T}` },
          { selector: `#${N}-error`, text: "Enter a whole number of 1 or more" },
          { selector: "li", count: 3 },
        ],
        { api },
      ),
      scenarioWith(
        "A good form is saved, joins the list and is emptied",
        [{ respond: true }, ...fill, { submit: "#add" }, { respond: true }],
        [
          { selector: "li", count: 4 },
          { selector: "li:nth-of-type(4) b", text: "Sunrise" },
          { selector: `#${T}`, value: "" },
        ],
        {
          api: { ...api, [`POST /api/${P}`]: { status: 201, body: saved } },
          sent: [{ method: "POST", url: `/api/${P}`, body: sent }],
        },
      ),
      scenarioWith(
        "A refusal shows the server's message and keeps the text",
        [
          { respond: true },
          { type: `#${T}`, text: String(first?.[T]) },
          { type: `#${N}`, text: "40" },
          { submit: "#add" },
          { respond: true },
        ],
        [
          { selector: "#form-error", text: TAKEN },
          { selector: `#${T}`, value: String(first?.[T]) },
          { selector: "li", count: 3 },
        ],
        { api: { ...api, [`POST /api/${P}`]: { status: 409, body: { error: TAKEN } } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "The button is locked while it saves",
        [
          { respond: true },
          ...fill,
          { submit: "#add" },
          {
            expect: [
              { selector: "#save", disabled: true },
              { selector: "#save", includes: "Saving" },
            ],
          },
          { respond: true },
        ],
        [{ selector: "#save", disabled: false }],
        { api: { ...api, [`POST /api/${P}`]: { status: 201, body: saved } } },
      ),
      scenarioWith(
        "Without an answer, it says so and unlocks the button",
        [{ respond: true }, ...fill, { submit: "#add" }, { respond: true }],
        [
          { selector: "#form-error", text: "Can't reach the server. Try again." },
          { selector: "#save", disabled: false },
          { selector: `#${N}`, value: "40" },
        ],
        { api: { ...api, [`POST /api/${P}`]: { error: true } } },
      ),
      scenarioWith(
        "A number with a fraction is refused, and the right field has no message",
        [
          { respond: true },
          { type: `#${T}`, text: "Sunrise" },
          { type: `#${N}`, text: "2.5" },
          { submit: "#add" },
        ],
        [
          { selector: `#${N}-error`, exists: true },
          { selector: `#${T}-error`, exists: false },
        ],
        { api },
      ),
      scenarioWith(
        "A message goes away on the next good try",
        [{ respond: true }, { submit: "#add" }, ...fill, { submit: "#add" }, { respond: true }],
        [
          { selector: `#${T}-error`, exists: false },
          { selector: "#form-error", exists: false },
          { selector: "li", count: 4 },
        ],
        { api: { ...api, [`POST /api/${P}`]: { status: 201, body: saved } } },
      ),
    ],
  };
}

/* ------------------------------------------------------------------------- 3: states */

const states: StackFamily = {
  id: "states",
  kind: "feature",
  stack: "react",
  difficulty: "easy",
  minutes: 25,
  domains: ["jobs", "songs", "doctors", "buses"],
  title: (d) => `The ${d.one} page nobody designed`,
  hook: (d) =>
    `Show what's going on while ${d.path} load, when loading fails, and when there are none.`,
  skills: ["React Effects", "Fetch", "Error States"],
  write: ["App.jsx"],
  starter: (d) => {
    const { P, T, C } = words(d);
    return start({
      "README.md": readme(
        d,
        `This page loads our ${P} from \`GET /api/${P}\`, which answers \`{ "items": [...] }\`.`,
        `## The ids the page needs

- \`#loading\`: "Loading ${P}..."
- \`#error\`: "We couldn't load the ${P}.", with the button \`#retry\` ("Try again") inside or beside it
- \`#empty\`: "No ${P} yet"

Only one of these shows at a time, and none of them while there's a list.`,
      ),
      "App.jsx": `import { useEffect, useState } from "react";\nimport { Card } from "./components/Card.jsx";\n\nexport default function App() {\n  const [items, setItems] = useState([]);\n\n  useEffect(() => {\n    fetch("/api/${P}")\n      .then((response) => response.json())\n      .then((data) => setItems(data.items));\n  }, []);\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <ul>\n        {items.map((item) => (\n          <Card key={item.id} item={item} />\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
      "components/Card.jsx": `export function Card({ item }) {\n  return (\n    <li>\n      <b>{item.${T}}</b>\n      <small>{item.${C}}</small>\n    </li>\n  );\n}\n`,
    });
  },
  visible: (d) => {
    const url = `GET /api/${d.path}`;
    const items = some(d, 4);
    return [
      scenarioWith(
        "While it waits, it says so. Then the list shows",
        [
          {
            expect: [
              { selector: "#loading", text: `Loading ${d.path}...` },
              { selector: "li", count: 0 },
            ],
          },
          { respond: true },
        ],
        [
          { selector: "li", count: 4 },
          { selector: "#loading", exists: false },
          { selector: "#error", exists: false },
          { selector: "#empty", exists: false },
        ],
        { api: { [url]: { body: { items } } } },
      ),
      scenarioWith(
        "An answer of 500 shows the error, with a way to try again",
        [{ respond: true }],
        [
          { selector: "#error", includes: `We couldn't load the ${d.path}.` },
          { selector: "#retry", exists: true },
          { selector: "#loading", exists: false },
        ],
        { api: { [url]: { status: 500, body: { error: "Down" } } } },
      ),
      scenarioWith(
        "No rows at all has its own message",
        [{ respond: true }],
        [
          { selector: "#empty", text: `No ${d.path} yet` },
          { selector: "#error", exists: false },
        ],
        { api: { [url]: { body: { items: [] } } } },
      ),
    ];
  },
  hints: [
    "The page can be in four states: loading, failed, empty, and showing a list. Say which one it's in.",
    'Keep one piece of state, such as status: "loading", "error" or "ready", next to the items. Two yes/no values can contradict each other.',
    "Put the loading into one function. The effect calls it at the start, and the Try again button calls it too. Check response.ok before you read the items.",
  ],
  plan: [
    "Name the four states of the page",
    "Keep the status beside the items",
    "Tell a refused answer from a good one",
    "Let Try again run the same loading once more",
  ],
  tour: [
    ["App.jsx", "Loads the list, and hopes for the best"],
    ["components/Card.jsx", "One row"],
  ],
  room: (d) => {
    const { P } = words(d);
    return {
      story: [
        `When ${d.company}'s server is slow, the page is white. When it's down, the page is white. When there's nothing to show, the page is white.`,
        `Support gets the same call each time: “Your site is broken.” Give each case its own words.`,
      ],
      goals: [
        "Whoever looks at the page knows what's going on.",
        "After a failure, one click is enough.",
      ],
      must: [
        `Show \`#loading\` until the answer comes.`,
        "Show `#error` and `#retry` if the server can't be reached **or** answers with an error.",
        "Try again loads once more, and shows `#loading` meanwhile.",
        "Show `#empty` when the answer holds no rows.",
      ],
      theory: [
        h("A page that loads has four states"),
        p(
          "Most code draws only the last one: loading, failed, empty, full. Users see all four. Name them, and the page writes itself.",
        ),
        jsx(
          'if (status === "loading") return <p id="loading">Loading...</p>;\nif (status === "error") return <Problem onRetry={load} />;\nif (items.length === 0) return <p id="empty">Nothing yet</p>;\nreturn <List items={items} />;',
        ),
        h("`fetch` is calm about a 500"),
        p(
          "It only fails if no answer came. An answer with 500 is still an answer. Ask `response.ok`, or you'll try to draw an error message as a list.",
        ),
        warn(
          "With `loading` and `failed` as two yes/no values, both can be true. One value with three words can't contradict itself.",
        ),
      ],
      client: [
        ...people(d),
        [
          "How often to try again",
          "automatic, retry, how often, again",
          "Only when they click. Last time it kept trying by itself and brought the server down.",
        ],
        [
          "What the error says",
          "technical, details, message, code, reason",
          "No codes, please. Just that it didn't work and what they can do.",
        ],
      ],
      traps: [
        "`data.items` is undefined after a 500, and then `.map` breaks the whole page.",
        "An empty list isn't an error, and an error isn't an empty list.",
      ],
      examples: [
        [
          "The server answers 500",
          `We couldn't load the ${P}. [Try again]`,
          "The page keeps its title and offers one clear step.",
        ],
        [
          `The server answers \`{ "items": [] }\``,
          `No ${P} yet`,
          "Everything worked. There just aren't any.",
        ],
      ],
      bad: [
        `“No ${P} yet”, while the server is down`,
        "It's not true. People go away, though it would have worked a minute later.",
      ],
      play: [
        [
          "Watch it load",
          "Start it, and look closely at the first moment. What did you see before the list?",
          [],
          "Nothing at all. On a slow connection, that moment lasts seconds.",
        ],
        [
          "Break the address",
          "In your code, change the address to `/api/nothing` for a moment and start again. What does the user see?",
          [],
          "A white list, or nothing. The mistake only shows in the console, where no user looks.",
        ],
      ],
      needs: [
        ["The visitor", ["user"], "visitor, user, person", "They see all four states."],
        ["The request", ["app", "tool"], "fetch, request, load, get", "It can end in three ways."],
        ["The check of the answer", ["check"], "ok, check, 500, status", "A 500 doesn't throw."],
        ["Loading and error", ["app", "memory"], "loading, error, retry, again", "With a way out."],
        ["Empty and list", ["app"], "empty, list, none", "Two different things."],
      ],
      board: [
        [
          "user:Visitor opens the page",
          "app:Loading message",
          "tool:Fetch the list",
          "check:Is the answer ok?",
          "app:Empty message or list",
        ],
        ["app:Error with Try again"],
      ],
      arrows: [["Is the answer ok?", "Error with Try again"]],
      ask: [
        [
          "500, ok, catch",
          "`fetch` doesn't throw for a 500. Check `response.ok` and throw an error yourself, then one `catch` handles both.",
        ],
        [
          "retry, again",
          "Move the loading into a function `load`. The effect and the button both call it.",
        ],
      ],
      changes: [
        {
          title: "Say that it's loading",
          file: "App.jsx",
          code: `  const [items, setItems] = useState([]);\n  const [status, setStatus] = useState("loading");\n\n  useEffect(() => {\n    fetch("/api/${P}")\n      .then((response) => response.json())\n      .then((data) => {\n        setItems(data.items);\n        setStatus("ready");\n      });\n  }, []);`,
          replaces: [
            "const [items, setItems] = useState([]);",
            "",
            "useEffect(() => {",
            `fetch("/api/${P}")`,
            ".then((response) => response.json())",
            ".then((data) => setItems(data.items));",
            "}, []);",
          ],
          note: "Adds the status. You still have to draw it, and to handle a failure.",
        },
        {
          title: "Catch every failure",
          file: "App.jsx",
          code: "      .then((data) => setItems(data.items))\n      .catch(() => setItems([]));",
          replaces: [".then((data) => setItems(data.items));"],
          note: "If anything goes wrong, the list is empty, so nothing breaks.",
          flaw: `Now a failure looks like “no ${P}”, and that's not true. And a 500 still isn't caught, because \`fetch\` doesn't throw for it. Keep a status of its own for errors.`,
        },
      ],
      defend: [
        [
          "Why one status and not two values, loading and failed?",
          [
            [
              "Two can contradict each other",
              "contradict*",
              "both",
              "at the same time",
              "impossible",
              "conflict*",
            ],
            ["One value names exactly one state", "one", "exactly", "single", "only one"],
          ],
          "With two values there are four combinations, and one of them makes no sense: loading and failed at the same time. With one status, the page is always in exactly one state, and drawing it is a simple question.",
        ],
        [
          "The answer comes after the visitor has already left the page. Is that a problem?",
          [
            [
              "The answer isn't needed any more",
              "not needed",
              "ignore",
              "no longer",
              "left",
              "gone",
              "useless",
            ],
            [
              "Stop the request when the page goes",
              "abort*",
              "cancel*",
              "cleanup",
              "clean up",
              "return",
            ],
          ],
          "It's no longer needed, so it should be ignored. In the effect I return a cleanup that aborts the request. It matters even more if a second request starts: an old, slow answer mustn't overwrite the new one.",
        ],
      ],
    };
  },
};

/* --------------------------------------------------------------------------- 4: rows */

const rowsFamily: StackFamily = {
  id: "rows",
  kind: "bug",
  stack: "react",
  difficulty: "medium",
  minutes: 35,
  domains: ["products", "games", "dishes", "laptops"],
  title: (d) => `The ${d.one} note that jumped`,
  hook: (d) => `Three bugs on ${d.company}'s list page, and one of them moves people's notes.`,
  skills: ["React Keys", "Immutability", "Debugging"],
  write: ["App.jsx", "components/PickedRow.jsx"],
  starter: (d) => {
    const { P, ONE, T, N } = words(d);
    return start({
      "README.md": readme(
        d,
        `On this page, visitors pick ${P} and write a note for each.`,
        `## Reported this week

1. I press \`Add\`, and nothing happens. After I type something somewhere, it appears.
2. I removed the first ${ONE}, and its note now stands at the second one.
3. The total at the bottom never changes.

## The ids and classes

- \`#pick\`: the select with every ${ONE}, \`#add\`: the button
- \`.note\`: the note of a row, \`.remove\`: its button
- \`#total\`: "Total: 480 ${d.num.label}"
- \`#empty\`: "Nothing picked", when the list is empty`,
      ),
      [`data/${P}.js`]: `export const ${P} = [\n${listOf(some(d, 6))}\n];\n`,
      "components/PickedRow.jsx": `import { useState } from "react";\n\nexport function PickedRow({ item, onRemove }) {\n  const [note, setNote] = useState("");\n  return (\n    <li>\n      <b>{item.${T}}</b>\n      <small>\n        {item.${N}} ${d.num.label}\n      </small>\n      <input\n        className="note"\n        aria-label={"Note for " + item.${T}}\n        value={note}\n        onChange={(event) => setNote(event.target.value)}\n      />\n      <button className="remove" onClick={onRemove}>\n        Remove\n      </button>\n    </li>\n  );\n}\n`,
      "App.jsx": `import { useState } from "react";\nimport { ${P} } from "./data/${P}.js";\nimport { PickedRow } from "./components/PickedRow.jsx";\n\nconst sum = (list) => list.reduce((total, item) => total + item.${N}, 0);\n\nexport default function App() {\n  const [picked, setPicked] = useState([${P}[0], ${P}[1]]);\n  const [choice, setChoice] = useState(String(${P}[2].id));\n  const [total] = useState(sum(picked));\n\n  const add = () => {\n    const item = ${P}.find((entry) => entry.id === Number(choice));\n    picked.push(item);\n    setPicked(picked);\n  };\n  const remove = (index) => {\n    setPicked(picked.filter((_, i) => i !== index));\n  };\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <div className="row">\n        <select id="pick" value={choice} onChange={(event) => setChoice(event.target.value)}>\n          {${P}.map((item) => (\n            <option key={item.id} value={item.id}>\n              {item.${T}}\n            </option>\n          ))}\n        </select>\n        <button id="add" onClick={add}>\n          Add\n        </button>\n      </div>\n      <ul>\n        {picked.map((item, index) => (\n          <PickedRow key={index} item={item} onRemove={() => remove(index)} />\n        ))}\n      </ul>\n      <p id="total">\n        Total: {total} ${d.num.label}\n      </p>\n    </main>\n  );\n}\n`,
    });
  },
  visible: (d) => {
    const all = some(d, 6);
    const n = (i: number) => Number(all[i]?.[d.num.field]);
    const T = d.title;
    return [
      scenario(
        "Add puts the chosen one at the end at once",
        [{ click: "#add" }],
        [
          { selector: "li", count: 3 },
          { selector: "li:nth-of-type(3) b", text: String(all[2]?.[T]) },
        ],
      ),
      scenario(
        "A note stays with its row when the one above is removed",
        [
          { type: "li:nth-of-type(1) .note", text: "first" },
          { type: "li:nth-of-type(2) .note", text: "second" },
          { click: "li:nth-of-type(1) .remove" },
        ],
        [
          { selector: "li", count: 1 },
          { selector: "li b", text: String(all[1]?.[T]) },
          { selector: "li .note", value: "second" },
        ],
      ),
      scenario(
        "The total follows the list",
        [{ click: "li:nth-of-type(1) .remove" }],
        [{ selector: "#total", text: `Total: ${n(1)} ${d.num.label}` }],
      ),
    ];
  },
  hints: [
    "Take the three reports one at a time. For each, ask: what did React need to know, and did it?",
    "push changes the old list, and React compares old with new: the same list, so nothing to draw. A key of 0, 1, 2 names the place, and not the row.",
    "Make a new list with [...picked, item]. Use item.id as the key. Work out the total while drawing. And think about adding the same one twice.",
  ],
  plan: [
    "Make each bug happen, one after the other",
    "Repair adding: a new list instead of a changed one",
    "Repair the keys: the id names a row, its place doesn't",
    "Work out the total instead of storing it",
    "Look at the edges: the same one twice, and none at all",
  ],
  tour: [
    ["App.jsx", "The list, the total and all three bugs"],
    ["components/PickedRow.jsx", "One row, with its own note"],
  ],
  room: (d) => {
    const { P, ONE, N } = words(d);
    return {
      story: [
        `Visitors of ${d.company} pick ${P} and write themselves notes. This week three reports came in, and the second is ugly: notes move to another row.`,
        "Nobody has touched the page for a month. So why now? Because now people use it.",
      ],
      goals: [
        "What someone writes stays where they wrote it.",
        "The page shows what's true at every moment.",
      ],
      must: [
        "`Add` shows the new row at once, at the end.",
        "A note stays with its own row, whatever is removed or added.",
        "`#total` always fits the list.",
        `Adding ${a(ONE)} that's already there changes nothing.`,
        'An empty list shows `#empty` with "Nothing picked".',
      ],
      theory: [
        h("How React sees a change"),
        p(
          "When you call `setPicked(x)`, React asks one question: is `x` another object than before? After `push` it's the same list with one more entry. So the answer is no, and nothing is drawn.",
        ),
        jsx("setPicked([...picked, item]);   // a new list, so React draws"),
        h("What a key is for"),
        p(
          "Each row keeps its state, here the note. When the list changes, React has to know which row is which, and it goes by the key. With the place as key, the row that moves up from 1 to 0 **becomes** row 0, and gets the note that was kept for 0.",
        ),
        tip(
          "The rule: the key names the thing, never its place. An id from the data is nearly always right.",
        ),
        h("The first value only"),
        p(
          "`useState(sum(picked))` works out its start once. Later changes of `picked` don't reach it.",
        ),
      ],
      client: [
        ...people(d),
        [
          "Adding one twice",
          "twice, same, duplicate, again",
          "Once is enough. Just do nothing the second time.",
        ],
        [
          "Saving the notes",
          "save, notes, reload, server, stored",
          "Not yet. They may be gone after a reload. For now they only have to stay in place.",
        ],
      ],
      traps: [
        "If you repair only the display after `push`, the key bug gets worse, because rows move more often.",
        "With the id as key, two equal rows have the same key. So the double has to be prevented.",
      ],
      examples: [
        [
          "Write “gift” at the second row, remove the first",
          "“gift” still stands beside the same name",
          "The row moved up, and took its note along.",
        ],
        [
          "Remove both",
          "Nothing picked, and a total of 0",
          "An empty list needs words of its own.",
        ],
      ],
      bad: [
        "The first row disappears, and its note stays",
        "React removed the last row and gave the first one new contents. With an index as key, that's just what you asked for.",
      ],
      play: [
        [
          "Move a note",
          "Start it. Write something different in both notes, then remove the first row.",
          [],
          "The remaining row shows the wrong note. Now you've seen the bug, and you'll know when it's gone.",
        ],
        [
          "Wake up the page",
          "Press Add. Then type into a note.",
          [],
          "Now the new row appears. The list had it all along. React just had no reason to look.",
        ],
      ],
      needs: [
        ["The visitor", ["user"], "visitor, user", "They pick and write."],
        [
          "The list as state",
          ["memory", "app", "data"],
          "picked, list, state",
          "Replaced, never changed.",
        ],
        ["Rows with the id as key", ["app"], "key, id, row", "So each keeps its note."],
        ["The total", ["tool", "app"], "total, sum", "Worked out, not kept."],
        [
          "Refusing doubles",
          ["check"],
          "twice, already, double, duplicate, exists",
          "Or two rows share a key.",
        ],
      ],
      board: [
        [
          "user:Visitor",
          "check:Already picked? Do nothing",
          "memory:New picked list",
          "app:Rows, with the id as key",
          "tool:Total worked out from the list",
        ],
      ],
      ask: [
        [
          "key, index, note",
          "The key tells React which row is which. Use something that belongs to the row: `item.id`.",
        ],
        [
          "push, add",
          "`push` changes the list that React already has. Build a new one with the spread operator.",
        ],
      ],
      changes: [
        {
          title: "Make a new list",
          file: "App.jsx",
          code: "    setPicked([...picked, item]);",
          replaces: ["picked.push(item);", "setPicked(picked);"],
          note: "React gets a new list and draws it. The keys and the total are still wrong.",
        },
        {
          title: "Give every row a fresh key",
          file: "App.jsx",
          code: "          <PickedRow key={Math.random()} item={item} onRemove={() => remove(index)} />",
          replaces: ["<PickedRow key={index} item={item} onRemove={() => remove(index)} />"],
          note: "No two rows can be mixed up any more.",
          flaw: "Every drawing gives every row a new key, so React throws all rows away and makes new ones. All notes are lost, and the cursor jumps out of the field with each letter. Use `item.id`.",
        },
      ],
      defend: [
        [
          "Explain to a new colleague why the note jumped.",
          [
            ["The key was the place in the list", "index", "place", "position", "number"],
            [
              "React keeps a row's state by its key",
              "state",
              "keeps",
              "by key",
              "matches",
              "belongs",
              "same key",
            ],
          ],
          "The key was the index. React keeps each row's state under its key. After the first row was removed, the second one got index 0, and with it the state that belonged to key 0. With the id as key, the row keeps its own state wherever it stands.",
        ],
        [
          `When is an index fine as a key?`,
          [
            [
              "When rows never move, come or go",
              "never",
              "static",
              "fixed",
              "not change",
              "no order",
              "stays the same",
            ],
            [
              "And when rows keep nothing of their own",
              "no state",
              "nothing",
              "no input",
              "only show",
              "stateless",
            ],
          ],
          "When the list never changes its order, nothing is added or removed in between, and the rows hold no state or inputs. A fixed list of links is an example. As soon as one of these isn't true, I use an id.",
        ],
        [
          `Why did the ${N} total not move?`,
          [
            ["useState only takes the first value", "first", "once", "initial", "start"],
            [
              "It follows from the list, so work it out",
              "work* out",
              "derive*",
              "comput*",
              "calculat*",
              "follow*",
              "while drawing",
            ],
          ],
          "useState only uses its argument once, for the first drawing. The total follows from the list, so it needs no state. I work it out while drawing.",
        ],
      ],
    };
  },
};

/* -------------------------------------------------------------------------- 5: pager */

const pager: StackFamily = {
  id: "pager",
  kind: "extend",
  stack: "react",
  difficulty: "medium",
  minutes: 40,
  domains: ["flights", "apartments", "cars", "employees"],
  title: (d) => `Five ${d.path} at a time`,
  hook: (d) => `Sort ${d.company}'s list and turn its pages, without ever showing an empty one.`,
  skills: ["React State", "Sorting", "Pagination"],
  write: ["App.jsx", "components/Pager.jsx", "lib/page.js"],
  starter: (d) => {
    const { P, T, C, N } = words(d);
    return start({
      "README.md": readme(
        d,
        `This page lists our ${P}, all twelve at once.`,
        `## Files

- \`App.jsx\`: the page, with a filter that works
- \`components/Pager.jsx\`: the buttons for the pages, empty so far
- \`lib/page.js\`: sorting and cutting out one page

## The ids the page needs

- \`#sort\`: a select with the values "id", "low" and "high" (by \`${N}\`)
- \`#prev\` and \`#next\`: the buttons
- \`#where\`: "Page 1 of 3"`,
      ),
      [`data/${P}.js`]: `export const ${P} = [\n${listOf(some(d, 12))}\n];\n\nexport const CATEGORIES = ${JSON.stringify(d.cat.values)};\n`,
      "lib/page.js": `export const PER_PAGE = 5;\n\n// A sorted copy: "id", "low" (small ${N} first) or "high".\nexport function sorted(list, by) {\n  return list;\n}\n\n// One page of a list, and how many pages there are. Never fewer than one.\nexport function pageOf(list, page) {\n  return { items: list, pages: 1 };\n}\n`,
      "components/Pager.jsx": `// Previous, "Page 1 of 3", Next.\nexport function Pager() {\n  return null;\n}\n`,
      "App.jsx": `import { useState } from "react";\nimport { CATEGORIES, ${P} } from "./data/${P}.js";\nimport { Pager } from "./components/Pager.jsx";\n\nexport default function App() {\n  const [category, setCategory] = useState("all");\n  const found = ${P}.filter((item) => category === "all" || item.${C} === category);\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <div className="row">\n        <select id="category" value={category} onChange={(event) => setCategory(event.target.value)}>\n          <option value="all">all</option>\n          {CATEGORIES.map((name) => (\n            <option key={name} value={name}>\n              {name}\n            </option>\n          ))}\n        </select>\n      </div>\n      <ul>\n        {found.map((item) => (\n          <li key={item.id}>\n            <b>{item.${T}}</b>\n            <small>\n              {item.${N}} ${d.num.label}\n            </small>\n          </li>\n        ))}\n      </ul>\n      <Pager />\n    </main>\n  );\n}\n`,
    });
  },
  visible: (d) => {
    const all = some(d, 12);
    const low = [...all].sort(
      (x, y) => Number(x[d.num.field]) - Number(y[d.num.field]) || x.id - y.id,
    );
    return [
      scenario(
        "Five rows, and the first page can't go back",
        [],
        [
          { selector: "li", count: 5 },
          { selector: "#where", text: "Page 1 of 3" },
          { selector: "#prev", disabled: true },
          { selector: "#next", disabled: false },
        ],
      ),
      scenario(
        "Two steps forward: the last page has two rows",
        [{ click: "#next" }, { click: "#next" }],
        [
          { selector: "li", count: 2 },
          { selector: "li b", text: String(all[10]?.[d.title]) },
          { selector: "#next", disabled: true },
        ],
      ),
      scenario(
        "Sorted from low to high",
        [{ select: "#sort", value: "low" }],
        [
          { selector: "li:nth-of-type(1) b", text: String(low[0]?.[d.title]) },
          { selector: "li:nth-of-type(5) b", text: String(low[4]?.[d.title]) },
        ],
      ),
    ];
  },
  hints: [
    "The order of the work: filter, sort, cut out the page. Then ask what should happen to the page number when the list gets shorter.",
    "The page number is state in App. Whenever the filter or the order changes, set it back to 1 in the same handler.",
    "sorted() must copy before it sorts: [...list].sort(...). pageOf() cuts from (page - 1) * PER_PAGE, and Math.max(1, Math.ceil(...)) keeps at least one page.",
  ],
  plan: [
    "Write sorted() on a copy, with the id for equal values",
    "Write pageOf(), and check the first and the last page by hand",
    "Draw the pager with its two edges locked",
    "Go back to page 1 when the filter or the order changes",
  ],
  tour: [
    ["App.jsx", "The page, with its filter"],
    ["components/Pager.jsx", "Empty: the two buttons"],
    ["lib/page.js", "Sorting and cutting"],
  ],
  room: (d) => {
    const { P, N } = words(d);
    return {
      story: [
        `${d.company}'s page draws all ${P} at once. There are twelve in this repository and 900 in real life.`,
        "Show five at a time, with an order to choose. Filtering already works.",
      ],
      goals: ["The page is quick on an old phone.", "Nobody ever lands on an empty page."],
      must: [
        `Sort by \`id\`, or by \`${N}\` from low to high and from high to low. Equal values go by id.`,
        "Five on a page, with `Page 1 of 3` and two buttons that are locked at the ends.",
        "A new filter or order begins at page 1 again.",
        "Even without a single row, it says `Page 1 of 1`.",
      ],
      theory: [
        h("Filter, sort, cut"),
        p("Always in this order. If you cut first, you sort only the five that are on the page."),
        js(
          "const found = list.filter(...);\nconst ordered = sorted(found, by);\nconst { items, pages } = pageOf(ordered, page);",
        ),
        h("Page numbers go out of date"),
        p(
          "You're on page 3 and choose a category with four rows. Page 3 doesn't exist any more. So go back to 1 in the handler that changes the filter.",
        ),
        warn(
          "An effect that watches the filter and then sets the page draws the empty page first, and corrects it afterwards. In the handler, both change at once.",
        ),
        h("`sort` changes the list itself"),
        p(
          "The list comes from a file that the whole app shares. Copy it first, or choosing “id” won't bring the old order back.",
        ),
      ],
      client: [
        ...people(d),
        [
          "How many on a page",
          "how many, page size, five, number of rows",
          "Five. We may change that later, so don't write the number in ten places.",
        ],
        [
          "The address",
          "url, link, address, bookmark, share",
          "It would be nice to have the page in the link one day. Not today.",
        ],
      ],
      traps: [
        "Choosing “id” after “high” must really bring back the first order.",
        "`Math.ceil(0 / 5)` is 0, and “Page 1 of 0” looks silly.",
      ],
      examples: [
        [
          `Go to page 3, then choose ${d.cat.values[0]}`,
          "Page 1 of 1, with four rows",
          "The list got shorter, so it begins again at the front.",
        ],
        [
          "Page 3 of all twelve",
          "Rows 11 and 12, and Next is locked",
          "The last page may be half full.",
        ],
      ],
      bad: [
        "An empty list with “Page 3 of 1”",
        "The filter changed and the page number didn't. That's the most frequent paging bug there is.",
      ],
      play: [
        [
          "Filter today",
          "Start it and choose each category. How many rows does each have?",
          [],
          "Four each. So after filtering there's always one page, and any page number above 1 is wrong.",
        ],
        [
          "Think of the worst order",
          "In which order could someone click to get an empty page?",
          [],
          "Next, Next, then a filter. Write that down: it's a test.",
        ],
      ],
      needs: [
        ["The visitor", ["user"], "visitor, user", "Clicks in any order they like."],
        [
          "Page, order and filter as state",
          ["memory", "app", "data"],
          "state, page, order, filter",
          "Three small values in App.",
        ],
        ["Sorting a copy", ["tool", "app"], "sort, copy, order", "Never the shared list."],
        ["Cutting out one page", ["tool", "app"], "cut, slice, page", "Last of all."],
        [
          "Back to page 1",
          ["check", "memory", "app", "note"],
          "page 1, back, reset, first page",
          "When the list changes.",
        ],
      ],
      board: [
        [
          "user:Visitor",
          "memory:Filter, order and page",
          "tool:Sort a copy",
          "tool:Cut out five",
          "app:List and pager",
        ],
        ["check:New filter? Back to page 1"],
      ],
      arrows: [["New filter? Back to page 1", "Filter, order and page"]],
      ask: [
        [
          "reset, page 1",
          "Set the page to 1 in the same handler that changes the filter or the order.",
        ],
        ["pages, count", "`Math.max(1, Math.ceil(list.length / PER_PAGE))`."],
      ],
      changes: [
        {
          title: "Cut out one page",
          file: "lib/page.js",
          code: "  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));\n  const from = (page - 1) * PER_PAGE;\n  return { items: list.slice(from, from + PER_PAGE), pages };",
          replaces: ["return { items: list, pages: 1 };"],
          note: "Works out the pages and cuts out one. App and the pager still have to use it.",
        },
        {
          title: "Sort the list",
          file: "lib/page.js",
          code: `  if (by === "low") return list.sort((a, b) => a.${N} - b.${N});\n  if (by === "high") return list.sort((a, b) => b.${N} - a.${N});\n  return list;`,
          replaces: ["return list;"],
          note: "Sorts by the chosen order, and leaves it as it is for “id”.",
          flaw: "`sort` changes the list it gets. After “high”, choosing “id” shows the high order still. Sort a copy, and for “id” sort by id.",
        },
      ],
      defend: [
        [
          "Why do you set the page back in the handler and not in an effect?",
          [
            [
              "Both change in one drawing",
              "one drawing",
              "same time",
              "together",
              "at once",
              "one render",
              "single render",
            ],
            [
              "An effect first shows a wrong page",
              "flash*",
              "wrong page",
              "empty",
              "first",
              "extra",
              "second render",
              "after",
            ],
          ],
          "In the handler, the filter and the page change together, so there's one drawing and it's right. An effect runs after drawing: the visitor would see the empty page for a moment, and React would draw twice.",
        ],
        [
          `There are 900 ${P} on the server. Which part of your code moves there?`,
          [
            ["Filtering, sorting and cutting all move", "all", "filter*", "sort*", "cut*", "three"],
            ["The page only asks and shows", "ask*", "query", "request", "show*", "parameters"],
            [
              "It has to handle loading and answers in the wrong order",
              "loading",
              "race",
              "old answer",
              "late",
              "cancel*",
              "abort*",
            ],
          ],
          "All three move together, since you can't sort on the server and filter in the page. The page sends the filter, the order and the page number, and shows what comes. Then I also need a loading state, and an old answer that comes late has to be ignored.",
        ],
      ],
    };
  },
};

/* --------------------------------------------------------------------------- 6: undo */

const undo: StackFamily = {
  id: "undo",
  kind: "feature",
  stack: "react",
  difficulty: "hard",
  minutes: 45,
  domains: ["parcels", "tickets", "sessions", "rooms"],
  title: (d) => `Remove ${a(d.one)} at once, or bring it back`,
  hook: (d) =>
    `Remove ${a(d.one)} without waiting for the server, and put it back in its place if that was a mistake.`,
  skills: ["Optimistic Updates", "React State", "Race Conditions"],
  write: ["App.jsx"],
  starter: (d) => {
    const { P, ONE, T } = words(d);
    return start({
      "README.md": readme(
        d,
        `The team works through this list of ${P} and removes what's done.`,
        `## The server

- \`GET /api/${P}\` answers \`{ "items": [...] }\`, in the right order.
- \`DELETE /api/${P}/3\` answers \`200\`, or an error if it can't be removed now.

## The ids and classes

- \`.remove\`: the button of a row
- \`#problem\`: "Couldn't remove <the ${T}>. It's back in the list."
- \`#left\`: "4 ${P} left"

Today a removed ${ONE} disappears only when the server has answered. That takes up to three seconds.`,
      ),
      "App.jsx": `import { useEffect, useState } from "react";\n\nexport default function App() {\n  const [items, setItems] = useState([]);\n\n  useEffect(() => {\n    fetch("/api/${P}")\n      .then((response) => response.json())\n      .then((data) => setItems(data.items));\n  }, []);\n\n  const remove = async (item) => {\n    await fetch("/api/${P}/" + item.id, { method: "DELETE" });\n    setItems(items.filter((entry) => entry.id !== item.id));\n  };\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <p id="left">\n        {items.length} ${P} left\n      </p>\n      <ul>\n        {items.map((item) => (\n          <li key={item.id}>\n            <b>{item.${T}}</b>\n            <button className="remove" onClick={() => remove(item)}>\n              Done\n            </button>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
    });
  },
  visible: (d) => undoChecks(d).visible,
  hints: [
    "Draw the time line of one click: take the row away, send, wait, and then either nothing more, or put it back.",
    "Two clicks may be on their way at once. So never go back to a copy of the whole list. Put back only the one row that failed.",
    "Use setItems((now) => ...), so you work with the list as it is then. To find the right place, sort by id, or remember which rows stood before it.",
  ],
  plan: [
    "Take the row away before sending",
    "Notice both kinds of failure: a refusal and no answer",
    "Put back only this row, in its place",
    "Try it with two clicks before the first answer",
  ],
  tour: [["App.jsx", "The list, and a remove that waits"]],
  room: (d) => {
    const { P, ONE } = words(d);
    return {
      story: [
        `The team at ${d.company} removes a hundred ${P} each morning. After each click they wait two seconds until the row goes.`,
        "The row should go at once. In one case of fifty the server says no, and then it has to come back.",
      ],
      goals: ["A click feels instant.", `No ${ONE} is ever lost without a word.`],
      must: [
        "The row disappears with the click, before the server answers.",
        "If the server refuses or can't be reached, the row comes back **in its old place**, with the message.",
        "Several removals at once don't disturb each other.",
        "The message goes away with the next click.",
      ],
      theory: [
        h("Hope first, check later"),
        p(
          "An **optimistic update** shows the result before it's certain. It feels instant, and it's right nearly every time. The price: you need a way back.",
        ),
        h("The list from yesterday"),
        p(
          "A function remembers the values from the drawing in which it was made. After an `await`, `items` is the list from **before** the click. If someone clicked twice, that list still holds the other row.",
        ),
        js(
          "setItems(items.filter(...));              // the list as it was at the click\nsetItems((now) => now.filter(...));       // the list as it is now",
        ),
        warn(
          "The tempting way back is `const before = items; ... setItems(before)`. With two clicks on their way, it also brings back the row that was removed correctly.",
        ),
      ],
      client: [
        ...people(d),
        [
          "How often it fails",
          "how often, fail, refuse, why",
          `When a colleague is just working on that ${ONE}. Maybe twice a day.`,
        ],
        [
          "Asking before removing",
          "confirm, sure, ask, dialog, undo",
          "Please don't ask “Are you sure?” a hundred times. It has to be quick.",
        ],
      ],
      traps: ["A 500 doesn't land in `catch`.", "At the end of the list isn't the old place."],
      examples: [
        [
          "Remove row 2, and the server refuses",
          "It stands between 1 and 3 again, with the message",
          "The team knows its list by heart. A row at the end looks like a new one.",
        ],
        [
          "Remove 1 and 2 quickly. Only 2 is refused",
          "2 is back, and 1 stays gone",
          "Each click has its own ending.",
        ],
      ],
      bad: [
        "Both rows are back, though the first one was removed",
        "The way back was a copy of the whole list. It brought back more than what had failed.",
      ],
      play: [
        [
          "Feel the wait",
          "Start it and press Done on a few rows, as fast as you can.",
          [],
          "Rows go late, or come back: each answer uses the list from its own click. So the old code already has the bug.",
        ],
        [
          "Draw it",
          "On paper: two clicks, two answers, the second answer first. What's the list at each moment?",
          [],
          "Four moments, and each must be right. That's the test you want.",
        ],
      ],
      needs: [
        ["The team", ["user"], "team, user, click", "They click faster than the server answers."],
        [
          "Taking it away at once",
          ["app", "memory"],
          "at once, remove, gone, disappear, take away",
          "Before the request.",
        ],
        ["The request", ["tool", "app"], "delete, request, server, send", "It may take seconds."],
        [
          "Did it work?",
          ["check"],
          "ok, refused, failed, work",
          "A refusal and silence both count as no.",
        ],
        [
          "Putting back just that one",
          ["app", "memory", "tool"],
          "back, place, restore, return",
          "In its old place.",
        ],
        ["The message", ["app"], "message, problem, tell", "So nobody wonders."],
      ],
      board: [
        [
          "user:Team clicks Done",
          "app:Take the row away at once",
          "tool:DELETE request",
          "check:Did it work?",
          "app:Put back just that row",
        ],
        ["app:Problem message"],
      ],
      arrows: [["Did it work?", "Problem message"]],
      ask: [
        [
          "old list, stale, now",
          "After an `await`, `items` is old. Give `setItems` a function: it gets the list as it is now.",
        ],
        [
          "place, order",
          "The server sends the rows in the order of their ids. So put it back and sort a copy by id.",
        ],
      ],
      changes: [
        {
          title: "Take it away first",
          file: "App.jsx",
          code: `    setItems((now) => now.filter((entry) => entry.id !== item.id));\n    await fetch("/api/${P}/" + item.id, { method: "DELETE" });`,
          replaces: [
            `await fetch("/api/${P}/" + item.id, { method: "DELETE" });`,
            "setItems(items.filter((entry) => entry.id !== item.id));",
          ],
          note: "The row goes at once, and it uses the current list. There's no way back yet.",
        },
        {
          title: "Go back if it fails",
          file: "App.jsx",
          code: `    const before = items;\n    setItems(items.filter((entry) => entry.id !== item.id));\n    try {\n      await fetch("/api/${P}/" + item.id, { method: "DELETE" });\n    } catch {\n      setItems(before);\n    }`,
          replaces: [
            `await fetch("/api/${P}/" + item.id, { method: "DELETE" });`,
            "setItems(items.filter((entry) => entry.id !== item.id));",
          ],
          note: "Remembers the list and brings it back on an error.",
          flaw: "`before` is the whole list at the time of the click, so it also brings back rows that were removed meanwhile. And a refusal with 500 doesn't throw, so it goes unnoticed.",
        },
      ],
      defend: [
        [
          "Why don't you restore a saved copy of the whole list?",
          [
            [
              "Other changes happened meanwhile",
              "meanwhile",
              "other",
              "two",
              "another",
              "second",
              "in between",
            ],
            ["The copy would undo those too", "undo*", "bring* back", "overwrit*", "lose", "old"],
            ["Put back only the one that failed", "only", "just", "one row", "that row", "single"],
          ],
          "Another row may have been removed in the meantime. The old copy still holds it, so it would bring it back too. I put back only the row that failed, into the list as it is now.",
        ],
        [
          "When would you **not** use an optimistic update?",
          [
            [
              "When it fails often or can't be undone",
              "often",
              "undone",
              "irreversible",
              "cannot be",
              "fails",
            ],
            [
              "With money or other serious things",
              "money",
              "pay*",
              "order",
              "bank",
              "medic*",
              "serious",
              "legal",
              "important",
            ],
          ],
          "When a wrong promise is serious: payments, orders or anything medical. There I'd wait for the answer and show that it's working. And when it fails often, since then rows would keep jumping back.",
        ],
      ],
    };
  },
};

export function undoChecks(d: Domain) {
  const { P, T } = words(d);
  const items = some(d, 5);
  const name = (i: number) => String(items[i]?.[T]);
  const api = { [`GET /api/${P}`]: { body: { items } } };
  const back = (i: number) => `Couldn't remove ${name(i)}. It's back in the list.`;
  const row = (n: number) => `li:nth-of-type(${n})`;
  return {
    visible: [
      scenarioWith(
        "The row is gone before the server answers",
        [{ respond: true }, { click: `${row(2)} .remove` }],
        [
          { selector: "li", count: 4 },
          { selector: `${row(2)} b`, text: name(2) },
          { selector: "#left", text: `4 ${P} left` },
        ],
        {
          api: { ...api, [`DELETE /api/${P}/2`]: { body: {} } },
          sent: [{ method: "DELETE", url: `/api/${P}/2` }],
        },
      ),
      scenarioWith(
        "Refused: it's back in its old place, with the message",
        [{ respond: true }, { click: `${row(2)} .remove` }, { respond: true }],
        [
          { selector: "li", count: 5 },
          { selector: `${row(2)} b`, text: name(1) },
          { selector: "#problem", text: back(1) },
        ],
        { api: { ...api, [`DELETE /api/${P}/2`]: { status: 500, body: { error: "Busy" } } } },
      ),
    ],
    hidden: [
      scenarioWith(
        "Two at once: only the refused one comes back",
        [
          { respond: true },
          { click: `${row(1)} .remove` },
          { click: `${row(1)} .remove` },
          { expect: [{ selector: "li", count: 3 }] },
          { respond: true },
        ],
        [
          { selector: "li", count: 4 },
          { selector: `${row(1)} b`, text: name(1) },
          { selector: "#left", text: `4 ${P} left` },
        ],
        {
          api: {
            ...api,
            [`DELETE /api/${P}/1`]: { body: {} },
            [`DELETE /api/${P}/2`]: { status: 409, body: { error: "Busy" } },
          },
        },
      ),
      scenarioWith(
        "Two at once, the other way round",
        [
          { respond: true },
          { click: `${row(1)} .remove` },
          { click: `${row(1)} .remove` },
          { respond: true },
        ],
        [
          { selector: "li", count: 4 },
          { selector: `${row(1)} b`, text: name(0) },
          { selector: `${row(2)} b`, text: name(2) },
        ],
        {
          api: {
            ...api,
            [`DELETE /api/${P}/1`]: { status: 409, body: { error: "Busy" } },
            [`DELETE /api/${P}/2`]: { body: {} },
          },
        },
      ),
      scenarioWith(
        "No answer at all counts as a no",
        [{ respond: true }, { click: `${row(5)} .remove` }, { respond: true }],
        [
          { selector: `${row(5)} b`, text: name(4) },
          { selector: "#problem", text: back(4) },
        ],
        { api: { ...api, [`DELETE /api/${P}/5`]: { error: true } } },
      ),
      scenarioWith(
        "The message goes away with the next click",
        [
          { respond: true },
          { click: `${row(2)} .remove` },
          { respond: true },
          { expect: [{ selector: "#problem", exists: true }] },
          { click: `${row(1)} .remove` },
          { respond: true },
        ],
        [
          { selector: "#problem", exists: false },
          { selector: "li", count: 4 },
        ],
        {
          api: {
            ...api,
            [`DELETE /api/${P}/2`]: { status: 500, body: {} },
            [`DELETE /api/${P}/1`]: { body: {} },
          },
        },
      ),
    ],
  };
}

export const FRONT_FAMILIES: StackFamily[] = [find, form, states, rowsFamily, pager, undo];
