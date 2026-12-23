import type { Check, Difficulty, Files, JsonValue } from "@witness/shared";
import { DOMAINS, type Domain } from "../repo/domains.js";
import { rows } from "../repo/generator.js";
import type { RoomParts } from "../repo/room.js";
import type { RepoKind } from "../repo/types.js";

/**
 * The stack rounds: a React app, or a React app with its Express server, handed over with a
 * ticket. Each family is one kind of ticket, told for several of the made-up companies.
 */
export type StackFamily = {
  id: string;
  kind: RepoKind;
  /** "react": the app alone. "fullstack": the app and its server. */
  stack: "react" | "fullstack";
  difficulty: Difficulty;
  minutes: number;
  domains: string[];
  title: (d: Domain) => string;
  hook: (d: Domain) => string;
  skills: string[];
  write: string[];
  starter: (d: Domain) => Files;
  visible: (d: Domain) => Check[];
  hints: [string, string, string];
  plan: string[];
  tour: [path: string, about: string][];
  room: (d: Domain) => RoomParts;
};

export type StackSecret = {
  solution: (d: Domain) => Files;
  hidden: (d: Domain) => Check[];
  mistakes: string[];
};

export type Row = Record<string, JsonValue> & { id: number };

export const domain = (id: string): Domain => {
  const found = DOMAINS.find((entry) => entry.id === id);
  if (!found) throw new Error(`No company sells ${id}`);
  return found;
};

/** The first rows of a company's data. */
export const some = (d: Domain, n: number): Row[] => (rows(d) as Row[]).slice(0, n);

export const cap = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
export const a = (word: string) => `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;

/** What the names in a family's code stand for. */
export const words = (d: Domain) => ({
  P: d.path,
  ONE: d.one,
  T: d.title,
  C: d.cat.field,
  N: d.num.field,
  F: d.flag.field,
  CATS: JSON.stringify(d.cat.values),
});

/** Rows as they stand in a data file. */
export const listOf = (list: readonly Row[]) =>
  list
    .map(
      (row) =>
        `  { ${Object.entries(row)
          .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
          .join(", ")} },`,
    )
    .join("\n");

export const STYLES = `/* Linked for you: every page of this app uses it. */
body { margin: 0; font: 16px/1.5 system-ui, sans-serif; color: #1c1917; background: #fafaf9; }
main { max-width: 40rem; margin: 0 auto; padding: 1.5rem 1rem; }
h1 { font-size: 1.5rem; margin: 0 0 1rem; }
ul { list-style: none; margin: 1rem 0; padding: 0; }
li { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; padding: 0.75rem 1rem;
  margin-bottom: 0.5rem; border: 1px solid #e7e5e4; border-radius: 0.75rem; background: #fff; }
li b { flex: 1; min-width: 9rem; }
small { color: #57534e; }
label { display: grid; gap: 0.25rem; font-size: 0.9rem; }
input, select, button { font: inherit; padding: 0.45rem 0.75rem; border-radius: 0.5rem;
  border: 1px solid #a8a29e; background: #fff; }
input[type="checkbox"] { width: 1.1rem; height: 1.1rem; }
button { cursor: pointer; }
button:hover:not(:disabled) { border-color: #1c1917; }
button:disabled { opacity: 0.55; cursor: not-allowed; }
.row { display: flex; flex-wrap: wrap; align-items: end; gap: 0.75rem; }
.error { color: #b91c1c; }
form { display: grid; gap: 0.75rem; margin-bottom: 1.5rem; }
`;

export const readme = (d: Domain, about: string, body: string) => `# ${d.company}

${cap(d.about)}. ${about}

${body.trim()}

The tests find things on the page by their \`id\`, so keep the ids as they're written here.
`;

/** Who asks and how it's used: true of every round of a company. */
export const people = (d: Domain): RoomParts["client"] => [
  [
    "Who uses it",
    "who uses, who are, users, customers, audience",
    `People who look for ${a(d.one)}, mostly on phones and often on a slow connection.`,
  ],
  [
    "What may change",
    "design, look, style, css, colours, library, package",
    "Keep the look as it is, and please don't add a package for this.",
  ],
];
