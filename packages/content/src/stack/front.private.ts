import { scenario, scenarioWith } from "../helpers.js";
import { formChecks, FRONT_FAMILIES, undoChecks } from "./front.js";
import { cap, some, words, type StackSecret } from "./kit.js";
import type { Domain } from "../repo/domains.js";

/** Server only: the React rounds' reference answers and hidden checks. */

const starter = (id: string, d: Domain) => {
  const family = FRONT_FAMILIES.find((entry) => entry.id === id);
  if (!family) throw new Error(id);
  return family.starter(d);
};

export const FRONT_SECRETS: Record<string, StackSecret> = {
  find: {
    solution: (d) => {
      const { P, T, C, F } = words(d);
      return {
        ...starter("find", d),
        "lib/find.js": `// Which ${P} fit what the visitor asked for? Give back a new list.\nexport function find(${P}, { query, category, only }) {\n  const wanted = query.trim().toLowerCase();\n  return ${P}.filter(\n    (item) =>\n      item.${T}.toLowerCase().includes(wanted) &&\n      (category === "all" || item.${C} === category) &&\n      (!only || item.${F}),\n  );\n}\n`,
        "components/Toolbar.jsx": `export function Toolbar({ filters, categories, onChange }) {\n  return (\n    <div className="row">\n      <label>\n        Search\n        <input\n          id="query"\n          value={filters.query}\n          onChange={(event) => onChange({ ...filters, query: event.target.value })}\n        />\n      </label>\n      <label>\n        ${cap(C)}\n        <select\n          id="category"\n          value={filters.category}\n          onChange={(event) => onChange({ ...filters, category: event.target.value })}\n        >\n          <option value="all">all</option>\n          {categories.map((name) => (\n            <option key={name} value={name}>\n              {name}\n            </option>\n          ))}\n        </select>\n      </label>\n      <label>\n        ${cap(d.flag.label)}\n        <input\n          id="only"\n          type="checkbox"\n          checked={filters.only}\n          onChange={(event) => onChange({ ...filters, only: event.target.checked })}\n        />\n      </label>\n    </div>\n  );\n}\n`,
        "App.jsx": `import { useState } from "react";\nimport { CATEGORIES, ${P} } from "./data/${P}.js";\nimport { Card } from "./components/Card.jsx";\nimport { Toolbar } from "./components/Toolbar.jsx";\nimport { find } from "./lib/find.js";\n\nconst EMPTY = { query: "", category: "all", only: false };\n\nexport default function App() {\n  const [filters, setFilters] = useState(EMPTY);\n  const shown = find(${P}, filters);\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <Toolbar filters={filters} categories={CATEGORIES} onChange={setFilters} />\n      <p id="count">\n        {shown.length} of {${P}.length} ${P}\n      </p>\n      {shown.length === 0 && (\n        <p id="none">\n          Nothing fits.{" "}\n          <button id="clear" onClick={() => setFilters(EMPTY)}>\n            Clear the filters\n          </button>\n        </p>\n      )}\n      <ul>\n        {shown.map((item) => (\n          <Card key={item.id} item={item} />\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
      };
    },
    hidden: (d) => {
      const all = some(d, 12);
      const only = all.filter((row) => row[d.flag.field]);
      const both = only.filter((row) => row[d.cat.field] === d.cat.values[0]);
      const word = String(all[0]?.[d.title]);
      return [
        scenario(
          "Only the ticked kind shows",
          [{ click: "#only" }],
          [
            { selector: "li", count: only.length },
            { selector: "#count", text: `${only.length} of 12 ${d.path}` },
          ],
        ),
        scenario(
          "The checkbox and the category work together",
          [{ click: "#only" }, { select: "#category", value: d.cat.values[0] }],
          [{ selector: "li", count: both.length }],
        ),
        scenario(
          "Spaces around the search don't matter",
          [{ type: "#query", text: `  ${word.toLowerCase()} ` }],
          [{ selector: "li b", text: word }],
        ),
        scenario(
          "Two spaces are no search",
          [{ type: "#query", text: "  " }],
          [{ selector: "li", count: 12 }],
        ),
        scenario(
          "Nothing fits: it says so, and one click clears everything",
          [
            { type: "#query", text: "zzzz" },
            { click: "#only" },
            {
              expect: [
                { selector: "#none", exists: true },
                { selector: "li", count: 0 },
              ],
            },
            { click: "#clear" },
          ],
          [
            { selector: "li", count: 12 },
            { selector: "#query", value: "" },
            { selector: "#only", checked: false },
            { selector: "#none", exists: false },
          ],
        ),
      ];
    },
    mistakes: [
      "Keeping the filtered rows as state, always one letter behind",
      "Letting the last filter replace the others instead of combining them",
      "Clearing the list but not the inputs",
    ],
  },
  form: {
    solution: (d) => {
      const { P, T, C, N } = words(d);
      const given = starter("form", d);
      const field = (id: string) =>
        `        {errors.${id} && (\n          <span id="${id}-error" className="error">\n            {errors.${id}}\n          </span>\n        )}\n`;
      const after = (code: string, input: string, id: string) =>
        code.replace(input, `${input}\n${field(id)}`.trimEnd());
      let formCode = given["components/AddForm.jsx"] ?? "";
      formCode = formCode
        .replace(
          `import { useState } from "react";\n`,
          `import { useState } from "react";\nimport { check } from "../lib/check.js";\n`,
        )
        .replace(
          `  const [values, setValues] = useState(EMPTY);\n`,
          `  const [values, setValues] = useState(EMPTY);\n  const [errors, setErrors] = useState({});\n  const [saving, setSaving] = useState(false);\n`,
        )
        .replace(
          `  const submit = (event) => {\n    event.preventDefault();\n  };\n`,
          `  const submit = async (event) => {\n    event.preventDefault();\n    if (saving) return;\n    const found = check(values);\n    setErrors(found);\n    if (Object.keys(found).length > 0) return;\n    setSaving(true);\n    try {\n      const response = await fetch("/api/${P}", {\n        method: "POST",\n        headers: { "Content-Type": "application/json" },\n        body: JSON.stringify({\n          ${T}: values.${T}.trim(),\n          ${C}: values.${C},\n          ${N}: Number(values.${N}),\n        }),\n      });\n      const data = await response.json();\n      if (response.ok) {\n        onAdded(data);\n        setValues(EMPTY);\n      } else setErrors({ form: data.error });\n    } catch {\n      setErrors({ form: "Can't reach the server. Try again." });\n    }\n    setSaving(false);\n  };\n`,
        )
        .replace(
          `      <button id="save" type="submit">\n        Add\n      </button>`,
          `      {errors.form && (\n        <p id="form-error" className="error">\n          {errors.form}\n        </p>\n      )}\n      <button id="save" type="submit" disabled={saving}>\n        {saving ? "Saving..." : "Add"}\n      </button>`,
        );
      formCode = after(
        formCode,
        `        <input id="${T}" name="${T}" value={values.${T}} onChange={change} />`,
        T,
      );
      formCode = after(
        formCode,
        `        <input id="${N}" name="${N}" inputMode="numeric" value={values.${N}} onChange={change} />`,
        N,
      );
      return {
        ...given,
        "lib/check.js": `// What's wrong with these values? Give back { field: message }, or {} if all is well.\nexport function check(values) {\n  const errors = {};\n  if (!values.${T}.trim()) errors.${T} = "Give it a ${T}";\n  if (!/^[1-9]\\d*$/.test(values.${N}.trim())) errors.${N} = "Enter a whole number of 1 or more";\n  return errors;\n}\n`,
        "components/AddForm.jsx": formCode,
        "App.jsx": (given["App.jsx"] ?? "").replace(
          "<AddForm />",
          "<AddForm onAdded={(item) => setItems((now) => [...now, item])} />",
        ),
      };
    },
    hidden: (d) => formChecks(d).hidden,
    mistakes: [
      "Taking a 409 for a saved row, because fetch doesn't throw",
      "Clearing the form before the answer is there",
      "Sending the number as text",
      "Leaving the button locked after a failure",
    ],
  },
  states: {
    solution: (d) => {
      const { P } = words(d);
      return {
        ...starter("states", d),
        "App.jsx": `import { useCallback, useEffect, useState } from "react";\nimport { Card } from "./components/Card.jsx";\n\nexport default function App() {\n  const [items, setItems] = useState([]);\n  const [status, setStatus] = useState("loading");\n\n  const load = useCallback(async () => {\n    setStatus("loading");\n    try {\n      const response = await fetch("/api/${P}");\n      if (!response.ok) throw new Error("The server said " + response.status);\n      const data = await response.json();\n      setItems(data.items);\n      setStatus("ready");\n    } catch {\n      setStatus("error");\n    }\n  }, []);\n\n  useEffect(() => {\n    load();\n  }, [load]);\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      {status === "loading" && <p id="loading">Loading ${P}...</p>}\n      {status === "error" && (\n        <p id="error">\n          We couldn't load the ${P}.{" "}\n          <button id="retry" onClick={load}>\n            Try again\n          </button>\n        </p>\n      )}\n      {status === "ready" && items.length === 0 && <p id="empty">No ${P} yet</p>}\n      {status === "ready" && (\n        <ul>\n          {items.map((item) => (\n            <Card key={item.id} item={item} />\n          ))}\n        </ul>\n      )}\n    </main>\n  );\n}\n`,
      };
    },
    hidden: (d) => {
      const url = `GET /api/${d.path}`;
      return [
        scenarioWith(
          "No connection at all shows the same error",
          [{ respond: true }],
          [
            { selector: "#error", exists: true },
            { selector: "#loading", exists: false },
            { selector: "#empty", exists: false },
          ],
          { api: { [url]: { error: true } } },
        ),
        scenarioWith(
          "Try again asks once more, and says that it's loading",
          [{ respond: true }, { click: "#retry" }],
          [
            { selector: "#loading", exists: true },
            { selector: "#error", exists: false },
          ],
          {
            api: { [url]: { status: 503, body: {} } },
            sent: [{ method: "GET", url: `/api/${d.path}` }],
          },
        ),
        scenarioWith(
          "A second failure shows the error again",
          [{ respond: true }, { click: "#retry" }, { respond: true }],
          [
            { selector: "#error", exists: true },
            { selector: "#loading", exists: false },
          ],
          { api: { [url]: { status: 503, body: {} } } },
        ),
        scenarioWith("The title is always there", [], [{ selector: "h1", text: d.company }], {
          api: { [url]: { body: { items: [] } } },
        }),
      ];
    },
    mistakes: [
      "Trusting fetch to throw for a 500",
      "Showing the empty message while it's still loading",
      "Leaving the old error on the page while trying again",
    ],
  },
  rows: {
    solution: (d) => {
      const { P, T, N } = words(d);
      return {
        ...starter("rows", d),
        "App.jsx": `import { useState } from "react";\nimport { ${P} } from "./data/${P}.js";\nimport { PickedRow } from "./components/PickedRow.jsx";\n\nconst sum = (list) => list.reduce((total, item) => total + item.${N}, 0);\n\nexport default function App() {\n  const [picked, setPicked] = useState([${P}[0], ${P}[1]]);\n  const [choice, setChoice] = useState(String(${P}[2].id));\n\n  const add = () => {\n    const item = ${P}.find((entry) => entry.id === Number(choice));\n    setPicked((now) => (now.some((entry) => entry.id === item.id) ? now : [...now, item]));\n  };\n  const remove = (id) => setPicked((now) => now.filter((entry) => entry.id !== id));\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <div className="row">\n        <select id="pick" value={choice} onChange={(event) => setChoice(event.target.value)}>\n          {${P}.map((item) => (\n            <option key={item.id} value={item.id}>\n              {item.${T}}\n            </option>\n          ))}\n        </select>\n        <button id="add" onClick={add}>\n          Add\n        </button>\n      </div>\n      {picked.length === 0 && <p id="empty">Nothing picked</p>}\n      <ul>\n        {picked.map((item) => (\n          <PickedRow key={item.id} item={item} onRemove={() => remove(item.id)} />\n        ))}\n      </ul>\n      <p id="total">\n        Total: {sum(picked)} ${d.num.label}\n      </p>\n    </main>\n  );\n}\n`,
      };
    },
    hidden: (d) => {
      const all = some(d, 6);
      const n = (i: number) => Number(all[i]?.[d.num.field]);
      return [
        scenario(
          "Adding the same one twice changes nothing",
          [{ click: "#add" }, { click: "#add" }],
          [
            { selector: "li", count: 3 },
            { selector: "#total", text: `Total: ${n(0) + n(1) + n(2)} ${d.num.label}` },
          ],
        ),
        scenario(
          "Notes survive adding and removing",
          [
            { type: "li:nth-of-type(2) .note", text: "keep me" },
            { select: "#pick", value: "5" },
            { click: "#add" },
            { type: "li:nth-of-type(3) .note", text: "me too" },
            { click: "li:nth-of-type(1) .remove" },
          ],
          [
            { selector: "li:nth-of-type(1) .note", value: "keep me" },
            { selector: "li:nth-of-type(2) .note", value: "me too" },
            { selector: "li:nth-of-type(2) b", text: String(all[4]?.[d.title]) },
          ],
        ),
        scenario(
          "With nothing left, it says so",
          [{ click: "li:nth-of-type(1) .remove" }, { click: "li:nth-of-type(1) .remove" }],
          [
            { selector: "#empty", text: "Nothing picked" },
            { selector: "#total", text: `Total: 0 ${d.num.label}` },
            { selector: "li", count: 0 },
          ],
        ),
      ];
    },
    mistakes: [
      "Using a random key, which throws every note away",
      "Changing the list with push and hoping React notices",
      "Keeping the total as state and forgetting one place that changes it",
    ],
  },
  pager: {
    solution: (d) => {
      const { P, T, C, N } = words(d);
      return {
        ...starter("pager", d),
        "lib/page.js": `export const PER_PAGE = 5;\n\n// A sorted copy: "id", "low" (small ${N} first) or "high".\nexport function sorted(list, by) {\n  const way = { low: 1, high: -1 }[by] ?? 0;\n  return [...list].sort((a, b) => way * (a.${N} - b.${N}) || a.id - b.id);\n}\n\n// One page of a list, and how many pages there are. Never fewer than one.\nexport function pageOf(list, page) {\n  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));\n  const from = (page - 1) * PER_PAGE;\n  return { items: list.slice(from, from + PER_PAGE), pages };\n}\n`,
        "components/Pager.jsx": `// Previous, "Page 1 of 3", Next.\nexport function Pager({ page, pages, onGo }) {\n  return (\n    <div className="row">\n      <button id="prev" disabled={page <= 1} onClick={() => onGo(page - 1)}>\n        Previous\n      </button>\n      <span id="where">\n        Page {page} of {pages}\n      </span>\n      <button id="next" disabled={page >= pages} onClick={() => onGo(page + 1)}>\n        Next\n      </button>\n    </div>\n  );\n}\n`,
        "App.jsx": `import { useState } from "react";\nimport { CATEGORIES, ${P} } from "./data/${P}.js";\nimport { Pager } from "./components/Pager.jsx";\nimport { pageOf, sorted } from "./lib/page.js";\n\nexport default function App() {\n  const [category, setCategory] = useState("all");\n  const [by, setBy] = useState("id");\n  const [page, setPage] = useState(1);\n  const found = ${P}.filter((item) => category === "all" || item.${C} === category);\n  const { items, pages } = pageOf(sorted(found, by), page);\n  // A shorter or reordered list begins at its first page.\n  const andGoBack = (set) => (event) => {\n    set(event.target.value);\n    setPage(1);\n  };\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <div className="row">\n        <select id="category" value={category} onChange={andGoBack(setCategory)}>\n          <option value="all">all</option>\n          {CATEGORIES.map((name) => (\n            <option key={name} value={name}>\n              {name}\n            </option>\n          ))}\n        </select>\n        <select id="sort" value={by} onChange={andGoBack(setBy)}>\n          <option value="id">as they came</option>\n          <option value="low">fewest first</option>\n          <option value="high">most first</option>\n        </select>\n      </div>\n      <ul>\n        {items.map((item) => (\n          <li key={item.id}>\n            <b>{item.${T}}</b>\n            <small>\n              {item.${N}} ${d.num.label}\n            </small>\n          </li>\n        ))}\n      </ul>\n      <Pager page={page} pages={pages} onGo={setPage} />\n    </main>\n  );\n}\n`,
      };
    },
    hidden: (d) => {
      const all = some(d, 12);
      const N = d.num.field;
      const high = [...all].sort((x, y) => Number(y[N]) - Number(x[N]) || x.id - y.id);
      return [
        scenario(
          "A new filter goes back to page 1",
          [{ click: "#next" }, { click: "#next" }, { select: "#category", value: d.cat.values[0] }],
          [
            { selector: "#where", text: "Page 1 of 1" },
            { selector: "li", count: 4 },
            { selector: "#next", disabled: true },
          ],
        ),
        scenario(
          "A new order goes back to page 1",
          [{ click: "#next" }, { select: "#sort", value: "high" }],
          [
            { selector: "#where", text: "Page 1 of 3" },
            { selector: "li b", text: String(high[0]?.[d.title]) },
          ],
        ),
        scenario(
          "Going back to the first order really does",
          [
            { select: "#sort", value: "high" },
            { select: "#sort", value: "id" },
          ],
          [{ selector: "li b", text: String(all[0]?.[d.title]) }],
        ),
        scenario(
          "Forward and back again",
          [{ click: "#next" }, { click: "#prev" }],
          [
            { selector: "#where", text: "Page 1 of 3" },
            { selector: "li b", text: String(all[0]?.[d.title]) },
          ],
        ),
        scenario(
          "The order goes on across pages",
          [{ select: "#sort", value: "high" }, { click: "#next" }],
          [{ selector: "li b", text: String(high[5]?.[d.title]) }],
        ),
      ];
    },
    mistakes: [
      "Staying on page 3 when a filter leaves one page",
      "Sorting only the five rows that are on the page",
      "Sorting the shared list, so the first order never comes back",
    ],
  },
  undo: {
    solution: (d) => {
      const { P, T } = words(d);
      return {
        ...starter("undo", d),
        "App.jsx": `import { useEffect, useState } from "react";\n\nconst inOrder = (list) => [...list].sort((a, b) => a.id - b.id);\n\nexport default function App() {\n  const [items, setItems] = useState([]);\n  const [problem, setProblem] = useState("");\n\n  useEffect(() => {\n    fetch("/api/${P}")\n      .then((response) => response.json())\n      .then((data) => setItems(data.items));\n  }, []);\n\n  const remove = async (item) => {\n    setProblem("");\n    setItems((now) => now.filter((entry) => entry.id !== item.id));\n    try {\n      const response = await fetch("/api/${P}/" + item.id, { method: "DELETE" });\n      if (!response.ok) throw new Error("Refused");\n    } catch {\n      // Only this row comes back: others may have been removed meanwhile.\n      setItems((now) => inOrder([...now, item]));\n      setProblem("Couldn't remove " + item.${T} + ". It's back in the list.");\n    }\n  };\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <p id="left">\n        {items.length} ${P} left\n      </p>\n      {problem && (\n        <p id="problem" className="error">\n          {problem}\n        </p>\n      )}\n      <ul>\n        {items.map((item) => (\n          <li key={item.id}>\n            <b>{item.${T}}</b>\n            <button className="remove" onClick={() => remove(item)}>\n              Done\n            </button>\n          </li>\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
      };
    },
    hidden: (d) => undoChecks(d).hidden,
    mistakes: [
      "Restoring a copy of the whole list, which brings back other rows too",
      "Waiting for the answer before the row goes",
      "Not noticing a 500, because fetch doesn't throw",
      "Putting the row back at the end",
    ],
  },
};
