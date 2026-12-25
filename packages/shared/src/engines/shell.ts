/**
 * A small Linux terminal: a file system, processes and the commands an operating systems course and
 * a first job use. Nothing leaves the page. The same code runs a student's script in the browser
 * and on the server, so both see the same output.
 */

export type ShellFile = { text: string; mode: number; owner: string };
export type ShellProcess = {
  pid: number;
  user: string;
  cpu: number;
  mem: number;
  command: string;
  stubborn?: boolean;
};
export type ShellState = {
  files: Map<string, ShellFile>;
  /** Folders by path, with their mode. */
  folders: Map<string, number>;
  links: Map<string, string>;
  processes: ShellProcess[];
  env: Map<string, string>;
  cwd: string;
  user: string;
  status: number;
};
/** What a problem starts from: files by path, and processes. A path ending in “/” is a folder. */
export type ShellSetup = {
  files?: Record<string, string>;
  modes?: Record<string, string>;
  processes?: ShellProcess[];
  user?: string;
};

export const HOME = "/home/student";
const MAX_OUTPUT = 40_000;
const MAX_STEPS = 20_000;

class ShellError extends Error {
  constructor(
    message: string,
    readonly status = 1,
  ) {
    super(message);
  }
}

const parentOf = (path: string) => path.replace(/\/[^/]*$/, "") || "/";
const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

export function resolveShell(cwd: string, path: string): string {
  const from = path.startsWith("~")
    ? HOME + path.slice(1)
    : path.startsWith("/")
      ? path
      : `${cwd}/${path}`;
  const parts: string[] = [];
  for (const part of from.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return `/${parts.join("/")}`;
}

export function startShell(setup: ShellSetup = {}): ShellState {
  const user = setup.user ?? "student";
  const state: ShellState = {
    files: new Map(),
    folders: new Map([
      ["/", 0o755],
      ["/home", 0o755],
      [HOME, 0o755],
      ["/tmp", 0o777],
      ["/etc", 0o755],
      ["/bin", 0o755],
    ]),
    links: new Map(),
    processes: [
      { pid: 1, user: "root", cpu: 0, mem: 0.1, command: "/sbin/init" },
      { pid: 214, user, cpu: 0, mem: 0.2, command: "bash" },
      ...(setup.processes ?? []),
    ],
    env: new Map([
      ["HOME", HOME],
      ["USER", user],
      ["PATH", "/usr/local/bin:/usr/bin:/bin"],
      ["SHELL", "/bin/bash"],
    ]),
    cwd: HOME,
    user,
    status: 0,
  };
  for (const [name, text] of Object.entries(setup.files ?? {})) {
    const path = resolveShell(HOME, name);
    if (name.endsWith("/")) addFolder(state, path);
    else {
      addFolder(state, parentOf(path));
      state.files.set(path, { text, mode: 0o644, owner: user });
    }
  }
  for (const [name, mode] of Object.entries(setup.modes ?? {})) {
    const path = resolveShell(HOME, name);
    const file = state.files.get(path);
    if (file) file.mode = parseInt(mode, 8);
    else if (state.folders.has(path)) state.folders.set(path, parseInt(mode, 8));
  }
  return state;
}
function addFolder(state: ShellState, path: string) {
  if (path !== "/") addFolder(state, parentOf(path));
  if (!state.folders.has(path)) state.folders.set(path, 0o755);
}

/* ------------------------------------------------------------------------------- Parsing */

/** A word keeps its pieces apart, because quotes decide what is expanded. */
type Piece = { text: string; quote: "" | "'" | '"' };
type Word = Piece[];
type Redirect = { op: ">" | ">>" | "<" | "2>" | "2>&1"; to: Word };
type Command =
  | { kind: "simple"; words: Word[]; redirects: Redirect[] }
  | { kind: "for"; name: string; items: Word[]; body: Script }
  | { kind: "while"; test: Script; body: Script; until: boolean }
  | { kind: "if"; branches: { test: Script; body: Script }[]; other: Script };
type Pipeline = { commands: Command[]; not: boolean };
type Script = { pipeline: Pipeline; next: ";" | "&&" | "||" }[];

type Token = { word: Word } | { op: string };
const isOp = (token: Token | undefined, op: string): boolean =>
  Boolean(token && "op" in token && token.op === op);
const plain = (token: Token | undefined): string =>
  token && "word" in token && token.word.every((piece) => !piece.quote)
    ? token.word.map((piece) => piece.text).join("")
    : "";

function lex(source: string): Token[] {
  const tokens: Token[] = [];
  let word: Word | null = null;
  const add = (text: string, quote: Piece["quote"]) => {
    word ??= [];
    const last = word.at(-1);
    if (last && last.quote === quote && quote === "") last.text += text;
    else word.push({ text, quote });
  };
  const end = () => {
    if (word) tokens.push({ word });
    word = null;
  };
  /** The text of `$( … )`, brackets inside it included. */
  const inside = (from: number): number => {
    let depth = 0;
    for (let i = from; i < source.length; i += 1) {
      if (source[i] === "(") depth += 1;
      if (source[i] === ")" && --depth === 0) return i;
    }
    throw new ShellError("syntax error: a “)” is missing", 2);
  };
  for (let i = 0; i < source.length; i += 1) {
    const c = source[i] ?? "";
    if (c === "\\" && i + 1 < source.length) {
      if (source[i + 1] !== "\n") add(source[i + 1] ?? "", "'");
      i += 1;
    } else if (c === "'") {
      const close = source.indexOf("'", i + 1);
      if (close < 0) throw new ShellError("syntax error: a ' is missing", 2);
      add(source.slice(i + 1, close), "'");
      i = close;
    } else if (c === '"') {
      let text = "";
      for (i += 1; i < source.length && source[i] !== '"'; i += 1) {
        if (source[i] === "\\" && /["\\$`]/.test(source[i + 1] ?? ""))
          text += source[i + 1] === "$" ? "\\$" : source[++i];
        else if (source[i] === "$" && source[i + 1] === "(") {
          const close = inside(i + 1);
          text += source.slice(i, close + 1);
          i = close;
        } else text += source[i];
        if (text.endsWith("\\$") && source[i] === "\\") i += 1;
      }
      if (i >= source.length) throw new ShellError('syntax error: a " is missing', 2);
      add(text, '"');
    } else if (c === "$" && source[i + 1] === "(") {
      const close = inside(i + 1);
      add(source.slice(i, close + 1), "");
      i = close;
    } else if (c === "#" && !word) {
      while (i + 1 < source.length && source[i + 1] !== "\n") i += 1;
    } else if (c === "\n") {
      end();
      tokens.push({ op: ";" });
    } else if (/\s/.test(c)) end();
    else {
      const rest = source.slice(i);
      const op = /^(?:2>&1|2>|>>|&&|\|\||[|;<>&])/.exec(rest)?.[0];
      if (op && !(op.startsWith("2>") && word)) {
        end();
        tokens.push({ op });
        i += op.length - 1;
      } else add(c, "");
    }
  }
  end();
  return tokens;
}

function parse(source: string): Script {
  const tokens = lex(source);
  let at = 0;
  const skip = () => {
    while (isOp(tokens[at], ";")) at += 1;
  };
  const expect = (text: string) => {
    skip();
    if (plain(tokens[at]) !== text) throw new ShellError(`syntax error: “${text}” is missing`, 2);
    at += 1;
  };
  const block = (...ends: string[]): Script => {
    const out: Script = [];
    skip();
    while (at < tokens.length && !ends.includes(plain(tokens[at]))) {
      const pipeline = pipe();
      const token = tokens[at];
      const next =
        token && "op" in token && (token.op === "&&" || token.op === "||") ? token.op : ";";
      if (token && "op" in token) at += 1;
      out.push({ pipeline, next });
      skip();
    }
    if (ends.length && at >= tokens.length)
      throw new ShellError(`syntax error: “${ends.at(-1)}” is missing`, 2);
    return out;
  };
  const pipe = (): Pipeline => {
    const not = plain(tokens[at]) === "!";
    if (not) at += 1;
    const commands = [command()];
    while (isOp(tokens[at], "|")) {
      at += 1;
      skip();
      commands.push(command());
    }
    return { commands, not };
  };
  const command = (): Command => {
    const word = plain(tokens[at]);
    if (word === "for") {
      at += 1;
      const name = plain(tokens[at++]);
      const items: Word[] = [];
      if (plain(tokens[at]) === "in") {
        at += 1;
        for (let token = tokens[at]; token && "word" in token; token = tokens[at]) {
          items.push(token.word);
          at += 1;
        }
      }
      expect("do");
      const body = block("done");
      expect("done");
      return { kind: "for", name, items, body };
    }
    if (word === "while" || word === "until") {
      at += 1;
      const test = block("do");
      expect("do");
      const body = block("done");
      expect("done");
      return { kind: "while", test, body, until: word === "until" };
    }
    if (word === "if") {
      const branches: { test: Script; body: Script }[] = [];
      let other: Script = [];
      do {
        at += 1;
        const test = block("then");
        expect("then");
        branches.push({ test, body: block("elif", "else", "fi") });
      } while (plain(tokens[at]) === "elif");
      if (plain(tokens[at]) === "else") {
        at += 1;
        other = block("fi");
      }
      expect("fi");
      return { kind: "if", branches, other };
    }
    const words: Word[] = [];
    const redirects: Redirect[] = [];
    for (let token = tokens[at]; token; token = tokens[at]) {
      if ("word" in token) words.push(token.word);
      else if ([">", ">>", "<", "2>"].includes(token.op)) {
        const to = tokens[at + 1];
        if (!to || !("word" in to))
          throw new ShellError(`syntax error: a file name is missing after “${token.op}”`, 2);
        redirects.push({ op: token.op as Redirect["op"], to: to.word });
        at += 1;
      } else if (token.op === "2>&1") redirects.push({ op: "2>&1", to: [] });
      else break;
      at += 1;
    }
    if (!words.length && !redirects.length) {
      const token = tokens[at];
      throw new ShellError(
        `syntax error near “${token && "op" in token ? token.op : "the end"}”`,
        2,
      );
    }
    return { kind: "simple", words, redirects };
  };
  return block();
}

/* ------------------------------------------------------------------------------- Running */

type Io = { in: string; out: string; err: string };
export type ShellRun = {
  output: string;
  /** Only what went to standard output: what checks compare. */
  stdout: string;
  status: number;
};

const globRule = (glob: string) =>
  new RegExp(
    `^${glob
      .replace(/[.+^${}()|\\]/g, "\\$&")
      .replace(/\*/g, "[^/]*")
      .replace(/\?/g, "[^/]")
      .replace(/\[!/g, "[^")}$`,
  );
export const modeText = (mode: number) =>
  [6, 3, 0]
    .map(
      (shift) =>
        ((mode >> shift) & 4 ? "r" : "-") +
        ((mode >> shift) & 2 ? "w" : "-") +
        ((mode >> shift) & 1 ? "x" : "-"),
    )
    .join("");
const lines = (text: string) => (text === "" ? [] : text.replace(/\n$/, "").split("\n"));
const joined = (list: string[]) => (list.length ? `${list.join("\n")}\n` : "");

/** Flags such as `-la` or `-n 5`, and what's left. */
function flags(
  args: string[],
  taking = "",
): { on: Set<string>; value: Map<string, string>; rest: string[] } {
  const on = new Set<string>();
  const value = new Map<string, string>();
  const rest: string[] = [];
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i] ?? "";
    if (arg === "--") {
      rest.push(...args.slice(i + 1));
      break;
    }
    if (!/^-[A-Za-z0-9]/.test(arg) || (/^-\d+$/.test(arg) && !taking.includes("#"))) {
      rest.push(arg);
      continue;
    }
    if (/^-\d+$/.test(arg)) {
      value.set("n", arg.slice(1));
      continue;
    }
    for (let c = 1; c < arg.length; c += 1) {
      const flag = arg[c] ?? "";
      if (taking.includes(flag)) {
        value.set(flag, arg.slice(c + 1) || (args[++i] ?? ""));
        break;
      }
      on.add(flag);
    }
  }
  return { on, value, rest };
}

export function runShell(state: ShellState, source: string): ShellRun {
  let output = "";
  let stdout = "";
  let steps = 0;
  const tick = () => {
    steps += 1;
    if (steps > MAX_STEPS)
      throw new ShellError("stopped: this ran for too long. Does a loop never end?", 124);
    if (output.length > MAX_OUTPUT) throw new ShellError("stopped: too much output", 124);
  };

  const real = (path: string): string => {
    const target = state.links.get(path);
    return target ? real(resolveShell(parentOf(path), target)) : path;
  };
  const at = (path: string) => real(resolveShell(state.cwd, path));
  const isFolder = (path: string) => state.folders.has(path);
  const exists = (path: string) => state.files.has(path) || state.folders.has(path);
  const children = (folder: string): string[] => {
    const start = folder === "/" ? "/" : `${folder}/`;
    return [...state.files.keys(), ...state.folders.keys(), ...state.links.keys()]
      .filter(
        (path) => path !== "/" && path.startsWith(start) && !path.slice(start.length).includes("/"),
      )
      .sort((a, b) => (nameOf(a) < nameOf(b) ? -1 : 1));
  };
  const allowed = (path: string, bit: 4 | 2 | 1) => {
    if (state.user === "root") return true;
    const file = state.files.get(path);
    const mode = file?.mode ?? state.folders.get(path) ?? 0;
    return Boolean((file && file.owner !== state.user ? mode : mode >> 6) & bit);
  };
  const read = (who: string, name: string): string => {
    const path = at(name);
    const file = state.files.get(path);
    if (!file)
      throw new ShellError(
        isFolder(path)
          ? `${who}: ${name}: Is a directory`
          : `${who}: ${name}: No such file or directory`,
      );
    if (!allowed(path, 4)) throw new ShellError(`${who}: ${name}: Permission denied`);
    return file.text;
  };
  const write = (who: string, name: string, text: string) => {
    const path = at(name);
    if (path === "/dev/null") return;
    if (isFolder(path)) throw new ShellError(`${who}: ${name}: Is a directory`);
    if (!isFolder(parentOf(path)))
      throw new ShellError(`${who}: ${name}: No such file or directory`);
    const file = state.files.get(path);
    if (file && !allowed(path, 2)) throw new ShellError(`${who}: ${name}: Permission denied`);
    if (file) file.text = text;
    else state.files.set(path, { text, mode: 0o644, owner: state.user });
  };

  /* Words: variables, `$( … )`, then globs. */
  const variables = (text: string, args: string[]): string => {
    let out = "";
    for (let i = 0; i < text.length; i += 1) {
      if (text[i] === "\\" && text[i + 1] === "$") {
        out += "$";
        i += 1;
        continue;
      }
      if (text[i] !== "$") {
        out += text[i];
        continue;
      }
      const rest = text.slice(i);
      const sum = /^\$\(\(([\s\S]*?)\)\)/.exec(rest);
      if (sum) {
        out += String(arithmetic(variables(sum[1] ?? "", args)));
        i += sum[0].length - 1;
        continue;
      }
      if (rest.startsWith("$(")) {
        let depth = 0;
        let end = 1;
        for (; end < rest.length; end += 1) {
          if (rest[end] === "(") depth += 1;
          if (rest[end] === ")" && --depth === 0) break;
        }
        const io: Io = { in: "", out: "", err: "" };
        script(parse(rest.slice(2, end)), io, args);
        if (io.err) say(io.err, true);
        out += io.out.replace(/\n+$/, "");
        i += end;
        continue;
      }
      const name = /^\$(?:\{(\w+|[?#@*])\}|(\w+|[?#@*$]))/.exec(rest);
      if (!name) {
        out += "$";
        continue;
      }
      const key = name[1] ?? name[2] ?? "";
      out +=
        key === "?"
          ? String(state.status)
          : key === "#"
            ? String(Math.max(0, args.length - 1))
            : key === "@" || key === "*"
              ? args.slice(1).join(" ")
              : key === "$"
                ? "214"
                : /^\d+$/.test(key)
                  ? (args[Number(key)] ?? "")
                  : (state.env.get(key) ?? "");
      i += name[0].length - 1;
    }
    return out;
  };
  const arithmetic = (text: string): number => {
    const filled = text.replace(/[A-Za-z_]\w*/g, (name) => state.env.get(name) || "0");
    if (!/^[\d\s+\-*/%()<>=!&|]*$/.test(filled))
      throw new ShellError(`${text}: syntax error in expression`);
    // Only digits and operators are left: work it out with a tiny parser of its own.
    const tokens = filled.match(/\d+|<=|>=|==|!=|[-+*/%()<>]/g) ?? [];
    let i = 0;
    const level = (n: number): number => {
      const ops = [
        ["==", "!=", "<", ">", "<=", ">="],
        ["+", "-"],
        ["*", "/", "%"],
      ][n];
      if (!ops) {
        const token = tokens[i++];
        if (token === "-") return -level(3);
        if (token === "(") {
          const value = level(0);
          i += 1;
          return value;
        }
        return Number(token ?? 0);
      }
      let left = level(n + 1);
      while (ops.includes(tokens[i] ?? "")) {
        const op = tokens[i++];
        const right = level(n + 1);
        if ((op === "/" || op === "%") && right === 0) throw new ShellError("division by 0");
        left =
          op === "+"
            ? left + right
            : op === "-"
              ? left - right
              : op === "*"
                ? left * right
                : op === "/"
                  ? Math.trunc(left / right)
                  : op === "%"
                    ? left % right
                    : Number(
                        op === "=="
                          ? left === right
                          : op === "!="
                            ? left !== right
                            : op === "<"
                              ? left < right
                              : op === ">"
                                ? left > right
                                : op === "<="
                                  ? left <= right
                                  : left >= right,
                      );
      }
      return left;
    };
    return level(0);
  };
  const expand = (word: Word, args: string[]): string[] => {
    const first = word[0];
    let parts: { text: string; glob: boolean }[][] = [[]];
    word.forEach((piece, i) => {
      if (piece.quote === "'") return parts.at(-1)?.push({ text: piece.text, glob: false });
      let text = piece.text;
      if (!piece.quote && i === 0 && /^~(?=\/|$)/.test(text)) text = HOME + text.slice(1);
      const filled = variables(text, args);
      if (piece.quote) return parts.at(-1)?.push({ text: filled, glob: false });
      // A variable without quotes falls apart at its spaces.
      const split = filled === text ? [text] : filled.split(/\s+/);
      split.forEach((part, n) => {
        if (n) parts.push([]);
        if (part || !n) parts.at(-1)?.push({ text: part, glob: true });
      });
      return undefined;
    });
    parts = parts.filter((part) => part.some((p) => p.text || !p.glob));
    if (!parts.length && first?.quote) return [""];
    return parts.flatMap((part) => {
      const whole = part.map((p) => p.text).join("");
      const braces = /^(.*)\{([^{}]*)\}(.*)$/.exec(whole);
      const range = braces ? /^(\d+)\.\.(\d+)$/.exec(braces[2] ?? "") : null;
      const options =
        braces && part.every((p) => p.glob)
          ? range
            ? Array.from(
                { length: Math.min(1000, Math.abs(Number(range[2]) - Number(range[1])) + 1) },
                (_, n) =>
                  String(
                    Number(range[1]) + n * Math.sign(Number(range[2]) - Number(range[1]) || 1),
                  ),
              )
            : (braces[2] ?? "").includes(",")
              ? (braces[2] ?? "").split(",")
              : null
          : null;
      const names = options
        ? options.map((option) => `${braces?.[1]}${option}${braces?.[3]}`)
        : [whole];
      return names.flatMap((name) => {
        if (!part.some((p) => p.glob && /[*?]|\[.+\]/.test(p.text))) return [name];
        const found = globbed(name);
        return found.length ? found : [name];
      });
    });
  };
  const globbed = (pattern: string): string[] => {
    const absolute = pattern.startsWith("/");
    let paths = [absolute ? "" : "."];
    for (const part of pattern.split("/").filter(Boolean)) {
      paths = paths.flatMap((base) => {
        const folder = resolveShell(state.cwd, base || "/");
        if (!/[*?]|\[.+\]/.test(part))
          return exists(resolveShell(folder, part)) ? [`${base}/${part}`] : [];
        const rule = globRule(part);
        return children(folder)
          .map(nameOf)
          .filter((name) => (part.startsWith(".") || !name.startsWith(".")) && rule.test(name))
          .map((name) => `${base}/${name}`);
      });
    }
    return paths.map((path) => path.replace(/^\.\//, "")).sort();
  };

  const say = (text: string, bad: boolean) => {
    output += text;
    if (!bad) stdout += text;
  };

  /* Commands. */
  type Run = (args: string[], io: Io) => number | void;
  /** The text of the files named, or what came through the pipe. */
  const texts = (who: string, files: string[], io: Io): { name: string; text: string }[] => {
    if (!files.length) return [{ name: "", text: io.in }];
    return files.flatMap((name) => {
      if (name === "-") return [{ name, text: io.in }];
      try {
        return [{ name, text: read(who, name) }];
      } catch (error) {
        if (!(error instanceof ShellError)) throw error;
        io.err += `${error.message}\n`;
        return [];
      }
    });
  };
  const under = (folder: string): string[] => [
    folder,
    ...(isFolder(folder) && !state.links.has(folder) ? children(folder).flatMap(under) : []),
  ];
  const sizeOf = (path: string): number =>
    under(path).reduce(
      (sum, p) => sum + (state.files.get(p)?.text.length ?? 0) + (state.folders.has(p) ? 4096 : 0),
      0,
    );
  const human = (bytes: number) =>
    bytes < 1024
      ? String(bytes)
      : bytes < 1_048_576
        ? `${(bytes / 1024).toFixed(bytes < 10_240 ? 1 : 0)}K`
        : `${(bytes / 1_048_576).toFixed(1)}M`;
  const long = (path: string, readable: boolean): string => {
    const link = state.links.get(path);
    const file = state.files.get(path);
    const kind = link ? "l" : file ? "-" : "d";
    const mode = link ? 0o777 : (file?.mode ?? state.folders.get(path) ?? 0);
    const size = link ? link.length : file ? file.text.length : 4096;
    const owner = file?.owner ?? (path.startsWith(HOME) ? state.user : "root");
    return `${kind}${modeText(mode)} 1 ${owner} ${owner} ${(readable ? human(size) : String(size)).padStart(5)} Jan  5 09:30 ${nameOf(path) || "/"}${link ? ` -> ${link}` : ""}`;
  };
  const kill = (args: string[]): number => {
    const hard = args.some((arg) => /^-(9|KILL|SIGKILL)$/i.test(arg));
    for (const pid of args.filter((arg) => !arg.startsWith("-"))) {
      const found = state.processes.find((process) => String(process.pid) === pid);
      if (!found) throw new ShellError(`bash: kill: (${pid}) - No such process`);
      if (found.user !== state.user && state.user !== "root")
        throw new ShellError(`bash: kill: (${pid}) - Operation not permitted`);
      if (!found.stubborn || hard)
        state.processes = state.processes.filter((process) => process !== found);
    }
    return 0;
  };
  const test = (args: string[]): boolean => {
    if (args[0] === "!") return !test(args.slice(1));
    const or = args.indexOf("-o");
    if (or > 0) return test(args.slice(0, or)) || test(args.slice(or + 1));
    const and = args.indexOf("-a");
    if (and > 0) return test(args.slice(0, and)) && test(args.slice(and + 1));
    const [a = "", op = "", b = ""] = args;
    if (args.length <= 1) return a !== "";
    if (args.length === 2) {
      const path = at(op);
      if (a === "-z") return op === "";
      if (a === "-n") return op !== "";
      if (a === "-e") return exists(path);
      if (a === "-f") return state.files.has(path);
      if (a === "-d") return isFolder(path);
      if (a === "-s") return Boolean(state.files.get(path)?.text);
      if (a === "-r" || a === "-w" || a === "-x")
        return exists(path) && allowed(path, a === "-r" ? 4 : a === "-w" ? 2 : 1);
      throw new ShellError(`bash: [: ${a}: unary operator expected`, 2);
    }
    if (op === "=" || op === "==") return a === b;
    if (op === "!=") return a !== b;
    const [x, y] = [Number(a), Number(b)];
    if (!Number.isInteger(x) || !Number.isInteger(y) || a === "" || b === "")
      throw new ShellError(
        `bash: [: ${Number.isInteger(x) && a !== "" ? b : a}: integer expression expected`,
        2,
      );
    const table: Record<string, boolean> = {
      "-eq": x === y,
      "-ne": x !== y,
      "-lt": x < y,
      "-le": x <= y,
      "-gt": x > y,
      "-ge": x >= y,
    };
    const result = table[op];
    if (result === undefined) throw new ShellError(`bash: [: ${op}: binary operator expected`, 2);
    return result;
  };
  const symbolic = (mode: number, change: string): number => {
    let next = mode;
    for (const part of change.split(",")) {
      const found = /^([ugoa]*)([-+=])([rwx]*)$/.exec(part);
      if (!found) throw new ShellError(`chmod: invalid mode: ‘${change}’`);
      const who = !found[1] || found[1].includes("a") ? "ugo" : found[1];
      const bits = [...(found[3] ?? "")].reduce(
        (sum, letter) => sum | (letter === "r" ? 4 : letter === "w" ? 2 : 1),
        0,
      );
      for (const person of new Set(who)) {
        const shift = person === "u" ? 6 : person === "g" ? 3 : 0;
        if (found[2] === "+") next |= bits << shift;
        else if (found[2] === "-") next &= ~(bits << shift);
        else next = (next & ~(7 << shift)) | (bits << shift);
      }
    }
    return next;
  };
  const range = (list: string): ((n: number) => boolean) => {
    const parts = list.split(",").map((part) => {
      const [from = "", to] = part.split("-");
      return [
        from ? Number(from) : 1,
        to === undefined ? Number(from) : to ? Number(to) : Infinity,
      ] as const;
    });
    return (n) => parts.some(([from, to]) => n >= from && n <= to);
  };
  const letters = (set: string) =>
    set
      .replace(/\[:upper:\]/g, "A-Z")
      .replace(/\[:lower:\]/g, "a-z")
      .replace(/\[:digit:\]/g, "0-9")
      .replace(/\[:space:\]/g, " \t\n")
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t")
      .replace(/(.)-(.)/g, (_, a: string, b: string) =>
        Array.from({ length: Math.max(0, b.charCodeAt(0) - a.charCodeAt(0) + 1) }, (_x, i) =>
          String.fromCharCode(a.charCodeAt(0) + i),
        ).join(""),
      );
  const regex = (pattern: string, extended: boolean, options: string) => {
    try {
      // In basic patterns + ? | ( ) { } are plain letters, and special with a backslash.
      const source = extended
        ? pattern
        : pattern.replace(/\\?[+?|(){}]/g, (c) => (c.startsWith("\\") ? c.slice(1) : `\\${c}`));
      return new RegExp(
        source
          .replace(/\[:digit:\]/g, "0-9")
          .replace(/\[:alpha:\]/g, "A-Za-z")
          .replace(/\[:space:\]/g, "\\s"),
        options,
      );
    } catch {
      throw new ShellError(`the pattern “${pattern}” can't be read`, 2);
    }
  };

  const COMMANDS: Record<string, Run> = {
    pwd: (_, io) => void (io.out += `${state.cwd}\n`),
    whoami: (_, io) => void (io.out += `${state.user}\n`),
    hostname: (_, io) => void (io.out += "witness\n"),
    uname: (args, io) =>
      void (io.out += args.includes("-a")
        ? "Linux witness 6.8.0 x86_64 GNU/Linux\n"
        : args.includes("-r")
          ? "6.8.0\n"
          : "Linux\n"),
    true: () => 0,
    false: () => 1,
    ":": () => 0,
    clear: () => 0,
    cd: (args) => {
      const path = at(args[0] ?? HOME);
      if (args[0] === "-") {
        const old = state.env.get("OLDPWD") ?? state.cwd;
        state.env.set("OLDPWD", state.cwd);
        state.cwd = old;
        return;
      }
      if (!exists(path)) throw new ShellError(`bash: cd: ${args[0]}: No such file or directory`);
      if (!isFolder(path)) throw new ShellError(`bash: cd: ${args[0]}: Not a directory`);
      if (!allowed(path, 1)) throw new ShellError(`bash: cd: ${args[0]}: Permission denied`);
      state.env.set("OLDPWD", state.cwd);
      state.cwd = path;
    },
    echo: (args, io) => {
      const quiet = args[0] === "-n";
      const lively = args[0] === "-e";
      const text = args.slice(quiet || lively ? 1 : 0).join(" ");
      io.out +=
        (lively ? text.replace(/\\n/g, "\n").replace(/\\t/g, "\t") : text) + (quiet ? "" : "\n");
    },
    printf: (args, io) => {
      const rest = args.slice(1);
      const format = (args[0] ?? "").replace(/\\n/g, "\n").replace(/\\t/g, "\t");
      do
        io.out += format.replace(
          /%(-?\d*)(?:\.(\d+))?([sdf%])/g,
          (_, width: string, places: string | undefined, kind: string) => {
            if (kind === "%") return "%";
            const value = rest.shift() ?? "";
            const text = kind === "f" ? Number(value).toFixed(places ? Number(places) : 6) : value;
            const n = Number(width || 0);
            return n < 0 ? text.padEnd(-n) : text.padStart(n);
          },
        );
      while (rest.length && /%[-\d.]*[sdf]/.test(format));
    },
    ls: (args, io) => {
      const { on, rest } = flags(args);
      const targets = rest.length ? rest : ["."];
      const line = (path: string) => (on.has("l") ? long(path, on.has("h")) : nameOf(path));
      const singles = targets.filter((name) => {
        const path = resolveShell(state.cwd, name);
        if (!exists(real(path)))
          io.err += `ls: cannot access '${name}': No such file or directory\n`;
        return exists(real(path)) && (!isFolder(real(path)) || on.has("d"));
      });
      for (const name of singles)
        io.out += on.has("l")
          ? `${long(resolveShell(state.cwd, name), on.has("h")).replace(/\S+(?: -> .*)?$/, (end) => (end.includes("->") ? end : name))}\n`
          : `${name}\n`;
      const folders = targets.filter((name) => isFolder(at(name)) && !on.has("d"));
      const show = (path: string, title: string | null) => {
        if (!allowed(path, 4))
          throw new ShellError(
            `ls: cannot open directory '${title ?? path}': Permission denied`,
            2,
          );
        const inside = children(path).filter(
          (child) => on.has("a") || on.has("A") || !nameOf(child).startsWith("."),
        );
        if (on.has("S"))
          inside.sort(
            (a, b) =>
              (state.files.get(b)?.text.length ?? 4096) - (state.files.get(a)?.text.length ?? 4096),
          );
        if (on.has("r")) inside.reverse();
        if (title) io.out += `${io.out ? "\n" : ""}${title}:\n`;
        io.out += joined([
          ...(on.has("a")
            ? [".", ".."].map((dot) =>
                on.has("l") ? long(path, on.has("h")).replace(/\S+$/, dot) : dot,
              )
            : []),
          ...inside.map(line),
        ]);
        if (on.has("R"))
          for (const child of inside)
            if (isFolder(child)) show(child, `${title ?? "."}/${nameOf(child)}`);
      };
      for (const name of folders) show(at(name), targets.length > 1 || on.has("R") ? name : null);
      return io.err ? 2 : 0;
    },
    cat: (args, io) => {
      const { on, rest } = flags(args);
      const text = texts("cat", rest, io)
        .map((file) => file.text)
        .join("");
      io.out += on.has("n")
        ? joined(lines(text).map((row, i) => `${String(i + 1).padStart(6)}\t${row}`))
        : text;
      return io.err ? 1 : 0;
    },
    tac: (args, io) =>
      void (io.out += joined(texts("tac", args, io).flatMap((file) => lines(file.text).reverse()))),
    rev: (args, io) =>
      void (io.out += joined(
        texts("rev", args, io).flatMap((file) =>
          lines(file.text).map((row) => [...row].reverse().join("")),
        ),
      )),
    head: (args, io) => {
      const { value, rest } = flags(args, "n#");
      const n = Number(value.get("n") ?? 10);
      const files = texts("head", rest, io);
      files.forEach((file, i) => {
        if (files.length > 1) io.out += `${i ? "\n" : ""}==> ${file.name} <==\n`;
        io.out += joined(n < 0 ? lines(file.text).slice(0, n) : lines(file.text).slice(0, n));
      });
      return io.err ? 1 : 0;
    },
    tail: (args, io) => {
      const { value, rest } = flags(args, "n#");
      const given = value.get("n") ?? "10";
      for (const file of texts("tail", rest, io)) {
        const all = lines(file.text);
        io.out += joined(
          given.startsWith("+")
            ? all.slice(Number(given) - 1)
            : all.slice(Math.max(0, all.length - Number(given))),
        );
      }
      return io.err ? 1 : 0;
    },
    wc: (args, io) => {
      const { on, rest } = flags(args);
      const files = texts("wc", rest, io);
      const row = (text: string) => [
        text.split("\n").length - 1,
        text.split(/\s+/).filter(Boolean).length,
        text.length,
      ];
      const wanted = (["l", "w", "c"] as const).map((flag) => !on.size || on.has(flag));
      const counts = files.map((file) => ({ name: file.name, row: row(file.text) }));
      if (counts.length > 1)
        counts.push({
          name: "total",
          row: [0, 1, 2].map((i) => counts.reduce((sum, c) => sum + (c.row[i] ?? 0), 0)),
        });
      for (const count of counts) {
        const shown = count.row.filter((_, i) => wanted[i]).map(String);
        io.out += `${shown.length === 1 ? shown[0] : shown.map((n) => n.padStart(4)).join("")}${count.name ? ` ${count.name}` : ""}\n`;
      }
      return io.err ? 1 : 0;
    },
    mkdir: (args) => {
      const { on, rest } = flags(args, "m");
      if (!rest.length) throw new ShellError("mkdir: missing operand");
      for (const name of rest) {
        const path = at(name);
        if (exists(path)) {
          if (on.has("p") && isFolder(path)) continue;
          throw new ShellError(`mkdir: cannot create directory ‘${name}’: File exists`);
        }
        if (!isFolder(parentOf(path)) && !on.has("p"))
          throw new ShellError(
            `mkdir: cannot create directory ‘${name}’: No such file or directory`,
          );
        addFolder(state, path);
      }
    },
    rmdir: (args) => {
      for (const name of args) {
        const path = at(name);
        if (!isFolder(path))
          throw new ShellError(`rmdir: failed to remove '${name}': No such file or directory`);
        if (children(path).length)
          throw new ShellError(`rmdir: failed to remove '${name}': Directory not empty`);
        state.folders.delete(path);
      }
    },
    touch: (args) => {
      for (const name of args) if (!exists(at(name))) write("touch", name, "");
    },
    rm: (args) => {
      const { on, rest } = flags(args);
      if (!rest.length && !on.has("f")) throw new ShellError("rm: missing operand");
      for (const name of rest) {
        const path = resolveShell(state.cwd, name);
        if (state.links.delete(path)) continue;
        if (!exists(path)) {
          if (on.has("f")) continue;
          throw new ShellError(`rm: cannot remove '${name}': No such file or directory`);
        }
        if (isFolder(path) && !on.has("r") && !on.has("R"))
          throw new ShellError(`rm: cannot remove '${name}': Is a directory`);
        if (path === "/" || path === "/home" || path === HOME)
          throw new ShellError(`rm: it is dangerous to remove '${name}'`);
        for (const inside of under(path)) {
          state.files.delete(inside);
          state.folders.delete(inside);
          state.links.delete(inside);
        }
      }
    },
    cp: (args) => {
      const { on, rest } = flags(args);
      const target = rest.at(-1);
      if (rest.length < 2 || target === undefined)
        throw new ShellError("cp: missing destination file operand");
      const into = isFolder(at(target));
      if (rest.length > 2 && !into)
        throw new ShellError(`cp: target '${target}' is not a directory`);
      for (const name of rest.slice(0, -1)) {
        const from = at(name);
        const to = into ? `${at(target)}/${nameOf(from)}` : at(target);
        if (isFolder(from)) {
          if (!on.has("r") && !on.has("R") && !on.has("a"))
            throw new ShellError(`cp: -r not specified; omitting directory '${name}'`);
          for (const path of under(from)) {
            const file = state.files.get(path);
            if (file) state.files.set(to + path.slice(from.length), { ...file, owner: state.user });
            else addFolder(state, to + path.slice(from.length));
          }
        } else write("cp", into ? `${target}/${nameOf(from)}` : target, read("cp", name));
      }
    },
    mv: (args) => {
      const { rest } = flags(args);
      const target = rest.at(-1);
      if (rest.length < 2 || target === undefined)
        throw new ShellError("mv: missing destination file operand");
      const into = isFolder(at(target));
      if (rest.length > 2 && !into)
        throw new ShellError(`mv: target '${target}' is not a directory`);
      for (const name of rest.slice(0, -1)) {
        const from = at(name);
        if (!exists(from))
          throw new ShellError(`mv: cannot stat '${name}': No such file or directory`);
        const to = into ? `${at(target)}/${nameOf(from)}` : at(target);
        if (to === from) throw new ShellError(`mv: '${name}' and '${target}' are the same file`);
        if (!isFolder(parentOf(to)))
          throw new ShellError(
            `mv: cannot move '${name}' to '${target}': No such file or directory`,
          );
        for (const path of under(from)) {
          const file = state.files.get(path);
          if (file) state.files.set(to + path.slice(from.length), file);
          else state.folders.set(to + path.slice(from.length), state.folders.get(path) ?? 0o755);
          state.files.delete(path);
          state.folders.delete(path);
        }
      }
    },
    ln: (args) => {
      const { on, rest } = flags(args);
      const [target = "", name = nameOf(target)] = rest;
      const path = resolveShell(state.cwd, name);
      if (exists(path) || state.links.has(path))
        throw new ShellError(`ln: failed to create link '${name}': File exists`);
      if (on.has("s")) state.links.set(path, target);
      else {
        const file = state.files.get(at(target));
        if (!file)
          throw new ShellError(`ln: failed to access '${target}': No such file or directory`);
        // A hard link is a second name for the same file: both share one inode.
        state.files.set(path, file);
      }
    },
    chmod: (args) => {
      const recursive = args[0] === "-R";
      const [mode = "", ...names] = recursive ? args.slice(1) : args;
      if (!names.length) throw new ShellError("chmod: missing operand");
      for (const name of names) {
        if (!exists(at(name)))
          throw new ShellError(`chmod: cannot access '${name}': No such file or directory`);
        for (const path of recursive ? under(at(name)) : [at(name)]) {
          const file = state.files.get(path);
          if (file && file.owner !== state.user && state.user !== "root")
            throw new ShellError(
              `chmod: changing permissions of '${name}': Operation not permitted`,
            );
          const now = file?.mode ?? state.folders.get(path) ?? 0;
          const next = /^[0-7]{3,4}$/.test(mode)
            ? parseInt(mode.slice(-3), 8)
            : symbolic(now, mode);
          if (file) file.mode = next;
          else state.folders.set(path, next);
        }
      }
    },
    stat: (args, io) => {
      const name = args.at(-1) ?? "";
      const path = at(name);
      if (!exists(path))
        throw new ShellError(`stat: cannot statx '${name}': No such file or directory`);
      const mode = state.files.get(path)?.mode ?? state.folders.get(path) ?? 0;
      if (args[0] === "-c")
        io.out += `${(args[1] ?? "")
          .replace("%a", mode.toString(8))
          .replace("%s", String(state.files.get(path)?.text.length ?? 4096))
          .replace("%n", name)
          .replace("%U", state.files.get(path)?.owner ?? "root")}\n`;
      else
        io.out += `  File: ${name}\n  Size: ${state.files.get(path)?.text.length ?? 4096}\nAccess: (0${mode.toString(8)}/${isFolder(path) ? "d" : "-"}${modeText(mode)})\n`;
    },
    grep: (args, io) => {
      const { on, value, rest } = flags(args, "eABCm");
      const pattern = value.get("e") ?? rest.shift() ?? "";
      let source = on.has("F") ? pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : pattern;
      if (on.has("w"))
        source = on.has("E") || on.has("F") ? `\\b(${source})\\b` : `\\b\\(${source}\\)\\b`;
      const rule = regex(source, on.has("E") || on.has("F"), on.has("i") ? "gi" : "g");
      let files = rest;
      if (on.has("r") || on.has("R"))
        files = (rest.length ? rest : ["."]).flatMap((name) =>
          under(at(name))
            .filter((path) => state.files.has(path))
            .map((path) =>
              path === at(name) ? name : `${name.replace(/\/$/, "")}${path.slice(at(name).length)}`,
            ),
        );
      const named = files.length > 1 && !on.has("h");
      let hits = 0;
      for (const file of texts("grep", files, io)) {
        const all = lines(file.text);
        const found = all.map((row) => {
          rule.lastIndex = 0;
          return rule.test(row) !== on.has("v");
        });
        const count = found.filter(Boolean).length;
        hits += count;
        const tag = named || on.has("H") ? `${file.name}:` : "";
        if (on.has("q")) continue;
        if (on.has("c")) io.out += `${tag}${count}\n`;
        else if (on.has("l")) io.out += count ? `${file.name}\n` : "";
        else {
          const [before, after] = [
            Number(value.get("B") ?? value.get("C") ?? 0),
            Number(value.get("A") ?? value.get("C") ?? 0),
          ];
          let left = Number(value.get("m") ?? Infinity);
          all.forEach((row, i) => {
            const near = found.slice(Math.max(0, i - after), i + before + 1).some(Boolean);
            if (!near || (found[i] && left-- <= 0)) return;
            const mark = found[i] ? ":" : "-";
            const head = `${tag ? tag.slice(0, -1) + mark : ""}${on.has("n") ? `${i + 1}${mark}` : ""}`;
            if (on.has("o"))
              for (const [match] of row.matchAll(rule)) io.out += `${head}${match}\n`;
            else io.out += `${head}${row}\n`;
          });
        }
      }
      return io.err ? 2 : hits ? 0 : 1;
    },
    sort: (args, io) => {
      const { on, value, rest } = flags(args, "kto");
      const key = value.get("k");
      const [from, to] = (key ?? "").split(",").map((part) => parseInt(part, 10));
      const numeric = on.has("n") || /n/.test(key ?? "");
      const down = on.has("r") || /r/.test(key ?? "");
      const pick = (row: string) => {
        if (!key) return row;
        const cells = value.has("t") ? row.split(value.get("t") ?? "") : row.trim().split(/\s+/);
        return cells.slice((from ?? 1) - 1, to || undefined).join(" ");
      };
      const read1 = (row: string) => parseFloat(pick(row)) || 0;
      let rows = texts("sort", rest, io).flatMap((file) => lines(file.text));
      const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
      const fold = (row: string) => (on.has("f") ? row.toLowerCase() : row);
      rows = rows.sort((a, b) => {
        const by = numeric ? read1(a) - read1(b) : order(fold(pick(a)), fold(pick(b)));
        return (down ? -1 : 1) * (by || ((key || numeric) && !on.has("s") ? order(a, b) : 0));
      });
      if (on.has("u"))
        rows = rows.filter(
          (row, i) =>
            !i ||
            (numeric
              ? read1(row) !== read1(rows[i - 1] ?? "")
              : pick(row) !== pick(rows[i - 1] ?? "")),
        );
      const text = joined(rows);
      if (value.has("o")) write("sort", value.get("o") ?? "", text);
      else io.out += text;
      return io.err ? 2 : 0;
    },
    uniq: (args, io) => {
      const { on, rest } = flags(args);
      const groups: [string, number][] = [];
      for (const row of lines(texts("uniq", rest.slice(0, 1), io)[0]?.text ?? "")) {
        const last = groups.at(-1);
        if (last && (on.has("i") ? last[0].toLowerCase() === row.toLowerCase() : last[0] === row))
          last[1] += 1;
        else groups.push([row, 1]);
      }
      const kept = groups.filter(([, n]) => (on.has("d") ? n > 1 : on.has("u") ? n === 1 : true));
      io.out += joined(
        kept.map(([row, n]) => (on.has("c") ? `${String(n).padStart(7)} ${row}` : row)),
      );
    },
    cut: (args, io) => {
      const { value, on, rest } = flags(args, "dfc");
      const keep = range(value.get("f") ?? value.get("c") ?? "");
      const between = value.get("d") ?? "\t";
      if (!value.has("f") && !value.has("c"))
        throw new ShellError("cut: you must specify a list of bytes, characters, or fields");
      io.out += joined(
        texts("cut", rest, io).flatMap((file) =>
          lines(file.text).flatMap((row) => {
            if (value.has("c")) return [[...row].filter((_, i) => keep(i + 1)).join("")];
            if (!row.includes(between)) return on.has("s") ? [] : [row];
            return [
              row
                .split(between)
                .filter((_, i) => keep(i + 1))
                .join(between),
            ];
          }),
        ),
      );
    },
    tr: (args, io) => {
      const { on, rest } = flags(args);
      const from = letters(rest[0] ?? "");
      const to = letters(rest[1] ?? "");
      const has = (c: string) => from.includes(c) !== on.has("c");
      let out = "";
      for (const c of io.in) {
        if (on.has("d")) {
          if (!has(c)) out += c;
          continue;
        }
        const next =
          to && has(c)
            ? on.has("c")
              ? (to.at(-1) ?? "")
              : (to[from.indexOf(c)] ?? to.at(-1) ?? "")
            : c;
        if (on.has("s") && out.at(-1) === next && (to || from).includes(next)) continue;
        out += next;
      }
      io.out += out;
    },
    sed: (args, io) => {
      const { on, value, rest } = flags(args, "e");
      const program = value.get("e") ?? rest.shift() ?? "";
      const inPlace = on.has("i");
      const parts = program.split(/;(?=\s*(?:\d|s|\/|\$))/).map((part) => part.trim());
      const extended = on.has("E") || on.has("r");
      const edit = (text: string) => {
        const all = lines(text);
        const out: string[] = [];
        all.forEach((line, i) => {
          let row = line;
          let gone = false;
          for (const part of parts) {
            const found =
              /^(?:(\d+|\$)(?:,(\d+|\$))?|\/((?:[^/\\]|\\.)*)\/)?\s*(!?)(p|d|s(.).*)$/s.exec(part);
            if (!found) throw new ShellError(`sed: can't read the command “${part}”`);
            const n = (text1: string) => (text1 === "$" ? all.length : Number(text1));
            let here = true;
            if (found[1]) here = i + 1 >= n(found[1]) && i + 1 <= n(found[2] ?? found[1]);
            if (found[3] !== undefined) here = regex(found[3], extended, "").test(row);
            if (here === Boolean(found[4])) continue;
            const what = found[5] ?? "";
            if (what === "d") gone = true;
            else if (what === "p") out.push(row);
            else {
              const mark = what[1] ?? "/";
              const [, pattern = "", to = "", options = ""] = what.split(
                new RegExp(`(?<!\\\\)${mark.replace(/[|.*+?^$()[\]{}\\/]/g, "\\$&")}`),
              );
              const rule = regex(
                pattern.replaceAll(`\\${mark}`, mark),
                extended,
                `${options.includes("g") ? "g" : ""}${/i/i.test(options) ? "i" : ""}`,
              );
              row = row.replace(rule, (...m: unknown[]) =>
                to
                  .replaceAll(`\\${mark}`, mark)
                  .replace(/\\(\d)|\\n|(?<!\\)&|\\&/g, (x, d?: string) =>
                    d !== undefined
                      ? String(m[Number(d)] ?? "")
                      : x === "\\n"
                        ? "\n"
                        : x === "\\&"
                          ? "&"
                          : String(m[0]),
                  ),
              );
            }
          }
          if (!gone && !on.has("n")) out.push(row);
        });
        return joined(out);
      };
      for (const file of texts("sed", rest, io)) {
        if (inPlace) write("sed", file.name, edit(file.text));
        else io.out += edit(file.text);
      }
      return io.err ? 2 : 0;
    },
    awk: (args, io) => {
      const { value, rest } = flags(args, "Fv");
      const program = rest.shift() ?? "";
      const vars = new Map<string, string | number>([
        ["FS", value.get("F") ?? " "],
        ["OFS", " "],
      ]);
      const given = /^(\w+)=(.*)$/.exec(value.get("v") ?? "");
      if (given) vars.set(given[1] ?? "", given[2] ?? "");
      const files = texts("awk", rest, io);
      io.out += awk(
        program,
        files.flatMap((file) => lines(file.text)),
        vars,
      );
      return io.err ? 2 : 0;
    },
    find: (args, io) => {
      const start = args.findIndex((arg) => arg.startsWith("-") || arg === "!");
      const roots = start === 0 ? ["."] : start < 0 ? args : args.slice(0, start);
      const tests = start < 0 ? [] : args.slice(start);
      let act: "print" | "delete" | string[] = "print";
      const checks: ((path: string, depth: number) => boolean)[] = [];
      for (let i = 0; i < tests.length; i += 1) {
        const not = tests[i] === "!" || tests[i] === "-not";
        if (not) i += 1;
        const name = tests[i];
        const wanted = tests[i + 1] ?? "";
        const add = (check: (path: string, depth: number) => boolean) => {
          checks.push(not ? (path, depth) => !check(path, depth) : check);
          i += 1;
        };
        if (name === "-name" || name === "-iname") {
          const rule = new RegExp(globRule(wanted).source, name === "-iname" ? "i" : "");
          add((path) => rule.test(nameOf(path)));
        } else if (name === "-type")
          add((path) =>
            wanted === "d"
              ? isFolder(path)
              : wanted === "l"
                ? state.links.has(path)
                : state.files.has(path),
          );
        else if (name === "-size") {
          const [, sign = "", n = "0", unit = "b"] = /^([-+]?)(\d+)([ckM]?)$/.exec(wanted) ?? [];
          const bytes =
            Number(n) * (unit === "k" ? 1024 : unit === "M" ? 1_048_576 : unit === "c" ? 1 : 512);
          add((path) => {
            const size = state.files.get(path)?.text.length ?? 4096;
            return sign === "+" ? size > bytes : sign === "-" ? size < bytes : size === bytes;
          });
        } else if (name === "-maxdepth") add((_, depth) => depth <= Number(wanted));
        else if (name === "-perm")
          add(
            (path) =>
              (state.files.get(path)?.mode ?? state.folders.get(path)) === parseInt(wanted, 8),
          );
        else if (name === "-empty") {
          const check = (path: string) =>
            isFolder(path) ? !children(path).length : !state.files.get(path)?.text;
          checks.push(not ? (path) => !check(path) : check);
        } else if (name === "-delete") act = "delete";
        else if (name === "-exec") {
          const end = tests.findIndex((arg, j) => j > i && (arg === ";" || arg === "+"));
          act = tests.slice(i + 1, end < 0 ? undefined : end);
          i = end < 0 ? tests.length : end;
        } else if (name === "-print") act = "print";
        else throw new ShellError(`find: unknown predicate ‘${name}’`);
      }
      for (const root of roots) {
        const base = at(root);
        if (!exists(base)) throw new ShellError(`find: ‘${root}’: No such file or directory`);
        const found = under(base).filter((path) =>
          checks.every((check) =>
            check(path, path === base ? 0 : path.slice(base.length).split("/").length - 1),
          ),
        );
        for (const path of found) {
          const shown =
            path === base
              ? root
              : `${root === "/" ? "" : root.replace(/\/$/, "")}${path.slice(base === "/" ? 0 : base.length)}`;
          if (act === "print") io.out += `${shown}\n`;
          else if (act === "delete") COMMANDS["rm"]?.(["-r", path], io);
          else
            command1(
              act.map((arg) => arg.replace("{}", shown)),
              io,
            );
        }
      }
    },
    xargs: (args, io) => {
      const { value, rest } = flags(args, "nI");
      const items = value.has("I") ? lines(io.in) : io.in.split(/\s+/).filter(Boolean);
      const base = rest.length ? rest : ["echo"];
      const holder = value.get("I");
      if (holder)
        for (const item of items)
          command1(
            base.map((arg) => arg.replaceAll(holder, item)),
            io,
          );
      else {
        const size = Number(value.get("n") ?? items.length) || 1;
        for (let i = 0; i < items.length; i += size)
          command1([...base, ...items.slice(i, i + size)], {
            in: "",
            get out() {
              return io.out;
            },
            set out(text) {
              io.out = text;
            },
            get err() {
              return io.err;
            },
            set err(text) {
              io.err = text;
            },
          });
      }
    },
    tee: (args, io) => {
      const { on, rest } = flags(args);
      for (const name of rest)
        write("tee", name, (on.has("a") ? (state.files.get(at(name))?.text ?? "") : "") + io.in);
      io.out += io.in;
    },
    seq: (args, io) => {
      const [a = 1, b, c] = args.map(Number);
      const [from, step, to] =
        c !== undefined ? [a, b ?? 1, c] : b !== undefined ? [a, 1, b] : [1, 1, a];
      const list: string[] = [];
      for (let i = from; step > 0 ? i <= to : i >= to; i += step || 1) {
        tick();
        list.push(String(i));
      }
      io.out += joined(list);
    },
    diff: (args, io) => {
      const [a, b] = args
        .filter((arg) => !arg.startsWith("-"))
        .map((name) => lines(read("diff", name)));
      const size = Math.max(a?.length ?? 0, b?.length ?? 0);
      let same = true;
      for (let i = 0; i < size; i += 1) {
        if (a?.[i] === b?.[i]) continue;
        same = false;
        io.out += `${i + 1}${a?.[i] === undefined ? "a" : b?.[i] === undefined ? "d" : "c"}${i + 1}\n${a?.[i] === undefined ? "" : `< ${a[i]}\n`}${a?.[i] !== undefined && b?.[i] !== undefined ? "---\n" : ""}${b?.[i] === undefined ? "" : `> ${b[i]}\n`}`;
      }
      return same ? 0 : 1;
    },
    ps: (args, io) => {
      const all = args.some((arg) => /a|e|x/.test(arg));
      const shown = state.processes.filter((process) => all || process.user === state.user);
      const wide = args.some((arg) => /u/.test(arg));
      io.out += wide ? "USER       PID %CPU %MEM COMMAND\n" : "  PID COMMAND\n";
      for (const p of shown)
        io.out += wide
          ? `${p.user.padEnd(8)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${p.command}\n`
          : `${String(p.pid).padStart(5)} ${p.command}\n`;
    },
    pgrep: (args, io) => {
      const pattern = args.at(-1) ?? "";
      const found = state.processes.filter((process) => process.command.includes(pattern));
      io.out += joined(found.map((process) => String(process.pid)));
      return found.length ? 0 : 1;
    },
    kill: (args) => kill(args),
    pkill: (args) => {
      const pattern = args.at(-1) ?? "";
      const found = state.processes.filter(
        (process) =>
          process.command.includes(pattern) && process.user === state.user && process.pid !== 214,
      );
      if (!found.length) return 1;
      return kill([...args.slice(0, -1), ...found.map((process) => String(process.pid))]);
    },
    du: (args, io) => {
      const { on, rest } = flags(args, "d");
      for (const name of rest.length ? rest : ["."]) {
        const paths = on.has("s")
          ? [at(name)]
          : under(at(name))
              .filter((path) => isFolder(path))
              .reverse();
        for (const path of paths)
          io.out += `${on.has("h") ? human(sizeOf(path)) : on.has("b") ? sizeOf(path) : Math.ceil(sizeOf(path) / 1024)}\t${path === at(name) ? name : `${name}${path.slice(at(name).length)}`}\n`;
      }
    },
    df: (_, io) =>
      void (io.out +=
        "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        40G   27G   11G  71% /\ntmpfs           3.9G     0  3.9G   0% /dev/shm\n"),
    free: (_, io) =>
      void (io.out +=
        "               total        used        free\nMem:            7.7G        4.1G        1.2G\nSwap:           2.0G        256M        1.7G\n"),
    env: (_, io) =>
      void (io.out += joined([...state.env].map(([key, value]) => `${key}=${value}`))),
    export: (args) => {
      for (const arg of args) {
        const [name = "", ...rest] = arg.split("=");
        if (rest.length) state.env.set(name, rest.join("="));
      }
    },
    unset: (args) => void args.forEach((name) => state.env.delete(name)),
    basename: (args, io) =>
      void (io.out += `${nameOf((args[0] ?? "").replace(/\/$/, "")).replace(new RegExp(`${(args[1] ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), "")}\n`),
    dirname: (args, io) =>
      void (io.out += `${(args[0] ?? "").includes("/") ? parentOf(args[0] ?? "") : "."}\n`),
    which: (args, io) => {
      const found = args.filter((name) => COMMANDS[name]);
      io.out += joined(found.map((name) => `/usr/bin/${name}`));
      return found.length === args.length ? 0 : 1;
    },
    test: (args) => (test(args) ? 0 : 1),
    "[": (args) => {
      if (args.at(-1) !== "]") throw new ShellError("bash: [: missing `]'", 2);
      return test(args.slice(0, -1)) ? 0 : 1;
    },
    "[[": (args) => (test(args.slice(0, -1)) ? 0 : 1),
    sleep: () => 0,
    help: (_, io) =>
      void (io.out += `Commands here: ${Object.keys(COMMANDS)
        .filter((name) => /^[a-z]/.test(name))
        .sort()
        .join(" ")}\n`),
    man: (args, io) => {
      const about = MANUAL[args[0] ?? ""];
      if (!about) throw new ShellError(`No manual entry for ${args[0] ?? ""}`, 16);
      io.out += `${args[0]}: ${about}\n`;
    },
    bash: (args, io) => {
      if (args[0] === "-c") return script(parse(args[1] ?? ""), io, ["bash", ...args.slice(2)]);
      const [name = ""] = args;
      return script(parse(read("bash", name)), io, args);
    },
  };

  /** One command, its words already expanded. */
  const command1 = (args: string[], io: Io): number => {
    tick();
    const [name = "", ...rest] = args;
    const own = name.includes("/") ? at(name) : "";
    if (own) {
      if (!state.files.has(own))
        throw new ShellError(
          `bash: ${name}: ${isFolder(own) ? "Is a directory" : "No such file or directory"}`,
          isFolder(own) ? 126 : 127,
        );
      if (!allowed(own, 1)) throw new ShellError(`bash: ${name}: Permission denied`, 126);
      return script(parse(state.files.get(own)?.text ?? ""), io, args);
    }
    const run = COMMANDS[name === "sh" || name === "source" || name === "." ? "bash" : name];
    if (!run) throw new ShellError(`${name}: command not found`, 127);
    return run(rest, io) || 0;
  };
  const simple = (node: Extract<Command, { kind: "simple" }>, io: Io, args: string[]): number => {
    const words = [...node.words];
    const sets: [string, string][] = [];
    while (words.length) {
      const first = words[0]?.[0];
      const found = first && !first.quote ? /^([A-Za-z_]\w*)=(.*)$/s.exec(first.text) : null;
      if (!found) break;
      const rest: Word = [{ text: found[2] ?? "", quote: "" }, ...(words[0]?.slice(1) ?? [])];
      sets.push([
        found[1] ?? "",
        rest
          .map((piece) => (piece.quote === "'" ? piece.text : variables(piece.text, args)))
          .join(""),
      ]);
      words.shift();
    }
    const before = state.status;
    const given = words.flatMap((word) => expand(word, args));
    const inner: Io = { in: io.in, out: "", err: "" };
    let status = 0;
    try {
      for (const redirect of node.redirects)
        if (redirect.op === "<") inner.in = read("bash", expand(redirect.to, args)[0] ?? "");
      // `> file` empties the file before the command runs, whatever the command does.
      for (const redirect of node.redirects)
        if (redirect.op === ">" || redirect.op === "2>")
          write("bash", expand(redirect.to, args)[0] ?? "", "");
      for (const [name, value] of sets) state.env.set(name, value);
      state.status = before;
      if (given.length) status = command1(given, inner);
    } catch (error) {
      if (!(error instanceof ShellError)) throw error;
      if (error.status === 124) throw error;
      inner.err += `${error.message}\n`;
      status = error.status;
    }
    const mixed = node.redirects.some((redirect) => redirect.op === "2>&1");
    if (mixed) {
      inner.out += inner.err;
      inner.err = "";
    }
    for (const redirect of node.redirects) {
      if (redirect.op === "<" || redirect.op === "2>&1") continue;
      const name = expand(redirect.to, args)[0] ?? "";
      const text = redirect.op === "2>" ? inner.err : inner.out;
      const old = redirect.op === ">>" ? (state.files.get(at(name))?.text ?? "") : "";
      try {
        write("bash", name, old + text);
      } catch (error) {
        if (!(error instanceof ShellError)) throw error;
        io.err += `${error.message}\n`;
        status = 1;
      }
      if (redirect.op === "2>") inner.err = "";
      else inner.out = "";
    }
    io.out += inner.out;
    io.err += inner.err;
    return status;
  };
  const compound = (node: Command, io: Io, args: string[]): number => {
    if (node.kind === "simple") return simple(node, io, args);
    let status = 0;
    if (node.kind === "for") {
      for (const item of node.items.flatMap((word) => expand(word, args))) {
        tick();
        state.env.set(node.name, item);
        status = script(node.body, io, args);
      }
      return status;
    }
    if (node.kind === "while") {
      const input = { ...io };
      for (;;) {
        tick();
        // `while read line` takes one line of the input each time round.
        const reads = readsLine(node.test);
        if (reads) {
          if (!input.in) break;
          const cut = input.in.indexOf("\n");
          state.env.set(reads, cut < 0 ? input.in : input.in.slice(0, cut));
          input.in = cut < 0 ? "" : input.in.slice(cut + 1);
        } else if ((script(node.test, io, args) === 0) === node.until) break;
        status = script(node.body, io, args);
      }
      return status;
    }
    for (const { test: check, body } of node.branches)
      if (script(check, io, args) === 0) return script(body, io, args);
    return script(node.other, io, args);
  };
  const readsLine = (test1: Script): string | null => {
    const command = test1.length === 1 ? test1[0]?.pipeline.commands[0] : undefined;
    if (command?.kind !== "simple" || command.words[0]?.[0]?.text !== "read") return null;
    return command.words.at(-1)?.[0]?.text ?? null;
  };
  const script = (nodes: Script, io: Io, args: string[]): number => {
    let go = true;
    for (const { pipeline, next } of nodes) {
      if (go) {
        let through = io.in;
        let status = 0;
        pipeline.commands.forEach((command, i) => {
          const last = i === pipeline.commands.length - 1;
          const inner: Io = { in: through, out: "", err: "" };
          status = compound(command, inner, args);
          io.err += inner.err;
          if (io === top) {
            say(inner.err, true);
            if (last) say(inner.out, false);
          }
          if (last) io.out += inner.out;
          through = inner.out;
        });
        state.status = pipeline.not ? Number(status === 0) : status;
      }
      go =
        next === ";"
          ? true
          : next === "&&"
            ? go && state.status === 0
            : go
              ? state.status !== 0
              : false;
      if (next === "||" && !go && state.status === 0) go = false;
    }
    return state.status;
  };

  const top: Io = { in: "", out: "", err: "" };
  try {
    script(parse(source), top, ["bash"]);
  } catch (error) {
    if (!(error instanceof ShellError)) throw error;
    say(`bash: ${error.message.replace(/^bash: /, "")}\n`, true);
    state.status = error.status;
  }
  return {
    output: output.slice(0, MAX_OUTPUT),
    stdout: stdout.slice(0, MAX_OUTPUT),
    status: state.status,
  };
}

const MANUAL: Record<string, string> = {
  ls: "list a folder. -l details, -a hidden files, -h readable sizes",
  cd: "change folder. cd .. goes up, cd alone goes home",
  grep: "print lines that match. -i any case, -v the others, -c count, -n numbers, -r in folders",
  chmod: "change who may read (r), write (w) and run (x) a file: chmod 644 f, chmod u+x f",
  ps: "list processes. ps aux shows everyone's",
  kill: "ask a process to stop. kill -9 stops it without asking",
  find: "search folders: find . -name '*.log' -type f",
  sort: "sort lines. -n as numbers, -r the other way, -k2 by the second column",
  uniq: "drop repeats that stand next to each other. -c counts them",
  cut: "keep columns: cut -d, -f1,3",
  awk: "work with columns: awk '{print $1}'",
  sed: "edit lines: sed 's/old/new/g'",
};

/* ----------------------------------------------------------------------------------- awk */

/** The part of awk people use on one line: patterns, fields, sums, counts in arrays, BEGIN and END. */
function awk(program: string, rows: string[], vars: Map<string, string | number>): string {
  type Tok = { kind: "num" | "str" | "re" | "id" | "op"; text: string };
  const toks: Tok[] = [];
  let rest = program;
  while (rest.trim()) {
    rest = rest.trimStart();
    const before = toks.at(-1);
    const operand = before && (before.kind !== "op" || before.text === ")" || before.text === "]");
    const m = /^(\d+\.?\d*)/.exec(rest)
      ? (["num", RegExp.$1, RegExp.$1.length] as const)
      : /^"((?:[^"\\]|\\.)*)"/.exec(rest)
        ? ([
            "str",
            RegExp.$1.replace(/\\n/g, "\n").replace(/\\t/g, "\t"),
            RegExp.$1.length + 2,
          ] as const)
        : !operand && /^\/((?:[^/\\]|\\.)*)\//.exec(rest)
          ? (["re", RegExp.$1, RegExp.$1.length + 2] as const)
          : /^([A-Za-z_]\w*)/.exec(rest)
            ? (["id", RegExp.$1, RegExp.$1.length] as const)
            : /^(\+\+|--|\+=|-=|\*=|==|!=|<=|>=|&&|\|\||!~|[-+*/%<>=!~(){}[\],;$])/.exec(rest)
              ? (["op", RegExp.$1, RegExp.$1.length] as const)
              : null;
    if (!m) throw new ShellError(`awk: can't read “${rest.slice(0, 12)}”`, 2);
    toks.push({ kind: m[0], text: m[1] });
    rest = rest.slice(m[2]);
  }
  type V = string | number;
  type E = () => V;
  type S = () => void;
  let i = 0;
  let fields: string[] = [];
  let line = "";
  const arrays = new Map<string, Map<string, V>>();
  let out = "";
  const is = (text: string) => toks[i]?.kind === "op" && toks[i]?.text === text;
  const eat = (text: string) => {
    if (!is(text)) throw new ShellError(`awk: “${text}” is missing`, 2);
    i += 1;
  };
  const n = (v: V) => (typeof v === "number" ? v : parseFloat(v) || 0);
  const s = (v: V) =>
    typeof v === "number" ? String(Number.isInteger(v) ? v : Number(v.toPrecision(6))) : v;
  const numeric = (v: V) => typeof v === "number" || (v.trim() !== "" && !Number.isNaN(Number(v)));
  const array = (name: string) => {
    if (!arrays.has(name)) arrays.set(name, new Map());
    return arrays.get(name)!;
  };
  type Place = { get: E; set: (v: V) => void };
  const place = (): Place => {
    if (is("$")) {
      i += 1;
      const at =
        toks[i]?.kind === "num" || toks[i]?.kind === "id"
          ? toks[i]?.kind === "num"
            ? (
                (k) => () =>
                  k
              )(Number(toks[i++]?.text))
            : place().get
          : atom();
      return {
        get: () => (n(at()) === 0 ? line : (fields[n(at()) - 1] ?? "")),
        set: (v) => {
          fields[n(at()) - 1] = s(v);
          line = fields.join(s(vars.get("OFS") ?? " "));
        },
      };
    }
    const name = toks[i++]?.text ?? "";
    if (is("[")) {
      i += 1;
      const key = expr();
      eat("]");
      return {
        get: () => array(name).get(s(key())) ?? "",
        set: (v) => void array(name).set(s(key()), v),
      };
    }
    return { get: () => vars.get(name) ?? "", set: (v) => void vars.set(name, v) };
  };
  const atom = (): E => {
    const tok = toks[i];
    if (!tok) throw new ShellError("awk: the program stops too early", 2);
    if (tok.kind === "num") return (i++, () => Number(tok.text));
    if (tok.kind === "str") return (i++, () => tok.text);
    if (tok.kind === "re") {
      i += 1;
      const rule = new RegExp(tok.text);
      return () => Number(rule.test(line));
    }
    if (is("(")) {
      i += 1;
      const inside = expr();
      eat(")");
      return inside;
    }
    if (is("!")) {
      i += 1;
      const of = atom();
      return () => Number(!truth(of()));
    }
    if (is("-")) {
      i += 1;
      const of = atom();
      return () => -n(of());
    }
    if (is("++") || is("--")) {
      const by = is("++") ? 1 : -1;
      i += 1;
      const target = place();
      return () => {
        target.set(n(target.get()) + by);
        return target.get();
      };
    }
    if (tok.kind === "id" && toks[i + 1]?.text === "(") {
      i += 2;
      const args: E[] = [];
      while (!is(")")) {
        args.push(expr());
        if (is(",")) i += 1;
      }
      i += 1;
      const [a, b, c] = args;
      const at = (e: E | undefined, or: V = "") => (e ? e() : or);
      const table: Record<string, E> = {
        length: () => s(at(a, line)).length,
        toupper: () => s(at(a)).toUpperCase(),
        tolower: () => s(at(a)).toLowerCase(),
        int: () => Math.trunc(n(at(a))),
        substr: () => s(at(a)).substr(n(at(b)) - 1, c ? n(c()) : undefined),
        index: () => s(at(a)).indexOf(s(at(b))) + 1,
      };
      const run = table[tok.text];
      if (!run) throw new ShellError(`awk: there's no function ${tok.text} here`, 2);
      return run;
    }
    if (tok.kind === "op" && !is("$"))
      throw new ShellError(`awk: “${tok.text}” can't stand here`, 2);
    const target = place();
    if (is("++") || is("--")) {
      const by = is("++") ? 1 : -1;
      i += 1;
      return () => {
        const old = n(target.get());
        target.set(old + by);
        return old;
      };
    }
    if (is("=") || is("+=") || is("-=") || is("*=")) {
      const op = toks[i++]?.text;
      const value = expr();
      return () => {
        const v = value();
        target.set(
          op === "="
            ? v
            : op === "+="
              ? n(target.get()) + n(v)
              : op === "-="
                ? n(target.get()) - n(v)
                : n(target.get()) * n(v),
        );
        return target.get();
      };
    }
    return target.get;
  };
  const truth = (v: V) =>
    typeof v === "number" ? v !== 0 : v !== "" && !(numeric(v) && Number(v) === 0);
  const LEVEL = [
    ["||"],
    ["&&"],
    ["~", "!~", "==", "!=", "<", ">", "<=", ">="],
    [" "],
    ["+", "-"],
    ["*", "/", "%"],
  ];
  const level = (l: number): E => {
    const ops = LEVEL[l];
    if (!ops) return atom();
    let left = level(l + 1);
    for (;;) {
      const tok = toks[i];
      if (ops[0] === " ") {
        // Two values side by side are joined.
        if (
          !tok ||
          !(tok.kind !== "op" || tok.text === "$" || tok.text === "(") ||
          tok.text === "in"
        )
          return left;
        const [a, b] = [left, level(l + 1)];
        left = () => s(a()) + s(b());
        continue;
      }
      if (!tok || tok.kind !== "op" || !ops.includes(tok.text)) return left;
      i += 1;
      const a = left;
      const re =
        (tok.text === "~" || tok.text === "!~") && toks[i]?.kind === "re"
          ? new RegExp(toks[i++]?.text ?? "")
          : null;
      const b = re ? () => "" : level(l + 1);
      const op = tok.text;
      left = () => {
        if (op === "||") return Number(truth(a()) || truth(b()));
        if (op === "&&") return Number(truth(a()) && truth(b()));
        const x = a();
        if (op === "~" || op === "!~")
          return Number((re ?? new RegExp(s(b()))).test(s(x)) === (op === "~"));
        const y = b();
        if (op === "+") return n(x) + n(y);
        if (op === "-") return n(x) - n(y);
        if (op === "*") return n(x) * n(y);
        if (op === "%") return n(x) % n(y);
        if (op === "/") {
          if (!n(y)) throw new ShellError("awk: division by zero attempted", 2);
          return n(x) / n(y);
        }
        const c = numeric(x) && numeric(y) ? n(x) - n(y) : s(x) < s(y) ? -1 : s(x) > s(y) ? 1 : 0;
        return Number(
          op === "=="
            ? c === 0
            : op === "!="
              ? c !== 0
              : op === "<"
                ? c < 0
                : op === ">"
                  ? c > 0
                  : op === "<="
                    ? c <= 0
                    : c >= 0,
        );
      };
    }
  };
  const expr = (): E => level(0);
  const body = (): S => {
    if (is("{")) {
      i += 1;
      const list: S[] = [];
      while (!is("}")) {
        if (is(";")) i += 1;
        else list.push(body());
      }
      i += 1;
      return () => list.forEach((run) => run());
    }
    const tok = toks[i];
    if (tok?.text === "print" || tok?.text === "printf") {
      i += 1;
      const args: E[] = [];
      while (toks[i] && !is(";") && !is("}")) {
        args.push(expr());
        if (is(",")) i += 1;
      }
      if (tok.text === "print")
        return () =>
          void (out += `${args.length ? args.map((a) => s(a())).join(s(vars.get("OFS") ?? " ")) : line}\n`);
      return () => {
        const values = args.slice(1).map((a) => a());
        out += s(args[0]?.() ?? "").replace(
          /%(-?\d*)(?:\.(\d+))?([sdf%])/g,
          (_, width: string, places: string | undefined, kind: string) => {
            if (kind === "%") return "%";
            const v = values.shift() ?? "";
            const text =
              kind === "d"
                ? String(Math.trunc(n(v)))
                : kind === "f"
                  ? n(v).toFixed(places ? Number(places) : 6)
                  : s(v);
            return Number(width) < 0
              ? text.padEnd(-Number(width))
              : text.padStart(Number(width || 0));
          },
        );
      };
    }
    if (tok?.text === "if") {
      i += 1;
      eat("(");
      const test = expr();
      eat(")");
      const yes = body();
      if (is(";")) i += 1;
      let no: S = () => undefined;
      if (toks[i]?.text === "else") {
        i += 1;
        no = body();
      }
      return () => (truth(test()) ? yes() : no());
    }
    if (tok?.text === "for") {
      i += 1;
      eat("(");
      const name = toks[i]?.text ?? "";
      if (toks[i + 1]?.text !== "in")
        throw new ShellError("awk: only “for (key in array)” works here", 2);
      const over = toks[i + 2]?.text ?? "";
      i += 3;
      eat(")");
      const each = body();
      return () => {
        for (const key of [...array(over).keys()].sort()) {
          vars.set(name, key);
          each();
        }
      };
    }
    const run = expr();
    return () => void run();
  };
  const rules: { when: "BEGIN" | "END" | E | null; run: S }[] = [];
  while (i < toks.length) {
    if (is(";")) {
      i += 1;
      continue;
    }
    let when: (typeof rules)[number]["when"] = null;
    if (toks[i]?.text === "BEGIN" || toks[i]?.text === "END")
      when = toks[i++]?.text as "BEGIN" | "END";
    else if (!is("{")) when = expr();
    rules.push({ when, run: is("{") ? body() : () => void (out += `${line}\n`) });
  }
  for (const rule of rules) if (rule.when === "BEGIN") rule.run();
  rows.forEach((row, at) => {
    line = row;
    const between = s(vars.get("FS") ?? " ");
    fields =
      between === " "
        ? row.trim().split(/\s+/).filter(Boolean)
        : between.length === 1
          ? row.split(between)
          : row.split(new RegExp(between));
    vars.set("NR", at + 1);
    vars.set("NF", fields.length);
    for (const rule of rules)
      if (rule.when === null || (typeof rule.when === "function" && truth(rule.when()))) rule.run();
  });
  for (const rule of rules) if (rule.when === "END") rule.run();
  return out;
}

/** Everything a check may compare after a script: files with their text and mode, and processes. */
export function shellFacts(state: ShellState): Record<string, string> {
  const facts: Record<string, string> = {};
  for (const [path, file] of state.files) facts[path] = `${modeText(file.mode)} ${file.text}`;
  for (const [path, mode] of state.folders) facts[`${path}/`] = modeText(mode);
  for (const [path, target] of state.links) facts[path] = `-> ${target}`;
  for (const process of state.processes) facts[`process ${process.pid}`] = process.command;
  return facts;
}
