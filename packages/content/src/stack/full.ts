import type { Check, JsonValue } from "@witness/shared";
import { h, js, jsx, list, p, request, scenarioWith, tip, warn } from "../helpers.js";
import { a, cap, listOf, people, readme, some, STYLES, words, type StackFamily } from "./kit.js";
import type { Domain } from "../repo/domains.js";

/** The full-stack rounds: a React app and its Express server, in one repository. */

const SERVER = `const express = require("express");
const routes = require("./server/routes");

const app = express();
app.use(express.json());
app.use("/api", routes);

app.listen(3000, () => console.log("Listening on port 3000"));
`;

const API = `// Every request of the app goes through here. A refusal becomes an Error with the server's words.
export async function api(method, path, body) {
  const response = await fetch("/api" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error), { status: response.status, data });
  return data;
}
`;

const store = (d: Domain, rows: ReturnType<typeof some>, more = "", names = "") =>
  `// In memory for now. Every request shares it.\nconst ${d.path} = [\n${listOf(rows)}\n];\n${more}\nmodule.exports = { ${d.path}${names} };\n`;

const how = (d: Domain) => `## Files

- \`server.js\`, \`server/routes.js\`, \`server/store.js\`: the Express server. Every path begins with \`/api\`.
- \`App.jsx\`, \`components/\`: the React app
- \`api.js\`: sends the app's requests, and turns a refusal into an Error

The app and the server only agree on what's written here, so keep to it on both sides. ${d.company}'s phone app uses the same server.`;

const sides = [
  h("Two programs, one promise"),
  p(
    "The app and the server share no code and no memory. All they have in common is the promise of which requests exist, what goes in and what comes out. Settle that first, then write either side.",
  ),
];

/* --------------------------------------------------------------------------- 1: save */

const NOT_FOUND = (d: Domain) => `${cap(d.one)} not found`;

export const shortlistPieces = (d: Domain) => {
  const { P } = words(d);
  const items = some(d, 5);
  const base = {
    [`GET /api/${P}`]: { body: { items } },
    "GET /api/shortlist": { body: { ids: [2] } },
  };
  return { items, base };
};

const save: StackFamily = {
  id: "shortlist",
  kind: "feature",
  stack: "fullstack",
  difficulty: "medium",
  minutes: 45,
  domains: ["songs", "jobs", "apartments", "courses"],
  title: (d) => `Save ${a(d.one)} for later`,
  hook: () => "Three routes on the server, one button in the app, and both always agree.",
  skills: ["React", "Express", "REST API"],
  write: ["server/routes.js", "App.jsx", "components/Card.jsx"],
  starter: (d) => {
    const { P, T, C } = words(d);
    return {
      "README.md": readme(
        d,
        `The page lists our ${P}. Visitors want to keep some for later.`,
        `${how(d)}

## The new requests

- \`GET /api/shortlist\` answers \`{ "ids": [2] }\`
- \`POST /api/shortlist\` with \`{ "id": 3 }\` adds one and answers \`201\` with \`{ "ids": [2, 3] }\`. Is it there already, then \`200\` with the same list.
- \`DELETE /api/shortlist/3\` takes it off and answers \`200\` with \`{ "ids": [2] }\`, also if it wasn't on it.
- For an id that no ${d.one} has, POST answers \`404\` with \`{ "error": "${NOT_FOUND(d)}" }\`.

## On the page

- \`.save\`: the button of a row, "Save" or "Saved"
- \`#saved\`: "1 saved"
- \`#problem\`: what the server said when something was refused`,
      ),
      "server.js": SERVER,
      "server/store.js": store(
        d,
        some(d, 5),
        "\n// The ids of what the visitor saved. One visitor for now.\nconst shortlist = [2];\n",
        ", shortlist",
      ),
      "server/routes.js": `const express = require("express");\nconst { ${P} } = require("./store");\n\nconst router = express.Router();\n\n// GET /api/${P}\nrouter.get("/${P}", (req, res) => {\n  res.json({ items: ${P} });\n});\n\nmodule.exports = router;\n`,
      "api.js": API,
      "components/Card.jsx": `export function Card({ item }) {\n  return (\n    <li>\n      <b>{item.${T}}</b>\n      <small>{item.${C}}</small>\n    </li>\n  );\n}\n`,
      "App.jsx": `import { useEffect, useState } from "react";\nimport { api } from "./api.js";\nimport { Card } from "./components/Card.jsx";\n\nexport default function App() {\n  const [items, setItems] = useState([]);\n\n  useEffect(() => {\n    api("GET", "/${P}").then((data) => setItems(data.items));\n  }, []);\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <ul>\n        {items.map((item) => (\n          <Card key={item.id} item={item} />\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
      "styles.css": STYLES,
    };
  },
  visible: (d) => {
    const { base } = shortlistPieces(d);
    return [
      request(
        "GET",
        "/api/shortlist",
        { status: 200, body: { ids: [2] } },
        null,
        "Server: the list so far",
      ),
      request(
        "POST",
        "/api/shortlist",
        { status: 201, body: { ids: [2, 3] } },
        { id: 3 },
        "Server: one more is saved",
      ),
      request(
        "DELETE",
        "/api/shortlist/2",
        { status: 200, body: { ids: [3] } },
        null,
        "Server: one is taken off",
      ),
      scenarioWith(
        "App: it shows what's saved already",
        [{ respond: true }],
        [
          { selector: "#saved", text: "1 saved" },
          { selector: "li:nth-of-type(2) .save", text: "Saved" },
          { selector: "li:nth-of-type(3) .save", text: "Save" },
        ],
        { api: base },
      ),
      scenarioWith(
        "App: Save tells the server and shows its answer",
        [{ respond: true }, { click: "li:nth-of-type(3) .save" }, { respond: true }],
        [
          { selector: "#saved", text: "2 saved" },
          { selector: "li:nth-of-type(3) .save", text: "Saved" },
        ],
        {
          api: { ...base, "POST /api/shortlist": { status: 201, body: { ids: [2, 3] } } },
          sent: [{ method: "POST", url: "/api/shortlist", body: { id: 3 } }],
        },
      ),
    ];
  },
  hints: [
    "Start with the server and try each request in its window. When all three answer what the README says, turn to the app.",
    "The app needs one more piece of state: the saved ids. Every answer of the server holds the whole list, so take it over as it is.",
    "In the app, one function is enough: choose POST or DELETE by whether the id is saved, then setIds(data.ids). A 404 has to be checked before you look for a duplicate.",
  ],
  plan: [
    "Write the three routes, and try each in the server window",
    "Load the saved ids when the page opens",
    "Give each row its button, and the page its count",
    "Show what the server says when it refuses",
  ],
  tour: [
    ["server/routes.js", "One route so far"],
    ["server/store.js", "The data, and the saved ids"],
    ["App.jsx", "The page, with its list"],
    ["components/Card.jsx", "One row, without a button"],
    ["api.js", "Sends requests for the app"],
  ],
  room: (d) => {
    const { P, ONE } = words(d);
    return {
      story: [
        `Visitors of ${d.company} look at ten ${P}, and when they come back, they've lost the good ones.`,
        "They want to save some. The phone app will use the same routes, so they have to do exactly what the README says.",
      ],
      goals: ["What's saved is still there tomorrow, on every device.", "The button never lies."],
      must: [
        "Write the three routes exactly as the README describes them.",
        "Each row has a button that says “Save” or “Saved” and switches between them.",
        "The page shows how many are saved.",
        "If the server refuses, the button stays as it was, and `#problem` says why.",
      ],
      theory: [
        ...sides,
        h("Asking twice does no harm"),
        p(
          "Phones lose the connection just when the answer comes, and then they ask again. So adding something that's there already isn't an error. The result is the same: it's on the list.",
        ),
        tip(
          "Such a request is called **idempotent**. DELETE should be so as well: the thing is gone, whether or not it was there.",
        ),
        h("Whose list is right?"),
        p(
          "The server's. So it answers each change with the whole list, and the app takes that over instead of working it out itself.",
        ),
        jsx(
          'const data = await api("POST", "/shortlist", { id });\nsetIds(data.ids);   // the server\'s list, not my guess',
        ),
      ],
      client: [
        ...people(d),
        [
          "Signing in",
          "sign in, login, account, whose, several users, user id",
          "Not yet. For now there's one list. Accounts come next month.",
        ],
        [
          "The most you can save",
          "how many, limit, maximum, most",
          "No limit. The most anyone has saved is forty.",
        ],
      ],
      traps: [
        "An id in the path is a text, in the list it's a number.",
        "`POST` with `{}` has no id. That's a 404 too, not a crash.",
      ],
      examples: [
        [
          "POST the same id twice",
          "201, then 200, and the list holds it once",
          "The second time changes nothing, and nobody has to worry about it.",
        ],
        [
          `POST \`{ "id": 99 }\``,
          `404 and "${NOT_FOUND(d)}"`,
          `No ${ONE} has that id. If you saved it, the app would count something that it can't show.`,
        ],
      ],
      bad: [
        "The button says “Saved”, but after a reload it's gone",
        "The app changed its own state and never looked at the server's answer.",
      ],
      play: [
        [
          "Watch them talk",
          "Start it, and look at “Between them”. Which request did the app make?",
          [],
          "One for the list. Yours will add one for the saved ids, and one for each click.",
        ],
        [
          "Ask for a route that isn't there",
          "In the server window, send `GET /api/shortlist`.",
          [],
          '404: that\'s your work. When it answers `{ "ids": [2] }`, the first third is done.',
        ],
      ],
      needs: [
        [
          "The visitor and the page",
          ["user", "app"],
          "visitor, page, app, user",
          "Where it starts.",
        ],
        ["The routes", ["app", "tool"], "route, server, api, express", "Three small ones."],
        [
          `Is there such ${a(ONE)}?`,
          ["check"],
          "exists, 404, known, check, there",
          "Before saving.",
        ],
        [
          "The saved ids on the server",
          ["data", "memory"],
          "shortlist, saved, ids, store",
          "The one truth.",
        ],
        [
          "The app takes over the answer",
          ["memory", "app"],
          "state, answer, ids, takes",
          "And doesn't guess.",
        ],
      ],
      board: [
        [
          "user:Visitor clicks Save",
          "app:React page",
          "tool:Express routes",
          "check:Does it exist? Else 404",
          "data:Shortlist in the store",
        ],
        ["memory:App state = the server's answer"],
      ],
      arrows: [["Express routes", "App state = the server's answer", "ids"]],
      ask: [
        [
          "200, 201, twice",
          "201 when you added it, 200 when it was there already. The body is the same.",
        ],
        [
          "state, count",
          "Keep the ids as state. The count is `ids.length`, and a button asks `ids.includes(item.id)`.",
        ],
      ],
      changes: [
        {
          title: "Add the three routes",
          file: "server/routes.js",
          code: `router.get("/shortlist", (req, res) => res.json({ ids: shortlist }));\n\nrouter.post("/shortlist", (req, res) => {\n  const { id } = req.body;\n  shortlist.push(id);\n  res.status(201).json({ ids: shortlist });\n});\n\nrouter.delete("/shortlist/:id", (req, res) => {\n  const at = shortlist.indexOf(req.params.id);\n  shortlist.splice(at, 1);\n  res.json({ ids: shortlist });\n});\n\nmodule.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Reads, adds and removes.",
          flaw: "It saves any id, also twice. And `req.params.id` is a text, so `indexOf` gives −1, and `splice(-1, 1)` takes off the last one, whichever you clicked. It also doesn't load `shortlist` from the store.",
        },
        {
          title: "Give the row its button",
          file: "components/Card.jsx",
          code: `export function Card({ item, saved, onToggle }) {\n  return (\n    <li>\n      <b>{item.${d.title}}</b>\n      <small>{item.${d.cat.field}}</small>\n      <button className="save" aria-pressed={saved} onClick={onToggle}>\n        {saved ? "Saved" : "Save"}\n      </button>\n    </li>\n  );\n}`,
          replaces: [
            "export function Card({ item }) {",
            "return (",
            "<li>",
            `<b>{item.${d.title}}</b>`,
            `<small>{item.${d.cat.field}}</small>`,
            "</li>",
            ");",
            "}",
          ],
          note: "The row only shows what it's told and reports the click. App still has to hand over `saved` and `onToggle`.",
        },
      ],
      defend: [
        [
          "Why does the server answer with the whole list and not only “ok”?",
          [
            [
              "The app takes it over and can't be wrong",
              "takes",
              "same",
              "agree",
              "truth",
              "sync",
              "right",
            ],
            [
              "Another device may have changed it",
              "another",
              "other device",
              "phone",
              "tab",
              "meanwhile",
              "elsewhere",
            ],
          ],
          "Another device may have changed the list meanwhile. If the app takes over the server's whole list, both agree after every click, without the app having to work anything out. For forty ids that costs nothing.",
        ],
        [
          "Accounts come next month. What changes?",
          [
            ["A list for each user", "each user", "per user", "own list", "user id", "every user"],
            [
              "Who it is comes from the login, never from the body",
              "token",
              "session",
              "login",
              "cookie",
              "signed in",
              "not from the body",
            ],
            ["The paths can stay", "path", "routes", "stay", "same", "app"],
          ],
          "The store keeps one list for each user. Who's asking comes from the session or the token, never from the body, or anyone could change a stranger's list. The paths can stay as they are, so the app hardly changes.",
        ],
      ],
    };
  },
};

/* ------------------------------------------------------------------------- 2: create */

const create: StackFamily = {
  id: "create",
  kind: "feature",
  stack: "fullstack",
  difficulty: "hard",
  minutes: 50,
  domains: ["dishes", "products", "clubs", "movies"],
  title: (d) => `Add ${a(d.one)}, with every mistake explained`,
  hook: () =>
    "The server decides what's valid, and the app shows its words beside the right field.",
  skills: ["React Forms", "Express", "Validation"],
  write: ["server/routes.js", "App.jsx", "components/AddForm.jsx"],
  starter: (d) => {
    const { P, T, C, N, CATS } = words(d);
    return {
      "README.md": readme(
        d,
        `The page lists our ${P}, and has a form that isn't connected.`,
        `${how(d)}

## The new request

\`POST /api/${P}\` with \`${T}\`, \`${C}\` and \`${N}\`.

- \`201\` with the saved row: a new id, and the \`${T}\` without spaces around it
- \`400\` with \`{ "error": "Check the form", "fields": { ... } }\`, one message for **each** field that's wrong:
  - \`${T}\`: "Use 2 to 40 characters"
  - \`${C}\`: "Choose one of the list"
  - \`${N}\`: "Use a whole number from 1"
- \`409\` with \`{ "error": "Check the form", "fields": { "${T}": "This one exists already" } }\`, whatever the capitals

## On the page

- \`#${T}\`, \`#${C}\`, \`#${N}\`, \`#save\`: the form
- \`#${T}-error\` and so on: the server's message for that field`,
      ),
      "server.js": SERVER,
      "server/store.js": store(d, some(d, 3), `\nconst CATEGORIES = ${CATS};\n`, ", CATEGORIES"),
      "server/routes.js": `const express = require("express");\nconst { ${P}, CATEGORIES } = require("./store");\n\nconst router = express.Router();\n\n// GET /api/${P}\nrouter.get("/${P}", (req, res) => {\n  res.json({ items: ${P} });\n});\n\nmodule.exports = router;\n`,
      "api.js": API,
      "components/AddForm.jsx": `import { useState } from "react";\n\nconst EMPTY = { ${T}: "", ${C}: "", ${N}: "" };\n\nexport function AddForm({ onAdd }) {\n  const [values, setValues] = useState(EMPTY);\n  const change = (event) => setValues({ ...values, [event.target.name]: event.target.value });\n\n  const submit = async (event) => {\n    event.preventDefault();\n  };\n\n  return (\n    <form id="add" onSubmit={submit} noValidate>\n      <label>\n        ${cap(T)}\n        <input id="${T}" name="${T}" value={values.${T}} onChange={change} />\n      </label>\n      <label>\n        ${cap(C)}\n        <select id="${C}" name="${C}" value={values.${C}} onChange={change}>\n          <option value="">Choose...</option>\n${d.cat.values.map((value) => `          <option value="${value}">${value}</option>`).join("\n")}\n        </select>\n      </label>\n      <label>\n        ${cap(d.num.label)}\n        <input id="${N}" name="${N}" inputMode="numeric" value={values.${N}} onChange={change} />\n      </label>\n      <button id="save" type="submit">\n        Add\n      </button>\n    </form>\n  );\n}\n`,
      "App.jsx": `import { useEffect, useState } from "react";\nimport { api } from "./api.js";\nimport { AddForm } from "./components/AddForm.jsx";\n\nexport default function App() {\n  const [items, setItems] = useState([]);\n\n  useEffect(() => {\n    api("GET", "/${P}").then((data) => setItems(data.items));\n  }, []);\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <AddForm />\n      <ul>\n        {items.map((item) => (\n          <li key={item.id}>\n            <b>{item.${T}}</b>\n            <small>\n              {item.${C}}, {item.${N}} ${d.num.label}\n            </small>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
      "styles.css": STYLES,
    };
  },
  visible: (d) => createChecks(d).visible,
  hints: [
    "The server is the judge, so begin there. Go through every field and collect all messages before you answer.",
    "An error of the api function carries the server's answer in error.data. The messages for the fields are in error.data.fields.",
    "Collect them in an object called fields, and refuse if it has any keys. In the form, set the errors from error.data?.fields ?? {} and clear the values only after success.",
  ],
  plan: [
    "Write the route: collect every mistake, then the duplicate, then save",
    "Try each refusal in the server window",
    "Connect the form, with the number as a number",
    "Show each message beside its field",
    "Put the saved row into the list",
  ],
  tour: [
    ["server/routes.js", "Only reads so far"],
    ["server/store.js", "The rows, and the allowed categories"],
    ["components/AddForm.jsx", "The form, not connected"],
    ["App.jsx", "The page, with its list"],
    ["api.js", "Turns a refusal into an Error"],
  ],
  room: (d) => {
    const { P, ONE, T, C, N } = words(d);
    return {
      story: [
        `The team at ${d.company} wants to add ${P} itself. The form is there, and the route is missing.`,
        "Last time, the rules stood in the app **and** on the server, and differed after a month. This time only the server has them.",
      ],
      goals: ["One place holds the rules.", "Everyone sees at once which field is wrong, and why."],
      must: [
        "Check all three fields on the server, and answer with every mistake at once.",
        `Refuse a \`${T}\` that exists already with 409, whatever its capitals.`,
        "Show each message beside its field, and keep what was typed.",
        "After saving, the row stands in the list, and the form is empty.",
      ],
      theory: [
        ...sides,
        h("Say everything at once"),
        p(
          "If you answer with the first mistake only, the user corrects it, sends again and hears about the second. Collect them all, then answer once.",
        ),
        js(
          'const fields = {};\nif (...) fields.title = "...";\nif (...) fields.price = "...";\nif (Object.keys(fields).length > 0) return res.status(400).json({ error, fields });',
        ),
        h("Never trust the type"),
        p(
          'Your own form sends a number. Others send `"40"`, `2.5` or nothing at all. `typeof` and `Number.isInteger` say what it is. `.trim()` on something that isn\'t a text breaks the server.',
        ),
      ],
      client: [
        ...people(d),
        [
          "Checks in the app too",
          "check in the app, client side, before sending, frontend validation",
          "Leave them out for now. One place for the rules, please. The server is fast enough.",
        ],
        ["Names that differ only in spaces", "spaces, trim, whitespace", "They're the same to us."],
      ],
      traps: [
        "An empty number field becomes `0` with `Number()`. The server refuses that, which is right.",
        "The message for a field must go away when it's correct on the next try.",
      ],
      examples: [
        ["Send an empty form", "Three messages, each beside its field", "Everything in one go."],
        [
          `Send "${String(some(d, 1)[0]?.[T]).toUpperCase()}"`,
          "409, with a message at the first field",
          `It's the ${ONE} that we have, in other capitals.`,
        ],
      ],
      bad: [
        "“Something went wrong”",
        "Which field? What should I do? The server knows both, and the app kept it to itself.",
      ],
      play: [
        [
          "Press Add",
          "Start it, fill in the form and press Add. What do you see between the app and the server?",
          [],
          "Nothing at all. The form keeps the page from reloading and ends there.",
        ],
        [
          "Be the bad client",
          `In the server window, send \`POST /api/${P}\` with \`{}\`. What should come back?`,
          [],
          "404 today, as there's no such route. Yours should name all three fields.",
        ],
      ],
      needs: [
        ["The form", ["user", "app"], "form, user, team", "It sends, and it shows."],
        [
          "The checks on the server",
          ["check"],
          "check, valid, rules, 400",
          "The only place for the rules.",
        ],
        ["The duplicate", ["check"], "duplicate, exists, 409, already", "It needs the data."],
        ["Saving", ["data", "tool", "app"], "save, store, 201", "Only when all is well."],
        [
          "Messages beside the fields",
          ["app"],
          "message, field, beside, errors",
          "With the server's words.",
        ],
      ],
      board: [
        [
          "app:Form in React",
          "check:Rules on the server, or 400",
          "check:Exists already? 409",
          "data:Save in the store, 201",
        ],
        ["app:Messages beside the fields"],
      ],
      arrows: [["Rules on the server, or 400", "Messages beside the fields", "fields"]],
      ask: [
        [
          "error, data, fields",
          "`api()` throws an Error with `error.data`: that's the body the server sent. `error.data.fields` holds the messages.",
        ],
        [
          "type, number, text",
          "Send `Number(values." +
            N +
            ")`. On the server, `Number.isInteger(value) && value >= 1`.",
        ],
      ],
      changes: [
        {
          title: "Write the route",
          file: "server/routes.js",
          code: `router.post("/${P}", (req, res) => {\n  const { ${T}, ${C}, ${N} } = req.body;\n  if (!${T}) return res.status(400).json({ error: "Check the form", fields: { ${T}: "Use 2 to 40 characters" } });\n  if (!CATEGORIES.includes(${C})) return res.status(400).json({ error: "Check the form", fields: { ${C}: "Choose one of the list" } });\n  const item = { id: ${P}.length + 1, ...req.body };\n  ${P}.push(item);\n  res.status(201).json(item);\n});\n\nmodule.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Checks the fields and saves the row.",
          flaw: `It stops at the first mistake, never checks \`${N}\` or duplicates, and copies the whole body, so a caller can choose the id or add fields of their own.`,
        },
        {
          title: "Let App own the new row",
          file: "App.jsx",
          code: `  const add = async (values) => {\n    const item = await api("POST", "/${P}", values);\n    setItems((now) => [...now, item]);\n  };\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <AddForm onAdd={add} />`,
          replaces: ["return (", "<main>", `<h1>${d.company}</h1>`, "<AddForm />"],
          note: "Sends the values and adds the saved row. If the server refuses, the Error goes on to the form, which has to show it.",
        },
      ],
      defend: [
        [
          "The rules stand only on the server. What does that cost, and what does it bring?",
          [
            [
              "One place, so they can't differ",
              "one place",
              "differ",
              "same rules",
              "single",
              "out of sync",
              "once",
            ],
            [
              "Each mistake costs a request",
              "request",
              "round trip",
              "slower",
              "wait",
              "network",
              "delay",
            ],
          ],
          "There's one place for the rules, so the app and the server can't differ. It costs a request for each try, so on a slow network the user waits a moment for the message. One could share the rules as a file later, if that becomes a problem.",
        ],
        [
          "Why do you build the row field by field and not with `...req.body`?",
          [
            [
              "Callers could add or overwrite fields",
              "add",
              "overwrite",
              "extra",
              "id",
              "any field",
              "own fields",
              "choose",
            ],
            ["Only what's checked gets saved", "only", "checked", "known", "allowed", "expected"],
          ],
          "With the spread, a caller could send an id of their choice or any extra field, such as admin: true, and we'd save it. Field by field, only what I've checked gets in.",
        ],
      ],
    };
  },
};

export function createChecks(d: Domain) {
  const { P, T, C, N } = words(d);
  const items = some(d, 3);
  const good = { [T]: "Sunrise", [C]: d.cat.values[1], [N]: 40 };
  const MSG = {
    [T]: "Use 2 to 40 characters",
    [C]: "Choose one of the list",
    [N]: "Use a whole number from 1",
  };
  const refuse = (status: number, fields: Record<string, JsonValue>) => ({
    status,
    body: { error: "Check the form", fields },
  });
  const TAKEN = { [T]: "This one exists already" };
  const api = { [`GET /api/${P}`]: { body: { items } } };
  const visible: Check[] = [
    request(
      "POST",
      `/api/${P}`,
      { status: 201, body: { id: 4, ...good } },
      { ...good, [T]: " Sunrise " },
      "Server: a good one is saved, trimmed",
    ),
    request(
      "POST",
      `/api/${P}`,
      refuse(400, MSG),
      {},
      "Server: an empty body gets all three messages",
    ),
    scenarioWith(
      "App: a good form is sent and joins the list",
      [
        { respond: true },
        { type: `#${T}`, text: "Sunrise" },
        { select: `#${C}`, value: d.cat.values[1] },
        { type: `#${N}`, text: "40" },
        { submit: "#add" },
        { respond: true },
      ],
      [
        { selector: "li", count: 4 },
        { selector: `#${T}`, value: "" },
      ],
      {
        api: { ...api, [`POST /api/${P}`]: { status: 201, body: { id: 4, ...good } } },
        sent: [{ method: "POST", url: `/api/${P}`, body: good }],
      },
    ),
    scenarioWith(
      "App: the server's messages stand beside their fields",
      [{ respond: true }, { type: `#${T}`, text: "S" }, { submit: "#add" }, { respond: true }],
      [
        { selector: `#${T}-error`, text: MSG[T] ?? "" },
        { selector: `#${C}-error`, text: MSG[C] ?? "" },
        { selector: `#${T}`, value: "S" },
        { selector: "li", count: 3 },
      ],
      { api: { ...api, [`POST /api/${P}`]: refuse(400, { [T]: MSG[T]!, [C]: MSG[C]! }) } },
    ),
  ];
  const hidden: Check[] = [
    request(
      "POST",
      `/api/${P}`,
      refuse(409, TAKEN),
      { ...good, [T]: ` ${String(items[0]?.[T]).toUpperCase()}` },
      "Server: one that exists already, in capitals",
    ),
    request(
      "POST",
      `/api/${P}`,
      refuse(400, { [N]: MSG[N]! }),
      { ...good, [N]: "40" },
      "Server: a number as text is refused",
    ),
    request(
      "POST",
      `/api/${P}`,
      refuse(400, { [N]: MSG[N]! }),
      { ...good, [N]: 2.5 },
      "Server: a fraction is refused",
    ),
    request(
      "POST",
      `/api/${P}`,
      refuse(400, { [T]: MSG[T]!, [C]: MSG[C]! }),
      { ...good, [T]: 7, [C]: "other" },
      "Server: a wrong type doesn't break it",
    ),
    request(
      "POST",
      `/api/${P}`,
      { status: 201, body: { id: 5, ...good, [T]: "Moonlight" } },
      { ...good, [T]: "Moonlight", id: 1, admin: true },
      "Server: extra fields and a chosen id are ignored",
    ),
    request(
      "GET",
      `/api/${P}`,
      {
        status: 200,
        body: { items: [...items, { id: 4, ...good }, { id: 5, ...good, [T]: "Moonlight" }] },
      },
      null,
      "Server: only the good one was saved",
    ),
    scenarioWith(
      "App: a duplicate shows at the first field, and the text stays",
      [
        { respond: true },
        { type: `#${T}`, text: "Sunrise" },
        { submit: "#add" },
        { respond: true },
      ],
      [
        { selector: `#${T}-error`, text: "This one exists already" },
        { selector: `#${N}-error`, exists: false },
        { selector: `#${T}`, value: "Sunrise" },
      ],
      { api: { ...api, [`POST /api/${P}`]: refuse(409, TAKEN) } },
    ),
  ];
  return { visible, hidden };
}

/* ----------------------------------------------------------------------- 3: contract */

const contract: StackFamily = {
  id: "contract",
  kind: "bug",
  stack: "fullstack",
  difficulty: "medium",
  minutes: 40,
  domains: ["books", "flights", "games", "cars"],
  title: (d) => `The ${d.one} page where both sides are right`,
  hook: () =>
    "The app and the server were written in different weeks. Find the four places where they disagree.",
  skills: ["Debugging", "REST API", "React"],
  write: ["server/routes.js", "App.jsx"],
  starter: (d) => {
    const { P, T, C, N, F } = words(d);
    return {
      "README.md": readme(
        d,
        `The page lists our ${P}, and lets the team change \`${F}\`.`,
        `${how(d)}

## The promise

- \`GET /api/${P}\` answers \`{ "items": [...], "total": 5 }\`. With \`?${C}=${d.cat.values[0]}\`, only those, and \`total\` counts them.
- \`PATCH /api/${P}/2\` with \`{ "${F}": true }\` answers \`200\` with the changed row. The value has to be true or false, else \`400\` with \`{ "error": "${F} must be true or false" }\`.
- An unknown id is \`404\` with \`{ "error": "${NOT_FOUND(d)}" }\`.

## On the page

- \`#total\`: "5 ${P}"
- \`#category\`: the filter, with "all" first
- \`.switch\`: a row's checkbox for \`${F}\`

## Reported

1. The list stays empty.
2. Choosing a category changes nothing.
3. The checkbox can be ticked, never unticked.
4. For an unknown id, the phone app gets 200.

The phone app already keeps to the promise above. So whichever side differs from it is the wrong one.`,
      ),
      "server.js": SERVER,
      "server/store.js": store(d, some(d, 5)),
      "server/routes.js": `const express = require("express");\nconst { ${P} } = require("./store");\n\nconst router = express.Router();\n\n// GET /api/${P}?${C}=...\nrouter.get("/${P}", (req, res) => {\n  const { type } = req.query;\n  const found = type ? ${P}.filter((entry) => entry.${C} === type) : ${P};\n  res.json({ items: found, total: ${P}.length });\n});\n\n// PATCH /api/${P}/:id\nrouter.patch("/${P}/:id", (req, res) => {\n  const item = ${P}.find((entry) => entry.id === Number(req.params.id));\n  if (!item) return res.json({ error: "${NOT_FOUND(d)}" });\n  if (!req.body.${F}) {\n    return res.status(400).json({ error: "${F} must be true or false" });\n  }\n  item.${F} = req.body.${F};\n  res.json(item);\n});\n\nmodule.exports = router;\n`,
      "api.js": API,
      "App.jsx": `import { useEffect, useState } from "react";\nimport { api } from "./api.js";\n\nconst CATEGORIES = ${words(d).CATS};\n\nexport default function App() {\n  const [items, setItems] = useState([]);\n  const [category, setCategory] = useState("all");\n\n  useEffect(() => {\n    const path = category === "all" ? "/${P}" : "/${P}?${C}=" + category;\n    api("GET", path).then((data) => setItems(data.${P} ?? []));\n  }, []);\n\n  const change = async (item, value) => {\n    const saved = await api("PATCH", "/${P}/" + item.id, { ${F}: value });\n    setItems((now) => now.map((entry) => (entry.id === saved.id ? saved : entry)));\n  };\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <div className="row">\n        <select id="category" value={category} onChange={(event) => setCategory(event.target.value)}>\n          <option value="all">all</option>\n          {CATEGORIES.map((name) => (\n            <option key={name} value={name}>\n              {name}\n            </option>\n          ))}\n        </select>\n        <span id="total">\n          {items.length} ${P}\n        </span>\n      </div>\n      <ul>\n        {items.map((item) => (\n          <li key={item.id}>\n            <b>{item.${T}}</b>\n            <small>\n              {item.${N}} ${d.num.label}\n            </small>\n            <input\n              className="switch"\n              type="checkbox"\n              aria-label={"${cap(d.flag.label)}: " + item.${T}}\n              checked={item.${F}}\n              onChange={(event) => change(item, event.target.checked)}\n            />\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
      "styles.css": STYLES,
    };
  },
  visible: (d) => contractChecks(d).visible,
  hints: [
    "For each report, look at the request between the two sides. Is the question wrong, or the answer? Compare it with the promise in the README.",
    "Two mistakes are in how things are called: one in a body, one in a query. One effect doesn't know when to run again. And false isn't the same as missing.",
    'The app reads data.items. The effect depends on category. The server reads the query by its promised name, counts what it found, checks typeof === "boolean", and sets the status 404.',
  ],
  plan: [
    "Read the promise, and send each request by hand",
    "Note for each report which side breaks the promise",
    "Repair one after the other, and try again after each",
    "Click through the app, and watch the requests",
  ],
  tour: [
    ["README.md", "The promise both sides made"],
    ["server/routes.js", "Two routes, with their mistakes"],
    ["App.jsx", "The page, with its mistakes"],
    ["api.js", "Sends requests, and is fine"],
  ],
  room: (d) => {
    const { P, C, F } = words(d);
    return {
      story: [
        `Two people wrote ${d.company}'s page: one the app, the other the server. Each tested their own part, and all was green.`,
        "Together, nothing works. The promise in the README is right. Find out who breaks it, and where.",
      ],
      goals: [
        "The app and the server speak the same language.",
        "The phone app, which is right, goes on working.",
      ],
      must: [
        `The list shows, and \`#total\` says how many.`,
        `Choosing a \`${C}\` loads only those, and \`total\` counts only those.`,
        `\`${F}\` can be switched on **and** off.`,
        "An unknown id is a real 404.",
      ],
      theory: [
        ...sides,
        h("Look between them"),
        p(
          "With two programs, the first question isn't “what's wrong?” but “on which side?”. Look at the request as it leaves the app, and at the answer as it leaves the server. Compare both with the promise.",
        ),
        list([
          "Request wrong: repair the app.",
          "Request right, answer wrong: repair the server.",
          "Both right: look at what the app does with the answer.",
        ]),
        h("`false` is a value"),
        p(
          "`if (!value)` is true for `false`, `0`, an empty text and for nothing at all. If you want to know whether something was sent, ask for its type.",
        ),
        warn("Don't bend the server until your app works. Others rely on the promise as well."),
      ],
      client: [
        ...people(d),
        [
          "Which side to change",
          "which side, change the api, contract, readme, phone app",
          "The README is right. The phone app has kept to it for a year.",
        ],
        [
          "When it started",
          "when, since, started, before",
          "It never worked together. Both were finished last Friday.",
        ],
      ],
      traps: [
        "If you only repair what the app shows, the phone app still gets a 200 for an unknown id.",
        "`total` for a filtered list.",
      ],
      examples: [
        [
          `GET /api/${P}?${C}=${d.cat.values[0]}`,
          '{ "items": [2 rows], "total": 2 }',
          "Total counts what was found, not everything.",
        ],
        [
          `PATCH /api/${P}/1 with { "${F}": false }`,
          "200 and the changed row",
          "false is a proper value, and not a missing one.",
        ],
      ],
      bad: [
        `Status 200, with { "error": "${NOT_FOUND(d)}" }`,
        "Whoever reads the body sees an error. Programs read the status first, and that says that all is well.",
      ],
      play: [
        [
          "Whose fault is the empty list?",
          "Start it. The list is empty. Look at “Between them”, then send the same request in the server window.",
          [],
          "The server sends five rows. So the app gets them, and looks for them in the wrong place.",
        ],
        [
          "Untick a box",
          `Send \`PATCH /api/${P}/1\` with \`{ "${F}": false }\`.`,
          [],
          "400, though it's a proper value. This one is the server's.",
        ],
      ],
      needs: [
        ["The app", ["app", "user"], "app, react, page", "Asks, and reads the answer."],
        [
          "The promise",
          ["note", "check"],
          "promise, contract, readme, agree",
          "It decides who's right.",
        ],
        [
          "The server's routes",
          ["app", "tool"],
          "server, route, express, api",
          "Reads the query and the body.",
        ],
        [
          "The check of the value",
          ["check"],
          "true or false, boolean, valid, type",
          "False is allowed.",
        ],
        ["The data", ["data"], `store, data, ${P}`, "It's fine."],
      ],
      board: [
        ["app:React app", "tool:Server routes", "check:Is it true or false?", "data:Store"],
        ["note:The promise in the README"],
      ],
      arrows: [
        ["React app", "The promise in the README"],
        ["Server routes", "The promise in the README"],
      ],
      ask: [
        ["empty, list", "The rows arrive. Look at which field of the answer the app reads."],
        [
          "category, filter, effect",
          "An effect with `[]` runs once. It has to run again when the category changes.",
        ],
        ["false, untick, 400", `\`!false\` is true. Ask \`typeof req.body.${F} !== "boolean"\`.`],
      ],
      changes: [
        {
          title: "Read the right field, whenever the category changes",
          file: "App.jsx",
          code: `    api("GET", path).then((data) => setItems(data.items));\n  }, [category]);`,
          replaces: [`api("GET", path).then((data) => setItems(data.${P} ?? []));`, "}, []);"],
          note: "Repairs two mistakes in the app. The server still has its own.",
        },
        {
          title: "Make the server fit the app",
          file: "server/routes.js",
          code: `  res.json({ ${P}: found, total: found.length });`,
          replaces: [`res.json({ items: found, total: ${P}.length });`],
          note: "The app looks for a field with the name of the data, so the server now sends it.",
          flaw: "It breaks the promise for the phone app, which reads `items`. The README decides, so the app has to change. Counting `found` for the total is right, though.",
        },
      ],
      defend: [
        [
          "Both sides had green tests. How could that happen?",
          [
            [
              "Each tested with its own idea of the other",
              "own",
              "mock*",
              "fake",
              "assum*",
              "idea",
              "alone",
              "separately",
              "pretend",
            ],
            [
              "Nobody tested them together",
              "together",
              "integration",
              "end to end",
              "both",
              "real server",
            ],
          ],
          "Each side was tested against its own idea of the other: the app with a pretend server that sent the wrong field. Nobody ran them together. A few tests that go through both sides would have found all four.",
        ],
        [
          "How would you keep the two sides from drifting apart again?",
          [
            [
              "Write the promise down so that programs can check it",
              "schema",
              "openapi",
              "types",
              "contract",
              "shared",
              "typescript",
              "zod",
            ],
            [
              "Check it on each change",
              "ci",
              "test",
              "each change",
              "automatic*",
              "every commit",
              "pipeline",
            ],
          ],
          "I'd turn the README's promise into a schema, such as OpenAPI or shared types, that both sides use. The tests on both sides check against it in CI on every change, so whoever breaks the promise sees it at once.",
        ],
      ],
    };
  },
};

export function contractChecks(d: Domain) {
  const { P, C, F } = words(d);
  const items = some(d, 5);
  const [V] = d.cat.values;
  const of = items.filter((row) => row[C] === V);
  const first = items[0]!;
  const last = items[4]!;
  const api = {
    [`GET /api/${P}`]: { body: { items, total: 5 } },
    [`GET /api/${P}?${C}=${V}`]: { body: { items: of, total: of.length } },
  };
  const visible: Check[] = [
    request(
      "GET",
      `/api/${P}?${C}=${V}`,
      { status: 200, body: { items: of, total: of.length } },
      null,
      "Server: only one kind, and total counts them",
    ),
    request(
      "PATCH",
      `/api/${P}/1`,
      { status: 200, body: { ...first, [F]: false } },
      { [F]: false },
      "Server: it can be switched off",
    ),
    scenarioWith(
      "App: the list and its total show",
      [{ respond: true }],
      [
        { selector: "li", count: 5 },
        { selector: "#total", text: `5 ${P}` },
      ],
      { api },
    ),
    scenarioWith(
      "App: choosing a kind loads just that",
      [{ respond: true }, { select: "#category", value: V }, { respond: true }],
      [
        { selector: "li", count: of.length },
        { selector: "#total", text: `${of.length} ${P}` },
      ],
      { api, sent: [{ method: "GET", url: `/api/${P}?${C}=${V}` }] },
    ),
  ];
  const hidden: Check[] = [
    request(
      "PATCH",
      `/api/${P}/99`,
      { status: 404, body: { error: NOT_FOUND(d) } },
      { [F]: true },
      "Server: an unknown id is a real 404",
    ),
    request(
      "PATCH",
      `/api/${P}/5`,
      { status: 200, body: { ...last, [F]: true } },
      { [F]: true },
      "Server: it can be switched on",
    ),
    request(
      "PATCH",
      `/api/${P}/1`,
      { status: 400, body: { error: `${F} must be true or false` } },
      { [F]: "yes" },
      "Server: a text is refused",
    ),
    request(
      "PATCH",
      `/api/${P}/1`,
      { status: 400, body: { error: `${F} must be true or false` } },
      {},
      "Server: nothing at all is refused",
    ),
    request(
      "GET",
      `/api/${P}`,
      {
        status: 200,
        body: {
          items: items.map((row) =>
            row.id === 1 ? { ...row, [F]: false } : row.id === 5 ? { ...row, [F]: true } : row,
          ),
          total: 5,
        },
      },
      null,
      "Server: the changes were kept, and nothing else",
    ),
    scenarioWith(
      "App: a box is unticked, and shows what the server saved",
      [{ respond: true }, { click: "li:nth-of-type(1) .switch" }, { respond: true }],
      [{ selector: "li:nth-of-type(1) .switch", checked: !first[F] }],
      {
        api: { ...api, [`PATCH /api/${P}/1`]: { body: { ...first, [F]: !first[F] } } },
        sent: [{ method: "PATCH", url: `/api/${P}/1`, body: { [F]: !first[F] } }],
      },
    ),
    scenarioWith(
      "App: back to all of them",
      [
        { respond: true },
        { select: "#category", value: V },
        { respond: true },
        { select: "#category", value: "all" },
        { respond: true },
      ],
      [{ selector: "li", count: 5 }],
      { api },
    ),
  ];
  return { visible, hidden };
}

/* -------------------------------------------------------------------------- 4: stock */

const LEFT = [3, 1, 0, 8];
export const withPlaces = (d: Domain) =>
  some(d, 4).map((row, i) => ({ ...row, left: LEFT[i] ?? 0 }));

const stock: StackFamily = {
  id: "last-place",
  kind: "feature",
  stack: "fullstack",
  difficulty: "hard",
  minutes: 50,
  domains: ["events", "workshops", "buses", "sessions"],
  title: (d) => `Two people, one last ${d.one} place`,
  hook: () => "Book places so that nobody ever gets one that's gone, and say so kindly.",
  skills: ["Express", "React", "Concurrency"],
  write: ["server/routes.js", "App.jsx", "components/BookRow.jsx"],
  starter: (d) => {
    const { P, T } = words(d);
    return {
      "README.md": readme(
        d,
        `The page shows our ${P} and how many places are left.`,
        `${how(d)}

## The new request

\`POST /api/${P}/1/book\` with \`{ "count": 2 }\`

- \`200\` with \`{ "id": 1, "left": 1 }\`: booked
- \`409\` with \`{ "error": "Only 1 left", "left": 1 }\`: not enough, and **nothing** is booked. With none left, the text is "Sold out".
- \`400\` with \`{ "error": "Book 1 to 4 places" }\`: anything but a whole number from 1 to 4
- \`404\` with \`{ "error": "${NOT_FOUND(d)}" }\`

## On the page

- \`.left\`: "3 left", or "Sold out"
- \`.count\`: a select with 1 to 4
- \`.book\`: the button, locked when it's sold out or while it's booking
- \`.message\`: "Booked 2", or what the server said`,
      ),
      "server.js": SERVER,
      "server/store.js": store(d, withPlaces(d)),
      "server/routes.js": `const express = require("express");\nconst { ${P} } = require("./store");\n\nconst router = express.Router();\n\n// GET /api/${P}\nrouter.get("/${P}", (req, res) => {\n  res.json({ items: ${P} });\n});\n\nmodule.exports = router;\n`,
      "api.js": API,
      "components/BookRow.jsx": `export function BookRow({ item }) {\n  return (\n    <li>\n      <b>{item.${T}}</b>\n      <span className="left">{item.left} left</span>\n    </li>\n  );\n}\n`,
      "App.jsx": `import { useEffect, useState } from "react";\nimport { api } from "./api.js";\nimport { BookRow } from "./components/BookRow.jsx";\n\nexport default function App() {\n  const [items, setItems] = useState([]);\n\n  useEffect(() => {\n    api("GET", "/${P}").then((data) => setItems(data.items));\n  }, []);\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <ul>\n        {items.map((item) => (\n          <BookRow key={item.id} item={item} />\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
      "styles.css": STYLES,
    };
  },
  visible: (d) => stockChecks(d).visible,
  hints: [
    "The page may be ten minutes old. So who's the only one that knows how many are left? That one has to decide.",
    "On the server: find it, check the number, compare with what's left, and only then take away. In the app, take over `left` from the answer, also from a refusal.",
    "A refusal is an Error with error.data.left. Tell App about the new number in both cases, and let each row keep its own message and its own lock.",
  ],
  plan: [
    "Write the route: 404, 400, 409, then book",
    "Give each row a select, a button and a message",
    "Lock the button while it's booking",
    "Take over the number from every answer, a refusal too",
  ],
  tour: [
    ["server/routes.js", "Only reads so far"],
    ["server/store.js", "The rows, with the places left"],
    ["App.jsx", "Owns the list"],
    ["components/BookRow.jsx", "One row, without a button"],
    ["api.js", "Turns a refusal into an Error"],
  ],
  room: (d) => {
    const { P, ONE } = words(d);
    return {
      story: [
        `${d.company} sold the last place of ${a(ONE)} twice. One of the two stood outside in the rain and wrote about it.`,
        "Bookings go through the page now. The server has the last word, and the page has to take it well.",
      ],
      goals: [
        "Nobody ever books a place that isn't there.",
        "Whoever comes too late learns it at once, and sees what's left.",
      ],
      must: [
        "Write the route with its four answers, exactly as in the README.",
        "A refused booking takes nothing away.",
        "The page shows the new number after each answer, also after a refusal.",
        "The button is locked while booking and when it's sold out.",
      ],
      theory: [
        ...sides,
        h("The page is always a little old"),
        p(
          "“1 left” was true when the page loaded. Now someone else may have it. So the page can only **ask** for a booking. The server compares and takes away in one step, and it's the only one that may.",
        ),
        js(
          "if (count > item.left) return res.status(409)...;\nitem.left -= count;   // nothing else can run between these two lines",
        ),
        p(
          "In Node, one piece of code runs to its end before the next begins, so these two lines can't be separated. An `await` between them would open a gap.",
        ),
        h("409 means: it clashes"),
        p(
          "The request makes sense, but not at this moment. Send along what the caller needs to go on: here, how many are left.",
        ),
      ],
      client: [
        ...people(d),
        [
          "Half a booking",
          "part, partial, fewer, some of them, half",
          "No. A family of four doesn't want two places.",
        ],
        [
          "The most for one person",
          "how many, most, limit, maximum, four",
          "Four. Groups should call us.",
        ],
        ["Paying", "pay, payment, price, money", "At the door, for now."],
      ],
      traps: [
        "If two rows share one lock, booking one blocks the other.",
        "After a 409, the old number on the page is wrong. The answer holds the right one.",
      ],
      examples: [
        [
          "2 places, when 1 is left",
          '409 { "error": "Only 1 left", "left": 1 }',
          "Not one of them is booked. The person decides what to do.",
        ],
        [
          "The last place, twice at once",
          "One gets 200, the other “Sold out”",
          "Whoever reaches the server first.",
        ],
      ],
      bad: [
        "-1 left",
        "Nobody compared before taking away. The number on the page looked fine to both.",
      ],
      play: [
        [
          "Look at the old page",
          "Start it, and imagine that you opened it an hour ago. Which of the numbers can you trust?",
          [],
          "None. They were right when the page loaded, and nobody told it since.",
        ],
        [
          "Two tabs",
          "How would two people with the same page get into trouble? Write the steps down.",
          [],
          "Both see 1 left, both click, and the server takes away twice. Unless it compares first.",
        ],
      ],
      needs: [
        [
          "The two visitors",
          ["user"],
          "visitor, user, people, person",
          "They act at the same time.",
        ],
        ["The page", ["app"], "page, app, react, row", "It asks, and never decides."],
        [
          "The check on the server",
          ["check"],
          "enough, left, check, compare, 409",
          "In one step with taking away.",
        ],
        [
          "Taking away the places",
          ["tool", "data", "app"],
          "take, book, places, store",
          "Only on the server.",
        ],
        [
          "The new number for the page",
          ["app", "memory"],
          "number, new, answer, update, message",
          "Also after a refusal.",
        ],
      ],
      board: [
        [
          "user:Two visitors",
          "app:React page",
          "check:Enough left? Else 409",
          "data:Take the places in the store",
        ],
        ["app:New number and message"],
      ],
      arrows: [["Enough left? Else 409", "New number and message", "left"]],
      ask: [
        [
          "race, same time, twice",
          "Compare and take away on the server, without an `await` in between.",
        ],
        [
          "409, left, refused",
          "`error.data.left` holds the right number. Use it to correct the page.",
        ],
      ],
      changes: [
        {
          title: "Write the booking route",
          file: "server/routes.js",
          code: `router.post("/${P}/:id/book", (req, res) => {\n  const item = ${P}.find((entry) => entry.id === Number(req.params.id));\n  if (!item) return res.status(404).json({ error: "${NOT_FOUND(d)}" });\n  const { count } = req.body;\n  if (!Number.isInteger(count) || count < 1 || count > 4) {\n    return res.status(400).json({ error: "Book 1 to 4 places" });\n  }\n  item.left -= count;\n  res.json({ id: item.id, left: item.left });\n});\n\nmodule.exports = router;`,
          replaces: ["module.exports = router;"],
          note: "Finds it, checks the number and takes the places.",
          flaw: "It never compares with what's left, so the number goes below zero, and the last place is sold twice. That's the very thing they complained about.",
        },
        {
          title: "Let App take over the new number",
          file: "App.jsx",
          code: `  const setLeft = (id, left) =>\n    setItems((now) => now.map((item) => (item.id === id ? { ...item, left } : item)));\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <ul>\n        {items.map((item) => (\n          <BookRow key={item.id} item={item} onLeft={setLeft} />\n        ))}`,
          replaces: [
            "return (",
            "<main>",
            `<h1>${d.company}</h1>`,
            "<ul>",
            "{items.map((item) => (",
            "<BookRow key={item.id} item={item} />",
            "))}",
          ],
          note: "Gives each row a way to report the new number. The row still has to book and call it.",
        },
      ],
      defend: [
        [
          "The page locks the button when nothing is left. Why does the server check all the same?",
          [
            [
              "The page may be old",
              "old",
              "stale",
              "out of date",
              "minutes",
              "meanwhile",
              "loaded",
            ],
            ["Two can click at the same time", "same time", "two", "both", "at once", "race"],
          ],
          "The page shows what was true when it loaded. Two people can see the same last place and both click. Only the server knows the number now, so only it can decide.",
        ],
        [
          "Next month there are two servers and one database. Is your check still safe?",
          [
            [
              "No, both can read before either writes",
              "no",
              "both read",
              "between",
              "race",
              "not safe",
              "two servers",
            ],
            [
              "Let the database compare and take away in one step",
              "one step",
              "one statement",
              "atomic",
              "where",
              "transaction",
              "lock",
              "update",
            ],
          ],
          "No. Both servers can read 1 before either writes 0. The database has to do both in one statement: update, take away 2, where left is at least 2. If no row was changed, there wasn't enough, and I answer 409.",
        ],
      ],
    };
  },
};

export function stockChecks(d: Domain) {
  const { P } = words(d);
  const items = withPlaces(d);
  const api = { [`GET /api/${P}`]: { body: { items } } };
  const row = (n: number, rest: string) => `li:nth-of-type(${n}) ${rest}`;
  const LIMIT = { status: 400, body: { error: "Book 1 to 4 places" } };
  const visible: Check[] = [
    request(
      "POST",
      `/api/${P}/1/book`,
      { status: 200, body: { id: 1, left: 1 } },
      { count: 2 },
      "Server: two places are booked",
    ),
    request(
      "POST",
      `/api/${P}/1/book`,
      { status: 409, body: { error: "Only 1 left", left: 1 } },
      { count: 2 },
      "Server: two more are refused, as only one is left",
    ),
    request(
      "POST",
      `/api/${P}/3/book`,
      { status: 409, body: { error: "Sold out", left: 0 } },
      { count: 1 },
      "Server: sold out",
    ),
    scenarioWith(
      "App: book two, and see the new number",
      [
        { respond: true },
        { select: row(1, ".count"), value: "2" },
        { click: row(1, ".book") },
        { respond: true },
      ],
      [
        { selector: row(1, ".left"), text: "1 left" },
        { selector: row(1, ".message"), text: "Booked 2" },
      ],
      {
        api: { ...api, [`POST /api/${P}/1/book`]: { body: { id: 1, left: 1 } } },
        sent: [{ method: "POST", url: `/api/${P}/1/book`, body: { count: 2 } }],
      },
    ),
    scenarioWith(
      "App: too late, so it shows why, and what's left",
      [{ respond: true }, { click: row(2, ".book") }, { respond: true }],
      [
        { selector: row(2, ".message"), text: "Sold out" },
        { selector: row(2, ".left"), text: "Sold out" },
        { selector: row(2, ".book"), disabled: true },
      ],
      {
        api: {
          ...api,
          [`POST /api/${P}/2/book`]: { status: 409, body: { error: "Sold out", left: 0 } },
        },
      },
    ),
  ];
  const hidden: Check[] = [
    request(
      "POST",
      `/api/${P}/1/book`,
      { status: 200, body: { id: 1, left: 0 } },
      { count: 1 },
      "Server: the refused one took nothing",
    ),
    request(
      "POST",
      `/api/${P}/99/book`,
      { status: 404, body: { error: NOT_FOUND(d) } },
      { count: 1 },
      "Server: an unknown id",
    ),
    request("POST", `/api/${P}/4/book`, LIMIT, { count: 5 }, "Server: five are too many"),
    request("POST", `/api/${P}/4/book`, LIMIT, { count: "2" }, "Server: a text isn't a number"),
    request(
      "POST",
      `/api/${P}/4/book`,
      LIMIT,
      { count: -2 },
      "Server: a negative number adds no places",
    ),
    request(
      "POST",
      `/api/${P}/4/book`,
      { status: 200, body: { id: 4, left: 4 } },
      { count: 4 },
      "Server: four are fine",
    ),
    scenarioWith(
      "App: a sold-out row is locked from the start",
      [{ respond: true }],
      [
        { selector: row(3, ".left"), text: "Sold out" },
        { selector: row(3, ".book"), disabled: true },
        { selector: row(1, ".book"), disabled: false },
      ],
      { api },
    ),
    scenarioWith(
      "App: only the row that's booking is locked",
      [
        { respond: true },
        { click: row(1, ".book") },
        {
          expect: [
            { selector: row(1, ".book"), disabled: true },
            { selector: row(4, ".book"), disabled: false },
          ],
        },
        { respond: true },
      ],
      [
        { selector: row(1, ".book"), disabled: false },
        { selector: row(1, ".left"), text: "2 left" },
      ],
      { api: { ...api, [`POST /api/${P}/1/book`]: { body: { id: 1, left: 2 } } } },
    ),
  ];
  return { visible, hidden };
}

export const FULL_FAMILIES: StackFamily[] = [save, create, contract, stock];
