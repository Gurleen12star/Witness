/**
 * How each course's practice set is presented: its name, a line about it, its colour band and
 * monogram. The colours are each technology's familiar colour, deep enough for white text.
 */
export type PracticeMeta = {
  name: string;
  title: string;
  summary: string;
  /** The card's band and the course page's banner. */
  colour: string;
  /** Text on the monogram tile. */
  monogram: string;
  /** Dark text on light bands. */
  ink: "light" | "dark";
  level: string;
};

export const PRACTICE_META: Record<string, PracticeMeta> = {
  html: {
    name: "HTML",
    title: "Practice HTML",
    summary:
      "Build pages from the right elements: text, links, tables and forms that everyone can use.",
    colour: "#c8441c",
    monogram: "</>",
    ink: "light",
    level: "Beginner",
  },
  css: {
    name: "CSS",
    title: "Practice CSS",
    summary:
      "Style what you built: colour, the box model, flexbox, grid and layouts that fit every screen.",
    colour: "#2f5fcf",
    monogram: "{ }",
    ink: "light",
    level: "Beginner",
  },
  javascript: {
    name: "JavaScript",
    title: "Practice JavaScript",
    summary:
      "Write one function at a time, from FizzBuzz to the problems interviewers love to ask.",
    colour: "#e8c51e",
    monogram: "JS",
    ink: "dark",
    level: "Beginner to advanced",
  },
  react: {
    name: "React",
    title: "Practice React",
    summary:
      "State, forms, lists, components and hooks: small apps that must behave when a student clicks and types.",
    colour: "#137f9c",
    monogram: "⚛",
    ink: "light",
    level: "Intermediate",
  },
  nextjs: {
    name: "Next.js",
    title: "Practice Next.js",
    summary:
      "Pages, client components, state and forms in the App Router: small screens that must work when a student clicks and types.",
    colour: "#262c36",
    monogram: "Nx",
    ink: "light",
    level: "Advanced",
  },
  angular: {
    name: "Angular",
    title: "Practice Angular",
    summary:
      "Components, signals, templates and forms the Angular way: small apps that must behave when a student clicks and types.",
    colour: "#b3122f",
    monogram: "Ng",
    ink: "light",
    level: "Advanced",
  },
  vue: {
    name: "Vue",
    title: "Practice Vue",
    summary:
      "Reactive state, templates, props and composables: small apps that must behave when a student clicks and types.",
    colour: "#2a7a58",
    monogram: "Vu",
    ink: "light",
    level: "Intermediate",
  },
  node_express: {
    name: "Node.js and Express",
    title: "Practice Express",
    summary:
      "Build the routes behind an app: parameters, bodies, stored data, status codes, validation and middleware.",
    colour: "#2d7337",
    monogram: "API",
    ink: "light",
    level: "Intermediate",
  },
  postgresql: {
    name: "PostgreSQL",
    title: "Practice SQL",
    summary:
      "Ask a real database questions, from SELECT to joins, subqueries and window functions.",
    colour: "#355f92",
    monogram: "SQL",
    ink: "light",
    level: "Beginner to advanced",
  },
  mysql: {
    name: "MySQL",
    title: "Practice MySQL",
    summary:
      "Ask a real MySQL server questions, from SELECT to joins, subqueries and window functions.",
    colour: "#00618a",
    monogram: "My",
    ink: "light",
    level: "Beginner to advanced",
  },
  mongodb: {
    name: "MongoDB",
    title: "Practice MongoDB",
    summary: "Find, change and group documents with queries, updates and aggregation pipelines.",
    colour: "#1c6b3f",
    monogram: "{ }",
    ink: "light",
    level: "Beginner to advanced",
  },
  go: {
    name: "Go",
    title: "Practice Go",
    summary: "Read input, loop, use maps and slices, and write the programs interviews ask for.",
    colour: "#00788d",
    monogram: "Go",
    ink: "light",
    level: "Beginner to advanced",
  },
  spring_boot: {
    name: "Spring Boot",
    title: "Practice Java",
    summary:
      "Java programs on real input and output: strings, collections, classes and algorithms.",
    colour: "#3f7a1c",
    monogram: "Jv",
    ink: "light",
    level: "Beginner to advanced",
  },
  django: {
    name: "Django",
    title: "Practice Python",
    summary:
      "Python programs on real input and output: strings, lists, dictionaries and algorithms.",
    colour: "#0c4b33",
    monogram: "Py",
    ink: "light",
    level: "Beginner to advanced",
  },
  fastapi: {
    name: "FastAPI",
    title: "Practice Python",
    summary:
      "Python programs on real input and output: strings, lists, dictionaries and algorithms.",
    colour: "#05796c",
    monogram: "Py",
    ink: "light",
    level: "Beginner to advanced",
  },
  aspnet: {
    name: "ASP.NET Core",
    title: "Practice C#",
    summary: "C# programs on real input and output: strings, collections, classes and algorithms.",
    colour: "#512bd4",
    monogram: "C#",
    ink: "light",
    level: "Beginner to advanced",
  },
};

export const practiceName = (courseId: string) => PRACTICE_META[courseId]?.name ?? courseId;
