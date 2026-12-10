import type { CourseId } from "@witness/shared";

/**
 * Roadmaps: journeys through the track for a kind of job, in levels. Each level holds courses
 * (shown with their real modules), a practice set, or a milestone: something to build and show.
 * The text is written for Witness; every roadmap tells its own story, not the same one renamed.
 */
export type RoadmapStep =
  | { kind: "course"; courseId: CourseId; why: string }
  | { kind: "practice"; courseId: CourseId; why: string }
  | { kind: "milestone"; title: string; why: string; skills: string[] };

export type RoadmapLevel = { title: string; summary: string; steps: RoadmapStep[] };

export type Roadmap = {
  id: string;
  title: string;
  /** One line for the card. */
  tagline: string;
  /** The banner's paragraph. */
  summary: string;
  /** Who it suits. */
  forWhom: string;
  outcomes: string[];
  /** A rough length, for a student giving an hour a day. */
  weeks: number;
  /** The stack it follows, to mark "matches your plan". */
  stack: { frontend?: CourseId; backend?: CourseId; database?: CourseId };
  levels: RoadmapLevel[];
};

const course = (courseId: CourseId, why: string): RoadmapStep => ({
  kind: "course",
  courseId,
  why,
});
const practice = (courseId: CourseId, why: string): RoadmapStep => ({
  kind: "practice",
  courseId,
  why,
});
const milestone = (title: string, why: string, skills: string[]): RoadmapStep => ({
  kind: "milestone",
  title,
  why,
  skills,
});

const WEB_BASICS: RoadmapLevel = {
  title: "The web, by hand",
  summary:
    "Before any framework: pages you write yourself, styled yourself, made to do things with your own JavaScript, and kept safe in Git.",
  steps: [
    course(
      "html",
      "Every screen you'll ever build is HTML underneath. Learn to choose the right element.",
    ),
    course("css", "Layouts with flexbox and grid, and pages that work on a phone first."),
    course("javascript", "The language of the browser, and of Node later on."),
    course("git", "How teams share code. You'll push every project from here on."),
  ],
};

export const ROADMAPS: Roadmap[] = [
  {
    id: "product-full-stack",
    title: "Full stack for product companies",
    tagline: "React, Express and PostgreSQL: the stack most Indian product teams hire for.",
    summary:
      "Product companies ship one app and keep improving it. They want developers who can take a feature from a database table to a screen a customer taps. This roadmap builds exactly that, one layer at a time, with a real project at the end of each level.",
    forWhom: "Students aiming for product companies and well-funded startups.",
    outcomes: [
      "Build React interfaces with state, forms and data from an API",
      "Write REST APIs in Express with validation and proper status codes",
      "Design PostgreSQL tables and write joins without guessing",
      "Ship a full app you can demo in an interview",
    ],
    weeks: 24,
    stack: { frontend: "react", backend: "node_express", database: "postgresql" },
    levels: [
      WEB_BASICS,
      {
        title: "Interfaces in React",
        summary: "Components, state and effects: the screen side of a product.",
        steps: [
          course("react", "Think in components; let state drive what's on screen."),
          practice(
            "react",
            "Small apps that must behave: counters, carts, forms that check themselves.",
          ),
          milestone(
            "A habit tracker",
            "A single-page app that remembers your streak in the browser.",
            ["components", "state", "lists", "localStorage"],
          ),
        ],
      },
      {
        title: "APIs and data",
        summary: "The server and the database behind every screen.",
        steps: [
          course("node_express", "Routes, bodies, errors and authentication with Express."),
          course("postgresql", "Tables, keys and the queries an app really runs."),
          practice("postgresql", "From SELECT to window functions on real tables."),
          practice("node_express", "Routes that validate and say no the right way."),
          milestone(
            "A notes API with accounts",
            "Sign up, log in, and keep private notes in PostgreSQL.",
            ["REST", "SQL", "auth", "validation"],
          ),
        ],
      },
      {
        title: "Ship it",
        summary: "Join the two halves and put it where an interviewer can click it.",
        steps: [
          milestone(
            "A full stack job board",
            "React on the front, Express and PostgreSQL behind it, with search and pagination.",
            ["full stack", "pagination", "search", "deployment"],
          ),
        ],
      },
    ],
  },
  {
    id: "service-full-stack",
    title: "Full stack for service companies",
    tagline: "Angular, Spring Boot and MySQL: what TCS, Infosys and Wipro projects run on.",
    summary:
      "Service companies put you on a client's project, often a large one that's years old. They hire for Java and Angular because that's what their clients run. This roadmap gets you comfortable in that world, with the structure and discipline those codebases expect.",
    forWhom: "Students heading for campus placements at service companies.",
    outcomes: [
      "Read and extend a layered Java application",
      "Build Angular screens with components, services and forms",
      "Write MySQL queries and keep data consistent",
      "Use Git the way a large team does",
    ],
    weeks: 28,
    stack: { frontend: "angular", backend: "spring_boot", database: "mysql" },
    levels: [
      WEB_BASICS,
      {
        title: "Enterprise back end",
        summary: "Controllers, services and repositories: the shape every Spring project shares.",
        steps: [
          course("spring_boot", "Java on the server, the way client projects structure it."),
          course("mysql", "The database most of those projects sit on."),
          milestone("An employee directory API", "CRUD for employees and departments, tested.", [
            "Spring Boot",
            "MySQL",
            "layers",
            "testing",
          ]),
        ],
      },
      {
        title: "Enterprise front end",
        summary: "Angular's modules and services, and forms with real validation.",
        steps: [
          course("angular", "TypeScript, components and services: Angular's way of building apps."),
          milestone("A leave management portal", "Apply, approve and track leave, front to back.", [
            "Angular",
            "REST",
            "roles",
          ]),
        ],
      },
    ],
  },
  {
    id: "startup-full-stack",
    title: "Full stack for startups",
    tagline: "Next.js, Express and PostgreSQL: move fast, own the whole feature.",
    summary:
      "At a startup there's no one to hand the back end to. You'll build the page, the API and the table, and probably deploy it too. This roadmap is about range: knowing enough of every layer to ship on your own, then going deep where it matters.",
    forWhom: "Builders who want to join an early team, or start one.",
    outcomes: [
      "Build fast, search-friendly pages with Next.js",
      "Own an API and its database end to end",
      "Make sensible trade-offs when there isn't time to do everything",
      "Launch a product people can sign up for",
    ],
    weeks: 22,
    stack: { frontend: "nextjs", backend: "node_express", database: "postgresql" },
    levels: [
      WEB_BASICS,
      {
        title: "Product thinking in code",
        summary: "React first, then the framework startups reach for.",
        steps: [
          course("react", "Components and state: the base Next.js builds on."),
          course("nextjs", "Routing, server rendering and pages that load fast."),
          practice("javascript", "Sharp fundamentals, because there's no one to ask."),
        ],
      },
      {
        title: "Own the back end",
        summary: "The API and the data, with nobody else to blame.",
        steps: [
          course("node_express", "An API you can change in an afternoon."),
          course("postgresql", "A schema that survives the next pivot."),
          milestone(
            "A waitlist with a dashboard",
            "Collect sign-ups, see them by day, export them.",
            ["Next.js", "API", "SQL", "charts"],
          ),
        ],
      },
    ],
  },
  {
    id: "mern",
    title: "MERN stack",
    tagline: "MongoDB, Express, React and Node: JavaScript from the database up.",
    summary:
      "One language everywhere. MERN lets you think in JavaScript objects from the browser to the database, which makes it the quickest way to a working full stack app. You'll learn where documents shine, and where a table would have been better.",
    forWhom: "Students who want one language for the whole stack.",
    outcomes: [
      "Model data as MongoDB documents",
      "Build Express APIs over a document database",
      "Connect a React front end to it",
      "Know when to choose documents and when to choose tables",
    ],
    weeks: 20,
    stack: { frontend: "react", backend: "node_express", database: "mongodb" },
    levels: [
      WEB_BASICS,
      {
        title: "React",
        summary: "The front end of MERN.",
        steps: [
          course("react", "Components, hooks and forms."),
          practice("react", "Make small apps behave correctly."),
        ],
      },
      {
        title: "Node, Express and MongoDB",
        summary: "The rest of the stack, in the same language.",
        steps: [
          course("node_express", "Servers and REST APIs."),
          course("mongodb", "Documents, queries and aggregation."),
          milestone("A recipe sharing app", "Users post recipes with ingredients and photos.", [
            "MERN",
            "documents",
            "auth",
          ]),
        ],
      },
    ],
  },
  {
    id: "front-end",
    title: "Front-end developer",
    tagline: "Pages and apps people love to use, and that work for everyone.",
    summary:
      "Front-end work is where users meet your code. It rewards care: a layout that holds on every phone, a form that explains itself, a page that a screen reader can follow. This roadmap is the craft of the browser, done properly.",
    forWhom: "Students who enjoy design and want to see their work right away.",
    outcomes: [
      "Write accessible, semantic HTML",
      "Build any layout with flexbox and grid",
      "Make interfaces interactive with JavaScript and React",
      "Put together a portfolio that shows it",
    ],
    weeks: 14,
    stack: { frontend: "react" },
    levels: [
      {
        title: "Structure and style",
        summary: "Markup and CSS, until any design can be built.",
        steps: [
          course("html", "Elements that say what they are."),
          practice("html", "Forms, tables and pages built from scratch."),
          course("css", "Layout, colour and responsive design."),
          practice("css", "Flexbox, grid and media queries until they're second nature."),
          milestone("Your portfolio page", "A responsive page about you, with your projects.", [
            "HTML",
            "CSS",
            "responsive",
            "accessibility",
          ]),
        ],
      },
      {
        title: "Behaviour",
        summary: "Pages that respond.",
        steps: [
          course("javascript", "Events, the DOM and data."),
          practice("javascript", "Functions and algorithms, one at a time."),
          course("git", "Version control and GitHub."),
        ],
      },
      {
        title: "Apps",
        summary: "From pages to applications.",
        steps: [
          course("react", "Components, state and effects."),
          milestone("A weather dashboard", "Search a city, see the week ahead, saved favourites.", [
            "React",
            "fetch",
            "state",
          ]),
        ],
      },
    ],
  },
  {
    id: "back-end-node",
    title: "Back-end developer with Node.js",
    tagline: "APIs, data and the logic no one sees but everyone depends on.",
    summary:
      "Back-end developers make things work: the request arrives, the data is checked, the right rows change, and the right answer goes back, every time. This roadmap is about correctness first, then speed.",
    forWhom: "Students who like logic and data more than pixels.",
    outcomes: [
      "Design REST APIs that are predictable to use",
      "Validate input and handle every error case",
      "Write efficient SQL and model data well",
      "Test what you build",
    ],
    weeks: 16,
    stack: { backend: "node_express", database: "postgresql" },
    levels: [
      {
        title: "Language and tools",
        summary: "JavaScript and Git, because everything runs on them.",
        steps: [
          course("javascript", "The language Node speaks."),
          practice("javascript", "Data structures and algorithms in small pieces."),
          course("git", "Branches, merges and pull requests."),
        ],
      },
      {
        title: "Servers",
        summary: "Express, from the first route to authentication.",
        steps: [
          course("node_express", "Routes, middleware, errors and auth."),
          practice("node_express", "Every status code, used correctly."),
        ],
      },
      {
        title: "Data",
        summary: "PostgreSQL, from tables to window functions.",
        steps: [
          course("postgresql", "Schemas, keys, joins and transactions."),
          practice("postgresql", "Questions answered in one query."),
          milestone("A library API", "Books, members and loans, with overdue reports in SQL.", [
            "Express",
            "PostgreSQL",
            "reports",
          ]),
        ],
      },
    ],
  },
  {
    id: "python-back-end",
    title: "Back-end developer with Python",
    tagline: "Django and FastAPI: clean code, quick APIs, data close at hand.",
    summary:
      "Python is the language of data and automation, and its web frameworks are some of the most pleasant to write. Django brings everything in one box; FastAPI is small and very fast. You'll learn both, and when to pick which.",
    forWhom: "Students who already like Python, or are heading towards data roles.",
    outcomes: [
      "Build a Django app with models, views and the admin",
      "Write typed APIs in FastAPI",
      "Query PostgreSQL from Python",
      "Choose the right framework for a project",
    ],
    weeks: 18,
    stack: { backend: "django", database: "postgresql" },
    levels: [
      {
        title: "Foundations",
        summary: "Git and SQL, which every Python back end leans on.",
        steps: [
          course("git", "Version control from day one."),
          course("postgresql", "The database both frameworks work best with."),
        ],
      },
      {
        title: "Two frameworks",
        summary: "Batteries included, then small and fast.",
        steps: [
          course("django", "Models, views, templates and the admin."),
          course("fastapi", "Typed routes, validation and automatic docs."),
          milestone("A college events API", "Events, registrations and reminders.", [
            "Python",
            "REST",
            "SQL",
          ]),
        ],
      },
    ],
  },
  {
    id: "java-back-end",
    title: "Back-end developer with Java",
    tagline: "Spring Boot and SQL: the back end large companies trust.",
    summary:
      "Banks, telecoms and large retailers run on Java. Spring Boot is how most of that code is written today. This roadmap gives you the structure those teams expect: layers, tests and a database you can reason about.",
    forWhom: "Students targeting large enterprises and banks.",
    outcomes: [
      "Build Spring Boot services in clean layers",
      "Use JPA and SQL together",
      "Write tests for services and controllers",
      "Read and extend an existing Java codebase",
    ],
    weeks: 20,
    stack: { backend: "spring_boot", database: "mysql" },
    levels: [
      {
        title: "Foundations",
        summary: "Git and SQL first.",
        steps: [
          course("git", "Teamwork with Git."),
          course("mysql", "Tables, joins and transactions."),
        ],
      },
      {
        title: "Spring Boot",
        summary: "From a first endpoint to a tested service.",
        steps: [
          course("spring_boot", "Controllers, services, repositories and tests."),
          milestone(
            "A bank account service",
            "Accounts, transfers and statements, kept consistent.",
            ["Spring Boot", "transactions", "testing"],
          ),
        ],
      },
    ],
  },
];

export const getRoadmap = (id: string) => ROADMAPS.find((roadmap) => roadmap.id === id);

/** The courses a roadmap uses, in order, once each. */
export const roadmapCourses = (roadmap: Roadmap): CourseId[] => [
  ...new Set(
    roadmap.levels.flatMap((level) =>
      level.steps.flatMap((step) => (step.kind === "milestone" ? [] : [step.courseId])),
    ),
  ),
];
