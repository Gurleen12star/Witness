import type { Difficulty, Stack } from "@witness/shared";
import { INTERVIEW, type InterviewSource } from "./interview.js";
import type { PracticeEntry } from "./practice/build.js";

/**
 * Sheets: fixed lists of practice problems to work through in order, like a DSA sheet.
 *
 * - Placement series and internship grinds aren't tied to a company: they cover what campus and
 *   off-campus coding rounds ask, week by week or day by day.
 * - Company-style OA sheets follow the shape of a kind of company's online assessment.
 * - Company sheets list only problems a public report says that company asked (see interview.ts).
 *
 * Every problem is Witness's own. A sheet names skills, not problems, so it follows the student's
 * stack: DSA in their back end's language, SQL in their database, UI in their front end.
 */

export type SheetKind = "placement" | "internship" | "oa" | "company";

/** What part of the stack a pick draws from. */
type Area = "dsa" | "data" | "ui" | "web" | "api";

/** Skills, named once and mapped to each course's own practice topics below. */
type Skill =
  | "basics"
  | "strings"
  | "arrays"
  | "maps"
  | "sorting"
  | "math"
  | "classic"
  | "read"
  | "group"
  | "joins"
  | "subqueries"
  | "windows"
  | "state"
  | "lists"
  | "forms"
  | "dom"
  | "routes"
  | "data_changes";

type Pick = { area: Area; skills: Skill[]; difficulty: Difficulty[]; count: number };

export type SheetSpec = {
  id: string;
  kind: SheetKind;
  title: string;
  tagline: string;
  about: string;
  /** How long it takes at the pace it's written for. */
  length: string;
  sections: { title: string; picks: Pick[] }[];
};

const LANG_TOPICS: Partial<Record<Skill, string[]>> = {
  basics: ["First programs", "Loops and numbers"],
  strings: ["Strings"],
  arrays: ["Lists"],
  maps: ["Counting with maps"],
  sorting: ["Sorting and searching"],
  math: ["Math and grids"],
  classic: ["Classic problems"],
};
const JS_TOPICS: Partial<Record<Skill, string[]>> = {
  basics: ["Numbers and conditions"],
  strings: ["Strings"],
  arrays: ["Arrays"],
  maps: ["Objects and maps"],
  sorting: ["Searching and sorting", "Arrays"],
  math: ["Numbers and conditions"],
  classic: ["Recursion and stacks", "Trees, lists and grids", "Functions and patterns"],
  dom: ["Functions and patterns", "Objects and maps"],
};
const SQL_TOPICS: Partial<Record<Skill, string[]>> = {
  read: ["Reading rows", "Shaping values"],
  group: ["Grouping and counting"],
  joins: ["Joins"],
  subqueries: ["Subqueries"],
  windows: ["Window functions"],
};
const MONGO_TOPICS: Partial<Record<Skill, string[]>> = {
  read: ["Finding documents"],
  group: ["Aggregation"],
  joins: ["Aggregation"],
  subqueries: ["Aggregation"],
  windows: ["Aggregation"],
  data_changes: ["Changing documents"],
};
const UI_TOPICS: Partial<Record<Skill, string[]>> = {
  state: ["State and events", "Hooks"],
  lists: ["Lists and conditions", "Derived values"],
  forms: ["Forms"],
};
const API_TOPICS: Partial<Record<Skill, string[]>> = {
  routes: ["Routes and responses", "Parameters and queries", "Status codes and validation"],
  data_changes: ["Creating and changing data", "Working with data"],
};

/** The practice course and topics a pick draws from, for this stack. */
function sourceFor(
  area: Area,
  stack: Stack,
): { course: string; topics: Partial<Record<Skill, string[]>> } {
  switch (area) {
    case "dsa":
      return stack.backend === "node_express"
        ? { course: "javascript", topics: JS_TOPICS }
        : { course: stack.backend, topics: LANG_TOPICS };
    case "data":
      return stack.database === "mongodb"
        ? { course: "mongodb", topics: MONGO_TOPICS }
        : { course: stack.database, topics: SQL_TOPICS };
    case "ui":
      return { course: stack.frontend, topics: UI_TOPICS };
    case "web":
      return { course: "javascript", topics: JS_TOPICS };
    case "api":
      return { course: "node_express", topics: API_TOPICS };
  }
}

const dsa = (skills: Skill[], difficulty: Difficulty[], count: number): Pick => ({
  area: "dsa",
  skills,
  difficulty,
  count,
});
const data = (skills: Skill[], difficulty: Difficulty[], count: number): Pick => ({
  area: "data",
  skills,
  difficulty,
  count,
});
const ui = (skills: Skill[], difficulty: Difficulty[], count: number): Pick => ({
  area: "ui",
  skills,
  difficulty,
  count,
});

const E: Difficulty[] = ["easy"];
const EM: Difficulty[] = ["easy", "medium"];
const M: Difficulty[] = ["medium"];
const MH: Difficulty[] = ["medium", "hard"];
const H: Difficulty[] = ["hard"];

export const SHEETS: SheetSpec[] = [
  {
    id: "placement_series",
    kind: "placement",
    title: "Placement series",
    tagline: "Eight weeks from basics to the hard problems coding rounds end on.",
    about:
      "One topic a week, easy problems first. DSA is in your back end's language and the SQL week in your database, because campus coding rounds and their follow-up interviews ask both.",
    length: "8 weeks, about 1 hour a day",
    sections: [
      {
        title: "Week 1: Loops, numbers and strings",
        picks: [dsa(["basics"], EM, 6), dsa(["strings"], EM, 6)],
      },
      { title: "Week 2: Arrays", picks: [dsa(["arrays"], EM, 8), dsa(["arrays"], H, 2)] },
      { title: "Week 3: Counting with maps", picks: [dsa(["maps"], EM, 8), dsa(["maps"], H, 2)] },
      {
        title: "Week 4: Sorting and searching",
        picks: [dsa(["sorting"], EM, 7), dsa(["sorting"], H, 3)],
      },
      { title: "Week 5: Maths and grids", picks: [dsa(["math"], EM, 7), dsa(["math"], H, 3)] },
      {
        title: "Week 6: Queries",
        picks: [data(["read", "group"], EM, 6), data(["joins", "subqueries"], MH, 4)],
      },
      {
        title: "Week 7: Classic problems",
        picks: [dsa(["classic"], M, 6), dsa(["classic"], H, 4)],
      },
      {
        title: "Week 8: Mixed revision",
        picks: [
          dsa(["strings", "arrays", "maps"], MH, 4),
          dsa(["sorting", "math"], MH, 3),
          data(["windows"], MH, 3),
        ],
      },
    ],
  },
  {
    id: "internship_grind",
    kind: "internship",
    title: "Internship grind",
    tagline: "Thirty days, three problems a day, for your first internship's online test.",
    about:
      "Internship tests are shorter and easier than placement rounds, but timed. Each block is five days of three problems: two to warm up and one to stretch.",
    length: "30 days, 3 problems a day",
    sections: [
      {
        title: "Days 1 to 5: First programs",
        picks: [dsa(["basics"], E, 10), dsa(["basics"], M, 5)],
      },
      { title: "Days 6 to 10: Strings", picks: [dsa(["strings"], E, 10), dsa(["strings"], M, 5)] },
      {
        title: "Days 11 to 15: Arrays and maps",
        picks: [dsa(["arrays", "maps"], E, 10), dsa(["arrays", "maps"], M, 5)],
      },
      {
        title: "Days 16 to 20: Sorting and searching",
        picks: [dsa(["sorting"], EM, 10), dsa(["sorting"], H, 5)],
      },
      {
        title: "Days 21 to 25: Queries",
        picks: [data(["read", "group"], E, 10), data(["joins"], M, 5)],
      },
      {
        title: "Days 26 to 30: Test week",
        picks: [dsa(["math", "classic"], M, 10), dsa(["classic"], H, 5)],
      },
    ],
  },
  {
    id: "oa_product",
    kind: "oa",
    title: "Product company OA style",
    tagline: "Medium and hard problems under time, the way product companies screen.",
    about:
      "Product company online assessments usually give two or three DSA problems in 60 to 90 minutes, sometimes with a SQL question. Do each section as one timed sitting.",
    length: "6 sittings of about 90 minutes",
    sections: [
      {
        title: "Sitting 1",
        picks: [dsa(["arrays"], M, 1), dsa(["maps"], M, 1), dsa(["classic"], H, 1)],
      },
      {
        title: "Sitting 2",
        picks: [dsa(["strings"], M, 1), dsa(["sorting"], H, 1), data(["windows"], M, 1)],
      },
      {
        title: "Sitting 3",
        picks: [dsa(["math"], M, 1), dsa(["arrays"], H, 1), dsa(["maps"], H, 1)],
      },
      {
        title: "Sitting 4",
        picks: [dsa(["sorting"], M, 1), dsa(["strings"], H, 1), data(["joins"], H, 1)],
      },
      {
        title: "Sitting 5",
        picks: [dsa(["classic"], M, 1), dsa(["math"], H, 1), dsa(["sorting"], H, 1)],
      },
      { title: "Sitting 6", picks: [dsa(["maps", "arrays"], H, 2), data(["subqueries"], H, 1)] },
    ],
  },
  {
    id: "oa_service",
    kind: "oa",
    title: "Service company OA style",
    tagline: "The easy-to-medium coding and SQL that service company tests ask.",
    about:
      "Service company tests mix aptitude with two coding problems, usually easy to medium, and often a SQL query. This sheet covers the coding and SQL parts, one sitting at a time.",
    length: "6 sittings of about 45 minutes",
    sections: [
      {
        title: "Sitting 1",
        picks: [dsa(["basics"], E, 1), dsa(["strings"], M, 1), data(["read"], E, 1)],
      },
      {
        title: "Sitting 2",
        picks: [dsa(["arrays"], E, 1), dsa(["math"], M, 1), data(["group"], E, 1)],
      },
      {
        title: "Sitting 3",
        picks: [dsa(["strings"], E, 1), dsa(["maps"], M, 1), data(["joins"], E, 1)],
      },
      {
        title: "Sitting 4",
        picks: [dsa(["math"], E, 1), dsa(["sorting"], M, 1), data(["group"], M, 1)],
      },
      {
        title: "Sitting 5",
        picks: [dsa(["basics"], M, 1), dsa(["arrays"], M, 1), data(["subqueries"], M, 1)],
      },
      {
        title: "Sitting 6",
        picks: [dsa(["classic"], E, 1), dsa(["strings"], M, 1), data(["joins"], M, 1)],
      },
    ],
  },
  {
    id: "oa_full_stack",
    kind: "oa",
    title: "Full stack OA style",
    tagline: "Front end, API and query problems, like startup and full stack screens.",
    about:
      "Full stack and front end roles test the web itself: state and forms in your front end, handlers and data, and a query. One section per sitting.",
    length: "5 sittings of about an hour",
    sections: [
      {
        title: "Sitting 1",
        picks: [ui(["state"], EM, 2), { area: "api", skills: ["routes"], difficulty: E, count: 1 }],
      },
      { title: "Sitting 2", picks: [ui(["lists"], M, 2), data(["read"], M, 1)] },
      {
        title: "Sitting 3",
        picks: [
          ui(["forms"], M, 2),
          { area: "api", skills: ["data_changes"], difficulty: M, count: 1 },
        ],
      },
      {
        title: "Sitting 4",
        picks: [
          ui(["state"], H, 1),
          { area: "web", skills: ["arrays"], difficulty: M, count: 1 },
          data(["joins"], M, 1),
        ],
      },
      {
        title: "Sitting 5",
        picks: [
          ui(["forms", "lists"], H, 2),
          { area: "api", skills: ["routes"], difficulty: H, count: 1 },
        ],
      },
    ],
  },
];

export type SheetSection = { title: string; problems: PracticeEntry[] };

export type Sheet = {
  id: string;
  kind: SheetKind;
  title: string;
  tagline: string;
  about: string;
  length: string;
  sections: SheetSection[];
  /** Company sheets: where each problem was reported. */
  sources?: Record<string, InterviewSource[]>;
};

/** Spreads picks across a list, so a sheet doesn't take only a topic's first few problems. */
function spread<T>(items: T[], count: number): T[] {
  if (items.length <= count) return items;
  const step = items.length / count;
  return Array.from({ length: count }, (_, index) => items[Math.floor(index * step)]!);
}

/** A sheet's problems for a stack. The same sheet and stack always give the same problems. */
export function resolveSheet(spec: SheetSpec, stack: Stack, problems: PracticeEntry[]): Sheet {
  const used = new Set<string>();
  const sections = spec.sections.map((section) => {
    const chosen: PracticeEntry[] = [];
    for (const pick of section.picks) {
      const { course, topics } = sourceFor(pick.area, stack);
      const names = new Set(pick.skills.flatMap((skill) => topics[skill] ?? []));
      const pool = problems.filter(
        (problem) =>
          problem.courseId === course &&
          names.has(problem.section) &&
          pick.difficulty.includes(problem.difficulty) &&
          !used.has(problem.id),
      );
      for (const problem of spread(pool, pick.count)) {
        used.add(problem.id);
        chosen.push(problem);
      }
    }
    return { title: section.title, problems: chosen };
  });
  return {
    id: spec.id,
    kind: spec.kind,
    title: spec.title,
    tagline: spec.tagline,
    about: spec.about,
    length: spec.length,
    sections: sections.filter((section) => section.problems.length > 0),
  };
}

/**
 * One sheet per company with at least two reported problems in the interview lists: only those
 * problems, each with the public pages that report it.
 */
export function companySheets(problems: PracticeEntry[]): Sheet[] {
  const byId = new Map(problems.map((problem) => [problem.id, problem]));
  const companies = new Map<string, Map<string, InterviewSource[]>>();
  for (const list of INTERVIEW) {
    for (const item of list.items) {
      for (const report of item.reports) {
        const entries = companies.get(report.company) ?? new Map<string, InterviewSource[]>();
        const sources = entries.get(item.id) ?? [];
        if (!sources.some((source) => source.url === report.source.url))
          sources.push(report.source);
        entries.set(item.id, sources);
        companies.set(report.company, entries);
      }
    }
  }
  return [...companies.entries()]
    .filter(([, entries]) => entries.size >= 2)
    .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))
    .map(([company, entries]) => {
      const found = [...entries.keys()].flatMap((id) => byId.get(id) ?? []);
      const order: Difficulty[] = ["easy", "medium", "hard"];
      found.sort((a, b) => order.indexOf(a.difficulty) - order.indexOf(b.difficulty));
      return {
        id: `company_${company.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
        kind: "company" as const,
        title: `Reported at ${company}`,
        tagline: `${found.length} problems candidates say ${company} asked, or asked about.`,
        about: `Each problem is Witness's own version of a question that candidates' public interview reports say ${company} asked, or of a topic they say it asked about. Reports are anonymous and unchecked: use them as a guide, and open the source under each problem to read it.`,
        length: `${found.length} problems`,
        sections: [{ title: company, problems: found }],
        sources: Object.fromEntries(entries),
      };
    })
    .filter((sheet) => sheet.sections[0]!.problems.length >= 2);
}

/** Every sheet for a stack: the series and grinds, the OA styles, then companies. */
export function sheetsFor(stack: Stack, problems: PracticeEntry[]): Sheet[] {
  return [
    ...SHEETS.map((spec) => resolveSheet(spec, stack, problems)),
    ...companySheets(problems),
  ].filter((sheet) => sheet.sections.length > 0);
}
