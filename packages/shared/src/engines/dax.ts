/**
 * A small DAX engine: measures over a star schema, with the part of DAX everybody trips over done
 * properly: filter context, and CALCULATE changing it. Tables are plain rows; a relationship goes
 * from the many side to the one side, and a filter on the one side reaches the many.
 */

export type DaxCell = string | number | boolean | null;
export type DaxTable = { columns: string[]; rows: DaxCell[][] };
export type DaxModel = {
  tables: Record<string, DaxTable>;
  /** From the many side to the one side: `Sales[ProductID]` to `Products[ProductID]`. */
  relations: { from: [string, string]; to: [string, string] }[];
};
/** What a report shows: a row for each combination of the columns, and the measures beside it. */
export type DaxVisual = { by: [string, string][]; measures: string[] };

class DaxError extends Error {}

/* ------------------------------------------------------------------------------- Parsing */

type Node =
  | { kind: "value"; value: DaxCell }
  | { kind: "column"; table: string; column: string }
  | { kind: "table"; name: string }
  | { kind: "measure"; name: string }
  | { kind: "name"; name: string }
  | { kind: "call"; name: string; args: Node[] }
  | { kind: "not"; of: Node }
  | { kind: "minus"; of: Node }
  | { kind: "in"; left: Node; list: Node[] }
  | { kind: "binary"; op: string; left: Node; right: Node }
  | { kind: "let"; vars: [string, Node][]; body: Node };

type Token = { kind: "number" | "text" | "bracket" | "quoted" | "word" | "op"; text: string };

function tokenize(source: string): Token[] {
  const rules: [RegExp, Token["kind"] | null][] = [
    [/^(?:\s+|--[^\n]*|\/\/[^\n]*|\/\*[\s\S]*?\*\/)/, null],
    [/^(?:\d+\.?\d*|\.\d+)/, "number"],
    [/^"(?:[^"]|"")*"/, "text"],
    [/^'[^']+'/, "quoted"],
    [/^\[[^\]]+\]/, "bracket"],
    [/^[A-Za-z_][A-Za-z0-9_.]*/, "word"],
    [/^(?:<>|<=|>=|&&|\|\||[-+*/^&=<>(),{}])/, "op"],
  ];
  const tokens: Token[] = [];
  let rest = source;
  while (rest) {
    const rule = rules.find(([pattern]) => pattern.test(rest));
    if (!rule) throw new DaxError(`“${rest[0]}” doesn't belong in a measure`);
    const text = rule[0].exec(rest)?.[0] ?? "";
    if (rule[1]) tokens.push({ kind: rule[1], text });
    rest = rest.slice(text.length);
  }
  return tokens;
}

const LEVELS = [
  ["||"],
  ["&&"],
  ["=", "<>", "<", ">", "<=", ">="],
  ["&"],
  ["+", "-"],
  ["*", "/"],
  ["^"],
];

function parse(source: string): Node {
  const tokens = tokenize(source);
  let at = 0;
  const peek = () => tokens[at];
  const word = (text: string) => peek()?.kind === "word" && peek()?.text.toUpperCase() === text;
  const take = (text?: string) => {
    const token = tokens[at];
    if (!token || (text && token.text !== text))
      throw new DaxError(
        text
          ? `A “${text}” is missing${token ? ` before “${token.text}”` : " at the end"}`
          : "The measure stops too early",
      );
    at += 1;
    return token;
  };
  const list = (end: string): Node[] => {
    const items: Node[] = [];
    while (peek() && peek()?.text !== end) {
      items.push(expression());
      if (!peek() || peek()?.text === end) break;
      take(",");
    }
    take(end);
    return items;
  };
  const atom = (): Node => {
    const token = take();
    if (token.kind === "number") return { kind: "value", value: Number(token.text) };
    if (token.kind === "text")
      return { kind: "value", value: token.text.slice(1, -1).replaceAll('""', '"') };
    if (token.kind === "bracket") return { kind: "measure", name: token.text.slice(1, -1).trim() };
    if (token.kind === "quoted" || token.kind === "word") {
      const name = token.kind === "quoted" ? token.text.slice(1, -1) : token.text;
      const next = peek();
      if (next?.kind === "bracket") {
        take();
        return { kind: "column", table: name, column: next.text.slice(1, -1).trim() };
      }
      if (token.kind === "word" && next?.text === "(") {
        take("(");
        return { kind: "call", name: name.toUpperCase(), args: list(")") };
      }
      if (token.kind === "word" && /^(true|false)$/i.test(name))
        return { kind: "value", value: /^true$/i.test(name) };
      return token.kind === "quoted" ? { kind: "table", name } : { kind: "name", name };
    }
    if (token.text === "(") {
      const inside = expression();
      take(")");
      return inside;
    }
    if (token.text === "-") return { kind: "minus", of: binary(LEVELS.length - 1) };
    throw new DaxError(`“${token.text}” can't stand here`);
  };
  const binary = (level: number): Node => {
    const ops = LEVELS[level];
    if (!ops) return atom();
    if (level === 2 && word("NOT")) {
      take();
      return { kind: "not", of: binary(2) };
    }
    let left = binary(level + 1);
    for (let token = peek(); token; token = peek()) {
      if (level === 2 && word("IN")) {
        take();
        take("{");
        left = { kind: "in", left, list: list("}") };
        continue;
      }
      if (token.kind !== "op" || !ops.includes(token.text)) break;
      take();
      left = { kind: "binary", op: token.text, left, right: binary(level + 1) };
    }
    return left;
  };
  const expression = (): Node => {
    if (!word("VAR")) return binary(0);
    const vars: [string, Node][] = [];
    while (word("VAR")) {
      take();
      const name = take();
      if (name.kind !== "word") throw new DaxError("VAR needs a name");
      take("=");
      vars.push([name.text.toUpperCase(), expression0()]);
    }
    if (!word("RETURN")) throw new DaxError("After the VARs comes RETURN");
    take();
    return { kind: "let", vars, body: expression() };
  };
  const expression0 = (): Node => (word("VAR") ? expression() : binary(0));
  const tree = expression();
  if (at < tokens.length) throw new DaxError(`“${tokens[at]?.text}” is one too many`);
  return tree;
}

/** Measures written as text: `Total = SUM(Sales[Amount])`, each starting at the left edge. */
export function readMeasures(text: string): {
  measures: Map<string, string>;
  problem: string | null;
} {
  const measures = new Map<string, string>();
  let name = "";
  for (const line of text.replace(/\r/g, "").split("\n")) {
    const head = /^([A-Za-z][A-Za-z0-9 %_.#-]*?)\s*:?=(?!=)\s*(.*)$/.exec(line);
    if (head && !/^(VAR|RETURN)\b/i.test(line)) {
      name = (head[1] ?? "").trim();
      measures.set(name.toLowerCase(), head[2] ?? "");
    } else if (name)
      measures.set(name.toLowerCase(), `${measures.get(name.toLowerCase()) ?? ""}\n${line}`);
    else if (line.trim() && !/^(--|\/\/)/.test(line.trim()))
      return {
        measures,
        problem: "Start with the measure's name: Total Sales = SUM(Sales[Amount])",
      };
  }
  return { measures, problem: null };
}

const TIME = new Set(["DATESYTD", "DATESMTD", "SAMEPERIODLASTYEAR", "DATEADD", "PREVIOUSMONTH"]);
/** The functions that give a table. */
const TABLES = new Set([
  ...TIME,
  "FILTER",
  "ALL",
  "ALLEXCEPT",
  "ALLSELECTED",
  "REMOVEFILTERS",
  "VALUES",
  "DISTINCT",
  "CALCULATETABLE",
  "RELATEDTABLE",
  "TOPN",
]);

/* --------------------------------------------------------------------------- Working out */

/** The rows of each table that are still in, as positions; a table that isn't there is unfiltered. */
type Context = {
  /** By `table[column]`: the values let through. */
  filters: ReadonlyMap<string, ReadonlySet<DaxCell>>;
  /** Whole tables cut down to some rows, by FILTER. */
  kept: readonly { table: string; rows: ReadonlySet<number> }[];
};
type RowAt = ReadonlyMap<string, number>;
type TableValue = { table: string; columns: string[]; rows: DaxCell[][]; from: number[] | null };
type Result = DaxCell | TableValue;

const isTable = (value: Result): value is TableValue => typeof value === "object" && value !== null;
const DAY = 86_400_000;
const isDay = (value: DaxCell): value is string =>
  typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value);
const shift = (day: string, years: number, months: number, days: number) => {
  const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
  const first = new Date(Date.UTC(y + years, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return new Date(first.getTime() + days * DAY).toISOString().slice(0, 10);
};

export type DaxRow = { keys: DaxCell[]; values: (DaxCell | { error: string })[] };

export function evaluate(
  model: DaxModel,
  text: string,
  visual: DaxVisual,
): { rows: DaxRow[]; total: DaxRow; problem: string | null } {
  const { measures, problem } = readMeasures(text);
  const parsed = new Map<string, Node>();
  const tables = new Map(
    Object.entries(model.tables).map(([name, table]) => [name.toLowerCase(), { name, ...table }]),
  );
  let steps = 0;

  const tableOf = (name: string) => {
    const found = tables.get(name.toLowerCase());
    if (!found) throw new DaxError(`There's no table called ${name}`);
    return found;
  };
  const columnOf = (table: string, column: string) => {
    const found = tableOf(table);
    const at = found.columns.findIndex((name) => name.toLowerCase() === column.toLowerCase());
    if (at < 0) throw new DaxError(`${found.name} has no column ${column}`);
    return { table: found, at };
  };
  const keyOf = (table: string, column: string) => {
    const { table: found, at } = columnOf(table, column);
    return `${found.name}[${found.columns[at]}]`;
  };

  /** The rows a context leaves in a table, filters on its one sides included. */
  const visible = (name: string, context: Context): number[] => {
    const table = tableOf(name);
    let rows = table.rows.map((_, i) => i);
    for (const { table: cut, rows: kept } of context.kept)
      if (cut === table.name) rows = rows.filter((i) => kept.has(i));
    table.columns.forEach((column, at) => {
      const allowed = context.filters.get(`${table.name}[${column}]`);
      if (allowed) rows = rows.filter((i) => allowed.has(table.rows[i]?.[at] ?? null));
    });
    for (const { from, to } of model.relations) {
      if (from[0] !== table.name) continue;
      const one = tableOf(to[0]);
      const seen = visible(to[0], context);
      if (seen.length === one.rows.length) continue;
      const key = columnOf(to[0], to[1]).at;
      const allowed = new Set(seen.map((i) => one.rows[i]?.[key] ?? null));
      const own = columnOf(from[0], from[1]).at;
      rows = rows.filter((i) => allowed.has(table.rows[i]?.[own] ?? null));
    }
    return rows;
  };
  const asTable = (name: string, context: Context): TableValue => {
    const table = tableOf(name);
    const from = visible(name, context);
    return {
      table: table.name,
      columns: table.columns.map((c) => `${table.name}[${c}]`),
      rows: from.map((i) => table.rows[i] ?? []),
      from,
    };
  };
  const distinct = (table: string, column: string, context: Context): TableValue => {
    const { table: found, at } = columnOf(table, column);
    const seen = [...new Set(visible(table, context).map((i) => found.rows[i]?.[at] ?? null))];
    return {
      table: found.name,
      columns: [keyOf(table, column)],
      rows: seen.map((value) => [value]),
      from: null,
    };
  };

  const number = (value: Result): number => {
    if (isTable(value)) throw new DaxError("A table can't be used as a number here");
    if (value === null) return 0;
    if (typeof value === "boolean") return value ? 1 : 0;
    const read = Number(value);
    if (typeof value === "string" && (!value.trim() || Number.isNaN(read)))
      throw new DaxError(`“${value}” isn't a number`);
    return read;
  };
  const compare = (a: DaxCell, b: DaxCell): number => {
    const x = a ?? (typeof b === "string" ? "" : 0);
    const y = b ?? (typeof x === "string" ? "" : 0);
    if (typeof x === "string" && typeof y === "string")
      return x.toLowerCase() < y.toLowerCase() ? -1 : x.toLowerCase() > y.toLowerCase() ? 1 : 0;
    if (typeof x !== typeof y && (typeof x === "string" || typeof y === "string"))
      throw new DaxError("Text and a number can't be compared");
    return Number(x) - Number(y);
  };

  type Env = {
    context: Context;
    row: RowAt;
    extra: ReadonlyMap<string, DaxCell>;
    vars: ReadonlyMap<string, Result>;
  };

  /** A row being looped over becomes a filter: what CALCULATE and a measure do first. */
  const transition = (env: Env): Context => {
    if (!env.row.size && !env.extra.size) return env.context;
    const filters = new Map(env.context.filters);
    for (const [name, at] of env.row) {
      const table = tableOf(name);
      table.columns.forEach((column, c) =>
        filters.set(`${table.name}[${column}]`, new Set([table.rows[at]?.[c] ?? null])),
      );
    }
    for (const [key, value] of env.extra) filters.set(key, new Set([value]));
    return { filters, kept: env.context.kept };
  };
  const inRow = (env: Env, table: TableValue, i: number): Env => {
    const from = table.from?.[i];
    if (from !== undefined) return { ...env, row: new Map([...env.row, [table.table, from]]) };
    const extra = new Map(env.extra);
    table.columns.forEach((key, c) => extra.set(key, table.rows[i]?.[c] ?? null));
    return { ...env, extra };
  };
  const need = (node: Node | undefined): Node => {
    if (!node) throw new DaxError("This function needs one more argument");
    return node;
  };
  const table = (node: Node | undefined, env: Env): TableValue => {
    const found = need(node);
    if (found.kind === "name" && !env.vars.has(found.name.toUpperCase()))
      return asTable(found.name, env.context);
    const value = run(found, env);
    if (!isTable(value)) throw new DaxError("This function needs a table");
    return value;
  };
  const scalar = (node: Node | undefined, env: Env): DaxCell => {
    const value = run(need(node), env);
    if (!isTable(value)) return value;
    if (value.rows.length === 1 && value.columns.length === 1) return value.rows[0]?.[0] ?? null;
    throw new DaxError("One value is needed here, not a table");
  };
  const column = (node: Node | undefined): { table: string; column: string } => {
    if (node?.kind !== "column")
      throw new DaxError("This function needs a column, such as Sales[Amount]");
    return node;
  };
  const cells = (node: Node | undefined, env: Env): DaxCell[] => {
    const wanted = column(node);
    const { table: found, at } = columnOf(wanted.table, wanted.column);
    return visible(wanted.table, env.context).map((i) => found.rows[i]?.[at] ?? null);
  };
  const over = (args: Node[], env: Env): DaxCell[] => {
    const rows = table(args[0], env);
    return rows.rows.map((_, i) => scalar(args[1], inRow(env, rows, i)));
  };
  const sum = (list: DaxCell[]) =>
    list.every((v) => v === null) ? null : list.reduce<number>((a, b) => a + number(b), 0);
  const solid = (list: DaxCell[]) => list.filter((v): v is Exclude<DaxCell, null> => v !== null);
  const least = (list: DaxCell[], sign: 1 | -1) =>
    solid(list).reduce<DaxCell>(
      (best, v) => (best === null || sign * compare(v, best) < 0 ? v : best),
      null,
    );
  const average = (list: DaxCell[]) => {
    const real = solid(list);
    return real.length ? number(sum(real)) / real.length : null;
  };

  /** The filters inside CALCULATE: each replaces what was on its columns, unless kept. */
  const applied = (args: Node[], env: Env): Context => {
    const base = transition(env);
    const outer: Env = { ...env, context: base };
    let filters = new Map(base.filters);
    let kept = [...base.kept];
    const removed = (node: Node | undefined) => {
      if (!node) {
        filters = new Map();
        kept = [];
      } else if (node.kind === "column") filters.delete(keyOf(node.table, node.column));
      else {
        const name = tableOf(node.kind === "name" || node.kind === "table" ? node.name : "").name;
        for (const key of [...filters.keys()]) if (key.startsWith(`${name}[`)) filters.delete(key);
        kept = kept.filter((cut) => cut.table !== name);
        // The whole of the many side means nothing is filtered on its one sides either.
        for (const { from, to } of model.relations)
          if (from[0] === name) removed({ kind: "table", name: to[0] });
      }
    };
    const clears = (node: Node) =>
      node.kind === "call" &&
      ["ALL", "REMOVEFILTERS", "ALLSELECTED", "ALLEXCEPT"].includes(node.name);
    for (const node of args.filter(clears)) {
      if (node.kind !== "call") continue;
      if (node.name === "ALLEXCEPT") {
        const keep = node.args.slice(1).map((arg) => keyOf(column(arg).table, column(arg).column));
        const saved = keep.flatMap((key) =>
          filters.has(key) ? [[key, filters.get(key) ?? new Set<DaxCell>()] as const] : [],
        );
        removed(node.args[0]);
        for (const [key, values] of saved) filters.set(key, values);
      } else if (!node.args.length) removed(undefined);
      else for (const arg of node.args) removed(arg);
    }
    for (const outside of args.filter((node) => !clears(node))) {
      const keeps = outside.kind === "call" && outside.name === "KEEPFILTERS";
      const node = keeps ? need(outside.args[0]) : outside;
      const put = (key: string, values: Set<DaxCell>) => {
        const now = keeps ? filters.get(key) : undefined;
        filters.set(key, now ? new Set([...values].filter((v) => now.has(v))) : values);
      };
      const columns = columnsIn(node);
      const makesTable =
        node.kind === "name" ||
        node.kind === "table" ||
        (node.kind === "call" && TABLES.has(node.name));
      if (makesTable) {
        const result = table(node, outer);
        // A time function also clears the rest of its date table, as in a marked date table.
        if (node.kind === "call" && TIME.has(node.name))
          for (const key of [...filters.keys()])
            if (key.startsWith(`${result.table}[`)) filters.delete(key);
        if (result.from) kept.push({ table: result.table, rows: new Set(result.from) });
        else
          result.columns.forEach((key, c) =>
            put(key, new Set(result.rows.map((row) => row[c] ?? null))),
          );
        continue;
      }
      const [first] = columns;
      if (
        !first ||
        columns.some((c) => keyOf(c.table, c.column) !== keyOf(first.table, first.column))
      )
        throw new DaxError("A condition in CALCULATE is about one column; use FILTER for more");
      const key = keyOf(first.table, first.column);
      const { table: found, at } = columnOf(first.table, first.column);
      const all = [...new Set(found.rows.map((row) => row[at] ?? null))];
      put(
        key,
        new Set(
          all.filter((v) =>
            Boolean(scalar(node, { ...outer, extra: new Map([...outer.extra, [key, v]]) })),
          ),
        ),
      );
    }
    return { filters, kept };
  };
  const columnsIn = (node: Node): { table: string; column: string }[] => {
    switch (node.kind) {
      case "column":
        return [node];
      case "binary":
        return [...columnsIn(node.left), ...columnsIn(node.right)];
      case "in":
        return columnsIn(node.left);
      case "not":
      case "minus":
        return columnsIn(node.of);
      case "call":
        return TABLES.has(node.name) || node.name === "CALCULATE"
          ? []
          : node.args.flatMap(columnsIn);
      default:
        return [];
    }
  };
  /** The days a context shows, in order, for the time functions. */
  const days = (node: Node | undefined, env: Env): string[] =>
    cells(node, env).filter(isDay).sort();
  const dayTable = (node: Node | undefined, wanted: (day: string) => boolean): TableValue => {
    const c = column(node);
    const { table: found, at } = columnOf(c.table, c.column);
    const all = [...new Set(found.rows.map((row) => row[at] ?? null))].filter(isDay).filter(wanted);
    return {
      table: found.name,
      columns: [keyOf(c.table, c.column)],
      rows: all.map((day) => [day]),
      from: null,
    };
  };
  const moved = (
    node: Node | undefined,
    env: Env,
    years: number,
    months: number,
    count: number,
  ): TableValue => {
    const target = new Set(days(node, env).map((day) => shift(day, years, months, count)));
    return dayTable(node, (day) => target.has(day));
  };
  const toDate = (node: Node | undefined, env: Env, unit: 4 | 7): TableValue => {
    const last = days(node, env).at(-1);
    return dayTable(
      node,
      (day) => Boolean(last) && day.slice(0, unit) === last?.slice(0, unit) && day <= (last ?? ""),
    );
  };
  /** Clears a date table's other columns, as marking it as a date table does. */
  const withDays = (
    measure: Node | undefined,
    node: Node | undefined,
    result: TableValue,
    env: Env,
  ): Result => {
    const context = transition(env);
    const name = tableOf(column(node).table).name;
    const filters = new Map([...context.filters].filter(([key]) => !key.startsWith(`${name}[`)));
    filters.set(result.columns[0] ?? "", new Set(result.rows.map((row) => row[0] ?? null)));
    return run(need(measure), {
      context: { filters, kept: context.kept.filter((cut) => cut.table !== name) },
      row: new Map(),
      extra: new Map(),
      vars: env.vars,
    });
  };

  const run = (node: Node, env: Env): Result => {
    steps += 1;
    if (steps > 600_000) throw new DaxError("This measure takes too long to work out");
    switch (node.kind) {
      case "value":
        return node.value;
      case "table":
        return asTable(node.name, env.context);
      case "name": {
        const value = env.vars.get(node.name.toUpperCase());
        if (value !== undefined) return value;
        if (tables.has(node.name.toLowerCase())) return asTable(node.name, env.context);
        throw new DaxError(`“${node.name}” isn't a table or a VAR here`);
      }
      case "measure": {
        const name = node.name.toLowerCase();
        const source = measures.get(name);
        if (source === undefined) {
          const inExtra = [...env.extra.keys()].find((key) => key.toLowerCase() === name);
          if (inExtra) return env.extra.get(inExtra) ?? null;
          throw new DaxError(`There's no measure called [${node.name}]`);
        }
        const tree = parsed.get(name) ?? parse(source);
        parsed.set(name, tree);
        return run(tree, {
          context: transition(env),
          row: new Map(),
          extra: new Map(),
          vars: new Map(),
        });
      }
      case "column": {
        const { table: found, at } = columnOf(node.table, node.column);
        const extra = env.extra.get(`${found.name}[${found.columns[at]}]`);
        if (extra !== undefined) return extra;
        const row = env.row.get(found.name);
        if (row === undefined)
          throw new DaxError(
            `${found.name}[${found.columns[at]}] is a whole column here: wrap it, as in SUM(${found.name}[${found.columns[at]}])`,
          );
        return found.rows[row]?.[at] ?? null;
      }
      case "not":
        return !scalar(node.of, env);
      case "minus":
        return -number(scalar(node.of, env));
      case "in": {
        const value = scalar(node.left, env);
        return node.list.some((item) => compare(value, scalar(item, env)) === 0);
      }
      case "let": {
        const vars = new Map(env.vars);
        for (const [name, value] of node.vars) vars.set(name, run(value, { ...env, vars }));
        return run(node.body, { ...env, vars });
      }
      case "binary": {
        const { op } = node;
        if (op === "&&") return Boolean(scalar(node.left, env)) && Boolean(scalar(node.right, env));
        if (op === "||") return Boolean(scalar(node.left, env)) || Boolean(scalar(node.right, env));
        const [a, b] = [scalar(node.left, env), scalar(node.right, env)];
        if (op === "&") return `${a ?? ""}${b ?? ""}`;
        if (op === "=") return compare(a, b) === 0;
        if (op === "<>") return compare(a, b) !== 0;
        if (op === "<") return compare(a, b) < 0;
        if (op === ">") return compare(a, b) > 0;
        if (op === "<=") return compare(a, b) <= 0;
        if (op === ">=") return compare(a, b) >= 0;
        // Days are added to a date, and two dates are so many days apart.
        if ((op === "+" || op === "-") && isDay(a)) {
          const day = Date.parse(a) / DAY;
          if (isDay(b) && op === "-") return day - Date.parse(b) / DAY;
          const moved = op === "+" ? day + number(b) : day - number(b);
          return new Date(moved * DAY).toISOString().slice(0, 10);
        }
        // Blank plus blank stays blank; blank times anything is blank, as in Power BI.
        if (op === "+" || op === "-")
          return a === null && b === null
            ? null
            : op === "+"
              ? number(a) + number(b)
              : number(a) - number(b);
        if (a === null || (op === "*" && b === null)) return null;
        if (op === "*") return number(a) * number(b);
        if (op === "^") return number(a) ** number(b);
        if (number(b) === 0)
          throw new DaxError("Divided by zero: use DIVIDE, which gives a blank instead");
        return number(a) / number(b);
      }
      case "call":
        return call(node.name, node.args, env);
    }
  };

  const call = (name: string, args: Node[], env: Env): Result => {
    const [first, second, third] = args;
    switch (name) {
      case "SUM":
        return sum(cells(first, env));
      case "AVERAGE":
        return average(cells(first, env));
      case "MIN":
      case "MAX": {
        const sign = name === "MIN" ? 1 : -1;
        return second
          ? least([scalar(first, env), scalar(second, env)], sign)
          : least(cells(first, env), sign);
      }
      case "COUNT":
      case "COUNTA":
        return solid(cells(first, env)).length || null;
      case "COUNTBLANK":
        return cells(first, env).filter((v) => v === null).length || null;
      case "DISTINCTCOUNT":
        return new Set(cells(first, env)).size || null;
      case "COUNTROWS":
        return table(first, env).rows.length || null;
      case "SUMX":
        return sum(over(args, env));
      case "AVERAGEX":
        return average(over(args, env));
      case "MINX":
        return least(over(args, env), 1);
      case "MAXX":
        return least(over(args, env), -1);
      case "COUNTX":
        return solid(over(args, env)).length || null;
      case "FILTER": {
        const rows = table(first, env);
        const keep = rows.rows.map((_, i) => Boolean(scalar(second, inRow(env, rows, i))));
        return {
          ...rows,
          rows: rows.rows.filter((_, i) => keep[i]),
          from: rows.from?.filter((_, i) => keep[i]) ?? null,
        };
      }
      case "ALL":
      case "REMOVEFILTERS":
      case "ALLSELECTED": {
        const open: Context = { filters: new Map(), kept: [] };
        if (first?.kind === "column") return distinct(first.table, first.column, open);
        return table(first, { ...env, context: open });
      }
      case "ALLEXCEPT": {
        const keep = args.slice(1).map((arg) => keyOf(column(arg).table, column(arg).column));
        const filters = new Map([...env.context.filters].filter(([key]) => keep.includes(key)));
        return table(first, { ...env, context: { filters, kept: [] } });
      }
      case "VALUES":
      case "DISTINCT":
        if (first?.kind === "column") return distinct(first.table, first.column, env.context);
        return table(first, env);
      case "CALCULATE":
        return run(need(first), {
          context: applied(args.slice(1), env),
          row: new Map(),
          extra: new Map(),
          vars: env.vars,
        });
      case "CALCULATETABLE":
        return table(first, {
          context: applied(args.slice(1), env),
          row: new Map(),
          extra: new Map(),
          vars: env.vars,
        });
      case "RELATED": {
        const c = column(first);
        const { table: found, at } = columnOf(c.table, c.column);
        for (const [from, i] of env.row)
          for (const relation of model.relations)
            if (relation.from[0] === from && relation.to[0] === found.name) {
              const key = tableOf(from).rows[i]?.[columnOf(from, relation.from[1]).at] ?? null;
              const own = columnOf(found.name, relation.to[1]).at;
              return found.rows.find((row) => row[own] === key)?.[at] ?? null;
            }
        throw new DaxError(
          "RELATED works row by row on the many side, as in SUMX(Sales, … RELATED(…))",
        );
      }
      case "RELATEDTABLE":
        return table(first, { ...env, context: transition(env) });
      case "DIVIDE": {
        const [a, b] = [scalar(first, env), scalar(second, env)];
        if (b === null || number(b) === 0) return third ? scalar(third, env) : null;
        return a === null ? null : number(a) / number(b);
      }
      case "IF":
        return scalar(first, env) ? run(need(second), env) : third ? run(third, env) : null;
      case "SWITCH": {
        const what = scalar(first, env);
        let i = 1;
        for (; i + 1 < args.length; i += 2) {
          const test = scalar(args[i], env);
          if (
            what === test ||
            (typeof what !== "boolean" &&
              what !== null &&
              test !== null &&
              compare(what, test) === 0)
          )
            return run(need(args[i + 1]), env);
        }
        return i < args.length ? run(need(args[i]), env) : null;
      }
      case "AND":
        return Boolean(scalar(first, env)) && Boolean(scalar(second, env));
      case "OR":
        return Boolean(scalar(first, env)) || Boolean(scalar(second, env));
      case "NOT":
        return !scalar(first, env);
      case "TRUE":
      case "FALSE":
        return name === "TRUE";
      case "BLANK":
        return null;
      case "ISBLANK":
        return scalar(first, env) === null;
      case "COALESCE":
        return args.map((arg) => scalar(arg, env)).find((v) => v !== null) ?? null;
      case "HASONEVALUE":
        return new Set(cells(first, env)).size === 1;
      case "SELECTEDVALUE": {
        const seen = [...new Set(cells(first, env))];
        return seen.length === 1 ? (seen[0] ?? null) : second ? scalar(second, env) : null;
      }
      case "ROUND": {
        const f = 10 ** number(scalar(second, env));
        const v = scalar(first, env);
        return v === null
          ? null
          : (Math.sign(number(v)) * Math.round(Math.abs(number(v)) * f + 1e-9)) / f;
      }
      case "ABS":
        return Math.abs(number(scalar(first, env)));
      case "INT":
        return Math.floor(number(scalar(first, env)));
      case "YEAR":
      case "MONTH":
      case "DAY": {
        const day = scalar(first, env);
        if (!isDay(day)) return null;
        return Number(day.split("-")[name === "YEAR" ? 0 : name === "MONTH" ? 1 : 2]);
      }
      case "CONCATENATE":
        return `${scalar(first, env) ?? ""}${scalar(second, env) ?? ""}`;
      case "CONCATENATEX": {
        const between = third ? String(scalar(third, env) ?? "") : "";
        return over(args.slice(0, 2), env)
          .map((v) => String(v ?? ""))
          .join(between);
      }
      case "TOPN": {
        const n = number(scalar(first, env));
        const rows = table(second, env);
        const up = args[3]?.kind === "name" && args[3].name.toUpperCase() === "ASC";
        const scored = rows.rows.map((_, i) => ({
          i,
          by: number(scalar(third, inRow(env, rows, i))),
        }));
        const cut = [...scored].sort((a, b) => (up ? a.by - b.by : b.by - a.by))[
          Math.min(n, scored.length) - 1
        ]?.by;
        const keep = new Set(
          scored
            .filter(({ by }) => cut !== undefined && (up ? by <= cut : by >= cut))
            .map(({ i }) => i),
        );
        return {
          ...rows,
          rows: rows.rows.filter((_, i) => keep.has(i)),
          from: rows.from?.filter((_, i) => keep.has(i)) ?? null,
        };
      }
      case "RANKX": {
        const rows = table(first, env);
        const all = rows.rows.map((_, i) => number(scalar(second, inRow(env, rows, i))));
        const mine = number(scalar(third && !(third.kind === "name") ? third : second, env));
        const order = args[3];
        const up = order?.kind === "name" && order.name.toUpperCase() === "ASC";
        const dense = args[4]?.kind === "name" && args[4].name.toUpperCase() === "DENSE";
        const ahead = all.filter((v) => (up ? v < mine : v > mine));
        return 1 + (dense ? new Set(ahead).size : ahead.length);
      }
      case "DATESYTD":
        return toDate(first, env, 4);
      case "DATESMTD":
        return toDate(first, env, 7);
      case "SAMEPERIODLASTYEAR":
        return moved(first, env, -1, 0, 0);
      case "DATEADD": {
        const n = number(scalar(second, env));
        const unit = third?.kind === "name" ? third.name.toUpperCase() : "";
        if (unit === "DAY") return moved(first, env, 0, 0, n);
        // A whole month moves to a whole month, even when the two have different lengths.
        const months = unit === "YEAR" ? 12 * n : unit === "QUARTER" ? 3 * n : n;
        const target = new Set(
          days(first, env).map((day) => shift(`${day.slice(0, 7)}-01`, 0, months, 0).slice(0, 7)),
        );
        return dayTable(first, (day) => target.has(day.slice(0, 7)));
      }
      case "PREVIOUSMONTH": {
        const from = days(first, env)[0];
        const month = from ? shift(`${from.slice(0, 7)}-01`, 0, -1, 0).slice(0, 7) : "";
        return dayTable(first, (day) => day.startsWith(month) && Boolean(month));
      }
      case "TOTALYTD":
        return withDays(first, second, toDate(second, env, 4), env);
      case "TOTALMTD":
        return withDays(first, second, toDate(second, env, 7), env);
      default:
        throw new DaxError(`There's no function called ${name} here`);
    }
  };

  const show = (context: Context, keys: DaxCell[]): DaxRow => ({
    keys,
    values: visual.measures.map((name) => {
      try {
        const value = run(
          { kind: "measure", name },
          { context, row: new Map(), extra: new Map(), vars: new Map() },
        );
        return isTable(value) ? { error: "A measure gives one value, not a table" } : value;
      } catch (error) {
        return { error: error instanceof Error ? error.message : "This measure can't be read" };
      }
    }),
  });
  const everything: Context = { filters: new Map(), kept: [] };
  let combos: DaxCell[][] = [[]];
  for (const [name, of] of visual.by) {
    const { table: found, at } = columnOf(name, of);
    const values = [...new Set(found.rows.map((row) => row[at] ?? null))].sort((a, b) =>
      compare(a, b),
    );
    combos = combos.flatMap((combo) => values.map((value) => [...combo, value]));
  }
  const rows = visual.by.length
    ? combos
        .map((keys) => {
          const filters = new Map(
            keys.map((value, i) => [keyOf(...(visual.by[i] ?? ["", ""])), new Set([value])]),
          );
          return show({ filters, kept: [] }, keys);
        })
        // A row where every measure is blank isn't drawn, as in a report.
        .filter((row) => row.values.some((value) => value !== null))
    : [];
  return { rows, total: show(everything, []), problem };
}
