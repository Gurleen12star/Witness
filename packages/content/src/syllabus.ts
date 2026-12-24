import type { CourseId, CustomRoadmap, CustomStep, Stack } from "@witness/shared";
import { CUSTOM_LIMITS, MAX_SYLLABUS_LENGTH } from "@witness/shared";
import { COURSES } from "./outlines.js";

/**
 * Reads a college syllabus or lab list and turns it into a roadmap of Witness modules.
 *
 * It runs on the student's device, with no AI, so it's instant, private and gives the same
 * answer every time: the syllabus is split into units (Unit 1, Week 3, Experiment 5…), each unit
 * into topics, and every topic is matched to the module that teaches it by the words they share.
 * Topics Witness doesn't teach are kept, as "study elsewhere", rather than dropped.
 */

/* -------------------------------------------------------------- What each module covers */

const SERVER = [
  "server http request response route routing endpoint rest api servlet controller url get mvc web framework middleware introduction",
  "input form forms validation validate query parameter params body json post put patch request data dto serializer",
  "error errors exception exceptions handling status code 404 500 logging debugging",
  "database databases jdbc orm hibernate jpa sqlalchemy entity model models crud connectivity repository persistence migration",
  "authentication auth login logout signup session sessions cookie cookies jwt token oauth password hashing authorization role roles",
  "testing test tests unit integration junit pytest mock mocking api testing",
  "security secure xss csrf injection cors owasp https rate limiting sanitize",
  "performance caching cache redis pagination scaling optimisation optimization async",
  "deploy deploying deployment docker container cloud hosting ci cd pipeline production environment",
];
const DATA = [
  "database dbms table tables create schema data types datatype ddl introduction storing document collection",
  "select query queries where order sort group aggregate aggregation count sum average filter reading find",
  "insert update delete dml changing modify crud",
  "join joins relationship relationships foreign key primary key keys reference one many relation",
  "index indexes indexing b tree search fast lookup",
  "transaction transactions acid commit rollback concurrency lock locking isolation",
  "normalization normalisation normal form 1nf 2nf 3nf bcnf er diagram entity relationship schema design designing modelling modeling",
  "backup backups recovery restore security privileges grant revoke users permission",
  "scaling replication sharding partition partitioning distributed cluster",
];
const UI = [
  "component components template jsx introduction",
  "props state input output signals binding data binding",
  "list lists condition conditions conditional rendering loop control flow",
  "form forms validation input reactive",
  "fetch fetching api http data axios",
  "routing router route routes navigation pages",
  "performance memo optimisation optimization state management services store shared",
  "testing test tests",
  "project application app complete",
];

const KEYWORDS: Record<string, string> = {
  "html-1": "html introduction web page document structure doctype tags elements",
  "html-2": "headings paragraph paragraphs text formatting bold italic",
  "html-3": "link links hyperlink anchor image images img",
  "html-4": "list lists ordered unordered table tables rows columns",
  "html-5": "form forms input inputs button submit label",
  "html-6": "semantic layout header footer nav section article div span",
  "html-7": "form validation required pattern",
  "html-8": "audio video media iframe embed multimedia",
  "html-9": "accessibility accessible alt",
  "html-10": "meta seo search engine",
  "html-11": "performance fast loading lazy",
  "html-12": "aria keyboard screen reader",
  "html-13": "website multi page site project",
  "git-1": "git version control commit commits repository init",
  "git-2": "branch branches branching",
  "git-3": "github remote push pull clone",
  "git-4": "pull request review",
  "git-5": "merge merging conflict conflicts rebase",
  "git-6": "team collaboration workflow",
  "git-7": "automation actions ci hooks",
  "css-1": "css selector selectors cascade specificity stylesheet inline internal external",
  "css-2": "colour color colours colors font fonts text typography background",
  "css-3": "box model margin padding border width height",
  "css-4": "display position positioning float absolute relative fixed",
  "css-5": "flexbox flex",
  "css-6": "grid",
  "css-7": "responsive media query queries mobile bootstrap",
  "css-8": "transition transitions animation animations transform keyframes",
  "css-9": "variables custom properties theme themes dark",
  "css-10": "architecture bem sass scss naming",
  "css-11": "modern container queries has nesting",
  "js-1":
    "javascript js variable variables let const datatypes data types operators output console",
  "js-2": "decision decisions if else switch condition conditional",
  "js-3": "loop loops for while iteration",
  "js-4": "function functions arrow parameters return scope closure",
  "js-5": "array arrays map filter reduce",
  "js-6": "object objects json class classes prototype oop",
  "js-7": "dom document element elements manipulation",
  "js-8": "event events listener handling click",
  "js-9": "async asynchronous promise promises await callback callbacks",
  "js-10": "fetch ajax api server xmlhttprequest",
  "js-11": "module modules import export npm bundler tooling es6",
  "js-12": "testing test jest unit",
};

/** Words that say which course a syllabus is about. */
const COURSE_HINTS: Partial<Record<CourseId, string[]>> = {
  html: ["html", "web page", "hypertext"],
  css: ["css", "stylesheet", "flexbox", "bootstrap"],
  javascript: ["javascript", "dom", "es6", "ecmascript"],
  git: ["git", "github", "version control"],
  react: ["react", "jsx", "hooks"],
  nextjs: ["next.js", "nextjs"],
  angular: ["angular", "typescript"],
  vue: ["vue"],
  node_express: ["node", "express", "npm", "mern", "mean"],
  spring_boot: ["java", "spring", "jdbc", "servlet", "jsp", "hibernate", "maven", "jpa"],
  django: ["django"],
  fastapi: ["fastapi", "flask", "pydantic"],
  aspnet: ["c#", ".net", "asp.net", "dotnet"],
  go: ["golang", "go language"],
  postgresql: ["postgres", "postgresql", "sql", "dbms", "rdbms", "relational"],
  mysql: ["mysql"],
  mongodb: ["mongodb", "mongo", "nosql", "document database"],
};

const STOP = new Set(
  "a an and are as at be by for from how in into is it its of on or the to use using with your their this that these what when which why will you basic basics concept concepts overview introduction study students student lab experiment practical write program programs simple various different".split(
    " ",
  ),
);

const stem = (word: string) =>
  word.length > 4 ? word.replace(/(ing|ed|es|s)$/, "") : word.replace(/s$/, "");

export const words = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9#.+]+/g, " ")
    .split(" ")
    .map((word) => word.replace(/^\.+|\.+$/g, ""))
    .map((word) => word.replace(/^(html|css)\d$/, "$1"))
    .filter((word) => word.length > 1 && !STOP.has(word))
    .map(stem);

export type ModuleEntry = { id: string; courseId: CourseId; title: string; keys: Set<string> };

let index: ModuleEntry[] | null = null;
/** How many modules use each word: a word few modules use says more about a topic. */
let spread: Map<string, number> | null = null;
function modules(): ModuleEntry[] {
  if (index) return index;
  index = COURSES.flatMap((course) =>
    course.levels.flatMap((level) =>
      level.modules.map((module) => {
        const family = [
          "node_express",
          "spring_boot",
          "django",
          "fastapi",
          "aspnet",
          "go",
        ].includes(course.id)
          ? SERVER
          : ["postgresql", "mysql", "mongodb"].includes(course.id)
            ? DATA
            : ["react", "nextjs", "angular", "vue"].includes(course.id)
              ? UI
              : null;
        const extra = family ? (family[module.number - 1] ?? "") : (KEYWORDS[module.id] ?? "");
        return {
          id: module.id,
          courseId: course.id,
          title: `${course.title}: ${module.title}`,
          keys: new Set(words(`${module.title} ${extra}`)),
        };
      }),
    ),
  );
  spread = spreadOf(index);
  return index;
}

/** How many modules use each word. */
export function spreadOf(entries: readonly ModuleEntry[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const entry of entries)
    for (const key of entry.keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return counts;
}

/** Every module, for the "pick by hand" builder. */
export const moduleTitle = (moduleId: string): string | undefined =>
  modules().find((entry) => entry.id === moduleId)?.title;

/* --------------------------------------------------------------------- Reading the text */

const UNIT =
  /^\s*(?:unit|module|chapter|week|part|section|experiment|practical|lab|exp\.?)\s*[-–:#.]?\s*([0-9]{1,2}|[ivx]{1,5})\b[\s.:\-–)]*(.*)$/i;

/** Splits a syllabus into units, each with its topics. */
export function splitSyllabus(text: string): { title: string; topics: string[] }[] {
  const lines = text.slice(0, MAX_SYLLABUS_LENGTH).replace(/\r/g, "").split("\n");
  const units: { title: string; body: string[] }[] = [];
  let current: { title: string; body: string[] } | null = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const unit = UNIT.exec(line);
    if (unit) {
      const rest = (unit[2] ?? "").trim();
      const head = line
        .slice(0, line.length - rest.length)
        .replace(/[\s.:\-–)]+$/, "")
        .trim();
      const name = rest
        .split(/[:,;(]/)[0]!
        .trim()
        .slice(0, 50);
      current = {
        title: (name ? `${head}: ${name}` : head).slice(0, CUSTOM_LIMITS.text),
        body: [],
      };
      units.push(current);
      if (rest) current.body.push(rest);
      continue;
    }
    if (!current) {
      current = { title: "Your syllabus", body: [] };
      units.push(current);
    }
    current.body.push(line);
  }
  // A line or two before the first unit is the syllabus's own title, not a topic.
  if (units.length > 1 && units[0]!.title === "Your syllabus" && units[0]!.body.length <= 2) {
    units.shift();
  }
  return units
    .map((unit) => {
      const topics = unit.body
        .join("\n")
        .split(/[\n,;•·▪●]|\s[-–]\s|\.\s/)
        .map((topic) =>
          topic
            .replace(/^[\s\d.()a-z]{0,4}[.)]\s+/i, "")
            .replace(/\s+/g, " ")
            .trim(),
        )
        .filter((topic) => topic.length >= 3 && /[a-z]/i.test(topic))
        .map((topic) => topic.slice(0, CUSTOM_LIMITS.text));
      return {
        title: unit.title,
        topics: [...new Set(topics)].slice(0, CUSTOM_LIMITS.topicsPerStep),
      };
    })
    .filter((unit) => unit.topics.length > 0)
    .slice(0, CUSTOM_LIMITS.steps);
}

/** The courses a syllabus is about, most mentioned first; the student's stack breaks ties. */
export function coursesIn(text: string, stack?: Stack): CourseId[] {
  const mine = new Set<string>(stack ? [stack.frontend, stack.backend, stack.database] : []);
  return mentioned(text, COURSE_HINTS, mine);
}

/** The courses whose words a text uses, most used first; `mine` breaks ties. */
export function mentioned(
  text: string,
  courseHints: Partial<Record<CourseId, readonly string[]>>,
  mine: ReadonlySet<string> = new Set(),
): CourseId[] {
  const lower = ` ${text.toLowerCase().replace(/\s+/g, " ")} `;
  const scores = new Map<CourseId, number>();
  for (const [courseId, hints] of Object.entries(courseHints) as [CourseId, string[]][]) {
    let score = 0;
    for (const hint of hints) {
      const pattern = new RegExp(`[^a-z0-9]${hint.replace(/[.+#]/g, "\\$&")}(?![a-z])`, "g");
      score += (lower.match(pattern) ?? []).length;
    }
    if (score > 0) scores.set(courseId, score);
  }
  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1] || Number(mine.has(b[0])) - Number(mine.has(a[0])))
    .map(([id]) => id);
}

/** The module that best teaches a topic, among the given courses, or null. */
export function matchTopic(topic: string, courses: CourseId[]): string | null {
  const all = modules();
  return matchIn(topic, courses, all, spread ?? new Map());
}

/** The same, among any list of modules: both tracks read a syllabus this way. */
export function matchIn(
  topic: string,
  courses: readonly CourseId[],
  all: readonly ModuleEntry[],
  counts: ReadonlyMap<string, number>,
): string | null {
  const topicWords = new Set(words(topic));
  if (topicWords.size === 0) return null;
  let best: { id: string; score: number } | null = null;
  for (const entry of all) {
    const rank = courses.indexOf(entry.courseId);
    if (rank === -1) continue;
    let shared = 0;
    for (const word of topicWords)
      if (entry.keys.has(word)) shared += 1 / Math.sqrt(counts.get(word) ?? 1);
    if (shared === 0) continue;
    // Rarer shared words win; a course the syllabus names more often breaks ties.
    const score = shared * 100 - rank;
    if (!best || score > best.score) best = { id: entry.id, score };
  }
  return best?.id ?? null;
}

export type SyllabusReading = {
  roadmap: CustomRoadmap;
  courses: CourseId[];
  topics: number;
  matched: number;
};

/**
 * A roadmap from a syllabus. Courses come from what the syllabus mentions; if it names none of
 * Witness's, the student's own stack (and HTML, CSS and JavaScript) are searched.
 */
/**
 * The syllabus's own name: its first line, when that line comes before any unit and reads like
 * a title (short, with letters, not a list of topics).
 */
export function headingOf(text: string): string | null {
  const first = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  if (!first || UNIT.test(first)) return null;
  const clean = first
    .replace(/\s+/g, " ")
    .replace(/[:\-–]+$/, "")
    .trim();
  if (clean.length < 3 || clean.length > CUSTOM_LIMITS.title || !/[a-z]/i.test(clean)) return null;
  if ((clean.match(/[,;]/g) ?? []).length >= 2) return null;
  return clean;
}

export function analyseSyllabus(text: string, stack?: Stack, title?: string): SyllabusReading {
  let courses = coursesIn(text, stack);
  if (courses.length === 0) {
    courses = ["html", "css", "javascript", "git"];
    if (stack) courses.unshift(stack.frontend, stack.backend, stack.database);
  }
  return readUnits(text, title, courses, {
    // Courses the unit itself names come first, so "routing" in a Node unit means Express.
    order: (unit) => {
      const named = coursesIn(unit).filter((id) => courses.includes(id));
      return [...named, ...courses.filter((id) => !named.includes(id))];
    },
    match: matchTopic,
  });
}

/** Turns every unit into a step: the modules that teach its topics, and the topics none does. */
export function readUnits(
  text: string,
  title: string | undefined,
  courses: CourseId[],
  reader: {
    order: (unit: string) => CourseId[];
    match: (topic: string, order: CourseId[]) => string | null;
  },
): SyllabusReading {
  let topics = 0;
  let matched = 0;
  const steps: CustomStep[] = splitSyllabus(text).map((unit) => {
    const moduleIds: string[] = [];
    const covered: string[] = [];
    const missing: string[] = [];
    const order = reader.order(`${unit.title} ${unit.topics.join(" ")}`);
    for (const topic of unit.topics) {
      topics += 1;
      const found = reader.match(topic, order);
      if (found) {
        matched += 1;
        covered.push(topic);
        if (!moduleIds.includes(found) && moduleIds.length < CUSTOM_LIMITS.modulesPerStep) {
          moduleIds.push(found);
        }
      } else {
        missing.push(topic);
      }
    }
    return { title: unit.title, moduleIds, covered, missing };
  });
  return {
    roadmap: {
      version: 1,
      source: "syllabus",
      title: (title?.trim() || headingOf(text) || "My syllabus roadmap").slice(
        0,
        CUSTOM_LIMITS.title,
      ),
      steps,
    },
    courses,
    topics,
    matched,
  };
}

export const isModuleId = (id: string): boolean => modules().some((entry) => entry.id === id);
