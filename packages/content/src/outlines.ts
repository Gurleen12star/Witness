import type {
  Course,
  CourseId,
  CourseLevel,
  LevelId,
  Module,
  Stack,
  TestDefinition,
} from "@witness/shared";
import { SERVER_LANGS } from "./server/kit.js";
import { serverWritten } from "./server/lessons.js";

type ModuleSpec = [title: string, summary: string, lessonIds?: string[], taskIds?: string[]];

const LEVEL_TITLES: Record<LevelId, string> = {
  foundation: "Foundation",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

/** A course from its module titles, three levels of them; modules with lessons are ready. */
function course(
  id: CourseId,
  prefix: string,
  title: string,
  summary: string,
  levels: Record<LevelId, ModuleSpec[]>,
  tests: Partial<Record<LevelId | "final", string[][]>> = {},
): Course {
  let number = 0;
  const built: CourseLevel[] = (Object.keys(LEVEL_TITLES) as LevelId[]).map((level) => {
    const modules: Module[] = levels[level].map(
      ([moduleTitle, moduleSummary, lessonIds = [], taskIds]) => {
        number += 1;
        const moduleId = `${prefix}-${number}`;
        const ready = lessonIds.length > 0;
        return {
          id: moduleId,
          number,
          title: moduleTitle,
          summary: moduleSummary,
          ready,
          lessonIds,
          taskIds:
            taskIds ??
            (ready ? [`${moduleId}-easy`, `${moduleId}-medium`, `${moduleId}-hard`] : []),
        };
      },
    );
    const test: TestDefinition = {
      id: `${prefix}-test-${level}`,
      title: `${LEVEL_TITLES[level]} test`,
      minutes: 45,
      passMark: 60,
      sets: tests[level] ?? [],
    };
    return { id: level, title: LEVEL_TITLES[level], modules, test };
  });
  return {
    id,
    title,
    summary,
    levels: built,
    finalTest: {
      id: `${prefix}-test-final`,
      title: "Final test",
      minutes: 90,
      passMark: 60,
      sets: tests.final ?? finalFromLevels(tests),
    },
  };
}

/**
 * A final test made from the level tests when a course has none of its own: two sets, each with
 * questions from every level, so it covers the whole course and a retake gets different ones.
 */
export function finalFromLevels(tests: Partial<Record<LevelId, string[][]>>): string[][] {
  const f = tests.foundation;
  const i = tests.intermediate;
  const a = tests.advanced;
  const full = (sets: string[][] | undefined): sets is string[][] =>
    Boolean(sets && sets.length >= 2 && sets.every((set) => set.length >= 2));
  if (!full(f) || !full(i) || !full(a)) return [];
  const last = (set: string[]) => set[set.length - 1]!;
  return [0, 1].map((n) => {
    const m = 1 - n;
    return [last(f[n]!), i[m]![1]!, a[n]![0]!, last(a[m]!)];
  });
}

/**
 * The modules of the stack courses that are written: the lessons of each module, in order (the
 * first three are Foundation, then Intermediate, then Advanced), and the questions of each level's
 * test, as two sets with one question for each module of the level.
 */
type Written = { lessons: string[][]; tests: Partial<Record<LevelId, string[][]>> };

const WRITTEN: Partial<Record<CourseId, Written>> = {
  node_express: {
    lessons: [
      ["node-1-1", "node-1-2"],
      ["node-2-1", "node-2-2"],
      ["node-3-1", "node-3-2"],
      ["node-4-1", "node-4-2"],
      ["node-5-1", "node-5-2"],
      ["node-6-1", "node-6-2"],
      ["node-7-1", "node-7-2"],
      ["node-8-1", "node-8-2"],
      ["node-9-1", "node-9-2"],
    ],
    tests: {
      foundation: [
        ["node-ft-1", "node-ft-2", "node-ft-3"],
        ["node-ft-4", "node-ft-5", "node-ft-6"],
      ],
      intermediate: [
        ["node-it-1", "node-it-2", "node-it-3"],
        ["node-it-4", "node-it-5", "node-it-6"],
      ],
      advanced: [
        ["node-at-1", "node-at-2", "node-at-3"],
        ["node-at-4", "node-at-5", "node-at-6"],
      ],
    },
  },
  react: {
    lessons: [
      ["react-1-1", "react-1-2"],
      ["react-2-1", "react-2-2"],
      ["react-3-1", "react-3-2"],
      ["react-4-1", "react-4-2"],
      ["react-5-1", "react-5-2"],
      ["react-6-1", "react-6-2"],
      ["react-7-1", "react-7-2"],
      ["react-8-1", "react-8-2"],
      ["react-9-1", "react-9-2"],
    ],
    tests: {
      foundation: [
        ["react-ft-1", "react-ft-2", "react-ft-3"],
        ["react-ft-4", "react-ft-5", "react-ft-6"],
      ],
      intermediate: [
        ["react-it-1", "react-it-2", "react-it-3"],
        ["react-it-4", "react-it-5", "react-it-6"],
      ],
      advanced: [
        ["react-at-1", "react-at-2", "react-at-3"],
        ["react-at-4", "react-at-5", "react-at-6"],
      ],
    },
  },
  postgresql: {
    lessons: [
      ["pg-1-1", "pg-1-2"],
      ["pg-2-1", "pg-2-2"],
      ["pg-3-1", "pg-3-2"],
      ["pg-4-1", "pg-4-2"],
      ["pg-5-1", "pg-5-2"],
      ["pg-6-1", "pg-6-2"],
      ["pg-7-1", "pg-7-2"],
      ["pg-8-1", "pg-8-2"],
      ["pg-9-1", "pg-9-2"],
    ],
    tests: {
      foundation: [
        ["pg-ft-1", "pg-ft-2", "pg-ft-3"],
        ["pg-ft-4", "pg-ft-5", "pg-ft-6"],
      ],
      intermediate: [
        ["pg-it-1", "pg-it-2", "pg-it-3"],
        ["pg-it-4", "pg-it-5", "pg-it-6"],
      ],
      advanced: [
        ["pg-at-1", "pg-at-2", "pg-at-3"],
        ["pg-at-4", "pg-at-5", "pg-at-6"],
      ],
    },
  },
  mongodb: serverWritten("mongo"),
};

WRITTEN.mysql = serverWritten("mysql");
WRITTEN.vue = serverWritten("vue");
WRITTEN.nextjs = serverWritten("next");
WRITTEN.angular = serverWritten("ng");
for (const { courseId, prefix } of Object.values(SERVER_LANGS)) {
  WRITTEN[courseId as CourseId] = serverWritten(prefix);
}

/** A stack course, with the lessons and tests of the modules that are written. */
function stackCourse(
  id: CourseId,
  prefix: string,
  title: string,
  summary: string,
  levels: Record<LevelId, ModuleSpec[]>,
): Course {
  const written = WRITTEN[id];
  if (!written) return course(id, prefix, title, summary, levels);
  let index = -1;
  const withLessons = Object.fromEntries(
    (Object.keys(levels) as LevelId[]).map((level) => [
      level,
      levels[level].map(([name, about]): ModuleSpec => {
        index += 1;
        return [name, about, written.lessons[index] ?? []];
      }),
    ]),
  ) as Record<LevelId, ModuleSpec[]>;
  return course(id, prefix, title, summary, withLessons, written.tests);
}

export const COURSES: Course[] = [
  course(
    "html",
    "html",
    "HTML",
    "The structure of every web page: text, links, images, lists, tables and forms.",
    {
      foundation: [
        [
          "Your first web page",
          "Tags, elements and the boilerplate every page starts with.",
          ["html-1-1", "html-1-2"],
        ],
        [
          "Headings, paragraphs and text",
          "An outline of headings, and text that says what matters.",
          ["html-2-1", "html-2-2"],
        ],
        [
          "Links and images",
          "Joining pages together, and pictures everyone can understand.",
          ["html-3-1", "html-3-2"],
          ["html-3-easy", "html-3-medium", "html-3-hard", "html-3-project"],
        ],
        [
          "Lists and tables",
          "Grouping items, and data in rows and columns.",
          ["html-4-1", "html-4-2"],
        ],
        [
          "Simple forms",
          "Fields, labels and choices that collect information.",
          ["html-5-1", "html-5-2"],
        ],
      ],
      intermediate: [
        [
          "Page layout with semantic tags",
          "header, nav, main, section, article, aside, footer.",
          ["html-6-1", "html-6-2"],
        ],
        [
          "Forms that check their input",
          "Patterns, lengths, ranges and helpful errors.",
          ["html-7-1", "html-7-2"],
        ],
        [
          "Audio, video and embeds",
          "Media elements, captions and safe embeds.",
          ["html-8-1", "html-8-2"],
        ],
        [
          "Pages everyone can use",
          "Alt text, labels, landmarks and keyboard use.",
          ["html-9-1", "html-9-2"],
        ],
      ],
      advanced: [
        [
          "Meta tags and search",
          "How search engines and social sites read your page.",
          ["html-10-1", "html-10-2"],
        ],
        [
          "Fast pages",
          "Responsive and lazy images, and what slows pages down.",
          ["html-11-1", "html-11-2"],
        ],
        [
          "ARIA and keyboard use",
          "When HTML isn't enough, and how not to make it worse.",
          ["html-12-1", "html-12-2"],
        ],
        [
          "A multi-page site",
          "Planning, linking and checking a site of several pages.",
          ["html-13-1", "html-13-2"],
        ],
      ],
    },
    {
      foundation: [
        ["html-ft-1", "html-ft-2"],
        ["html-ft-3", "html-ft-4"],
      ],
      intermediate: [
        ["html-it-1", "html-it-2"],
        ["html-it-3", "html-it-4"],
      ],
      advanced: [
        ["html-at-1", "html-at-2"],
        ["html-at-3", "html-at-4"],
      ],
      final: [["html-final-1", "html-project-1"]],
    },
  ),
  course(
    "git",
    "git",
    "Git and GitHub",
    "Saving your work in snapshots, branches, and your own repository on GitHub.",
    {
      foundation: [
        [
          "Saving work with Git",
          "init, status, add, commit, and reading the history.",
          ["git-1-1", "git-1-2"],
          [],
        ],
        ["Branches", "Trying things safely, then bringing them back.", ["git-2-1"], []],
        ["GitHub", "Remotes, pushing, and your work online.", ["git-3-1"], []],
      ],
      intermediate: [
        ["Pull requests", "Asking for review, and reviewing others.", ["git-4-1", "git-4-2"], []],
        [
          "Merging and conflicts",
          "Bringing branches together when they disagree, and undoing mistakes.",
          ["git-5-1", "git-5-2", "git-5-3"],
          [],
        ],
      ],
      advanced: [
        [
          "Working in a team",
          "Staying in step, a clean history, forks and issues.",
          ["git-6-1", "git-6-2", "git-6-3"],
          [],
        ],
        [
          "Automation",
          "Checks that run on every push, releases and protected branches.",
          ["git-7-1", "git-7-2"],
          [],
        ],
      ],
    },
  ),
  course(
    "css",
    "css",
    "CSS",
    "How pages look: colours, type, spacing and layouts that fit every screen.",
    {
      foundation: [
        [
          "Selectors and the cascade",
          "Choosing elements, and which rule wins.",
          ["css-1-1", "css-1-2"],
        ],
        ["Colours and text", "Colour, fonts, sizes and readable text.", ["css-2-1", "css-2-2"]],
        ["The box model", "Content, padding, border and margin.", ["css-3-1", "css-3-2"]],
        [
          "Display and position",
          "Block, inline, and taking things out of the flow.",
          ["css-4-1", "css-4-2"],
        ],
      ],
      intermediate: [
        ["Flexbox", "Rows and columns that share space.", ["css-5-1", "css-5-2"]],
        ["Grid", "Two-dimensional layouts.", ["css-6-1", "css-6-2"]],
        ["Responsive design", "Media queries and fluid sizes.", ["css-7-1", "css-7-2"]],
        [
          "Transitions and animation",
          "Motion that helps, and respecting reduced motion.",
          ["css-8-1", "css-8-2"],
        ],
      ],
      advanced: [
        [
          "Custom properties and themes",
          "Variables, light and dark themes.",
          ["css-9-1", "css-9-2"],
        ],
        ["Architecture", "Naming, layers and keeping CSS maintainable.", ["css-10-1", "css-10-2"]],
        ["Modern CSS", "Container queries, :has() and nesting.", ["css-11-1", "css-11-2"]],
      ],
    },
    {
      foundation: [
        ["css-ft-1", "css-ft-2"],
        ["css-ft-3", "css-ft-4"],
      ],
      intermediate: [
        ["css-it-1", "css-it-2"],
        ["css-it-3", "css-it-4"],
      ],
      advanced: [
        ["css-at-1", "css-at-2"],
        ["css-at-3", "css-at-4"],
      ],
    },
  ),
  course(
    "javascript",
    "js",
    "JavaScript",
    "Logic, data and making pages respond: the language of the web.",
    {
      foundation: [
        [
          "Values, variables and output",
          "Printing, numbers, strings and variables.",
          ["js-1-1", "js-1-2"],
        ],
        ["Making decisions", "if, else, else if, and and or.", ["js-2-1", "js-2-2"]],
        [
          "Repeating with loops",
          "for and while, and avoiding loops that never end.",
          ["js-3-1", "js-3-2"],
        ],
        ["Functions", "Parameters, return values and scope.", ["js-4-1", "js-4-2"]],
      ],
      intermediate: [
        ["Arrays", "Lists of values and the methods that work on them.", ["js-5-1", "js-5-2"]],
        ["Objects", "Grouping related values with names.", ["js-6-1", "js-6-2"]],
        ["The DOM", "Reading and changing the page from JavaScript.", ["js-7-1", "js-7-2"]],
        ["Events", "Responding to clicks, typing and forms.", ["js-8-1", "js-8-2"]],
      ],
      advanced: [
        ["Asynchronous code", "Promises, async and await.", ["js-9-1", "js-9-2"]],
        ["Talking to servers", "fetch, JSON and handling failures.", ["js-10-1", "js-10-2"]],
        [
          "Modules and tooling",
          "import, export and how projects are organised.",
          ["js-11-1", "js-11-2"],
        ],
        ["Testing your code", "Writing tests that catch bugs early.", ["js-12-1", "js-12-2"]],
      ],
    },
    {
      foundation: [
        ["js-ft-1", "js-ft-2"],
        ["js-ft-3", "js-ft-4"],
      ],
      intermediate: [
        ["js-it-1", "js-it-2"],
        ["js-it-3", "js-it-4"],
      ],
      advanced: [
        ["js-at-1", "js-at-2"],
        ["js-at-3", "js-at-4"],
      ],
    },
  ),
  ...(
    [
      ["react", "react", "React", "Components, state and effects: the most asked-for front end."],
      ["nextjs", "next", "Next.js", "React with routing, server rendering and APIs built in."],
      ["angular", "ng", "Angular", "Components, services and TypeScript, the enterprise way."],
      ["vue", "vue", "Vue", "A gentle, reactive front end."],
    ] as const
  ).map(([id, prefix, title, summary]) =>
    stackCourse(
      id,
      prefix,
      title,
      summary,
      id === "angular"
        ? {
            foundation: [
              ["Components and templates", "A class, a template, and bindings between them."],
              [
                "Inputs, outputs and signals",
                "Values that tell the page, and components that talk.",
              ],
              ["Control flow", "@if, @for and @switch: showing the right things."],
            ],
            intermediate: [
              ["Forms", "Template-driven and reactive forms with validation."],
              ["Fetching data", "HttpClient, observables, and loading and error states."],
              ["Routing", "Pages, parameters, guards and redirects."],
            ],
            advanced: [
              ["Services and state", "Shared services, stores and a little RxJS."],
              ["Pipes and performance", "Formatting, computed values and rendering less."],
              ["A complete project", "Shell, services, pages and a server: an app end to end."],
            ],
          }
        : id === "nextjs"
          ? {
              foundation: [
                ["Pages and routes", "Folders become pages: app/page.jsx and friends."],
                ["Layouts and navigation", "Shared frames, links and the metadata of a page."],
                ["Dynamic routes", "One file for many pages: [id], params and not found."],
              ],
              intermediate: [
                ["Server and client components", 'What runs where, and when to use "use client".'],
                ["Data fetching", "Async server pages with loading, error and empty states."],
                ["Route handlers", "Your own API in route.js: GET, POST and DELETE."],
              ],
              advanced: [
                [
                  "Forms and server actions",
                  "Forms that call the server, and revalidating the page.",
                ],
                ["Images and performance", "next/image, lazy loading and paging."],
                ["A complete project", "Layout, pages, API and a cart: a small site end to end."],
              ],
            }
          : {
              foundation: [
                ["Components", "Building a page from small reusable pieces."],
                ["Props and state", "Passing data down and remembering it."],
                ["Lists and conditions", "Showing many items, and showing things only sometimes."],
              ],
              intermediate: [
                ["Forms", "Controlled inputs and validation."],
                ["Fetching data", "Loading, errors and empty states."],
                ["Routing", "Pages and links in a single-page app."],
              ],
              advanced: [
                id === "vue"
                  ? ["Shared state", "Stores and composables: state that many components use."]
                  : ["Performance", "Rendering less and loading faster."],
                id === "vue"
                  ? ["Performance", "Computing once and rendering less."]
                  : ["Testing components", "Tests that use the page like a person."],
                ["A complete project", "From plan to deployed app."],
              ],
            },
    ),
  ),
  ...(
    [
      [
        "node_express",
        "node",
        "Node.js and Express",
        "JavaScript on the server: APIs with Express.",
      ],
      [
        "spring_boot",
        "spring",
        "Java and Spring Boot",
        "REST APIs the way service companies build them.",
      ],
      ["django", "django", "Python and Django", "A batteries-included web framework."],
      ["fastapi", "fastapi", "Python and FastAPI", "Small, fast, typed APIs."],
      ["aspnet", "aspnet", "C# and ASP.NET Core", "Microsoft's web stack."],
      ["go", "go", "Go", "Simple, fast servers."],
    ] as const
  ).map(([id, prefix, title, summary]) =>
    stackCourse(id, prefix, title, summary, {
      foundation: [
        ["Your first server", "Requests, responses and routes."],
        ["Handling input", "Reading parameters and bodies, and validating them."],
        ["Errors", "Status codes and answers that help the caller."],
      ],
      intermediate: [
        ["Connecting a database", "Queries, models and migrations."],
        ["Authentication", "Sign-up, log-in and sessions done safely."],
        ["Testing an API", "Tests for every route."],
      ],
      advanced: [
        ["Security", "The mistakes attackers look for, and how to avoid them."],
        ["Performance and caching", "Fast answers under load."],
        ["Deploying", "From your laptop to the cloud."],
      ],
    }),
  ),
  ...(
    [
      ["postgresql", "pg", "PostgreSQL", "The relational database used everywhere."],
      ["mysql", "mysql", "MySQL", "The relational database common in service companies."],
      ["mongodb", "mongo", "MongoDB", "Documents, collections and flexible data."],
    ] as const
  ).map(([id, prefix, title, summary]) =>
    stackCourse(id, prefix, title, summary, {
      foundation: [
        ["Storing data", "Tables or collections, and the types of data."],
        ["Reading data", "Queries that find what you need."],
        ["Changing data", "Inserting, updating and deleting safely."],
      ],
      intermediate: [
        ["Relationships", "Linking data together."],
        ["Indexes", "Making queries fast."],
        ["Transactions", "Changes that happen completely or not at all."],
      ],
      advanced: [
        ["Designing a schema", "Modelling a real application's data."],
        ["Backups and safety", "Not losing data, ever."],
        ["Scaling", "When one server isn't enough."],
      ],
    }),
  ),
];

const byId = new Map(COURSES.map((entry) => [entry.id, entry]));

export const getCourse = (id: string): Course | undefined => byId.get(id as CourseId);

/** The courses a student takes, in order: the web basics (with Git after HTML), then their stack. */
export const coursePath = (stack: Stack): CourseId[] => [
  "html",
  "git",
  "css",
  "javascript",
  stack.frontend,
  stack.backend,
  stack.database,
];

/** Where a module sits: its course and level. */
export function findModule(
  moduleId: string,
): { course: Course; level: CourseLevel; module: Module } | undefined {
  for (const entry of COURSES) {
    for (const level of entry.levels) {
      const module = level.modules.find((item) => item.id === moduleId);
      if (module) return { course: entry, level, module };
    }
  }
  return undefined;
}

/** A test and where it sits: a level's test, or a course's final test (level null). */
export function findTest(
  testId: string,
): { course: Course; level: CourseLevel | null; test: TestDefinition } | undefined {
  for (const entry of COURSES) {
    if (entry.finalTest.id === testId) return { course: entry, level: null, test: entry.finalTest };
    for (const level of entry.levels) {
      if (level.test.id === testId) return { course: entry, level, test: level.test };
    }
  }
  return undefined;
}
