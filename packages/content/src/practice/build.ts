import type { Check, Difficulty, Files, JsonValue, Task, TaskPrivate } from "@witness/shared";
import { call, p, request, rows } from "../helpers.js";

/**
 * The practice bank: short problems, one skill each, to solve as many times as a student likes.
 * They're graded like module tasks, by the same engines, but sit outside the courses: no flowchart,
 * no lesson first, and nothing in a course waits on them.
 *
 * Each course's problems are written twice over, like the course tasks: what the student sees
 * here, and the hidden tests and reference answer in a `.private.ts` file the website never loads.
 */

/** The courses with a practice bank, in the order the Practice tab lists them. */
export const PRACTICE_COURSES = [
  "html",
  "css",
  "javascript",
  "react",
  "nextjs",
  "angular",
  "vue",
  "node_express",
  "postgresql",
  "mysql",
  "mongodb",
  "go",
  "spring_boot",
  "aspnet",
  "django",
  "fastapi",
] as const;
export type PracticeCourse = (typeof PRACTICE_COURSES)[number];

/** One problem as the Practice tab lists it. */
export type PracticeEntry = {
  id: string;
  courseId: PracticeCourse;
  /** Its place in the course's list, from 1. */
  number: number;
  title: string;
  difficulty: Difficulty;
  /** The skills it practises, such as "arrays" or "joins". */
  tags: string[];
  /** The topic it's listed under on its course's practice page, such as "Strings". */
  section: string;
};

/**
 * The topics each course's practice page is split into, in order. A problem goes under the topic
 * of its main skill, so new problems find their place without a list to update.
 */
export const PRACTICE_SECTIONS: Record<
  PracticeCourse,
  { title: string; summary: string; tags: string[] }[]
> = {
  html: [
    {
      title: "Text and structure",
      summary: "Headings, paragraphs, lists and the page itself.",
      tags: ["headings", "paragraphs", "lists", "structure", "head", "text"],
    },
    {
      title: "Links and images",
      summary: "Pointing elsewhere, and pictures everyone can read.",
      tags: ["links", "images", "attributes"],
    },
    { title: "Tables", summary: "Rows and columns of facts.", tags: ["tables"] },
    { title: "Forms", summary: "Boxes, choices and buttons people fill in.", tags: ["forms"] },
    {
      title: "Meaning and access",
      summary: "Elements that say what they are.",
      tags: ["semantics", "semantic", "accessibility"],
    },
    {
      title: "Media and interaction",
      summary: "Sound, video, drawings and elements that respond.",
      tags: ["media", "interaction"],
    },
  ],
  css: [
    {
      title: "Selectors and colour",
      summary: "Picking elements and painting them.",
      tags: ["selectors", "colours", "classes", "text"],
    },
    { title: "The box model", summary: "Padding, borders and space.", tags: ["box model"] },
    { title: "Flexbox", summary: "Rows and columns that share space.", tags: ["flexbox"] },
    { title: "Grid", summary: "Two-dimensional layouts.", tags: ["grid"] },
    {
      title: "States and position",
      summary: "Hover, focus, sticky and stacking.",
      tags: ["pseudo-classes", "states", "position", "accessibility"],
    },
    {
      title: "Responsive design",
      summary: "Pages that fit every screen.",
      tags: ["responsive", "media queries"],
    },
  ],
  javascript: [
    {
      title: "Numbers and conditions",
      summary: "Arithmetic, comparisons and decisions.",
      tags: ["numbers", "conditions", "math"],
    },
    { title: "Strings", summary: "Working with text, character by character.", tags: ["strings"] },
    {
      title: "Arrays",
      summary: "Lists: walking, building and reshaping them.",
      tags: ["arrays", "loops", "sets"],
    },
    { title: "Objects and maps", summary: "Looking things up by name.", tags: ["objects", "maps"] },
    {
      title: "Searching and sorting",
      summary: "Finding things fast.",
      tags: ["searching", "sorting"],
    },
    {
      title: "Recursion and stacks",
      summary: "Problems inside problems.",
      tags: ["recursion", "stacks", "dynamic programming"],
    },
    {
      title: "Functions and patterns",
      summary: "Closures, classes and the helpers interviews ask you to write.",
      tags: ["closures", "higher-order", "classes", "timing", "event loop", "promises"],
    },
    {
      title: "Trees, lists and grids",
      summary: "Structures made of nodes and cells.",
      tags: ["trees", "linked lists", "grids"],
    },
  ],
  react: [
    {
      title: "State and events",
      summary: "Values that change when people act.",
      tags: ["state", "events"],
    },
    {
      title: "Lists and conditions",
      summary: "Showing many things, or some things.",
      tags: ["lists", "keys", "conditional rendering"],
    },
    {
      title: "Forms",
      summary: "Inputs that React controls.",
      tags: ["forms", "controlled inputs", "validation"],
    },
    {
      title: "Derived values",
      summary: "Work it out while rendering, don't store it twice.",
      tags: ["derived values"],
    },
    {
      title: "Components and props",
      summary: "Split the page into parts that take inputs.",
      tags: ["components", "props"],
    },
    {
      title: "Hooks",
      summary: "Effects, refs, reducers and context.",
      tags: ["hooks", "context"],
    },
  ],
  /** Filled in below: Next.js, Angular and Vue practice have the same topics as React. */
  nextjs: [],
  angular: [],
  vue: [],
  node_express: [
    {
      title: "Routes and responses",
      summary: "Answering requests with JSON.",
      tags: ["routes", "json"],
    },
    {
      title: "Parameters and queries",
      summary: "Reading what the request asks for.",
      tags: ["route parameters", "query strings", "pagination", "sorting"],
    },
    {
      title: "Creating and changing data",
      summary: "POST, PATCH and DELETE.",
      tags: ["post", "patch", "delete", "json bodies"],
    },
    {
      title: "Status codes and validation",
      summary: "Saying no, the right way.",
      tags: ["status codes", "validation"],
    },
    {
      title: "Working with data",
      summary: "Arrays and text behind an API.",
      tags: ["arrays", "strings"],
    },
  ],
  postgresql: [
    {
      title: "Reading rows",
      summary: "SELECT, WHERE and ORDER BY.",
      tags: [
        "select",
        "where",
        "order by",
        "like",
        "between",
        "distinct",
        "limit",
        "null",
        "dates",
      ],
    },
    {
      title: "Grouping and counting",
      summary: "Aggregates and HAVING.",
      tags: ["count", "group by", "avg", "max", "sum", "having", "case"],
    },
    {
      title: "Joins",
      summary: "Rows from two tables at once.",
      tags: ["join", "left join", "self join"],
    },
    {
      title: "Subqueries",
      summary: "A query inside a query.",
      tags: ["subquery", "correlated subquery"],
    },
    {
      title: "Window functions",
      summary: "Ranks and running totals.",
      tags: ["window functions", "rank"],
    },
    {
      title: "Shaping values",
      summary: "Text, dates, NULLs and combining lists.",
      tags: ["coalesce", "strings", "dates", "union", "distinct"],
    },
  ],
  /** Filled in below: MySQL practice uses the same topics as PostgreSQL. */
  mysql: [],
  mongodb: [
    {
      title: "Finding documents",
      summary: "Filters, operators, lists and embedded documents.",
      tags: ["find", "distinct", "count"],
    },
    {
      title: "Changing documents",
      summary: "Updates, upserts, atomic changes and deletes.",
      tags: ["update", "delete"],
    },
    {
      title: "Aggregation",
      summary: "Group, join and reshape with a pipeline.",
      tags: ["aggregate", "group"],
    },
  ],
  /** Filled in below: the language courses share one set of programs. */
  go: [],
  spring_boot: [],
  aspnet: [],
  django: [],
  fastapi: [],
};

PRACTICE_SECTIONS.mysql = PRACTICE_SECTIONS.postgresql;
PRACTICE_SECTIONS.nextjs = PRACTICE_SECTIONS.react;
PRACTICE_SECTIONS.angular = PRACTICE_SECTIONS.react;
PRACTICE_SECTIONS.vue = PRACTICE_SECTIONS.react;

/** Programs that read input and print: the same topics whichever language solves them. */
const PROGRAM_SECTIONS = [
  { title: "First programs", summary: "Read a line, decide, print.", tags: ["basics"] },
  {
    title: "Loops and numbers",
    summary: "Digits, divisors, primes and sequences.",
    tags: ["loops"],
  },
  { title: "Strings", summary: "Count, reverse, compare and transform text.", tags: ["strings"] },
  { title: "Lists", summary: "Walk, filter and reshape lists of numbers.", tags: ["lists"] },
  { title: "Counting with maps", summary: "Frequencies, groups and lookups.", tags: ["maps"] },
  {
    title: "Sorting and searching",
    summary: "Order data and find things fast.",
    tags: ["sorting"],
  },
  { title: "Math and grids", summary: "Number theory, matrices and conversions.", tags: ["math"] },
  { title: "Classic problems", summary: "The puzzles every programmer meets.", tags: ["classic"] },
];
for (const course of ["go", "spring_boot", "aspnet", "django", "fastapi"] as const)
  PRACTICE_SECTIONS[course] = PROGRAM_SECTIONS;

/**
 * The topic a problem is listed under: the topic of its first tag that has one (a problem's first
 * tag is its main skill), or "More problems".
 */
export function sectionOf(courseId: PracticeCourse, tags: string[]): string {
  const sections = PRACTICE_SECTIONS[courseId];
  for (const tag of tags) {
    const section = sections.find((entry) => entry.tags.includes(tag));
    if (section) return section.title;
  }
  return "More problems";
}

/** The module id every practice problem of a course carries. */
export const practiceModule = (courseId: PracticeCourse) => `practice-${courseId}`;

/** Practice problem ids: `p-` and a short course code, so they never clash with course tasks. */
const CODES: Record<PracticeCourse, string> = {
  html: "ht",
  css: "cs",
  javascript: "js",
  react: "re",
  nextjs: "nx",
  angular: "ng",
  vue: "vu",
  node_express: "no",
  postgresql: "pg",
  mysql: "my",
  mongodb: "mo",
  go: "go",
  spring_boot: "sb",
  aspnet: "as",
  django: "dj",
  fastapi: "fa",
};
export const practiceId = (courseId: PracticeCourse, slug: string) =>
  `p-${CODES[courseId]}-${slug}`;

type Common = {
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  /** The problem, one paragraph per string. Markdown and `code` as in lessons. */
  text: string[];
  hints: [string, string, string];
};

const shown = (args: JsonValue[]) => args.map((arg) => JSON.stringify(arg)).join(", ");

/* ---------------------------------------------------------------------------- JavaScript */

export type FnSpec = Common & {
  /** The function the tests call, and its parameters as written in the starter. */
  fn: string;
  params: string;
  /** A whole starter file, when the tests call a driver and the student writes something else. */
  starter?: string;
  /** Visible tests, which are also the examples: arguments, the answer, and why if it helps. */
  examples: [args: JsonValue[], expected: JsonValue, why?: string][];
};

/** A JavaScript problem: write one function; it's called with arguments and must return the answer. */
export function fnTask(spec: FnSpec): Task {
  return {
    id: practiceId("javascript", spec.slug),
    moduleId: practiceModule("javascript"),
    difficulty: spec.difficulty,
    title: spec.title,
    language: "javascript",
    statement: spec.text.map(p),
    examples: spec.examples.map(([args, expected, why]) => ({
      input: `${spec.fn}(${shown(args)})`,
      output: JSON.stringify(expected),
      ...(why ? { explanation: why } : {}),
    })),
    starter: {
      "script.js":
        spec.starter ?? `function ${spec.fn}(${spec.params}) {\n  // Your code here\n}\n`,
    },
    visibleChecks: spec.examples.map(([args, expected]) => call(spec.fn, args, expected)),
    hints: spec.hints,
    flowchartRequired: false,
    tags: spec.tags,
  };
}

/** The hidden side of a JavaScript problem: more calls, and the reference function. */
export type FnSecret = {
  fn: string;
  hidden: [args: JsonValue[], expected: JsonValue][];
  solution: string;
  mistakes: string[];
};

export const fnSecret = (secret: FnSecret): TaskPrivate => ({
  hiddenChecks: secret.hidden.map(([args, expected]) => call(secret.fn, args, expected)),
  solution: { "script.js": secret.solution },
  commonMistakes: secret.mistakes,
});

/* ---------------------------------------------------------------------------- PostgreSQL */

export type SqlSpec = Common & {
  /** The tables and rows the problem starts with, run before the student's SQL. */
  setup: string;
  /** What the student sees of those tables, as a code block. */
  tables: string;
  /** The rows the right query gives, for the example and the visible test. */
  expected: JsonValue[][];
  /** True when the order of the rows is part of the answer. */
  ordered?: boolean;
};

export function sqlTask(spec: SqlSpec): Task {
  return {
    id: practiceId("postgresql", spec.slug),
    moduleId: practiceModule("postgresql"),
    difficulty: spec.difficulty,
    title: spec.title,
    language: "sql",
    statement: [
      ...spec.text.map(p),
      { type: "code", language: "sql", code: spec.tables, caption: "The tables" },
    ],
    examples: [
      {
        input: "Your query",
        output: spec.expected.map((row) => row.map((cell) => String(cell)).join(" | ")).join("\n"),
      },
    ],
    starter: { "answer.sql": "-- Write your query here.\n" },
    visibleChecks: [
      rows("Gives the right rows", spec.expected, {
        setup: spec.setup,
        ...(spec.ordered ? { ordered: true } : {}),
      }),
    ],
    hints: spec.hints,
    flowchartRequired: false,
    tags: spec.tags,
  };
}

/**
 * The hidden side of a SQL problem: the same question asked of different rows (so a query that
 * only copies the answer fails), and the reference query.
 */
export type SqlSecret = {
  hidden: { setup: string; expected: JsonValue[][]; ordered?: boolean }[];
  solution: string;
  mistakes: string[];
};

export const sqlSecret = (secret: SqlSecret): TaskPrivate => ({
  hiddenChecks: secret.hidden.map((test, index) =>
    rows(`Works on other rows (${index + 1})`, test.expected, {
      setup: test.setup,
      ...(test.ordered ? { ordered: true } : {}),
    }),
  ),
  solution: { "answer.sql": secret.solution },
  commonMistakes: secret.mistakes,
});

/* ------------------------------------------------------------------------ Node and Express */

const EXPRESS = `const express = require("express");
const app = express();
app.use(express.json());
`;
const LISTEN = `\napp.listen(3000, () => console.log("Server is running"));\n`;

/** A whole server file: Express set up, the routes, and the listen line. */
export const serverFile = (routes: string): Files => ({
  "server.js": `${EXPRESS}${routes}${LISTEN}`,
});

type Call = [
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  expect: { status: number; body: JsonValue },
  body?: JsonValue,
];

const requestCheck = ([method, path, expect, body]: Call): Check =>
  request(method, path, expect, body ?? null);

export type RouteSpec = Common & {
  /** Code the server starts with besides Express, such as data to serve. */
  given?: string;
  /** Visible requests, which are also the examples. */
  calls: Call[];
};

export function routeTask(spec: RouteSpec): Task {
  return {
    id: practiceId("node_express", spec.slug),
    moduleId: practiceModule("node_express"),
    difficulty: spec.difficulty,
    title: spec.title,
    language: "node",
    statement: spec.text.map(p),
    examples: spec.calls.map(([method, path, expect, body]) => ({
      input: `${method} ${path}${body === undefined ? "" : ` ${JSON.stringify(body)}`}`,
      output: `${expect.status}, ${JSON.stringify(expect.body)}`,
    })),
    starter: serverFile(`${spec.given ? `\n${spec.given}\n` : ""}\n// Your routes go here.\n`),
    visibleChecks: spec.calls.map(requestCheck),
    hints: spec.hints,
    flowchartRequired: false,
    tags: spec.tags,
  };
}

export type RouteSecret = { hidden: Call[]; routes: string; mistakes: string[] };

export const routeSecret = (secret: RouteSecret): TaskPrivate => ({
  hiddenChecks: secret.hidden.map(requestCheck),
  solution: serverFile(secret.routes),
  commonMistakes: secret.mistakes,
});

/* --------------------------------------------------------------------- HTML, CSS and React */

export type PageSpec = Common & {
  /** What the student starts with. */
  starter: Files;
  /** Visible tests. */
  checks: Check[];
  /** What the finished page shows, in a few words, for the example. */
  result: string;
};

/** A problem judged by looking at the page: HTML and CSS by its structure and styles, React by use. */
export function pageTask(courseId: "html" | "css" | "react", spec: PageSpec): Task {
  return {
    id: practiceId(courseId, spec.slug),
    moduleId: practiceModule(courseId),
    difficulty: spec.difficulty,
    title: spec.title,
    language: courseId === "react" ? "react" : "html",
    statement: spec.text.map(p),
    examples: [{ input: "Your page", output: spec.result }],
    starter: spec.starter,
    visibleChecks: spec.checks,
    hints: spec.hints,
    flowchartRequired: false,
    tags: spec.tags,
  };
}

export type PageSecret = { hidden: Check[]; solution: Files; mistakes: string[] };

export const pageSecret = (secret: PageSecret): TaskPrivate => ({
  hiddenChecks: secret.hidden,
  solution: secret.solution,
  commonMistakes: secret.mistakes,
});

/* ------------------------------------------------------------------- Compact JavaScript rows */

/**
 * A JavaScript problem in one row, for writing many quickly: slug, title, difficulty, tags (comma
 * separated), the problem (paragraphs split by a blank line), the signature as `name(params)`,
 * examples, and three hints.
 */
export type FnRow = [
  slug: string,
  title: string,
  difficulty: Difficulty,
  tags: string,
  text: string,
  signature: string,
  examples: [args: JsonValue[], expected: JsonValue, why?: string][],
  hints: [string, string, string],
  starter?: string,
];

export function fnRows(rows: FnRow[]): Task[] {
  return rows.map(([slug, title, difficulty, tags, text, signature, examples, hints, starter]) => {
    const match = /^(\w+)\((.*)\)$/.exec(signature);
    if (!match?.[1]) throw new Error(`${slug}: bad signature ${signature}`);
    return fnTask({
      slug,
      title,
      difficulty,
      tags: tags.split(",").map((tag) => tag.trim()),
      text: text.split("\n\n"),
      fn: match[1],
      params: match[2] ?? "",
      examples,
      hints,
      ...(starter ? { starter } : {}),
    });
  });
}

/** The hidden side in one row: more calls, the reference function, and a common mistake. */
export type FnSecretRow = [
  hidden: [args: JsonValue[], expected: JsonValue][],
  solution: string,
  mistake: string,
  /** The function the tests call, when it isn't the first one in the solution. */
  fn?: string,
];

export function fnSecretRows(rows: Record<string, FnSecretRow>): Record<string, TaskPrivate> {
  return Object.fromEntries(
    Object.entries(rows).map(([slug, [hidden, solution, mistake, named]]) => {
      const fn = named ?? /function\s+(\w+)/.exec(solution)?.[1];
      if (!fn) throw new Error(`${slug}: the solution has no named function`);
      return [
        practiceId("javascript", slug),
        fnSecret({ fn, hidden, solution, mistakes: [mistake] }),
      ];
    }),
  );
}
