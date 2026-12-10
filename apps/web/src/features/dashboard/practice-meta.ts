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
};

export const practiceName = (courseId: string) => PRACTICE_META[courseId]?.name ?? courseId;
