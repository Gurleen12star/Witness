import { titleCase } from "../desk/title-case.js";
import type { Check, Difficulty, Files, JsonValue, Task } from "@witness/shared";
import { h, list, p, request } from "../helpers.js";
import { DOMAINS, type Domain } from "./domains.js";
import type { RepoKind, RepoQuestion, RepoRound } from "./types.js";

/**
 * Generated repo rounds: 12 kinds of ticket (features, bug hunts, extensions) for each of the 25
 * made-up companies in domains.ts, 300 rounds in all. Each round is a small Express repository
 * built from the company's data, a README with the ticket, and checks run as one story: the first
 * three are the ones a student can run, the rest are hidden. The model functions below work out
 * every expected answer from the same data, so the checks always agree with the seed rows; a test
 * runs each round's reference answer (generator.private.ts) and its starter against them.
 */

export type Row = Record<string, string | number | boolean>;

const cap = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
export const missing = (d: Domain) => `${cap(d.one)} not found`;

export function rows(d: Domain): Row[] {
  return d.names.map((name, index) => ({
    id: index + 1,
    [d.title]: name,
    [d.cat.field]: d.cat.values[index % 3]!,
    [d.num.field]: d.nums[index]!,
    [d.flag.field]: d.flags[index] === "T",
  }));
}

/* ------------------------------------------------------------------ The ticket kinds */

export type Family = {
  id: string;
  kind: RepoKind;
  difficulty: Difficulty;
  minutes: number;
  title: (d: Domain) => string;
  summary: (d: Domain) => string;
  skills: string[];
};

export const FAMILIES: Family[] = [
  {
    id: "filters",
    kind: "extend",
    difficulty: "hard",
    minutes: 60,
    title: (d) => `Filters and pages for ${d.path}`,
    summary: (d) =>
      `Give ${d.company}'s list of ${d.path} optional filters, pagination and strict query checks, keeping the menu order and the response shape exact.`,
    skills: ["Query parameters", "Pagination", "Validation"],
  },
  {
    id: "sorting",
    kind: "extend",
    difficulty: "medium",
    minutes: 40,
    title: (d) => `Sort the ${d.path}`,
    summary: (d) =>
      `Let clients sort ${d.path} by any of three fields, either way, without ever changing the data's own order.`,
    skills: ["Sorting", "Immutability", "Validation"],
  },
  {
    id: "create",
    kind: "feature",
    difficulty: "medium",
    minutes: 45,
    title: (d) => `Validate new ${d.path}`,
    summary: (d) =>
      `Creating a ${d.one} accepts anything today. Add field checks with exact messages, and refuse duplicates with 409.`,
    skills: ["Input validation", "Status codes", "Business rules"],
  },
  {
    id: "update",
    kind: "feature",
    difficulty: "hard",
    minutes: 50,
    title: (d) => `Edit a ${d.one}`,
    summary: (d) =>
      `Add PATCH for ${d.path}: partial updates, unknown fields refused, the same checks as creating, and duplicates caught.`,
    skills: ["PATCH", "Partial updates", "Validation"],
  },
  {
    id: "delete",
    kind: "feature",
    difficulty: "easy",
    minutes: 25,
    title: (d) => `Delete a ${d.one}`,
    summary: (d) =>
      `Add DELETE for ${d.path}, with 404s for anything missing and a list that stays right afterwards.`,
    skills: ["DELETE", "404s", "State"],
  },
  {
    id: "search",
    kind: "feature",
    difficulty: "easy",
    minutes: 30,
    title: (d) => `Search ${d.path} by ${d.title}`,
    summary: (d) =>
      `Add a search route for ${d.path}: case-insensitive, trimmed, and routed so it isn't swallowed by /:id.`,
    skills: ["Route order", "Strings", "Validation"],
  },
  {
    id: "stats",
    kind: "feature",
    difficulty: "medium",
    minutes: 40,
    title: (d) => `Stats for ${d.path}`,
    summary: (d) =>
      `Add a stats route: counts per ${d.cat.field}, the average, lowest and highest ${d.num.field}, with an optional filter.`,
    skills: ["Aggregation", "Rounding", "Route order"],
  },
  {
    id: "lookup-bugs",
    kind: "bug",
    difficulty: "easy",
    minutes: 25,
    title: (d) => `Fix the ${d.one} lookup`,
    summary: (d) =>
      `Three bugs in ${d.company}'s ${d.path} routes: a lookup that never finds anything, a missing 404 and a count that's one short.`,
    skills: ["Debugging", "Types", "404s"],
  },
  {
    id: "page-bugs",
    kind: "bug",
    difficulty: "medium",
    minutes: 35,
    title: (d) => `Fix the ${d.path} pages`,
    summary: () =>
      `Pagination is off by a page, the default is wrong, the last page goes missing and bad numbers get through. Fix them all.`,
    skills: ["Off-by-one errors", "Parsing", "Pagination"],
  },
  {
    id: "filter-bugs",
    kind: "bug",
    difficulty: "medium",
    minutes: 35,
    title: (d) => `Fix the ${d.path} filters`,
    summary: () =>
      `A filter that never matches, a case bug and a sort that quietly reorders the data for everyone. Find where each starts.`,
    skills: ["Debugging", "Mutation bugs", "Types"],
  },
  {
    id: "bulk",
    kind: "extend",
    difficulty: "hard",
    minutes: 55,
    title: (d) => `Bulk-add ${d.path}`,
    summary: (d) =>
      `Add a bulk route that saves up to ten ${d.path} at once, all or nothing, reusing the validation that's already in the repository.`,
    skills: ["Reuse", "Atomic writes", "Validation"],
  },
  {
    id: "top",
    kind: "extend",
    difficulty: "easy",
    minutes: 25,
    title: (d) => `Top ${d.path} by ${d.num.field}`,
    summary: (d) =>
      `Add a route for the top few ${d.path} by ${d.num.field}, with ties broken by id and a strict n.`,
    skills: ["Sorting", "Ties", "Validation"],
  },
];

/* ---------------------------------------------------------------- The model answers */

const WHOLE = /^[1-9]\d*$/;
const byId = (a: Row, b: Row) => Number(a.id) - Number(b.id);

type Reply = { status: number; body: JsonValue };
const ok = (body: JsonValue, status = 200): Reply => ({ status, body });
const bad = (error: string, status = 400): Reply => ({ status, body: { error } });

function page(d: Domain, all: Row[], q: Record<string, string>, filters: boolean): Reply {
  const pageText = q.page ?? "1";
  const limitText = q.limit ?? "5";
  if (!WHOLE.test(pageText) || !WHOLE.test(limitText) || Number(limitText) > 20) {
    return bad("Invalid query");
  }
  let found = all;
  if (filters) {
    const cat = q[d.cat.field];
    const flag = q[d.flag.field];
    const max = q[`max${cap(d.num.field)}`];
    if (cat !== undefined && !d.cat.values.includes(cat)) return bad("Invalid query");
    if (flag !== undefined && flag !== "true" && flag !== "false") return bad("Invalid query");
    if (max !== undefined && (max.trim() === "" || Number.isNaN(Number(max)))) {
      return bad("Invalid query");
    }
    found = all.filter(
      (row) =>
        (cat === undefined || row[d.cat.field] === cat) &&
        (flag === undefined || row[d.flag.field] === (flag === "true")) &&
        (max === undefined || Number(row[d.num.field]) <= Number(max)),
    );
  }
  const pageNo = Number(pageText);
  const limit = Number(limitText);
  return ok({
    items: found.slice((pageNo - 1) * limit, pageNo * limit),
    page: pageNo,
    limit,
    total: found.length,
    pages: Math.ceil(found.length / limit),
  });
}

function sorted(d: Domain, all: Row[], sort: string | undefined): Reply {
  if (sort === undefined) return ok({ items: [...all].sort(byId) });
  const desc = sort.startsWith("-");
  const field = desc ? sort.slice(1) : sort;
  if (![d.title, d.num.field, "id"].includes(field)) return bad("Invalid sort");
  const items = [...all].sort((a, b) => {
    const x = a[field]!;
    const y = b[field]!;
    const order = x < y ? -1 : x > y ? 1 : 0;
    return (desc ? -order : order) || byId(a, b);
  });
  return ok({ items });
}

/** The message for a field that fails the rules, or null. */
export function fieldProblem(d: Domain, field: string, value: unknown): string | null {
  if (field === d.title) {
    return typeof value === "string" && value.trim().length >= 1 && value.trim().length <= 60
      ? null
      : `${d.title} must be 1 to 60 characters`;
  }
  if (field === d.cat.field) {
    return typeof value === "string" && d.cat.values.includes(value)
      ? null
      : `${d.cat.field} must be one of ${d.cat.values.join(", ")}`;
  }
  if (field === d.num.field) {
    return Number.isInteger(value) && (value as number) >= 1
      ? null
      : `${d.num.field} must be a whole number of 1 or more`;
  }
  if (field === d.flag.field) {
    return typeof value === "boolean" ? null : `${d.flag.field} must be true or false`;
  }
  return `Unknown field: ${field}`;
}

const duplicate = (d: Domain) => `A ${d.one} with that ${d.title} already exists`;
const sameTitle = (a: unknown, b: unknown) =>
  String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

function created(d: Domain, all: Row[], body: Record<string, unknown>): Reply {
  for (const field of [d.title, d.cat.field, d.num.field]) {
    const problem = fieldProblem(d, field, body[field]);
    if (problem) return bad(problem);
  }
  if (body[d.flag.field] !== undefined) {
    const problem = fieldProblem(d, d.flag.field, body[d.flag.field]);
    if (problem) return bad(problem);
  }
  if (all.some((row) => sameTitle(row[d.title], body[d.title]))) return bad(duplicate(d), 409);
  const row: Row = {
    id: Math.max(0, ...all.map((entry) => Number(entry.id))) + 1,
    [d.title]: String(body[d.title]).trim(),
    [d.cat.field]: body[d.cat.field] as string,
    [d.num.field]: body[d.num.field] as number,
    [d.flag.field]: body[d.flag.field] === undefined ? true : (body[d.flag.field] as boolean),
  };
  all.push(row);
  return ok(row, 201);
}

function patched(d: Domain, all: Row[], id: string, body: Record<string, unknown>): Reply {
  const row = all.find((entry) => entry.id === Number(id));
  if (!row) return bad(missing(d), 404);
  const fields = Object.keys(body);
  if (fields.length === 0) return bad("Nothing to update");
  for (const field of fields) {
    const problem = fieldProblem(d, field, body[field]);
    if (problem) return bad(problem);
  }
  if (
    fields.includes(d.title) &&
    all.some((other) => other !== row && sameTitle(other[d.title], body[d.title]))
  ) {
    return bad(duplicate(d), 409);
  }
  for (const field of fields) {
    row[field] = field === d.title ? String(body[field]).trim() : (body[field] as Row[string]);
  }
  return ok({ ...row });
}

function stats(d: Domain, all: Row[], category: string | undefined): Reply {
  if (category !== undefined && !d.cat.values.includes(category)) return bad("Invalid category");
  const found = category === undefined ? all : all.filter((row) => row[d.cat.field] === category);
  const nums = found.map((row) => Number(row[d.num.field]));
  const N = cap(d.num.field);
  return ok({
    count: found.length,
    [`by${cap(d.cat.field)}`]: Object.fromEntries(
      d.cat.values.map((value) => [
        value,
        found.filter((row) => row[d.cat.field] === value).length,
      ]),
    ),
    [`average${N}`]: Math.round((nums.reduce((sum, n) => sum + n, 0) / nums.length) * 100) / 100,
    [`min${N}`]: Math.min(...nums),
    [`max${N}`]: Math.max(...nums),
    [`${d.flag.field}Count`]: found.filter((row) => row[d.flag.field] === true).length,
  });
}

function top(d: Domain, all: Row[], q: Record<string, string>): Reply {
  const nText = q.n ?? "3";
  if (!WHOLE.test(nText) || Number(nText) > 10) return bad("n must be a whole number from 1 to 10");
  const category = q[d.cat.field];
  if (category !== undefined && !d.cat.values.includes(category)) return bad("Invalid category");
  const items = all
    .filter((row) => category === undefined || row[d.cat.field] === category)
    .sort((a, b) => Number(b[d.num.field]) - Number(a[d.num.field]) || byId(a, b))
    .slice(0, Number(nText));
  return ok({ items });
}

function bulk(d: Domain, all: Row[], body: Record<string, unknown>): Reply {
  const items = body.items;
  if (!Array.isArray(items) || items.length < 1 || items.length > 10) {
    return bad("Send 1 to 10 items");
  }
  const trial = [...all];
  for (const [index, item] of items.entries()) {
    const reply = created(d, trial, (item ?? {}) as Record<string, unknown>);
    if (reply.status !== 201) {
      return bad(`Item ${index + 1}: ${(reply.body as { error: string }).error}`, reply.status);
    }
  }
  const ids = trial.slice(all.length).map((row) => Number(row.id));
  all.splice(0, all.length, ...trial);
  return ok({ created: ids.length, ids }, 201);
}

/* --------------------------------------------------------------- Checks, as one story */

type Step = { method: string; url: string; body?: JsonValue; label: string; reply: Reply };

function query(url: string): Record<string, string> {
  const at = url.indexOf("?");
  if (at < 0) return {};
  const decode = (text: string) => decodeURIComponent(text.replace(/\+/g, " "));
  return Object.fromEntries(
    url
      .slice(at + 1)
      .split("&")
      .filter(Boolean)
      .map((pair) => {
        const [key = "", ...rest] = pair.split("=");
        return [decode(key), decode(rest.join("="))];
      }),
  );
}

const one = (all: Row[], id: number) => all.find((row) => row.id === id);
const find = (d: Domain, all: Row[], id: string): Reply => {
  const row = /^\d+$/.test(id) ? one(all, Number(id)) : undefined;
  return row ? ok({ ...row }) : bad(missing(d), 404);
};
const listAll = (all: Row[]): Reply =>
  ok({ items: all.map((row) => ({ ...row })), count: all.length });

const valid = (d: Domain, title: string, num = 42, extra: Record<string, JsonValue> = {}) => ({
  [d.title]: title,
  [d.cat.field]: d.cat.values[1],
  [d.num.field]: num,
  ...extra,
});

/** Every check of a round, in order: the first three are the student's, the rest hidden. */
export function story(familyId: string, d: Domain): Step[] {
  const data = rows(d);
  const base = `/${d.path}`;
  const steps: Step[] = [];
  const add = (method: string, url: string, label: string, run: () => Reply, body?: JsonValue) => {
    const reply = run();
    steps.push({
      method,
      url,
      label,
      reply: JSON.parse(JSON.stringify(reply)),
      ...(body === undefined ? {} : { body }),
    });
  };
  const get = (url: string, label: string, run: () => Reply) => add("GET", url, label, run);
  const N = cap(d.num.field);
  const [c0, c1, c2] = d.cat.values;
  const lookup = () => get(`${base}/4`, `GET ${base}/:id still works`, () => find(d, data, "4"));

  switch (familyId) {
    case "filters": {
      const median = [...d.nums].sort((a, b) => a - b)[5]!;
      const pg = (url: string, label: string) =>
        get(url, label, () => page(d, data, query(url), true));
      pg(`${base}?${d.cat.field}=${c0}&${d.flag.field}=true`, "Filters combine");
      pg(`${base}?page=3&limit=5`, "The last page holds what's left");
      pg(`${base}?limit=21`, "A limit over 20 is refused");
      pg(base, "No query: page 1, 5 a page");
      pg(`${base}?${d.cat.field}=${c1}&limit=2&page=2`, "A filtered second page");
      pg(`${base}?${d.flag.field}=false`, `${d.flag.field}=false keeps only the others`);
      pg(`${base}?max${N}=${median}`, `max${N} includes its own value`);
      pg(
        `${base}?${d.cat.field}=${c2}&${d.flag.field}=true&max${N}=${median}`,
        "Three filters together",
      );
      pg(`${base}?max${N}=0`, "No matches: pages is 0");
      pg(`${base}?page=9`, "A page past the end is empty");
      pg(`${base}?page=0`, "Page 0 is refused");
      pg(`${base}?limit=2.5`, "A fractional limit is refused");
      pg(`${base}?${d.flag.field}=yes`, `${d.flag.field} must be true or false`);
      pg(`${base}?${d.cat.field}=other`, `An unknown ${d.cat.field} is refused`);
      pg(`${base}?max${N}=cheap`, `max${N} must be a number`);
      lookup();
      break;
    }
    case "sorting": {
      const so = (url: string, label: string) =>
        get(url, label, () => sorted(d, data, query(url).sort));
      so(`${base}?sort=${d.num.field}`, `Sorted by ${d.num.field}, low to high`);
      so(`${base}?sort=-${d.num.field}`, "A minus sign sorts high to low");
      so(`${base}?sort=colour`, "An unknown field is refused");
      so(`${base}?sort=${d.title}`, `Sorted by ${d.title}`);
      so(`${base}?sort=-${d.title}`, `Sorted by ${d.title}, backwards`);
      so(`${base}?sort=-id`, "Newest id first");
      so(base, "Sorting never changes the data's own order");
      so(`${base}?sort=`, "An empty sort is refused");
      lookup();
      break;
    }
    case "create": {
      const post = (body: Record<string, JsonValue>, label: string) =>
        add("POST", base, label, () => created(d, data, body), body);
      post(valid(d, `New ${cap(d.one)}`), `A valid ${d.one} is saved with the next id`);
      post(valid(d, ""), `A missing ${d.title} is refused`);
      post(valid(d, String(d.names[2]).toLowerCase()), "A duplicate is refused, whatever the case");
      post(
        valid(d, "Other", 42, { [d.cat.field]: "misc" }),
        `An unknown ${d.cat.field} is refused`,
      );
      post(valid(d, "Other", 0), `${d.num.field} 0 is refused`);
      post(valid(d, "Other", 2.5), `A fractional ${d.num.field} is refused`);
      post({ ...valid(d, "Other"), [d.num.field]: "100" }, `${d.num.field} as text is refused`);
      post(
        valid(d, "Other", 42, { [d.flag.field]: "yes" }),
        `${d.flag.field} must be true or false`,
      );
      post(valid(d, "   "), `A ${d.title} of spaces is refused`);
      post(valid(d, "x".repeat(61)), `A ${d.title} over 60 characters is refused`);
      post(
        valid(d, `  Spaced ${cap(d.one)}  `, 7, { [d.flag.field]: false }),
        `The ${d.title} is trimmed and ${d.flag.field} is kept`,
      );
      get(`${base}/14`, "The new one can be fetched", () => find(d, data, "14"));
      get(base, "The list has both new ones", () => listAll(data));
      post(valid(d, `spaced ${d.one}`), "A new one counts as a duplicate too");
      break;
    }
    case "update": {
      const patch = (id: string, body: Record<string, JsonValue>, label: string) =>
        add("PATCH", `${base}/${id}`, label, () => patched(d, data, id, body), body);
      patch("1", { [d.num.field]: 77 }, `PATCH changes one field`);
      patch("99", { [d.num.field]: 5 }, "An unknown id is 404");
      patch("2", {}, "An empty body is refused");
      patch("2", { colour: "blue" }, "An unknown field is refused");
      patch("2", { id: 50 }, "The id can't be changed");
      patch("2", { [d.cat.field]: "misc" }, `An unknown ${d.cat.field} is refused`);
      patch("2", { [d.num.field]: -3 }, `A negative ${d.num.field} is refused`);
      patch(
        "2",
        { [d.title]: String(d.names[3]).toUpperCase() },
        "Another row's title is a duplicate",
      );
      patch(
        "2",
        { [d.title]: `  Renamed ${cap(d.one)} `, [d.flag.field]: false },
        "Several fields at once, trimmed",
      );
      patch(
        "3",
        { [d.title]: String(d.names[2]).toLowerCase() },
        "A row may keep its own title in another case",
      );
      get(`${base}/1`, "The first change was kept", () => find(d, data, "1"));
      get(`${base}/2`, "So were the others", () => find(d, data, "2"));
      break;
    }
    case "delete": {
      const del = (id: string, label: string) =>
        add("DELETE", `${base}/${id}`, label, () => {
          const at = data.findIndex((row) => row.id === Number(id) && /^\d+$/.test(id));
          if (at < 0) return bad(missing(d), 404);
          data.splice(at, 1);
          return ok({ deleted: Number(id) });
        });
      del("3", `DELETE removes the ${d.one}`);
      get(`${base}/3`, "It's gone", () => find(d, data, "3"));
      del("99", "An unknown id is 404");
      del("3", "Deleting twice is 404");
      get(base, "The list no longer has it", () => listAll(data));
      del("abc", "A non-number id is 404");
      del("12", "The last one can go too");
      get(base, "The count stays right", () => listAll(data));
      get(`${base}/1`, "Others are untouched", () => find(d, data, "1"));
      break;
    }
    case "search": {
      const se = (q: string | null, label: string) => {
        const url = q === null ? `${base}/search` : `${base}/search?q=${encodeURIComponent(q)}`;
        get(url, label, () => {
          const text = (q ?? "").trim();
          if (text.length < 2) return bad("Search needs at least 2 characters");
          const items = data.filter((row) =>
            String(row[d.title]).toLowerCase().includes(text.toLowerCase()),
          );
          return ok({ query: text, count: items.length, items });
        });
      };
      se(
        String(d.names[0]).slice(0, 4).toLowerCase(),
        `Finds a ${d.one} by part of its ${d.title}`,
      );
      se("a", "One letter is refused");
      se(null, "No query is refused");
      se(String(d.names[5]).slice(1, 4).toUpperCase(), "Matching ignores case");
      se(`  ${String(d.names[7]).slice(0, 3)}  `, "The query is trimmed");
      se("zzq", "No match is an empty list");
      se("an", "Every match, in the data's order");
      lookup();
      break;
    }
    case "stats": {
      const st = (url: string, label: string) =>
        get(url, label, () => stats(d, data, query(url)[d.cat.field]));
      st(`${base}/stats`, "Stats for every row");
      st(`${base}/stats?${d.cat.field}=${c1}`, `Stats for one ${d.cat.field}`);
      st(`${base}/stats?${d.cat.field}=other`, `An unknown ${d.cat.field} is refused`);
      st(`${base}/stats?${d.cat.field}=${c0}`, `Stats for ${c0}`);
      st(`${base}/stats?${d.cat.field}=${c2}`, `Stats for ${c2}`);
      st(`${base}/stats?${d.cat.field}=`, `An empty ${d.cat.field} is refused`);
      lookup();
      break;
    }
    case "lookup-bugs": {
      get(`${base}/2`, "A lookup finds its row", () => find(d, data, "2"));
      get(`${base}/99`, "An unknown id is 404", () => find(d, data, "99"));
      get(base, "The list counts every row", () => listAll(data));
      get(`${base}/abc`, "A non-number id is 404", () => find(d, data, "abc"));
      get(`${base}/12`, "The last row is found", () => find(d, data, "12"));
      get(`${base}/0`, "Id 0 is 404", () => find(d, data, "0"));
      break;
    }
    case "page-bugs": {
      const pg = (url: string, label: string) =>
        get(url, label, () => page(d, data, query(url), false));
      pg(base, "The default is page 1, 5 a page");
      pg(`${base}?page=2&limit=5`, "Page 2 starts after page 1");
      pg(`${base}?limit=21`, "A limit over 20 is refused");
      pg(`${base}?page=3`, "The last part-page is counted");
      pg(`${base}?page=4`, "A page past the end is empty");
      pg(`${base}?limit=12`, "Everything on one page");
      pg(`${base}?page=2abc`, "A page that isn't a number is refused");
      pg(`${base}?page=0`, "Page 0 is refused");
      pg(`${base}?limit=0`, "Limit 0 is refused");
      pg(`${base}?limit=-1`, "A negative limit is refused");
      lookup();
      break;
    }
    case "filter-bugs": {
      const fl = (url: string, label: string) =>
        get(url, label, () => {
          const q = query(url);
          const flag = q[d.flag.field];
          if (flag !== undefined && flag !== "true" && flag !== "false")
            return bad("Invalid filter");
          if (q.sort !== undefined && q.sort !== d.num.field) return bad("Invalid sort");
          const cat = q[d.cat.field]?.toLowerCase();
          let items = data.filter(
            (row) =>
              (flag === undefined || row[d.flag.field] === (flag === "true")) &&
              (cat === undefined || row[d.cat.field] === cat),
          );
          if (q.sort)
            items = [...items].sort(
              (a, b) => Number(a[d.num.field]) - Number(b[d.num.field]) || byId(a, b),
            );
          return ok({ items, count: items.length });
        });
      fl(`${base}?${d.flag.field}=true`, `${d.flag.field}=true finds them`);
      fl(`${base}?sort=${d.num.field}`, `Sorted by ${d.num.field}`);
      fl(`${base}?${d.cat.field}=${c0.toUpperCase()}`, `${d.cat.field} ignores case`);
      fl(base, "Sorting earlier didn't reorder the data");
      fl(`${base}?${d.flag.field}=false`, `${d.flag.field}=false finds the others`);
      fl(`${base}?sort=${d.title}`, `Only ${d.num.field} can be sorted on`);
      fl(`${base}?${d.flag.field}=maybe`, `${d.flag.field} must be true or false`);
      fl(
        `${base}?${d.cat.field}=${c1}&${d.flag.field}=true&sort=${d.num.field}`,
        "Everything together",
      );
      fl(`${base}?${d.cat.field}=other`, `An unknown ${d.cat.field} matches nothing`);
      break;
    }
    case "bulk": {
      const send = (body: Record<string, JsonValue>, label: string) =>
        add("POST", `${base}/bulk`, label, () => bulk(d, data, body), body);
      send(
        { items: [valid(d, `Batch ${cap(d.one)} A`), valid(d, `Batch ${cap(d.one)} B`, 9)] },
        "Two are saved together",
      );
      send({ items: [] }, "An empty batch is refused");
      send({ items: [valid(d, "Fine One"), valid(d, "Broken", 0)] }, "One bad item saves nothing");
      get(base, "Only the first batch was saved", () => listAll(data));
      send(
        { items: Array.from({ length: 11 }, (_, i) => valid(d, `Many ${i}`)) },
        "More than ten is refused",
      );
      send({ items: "lots" }, "Items must be a list");
      send(
        { items: [valid(d, "Twin"), valid(d, "twin")] },
        "A duplicate inside the batch is refused",
      );
      send(
        { items: [valid(d, String(d.names[0]).toUpperCase())] },
        "A duplicate of a saved row is refused",
      );
      send(
        {
          items: [
            valid(d, "Trio 1"),
            valid(d, "Trio 2", 3),
            valid(d, "Trio 3", 4, { [d.flag.field]: false }),
          ],
        },
        "Three more, in order",
      );
      get(base, "All of them are in the list", () => listAll(data));
      add(
        "POST",
        base,
        "Adding one still works",
        () => created(d, data, valid(d, "Single")),
        valid(d, "Single"),
      );
      break;
    }
    case "top": {
      const tp = (url: string, label: string) => get(url, label, () => top(d, data, query(url)));
      tp(`${base}/top`, `The top 3 by ${d.num.field}`);
      tp(`${base}/top?n=5&${d.cat.field}=${c1}`, `The top 5 of one ${d.cat.field}`);
      tp(`${base}/top?n=11`, "n over 10 is refused");
      tp(`${base}/top?n=1`, "Just the top one");
      tp(`${base}/top?n=10`, "Ten, ties broken by id");
      tp(`${base}/top?n=0`, "n 0 is refused");
      tp(`${base}/top?n=2.5`, "A fractional n is refused");
      tp(`${base}/top?${d.cat.field}=other`, `An unknown ${d.cat.field} is refused`);
      lookup();
      break;
    }
    default:
      throw new Error(`No such repo round family: ${familyId}`);
  }
  return steps;
}

export const checksOf = (steps: Step[]): Check[] =>
  steps.map((step) => request(step.method, step.url, step.reply, step.body ?? null, step.label));

/* ------------------------------------------------------------------- The repository */

const json = (value: unknown) => JSON.stringify(value);

function storeFile(d: Domain): string {
  const lines = rows(d).map(
    (row) =>
      `  ${json(row)
        .replace(/"([a-zA-Z]+)":/g, "$1: ")
        .replace(/,(?=\w+: )/g, ", ")},`,
  );
  return `// ${d.company}: ${d.about}. In memory for now; a database comes later.\nconst ${d.path} = [\n${lines.join("\n")}\n];\n\nmodule.exports = { ${d.path} };\n`;
}

function serverFile(d: Domain): string {
  return `const express = require("express");
const ${d.path}Router = require("./routes/${d.path}");

const app = express();
app.use(express.json());

app.get("/health", (req, res) => res.json({ ok: true }));
app.use("/${d.path}", ${d.path}Router);

app.listen(3000, () => console.log("${d.company} API on 3000"));
`;
}

const packageFile = (d: Domain) =>
  `${JSON.stringify({ name: `${d.company.toLowerCase()}-api`, version: "1.0.0", private: true, main: "server.js", scripts: { start: "node server.js" }, dependencies: { express: "^4.19.0" } }, null, 2)}\n`;

/** The routes every repository starts with: the list and one row. */
export function baseRoutes(
  d: Domain,
  list = `res.json({ items: ${d.path}, count: ${d.path}.length });`,
  lookup?: string,
): string {
  return `const express = require("express");
const { ${d.path} } = require("../data/store");

const router = express.Router();

// GET /${d.path}
router.get("/", (req, res) => {
  ${list}
});

// GET /${d.path}/:id
router.get("/:id", (req, res) => {
${
  lookup ??
  `  const item = ${d.path}.find((entry) => entry.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "${missing(d)}" });
  res.json(item);`
}
});

module.exports = router;
`;
}

/** The validation module some repositories already have (used by the bulk ticket). */
export function validateFile(d: Domain): string {
  return `/**
 * Checks a new ${d.one}. Returns null when it's fine, or { status, error } to send back.
 * \`existing\` is the list to check duplicates against.
 */
function validateNew(body, existing) {
  const ${d.title} = body && body.${d.title};
  if (typeof ${d.title} !== "string" || ${d.title}.trim().length < 1 || ${d.title}.trim().length > 60) {
    return { status: 400, error: "${d.title} must be 1 to 60 characters" };
  }
  if (!${json(d.cat.values)}.includes(body.${d.cat.field})) {
    return { status: 400, error: "${d.cat.field} must be one of ${d.cat.values.join(", ")}" };
  }
  if (!Number.isInteger(body.${d.num.field}) || body.${d.num.field} < 1) {
    return { status: 400, error: "${d.num.field} must be a whole number of 1 or more" };
  }
  if (body.${d.flag.field} !== undefined && typeof body.${d.flag.field} !== "boolean") {
    return { status: 400, error: "${d.flag.field} must be true or false" };
  }
  const key = ${d.title}.trim().toLowerCase();
  if (existing.some((entry) => String(entry.${d.title}).trim().toLowerCase() === key)) {
    return { status: 409, error: "A ${d.one} with that ${d.title} already exists" };
  }
  return null;
}

/** A saved row from a checked body: the next id, the title trimmed, ${d.flag.field} true unless given. */
function makeRow(body, existing) {
  const id = existing.reduce((max, entry) => Math.max(max, entry.id), 0) + 1;
  return {
    id,
    ${d.title}: body.${d.title}.trim(),
    ${d.cat.field}: body.${d.cat.field},
    ${d.num.field}: body.${d.num.field},
    ${d.flag.field}: body.${d.flag.field} === undefined ? true : body.${d.flag.field},
  };
}

module.exports = { validateNew, makeRow };
`;
}

function starterRoutes(familyId: string, d: Domain): string {
  const P = d.path;
  switch (familyId) {
    case "create":
      return baseRoutes(d).replace(
        "module.exports",
        `// POST /${P}: saves whatever it's sent. See SK ticket in README.md.
router.post("/", (req, res) => {
  const item = { id: ${P}.length + 1, ...req.body };
  ${P}.push(item);
  res.status(201).json(item);
});

module.exports`,
      );
    case "lookup-bugs":
      return baseRoutes(
        d,
        `res.json({ items: ${P}, count: ${P}.length - 1 });`,
        `  const item = ${P}.find((entry) => entry.id === req.params.id);
  res.json(item);`,
      );
    case "page-bugs":
      return baseRoutes(
        d,
        `const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const start = page * limit;
  res.json({
    items: ${P}.slice(start, start + limit),
    page,
    limit,
    total: ${P}.length,
    pages: Math.floor(${P}.length / limit),
  });`,
      );
    case "filter-bugs":
      return baseRoutes(
        d,
        `let items = ${P};
  if (req.query.${d.flag.field} !== undefined) {
    items = items.filter((entry) => entry.${d.flag.field} === req.query.${d.flag.field});
  }
  if (req.query.${d.cat.field} !== undefined) {
    items = items.filter((entry) => entry.${d.cat.field} === req.query.${d.cat.field});
  }
  if (req.query.sort === "${d.num.field}") {
    items = items.sort((a, b) => a.${d.num.field} - b.${d.num.field});
  }
  res.json({ items, count: items.length });`,
      );
    case "bulk":
      return baseRoutes(d)
        .replace(
          "const router",
          `const { validateNew, makeRow } = require("../utils/validate");\n\nconst router`,
        )
        .replace(
          "module.exports",
          `// POST /${P}: one ${d.one}, checked.
router.post("/", (req, res) => {
  const problem = validateNew(req.body, ${P});
  if (problem) return res.status(problem.status).json({ error: problem.error });
  const item = makeRow(req.body, ${P});
  ${P}.push(item);
  res.status(201).json(item);
});

module.exports`,
        );
    default:
      return baseRoutes(d);
  }
}

/* ------------------------------------------------------------------------- Tickets */

function ticket(familyId: string, d: Domain): string {
  const P = d.path;
  const N = cap(d.num.field);
  const [c0, c1, c2] = d.cat.values;
  const cats = `\`${c0}\`, \`${c1}\` or \`${c2}\``;
  const rules = `- \`${d.title}\`: text, 1 to 60 characters once trimmed (save it trimmed).
- \`${d.cat.field}\`: ${cats}.
- \`${d.num.field}\` (${d.num.label}): a whole number of 1 or more.
- \`${d.flag.field}\` (${d.flag.label}): \`true\` or \`false\`.`;
  const messages = `Refuse with \`400\` and \`{ "error": "..." }\`, using exactly:
\`${d.title} must be 1 to 60 characters\`, \`${d.cat.field} must be one of ${d.cat.values.join(", ")}\`,
\`${d.num.field} must be a whole number of 1 or more\`, \`${d.flag.field} must be true or false\`.`;
  switch (familyId) {
    case "filters":
      return `## Ticket: Filters and pages for the ${d.one} list

The app now shows ${P} a page at a time, with filters. Change \`GET /${P}\`:

- Filters, all optional, combined with AND: \`${d.cat.field}\` (${cats}),
  \`${d.flag.field}=true\` or \`${d.flag.field}=false\`, and \`max${N}\` (${d.num.label} at or under it).
- Pages: \`page\` (from 1, default 1) and \`limit\` (default 5, at most 20).
- Keep the data's own order. Answer \`{ "items": [...], "page", "limit", "total", "pages" }\`:
  \`total\` counts every match, \`pages\` is \`ceil(total / limit)\` (0 when nothing matches),
  and a page past the end has no items.
- Refuse with \`400\` \`{ "error": "Invalid query" }\` when \`page\` or \`limit\` isn't a whole number
  of 1 or more, \`limit\` is over 20, \`${d.flag.field}\` isn't true or false, \`${d.cat.field}\` isn't
  one of the three, or \`max${N}\` isn't a number.
`;
    case "sorting":
      return `## Ticket: Sorting for ${P}

Clients want \`GET /${P}?sort=<field>\`, where field is \`${d.title}\`, \`${d.num.field}\` or \`id\`,
low to high; a leading \`-\` (\`-${d.num.field}\`) sorts high to low.

- Ties keep id order. Text is compared letter by letter as it is (\`<\` and \`>\`).
- With no \`sort\`, answer in id order. Answer \`{ "items": [...] }\`.
- Any other value, an empty one included, is \`400\` \`{ "error": "Invalid sort" }\`.
- Sorting must never change the order of the data for later requests.
`;
    case "create":
      return `## Ticket: Check new ${P} before saving them

\`POST /${P}\` saves whatever it's sent. Make it check the body first:

${rules}

${messages}
If several are wrong, check them in the order above. \`${d.flag.field}\` is optional and defaults to \`true\`.

A ${d.one} whose \`${d.title}\` matches an existing one, ignoring case and spaces at the ends, is \`409\`
\`{ "error": "${duplicate(d)}" }\`. A saved ${d.one} gets the next id after the highest one and answers \`201\`
with the saved row. A refused one is never saved.
`;
    case "update":
      return `## Ticket: Edit ${P} with PATCH

Add \`PATCH /${P}/:id\`, changing only the fields it's sent, and answering the whole updated row.

- An unknown id is \`404\` \`{ "error": "${missing(d)}" }\`.
- An empty body is \`400\` \`{ "error": "Nothing to update" }\`.
- Only these fields may change; any other (\`id\` included) is \`400\` \`{ "error": "Unknown field: <name>" }\`:

${rules}

${messages}
- A \`${d.title}\` that matches another ${d.one}'s, ignoring case, is \`409\` \`{ "error": "${duplicate(d)}" }\`.
  A ${d.one} may keep its own ${d.title} in a new case.
- Check every field before changing any: a refused request changes nothing.
`;
    case "delete":
      return `## Ticket: Delete ${P}

Add \`DELETE /${P}/:id\`. It answers \`200\` \`{ "deleted": <id> }\` and removes the ${d.one}, so it's gone
from \`GET /${P}\` (whose \`count\` must stay right) and \`GET /${P}/:id\` answers 404.

An id that doesn't exist, isn't a number or was already deleted is \`404\` \`{ "error": "${missing(d)}" }\`.
`;
    case "search":
      return `## Ticket: Search ${P}

Add \`GET /${P}/search?q=<text>\`: every ${d.one} whose \`${d.title}\` contains the text, ignoring case,
in the data's order. Trim the text first.

- Answer \`{ "query": "<trimmed text>", "count": <n>, "items": [...] }\`.
- Under 2 characters after trimming (or no \`q\`) is \`400\` \`{ "error": "Search needs at least 2 characters" }\`.
- \`GET /${P}/:id\` must keep working.
`;
    case "stats":
      return `## Ticket: Stats for ${P}

Add \`GET /${P}/stats\`, with an optional \`${d.cat.field}\` filter (${cats}):

\`\`\`json
{ "count": 12, "by${cap(d.cat.field)}": { "${c0}": 4, "${c1}": 4, "${c2}": 4 },
  "average${N}": 0, "min${N}": 0, "max${N}": 0, "${d.flag.field}Count": 0 }
\`\`\`

- Everything describes the ${P} that match the filter (\`by${cap(d.cat.field)}\` lists all three, zeros too).
- The average is rounded to 2 decimal places (\`Math.round(x * 100) / 100\`).
- \`${d.flag.field}Count\` counts the ${P} that are ${d.flag.label}.
- An unknown or empty \`${d.cat.field}\` is \`400\` \`{ "error": "Invalid category" }\`.
`;
    case "lookup-bugs":
      return `## Bug report: ${d.one} lookups

From the app team:

1. \`GET /${P}/2\` answers nothing, for every id. It should answer that ${d.one}.
2. An id that doesn't exist (\`/${P}/99\`, \`/${P}/abc\`, \`/${P}/0\`) answers \`200\` with no body.
   It should be \`404\` \`{ "error": "${missing(d)}" }\`.
3. \`GET /${P}\` says there's one ${d.one} fewer than there is.

Fix each where it starts.
`;
    case "page-bugs":
      return `## Bug report: ${d.one} pages

The rules: \`page\` from 1 (default 1), \`limit\` default **5**, at most 20, both whole numbers of 1 or
more, otherwise \`400\` \`{ "error": "Invalid query" }\`. Answer
\`{ "items", "page", "limit", "total", "pages" }\` with \`pages = ceil(total / limit)\`.

What happens now:

1. The default page size is 10.
2. Page 1 shows the second page's ${P}.
3. With 12 ${P} and 5 a page, \`pages\` says 2, and the last two ${P} can't be reached.
4. \`page=2abc\`, \`page=0\` and \`limit=0\` are accepted, and there's no maximum limit.
`;
    case "filter-bugs":
      return `## Bug report: ${d.one} filters

\`GET /${P}\` takes \`${d.flag.field}=true|false\`, \`${d.cat.field}\` (ignoring case) and \`sort=${d.num.field}\`
(low to high, ties by id). It answers \`{ "items", "count" }\`.

1. \`${d.flag.field}=true\` never matches anything.
2. \`${d.cat.field}=${c0.toUpperCase()}\` finds nothing; it should match \`${c0}\`.
3. After anyone sorts, every later request comes back sorted too, even with no \`sort\`.
4. Bad values get through: \`${d.flag.field}\` other than true or false should be \`400\`
   \`{ "error": "Invalid filter" }\`, and any \`sort\` but \`${d.num.field}\` \`400\` \`{ "error": "Invalid sort" }\`.
   An unknown \`${d.cat.field}\` just matches nothing.
`;
    case "bulk":
      return `## Ticket: Bulk-add ${P}

Add \`POST /${P}/bulk\` with \`{ "items": [ ... ] }\`, saving 1 to 10 ${P} at once.

- Each item follows the same rules as \`POST /${P}\`: reuse \`utils/validate.js\`, don't copy it.
- All or nothing: if any item is refused, save none and answer that item's status with
  \`{ "error": "Item <n>: <its error>" }\` (n from 1). Items in the same batch count as duplicates
  of each other.
- \`items\` that isn't a list of 1 to 10 is \`400\` \`{ "error": "Send 1 to 10 items" }\`.
- On success answer \`201\` \`{ "created": <n>, "ids": [...] }\`, ids in the order sent.
`;
    case "top":
      return `## Ticket: Top ${P} by ${d.num.field}

Add \`GET /${P}/top?n=<count>\`: the ${P} with the highest \`${d.num.field}\`, highest first, ties by id.

- \`n\` defaults to 3; it must be a whole number from 1 to 10, otherwise \`400\`
  \`{ "error": "n must be a whole number from 1 to 10" }\`.
- An optional \`${d.cat.field}\` (${cats}) narrows it first; another value is \`400\` \`{ "error": "Invalid category" }\`.
- Answer \`{ "items": [...] }\`. \`GET /${P}/:id\` must keep working.
`;
    default:
      return "";
  }
}

function readme(familyId: string, d: Domain): string {
  return `# ${d.company} API

The back end of ${d.about}. Express routes are in \`routes/\`, data in \`data/store.js\`
(in memory for now)${familyId === "bulk" ? ", and shared checks in `utils/validate.js`" : ""}.

${ticket(familyId, d)}`;
}

export function starterOf(familyId: string, d: Domain): Files {
  return {
    "README.md": readme(familyId, d),
    "package.json": packageFile(d),
    "server.js": serverFile(d),
    [`routes/${d.path}.js`]: starterRoutes(familyId, d),
    "data/store.js": storeFile(d),
    ...(familyId === "bulk" ? { "utils/validate.js": validateFile(d) } : {}),
  };
}

/* ---------------------------------------------------------------- Rounds and tasks */

const PLANS: Record<string, (d: Domain) => string[]> = {
  filters: (d) => [
    `Read the ticket, then routes/${d.path}.js: the list route is where it all goes.`,
    "Check the query first, in one function that returns clean values or says it's invalid.",
    `Filter in the data's order: ${d.cat.field}, then ${d.flag.field}, then max${cap(d.num.field)}, each only when given.`,
    "Count the matches before you cut a page, so total and pages describe all of them.",
    "Cut the page with slice((page - 1) * limit, page * limit), then try page 0, limit 21 and a page past the end.",
  ],
  sorting: (d) => [
    "Read the ticket and the list route.",
    "Work out the field and direction from sort: a leading minus means high to low.",
    `Refuse anything that isn't ${d.title}, ${d.num.field} or id, the empty string included.`,
    "Sort a copy ([...list]), never the data itself, comparing with < and >, then by id.",
    "Request a sort, then the plain list, and check the order didn't change.",
  ],
  create: (d) => [
    `Read the rules in the ticket, then the POST route in routes/${d.path}.js.`,
    "Write one function that checks a body and returns the first problem's message, in the ticket's order.",
    "Look for a duplicate by comparing trimmed, lower-case titles.",
    "Only then build the row: the next id after the highest, the title trimmed, the flag true unless given.",
    "Send each bad body from the ticket and check nothing was saved.",
  ],
  update: (d) => [
    `Add router.patch("/:id") in routes/${d.path}.js; find the row first and 404 if it's missing.`,
    "Refuse an empty body, then any key that isn't one of the four fields.",
    "Check every field's value with the same rules as creating, before changing anything.",
    "For a new title, look for another row with it, skipping the row itself.",
    "Apply the changes (title trimmed) and answer the whole row.",
  ],
  delete: (d) => [
    `Add router.delete("/:id") in routes/${d.path}.js.`,
    "Find the row's index with findIndex, comparing Number(req.params.id).",
    "Answer 404 when it's -1; otherwise splice it out and answer { deleted: id }.",
    "Check the list and its count afterwards, and that deleting twice is a 404.",
  ],
  search: (d) => [
    `Add the search route in routes/${d.path}.js ABOVE /:id, or /:id will catch "search".`,
    "Trim q (treat a missing q as empty) and refuse fewer than 2 characters.",
    `Filter with ${d.title}.toLowerCase().includes(q.toLowerCase()).`,
    "Answer the trimmed query, the count and the items; check /:id still works.",
  ],
  stats: (d) => [
    `Add /stats above /:id in routes/${d.path}.js.`,
    `Refuse a ${d.cat.field} that isn't one of the three (an empty one too), then filter by it if given.`,
    `Count each ${d.cat.field}, starting every one at 0.`,
    `Work out the average, lowest and highest ${d.num.field}, and round the average to 2 places.`,
    "Count the rows whose flag is true, and check every key's name against the ticket.",
  ],
  "lookup-bugs": (d) => [
    `Open routes/${d.path}.js and reproduce each bug by reading the code.`,
    "req.params.id is text; the ids are numbers. Compare them the same way.",
    "When nothing is found, answer 404 before using the row.",
    "Look at how the list's count is worked out.",
  ],
  "page-bugs": (d) => [
    `Read the list route in routes/${d.path}.js against each bug in the report.`,
    "parseInt reads '2abc' as 2: check the text is a whole number with a regular expression instead.",
    "Page 1 starts at index 0: the start is (page - 1) * limit.",
    "A part-page is still a page: use Math.ceil.",
    "Set the default limit to 5 and refuse anything over 20.",
  ],
  "filter-bugs": (d) => [
    `Read the list route in routes/${d.path}.js.`,
    `req.query.${d.flag.field} is the text "true"; the data holds booleans.`,
    `Lower-case the ${d.cat.field} from the query before comparing.`,
    "Array sort changes the array it's called on: sort a copy.",
    "Refuse bad flag and sort values first.",
  ],
  bulk: (d) => [
    `Read utils/validate.js: validateNew and makeRow already do the work for one ${d.one}.`,
    "Check items is an array of 1 to 10 first.",
    "Validate every item against a copy of the list that grows as you go, so the batch catches its own duplicates.",
    "Only when every item is fine, add them to the real list; answer the ids.",
    `Put the route above /:id in routes/${d.path}.js.`,
  ],
  top: (d) => [
    `Add /top above /:id in routes/${d.path}.js.`,
    "Check n with a whole-number test, 1 to 10, default 3.",
    `Narrow by ${d.cat.field} if given (refusing unknown values).`,
    `Sort a copy by ${d.num.field} high to low, then by id, and take the first n.`,
  ],
};

const QUESTIONS: Record<string, (d: Domain) => RepoQuestion[]> = {
  filters: () => [
    {
      prompt: "12 matches, limit 5: what is pages, and what does page 4 hold?",
      options: [
        "pages 2; a 400",
        "pages 3; no items",
        "pages 3; page 1 again",
        "pages 2.4; 2 items",
      ],
      answer: 1,
      why: "ceil(12 / 5) is 3, and a page past the end is empty, not an error.",
    },
    {
      prompt: "Why count total before slicing the page?",
      options: [
        "Slicing changes the order",
        "After slicing you'd count only this page's items",
        "It's faster",
        "It doesn't matter",
      ],
      answer: 1,
      why: "The client needs the count of every match to draw page numbers.",
    },
    {
      prompt: "Why check limit is at most 20?",
      options: [
        "JSON can't hold more",
        "So no request can ask for everything at once",
        "Express needs it",
        "Phones show 20 rows",
      ],
      answer: 1,
      why: "A cap keeps every response small however much data grows.",
    },
  ],
  sorting: () => [
    {
      prompt: "What's wrong with list.sort(...) on the stored array?",
      options: [
        "Nothing",
        "It reorders the data for every later request",
        "It's slower",
        "sort doesn't work on objects",
      ],
      answer: 1,
      why: "Array sort works in place. Sort a copy instead.",
    },
    {
      prompt: "Two rows have the same value. Which comes first?",
      options: ["Random", "The lower id", "The newer one", "The longer name"],
      answer: 1,
      why: "The ticket breaks ties by id so the order is always the same.",
    },
    {
      prompt: "Why refuse an empty sort rather than ignore it?",
      options: [
        "It's a typo the client should hear about",
        "Express crashes on it",
        "It's slower",
        "No reason",
      ],
      answer: 0,
      why: "Ignoring a malformed request hides a client bug.",
    },
  ],
  create: (d) => [
    {
      prompt: `Why is a duplicate ${d.title} 409 and not 400?`,
      options: [
        "409 means it conflicts with what's stored, not that it's malformed",
        "400 is for logins",
        "409 is faster",
        "They mean the same",
      ],
      answer: 0,
      why: "The body is fine on its own; it clashes with existing data.",
    },
    {
      prompt: `Why does Number.isInteger refuse "100" for ${d.num.field}?`,
      options: ["It's a string, not a number", "100 is too big", "It's negative", "It doesn't"],
      answer: 0,
      why: 'JSON keeps types: "100" is text. Converting it silently would hide a client bug.',
    },
    {
      prompt: "Why check everything before saving?",
      options: [
        "So a refused request saves nothing",
        "It's shorter",
        "Express needs it",
        "For logging",
      ],
      answer: 0,
      why: "A half-saved row is worse than none.",
    },
  ],
  update: () => [
    {
      prompt: "PATCH or PUT for changing one field?",
      options: ["PATCH: a partial change", "PUT: it's for any change", "POST", "GET"],
      answer: 0,
      why: "PUT replaces the whole resource; PATCH changes only what's sent.",
    },
    {
      prompt: "Why refuse unknown fields like id?",
      options: [
        "So clients can't change things they shouldn't, or typo silently",
        "JSON forbids it",
        "It's slower",
        "No reason",
      ],
      answer: 0,
      why: "Accepting anything lets a client overwrite the id, or misspell a field and never know.",
    },
    {
      prompt: "A row renames itself to its own title in capitals. Duplicate?",
      options: [
        "No: only other rows count",
        "Yes: it matches itself",
        "Only on Tuesdays",
        "Only if trimmed",
      ],
      answer: 0,
      why: "Skip the row itself when looking for duplicates.",
    },
  ],
  delete: () => [
    {
      prompt: "Deleting the same id twice should give…",
      options: ["200 both times", "404 the second time", "500", "409"],
      answer: 1,
      why: "After the first delete there's nothing to delete.",
    },
    {
      prompt: "Why use findIndex then splice?",
      options: [
        "To remove the row from the same array everything reads",
        "filter is broken",
        "It's required by Express",
        "To sort it",
      ],
      answer: 0,
      why: "filter makes a new array; the routes would still read the old one unless you reassign it everywhere.",
    },
    {
      prompt: "Why compare with Number(req.params.id)?",
      options: [
        "Path parameters are text; ids are numbers",
        "Numbers are faster",
        "To round it",
        "No reason",
      ],
      answer: 0,
      why: '"3" === 3 is false.',
    },
  ],
  search: () => [
    {
      prompt: "Why must /search come before /:id?",
      options: [
        "Express tries routes in order, and /:id would match 'search'",
        "Alphabetical order",
        "It's faster",
        "It doesn't matter",
      ],
      answer: 0,
      why: "Routes match top to bottom; /:id matches any single segment.",
    },
    {
      prompt: "Why require 2 characters?",
      options: [
        "One letter matches almost everything",
        "JSON limits",
        "Express limits",
        "No reason",
      ],
      answer: 0,
      why: "Tiny queries return huge, useless results.",
    },
    {
      prompt: "Why lower-case both sides?",
      options: ["So matching ignores case", "Speed", "Sorting", "Express needs it"],
      answer: 0,
      why: "includes is case-sensitive.",
    },
  ],
  stats: (d) => [
    {
      prompt: "Average of 10, 20 and 25, as the ticket asks?",
      options: ["18.33", "18.3", "18", "18.333"],
      answer: 0,
      why: "55 / 3 = 18.333…; Math.round(x * 100) / 100 gives 18.33.",
    },
    {
      prompt: `Why list every ${d.cat.field} in the counts, zeros too?`,
      options: [
        "So clients get the same keys every time",
        "Zeros are faster",
        "JSON needs it",
        "No reason",
      ],
      answer: 0,
      why: "A stable shape means clients don't need to check for missing keys.",
    },
    {
      prompt: "Why must /stats sit above /:id?",
      options: ["/:id would catch 'stats'", "Alphabetical", "Speed", "It needn't"],
      answer: 0,
      why: "Express matches routes in order.",
    },
  ],
  "lookup-bugs": () => [
    {
      prompt: "Why did every lookup fail?",
      options: [
        "req.params.id is text and the ids are numbers",
        "The data was empty",
        "Express was misconfigured",
        "The route was missing",
      ],
      answer: 0,
      why: 'find compared "2" === 2, which is never true.',
    },
    {
      prompt: "Why answer 404 before using the row?",
      options: [
        "Using undefined crashes or answers nothing",
        "404 is faster",
        "Style",
        "Express needs it",
      ],
      answer: 0,
      why: "Handle the missing case first, then the found one.",
    },
    {
      prompt: "length - 1: what kind of bug is that?",
      options: ["An off-by-one error", "A type error", "A race", "A crash"],
      answer: 0,
      why: "A count is the length, not the last index.",
    },
  ],
  "page-bugs": () => [
    {
      prompt: "Page 1, limit 5: which index does it start at?",
      options: ["0", "5", "1", "4"],
      answer: 0,
      why: "(page - 1) * limit.",
    },
    {
      prompt: "Why not parseInt for the query?",
      options: [
        "It reads '2abc' as 2 and hides bad input",
        "It's slow",
        "It rounds up",
        "It's deprecated",
      ],
      answer: 0,
      why: "Check the whole text is a number.",
    },
    {
      prompt: "12 items, 5 a page: Math.floor or Math.ceil for pages?",
      options: ["Math.ceil: 3 pages", "Math.floor: 2 pages", "Either", "Math.round"],
      answer: 0,
      why: "The last two items need a page too.",
    },
  ],
  "filter-bugs": () => [
    {
      prompt: "Why did the flag filter never match?",
      options: [
        'The query has the text "true"; the data has the boolean true',
        "The data was wrong",
        "Case",
        "Order",
      ],
      answer: 0,
      why: "Query values are always text.",
    },
    {
      prompt: "Why did one sort affect later requests?",
      options: [
        "sort changed the stored array in place",
        "Caching",
        "Express sorted it",
        "Cookies",
      ],
      answer: 0,
      why: "Sort a copy, never the data.",
    },
    {
      prompt: "An unknown category: error or empty list, here?",
      options: ["An empty list, as the report says", "400", "500", "404"],
      answer: 0,
      why: "Follow the contract you're given; it differs between APIs.",
    },
  ],
  bulk: () => [
    {
      prompt: "Why reuse validateNew rather than copy it?",
      options: [
        "One set of rules to change and test",
        "Copying is slower",
        "Express needs it",
        "No reason",
      ],
      answer: 0,
      why: "Two copies drift apart.",
    },
    {
      prompt: "Why validate against a growing copy of the list?",
      options: [
        "So items in the same batch catch each other as duplicates",
        "Speed",
        "Sorting",
        "No reason",
      ],
      answer: 0,
      why: "Each accepted item becomes something the next one can clash with.",
    },
    {
      prompt: "What does all or nothing protect?",
      options: ["No half-saved batch when one item is bad", "Speed", "Memory", "Nothing"],
      answer: 0,
      why: "Clients can retry a whole batch safely.",
    },
  ],
  top: () => [
    {
      prompt: "Two rows tie for third. Which is shown?",
      options: ["The lower id", "Both", "Random", "The newer"],
      answer: 0,
      why: "Ties break by id, so the answer never changes between requests.",
    },
    {
      prompt: "Why sort a copy?",
      options: ["Sorting in place reorders the data for everyone", "Speed", "JSON", "No reason"],
      answer: 0,
      why: "Other routes expect the data's own order.",
    },
    {
      prompt: "Why must n be 1 to 10?",
      options: [
        "A bounded answer, and a clear error for nonsense",
        "Express limits",
        "JSON limits",
        "No reason",
      ],
      answer: 0,
      why: "Limits keep responses small and catch bad input.",
    },
  ],
};

const HINTS: Record<string, (d: Domain) => [string, string, string]> = {
  filters: (d) => [
    `Read every query value as text, and test whole numbers with /^[1-9]\\d*$/.`,
    `Filter with ${d.path}.filter, one condition per filter that was given; Number(x) is NaN for text that isn't a number.`,
    "total = matches.length; pages = Math.ceil(total / limit); items = matches.slice((page - 1) * limit, page * limit).",
  ],
  sorting: () => [
    "sort.startsWith('-') gives the direction; slice(1) the field.",
    "Refuse when the field isn't in your list of three (an empty string isn't).",
    "[...list].sort((a, b) => (a[f] < b[f] ? -1 : a[f] > b[f] ? 1 : 0) * dir || a.id - b.id).",
  ],
  create: (d) => [
    "Write a function that returns the first problem's message, or null.",
    `typeof ${d.title} === "string" && trimmed length 1 to 60; Number.isInteger for ${d.num.field}; typeof flag === "boolean" when it's sent.`,
    "Duplicates: compare trim().toLowerCase(). The next id is the highest id + 1.",
  ],
  update: () => [
    "Find the row, then: no keys → 'Nothing to update'; a key not in your list → 'Unknown field: <key>'.",
    "Check each value before changing anything.",
    "Look for a duplicate title among the other rows only (entry !== row).",
  ],
  delete: (d) => [
    `router.delete("/:id", …) in routes/${d.path}.js.`,
    "findIndex with Number(req.params.id); -1 means 404.",
    "splice(index, 1), then res.json({ deleted: id }).",
  ],
  search: () => [
    "Put router.get('/search', …) before router.get('/:id', …).",
    "const q = String(req.query.q ?? '').trim();",
    "Answer { query: q, count: items.length, items }.",
  ],
  stats: (d) => [
    "Put /stats before /:id.",
    `Start the counts with Object.fromEntries(values.map(v => [v, 0])).`,
    `Math.round(sum / count * 100) / 100 for the average; Math.min(...list) and Math.max(...list) for ${d.num.field}.`,
  ],
  "lookup-bugs": () => [
    "Log typeof req.params.id: what does it say?",
    "Number(req.params.id) before comparing.",
    "if (!item) return res.status(404).json({ error: … }); and count is the length.",
  ],
  "page-bugs": () => [
    "Read the four bugs one at a time against the code.",
    "Check page and limit with /^[1-9]\\d*$/ instead of parseInt; refuse limit over 20.",
    "start = (page - 1) * limit; pages = Math.ceil(total / limit); default limit 5.",
  ],
  "filter-bugs": (d) => [
    `req.query.${d.flag.field} === "true" gives a boolean to compare with.`,
    ".toLowerCase() the query's category.",
    "[...items].sort(…) instead of items.sort(…); check flag and sort values first.",
  ],
  bulk: () => [
    "require('../utils/validate') gives validateNew and makeRow.",
    "Loop over the items with a copy of the list; push each made row onto the copy so later items see it.",
    "On the first problem answer `Item ${n}: ${error}`; otherwise add the new rows to the real list.",
  ],
  top: (d) => [
    "Put /top before /:id.",
    "n = req.query.n ?? '3'; check it with /^[1-9]\\d*$/ and <= 10.",
    `[...list].sort((a, b) => b.${d.num.field} - a.${d.num.field} || a.id - b.id).slice(0, n).`,
  ],
};

function tourOf(familyId: string, d: Domain): RepoRound["tour"] {
  return [
    { path: "README.md", about: "The ticket, and how the repository is laid out." },
    { path: "package.json", about: "The project: Express, and how to start it." },
    { path: "server.js", about: `Makes the app and mounts the ${d.path} router.` },
    { path: `routes/${d.path}.js`, about: `Every /${d.path} route: where the change goes.` },
    { path: "data/store.js", about: `The ${d.path}, in memory.` },
    ...(familyId === "bulk"
      ? [{ path: "utils/validate.js", about: `Checks a new ${d.one}, and builds its row.` }]
      : []),
  ];
}

/** A ticket's Markdown as statement blocks: paragraphs, lists and code. */
function blocksOf(markdown: string): Task["statement"] {
  const blocks: Task["statement"] = [];
  const parts = markdown.trim().split(/\n\s*\n/);
  for (const part of parts) {
    if (part.startsWith("```")) {
      blocks.push({
        type: "code",
        language: "javascript",
        code: part.replace(/^```\w*\n?/, "").replace(/\n?```$/, ""),
      });
      continue;
    }
    const lines = part.split("\n");
    if (/^(?:-|\d+\.)\s/.test(lines[0]!.trim())) {
      const items: string[] = [];
      for (const line of lines) {
        if (/^(?:-|\d+\.)\s/.test(line.trim()))
          items.push(line.trim().replace(/^(?:-|\d+\.)\s+/, ""));
        else items[items.length - 1] += ` ${line.trim()}`;
      }
      blocks.push(list(items, /^\d+\./.test(lines[0]!.trim())));
    } else {
      blocks.push(p(lines.map((line) => line.trim()).join(" ")));
    }
  }
  return blocks;
}

export type GeneratedRound = { round: RepoRound; family: Family; domain: Domain };

let cache: GeneratedRound[] | null = null;

/**
 * All 300 generated rounds, described but not built: building a round's repository and checks
 * waits until it's opened (`generatedTask`), so loading a page doesn't pay for 300 of them.
 */
export function generatedRounds(): GeneratedRound[] {
  if (cache) return cache;
  cache = FAMILIES.flatMap((family) =>
    DOMAINS.map((d) => {
      const id = `${family.id}-${d.id}`;
      const round: RepoRound = {
        id,
        taskId: `r-${id}`,
        title: titleCase(family.title(d)),
        company: d.company,
        kind: family.kind,
        stack: "Node.js and Express",
        difficulty: family.difficulty,
        minutes: family.minutes,
        summary: family.summary(d),
        skills: family.skills,
        tour: tourOf(family.id, d),
        plan: PLANS[family.id]!(d),
        questions: QUESTIONS[family.id]!(d),
      };
      return { round, family, domain: d };
    }),
  );
  return cache;
}

const built = new Map<string, Task>();

/** A generated round's task, built the first time it's asked for. */
export function generatedTask(taskId: string): Task | undefined {
  const done = built.get(taskId);
  if (done) return done;
  const entry = generatedRounds().find((item) => item.round.taskId === taskId);
  if (!entry) return undefined;
  const { round, family, domain: d } = entry;
  const task: Task = {
    id: round.taskId,
    moduleId: "repo",
    difficulty: family.difficulty,
    title: `${d.company}: ${round.title}`,
    language: "node",
    statement: [
      p(
        `You've joined **${d.company}**, which runs ${d.about}. The whole repository is open: read README.md, find your way round, and make the change. Witty can explain code (Ask), plan the work (Plan), or draft a change for you to review (Agent).`,
      ),
      h("The ticket"),
      ...blocksOf(ticket(family.id, d).split("\n").slice(2).join("\n")),
      h("The repository"),
      list(round.tour.map((file) => `\`${file.path}\`: ${file.about}`)),
    ],
    examples: [],
    starter: starterOf(family.id, d),
    visibleChecks: checksOf(story(family.id, d).slice(0, 3)),
    hints: HINTS[family.id]!(d),
    flowchartRequired: false,
    tags: ["repo round", family.kind, ...family.skills.map((skill) => skill.toLowerCase())],
  };
  built.set(taskId, task);
  return task;
}

/** Every generated task, built: for tests and the grader, never for a page. */
export const allGeneratedTasks = (): Task[] =>
  generatedRounds().flatMap((entry) => generatedTask(entry.round.taskId) ?? []);
