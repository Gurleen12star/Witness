import type {
  Block,
  Check,
  DomExpect,
  Flowchart,
  FlowEdge,
  FlowNode,
  JsonValue,
  ScenarioStep,
} from "@witness/shared";

/** Short ways to write lesson blocks, so the content reads like the lesson it is. */
export const p = (text: string): Block => ({ type: "p", text });
export const h = (text: string): Block => ({ type: "h", text });
export const list = (items: string[], ordered = false): Block =>
  ordered ? { type: "list", items, ordered } : { type: "list", items };
export const html = (code: string, caption?: string): Block =>
  caption
    ? { type: "code", language: "html", code, caption }
    : { type: "code", language: "html", code };
export const css = (code: string, caption?: string): Block =>
  caption
    ? { type: "code", language: "css", code, caption }
    : { type: "code", language: "css", code };
export const js = (code: string, caption?: string): Block =>
  caption
    ? { type: "code", language: "javascript", code, caption }
    : { type: "code", language: "javascript", code };
export const jsx = (code: string, caption?: string): Block =>
  caption
    ? { type: "code", language: "jsx", code, caption }
    : { type: "code", language: "jsx", code };
export const sql = (code: string, caption?: string): Block =>
  caption
    ? { type: "code", language: "sql", code, caption }
    : { type: "code", language: "sql", code };
export const tip = (text: string): Block => ({ type: "note", tone: "tip", text });
export const warn = (text: string): Block => ({ type: "note", tone: "warning", text });
export const check = (
  id: string,
  question: string,
  options: string[],
  answer: number,
  why: string,
): Block => ({ type: "check", id, question, options, answer, why });

/** Builds a page from the parts that change, around the standard boilerplate. */
export const page = (title: string, body: string, head = "") =>
  `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>${head ? `\n    ${head}` : ""}
  </head>
  <body>
${body
  .split("\n")
  .map((line) => (line ? `    ${line}` : line))
  .join("\n")}
  </body>
</html>
`;

/** Common HTML checks, so each task states only what is special about it. */
export const doctype = (): Check => ({
  kind: "doctype",
  label: "The page starts with <!DOCTYPE html>",
});
export const exists = (selector: string, label: string): Check => ({
  kind: "exists",
  selector,
  label,
});
export const count = (selector: string, label: string, min?: number, max?: number): Check => ({
  kind: "count",
  selector,
  label,
  ...(min === undefined ? {} : { min }),
  ...(max === undefined ? {} : { max }),
});
export const text = (selector: string, label: string, equals: string): Check => ({
  kind: "text",
  selector,
  label,
  equals,
});
export const contains = (selector: string, label: string, includes: string): Check => ({
  kind: "text",
  selector,
  label,
  includes,
});
export const attr = (selector: string, name: string, label: string, equals?: string): Check =>
  equals === undefined
    ? { kind: "attr", selector, name, label }
    : { kind: "attr", selector, name, label, equals };
/** A file the student must make, in a project. */
export const file = (path: string, label: string): Check => ({ kind: "file", path, label });
/** The same check, on another page of a project. */
export const onPage = (page: string, check: Check): Check => ({ ...check, page });
export const order = (selectors: string[], label: string): Check => ({
  kind: "order",
  selectors,
  label,
});
/** A CSS property on an element; any of `equals` passes (colours compared as #rrggbb). */
export const style = (
  selector: string,
  property: string,
  label: string,
  ...equals: string[]
): Check =>
  equals.length > 0
    ? { kind: "style", selector, property, label, equals }
    : { kind: "style", selector, property, label };
/** A CSS property that must not be any of these values: "and nothing else changed". */
export const notStyle = (
  selector: string,
  property: string,
  label: string,
  ...not: string[]
): Check => ({ kind: "style", selector, property, label, not });
/** A CSS property as it is when a condition holds: `at` is the whole condition, `@media (min-width: 600px)`. */
export const styleAt = (
  at: string,
  selector: string,
  property: string,
  label: string,
  ...equals: string[]
): Check =>
  equals.length > 0
    ? { kind: "style", selector, property, label, equals, at }
    : { kind: "style", selector, property, label, at };
/** The stylesheet must match this regular expression (spaces squashed, case ignored). */
export const sheet = (pattern: string, label: string): Check => ({ kind: "sheet", label, pattern });
export const call = (
  fn: string,
  args: JsonValue[],
  expected: JsonValue,
  label?: string,
): Check => ({
  kind: "call",
  fn,
  args,
  expected,
  label:
    label ??
    `${fn}(${args.map((arg) => JSON.stringify(arg)).join(", ")}) gives ${JSON.stringify(expected)}`,
});
export const prints = (expected: string[], label: string): Check => ({
  kind: "output",
  expected,
  label,
});

/**
 * A flowchart laid out top to bottom from a compact description: each step is
 * [id, kind, label, lines?], and edges are [from, to, label?]. Positions are worked out here so
 * content never deals in pixels; `side` moves a box left or right of the main column.
 */
export function chart(
  steps: [
    id: string,
    kind: FlowNode["kind"],
    label: string,
    lines?: number[] | undefined,
    side?: number,
  ][],
  edges: [from: string, to: string, label?: "yes" | "no"][],
): Flowchart {
  // Boxes side by side (a decision's two branches) share a row; everything else goes down.
  let row = -1;
  let previousSide = 0;
  const nodes: FlowNode[] = steps.map(([id, kind, label, lines, side = 0]) => {
    if (!(side !== 0 && previousSide !== 0 && side !== previousSide)) row += 1;
    previousSide = side;
    const node: FlowNode = { id, kind, label, x: 240 + side * 210, y: 40 + row * 110 };
    return lines ? { ...node, lines } : node;
  });
  const flowEdges: FlowEdge[] = edges.map(([from, to, label]) =>
    label ? { id: `${from}-${to}`, from, to, label } : { id: `${from}-${to}`, from, to },
  );
  return { nodes, edges: flowEdges };
}

/* ---------------------------------------------------------------------- Stack tasks */

/** A React task's check: use the app (clicks, typing), then say what the page must show. */
export const scenario = (label: string, steps: ScenarioStep[], expect: DomExpect[]): Check => ({
  kind: "scenario",
  label,
  steps,
  expect,
});

/**
 * A scenario for an app that talks to a server or has several pages: `api` is the server it talks
 * to, `sent` the requests it must make, and `at` the page it starts on.
 */
export const scenarioWith = (
  label: string,
  steps: ScenarioStep[],
  expect: DomExpect[],
  extra: Pick<Extract<Check, { kind: "scenario" }>, "api" | "sent" | "at">,
): Check => ({ ...scenario(label, steps, expect), ...extra });

/** An Express task's check: send a request, and say the status and body that must come back. */
export const request = (
  method: string,
  url: string,
  expected: { status: number; body: JsonValue },
  body: JsonValue = null,
  label?: string,
): Check => ({
  kind: "call",
  fn: "__req",
  args: [method, url, body],
  expected,
  label: label ?? `${method} ${url} answers ${expected.status}`,
});

/**
 * An Express task's check that sends headers too, such as `Authorization`. The header names are
 * lower case, as a server sees them.
 */
export const requestWith = (
  headers: Record<string, string>,
  method: string,
  url: string,
  expected: { status: number; body: JsonValue },
  body: JsonValue = null,
  label?: string,
): Check => ({
  kind: "call",
  fn: "__req",
  args: [method, url, body, headers],
  expected,
  label: label ?? `${method} ${url} answers ${expected.status}`,
});

/**
 * An Express task's check on one response header: its value, or `null` when the header must not
 * be sent. `headers` are sent with the request, and the name is not case sensitive.
 */
export const header = (
  method: string,
  url: string,
  name: string,
  expected: string | null,
  options: { body?: JsonValue; headers?: Record<string, string> } = {},
  label?: string,
): Check => ({
  kind: "call",
  fn: "__header",
  args: [method, url, options.body ?? null, name, options.headers ?? {}],
  expected,
  label:
    label ??
    (expected === null
      ? `${method} ${url} sends no ${name} header`
      : `${method} ${url} sends ${name}: ${expected}`),
});

/** A change of environment variable, for `chain`: it takes effect with the check that follows. */
export type EnvStep = { setEnv: Record<string, string | null> };

/** Sets an environment variable (or, with null, removes it), as a host would. Used with `chain`. */
export const env = (name: string, value: string | null): EnvStep => ({ setEnv: { [name]: value } });

/**
 * Joins each `env(...)` into the check after it, so the setting is made just before that check
 * runs and stays for the ones after. A setting is never a test of its own.
 */
export function chain(steps: (Check | EnvStep)[]): Check[] {
  const out: Check[] = [];
  let pending: Record<string, string | null> = {};
  for (const step of steps) {
    if ("setEnv" in step) {
      pending = { ...pending, ...step.setEnv };
      continue;
    }
    if (Object.keys(pending).length === 0) {
      out.push(step);
      continue;
    }
    if (step.kind !== "call")
      throw new Error("A setting can only go before a request or call check.");
    out.push({ ...step, fn: "__with", args: [pending, step.fn, ...step.args] });
    pending = {};
  }
  if (Object.keys(pending).length > 0) throw new Error("A setting needs a check after it.");
  return out;
}

/** The token the tasks' stand-in `auth.js` makes for a payload (`auth.makeToken(payload)`). */
export const tokenOf = (payload: Record<string, JsonValue>): string =>
  "token." + encodeURIComponent(JSON.stringify(payload));

/** The `Authorization` header of a signed-in caller, for `requestWith`. */
export const bearer = (payload: Record<string, JsonValue>): Record<string, string> => ({
  authorization: "Bearer " + tokenOf(payload),
});

/** A PostgreSQL task's check: run the script (after `setup`), then compare the rows. */
export const rows = (
  label: string,
  expected: JsonValue[][],
  options: { setup?: string; query?: string; ordered?: boolean } = {},
): Check => ({
  kind: "sql",
  label,
  rows: expected,
  ...(options.setup === undefined ? {} : { setup: options.setup }),
  ...(options.query === undefined ? {} : { query: options.query }),
  ...(options.ordered ? { ordered: true } : {}),
});

/**
 * SQL that finds out whether PostgreSQL refuses a statement with the named error, and gives one
 * row: true if it was refused, false if it was allowed. For checking constraints.
 */
export const refuses = (statement: string, error: string): string =>
  `drop table if exists pg_temp.refused;
create temp table refused (ok boolean);
do $$ begin
  ${statement}
  insert into pg_temp.refused values (false);
exception when ${error} then
  insert into pg_temp.refused values (true);
end $$;
select ok from pg_temp.refused;`;
