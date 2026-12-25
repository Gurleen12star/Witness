import {
  pythonLiteral,
  solveCall,
  solveStarter,
  type Block,
  type JsonValue,
  type SolveCase,
  type SolveFn,
  type Task,
  type TaskPrivate,
} from "@witness/shared";
import { cmp, Rng, type Problem } from "./kit.js";

/** Tests a student sees, and how many more the grader runs. */
const SHOWN = 3;
const HIDDEN = 8;
/** A test longer than this as text would make a slow page and a slow run. */
const LONGEST = 24_000;

const fnOf = (from: Problem): SolveFn => ({
  name: from.name,
  params: from.params.map(([name, type]) => [name, type]),
  returns: from.returns,
  ...(from.any ? { any: from.any } : {}),
});

/** The order the harness puts an answer in when the problem says that any order counts. */
function settled(value: JsonValue, any: SolveFn["any"]): JsonValue {
  if (!any || !Array.isArray(value)) return value;
  const order = (a: JsonValue, b: JsonValue): number => {
    const x = Array.isArray(a) ? a : [a];
    const y = Array.isArray(b) ? b : [b];
    for (let i = 0; i < Math.min(x.length, y.length); i += 1) {
      const by = cmp(x[i] as number, y[i] as number);
      if (by) return by;
    }
    return x.length - y.length;
  };
  const rows = any === "sets" ? value.map((row) => settled(row, "order")) : [...value];
  return rows.sort(order);
}
const round = (value: JsonValue, type: SolveFn["returns"]): JsonValue =>
  type === "double" && typeof value === "number" ? Math.round(value * 1e5) / 1e5 + 0 : value;

export function answer(from: Problem, args: JsonValue[]): JsonValue {
  const copy = JSON.parse(JSON.stringify(args)) as JsonValue[];
  return settled(round(from.solve(...copy), from.returns), from.any);
}

const dull = (value: JsonValue) =>
  value === 0 ||
  value === -1 ||
  value === false ||
  value === "" ||
  (Array.isArray(value) && value.length === 0);

/** Every test of a problem: readable ones first, then corners and long inputs for the grader. */
export function casesOf(from: Problem): { shown: SolveCase[]; hidden: SolveCase[] } {
  const rng = new Rng(from.slug);
  const fit = from.fit ?? ((args: JsonValue[]) => args);
  const seen = new Set<string>();
  const make = (args: JsonValue[]): SolveCase | null => {
    const ready = fit(JSON.parse(JSON.stringify(args)) as JsonValue[]);
    const key = JSON.stringify(ready);
    if (seen.has(key) || key.length > LONGEST) return null;
    seen.add(key);
    return { args: ready, expected: answer(from, ready) };
  };
  const small = () => make(from.params.map(([, , gen]) => gen.small(rng)));
  const some = (count: number, of: () => SolveCase | null) =>
    Array.from({ length: count }, of).filter((entry) => entry !== null);

  // Examples that show something: answers apart from each other, at most one of them empty or zero.
  const tries = some(24, small);
  const shown: SolveCase[] = (from.first ?? []).flatMap((args) => make(args) ?? []);
  const said = new Set(shown.map((entry) => JSON.stringify(entry.expected)));
  const take = (list: SolveCase[]) => {
    for (const entry of list) {
      const key = JSON.stringify(entry.expected);
      if (shown.length >= SHOWN || said.has(key)) continue;
      said.add(key);
      shown.push(entry);
    }
  };
  take(tries.filter((entry) => !dull(entry.expected)));
  take(tries);
  for (const entry of tries) if (shown.length < SHOWN && !shown.includes(entry)) shown.push(entry);

  const corners = Math.max(...from.params.map(([, , gen]) => gen.edges.length));
  const edge = Array.from({ length: Math.min(corners, 3) }, (_, i) =>
    make(from.params.map(([, , gen]) => gen.edges[i % gen.edges.length] ?? gen.small(rng))),
  ).filter((entry) => entry !== null);
  const large = some(2, () => make(from.params.map(([, , gen]) => gen.big(rng))));
  const rest = tries.filter((entry) => !shown.includes(entry));
  const hidden = [
    ...edge,
    ...rest.filter((entry) => !dull(entry.expected)).slice(0, HIDDEN - edge.length - large.length),
  ];
  for (const entry of rest) {
    if (hidden.length >= HIDDEN - large.length) break;
    if (!hidden.includes(entry)) hidden.push(entry);
  }
  hidden.push(...large);
  // The student sees which kind of test failed, never its numbers.
  return {
    shown,
    hidden: hidden.map((entry) => ({
      ...entry,
      label: edge.includes(entry)
        ? "A corner case"
        : large.includes(entry)
          ? "A long input"
          : "Another input",
    })),
  };
}

const SAY: Record<string, string> = {
  list: "The list arrives as its first node; examples write it as an array.",
  tree: "The tree arrives as its root; examples write it row by row, with `null` for a missing child.",
};

export function toTask(id: string, from: Problem): { task: Task; secret: TaskPrivate } {
  const fn = fnOf(from);
  const { shown, hidden } = casesOf(from);
  const kinds = [...new Set([...from.params.map(([, type]) => type), from.returns])];
  const statement: Block[] = [
    ...from.text.map((text): Block => ({ type: "p", text })),
    ...kinds.flatMap((type): Block[] => (SAY[type] ? [{ type: "p", text: SAY[type] }] : [])),
    { type: "h", text: "Limits" },
    {
      type: "list",
      items: [
        ...from.params.map(([name, , gen]) => `\`${name}\`: ${gen.say}`),
        ...(from.aim ? [`Aim for ${from.aim}.`] : []),
      ],
    },
  ];
  return {
    task: {
      id,
      moduleId: "ai-bank",
      difficulty: from.level,
      title: from.title,
      language: "python",
      statement,
      examples: shown.map(({ args, expected }) => ({
        input: solveCall(fn, args),
        output: pythonLiteral(expected),
      })),
      starter: solveStarter(fn, "python"),
      visibleChecks: [],
      hints: from.hints,
      flowchartRequired: false,
      tags: from.tags,
      solve: { fn, cases: shown },
    },
    secret: {
      hiddenChecks: [],
      hiddenCases: hidden,
      solution: {},
      commonMistakes: from.mistake ? [from.mistake] : [],
    },
  };
}
