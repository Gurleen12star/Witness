import type { JsonValue } from "@witness/shared";
import { request, scenarioWith } from "../helpers.js";
import {
  contractChecks,
  createChecks,
  FULL_FAMILIES,
  shortlistPieces,
  stockChecks,
} from "./full.js";
import { cap, words, type StackSecret } from "./kit.js";
import type { Domain } from "../repo/domains.js";

/** Server only: the full-stack rounds' reference answers and hidden checks. */

const starter = (id: string, d: Domain) => {
  const family = FULL_FAMILIES.find((entry) => entry.id === id);
  if (!family) throw new Error(id);
  return family.starter(d);
};
const missing = (d: Domain) => `${cap(d.one)} not found`;
/** The starter's routes with more of them before the export. */
const withRoutes = (code: string, more: string) =>
  code.replace("\nmodule.exports = router;\n", `\n${more}\nmodule.exports = router;\n`);

export const FULL_SECRETS: Record<string, StackSecret> = {
  shortlist: {
    solution: (d) => {
      const { P, T, C } = words(d);
      const given = starter("shortlist", d);
      return {
        ...given,
        "server/routes.js": withRoutes(
          (given["server/routes.js"] ?? "").replace(`{ ${P} }`, `{ ${P}, shortlist }`),
          `// GET /api/shortlist\nrouter.get("/shortlist", (req, res) => {\n  res.json({ ids: shortlist });\n});\n\n// POST /api/shortlist { id }\nrouter.post("/shortlist", (req, res) => {\n  const { id } = req.body;\n  if (!${P}.some((entry) => entry.id === id)) {\n    return res.status(404).json({ error: "${missing(d)}" });\n  }\n  if (shortlist.includes(id)) return res.json({ ids: shortlist });\n  shortlist.push(id);\n  res.status(201).json({ ids: shortlist });\n});\n\n// DELETE /api/shortlist/:id\nrouter.delete("/shortlist/:id", (req, res) => {\n  const at = shortlist.indexOf(Number(req.params.id));\n  if (at !== -1) shortlist.splice(at, 1);\n  res.json({ ids: shortlist });\n});\n`,
        ),
        "components/Card.jsx": `export function Card({ item, saved, onToggle }) {\n  return (\n    <li>\n      <b>{item.${T}}</b>\n      <small>{item.${C}}</small>\n      <button className="save" aria-pressed={saved} onClick={onToggle}>\n        {saved ? "Saved" : "Save"}\n      </button>\n    </li>\n  );\n}\n`,
        "App.jsx": `import { useEffect, useState } from "react";\nimport { api } from "./api.js";\nimport { Card } from "./components/Card.jsx";\n\nexport default function App() {\n  const [items, setItems] = useState([]);\n  const [ids, setIds] = useState([]);\n  const [problem, setProblem] = useState("");\n\n  useEffect(() => {\n    api("GET", "/${P}").then((data) => setItems(data.items));\n    api("GET", "/shortlist").then((data) => setIds(data.ids));\n  }, []);\n\n  const toggle = async (id) => {\n    setProblem("");\n    try {\n      const data = ids.includes(id)\n        ? await api("DELETE", "/shortlist/" + id)\n        : await api("POST", "/shortlist", { id });\n      setIds(data.ids);\n    } catch (error) {\n      setProblem(error.message);\n    }\n  };\n\n  return (\n    <main>\n      <h1>${d.company}</h1>\n      <p id="saved">{ids.length} saved</p>\n      {problem && (\n        <p id="problem" className="error">\n          {problem}\n        </p>\n      )}\n      <ul>\n        {items.map((item) => (\n          <Card\n            key={item.id}\n            item={item}\n            saved={ids.includes(item.id)}\n            onToggle={() => toggle(item.id)}\n          />\n        ))}\n      </ul>\n    </main>\n  );\n}\n`,
      };
    },
    hidden: (d) => {
      const { base } = shortlistPieces(d);
      const ids = (list: number[]): { status: number; body: JsonValue } => ({
        status: 200,
        body: { ids: list },
      });
      return [
        request(
          "POST",
          "/api/shortlist",
          ids([3]),
          { id: 3 },
          "Server: the same one again changes nothing",
        ),
        request(
          "POST",
          "/api/shortlist",
          { status: 404, body: { error: missing(d) } },
          { id: 99 },
          "Server: an unknown id is refused",
        ),
        request(
          "POST",
          "/api/shortlist",
          { status: 404, body: { error: missing(d) } },
          {},
          "Server: no id at all is refused",
        ),
        request(
          "DELETE",
          "/api/shortlist/1",
          ids([3]),
          null,
          "Server: taking off what isn't there harms nothing",
        ),
        request("GET", "/api/shortlist", ids([3]), null, "Server: the list is right in the end"),
        scenarioWith(
          "App: Saved takes it off again",
          [{ respond: true }, { click: "li:nth-of-type(2) .save" }, { respond: true }],
          [
            { selector: "#saved", text: "0 saved" },
            { selector: "li:nth-of-type(2) .save", text: "Save" },
          ],
          {
            api: { ...base, "DELETE /api/shortlist/2": { body: { ids: [] } } },
            sent: [{ method: "DELETE", url: "/api/shortlist/2" }],
          },
        ),
        scenarioWith(
          "App: refused, so the button stays and the page says why",
          [{ respond: true }, { click: "li:nth-of-type(4) .save" }, { respond: true }],
          [
            { selector: "li:nth-of-type(4) .save", text: "Save" },
            { selector: "#problem", text: missing(d) },
            { selector: "#saved", text: "1 saved" },
          ],
          {
            api: { ...base, "POST /api/shortlist": { status: 404, body: { error: missing(d) } } },
          },
        ),
        scenarioWith(
          "App: it takes over the server's list, not its own guess",
          [{ respond: true }, { click: "li:nth-of-type(3) .save" }, { respond: true }],
          [
            { selector: "#saved", text: "3 saved" },
            { selector: "li:nth-of-type(5) .save", text: "Saved" },
          ],
          { api: { ...base, "POST /api/shortlist": { status: 201, body: { ids: [2, 3, 5] } } } },
        ),
      ];
    },
    mistakes: [
      "Comparing the text from the path with a number",
      "splice(-1, 1), which takes off the last one",
      "Changing the app's own list and ignoring the server's answer",
    ],
  },
  create: {
    solution: (d) => {
      const { P, T, C, N } = words(d);
      const given = starter("create", d);
      let form = (given["components/AddForm.jsx"] ?? "")
        .replace(
          "  const [values, setValues] = useState(EMPTY);\n",
          "  const [values, setValues] = useState(EMPTY);\n  const [errors, setErrors] = useState({});\n  const [saving, setSaving] = useState(false);\n",
        )
        .replace(
          "    event.preventDefault();\n",
          `    event.preventDefault();\n    if (saving) return;\n    setErrors({});\n    setSaving(true);\n    try {\n      await onAdd({ ...values, ${N}: Number(values.${N}) });\n      setValues(EMPTY);\n    } catch (error) {\n      setErrors(error.data?.fields ?? { form: "Can't reach the server. Try again." });\n    }\n    setSaving(false);\n`,
        )
        .replace(
          `      <button id="save" type="submit">`,
          `      {errors.form && <p className="error">{errors.form}</p>}\n      <button id="save" type="submit" disabled={saving}>`,
        );
      const beside = (id: string, input: string) => {
        form = form.replace(
          input,
          `${input}\n        {errors.${id} && (\n          <span id="${id}-error" className="error">\n            {errors.${id}}\n          </span>\n        )}`,
        );
      };
      beside(T, `        <input id="${T}" name="${T}" value={values.${T}} onChange={change} />`);
      beside(C, "        </select>");
      beside(
        N,
        `        <input id="${N}" name="${N}" inputMode="numeric" value={values.${N}} onChange={change} />`,
      );
      return {
        ...given,
        "server/routes.js": withRoutes(
          given["server/routes.js"] ?? "",
          `const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();\n\n// POST /api/${P}\nrouter.post("/${P}", (req, res) => {\n  const { ${T}, ${C}, ${N} } = req.body;\n  const text = typeof ${T} === "string" ? ${T}.trim() : "";\n  const fields = {};\n  if (text.length < 2 || text.length > 40) fields.${T} = "Use 2 to 40 characters";\n  if (!CATEGORIES.includes(${C})) fields.${C} = "Choose one of the list";\n  if (!Number.isInteger(${N}) || ${N} < 1) fields.${N} = "Use a whole number from 1";\n  if (Object.keys(fields).length > 0) {\n    return res.status(400).json({ error: "Check the form", fields });\n  }\n  if (${P}.some((entry) => same(entry.${T}, text))) {\n    return res\n      .status(409)\n      .json({ error: "Check the form", fields: { ${T}: "This one exists already" } });\n  }\n  const id = Math.max(0, ...${P}.map((entry) => entry.id)) + 1;\n  const item = { id, ${T}: text, ${C}, ${N} };\n  ${P}.push(item);\n  res.status(201).json(item);\n});\n`,
        ),
        "components/AddForm.jsx": form,
        "App.jsx": (given["App.jsx"] ?? "")
          .replace(
            "  return (\n    <main>",
            `  const add = async (values) => {\n    const item = await api("POST", "/${P}", values);\n    setItems((now) => [...now, item]);\n  };\n\n  return (\n    <main>`,
          )
          .replace("<AddForm />", "<AddForm onAdd={add} />"),
      };
    },
    hidden: (d) => createChecks(d).hidden,
    mistakes: [
      "Answering with the first mistake only",
      "Calling trim() on something that isn't a text",
      "Copying the whole body into the row",
      "Clearing the form after a refusal",
    ],
  },
  contract: {
    solution: (d) => {
      const { P, C, F } = words(d);
      const given = starter("contract", d);
      return {
        ...given,
        "server/routes.js": (given["server/routes.js"] ?? "")
          .replace("const { type } = req.query;", `const { ${C} } = req.query;`)
          .replace(
            `const found = type ? ${P}.filter((entry) => entry.${C} === type) : ${P};`,
            `const found = ${C} ? ${P}.filter((entry) => entry.${C} === ${C}) : ${P};`,
          )
          .replace(`total: ${P}.length`, "total: found.length")
          .replace("if (!item) return res.json(", "if (!item) return res.status(404).json(")
          .replace(`if (!req.body.${F}) {`, `if (typeof req.body.${F} !== "boolean") {`),
        "App.jsx": (given["App.jsx"] ?? "").replace(
          `setItems(data.${P} ?? []));\n  }, []);`,
          "setItems(data.items));\n  }, [category]);",
        ),
      };
    },
    hidden: (d) => contractChecks(d).hidden,
    mistakes: [
      "Changing the server to fit the app, though the README is right",
      "Treating false as missing",
      "Repairing the text of an error and not its status",
      "Leaving the effect without its dependency",
    ],
  },
  "last-place": {
    solution: (d) => {
      const { P, T } = words(d);
      const given = starter("last-place", d);
      return {
        ...given,
        "server/routes.js": withRoutes(
          given["server/routes.js"] ?? "",
          `// POST /api/${P}/:id/book { count }\nrouter.post("/${P}/:id/book", (req, res) => {\n  const item = ${P}.find((entry) => entry.id === Number(req.params.id));\n  if (!item) return res.status(404).json({ error: "${missing(d)}" });\n  const { count } = req.body;\n  if (!Number.isInteger(count) || count < 1 || count > 4) {\n    return res.status(400).json({ error: "Book 1 to 4 places" });\n  }\n  // Compared and taken in one step: nothing else can run in between.\n  if (count > item.left) {\n    const error = item.left === 0 ? "Sold out" : "Only " + item.left + " left";\n    return res.status(409).json({ error, left: item.left });\n  }\n  item.left -= count;\n  res.json({ id: item.id, left: item.left });\n});\n`,
        ),
        "components/BookRow.jsx": `import { useState } from "react";\nimport { api } from "../api.js";\n\nexport function BookRow({ item, onLeft }) {\n  const [count, setCount] = useState("1");\n  const [booking, setBooking] = useState(false);\n  const [message, setMessage] = useState("");\n  const soldOut = item.left === 0;\n\n  const book = async () => {\n    setBooking(true);\n    setMessage("");\n    try {\n      const data = await api("POST", "/${P}/" + item.id + "/book", { count: Number(count) });\n      onLeft(item.id, data.left);\n      setMessage("Booked " + count);\n    } catch (error) {\n      // A refusal brings the right number along.\n      if (error.data?.left !== undefined) onLeft(item.id, error.data.left);\n      setMessage(error.data ? error.message : "Can't reach the server. Try again.");\n    }\n    setBooking(false);\n  };\n\n  return (\n    <li>\n      <b>{item.${T}}</b>\n      <span className="left">{soldOut ? "Sold out" : item.left + " left"}</span>\n      <select\n        className="count"\n        aria-label={"Places for " + item.${T}}\n        value={count}\n        onChange={(event) => setCount(event.target.value)}\n      >\n        {["1", "2", "3", "4"].map((n) => (\n          <option key={n} value={n}>\n            {n}\n          </option>\n        ))}\n      </select>\n      <button className="book" disabled={soldOut || booking} onClick={book}>\n        Book\n      </button>\n      {message && <span className="message">{message}</span>}\n    </li>\n  );\n}\n`,
        "App.jsx": (given["App.jsx"] ?? "")
          .replace(
            "  return (\n    <main>",
            "  const setLeft = (id, left) =>\n    setItems((now) => now.map((item) => (item.id === id ? { ...item, left } : item)));\n\n  return (\n    <main>",
          )
          .replace("item={item} />", "item={item} onLeft={setLeft} />"),
      };
    },
    hidden: (d) => stockChecks(d).hidden,
    mistakes: [
      "Letting the page decide whether a place is left",
      "Not using the number that comes with a refusal",
      "One lock for all rows",
      "Allowing a negative count, which adds places",
    ],
  },
};
