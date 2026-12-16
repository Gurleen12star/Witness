import type { Files, TaskPrivate } from "@witness/shared";
import type { Domain } from "./domains.js";
import { baseRoutes, checksOf, generatedRounds, missing, starterOf, story } from "./generator.js";

/**
 * The reference answers of the generated repo rounds, and their hidden checks. Server only: the
 * website never bundles this file.
 */

const cap = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

function routes(familyId: string, d: Domain): string {
  const P = d.path;
  const T = d.title;
  const C = d.cat.field;
  const N = d.num.field;
  const F = d.flag.field;
  const CATS = JSON.stringify(d.cat.values);
  const NOT_FOUND = missing(d);
  const head = `const express = require("express");
const { ${P} } = require("../data/store");

const router = express.Router();
const WHOLE = /^[1-9]\\d*$/;
`;
  const lookup = `
router.get("/:id", (req, res) => {
  const item = ${P}.find((entry) => entry.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "${NOT_FOUND}" });
  res.json(item);
});
`;
  const checks = `
const CATS = ${CATS};

function problemWith(field, value) {
  if (field === "${T}") {
    return typeof value === "string" && value.trim().length >= 1 && value.trim().length <= 60
      ? null
      : "${T} must be 1 to 60 characters";
  }
  if (field === "${C}") return CATS.includes(value) ? null : "${C} must be one of ${d.cat.values.join(", ")}";
  if (field === "${N}") {
    return Number.isInteger(value) && value >= 1 ? null : "${N} must be a whole number of 1 or more";
  }
  if (field === "${F}") return typeof value === "boolean" ? null : "${F} must be true or false";
  return "Unknown field: " + field;
}

const sameTitle = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
const DUPLICATE = "A ${d.one} with that ${T} already exists";
`;
  const end = "\nmodule.exports = router;\n";
  switch (familyId) {
    case "filters":
      return `${head}
function readQuery(query) {
  const page = query.page === undefined ? "1" : String(query.page);
  const limit = query.limit === undefined ? "5" : String(query.limit);
  if (!WHOLE.test(page) || !WHOLE.test(limit) || Number(limit) > 20) return null;
  const ${C} = query.${C};
  const ${F} = query.${F};
  const max = query.max${cap(N)};
  if (${C} !== undefined && !${CATS}.includes(${C})) return null;
  if (${F} !== undefined && ${F} !== "true" && ${F} !== "false") return null;
  if (max !== undefined && (String(max).trim() === "" || Number.isNaN(Number(max)))) return null;
  return {
    page: Number(page),
    limit: Number(limit),
    ${C},
    ${F}: ${F} === undefined ? undefined : ${F} === "true",
    max: max === undefined ? undefined : Number(max),
  };
}

router.get("/", (req, res) => {
  const q = readQuery(req.query);
  if (!q) return res.status(400).json({ error: "Invalid query" });
  const matches = ${P}.filter(
    (entry) =>
      (q.${C} === undefined || entry.${C} === q.${C}) &&
      (q.${F} === undefined || entry.${F} === q.${F}) &&
      (q.max === undefined || entry.${N} <= q.max),
  );
  res.json({
    items: matches.slice((q.page - 1) * q.limit, q.page * q.limit),
    page: q.page,
    limit: q.limit,
    total: matches.length,
    pages: Math.ceil(matches.length / q.limit),
  });
});
${lookup}${end}`;
    case "sorting":
      return `${head}
const FIELDS = ["${T}", "${N}", "id"];

router.get("/", (req, res) => {
  const sort = req.query.sort;
  if (sort === undefined) return res.json({ items: [...${P}].sort((a, b) => a.id - b.id) });
  const desc = String(sort).startsWith("-");
  const field = desc ? String(sort).slice(1) : String(sort);
  if (!FIELDS.includes(field)) return res.status(400).json({ error: "Invalid sort" });
  const items = [...${P}].sort((a, b) => {
    const order = a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0;
    return (desc ? -order : order) || a.id - b.id;
  });
  res.json({ items });
});
${lookup}${end}`;
    case "create":
      return `${head}${checks}
router.get("/", (req, res) => {
  res.json({ items: ${P}, count: ${P}.length });
});
${lookup}
router.post("/", (req, res) => {
  const body = req.body || {};
  for (const field of ["${T}", "${C}", "${N}"]) {
    const problem = problemWith(field, body[field]);
    if (problem) return res.status(400).json({ error: problem });
  }
  if (body.${F} !== undefined) {
    const problem = problemWith("${F}", body.${F});
    if (problem) return res.status(400).json({ error: problem });
  }
  if (${P}.some((entry) => sameTitle(entry.${T}, body.${T}))) {
    return res.status(409).json({ error: DUPLICATE });
  }
  const item = {
    id: ${P}.reduce((max, entry) => Math.max(max, entry.id), 0) + 1,
    ${T}: body.${T}.trim(),
    ${C}: body.${C},
    ${N}: body.${N},
    ${F}: body.${F} === undefined ? true : body.${F},
  };
  ${P}.push(item);
  res.status(201).json(item);
});
${end}`;
    case "update":
      return `${head}${checks}
router.get("/", (req, res) => {
  res.json({ items: ${P}, count: ${P}.length });
});
${lookup}
router.patch("/:id", (req, res) => {
  const item = ${P}.find((entry) => entry.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "${NOT_FOUND}" });
  const body = req.body || {};
  const fields = Object.keys(body);
  if (fields.length === 0) return res.status(400).json({ error: "Nothing to update" });
  for (const field of fields) {
    const problem = problemWith(field, body[field]);
    if (problem) return res.status(400).json({ error: problem });
  }
  if (fields.includes("${T}") && ${P}.some((entry) => entry !== item && sameTitle(entry.${T}, body.${T}))) {
    return res.status(409).json({ error: DUPLICATE });
  }
  for (const field of fields) item[field] = field === "${T}" ? body[field].trim() : body[field];
  res.json(item);
});
${end}`;
    case "delete":
      return baseRoutes(d).replace(
        "module.exports",
        `router.delete("/:id", (req, res) => {
  const index = /^\\d+$/.test(req.params.id)
    ? ${P}.findIndex((entry) => entry.id === Number(req.params.id))
    : -1;
  if (index < 0) return res.status(404).json({ error: "${NOT_FOUND}" });
  ${P}.splice(index, 1);
  res.json({ deleted: Number(req.params.id) });
});

module.exports`,
      );
    case "search":
      return baseRoutes(d).replace(
        `// GET /${P}/:id`,
        `router.get("/search", (req, res) => {
  const q = String(req.query.q === undefined ? "" : req.query.q).trim();
  if (q.length < 2) return res.status(400).json({ error: "Search needs at least 2 characters" });
  const needle = q.toLowerCase();
  const items = ${P}.filter((entry) => entry.${T}.toLowerCase().includes(needle));
  res.json({ query: q, count: items.length, items });
});

// GET /${P}/:id`,
      );
    case "stats":
      return baseRoutes(d).replace(
        `// GET /${P}/:id`,
        `router.get("/stats", (req, res) => {
  const cats = ${CATS};
  const wanted = req.query.${C};
  if (wanted !== undefined && !cats.includes(wanted)) {
    return res.status(400).json({ error: "Invalid category" });
  }
  const found = wanted === undefined ? ${P} : ${P}.filter((entry) => entry.${C} === wanted);
  const nums = found.map((entry) => entry.${N});
  const by = Object.fromEntries(cats.map((value) => [value, 0]));
  for (const entry of found) by[entry.${C}] += 1;
  res.json({
    count: found.length,
    by${cap(C)}: by,
    average${cap(N)}: Math.round((nums.reduce((sum, n) => sum + n, 0) / nums.length) * 100) / 100,
    min${cap(N)}: Math.min(...nums),
    max${cap(N)}: Math.max(...nums),
    ${F}Count: found.filter((entry) => entry.${F} === true).length,
  });
});

// GET /${P}/:id`,
      );
    case "lookup-bugs":
      return baseRoutes(d);
    case "page-bugs":
      return baseRoutes(
        d,
        `const pageText = req.query.page === undefined ? "1" : String(req.query.page);
  const limitText = req.query.limit === undefined ? "5" : String(req.query.limit);
  const whole = /^[1-9]\\d*$/;
  if (!whole.test(pageText) || !whole.test(limitText) || Number(limitText) > 20) {
    return res.status(400).json({ error: "Invalid query" });
  }
  const page = Number(pageText);
  const limit = Number(limitText);
  res.json({
    items: ${P}.slice((page - 1) * limit, page * limit),
    page,
    limit,
    total: ${P}.length,
    pages: Math.ceil(${P}.length / limit),
  });`,
      );
    case "filter-bugs":
      return baseRoutes(
        d,
        `const flag = req.query.${F};
  if (flag !== undefined && flag !== "true" && flag !== "false") {
    return res.status(400).json({ error: "Invalid filter" });
  }
  if (req.query.sort !== undefined && req.query.sort !== "${N}") {
    return res.status(400).json({ error: "Invalid sort" });
  }
  let items = ${P};
  if (flag !== undefined) items = items.filter((entry) => entry.${F} === (flag === "true"));
  if (req.query.${C} !== undefined) {
    const wanted = String(req.query.${C}).toLowerCase();
    items = items.filter((entry) => entry.${C} === wanted);
  }
  if (req.query.sort === "${N}") {
    items = [...items].sort((a, b) => a.${N} - b.${N} || a.id - b.id);
  }
  res.json({ items, count: items.length });`,
      );
    case "bulk":
      return starterOf("bulk", d)[`routes/${P}.js`]!.replace(
        `// GET /${P}/:id`,
        `router.post("/bulk", (req, res) => {
  const items = req.body && req.body.items;
  if (!Array.isArray(items) || items.length < 1 || items.length > 10) {
    return res.status(400).json({ error: "Send 1 to 10 items" });
  }
  const trial = [...${P}];
  for (let i = 0; i < items.length; i += 1) {
    const problem = validateNew(items[i] || {}, trial);
    if (problem) return res.status(problem.status).json({ error: "Item " + (i + 1) + ": " + problem.error });
    trial.push(makeRow(items[i], trial));
  }
  const added = trial.slice(${P}.length);
  ${P}.push(...added);
  res.status(201).json({ created: added.length, ids: added.map((entry) => entry.id) });
});

// GET /${P}/:id`,
      );
    case "top":
      return baseRoutes(d).replace(
        `// GET /${P}/:id`,
        `router.get("/top", (req, res) => {
  const nText = req.query.n === undefined ? "3" : String(req.query.n);
  if (!/^[1-9]\\d*$/.test(nText) || Number(nText) > 10) {
    return res.status(400).json({ error: "n must be a whole number from 1 to 10" });
  }
  const wanted = req.query.${C};
  if (wanted !== undefined && !${CATS}.includes(wanted)) {
    return res.status(400).json({ error: "Invalid category" });
  }
  const items = ${P}
    .filter((entry) => wanted === undefined || entry.${C} === wanted)
    .sort((a, b) => b.${N} - a.${N} || a.id - b.id)
    .slice(0, Number(nText));
  res.json({ items });
});

// GET /${P}/:id`,
      );
    default:
      throw new Error(`No reference answer for ${familyId}`);
  }
}

const MISTAKES: Record<string, string[]> = {
  filters: [
    "Counting total after slicing the page",
    'Comparing the flag to the text "true" without refusing other values',
    "Using parseInt, which reads 2.5 as 2",
  ],
  sorting: [
    "Sorting the stored array in place",
    "Forgetting to break ties by id",
    "Treating an empty sort as no sort",
  ],
  create: [
    "Accepting a number sent as text",
    "Saving before every check passes",
    "Comparing duplicates with their case",
  ],
  update: [
    "Changing fields before checking them all",
    "Letting id or unknown fields through",
    "Counting the row itself as a duplicate",
  ],
  delete: [
    "Comparing the text id with number ids",
    "Using filter without reassigning, so nothing is removed",
  ],
  search: ["Putting /search after /:id", "Forgetting to trim the query", "Matching with case"],
  stats: [
    "Putting /stats after /:id",
    "Leaving categories with no rows out of the counts",
    "Not rounding the average",
  ],
  "lookup-bugs": ['Comparing "2" with 2', "Using the row before checking it exists"],
  "page-bugs": ["Starting at page * limit", "Using Math.floor for pages", "Trusting parseInt"],
  "filter-bugs": [
    "Comparing the flag to the text from the query",
    "Sorting the stored array in place",
  ],
  bulk: [
    "Copying the validation instead of reusing it",
    "Saving items one by one, so a bad one leaves a half-saved batch",
    "Not checking duplicates within the batch",
  ],
  top: ["Sorting the stored array in place", "Breaking ties some other way than by id"],
};

export function generatedSolution(familyId: string, d: Domain): Files {
  return { ...starterOf(familyId, d), [`routes/${d.path}.js`]: routes(familyId, d) };
}

export function generatedPrivate(): Record<string, TaskPrivate> {
  return Object.fromEntries(
    generatedRounds().map(({ round, family, domain }) => [
      round.taskId,
      {
        hiddenChecks: checksOf(story(family.id, domain).slice(3)),
        solution: generatedSolution(family.id, domain),
        commonMistakes: MISTAKES[family.id] ?? [],
      },
    ]),
  );
}
