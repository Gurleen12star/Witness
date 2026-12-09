/**
 * A small Git, for learning Git in the browser: the commands a student uses every day, working on
 * their project's files. It keeps the same ideas as Git (a working folder, a staging area, commits
 * that point to their parent, branches that point to commits) and prints what Git prints, shortened.
 * Nothing here touches a real repository; pushing to GitHub is done by the API.
 */

import { isFilePath, type Files, type TerminalGoal } from "./curriculum.js";

export type GitCommit = {
  id: string;
  parent: string | null;
  message: string;
  /** Every file as it was in this commit. */
  tree: Record<string, string>;
  author: string;
  at: string;
};

export type GitRepo = {
  /** The branch checked out. */
  head: string;
  branches: Record<string, string | null>;
  commits: Record<string, GitCommit>;
  /** The staging area: the next commit's files, as added so far. */
  index: Record<string, string>;
  remote: string | null;
  /** The commit each branch was last pushed at. */
  pushed: Record<string, string | null>;
};

export type GitResult = {
  repo: GitRepo | null;
  files: Files;
  output: string[];
  ok: boolean;
  /** `clear` empties the screen. */
  clear?: boolean;
};

/** A short, stable id from a commit's contents (FNV-1a), like Git's abbreviated hashes. */
function hashOf(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    a = Math.imul(a ^ code, 0x01000193) >>> 0;
    b = Math.imul(b ^ (code + index), 0x811c9dc5) >>> 0;
  }
  return (a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0")).slice(0, 12);
}

/** Splits a command line into words, keeping "quoted words" together. */
export function words(line: string): string[] {
  const found: string[] = [];
  const pattern = /"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+)/g;
  for (const match of line.matchAll(pattern))
    found.push((match[1] ?? match[2] ?? match[3] ?? "").replace(/\\"/g, '"'));
  return found;
}

const short = (id: string) => id.slice(0, 7);
const without = (tree: Record<string, string>, path: string) =>
  Object.fromEntries(Object.entries(tree).filter(([name]) => name !== path));
const tracked = (files: Files) =>
  Object.fromEntries(
    Object.entries(files).filter((entry): entry is [string, string] => entry[1] !== undefined),
  );

function headTree(repo: GitRepo): Record<string, string> {
  const id = repo.branches[repo.head];
  return id ? (repo.commits[id]?.tree ?? {}) : {};
}

type Change = { path: string; kind: "new file" | "modified" | "deleted" };

/** Files that differ between two trees: added, changed and deleted, in path order. */
function changes(from: Record<string, string>, to: Record<string, string>): Change[] {
  const paths = [...new Set([...Object.keys(from), ...Object.keys(to)])].sort();
  return paths.flatMap((path): Change[] => {
    if (!(path in from)) return [{ path, kind: "new file" }];
    if (!(path in to)) return [{ path, kind: "deleted" }];
    return from[path] === to[path] ? [] : [{ path, kind: "modified" }];
  });
}

/** Lines added and removed between two versions of a file (a simple count, as in `--stat`). */
function lineCounts(before: string, after: string) {
  const old = before ? before.split("\n") : [];
  const next = after ? after.split("\n") : [];
  const remaining = new Map<string, number>();
  for (const line of old) remaining.set(line, (remaining.get(line) ?? 0) + 1);
  let kept = 0;
  for (const line of next) {
    const left = remaining.get(line) ?? 0;
    if (left > 0) {
      kept += 1;
      remaining.set(line, left - 1);
    }
  }
  return { added: next.length - kept, removed: old.length - kept };
}

export const GIT_HELP = [
  "Commands you can use here:",
  "  git init                     start a repository in this project",
  "  git status                   what's changed, staged and untracked",
  "  git add <file> | git add .   stage changes for the next commit",
  '  git commit -m "message"      save the staged changes as a commit',
  "  git log [--oneline]          the history, newest first",
  "  git diff                     what changed since the last commit",
  "  git restore <file>           undo changes to a file since it was staged",
  "  git branch [name]            list branches, or make one",
  "  git switch [-c] <name>       move to a branch (-c makes it first)",
  "  git remote add origin <url>  name your GitHub repository",
  "  git push [-u origin <branch>] send your commits to GitHub",
  "  ls, cat <file>, touch <file>, clear",
  '  echo "text" > <file>         write a file (>> adds a line)',
];

const fail = (repo: GitRepo | null, files: Files, ...output: string[]): GitResult => ({
  repo,
  files,
  output,
  ok: false,
});

/**
 * Runs one command line against a repository (null before `git init`) and the project's files.
 * Returns the new repository and files, and what the terminal prints.
 */
export function runGit(
  repoIn: GitRepo | null,
  filesIn: Files,
  line: string,
  now: Date,
  author = "You",
): GitResult {
  const files: Files = { ...filesIn };
  const argv = words(line.trim());
  const [program, command, ...rest] = argv;
  const done = (repo: GitRepo | null, output: string[], changed: Files = files): GitResult => ({
    repo,
    files: changed,
    output,
    ok: true,
  });

  if (!program) return done(repoIn, []);
  if (program === "clear") return { ...done(repoIn, []), clear: true };
  if (program === "help") return done(repoIn, GIT_HELP);
  if (program === "ls")
    return done(
      repoIn,
      Object.keys(tracked(files)).sort().length
        ? Object.keys(tracked(files)).sort()
        : ["(no files yet)"],
    );
  if (program === "pwd") return done(repoIn, ["/project"]);
  if (program === "cat") {
    const path = command ?? "";
    const text = files[path];
    return text === undefined
      ? fail(repoIn, files, `cat: ${path || "(nothing)"}: No such file`)
      : done(repoIn, text.split("\n"));
  }
  if (program === "touch" || program === "mkdir") {
    if (program === "mkdir")
      return done(repoIn, ["Folders appear when you make a file in them, like pages/about.html."]);
    const path = command ?? "";
    if (!isFilePath(path))
      return fail(repoIn, files, "touch: use a path like pages/about.html (.html, .css or .js)");
    return done(repoIn, [], { ...files, [path]: files[path] ?? "" });
  }
  if (program === "echo") {
    // echo "text" > file writes a file; >> adds a line to it.
    const arrow = argv.findIndex((word) => word === ">" || word === ">>");
    if (arrow < 0) return done(repoIn, [argv.slice(1).join(" ")]);
    const path = argv[arrow + 1] ?? "";
    if (!isFilePath(path))
      return fail(repoIn, files, "echo: write to a path like notes.html (.html, .css or .js)");
    const text = argv.slice(1, arrow).join(" ");
    const before = files[path];
    const next =
      argv[arrow] === ">>" && before ? `${before.replace(/\n$/, "")}\n${text}\n` : `${text}\n`;
    return done(repoIn, [], { ...files, [path]: next });
  }
  if (program !== "git")
    return fail(repoIn, files, `${program}: command not found. Type help to see what works here.`);

  if (!command || command === "help" || command === "--help") return done(repoIn, GIT_HELP);

  if (command === "init") {
    if (repoIn) return done(repoIn, ["Reinitialized existing Git repository in /project/.git/"]);
    const repo: GitRepo = {
      head: "main",
      branches: { main: null },
      commits: {},
      index: {},
      remote: null,
      pushed: {},
    };
    return done(repo, ["Initialized empty Git repository in /project/.git/"]);
  }

  if (!repoIn) return fail(null, files, "fatal: not a git repository", "Start one first: git init");
  const repo = JSON.parse(JSON.stringify(repoIn)) as GitRepo;
  const working = tracked(files);
  const committed = headTree(repo);

  switch (command) {
    case "status": {
      const staged = changes(committed, repo.index);
      const unstaged = changes(repo.index, working).filter((change) => change.path in repo.index);
      const untracked = Object.keys(working)
        .filter((path) => !(path in repo.index))
        .sort();
      const output = [`On branch ${repo.head}`];
      if (!repo.branches[repo.head]) output.push("", "No commits yet");
      if (staged.length)
        output.push(
          "",
          "Changes to be committed:",
          ...staged.map((change) => `  ${change.kind}:   ${change.path}`),
        );
      if (unstaged.length)
        output.push(
          "",
          "Changes not staged for commit:",
          '  (use "git add <file>" to stage them)',
          ...unstaged.map((change) => `  ${change.kind}:   ${change.path}`),
        );
      if (untracked.length)
        output.push(
          "",
          "Untracked files:",
          '  (use "git add <file>" to include them)',
          ...untracked.map((path) => `  ${path}`),
        );
      if (!staged.length && !unstaged.length && !untracked.length)
        output.push(
          "",
          repo.branches[repo.head]
            ? "nothing to commit, working tree clean"
            : "nothing to commit (make a file, then git add it)",
        );
      return done(repo, output);
    }

    case "add": {
      if (rest.length === 0)
        return fail(
          repo,
          files,
          "Nothing specified, nothing added.",
          "Try git add . to stage everything.",
        );
      const all = rest.includes(".") || rest.includes("-A") || rest.includes("--all");
      const paths = all
        ? [...new Set([...Object.keys(working), ...Object.keys(repo.index)])]
        : rest;
      for (const path of paths) {
        if (path in working) repo.index[path] = working[path] as string;
        else if (path in repo.index) repo.index = without(repo.index, path);
        else return fail(repoIn, files, `fatal: pathspec '${path}' did not match any files`);
      }
      return done(repo, []);
    }

    case "commit": {
      const flag = rest.findIndex((word) => word === "-m" || word === "-am");
      const message = flag >= 0 ? rest[flag + 1]?.trim() : undefined;
      if (rest[flag] === "-am")
        for (const path of Object.keys(repo.index))
          if (path in working) repo.index[path] = working[path] as string;
      if (!message)
        return fail(
          repoIn,
          files,
          'Write a message with -m, like: git commit -m "Add the home page"',
        );
      const staged = changes(committed, repo.index);
      if (staged.length === 0)
        return fail(
          repoIn,
          files,
          `On branch ${repo.head}`,
          'nothing to commit (use "git add" to stage changes)',
        );
      const parent = repo.branches[repo.head] ?? null;
      const at = now.toISOString();
      const tree = { ...repo.index };
      const id = hashOf(JSON.stringify({ parent, message, tree, at, author }));
      repo.commits[id] = { id, parent, message, tree, author, at };
      repo.branches[repo.head] = id;
      let added = 0;
      let removed = 0;
      for (const change of staged) {
        const counts = lineCounts(committed[change.path] ?? "", tree[change.path] ?? "");
        added += counts.added;
        removed += counts.removed;
      }
      return done(repo, [
        `[${repo.head}${parent ? "" : " (root-commit)"} ${short(id)}] ${message}`,
        ` ${staged.length} file${staged.length === 1 ? "" : "s"} changed, ${added} insertion${added === 1 ? "" : "s"}(+), ${removed} deletion${removed === 1 ? "" : "s"}(-)`,
      ]);
    }

    case "log": {
      const oneline = rest.includes("--oneline");
      const output: string[] = [];
      let id = repo.branches[repo.head] ?? null;
      if (!id)
        return fail(
          repo,
          files,
          `fatal: your current branch '${repo.head}' does not have any commits yet`,
        );
      while (id) {
        const commit: GitCommit | undefined = repo.commits[id];
        if (!commit) break;
        const where = Object.entries(repo.branches)
          .filter(([, at]) => at === commit.id)
          .map(([name]) => (name === repo.head ? `HEAD -> ${name}` : name));
        const label = where.length ? ` (${where.join(", ")})` : "";
        if (oneline) output.push(`${short(commit.id)}${label} ${commit.message}`);
        else
          output.push(
            `commit ${commit.id}${label}`,
            `Author: ${commit.author}`,
            `Date:   ${new Date(commit.at).toUTCString()}`,
            "",
            `    ${commit.message}`,
            "",
          );
        id = commit.parent;
      }
      return done(repo, oneline ? output : output.slice(0, -1));
    }

    case "diff": {
      const changed = changes(repo.index, working).filter((change) => change.path in repo.index);
      if (changed.length === 0) return done(repo, []);
      return done(
        repo,
        changed.map((change) => {
          const counts = lineCounts(repo.index[change.path] ?? "", working[change.path] ?? "");
          return ` ${change.path} | +${counts.added} -${counts.removed}`;
        }),
      );
    }

    case "restore": {
      const path = rest.find((word) => !word.startsWith("-"));
      if (!path) return fail(repo, files, "Say which file: git restore index.html");
      const from = repo.index[path];
      if (rest.includes("--staged")) {
        if (path in committed) repo.index[path] = committed[path] as string;
        else repo.index = without(repo.index, path);
        return done(repo, []);
      }
      if (from === undefined)
        return fail(repo, files, `error: pathspec '${path}' did not match any file known to git`);
      return done(repo, [], { ...files, [path]: from });
    }

    case "branch": {
      const name = rest.find((word) => !word.startsWith("-"));
      if (!name)
        return done(
          repo,
          Object.keys(repo.branches)
            .sort()
            .map((branch) => `${branch === repo.head ? "* " : "  "}${branch}`),
        );
      if (!/^[a-z0-9][a-z0-9/_-]{0,39}$/.test(name))
        return fail(
          repo,
          files,
          `fatal: '${name}' is not a valid branch name (use letters, numbers and dashes)`,
        );
      if (name in repo.branches)
        return fail(repo, files, `fatal: a branch named '${name}' already exists`);
      if (!repo.branches[repo.head])
        return fail(repo, files, "fatal: make a commit first: a branch points at a commit");
      repo.branches[name] = repo.branches[repo.head] ?? null;
      return done(repo, []);
    }

    case "switch":
    case "checkout": {
      const create = rest.includes("-c") || rest.includes("-b");
      const name = rest.find((word) => !word.startsWith("-"));
      if (!name) return fail(repo, files, `Say which branch: git ${command} main`);
      if (create) {
        if (name in repo.branches)
          return fail(repo, files, `fatal: a branch named '${name}' already exists`);
        if (!/^[a-z0-9][a-z0-9/_-]{0,39}$/.test(name))
          return fail(repo, files, `fatal: '${name}' is not a valid branch name`);
        repo.branches[name] = repo.branches[repo.head] ?? null;
        repo.head = name;
        return done(repo, [`Switched to a new branch '${name}'`]);
      }
      if (!(name in repo.branches))
        return fail(
          repo,
          files,
          `fatal: invalid reference: ${name}`,
          `Make it first: git switch -c ${name}`,
        );
      if (name === repo.head) return done(repo, [`Already on '${name}'`]);
      const dirty =
        changes(committed, repo.index).length > 0 ||
        changes(repo.index, working).some((change) => change.path in repo.index);
      if (dirty)
        return fail(
          repo,
          files,
          "error: your changes would be overwritten by switching branches.",
          "Commit them first (git add, then git commit).",
        );
      const target = repo.branches[name];
      const tree = target ? (repo.commits[target]?.tree ?? {}) : {};
      // Files Git doesn't track stay; tracked ones become the branch's.
      const kept = Object.fromEntries(
        Object.entries(working).filter(([path]) => !(path in committed)),
      );
      repo.head = name;
      repo.index = { ...tree };
      return done(repo, [`Switched to branch '${name}'`], { ...kept, ...tree });
    }

    case "remote": {
      if (rest[0] === "add") {
        const [, name, url] = rest;
        if (name !== "origin" || !url)
          return fail(
            repo,
            files,
            "Use: git remote add origin https://github.com/<you>/<repo>.git",
          );
        if (
          !/^https:\/\/github\.com\/[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}?(\.git)?$/.test(url)
        )
          return fail(
            repo,
            files,
            "That doesn't look like a GitHub address: https://github.com/<you>/<repo>.git",
          );
        if (repo.remote) return fail(repo, files, "error: remote origin already exists.");
        repo.remote = url;
        return done(repo, []);
      }
      if (rest[0] === "-v")
        return done(
          repo,
          repo.remote ? [`origin\t${repo.remote} (fetch)`, `origin\t${repo.remote} (push)`] : [],
        );
      return done(repo, repo.remote ? ["origin"] : []);
    }

    case "push": {
      if (!repo.remote)
        return fail(
          repo,
          files,
          "fatal: No configured push destination.",
          "Add your GitHub repository first: git remote add origin https://github.com/<you>/<repo>.git",
        );
      const branch = rest.filter((word) => !word.startsWith("-"))[1] ?? repo.head;
      const at = repo.branches[branch];
      if (!at)
        return fail(repo, files, `error: src refspec ${branch} does not match any (commit first)`);
      const before = repo.pushed[branch] ?? null;
      if (before === at) return done(repo, ["Everything up-to-date"]);
      repo.pushed[branch] = at;
      return done(repo, [
        `To ${repo.remote}`,
        before
          ? `   ${short(before)}..${short(at)}  ${branch} -> ${branch}`
          : ` * [new branch]      ${branch} -> ${branch}`,
      ]);
    }

    default:
      return fail(repo, files, `git: '${command}' isn't one Witness knows yet. Type help.`);
  }
}

/** Which of a terminal exercise's goals the repository meets. */
export function goalsMet(repo: GitRepo | null, files: Files, goals: TerminalGoal[]): boolean[] {
  const commits = (() => {
    let count = 0;
    let id = repo?.branches[repo.head] ?? null;
    while (id && repo?.commits[id]) {
      count += 1;
      id = repo.commits[id]?.parent ?? null;
    }
    return count;
  })();
  return goals.map((goal) => {
    if (!repo) return false;
    switch (goal.kind) {
      case "initialised":
        return true;
      case "commits":
        return commits >= goal.min;
      case "branch":
        return goal.name in repo.branches && Boolean(repo.branches[goal.name]);
      case "pushed":
        return Object.entries(repo.pushed).some(
          ([branch, at]) => at && at === repo.branches[branch],
        );
      case "clean": {
        const id = repo.branches[repo.head];
        const tree = id ? (repo.commits[id]?.tree ?? {}) : {};
        const working = Object.entries(files).filter(([, text]) => text !== undefined);
        return (
          Boolean(id) &&
          working.length === Object.keys(tree).length &&
          working.every(([path, text]) => tree[path] === text) &&
          JSON.stringify(repo.index) === JSON.stringify(tree)
        );
      }
    }
  });
}
