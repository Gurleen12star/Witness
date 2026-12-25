/**
 * A small spreadsheet: Excel's formulas on a grid of cells, worked out the way Excel does. It runs
 * the same in the browser (Run) and on the server (Submit), so both give the same verdict.
 *
 * It covers what analysts use: arithmetic, conditions, lookups, text, dates, statistics and the
 * array functions that spill. Dates are Excel's serial numbers, counted from 1 January 1900.
 */

export type SheetError = { error: string };
export type Scalar = number | string | boolean | null | SheetError;
type Grid = Scalar[][];
type Value = Scalar | Grid;

export const isSheetError = (value: unknown): value is SheetError =>
  typeof value === "object" && value !== null && "error" in value;
const err = (error: string): SheetError => ({ error });
const isGrid = (value: Value): value is Grid => Array.isArray(value);

/* ---------------------------------------------------------------------------- Addresses */

export function columnName(index: number): string {
  let name = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26))
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}
const columnIndex = (name: string) =>
  [...name.toUpperCase()].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;

export type Address = { row: number; col: number };
export function readAddress(text: string): Address | null {
  const found = /^\$?([A-Za-z]{1,2})\$?([1-9]\d{0,3})$/.exec(text.trim());
  return found ? { col: columnIndex(found[1] ?? ""), row: Number(found[2]) - 1 } : null;
}
export const addressOf = ({ row, col }: Address) => `${columnName(col)}${row + 1}`;

/* ------------------------------------------------------------------------------- Parsing */

type Ref = Address & { fixedRow: boolean; fixedCol: boolean };
type Node =
  | { kind: "value"; value: Scalar }
  | { kind: "ref"; ref: Ref }
  | { kind: "range"; from: Ref; to: Ref }
  | { kind: "name"; name: string }
  | { kind: "call"; name: string; args: (Node | null)[] }
  | { kind: "unary"; op: "-" | "+" | "%"; of: Node }
  | { kind: "binary"; op: string; left: Node; right: Node };

type Token = { kind: "number" | "text" | "ref" | "word" | "op"; text: string };
class FormulaError extends Error {}

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  const rules: [RegExp, Token["kind"] | null][] = [
    [/^\s+/, null],
    [/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/, "number"],
    [/^"(?:[^"]|"")*"/, "text"],
    [/^\$?[A-Za-z]{1,2}\$?[1-9]\d{0,3}(?![A-Za-z0-9_.(])/, "ref"],
    [/^[A-Za-z_][A-Za-z0-9_.]*/, "word"],
    [/^(?:<>|<=|>=|[-+*/^&=<>%(),:;])/, "op"],
  ];
  let rest = source;
  while (rest) {
    const rule = rules.find(([pattern]) => pattern.test(rest));
    if (!rule) throw new FormulaError(`“${rest[0]}” doesn't belong in a formula`);
    const text = rule[0].exec(rest)?.[0] ?? "";
    if (rule[1]) tokens.push({ kind: rule[1], text });
    rest = rest.slice(text.length);
  }
  return tokens;
}

const LEVELS = [["=", "<>", "<", ">", "<=", ">="], ["&"], ["+", "-"], ["*", "/"], ["^"]];

function parse(source: string): Node {
  const tokens = tokenize(source);
  let at = 0;
  const peek = () => tokens[at];
  const take = (text?: string) => {
    const token = tokens[at];
    if (!token || (text && token.text !== text))
      throw new FormulaError(
        text
          ? `A “${text}” is missing${token ? ` before “${token.text}”` : " at the end"}`
          : "The formula stops too early",
      );
    at += 1;
    return token;
  };
  const refOf = (text: string): Ref => {
    const address = readAddress(text) ?? { row: 0, col: 0 };
    return { ...address, fixedCol: text.startsWith("$"), fixedRow: /[A-Za-z]\$/.test(text) };
  };
  const atom = (): Node => {
    const token = take();
    if (token.kind === "number") return { kind: "value", value: Number(token.text) };
    if (token.kind === "text")
      return { kind: "value", value: token.text.slice(1, -1).replaceAll('""', '"') };
    if (token.kind === "ref") {
      const from = refOf(token.text);
      if (peek()?.text !== ":") return { kind: "ref", ref: from };
      take(":");
      const to = take();
      if (to.kind !== "ref") throw new FormulaError(`“${to.text}” isn't a cell`);
      return { kind: "range", from, to: refOf(to.text) };
    }
    if (token.kind === "word") {
      const name = token.text.toUpperCase();
      if (peek()?.text !== "(") {
        if (name === "TRUE" || name === "FALSE") return { kind: "value", value: name === "TRUE" };
        return { kind: "name", name };
      }
      take("(");
      const args: (Node | null)[] = [];
      while (peek() && peek()?.text !== ")") {
        if (peek()?.text === "," || peek()?.text === ";") args.push(null);
        else args.push(expression(0));
        if (!peek() || peek()?.text === ")") break;
        if (peek()?.text !== "," && peek()?.text !== ";")
          throw new FormulaError(`A comma is missing before “${peek()?.text ?? "the end"}”`);
        take();
        if (peek()?.text === ")") args.push(null);
      }
      take(")");
      return { kind: "call", name: name.replace(/^_XLFN\./, ""), args };
    }
    if (token.text === "(") {
      const inside = expression(0);
      take(")");
      return inside;
    }
    if (token.text === "-" || token.text === "+")
      // Excel's minus binds tighter than ^: =-2^2 is 4.
      return { kind: "unary", op: token.text, of: postfix() };
    throw new FormulaError(`“${token.text}” can't stand here`);
  };
  const postfix = (): Node => {
    let node = atom();
    while (peek()?.text === "%") {
      take();
      node = { kind: "unary", op: "%", of: node };
    }
    return node;
  };
  const expression = (level: number): Node => {
    const ops = LEVELS[level];
    if (!ops) return postfix();
    let left = expression(level + 1);
    for (
      let token = peek();
      token && token.kind === "op" && ops.includes(token.text);
      token = peek()
    ) {
      take();
      left = { kind: "binary", op: token.text, left, right: expression(level + 1) };
    }
    return left;
  };
  const tree = expression(0);
  if (at < tokens.length) throw new FormulaError(`“${tokens[at]?.text}” is one too many`);
  return tree;
}

/* --------------------------------------------------------------------------------- Dates */

const DAY = 86_400_000;
const EPOCH = Date.UTC(1899, 11, 30);
export const serialOf = (year: number, month: number, day: number) =>
  Math.round((Date.UTC(year, month - 1, day) - EPOCH) / DAY);
const dateOf = (serial: number) => new Date(EPOCH + Math.floor(serial) * DAY);
const MONTHS =
  "January February March April May June July August September October November December".split(
    " ",
  );
const DAYS = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");

/** `2026-04-01` or `1-Apr-2026` typed into a cell is a date, as in Excel. */
function readDate(text: string): number | null {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (iso) return serialOf(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const named = /^(\d{1,2})[- ]([A-Za-z]{3,9})[- ](\d{4})$/.exec(text);
  const month = named
    ? MONTHS.findIndex(
        (name) => name.slice(0, 3).toLowerCase() === (named[2] ?? "").slice(0, 3).toLowerCase(),
      )
    : -1;
  return named && month >= 0 ? serialOf(Number(named[3]), month + 1, Number(named[1])) : null;
}

function addMonths(serial: number, months: number): Date {
  const date = dateOf(serial);
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
  const last = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(date.getUTCDate(), last));
  return target;
}
const serialFrom = (date: Date) => Math.round((date.getTime() - EPOCH) / DAY);

/** The number formats people meet: `0`, `0.00`, `#,##0`, `0%`, and dates such as `mmm yyyy`. */
export function formatNumber(value: number, format: string): string {
  if (/[dmy]/i.test(format) && !/[0#]/.test(format)) {
    const date = dateOf(value);
    const month = MONTHS[date.getUTCMonth()] ?? "";
    const day = DAYS[date.getUTCDay()] ?? "";
    return format.replace(/d{1,4}|m{1,4}|y{2,4}/gi, (part) => {
      const n = part.length;
      if (/d/i.test(part))
        return n === 4
          ? day
          : n === 3
            ? day.slice(0, 3)
            : String(date.getUTCDate()).padStart(n, "0");
      if (/m/i.test(part))
        return n === 4
          ? month
          : n === 3
            ? month.slice(0, 3)
            : String(date.getUTCMonth() + 1).padStart(n, "0");
      return n === 2 ? String(date.getUTCFullYear()).slice(2) : String(date.getUTCFullYear());
    });
  }
  const found = /[0#][0#,]*(?:\.(0+))?/.exec(format);
  if (!found) return format;
  const percent = format.includes("%");
  const places = found[1]?.length ?? 0;
  const scaled = roundTo(percent ? value * 100 : value, places);
  let text = Math.abs(scaled).toFixed(places);
  const width = (found[0].split(".")[0] ?? "").replace(/[^0]/g, "").length;
  text = text.replace(/^\d+/, (whole) => whole.padStart(width, "0"));
  if (found[0].includes(","))
    text = text
      .replace(/\B(?=(\d{3})+(?!\d))/, (m) => m)
      .replace(/^\d+/, (whole) => whole.replace(/\B(?=(\d{3})+$)/g, ","));
  return (
    (scaled < 0 ? "-" : "") +
    format.slice(0, found.index) +
    text +
    format.slice(found.index + found[0].length)
  );
}

/* ------------------------------------------------------------------------------- Helpers */

/** Halves go away from zero, and 1.005 rounds to 1.01, as Excel shows it. */
function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  const moved = Math.abs(value) * factor;
  return (Math.sign(value) * Math.round(moved + moved * 1e-12)) / factor;
}

const flat = (value: Value): Scalar[] => (isGrid(value) ? value.flat() : [value]);
const one = (value: Value | undefined): Scalar =>
  value === undefined ? null : isGrid(value) ? (value[0]?.[0] ?? null) : value;

class Stop extends Error {
  constructor(readonly found: SheetError) {
    super(found.error);
  }
}
function num(value: Value | undefined): number {
  const v = one(value);
  if (isSheetError(v)) throw new Stop(v);
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (v === null || v === "") {
    if (v === null) return 0;
    throw new Stop(err("#VALUE!"));
  }
  const read = Number(v.replace(/,/g, ""));
  if (Number.isFinite(read) && v.trim()) return read;
  const date = readDate(v.trim());
  if (date !== null) return date;
  throw new Stop(err("#VALUE!"));
}
function str(value: Value | undefined): string {
  const v = one(value);
  if (isSheetError(v)) throw new Stop(v);
  if (v === null) return "";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  return typeof v === "number" ? String(Number(v.toPrecision(15))) : v;
}
function bool(value: Value | undefined): boolean {
  const v = one(value);
  if (isSheetError(v)) throw new Stop(v);
  if (typeof v === "string") {
    if (/^(true|false)$/i.test(v)) return /^true$/i.test(v);
    throw new Stop(err("#VALUE!"));
  }
  return Boolean(v);
}
/** The numbers of a range; text and blanks in cells don't count, an error stops the sum. */
function numbers(values: Value[]): number[] {
  const out: number[] = [];
  for (const value of values) {
    if (!isGrid(value)) {
      out.push(num(value));
      continue;
    }
    for (const cell of value.flat()) {
      if (isSheetError(cell)) throw new Stop(cell);
      if (typeof cell === "number") out.push(cell);
    }
  }
  return out;
}

const rank = (v: Scalar) => (typeof v === "number" ? 0 : typeof v === "string" ? 1 : 2);
function compare(a: Scalar, b: Scalar): number {
  const left = a === null ? (typeof b === "string" ? "" : typeof b === "boolean" ? false : 0) : a;
  const right =
    b === null ? (typeof left === "string" ? "" : typeof left === "boolean" ? false : 0) : b;
  if (isSheetError(left)) throw new Stop(left);
  if (isSheetError(right)) throw new Stop(right);
  if (rank(left) !== rank(right)) return rank(left) - rank(right);
  if (typeof left === "string" && typeof right === "string") {
    const [x, y] = [left.toLowerCase(), right.toLowerCase()];
    return x < y ? -1 : x > y ? 1 : 0;
  }
  const gap = Number(left) - Number(right);
  return Math.abs(gap) < 1e-11 ? 0 : gap;
}

const wildcard = (text: string) =>
  new RegExp(
    `^${text
      .replace(/[.+^${}()|[\]\\]/g, "\\$&")
      .replace(/~\*/g, "\\*")
      .replace(/~\?/g, "\\?")
      .replace(/(?<!\\)\*/g, ".*")
      .replace(/(?<!\\)\?/g, ".")}$`,
    "is",
  );

/** A condition such as `">=50"`, `"North*"` or a plain value, as SUMIFS and its family read it. */
function criterion(value: Value | undefined): (cell: Scalar) => boolean {
  const v = one(value);
  if (isSheetError(v)) throw new Stop(v);
  if (typeof v !== "string") return (cell) => (v === null ? cell === 0 : cell === v);
  const found = /^(<>|<=|>=|=|<|>)?(.*)$/s.exec(v);
  const op = found?.[1] ?? "";
  const rest = found?.[2] ?? "";
  const asNumber =
    rest.trim() && Number.isFinite(Number(rest)) ? Number(rest) : readDate(rest.trim());
  if (asNumber !== null) {
    if (op === "<>") return (cell) => cell !== asNumber;
    if (op === "" || op === "=") return (cell) => cell === asNumber;
    return (cell) => {
      if (typeof cell !== "number") return false;
      return op === "<"
        ? cell < asNumber
        : op === ">"
          ? cell > asNumber
          : op === "<="
            ? cell <= asNumber
            : cell >= asNumber;
    };
  }
  if (op === "<>") {
    if (!rest) return (cell) => cell !== null && cell !== "";
    const pattern = wildcard(rest);
    return (cell) => !(typeof cell === "string" && pattern.test(cell));
  }
  if (op === "" || op === "=") {
    if (!rest) return (cell) => cell === null || cell === "";
    const pattern = wildcard(rest);
    return (cell) => typeof cell === "string" && pattern.test(cell);
  }
  return (cell) => {
    if (typeof cell !== "string") return false;
    const c = compare(cell, rest);
    return op === "<" ? c < 0 : op === ">" ? c > 0 : op === "<=" ? c <= 0 : c >= 0;
  };
}

const grid = (value: Value | undefined): Grid =>
  value === undefined ? [[null]] : isGrid(value) ? value : [[value]];

/** The positions where every (range, condition) pair holds. */
function matching(pairs: Value[]): number[] {
  const tests: [Scalar[], (cell: Scalar) => boolean][] = [];
  for (let i = 0; i < pairs.length; i += 2)
    tests.push([flat(pairs[i] ?? null), criterion(pairs[i + 1])]);
  const size = tests[0]?.[0].length ?? 0;
  if (tests.some(([cells]) => cells.length !== size)) throw new Stop(err("#VALUE!"));
  return Array.from({ length: size }, (_, i) => i).filter((i) =>
    tests.every(([cells, test]) => test(cells[i] ?? null)),
  );
}
const picked = (range: Value | undefined, at: number[]) => {
  const cells = flat(range ?? null);
  return at.map((i) => cells[i]).filter((cell): cell is number => typeof cell === "number");
};
const total = (list: number[]) => list.reduce((sum, n) => sum + n, 0);
const mean = (list: number[]) => {
  if (!list.length) throw new Stop(err("#DIV/0!"));
  return total(list) / list.length;
};
function variance(list: number[], sample: boolean): number {
  const n = list.length - (sample ? 1 : 0);
  if (n <= 0) throw new Stop(err("#DIV/0!"));
  const m = mean(list);
  return total(list.map((x) => (x - m) ** 2)) / n;
}
function percentile(list: number[], k: number): number {
  const sorted = [...list].sort((a, b) => a - b);
  if (!sorted.length || k < 0 || k > 1) throw new Stop(err("#NUM!"));
  const at = (sorted.length - 1) * k;
  const low = Math.floor(at);
  const a = sorted[low] ?? 0;
  return a + ((sorted[low + 1] ?? a) - a) * (at - low);
}
/** Two ranges as pairs of numbers, for lines and correlations. */
function paired(a: Value | undefined, b: Value | undefined): [number, number][] {
  const [x, y] = [flat(a ?? null), flat(b ?? null)];
  if (x.length !== y.length) throw new Stop(err("#N/A"));
  return x.flatMap((v, i) => {
    const w = y[i];
    return typeof v === "number" && typeof w === "number" ? [[v, w] as [number, number]] : [];
  });
}
/** Slope and intercept of the line through (x, y). */
function line(pairs: [number, number][]): { slope: number; start: number } {
  const [mx, my] = [mean(pairs.map(([x]) => x)), mean(pairs.map(([, y]) => y))];
  const spread = total(pairs.map(([x]) => (x - mx) ** 2));
  if (!spread) throw new Stop(err("#DIV/0!"));
  const slope = total(pairs.map(([x, y]) => (x - mx) * (y - my))) / spread;
  return { slope, start: my - slope * mx };
}
const sameCell = (a: Scalar, b: Scalar) =>
  !isSheetError(a) && !isSheetError(b) && rank(a) === rank(b) && a !== null && compare(a, b) === 0;

/** Where a value sits in a list: exact, or the last one not above it in a sorted list. */
function position(value: Scalar, list: Scalar[], approximate: boolean): number {
  if (isSheetError(value)) throw new Stop(value);
  if (!approximate) {
    const pattern = typeof value === "string" && /[*?]/.test(value) ? wildcard(value) : null;
    return list.findIndex((cell) =>
      pattern ? typeof cell === "string" && pattern.test(cell) : sameCell(cell, value),
    );
  }
  let found = -1;
  list.forEach((cell, i) => {
    if (
      cell !== null &&
      !isSheetError(cell) &&
      rank(cell) === rank(value) &&
      compare(cell, value) <= 0
    )
      found = i;
  });
  return found;
}
const missing = () => new Stop(err("#N/A"));

/* ----------------------------------------------------------------------------- Functions */

/** A range as a condition asks once for each of its cells, and gives as many answers. */
function eachCriterion(fn: Fn, from: number): Fn {
  return (args, raw) => {
    const many = args.find(
      (arg, i): arg is Grid => i >= from && (i - from) % 2 === 1 && isGrid(arg),
    );
    if (!many) return fn(args, raw);
    return many.map((row, r) =>
      row.map((_, c) =>
        one(
          fn(
            args.map((arg, i) =>
              i >= from && (i - from) % 2 === 1 && isGrid(arg) ? (arg[r]?.[c] ?? null) : arg,
            ),
            raw,
          ),
        ),
      ),
    );
  };
}

type Fn = (args: Value[], raw: (Node | null)[]) => Value;
const FUNCTIONS: Record<string, Fn> = {
  SUM: (a) => total(numbers(a)),
  PRODUCT: (a) => numbers(a).reduce((x, y) => x * y, 1),
  AVERAGE: (a) => mean(numbers(a)),
  MIN: (a) => Math.min(...(numbers(a).length ? numbers(a) : [0])),
  MAX: (a) => Math.max(...(numbers(a).length ? numbers(a) : [0])),
  COUNT: (a) => a.flatMap(flat).filter((v) => typeof v === "number").length,
  COUNTA: (a) => a.flatMap(flat).filter((v) => v !== null).length,
  COUNTBLANK: (a) => a.flatMap(flat).filter((v) => v === null || v === "").length,
  MEDIAN: (a) => percentile(numbers(a), 0.5),
  "MODE.SNGL": (a) => {
    const list = numbers(a);
    const counts = new Map<number, number>();
    for (const n of list) counts.set(n, (counts.get(n) ?? 0) + 1);
    const most = Math.max(0, ...counts.values());
    if (most < 2) throw missing();
    return list.find((n) => counts.get(n) === most) ?? 0;
  },
  "STDEV.S": (a) => Math.sqrt(variance(numbers(a), true)),
  "STDEV.P": (a) => Math.sqrt(variance(numbers(a), false)),
  "VAR.S": (a) => variance(numbers(a), true),
  "VAR.P": (a) => variance(numbers(a), false),
  "PERCENTILE.INC": ([a, k]) => percentile(numbers([a ?? null]), num(k)),
  "QUARTILE.INC": ([a, q]) => percentile(numbers([a ?? null]), num(q) / 4),
  LARGE: ([a, k]) =>
    nth(
      numbers([a ?? null]).sort((x, y) => y - x),
      num(k),
    ),
  SMALL: ([a, k]) =>
    nth(
      numbers([a ?? null]).sort((x, y) => x - y),
      num(k),
    ),
  "RANK.EQ": ([v, a, up]) => {
    const [value, list] = [num(v), numbers([a ?? null])];
    if (!list.includes(value)) throw missing();
    return 1 + list.filter((n) => (up !== undefined && num(up) ? n < value : n > value)).length;
  },
  CORREL: ([a, b]) => {
    const pairs = paired(a, b);
    const [sx, sy] = [
      variance(
        pairs.map(([x]) => x),
        false,
      ),
      variance(
        pairs.map(([, y]) => y),
        false,
      ),
    ];
    if (!sx || !sy) throw new Stop(err("#DIV/0!"));
    return (line(pairs).slope * Math.sqrt(sx)) / Math.sqrt(sy);
  },
  SLOPE: ([y, x]) => line(paired(x, y)).slope,
  INTERCEPT: ([y, x]) => line(paired(x, y)).start,
  RSQ: ([y, x]) => num(FUNCTIONS["CORREL"]?.([x ?? null, y ?? null], []) ?? null) ** 2,
  "FORECAST.LINEAR": ([at, y, x]) => {
    const { slope, start } = line(paired(x, y));
    return start + slope * num(at);
  },
  ROUND: ([v, p]) => roundTo(num(v), num(p)),
  ROUNDUP: ([v, p]) => {
    const f = 10 ** num(p);
    return (Math.sign(num(v)) * Math.ceil(Math.abs(num(v)) * f - 1e-9)) / f;
  },
  ROUNDDOWN: ([v, p]) => {
    const f = 10 ** num(p);
    return (Math.sign(num(v)) * Math.floor(Math.abs(num(v)) * f + 1e-9)) / f;
  },
  CEILING: ([v, s]) => Math.ceil(num(v) / num(s) - 1e-9) * num(s),
  FLOOR: ([v, s]) => Math.floor(num(v) / num(s) + 1e-9) * num(s),
  INT: ([v]) => Math.floor(num(v)),
  ABS: ([v]) => Math.abs(num(v)),
  SIGN: ([v]) => Math.sign(num(v)),
  SQRT: ([v]) => {
    if (num(v) < 0) throw new Stop(err("#NUM!"));
    return Math.sqrt(num(v));
  },
  POWER: ([v, p]) => num(v) ** num(p),
  EXP: ([v]) => Math.exp(num(v)),
  LN: ([v]) => Math.log(num(v)),
  LOG: ([v, b]) => Math.log(num(v)) / Math.log(b === undefined ? 10 : num(b)),
  MOD: ([a, b]) => {
    if (!num(b)) throw new Stop(err("#DIV/0!"));
    return num(a) - num(b) * Math.floor(num(a) / num(b));
  },
  AND: (a) =>
    a
      .flatMap(flat)
      .filter((v) => v !== null)
      .every((v) => bool(v)),
  OR: (a) =>
    a
      .flatMap(flat)
      .filter((v) => v !== null)
      .some((v) => bool(v)),
  XOR: (a) => a.flatMap(flat).filter((v) => bool(v)).length % 2 === 1,
  NOT: ([v]) => !bool(v),
  SUMIF: ([range, test, sum]) =>
    total(picked(sum ?? range, matching([range ?? null, test ?? null]))),
  SUMIFS: ([sum, ...pairs]) => total(picked(sum, matching(pairs))),
  COUNTIF: (pairs) => matching(pairs).length,
  COUNTIFS: (pairs) => matching(pairs).length,
  AVERAGEIF: ([range, test, of]) =>
    mean(picked(of ?? range, matching([range ?? null, test ?? null]))),
  AVERAGEIFS: ([of, ...pairs]) => mean(picked(of, matching(pairs))),
  MAXIFS: ([of, ...pairs]) =>
    Math.max(0, ...picked(of, matching(pairs)).slice(0, 1), ...picked(of, matching(pairs))),
  MINIFS: ([of, ...pairs]) => {
    const list = picked(of, matching(pairs));
    return list.length ? Math.min(...list) : 0;
  },
  SUMPRODUCT: (a) => {
    const lists = a.map(flat);
    const size = lists[0]?.length ?? 0;
    if (lists.some((list) => list.length !== size)) throw new Stop(err("#VALUE!"));
    return total(
      Array.from({ length: size }, (_, i) =>
        lists.reduce((product, list) => {
          const cell = list[i] ?? null;
          if (isSheetError(cell)) throw new Stop(cell);
          return product * (typeof cell === "number" ? cell : 0);
        }, 1),
      ),
    );
  },
  VLOOKUP: ([value, table, col, near]) => {
    const rows = grid(table);
    const at = position(
      one(value),
      rows.map((row) => row[0] ?? null),
      near === undefined ? true : bool(near),
    );
    if (num(col) > (rows[0]?.length ?? 0)) throw new Stop(err("#REF!"));
    if (at < 0) throw missing();
    return rows[at]?.[num(col) - 1] ?? null;
  },
  HLOOKUP: ([value, table, row, near]) => {
    const rows = grid(table);
    const at = position(one(value), rows[0] ?? [], near === undefined ? true : bool(near));
    if (num(row) > rows.length) throw new Stop(err("#REF!"));
    if (at < 0) throw missing();
    return rows[num(row) - 1]?.[at] ?? null;
  },
  XLOOKUP: ([value, look, give, otherwise, mode, order]) => {
    const list = flat(look ?? null);
    const how = mode === undefined || mode === null ? 0 : num(mode);
    let at: number;
    if (order !== undefined && num(order) === -1)
      at = list.findLastIndex((cell) => sameCell(cell, one(value)));
    else at = position(one(value), list, false);
    if (at < 0 && how !== 0) {
      const v = one(value);
      let best = -1;
      list.forEach((cell, i) => {
        if (cell === null || isSheetError(cell) || rank(cell) !== rank(v)) return;
        const c = compare(cell, v);
        if (how === -1 ? c < 0 : c > 0)
          if (
            best < 0 ||
            (how === -1
              ? compare(cell, list[best] ?? null) > 0
              : compare(cell, list[best] ?? null) < 0)
          )
            best = i;
      });
      at = best;
    }
    if (at < 0) {
      if (otherwise === undefined || otherwise === null) throw missing();
      return otherwise;
    }
    const result = grid(give);
    if (result.length === list.length)
      return result[at]?.length === 1 ? (result[at]?.[0] ?? null) : [result[at] ?? []];
    return result.length === 1 ? (result[0]?.[at] ?? null) : result.map((row) => [row[at] ?? null]);
  },
  MATCH: ([value, list, mode]) => {
    const at = position(
      one(value),
      flat(list ?? null),
      mode === undefined ? true : num(mode) !== 0,
    );
    if (at < 0) throw missing();
    return at + 1;
  },
  INDEX: ([table, r, c]) => {
    const rows = grid(table);
    let [row, col] = [num(r), c === undefined || c === null ? 0 : num(c)];
    if (rows.length === 1 && (c === undefined || c === null)) [row, col] = [1, row];
    if (row > rows.length || col > (rows[0]?.length ?? 0)) throw new Stop(err("#REF!"));
    if (!row) return rows.map((line) => [line[Math.max(0, col - 1)] ?? null]);
    if (!col) return rows[0]?.length === 1 ? (rows[row - 1]?.[0] ?? null) : [rows[row - 1] ?? []];
    return rows[row - 1]?.[col - 1] ?? null;
  },
  CHOOSE: ([at, ...rest]) => {
    const found = rest[num(at) - 1];
    if (found === undefined) throw new Stop(err("#VALUE!"));
    return found;
  },
  LEN: ([v]) => str(v).length,
  LEFT: ([v, n]) => str(v).slice(0, n === undefined ? 1 : num(n)),
  RIGHT: ([v, n]) =>
    n !== undefined && num(n) === 0 ? "" : str(v).slice(-(n === undefined ? 1 : num(n))),
  MID: ([v, from, n]) => str(v).substr(num(from) - 1, num(n)),
  TRIM: ([v]) => str(v).trim().replace(/ +/g, " "),
  CLEAN: ([v]) => str(v).replace(/[^\u0020-\uffff]/g, ""),
  UPPER: ([v]) => str(v).toUpperCase(),
  LOWER: ([v]) => str(v).toLowerCase(),
  PROPER: ([v]) =>
    str(v)
      .toLowerCase()
      .replace(
        /(^|[^a-z])([a-z])/g,
        (_, before: string, letter: string) => before + letter.toUpperCase(),
      ),
  CONCAT: (a) =>
    a
      .flatMap(flat)
      .map((v) => str(v))
      .join(""),
  TEXTJOIN: ([between, skip, ...rest]) =>
    rest
      .flatMap(flat)
      .map((v) => str(v))
      .filter((text) => !bool(skip) || text !== "")
      .join(str(between)),
  REPT: ([v, n]) => str(v).repeat(Math.max(0, Math.floor(num(n)))),
  EXACT: ([a, b]) => str(a) === str(b),
  SUBSTITUTE: ([v, from, to, which]) => {
    if (!str(from)) return str(v);
    const parts = str(v).split(str(from));
    if (which === undefined) return parts.join(str(to));
    const n = num(which);
    return parts.length <= n
      ? str(v)
      : [parts.slice(0, n).join(str(from)), parts.slice(n).join(str(from))].join(str(to));
  },
  REPLACE: ([v, from, n, to]) =>
    str(v).slice(0, num(from) - 1) + str(to) + str(v).slice(num(from) - 1 + num(n)),
  FIND: ([what, inside, from]) => {
    const at = str(inside).indexOf(str(what), from === undefined ? 0 : num(from) - 1);
    if (at < 0) throw new Stop(err("#VALUE!"));
    return at + 1;
  },
  SEARCH: ([what, inside, from]) => {
    const at = str(inside)
      .toLowerCase()
      .indexOf(str(what).toLowerCase(), from === undefined ? 0 : num(from) - 1);
    if (at < 0) throw new Stop(err("#VALUE!"));
    return at + 1;
  },
  TEXTBEFORE: ([v, mark]) => {
    const at = str(v).indexOf(str(mark));
    if (at < 0) throw missing();
    return str(v).slice(0, at);
  },
  TEXTAFTER: ([v, mark]) => {
    const at = str(v).indexOf(str(mark));
    if (at < 0) throw missing();
    return str(v).slice(at + str(mark).length);
  },
  TEXTSPLIT: ([v, mark]) => [str(v).split(str(mark))],
  VALUE: ([v]) => num(v),
  TEXT: ([v, format]) =>
    typeof one(v) === "string" && Number.isNaN(Number(one(v)))
      ? str(v)
      : formatNumber(num(v), str(format)),
  DATE: ([y, m, d]) => serialOf(num(y), num(m), num(d)),
  YEAR: ([v]) => dateOf(num(v)).getUTCFullYear(),
  MONTH: ([v]) => dateOf(num(v)).getUTCMonth() + 1,
  DAY: ([v]) => dateOf(num(v)).getUTCDate(),
  WEEKDAY: ([v, type]) => {
    const day = dateOf(num(v)).getUTCDay();
    const how = type === undefined ? 1 : num(type);
    return how === 2 ? ((day + 6) % 7) + 1 : how === 3 ? (day + 6) % 7 : day + 1;
  },
  EDATE: ([v, n]) => serialFrom(addMonths(num(v), num(n))),
  EOMONTH: ([v, n]) => {
    const date = addMonths(num(v), num(n));
    return serialFrom(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)));
  },
  DAYS: ([end, start]) => num(end) - num(start),
  DATEDIF: ([start, end, unit]) => {
    const [a, b] = [dateOf(num(start)), dateOf(num(end))];
    if (a > b) throw new Stop(err("#NUM!"));
    const months =
      (b.getUTCFullYear() - a.getUTCFullYear()) * 12 +
      b.getUTCMonth() -
      a.getUTCMonth() -
      (b.getUTCDate() < a.getUTCDate() ? 1 : 0);
    const how = str(unit).toUpperCase();
    return how === "D"
      ? num(end) - num(start)
      : how === "M"
        ? months
        : how === "YM"
          ? months % 12
          : Math.floor(months / 12);
  },
  NETWORKDAYS: ([start, end, off]) => {
    const holidays = new Set(off === undefined ? [] : numbers([off]));
    let days = 0;
    for (let d = num(start); d <= num(end); d += 1) {
      const day = dateOf(d).getUTCDay();
      if (day !== 0 && day !== 6 && !holidays.has(d)) days += 1;
    }
    return days;
  },
  ISNUMBER: ([v]) => typeof one(v) === "number",
  ISTEXT: ([v]) => typeof one(v) === "string",
  ISBLANK: ([v]) => one(v) === null,
  N: ([v]) => (typeof one(v) === "string" ? 0 : num(v)),
  ROWS: ([v]) => grid(v).length,
  COLUMNS: ([v]) => grid(v)[0]?.length ?? 0,
  PMT: ([rate, n, pv, fv]) => {
    const [r, count, value, end] = [num(rate), num(n), num(pv), fv === undefined ? 0 : num(fv)];
    return r === 0
      ? -(value + end) / count
      : (-r * (value * (1 + r) ** count + end)) / ((1 + r) ** count - 1);
  },
  FV: ([rate, n, pmt, pv]) => {
    const [r, count, pay, value] = [num(rate), num(n), num(pmt), pv === undefined ? 0 : num(pv)];
    return r === 0
      ? -(value + pay * count)
      : -(value * (1 + r) ** count + (pay * ((1 + r) ** count - 1)) / r);
  },
  NPV: ([rate, ...flows]) =>
    total(numbers(flows).map((flow, i) => flow / (1 + num(rate)) ** (i + 1))),
  TRANSPOSE: ([v]) => {
    const rows = grid(v);
    return (rows[0] ?? []).map((_, c) => rows.map((row) => row[c] ?? null));
  },
  UNIQUE: ([v]) => {
    const seen = new Set<string>();
    return grid(v).filter((row) => {
      const key = JSON.stringify(
        row.map((cell) => (typeof cell === "string" ? cell.toLowerCase() : cell)),
      );
      return seen.has(key) ? false : seen.add(key);
    });
  },
  SORT: ([v, by, order]) => {
    const at = by === undefined || by === null ? 0 : num(by) - 1;
    const sign = order === undefined || order === null ? 1 : num(order);
    return [...grid(v)].sort((a, b) => sign * compare(a[at] ?? null, b[at] ?? null));
  },
  SORTBY: ([v, by, order]) => {
    const keys = flat(by ?? null);
    const sign = order === undefined || order === null ? 1 : num(order);
    return grid(v)
      .map((row, i) => ({ row, key: keys[i] ?? null }))
      .sort((a, b) => sign * compare(a.key, b.key))
      .map(({ row }) => row);
  },
  FILTER: ([v, keep, otherwise]) => {
    const flags = flat(keep ?? null);
    const rows = grid(v).filter((_, i) => bool(flags[i] ?? false));
    if (rows.length) return rows;
    if (otherwise === undefined) throw new Stop(err("#CALC!"));
    return otherwise;
  },
  TAKE: ([v, n]) => (num(n) < 0 ? grid(v).slice(num(n)) : grid(v).slice(0, num(n))),
  SEQUENCE: ([r, c, from, step]) => {
    const cols = c === undefined || c === null ? 1 : num(c);
    const [start, by] = [from === undefined ? 1 : num(from), step === undefined ? 1 : num(step)];
    return Array.from({ length: num(r) }, (_, i) =>
      Array.from({ length: cols }, (_, j) => start + (i * cols + j) * by),
    );
  },
};
/** Functions about one value, which work through a range cell by cell when they're given one. */
const ONE_BY_ONE =
  "ABS SIGN SQRT INT MOD ROUND ROUNDUP ROUNDDOWN CEILING FLOOR POWER EXP LN LOG LEN LEFT RIGHT MID TRIM CLEAN UPPER LOWER PROPER EXACT SUBSTITUTE REPLACE FIND SEARCH TEXTBEFORE TEXTAFTER VALUE TEXT DATE YEAR MONTH DAY WEEKDAY EDATE EOMONTH DAYS DATEDIF ISNUMBER ISTEXT ISBLANK N NOT";
for (const name of ONE_BY_ONE.split(" ")) {
  const fn = FUNCTIONS[name] as Fn;
  FUNCTIONS[name] = (args, raw) => {
    const many = args.find((arg): arg is Grid => isGrid(arg) && arg.flat().length > 1);
    if (!many) return fn(args, raw);
    return many.map((row, r) =>
      row.map((_, c) => {
        try {
          const at = (arg: Value) => {
            if (!isGrid(arg)) return arg;
            const line = arg.length === 1 ? arg[0] : arg[r];
            return (line?.length === 1 ? line[0] : line?.[c]) ?? null;
          };
          return one(fn(args.map(at), raw));
        } catch (problem) {
          if (problem instanceof Stop) return problem.found;
          throw problem;
        }
      }),
    );
  };
}
/** A list of values to look up gives a list of answers. */
for (const name of ["XLOOKUP", "VLOOKUP", "MATCH"]) {
  const fn = FUNCTIONS[name] as Fn;
  FUNCTIONS[name] = (args, raw) => {
    const [first, ...rest] = args;
    if (!first || !isGrid(first) || first.flat().length < 2) return fn(args, raw);
    return first.map((row) =>
      row.map((cell) => {
        try {
          return one(fn([cell, ...rest], raw));
        } catch (problem) {
          if (problem instanceof Stop) return problem.found;
          throw problem;
        }
      }),
    );
  };
}
for (const name of ["COUNTIF", "COUNTIFS"])
  FUNCTIONS[name] = eachCriterion(FUNCTIONS[name] as Fn, 0);
for (const name of ["SUMIFS", "AVERAGEIFS", "MAXIFS", "MINIFS"])
  FUNCTIONS[name] = eachCriterion(FUNCTIONS[name] as Fn, 1);
FUNCTIONS["SUMIF"] = eachCriterion(FUNCTIONS["SUMIF"] as Fn, 0);

function nth(list: number[], k: number): number {
  const found = list[k - 1];
  if (found === undefined) throw new Stop(err("#NUM!"));
  return found;
}
/** Older names of the same functions. */
const ALIAS: Record<string, string> = {
  CONCATENATE: "CONCAT",
  STDEV: "STDEV.S",
  STDEVP: "STDEV.P",
  VAR: "VAR.S",
  VARP: "VAR.P",
  RANK: "RANK.EQ",
  MODE: "MODE.SNGL",
  PERCENTILE: "PERCENTILE.INC",
  QUARTILE: "QUARTILE.INC",
  FORECAST: "FORECAST.LINEAR",
};
/** Functions that decide themselves which arguments to work out. */
const LAZY = ["IF", "IFS", "IFERROR", "IFNA", "ISERROR", "ISNA", "SWITCH", "LET", "ROW", "COLUMN"];
export const SHEET_FUNCTIONS: readonly string[] = [...Object.keys(FUNCTIONS), ...LAZY].sort();

/* --------------------------------------------------------------------------- Working out */

/** What a person typed into a cell: a formula when it starts with “=”, else a value. */
export function typed(text: string): Scalar {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  if (/^(true|false)$/i.test(trimmed)) return /^true$/i.test(trimmed);
  if (/^-?\d[\d,]*(?:\.\d+)?%$/.test(trimmed))
    return Number(trimmed.slice(0, -1).replace(/,/g, "")) / 100;
  if (/^-?(?:\d[\d,]*(?:\.\d+)?|\.\d+)$/.test(trimmed)) return Number(trimmed.replace(/,/g, ""));
  return readDate(trimmed) ?? text;
}

export type SheetResult = {
  /** Every cell's value, row by row. */
  cells: Scalar[][];
  /** The cells a formula was written into, by address, with what's wrong when it can't be read. */
  problems: Record<string, string>;
};

/** Works out a sheet from its text: `cells` holds what was typed, by address such as `B2`. */
export function workOut(cells: Record<string, string>): SheetResult {
  const typedAt = new Map<string, string>();
  let rows = 1;
  let cols = 1;
  for (const [name, text] of Object.entries(cells)) {
    const address = readAddress(name);
    if (!address) continue;
    typedAt.set(addressOf(address), text);
    rows = Math.max(rows, address.row + 1);
    cols = Math.max(cols, address.col + 1);
  }
  const problems: Record<string, string> = {};
  const done = new Map<string, Value>();
  const spilled = new Map<string, Scalar>();
  const busy = new Set<string>();
  let steps = 0;

  const cellValue = (address: Address): Scalar => {
    const name = addressOf(address);
    const spill = spilled.get(name);
    if (spill !== undefined && !typedAt.has(name)) return spill;
    return one(valueAt(name));
  };
  const valueAt = (name: string): Value => {
    const known = done.get(name);
    if (known !== undefined) return known;
    const text = typedAt.get(name);
    if (text === undefined) return spilled.get(name) ?? null;
    if (!text.trimStart().startsWith("=")) {
      const value = typed(text);
      done.set(name, value);
      return value;
    }
    if (busy.has(name)) return err("#CIRC!");
    busy.add(name);
    let value: Value;
    try {
      value = run(parse(text.trim().slice(1)), new Map(), readAddress(name) ?? { row: 0, col: 0 });
      if (value === null) value = 0;
    } catch (problem) {
      if (problem instanceof Stop) value = problem.found;
      else {
        problems[name] = problem instanceof Error ? problem.message : "This formula can't be read";
        value = err(
          problem instanceof FormulaError && /^There's no function/.test(problem.message)
            ? "#NAME?"
            : "#ERROR!",
        );
      }
    }
    busy.delete(name);
    done.set(name, value);
    return value;
  };

  type Scope = ReadonlyMap<string, Value>;
  const each = (a: Value, b: Value, work: (x: Scalar, y: Scalar) => Scalar): Value => {
    if (!isGrid(a) && !isGrid(b)) return work(a, b);
    const [left, right] = [grid(a), grid(b)];
    const height = Math.max(left.length, right.length);
    const width = Math.max(left[0]?.length ?? 0, right[0]?.length ?? 0);
    const at = (g: Grid, r: number, c: number): Scalar => {
      const row = g.length === 1 ? g[0] : g[r];
      const cell = row?.length === 1 ? row[0] : row?.[c];
      return cell === undefined ? err("#N/A") : cell;
    };
    return Array.from({ length: height }, (_, r) =>
      Array.from({ length: width }, (_, c) => {
        try {
          return work(at(left, r, c), at(right, r, c));
        } catch (problem) {
          if (problem instanceof Stop) return problem.found;
          throw problem;
        }
      }),
    );
  };
  const attempt = (node: Node | null | undefined, scope: Scope, here: Address): Value => {
    try {
      return node ? run(node, scope, here) : null;
    } catch (problem) {
      if (problem instanceof Stop) return problem.found;
      throw problem;
    }
  };

  const run = (node: Node, scope: Scope, here: Address): Value => {
    steps += 1;
    if (steps > 400_000) throw new FormulaError("This sheet takes too long to work out");
    switch (node.kind) {
      case "value":
        return node.value;
      case "ref":
        return cellValue(node.ref);
      case "range": {
        const [top, bottom] = [
          Math.min(node.from.row, node.to.row),
          Math.max(node.from.row, node.to.row),
        ];
        const [left, right] = [
          Math.min(node.from.col, node.to.col),
          Math.max(node.from.col, node.to.col),
        ];
        return Array.from({ length: bottom - top + 1 }, (_, r) =>
          Array.from({ length: right - left + 1 }, (_, c) =>
            cellValue({ row: top + r, col: left + c }),
          ),
        );
      }
      case "name": {
        const value = scope.get(node.name);
        if (value === undefined) throw new Stop(err("#NAME?"));
        return value;
      }
      case "unary": {
        const of = run(node.of, scope, here);
        return each(of, null, (x) =>
          node.op === "%" ? num(x) / 100 : node.op === "-" ? -num(x) : x,
        );
      }
      case "binary": {
        const { op } = node;
        return each(run(node.left, scope, here), run(node.right, scope, here), (x, y) => {
          if (op === "&") return str(x) + str(y);
          if (op === "+") return num(x) + num(y);
          if (op === "-") return num(x) - num(y);
          if (op === "*") return num(x) * num(y);
          if (op === "^") return num(x) ** num(y);
          if (op === "/") {
            if (num(y) === 0) throw new Stop(err("#DIV/0!"));
            return num(x) / num(y);
          }
          const c = compare(x, y);
          return op === "="
            ? c === 0
            : op === "<>"
              ? c !== 0
              : op === "<"
                ? c < 0
                : op === ">"
                  ? c > 0
                  : op === "<="
                    ? c <= 0
                    : c >= 0;
        });
      }
      case "call":
        return call(node, scope, here);
    }
  };

  const call = (node: Extract<Node, { kind: "call" }>, scope: Scope, here: Address): Value => {
    const { name, args } = node;
    const value = (i: number) => (args[i] ? run(args[i], scope, here) : null);
    if (name === "IF") {
      const test = value(0);
      if (!isGrid(test))
        return bool(test)
          ? args.length > 1
            ? value(1)
            : true
          : args.length > 2
            ? value(2)
            : false;
      const [yes, no] = [
        attempt(args[1], scope, here),
        args.length > 2 ? attempt(args[2], scope, here) : false,
      ];
      return test.map((row, r) =>
        row.map((cell, c) => {
          const from = grid(bool(cell) ? yes : no);
          const line = from.length === 1 ? from[0] : from[r];
          return (line?.length === 1 ? line[0] : line?.[c]) ?? null;
        }),
      );
    }
    if (name === "IFS") {
      for (let i = 0; i < args.length; i += 2) if (bool(value(i))) return value(i + 1);
      throw missing();
    }
    if (name === "IFERROR" || name === "IFNA") {
      const first = attempt(args[0], scope, here);
      const bad = (cell: Scalar) =>
        isSheetError(cell) && (name === "IFERROR" || cell.error === "#N/A");
      if (!isGrid(first)) return bad(first) ? value(1) : first;
      return first.map((row) => row.map((cell) => (bad(cell) ? one(value(1)) : cell)));
    }
    if (name === "ISERROR" || name === "ISNA") {
      const first = one(attempt(args[0], scope, here));
      return isSheetError(first) && (name === "ISERROR" || first.error === "#N/A");
    }
    if (name === "SWITCH") {
      const what = one(value(0));
      let i = 1;
      for (; i + 1 < args.length; i += 2) if (sameCell(one(value(i)), what)) return value(i + 1);
      if (i < args.length) return value(i);
      throw missing();
    }
    if (name === "LET") {
      const inner = new Map(scope);
      let i = 0;
      for (; i + 2 < args.length; i += 2) {
        const label = args[i];
        if (label?.kind !== "name") throw new FormulaError("LET takes a name, then its value");
        const given = args[i + 1];
        inner.set(label.name, given ? run(given, inner, here) : null);
      }
      const last = args[i];
      return last ? run(last, inner, here) : null;
    }
    if (name === "ROW" || name === "COLUMN") {
      const of = args[0];
      const at = of?.kind === "ref" ? of.ref : of?.kind === "range" ? of.from : here;
      if (of?.kind === "range") {
        const n = name === "ROW" ? of.to.row - of.from.row : of.to.col - of.from.col;
        const list = Array.from(
          { length: n + 1 },
          (_, i) => (name === "ROW" ? of.from.row : of.from.col) + i + 1,
        );
        return name === "ROW" ? list.map((x) => [x]) : [list];
      }
      return (name === "ROW" ? at.row : at.col) + 1;
    }
    const known = FUNCTIONS[ALIAS[name] ?? name];
    if (!known) throw new FormulaError(`There's no function called ${name} here`);
    const given = args.map((arg) => (arg ? run(arg, scope, here) : (null as Value)));
    // An empty last argument, as in LEFT(A1,), counts as left out.
    const out = known(given, args);
    return typeof out === "number" && !Number.isFinite(out) ? err("#NUM!") : out;
  };

  // Formulas whose answer is a block fill the cells beside and below them, so work those out first.
  for (const [name, text] of typedAt) {
    if (!text.trimStart().startsWith("=")) continue;
    const value = valueAt(name);
    const at = readAddress(name);
    if (!isGrid(value) || !at) continue;
    const taken = value.some((row, r) =>
      row.some(
        (_, c) => (r || c) && typedAt.get(addressOf({ row: at.row + r, col: at.col + c }))?.trim(),
      ),
    );
    if (taken) {
      done.set(name, err("#SPILL!"));
      continue;
    }
    value.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (r || c) spilled.set(addressOf({ row: at.row + r, col: at.col + c }), cell ?? 0);
        rows = Math.max(rows, at.row + r + 1);
        cols = Math.max(cols, at.col + c + 1);
      }),
    );
  }
  // A second pass lets formulas that read spilled cells see them.
  if (spilled.size)
    for (const [name, text] of typedAt)
      if (text.trimStart().startsWith("=") && !isGrid(done.get(name) ?? null)) done.delete(name);
  const out = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => cellValue({ row, col })),
  );
  return { cells: out, problems };
}

/* ------------------------------------------------------------------------- Student's work */

/** Moves a formula's cells as copying it down or across does; cells with $ stay. */
export function moveFormula(text: string, rows: number, cols: number): string {
  return text.replace(
    /"(?:[^"]|"")*"|(\$?)([A-Za-z]{1,2})(\$?)([1-9]\d{0,3})(?![A-Za-z0-9_.(])/g,
    (
      whole,
      fixedCol: string | undefined,
      col: string | undefined,
      fixedRow: string | undefined,
      row: string | undefined,
    ) => {
      if (!col || !row) return whole;
      const c = fixedCol ? col : columnName(Math.max(0, columnIndex(col) + cols));
      const r = fixedRow ? row : String(Math.max(1, Number(row) + rows));
      return `${fixedCol ?? ""}${c}${fixedRow ?? ""}${r}`;
    },
  );
}

/**
 * Reads a student's answer: one cell a line, `F2: =SUM(B2:B9)`. A range, `D2:D9: =B2*C2`, writes the
 * formula into its first cell and copies it to the rest, as dragging the corner does.
 */
export function readWork(text: string): { cells: Record<string, string>; problems: string[] } {
  const cells: Record<string, string> = {};
  const problems: string[] = [];
  text.split("\n").forEach((raw, i) => {
    const row = raw.trim();
    if (!row || row.startsWith("#") || row.startsWith("//")) return;
    const found =
      /^(\$?[A-Za-z]{1,2}\$?\d{1,4})(?:\s*:\s*(\$?[A-Za-z]{1,2}\$?\d{1,4}))?\s*([:=])\s*(.*)$/.exec(
        row,
      );
    const from = found ? readAddress(found[1] ?? "") : null;
    const to = found?.[2] ? readAddress(found[2]) : from;
    if (!found || !from || !to) {
      problems.push(
        `Line ${i + 1}: write a cell, a colon and its formula, such as F2: =SUM(B2:B9)`,
      );
      return;
    }
    // `F2 = SUM(B2:B9)` means the same as `F2: =SUM(B2:B9)`.
    const formula = `${found[3] === "=" ? "=" : ""}${(found[4] ?? "").trim()}`;
    for (let r = from.row; r <= to.row && r < from.row + 500; r += 1)
      for (let c = from.col; c <= to.col; c += 1)
        cells[addressOf({ row: r, col: c })] = formula.startsWith("=")
          ? moveFormula(formula, r - from.row, c - from.col)
          : formula;
  });
  return { cells, problems };
}

/** A sheet's lines without the empty ones around it; an empty row inside it stays. */
export const sheetRows = (text: string): string[] =>
  text.replace(/^(?:[ \t]*\n)+|\s+$/g, "").split("\n");

/** A table written as text, cells apart by “|”, starting at A1. */
export function sheetFrom(text: string): Record<string, string> {
  const cells: Record<string, string> = {};
  sheetRows(text).forEach((row, r) =>
    row
      .trim()
      .replace(/^\||\|$/g, "")
      .split("|")
      .forEach((cell, c) => {
        if (cell.trim()) cells[addressOf({ row: r, col: c })] = cell.trim();
      }),
  );
  return cells;
}

/** A cell as a person reads it. */
export function showCell(value: Scalar | undefined): string {
  if (value === null || value === undefined) return "";
  if (isSheetError(value)) return value.error;
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return typeof value === "number" ? String(Number(value.toPrecision(10))) : value;
}

/** The same value to a person: numbers within a hair, text as written. */
export function sameScalar(a: Scalar | undefined, b: Scalar | undefined): boolean {
  if (typeof a === "number" && typeof b === "number")
    return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
  if (isSheetError(a) || isSheetError(b))
    return isSheetError(a) && isSheetError(b) && a.error === b.error;
  return (a ?? "") === (b ?? "");
}
