import { HOME, resolveShell, runShell, type ShellState } from "../engines/shell.js";

/** What a command does, and what its usual flags add. */
type Manual = { does: string; flags?: Record<string, string>; takes?: string };
export const MANUAL: Record<string, Manual> = {
  pwd: { does: "prints the folder you're in" },
  ls: {
    does: "lists what's in a folder",
    flags: {
      l: "with rights, owner, size and date",
      a: "hidden files too, whose names begin with a dot",
      h: "sizes people can read, like 4K",
      R: "with every folder inside",
    },
    takes: "in",
  },
  cd: { does: "goes to another folder; .. is the one above, ~ is your home", takes: "to" },
  cat: { does: "prints whole files", flags: { n: "with line numbers" }, takes: "of" },
  tac: { does: "prints a file from its last line to its first" },
  rev: { does: "turns every line round" },
  head: { does: "prints the first lines, 10 if you don't say", flags: { n: "this many lines" } },
  tail: { does: "prints the last lines, 10 if you don't say", flags: { n: "this many lines" } },
  mkdir: {
    does: "makes a folder",
    flags: { p: "with the folders on the way, and no complaint if it's there" },
  },
  rmdir: { does: "removes an empty folder" },
  touch: { does: "makes an empty file, or marks one as changed now" },
  cp: { does: "copies a file", flags: { r: "a folder with all that's inside" } },
  mv: { does: "moves a file, or gives it another name" },
  rm: {
    does: "deletes a file for good: there's no bin",
    flags: { r: "a folder with all that's inside", f: "without asking or complaining" },
  },
  ln: {
    does: "makes a link: a second name for a file",
    flags: { s: "a soft link, which only points at the path" },
  },
  echo: {
    does: "prints its words",
    flags: { n: "without a new line at the end", e: "\\n and \\t have a meaning" },
  },
  printf: { does: "prints in a form you give" },
  grep: {
    does: "keeps the lines that match a pattern",
    flags: {
      i: "capital or small doesn't matter",
      v: "keeps the lines that don't match",
      c: "counts them",
      n: "with line numbers",
      r: "in every file of a folder",
      l: "only the names of the files",
      E: "with the longer pattern language",
      o: "only the matching part",
      w: "whole words only",
    },
  },
  sort: {
    does: "puts lines in order",
    flags: {
      n: "as numbers",
      r: "the other way round",
      u: "each line once",
      k: "by this column",
      t: "columns are divided by this sign",
    },
  },
  uniq: {
    does: "joins equal lines that stand together, so sort first",
    flags: {
      c: "with how often each came",
      d: "only the ones that came twice or more",
      u: "only the ones that came once",
    },
  },
  wc: {
    does: "counts lines, words and letters",
    flags: { l: "lines only", w: "words only", c: "letters only" },
  },
  cut: {
    does: "keeps some columns of every line",
    flags: { d: "columns are divided by this sign", f: "these columns", c: "these letters" },
  },
  tr: {
    does: "swaps letters for others",
    flags: { d: "deletes them", s: "squeezes repeats into one" },
  },
  sed: {
    does: "edits every line by a rule, such as s/old/new/",
    flags: { i: "changes the file itself", n: "prints only what p asks for" },
  },
  awk: {
    does: "splits every line into columns ($1, $2 …) and runs a small program on it",
    flags: { F: "columns are divided by this sign" },
  },
  find: { does: "looks for files below a folder, by name, kind or size" },
  xargs: {
    does: "takes the lines it gets as arguments of another command",
    flags: { n: "this many at a time" },
  },
  chmod: {
    does: "changes who may read (4), write (2) and run (1)",
    flags: { R: "for everything inside too" },
  },
  stat: { does: "tells size, rights and owner of a file" },
  ps: {
    does: "lists processes, the programs that are running",
    flags: { e: "everybody's", f: "with more columns" },
  },
  kill: {
    does: "sends a process a signal: please stop",
    flags: { "9": "stop at once; it can't refuse" },
  },
  pkill: { does: "stops processes by their name", flags: { f: "looks at the whole command line" } },
  pgrep: {
    does: "finds the numbers of processes by name",
    flags: { f: "looks at the whole command line" },
  },
  df: { does: "shows how full the disks are", flags: { h: "sizes people can read" } },
  du: {
    does: "shows how much a folder takes",
    flags: { s: "only the sum", h: "sizes people can read" },
  },
  free: {
    does: "shows how much memory is used",
    flags: { h: "sizes people can read", m: "in megabytes" },
  },
  whoami: { does: "prints your user name" },
  uname: { does: "names the system", flags: { a: "all about it", r: "the kernel's version" } },
  env: { does: "lists the environment variables" },
  export: { does: "sets a variable that programs you start can see" },
  unset: { does: "forgets a variable" },
  tee: { does: "writes to a file and passes on at the same time", flags: { a: "adds to the end" } },
  diff: { does: "shows where two files differ" },
  seq: { does: "counts" },
  test: { does: "checks something and answers with its status" },
  bash: { does: "runs a script" },
  sleep: { does: "waits" },
  which: { does: "says which program a name runs" },
  basename: { does: "keeps the last part of a path" },
  dirname: { does: "keeps the folder of a path" },
  hostname: { does: "prints the computer's name" },
  clear: { does: "empties the screen" },
  help: { does: "lists the commands of this machine" },
  man: { does: "explains a command" },
};

/** Cuts a line at its pipes, leaving those inside quotes and brackets alone. */
export function splitPipes(line: string): string[] {
  const parts = [""];
  let quote = "";
  let depth = 0;
  for (let i = 0; i < line.length; i += 1) {
    const sign = line[i] ?? "";
    if (quote) {
      if (sign === quote) quote = "";
    } else if (sign === "'" || sign === '"') quote = sign;
    else if (sign === "(") depth += 1;
    else if (sign === ")") depth -= 1;
    else if (sign === "|" && depth === 0 && line[i + 1] !== "|" && line[i - 1] !== "|") {
      parts.push("");
      continue;
    }
    parts[parts.length - 1] += sign;
  }
  return parts.map((part) => part.trim());
}

export const copyShell = (state: ShellState): ShellState => ({
  ...state,
  files: new Map([...state.files].map(([path, file]) => [path, { ...file }])),
  folders: new Map(state.folders),
  links: new Map(state.links),
  processes: state.processes.map((process) => ({ ...process })),
  env: new Map(state.env),
});

/** One command said in words: what it does, and what each flag adds. */
export function explainCommand(command: string): { name: string; does: string; notes: string[] } {
  const bare = command.replace(/'[^']*'|"[^"]*"/g, (text) => text.replace(/[\s><&;]/g, "_"));
  const words = bare.trim().split(/\s+/).filter(Boolean);
  while (/^\w+=/.test(words[0] ?? "") && words.length > 1) words.shift();
  const name = words[0] ?? "";
  const notes: string[] = [];
  const set = /^(\w+)=/.exec(name);
  if (set)
    return {
      name,
      does: `sets the variable ${set[1] ?? ""}`,
      notes: ["No spaces around the = sign."],
    };
  if (/^(for|while|until|if)$/.test(name))
    return {
      name,
      does:
        name === "if"
          ? "runs commands only when a check is true"
          : "repeats the commands between do and done",
      notes: ["Every command says with its status whether it worked: 0 means yes."],
    };
  const manual = MANUAL[name];
  for (const word of words.slice(1)) {
    if (/^-\d+$/.test(word) && manual) {
      notes.push(
        manual.flags?.[word.slice(1)]
          ? `${word}: ${manual.flags[word.slice(1)] ?? ""}`
          : `${word}: this many lines`,
      );
      continue;
    }
    if (!/^-[A-Za-z]/.test(word) || word.startsWith("--") || name === "find") continue;
    for (const letter of word.slice(1)) {
      const meaning = manual?.flags?.[letter];
      if (!meaning) break;
      notes.push(`-${letter}: ${meaning}`);
    }
  }
  if (name === "find") {
    if (/-name/.test(bare)) notes.push("-name: files called like this, * stands for anything");
    if (/-type f/.test(bare)) notes.push("-type f: files only");
    if (/-type d/.test(bare)) notes.push("-type d: folders only");
  }
  if (/2>&1/.test(bare)) notes.push("2>&1: errors go where the output goes");
  else if (/2>/.test(bare)) notes.push("2>: errors go into a file");
  if (/(^|[^2&>])>>/.test(bare)) notes.push(">>: adds the output to the end of a file");
  else if (/(^|[^2&>])>(?![>&])/.test(bare))
    notes.push(">: writes the output into a file and replaces what was there");
  if (/(^|\s)<\s/.test(bare)) notes.push("<: reads from a file");
  return {
    name,
    does:
      manual?.does ?? (name.startsWith("./") ? "runs a script in this folder" : "runs a program"),
    notes,
  };
}

export type ShellStage = {
  command: string;
  name: string;
  does: string;
  notes: string[];
  /** What comes in from the stage before, null for the first. */
  input: string | null;
  output: string;
  /** Files, folders and processes this stage changed. */
  changed: string[];
};

/** A line of commands joined by pipes, one stage after the other, with what flows between them. */
export function stagesOf(state: ShellState, line: string): ShellStage[] {
  const parts = splitPipes(line);
  let input: string | null = null;
  return parts.map((command, i) => {
    const machine = copyShell(state);
    const { output } = runShell(machine, parts.slice(0, i + 1).join(" | "));
    const stage: ShellStage = {
      command,
      ...explainCommand(command),
      input,
      output,
      changed: changesOf(state, machine),
    };
    input = output;
    return stage;
  });
}

/** What's different on the machine after a command, in words. */
export function changesOf(before: ShellState, after: ShellState): string[] {
  const out: string[] = [];
  const short = (path: string) =>
    path.startsWith(`${HOME}/`) ? path.slice(HOME.length + 1) : path;
  for (const [path, file] of after.files) {
    const old = before.files.get(path);
    if (!old) out.push(`new file ${short(path)}`);
    else {
      if (old.text !== file.text) out.push(`${short(path)} has other text`);
      if (old.mode !== file.mode) out.push(`${short(path)} has other rights`);
    }
  }
  for (const [path, mode] of after.folders) {
    if (!before.folders.has(path)) out.push(`new folder ${short(path)}`);
    else if (before.folders.get(path) !== mode) out.push(`${short(path)} has other rights`);
  }
  for (const path of before.files.keys())
    if (!after.files.has(path)) out.push(`${short(path)} is gone`);
  for (const path of before.folders.keys())
    if (!after.folders.has(path)) out.push(`${short(path)} is gone`);
  for (const path of after.links.keys())
    if (!before.links.has(path)) out.push(`new link ${short(path)}`);
  for (const process of before.processes)
    if (!after.processes.some((one) => one.pid === process.pid))
      out.push(`process ${String(process.pid)} has ended`);
  if (before.cwd !== after.cwd)
    out.push(`you're in ${after.cwd === HOME ? "~" : short(after.cwd)}`);
  return out;
}

export { HOME, resolveShell };

/* ----------------------------------------------------------------- Operating system algorithms */
export * from "./os.js";
