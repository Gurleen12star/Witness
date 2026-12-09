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
  /** The branch a merge brought in: a merge commit has two parents. */
  mergeParent?: string;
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
  /** A merge that stopped for conflicts: the branch, both tips, and the files still to settle. */
  merging?: {
    branch: string;
    ours: string;
    theirs: string;
    conflicts: string[];
    /** Every file either side touched, so `--abort` knows which files are Git's. */
    paths: string[];
  } | null;
  /** Work put aside with `git stash`, newest first. */
  stash?: { message: string; tree: Record<string, string>; base: Record<string, string> }[];
  /** What this computer last saw on GitHub (`origin/main`), updated by fetch, pull and push. */
  tracking?: Record<string, string>;
  /** Tags sent to GitHub. */
  pushedTags?: Record<string, string>;
  /** Lightweight tags: a name for one commit. */
  tags?: Record<string, string>;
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

/* ------------------------------------------------------------------ history and merging */

const parentsOf = (commit: GitCommit | undefined) =>
  commit ? [commit.parent, commit.mergeParent].filter((id): id is string => Boolean(id)) : [];

/** Every commit reachable from `id`, itself included. */
function ancestorsOf(repo: GitRepo, id: string | null): Set<string> {
  const seen = new Set<string>();
  const stack = id ? [id] : [];
  while (stack.length) {
    const next = stack.pop() as string;
    if (seen.has(next)) continue;
    seen.add(next);
    stack.push(...parentsOf(repo.commits[next]));
  }
  return seen;
}

/** The newest commit that both histories contain, or null when they share none. */
function mergeBase(repo: GitRepo, a: string, b: string): string | null {
  const first = ancestorsOf(repo, a);
  const common = [...ancestorsOf(repo, b)].filter((id) => first.has(id));
  const order = Object.keys(repo.commits);
  const best = common.filter(
    (id) => !common.some((other) => other !== id && ancestorsOf(repo, other).has(id)),
  );
  return best.sort((x, y) => order.indexOf(y) - order.indexOf(x))[0] ?? null;
}

/** A commit from what a student types: HEAD, HEAD~2, a branch, a tag, or the start of an id. */
function resolveRev(repo: GitRepo, rev: string): string | null {
  const match = /^(.+?)((?:~\d*|\^)*)$/.exec(rev);
  const base = match?.[1] ?? rev;
  let id: string | null =
    base === "HEAD"
      ? (repo.branches[repo.head] ?? null)
      : (repo.branches[base] ??
        repo.tags?.[base] ??
        (base.startsWith("origin/") ? repo.tracking?.[base.slice(7)] : undefined) ??
        null);
  if (!id && base.length >= 4) {
    const found = Object.keys(repo.commits).filter((candidate) => candidate.startsWith(base));
    id = found.length === 1 ? (found[0] as string) : null;
  }
  for (const step of (match?.[2] ?? "").match(/~\d*|\^/g) ?? []) {
    const count = step === "^" ? 1 : step === "~" ? 1 : Number(step.slice(1));
    for (let index = 0; index < count && id; index += 1) id = repo.commits[id]?.parent ?? null;
  }
  return id && repo.commits[id] ? id : null;
}

/** The commits reachable from `id`, newest first (by time, then by when they were made). */
function historyOf(repo: GitRepo, id: string | null): GitCommit[] {
  const order = Object.keys(repo.commits);
  return [...ancestorsOf(repo, id)]
    .map((found) => repo.commits[found] as GitCommit)
    .sort((x, y) => y.at.localeCompare(x.at) || order.indexOf(y.id) - order.indexOf(x.id));
}

type Hunk = { start: number; end: number; lines: string[] };

/** How `other` differs from `base`, as places where a run of base lines is replaced by others. */
function hunksBetween(base: string[], other: string[]): Hunk[] {
  const n = base.length;
  const m = other.length;
  if (n * m > 4_000_000) return [{ start: 0, end: n, lines: other }];
  const table: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1)
    for (let j = m - 1; j >= 0; j -= 1)
      (table[i] as number[])[j] =
        base[i] === other[j]
          ? ((table[i + 1] as number[])[j + 1] as number) + 1
          : Math.max(
              (table[i + 1] as number[])[j] as number,
              (table[i] as number[])[j + 1] as number,
            );
  const hunks: Hunk[] = [];
  let i = 0;
  let j = 0;
  let open: Hunk | null = null;
  const close = () => {
    if (open) hunks.push(open);
    open = null;
  };
  while (i < n || j < m) {
    if (i < n && j < m && base[i] === other[j]) {
      close();
      i += 1;
      j += 1;
    } else if (
      j < m &&
      (i === n ||
        ((table[i] as number[])[j + 1] as number) >= ((table[i + 1] as number[])[j] as number))
    ) {
      open ??= { start: i, end: i, lines: [] };
      (open as Hunk).lines.push(other[j] as string);
      j += 1;
    } else {
      open ??= { start: i, end: i, lines: [] };
      (open as Hunk).end = i + 1;
      i += 1;
    }
  }
  close();
  return hunks;
}

/** Three-way merge of the lines of one file, with Git's conflict markers where both sides changed. */
function merge3(base: string, ours: string, theirs: string, label: string) {
  const baseLines = base === "" ? [] : base.split("\n");
  const a = hunksBetween(baseLines, ours === "" ? [] : ours.split("\n"));
  const b = hunksBetween(baseLines, theirs === "" ? [] : theirs.split("\n"));
  const apply = (start: number, end: number, hunks: Hunk[]) => {
    const lines: string[] = [];
    let at = start;
    for (const hunk of hunks) {
      lines.push(...baseLines.slice(at, hunk.start), ...hunk.lines);
      at = hunk.end;
    }
    lines.push(...baseLines.slice(at, end));
    return lines;
  };
  const out: string[] = [];
  let conflict = false;
  let i = 0;
  let j = 0;
  let at = 0;
  while (i < a.length || j < b.length) {
    const x = a[i];
    const y = b[j];
    if (x && (!y || x.end < y.start)) {
      out.push(...baseLines.slice(at, x.start), ...x.lines);
      at = x.end;
      i += 1;
    } else if (y && (!x || y.end < x.start)) {
      out.push(...baseLines.slice(at, y.start), ...y.lines);
      at = y.end;
      j += 1;
    } else if (x && y) {
      let start = Math.min(x.start, y.start);
      let end = Math.max(x.end, y.end);
      const mine = [x];
      const their = [y];
      i += 1;
      j += 1;
      for (let grown = true; grown;) {
        grown = false;
        while (a[i] && (a[i] as Hunk).start <= end) {
          mine.push(a[i] as Hunk);
          end = Math.max(end, (a[i] as Hunk).end);
          i += 1;
          grown = true;
        }
        while (b[j] && (b[j] as Hunk).start <= end) {
          their.push(b[j] as Hunk);
          end = Math.max(end, (b[j] as Hunk).end);
          j += 1;
          grown = true;
        }
      }
      start = Math.min(start, mine[0]?.start ?? start, their[0]?.start ?? start);
      const left = apply(start, end, mine);
      const right = apply(start, end, their);
      out.push(...baseLines.slice(at, start));
      if (left.join("\n") === right.join("\n")) out.push(...left);
      else {
        conflict = true;
        out.push("<<<<<<< HEAD", ...left, "=======", ...right, `>>>>>>> ${label}`);
      }
      at = end;
    }
  }
  out.push(...baseLines.slice(at));
  return { text: out.join("\n"), conflict };
}

type Tree = Record<string, string>;

/** Merges whole trees file by file: the result, and the files where both sides disagree. */
function mergeTrees(base: Tree, ours: Tree, theirs: Tree, label: string) {
  const result: Tree = {};
  const conflicts: string[] = [];
  const merged: string[] = [];
  const auto: string[] = [];
  const paths = [
    ...new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)]),
  ].sort();
  for (const path of paths) {
    const [b, o, t] = [base[path], ours[path], theirs[path]];
    const keep = (text: string | undefined) => {
      if (text !== undefined) result[path] = text;
    };
    if (o === t) keep(o);
    else if (o === b) {
      keep(t);
      merged.push(path);
    } else if (t === b) keep(o);
    else if (o === undefined || t === undefined) {
      keep(o ?? t);
      conflicts.push(path);
    } else {
      const outcome = merge3(b ?? "", o, t, label);
      result[path] = outcome.text;
      auto.push(path);
      if (outcome.conflict) conflicts.push(path);
      else merged.push(path);
    }
  }
  return { tree: result, conflicts, merged, auto, paths };
}

const hasMarkers = (text: string | undefined) => /^<{7}( |$)/m.test(text ?? "");

const firstLine = (message: string) => message.split("\n")[0] ?? message;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** `1 file changed, 2 insertions(+), 0 deletions(-)` between two trees, or nothing if equal. */
function treeSummary(from: Tree, to: Tree): string[] {
  const paths = [...new Set([...Object.keys(from), ...Object.keys(to)])].sort();
  const changed = paths.filter((path) => from[path] !== to[path]);
  if (changed.length === 0) return [];
  let added = 0;
  let removed = 0;
  for (const path of changed) {
    const counts = lineCounts(from[path] ?? "", to[path] ?? "");
    added += counts.added;
    removed += counts.removed;
  }
  return [
    ` ${plural(changed.length, "file")} changed, ${plural(added, "insertion")}(+), ${plural(removed, "deletion")}(-)`,
  ];
}

/** The lines of a patch between two trees: what a reviewer reads. */
function patchLines(from: Tree, to: Tree): string[] {
  const out: string[] = [];
  const paths = [...new Set([...Object.keys(from), ...Object.keys(to)])].sort();
  const linesOf = (text: string | undefined) =>
    text === undefined || text === "" ? [] : text.replace(/\n$/, "").split("\n");
  for (const path of paths) {
    const [before, after] = [from[path], to[path]];
    if (before === after) continue;
    out.push(`diff --git a/${path} b/${path}`);
    if (before === undefined) out.push("new file");
    if (after === undefined) out.push("deleted file");
    out.push(
      `--- ${before === undefined ? "/dev/null" : `a/${path}`}`,
      `+++ ${after === undefined ? "/dev/null" : `b/${path}`}`,
    );
    const old = linesOf(before);
    for (const hunk of hunksBetween(old, linesOf(after))) {
      out.push(`@@ line ${hunk.start + 1} @@`);
      for (const line of old.slice(hunk.start, hunk.end)) out.push(`-${line}`);
      for (const line of hunk.lines) out.push(`+${line}`);
    }
  }
  return out;
}

/** The working files after the branch moves: untracked files stay, tracked ones become `tree`. */
function swapFiles(files: Files, owned: Set<string>, tree: Tree): Files {
  const kept = Object.fromEntries(
    Object.entries(files).filter(
      (entry): entry is [string, string] => entry[1] !== undefined && !owned.has(entry[0]),
    ),
  );
  return { ...kept, ...tree };
}

/** Makes a commit on the checked-out branch and returns its id. */
function record(
  repo: GitRepo,
  message: string,
  tree: Tree,
  now: Date,
  author: string,
  mergeParent?: string,
): string {
  const parent = repo.branches[repo.head] ?? null;
  const at = now.toISOString();
  const id = hashOf(JSON.stringify({ parent, mergeParent, message, tree, at, author }));
  repo.commits[id] = {
    id,
    parent,
    message,
    tree,
    author,
    at,
    ...(mergeParent ? { mergeParent } : {}),
  };
  repo.branches[repo.head] = id;
  return id;
}

/** The label Git puts after a commit in the log: HEAD, tags, the remote's branch, other branches. */
function decorations(repo: GitRepo, id: string): string {
  const names: string[] = [];
  const here = Object.entries(repo.branches).filter(([, at]) => at === id);
  const head = here.find(([name]) => name === repo.head);
  if (head) names.push(`HEAD -> ${head[0]}`);
  for (const [name, at] of Object.entries(repo.tags ?? {}))
    if (at === id) names.push(`tag: ${name}`);
  for (const [name, at] of Object.entries(repo.tracking ?? {}))
    if (at === id) names.push(`origin/${name}`);
  for (const [name] of here) if (name !== repo.head) names.push(name);
  return names.length ? ` (${names.join(", ")})` : "";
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
  "  git merge <branch>           bring a branch into this one (--abort to stop)",
  "  git rebase <branch>          replay your commits on top of a branch",
  "  git revert <commit>          a new commit that undoes one",
  "  git reset [--soft|--hard] <commit>  move the branch back",
  "  git commit --amend           fix the last commit",
  "  git stash [pop|list]         put changes aside, and bring them back",
  "  git tag [name]               name a commit, like v1.0",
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
  if (program === "teammate") {
    // A pretend colleague who pushes to GitHub, so exercises can show what working in a team is like.
    //   teammate append <file> "text" "message"     teammate replace <file> "old" "new" "message"
    const [how, path = "", first = "", second = "", third = ""] = argv.slice(1);
    const remoteMain = repoIn?.pushed.main ?? null;
    if (!repoIn || !repoIn.remote || !remoteMain || !repoIn.commits[remoteMain])
      return fail(
        repoIn,
        files,
        "teammate: push main to GitHub first, so there is something to build on",
      );
    if (!isFilePath(path) || (how !== "append" && how !== "replace"))
      return fail(repoIn, files, 'teammate append <file> "text" "message"');
    const repo = JSON.parse(JSON.stringify(repoIn)) as GitRepo;
    const parent = repo.commits[remoteMain] as GitCommit;
    const before = parent.tree[path] ?? "";
    const text =
      how === "append"
        ? `${before.replace(/\n$/, "")}${before ? "\n" : ""}${first}\n`
        : before.replace(first, second);
    const message = (how === "append" ? second : third) || `Update ${path}`;
    const tree = { ...parent.tree, [path]: text };
    const at = now.toISOString();
    const id = hashOf(JSON.stringify({ parent: remoteMain, message, tree, at, author: "Sam" }));
    repo.commits[id] = { id, parent: remoteMain, message, tree, author: "Sam", at };
    repo.pushed.main = id;
    return done(repo, [`Sam pushed to main: ${message}`]);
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
  const isDirty = () =>
    changes(committed, repo.index).length > 0 ||
    changes(repo.index, working).some((change) => change.path in repo.index);
  /** Files Git owns right now: anything else in the folder is the student's and stays put. */
  const owned = () =>
    new Set([
      ...Object.keys(committed),
      ...Object.keys(repo.index),
      ...(repo.merging?.paths ?? []),
    ]);
  const tipId = repo.branches[repo.head] ?? null;

  /** During a merge: take one side's version of a file, as `git checkout --ours <file>` does. */
  const takeSide = (side: "ours" | "theirs", path: string): GitResult => {
    if (!repo.merging)
      return fail(repo, files, "error: there is no merge going on, so there is no ours or theirs.");
    const tree = repo.commits[repo.merging[side]]?.tree ?? {};
    const text = tree[path];
    if (text === undefined)
      return fail(
        repo,
        files,
        `error: path '${path}' does not have ${side === "ours" ? "our" : "their"} version`,
      );
    return done(repo, [], { ...files, [path]: text });
  };

  switch (command) {
    case "status": {
      const staged = changes(committed, repo.index);
      const unmerged = repo.merging?.conflicts ?? [];
      const unstaged = changes(repo.index, working).filter(
        (change) => change.path in repo.index && !unmerged.includes(change.path),
      );
      const untracked = Object.keys(working)
        .filter((path) => !(path in repo.index))
        .sort();
      const output = [`On branch ${repo.head}`];
      const upstream = repo.tracking?.[repo.head];
      if (upstream && tipId) {
        const mine = ancestorsOf(repo, tipId);
        const theirs = ancestorsOf(repo, upstream);
        const ahead = [...mine].filter((id) => !theirs.has(id)).length;
        const behind = [...theirs].filter((id) => !mine.has(id)).length;
        if (ahead && behind)
          output.push(
            `Your branch and 'origin/${repo.head}' have diverged,`,
            `and have ${ahead} and ${behind} different commits each, respectively.`,
            '  (use "git pull" to merge the remote branch into yours)',
          );
        else if (ahead)
          output.push(
            `Your branch is ahead of 'origin/${repo.head}' by ${plural(ahead, "commit")}.`,
            '  (use "git push" to publish your local commits)',
          );
        else if (behind)
          output.push(
            `Your branch is behind 'origin/${repo.head}' by ${plural(behind, "commit")}, and can be fast-forwarded.`,
            '  (use "git pull" to update your local branch)',
          );
        else output.push(`Your branch is up to date with 'origin/${repo.head}'.`);
      }
      if (unmerged.length || repo.merging)
        output.push(
          unmerged.length
            ? "You have unmerged paths."
            : "All conflicts fixed but you are still merging.",
          unmerged.length
            ? "  (fix conflicts, git add each file, then git commit)"
            : '  (use "git commit" to conclude the merge)',
        );
      if (!repo.branches[repo.head]) output.push("", "No commits yet");
      if (unmerged.length)
        output.push("", "Unmerged paths:", ...unmerged.map((path) => `  both modified:   ${path}`));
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
      if (!staged.length && !unstaged.length && !untracked.length && !unmerged.length)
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
        if (repo.merging?.conflicts.includes(path) && hasMarkers(working[path]))
          return fail(
            repoIn,
            files,
            `error: ${path} still has the <<<<<<< ======= >>>>>>> lines from the conflict.`,
            "Edit the file to keep what you want, remove those three marker lines, then add it again.",
          );
        if (repo.merging)
          repo.merging.conflicts = repo.merging.conflicts.filter((name) => name !== path);
        if (path in working) repo.index[path] = working[path] as string;
        else if (path in repo.index) repo.index = without(repo.index, path);
        else return fail(repoIn, files, `fatal: pathspec '${path}' did not match any files`);
      }
      return done(repo, []);
    }

    case "commit": {
      const flag = rest.findIndex((word) => word === "-m" || word === "-am");
      const given = flag >= 0 ? rest[flag + 1]?.trim() : undefined;
      const amend = rest.includes("--amend");
      if (rest[flag] === "-am")
        for (const path of Object.keys(repo.index))
          if (path in working) repo.index[path] = working[path] as string;

      if (repo.merging) {
        if (repo.merging.conflicts.length)
          return fail(
            repoIn,
            files,
            "error: Committing is not possible because you have unmerged files.",
            "Fix the lines marked <<<<<<< in each file, then git add it.",
          );
        const { branch, theirs } = repo.merging;
        const message = given || `Merge branch '${branch}'`;
        const before = committed;
        const id = record(repo, message, { ...repo.index }, now, author, theirs);
        repo.merging = null;
        return done(repo, [
          `[${repo.head} ${short(id)}] ${message}`,
          ...treeSummary(before, repo.index),
        ]);
      }

      if (amend) {
        const old = tipId ? repo.commits[tipId] : undefined;
        if (!old) return fail(repoIn, files, "You have nothing to amend: make a commit first.");
        const message = given || (rest.includes("--no-edit") ? old.message : undefined);
        if (!message)
          return fail(
            repoIn,
            files,
            "Give the new message with -m, or keep the old one with --no-edit:",
            'git commit --amend -m "Better message"',
          );
        const tree = { ...repo.index };
        const parent = old.parent;
        const at = now.toISOString();
        const id = hashOf(
          JSON.stringify({ parent, mergeParent: old.mergeParent, message, tree, at, author }),
        );
        repo.commits[id] = {
          id,
          parent,
          message,
          tree,
          author,
          at,
          ...(old.mergeParent ? { mergeParent: old.mergeParent } : {}),
        };
        repo.branches[repo.head] = id;
        return done(repo, [
          `[${repo.head} ${short(id)}] ${message}`,
          ...treeSummary(parent ? (repo.commits[parent]?.tree ?? {}) : {}, tree),
        ]);
      }

      if (!given)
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
      const parent = tipId;
      const tree = { ...repo.index };
      const id = record(repo, given, tree, now, author);
      let added = 0;
      let removed = 0;
      for (const change of staged) {
        const counts = lineCounts(committed[change.path] ?? "", tree[change.path] ?? "");
        added += counts.added;
        removed += counts.removed;
      }
      return done(repo, [
        `[${repo.head}${parent ? "" : " (root-commit)"} ${short(id)}] ${given}`,
        ` ${staged.length} file${staged.length === 1 ? "" : "s"} changed, ${added} insertion${added === 1 ? "" : "s"}(+), ${removed} deletion${removed === 1 ? "" : "s"}(-)`,
      ]);
    }

    case "log": {
      const oneline = rest.includes("--oneline");
      const countAt = rest.findIndex((word) => word === "-n");
      const shortCount = rest.find((word) => /^-\d+$/.test(word));
      const limit =
        countAt >= 0
          ? Number(rest[countAt + 1])
          : shortCount
            ? Number(shortCount.slice(1))
            : Infinity;
      const spec = rest.find(
        (word, index) => !word.startsWith("-") && (countAt < 0 || index !== countAt + 1),
      );
      let commits: GitCommit[];
      if (spec?.includes("..")) {
        const [from = "", to = ""] = spec.split("..");
        const [fromId, toId] = [resolveRev(repo, from || "HEAD"), resolveRev(repo, to || "HEAD")];
        if (!fromId || !toId)
          return fail(repo, files, `fatal: ambiguous argument '${spec}': unknown revision`);
        const hidden = ancestorsOf(repo, fromId);
        commits = historyOf(repo, toId).filter((commit) => !hidden.has(commit.id));
      } else if (spec) {
        const found = resolveRev(repo, spec);
        if (!found)
          return fail(repo, files, `fatal: ambiguous argument '${spec}': unknown revision`);
        commits = historyOf(repo, found);
      } else if (rest.includes("--all")) {
        const order = Object.keys(repo.commits);
        const every = new Set<string>();
        for (const at of Object.values(repo.branches))
          for (const id of ancestorsOf(repo, at ?? null)) every.add(id);
        commits = [...every]
          .map((id) => repo.commits[id] as GitCommit)
          .sort((x, y) => y.at.localeCompare(x.at) || order.indexOf(y.id) - order.indexOf(x.id));
      } else {
        if (!tipId)
          return fail(
            repo,
            files,
            `fatal: your current branch '${repo.head}' does not have any commits yet`,
          );
        commits = historyOf(repo, tipId);
      }
      const output: string[] = [];
      for (const commit of commits.slice(
        0,
        Number.isFinite(limit) ? Math.max(limit, 0) : undefined,
      )) {
        const label = decorations(repo, commit.id);
        if (oneline) output.push(`${short(commit.id)}${label} ${firstLine(commit.message)}`);
        else
          output.push(
            `commit ${commit.id}${label}`,
            ...(commit.mergeParent && commit.parent
              ? [`Merge: ${short(commit.parent)} ${short(commit.mergeParent)}`]
              : []),
            `Author: ${commit.author}`,
            `Date:   ${new Date(commit.at).toUTCString()}`,
            "",
            `    ${commit.message}`,
            "",
          );
      }
      return done(repo, oneline ? output : output.slice(0, -1));
    }

    case "show": {
      const found = resolveRev(repo, rest.find((word) => !word.startsWith("-")) ?? "HEAD");
      const commit = found ? repo.commits[found] : undefined;
      if (!commit)
        return fail(repo, files, "fatal: bad revision. Make a commit first, or try HEAD.");
      const before = commit.parent ? (repo.commits[commit.parent]?.tree ?? {}) : {};
      return done(repo, [
        `commit ${commit.id}${decorations(repo, commit.id)}`,
        ...(commit.mergeParent && commit.parent
          ? [`Merge: ${short(commit.parent)} ${short(commit.mergeParent)}`]
          : []),
        `Author: ${commit.author}`,
        `Date:   ${new Date(commit.at).toUTCString()}`,
        "",
        `    ${commit.message}`,
        "",
        ...patchLines(before, commit.tree),
      ]);
    }

    case "diff": {
      const patch = rest.includes("-p") || rest.includes("--patch");
      const spec = rest.find((word) => !word.startsWith("-"));
      let from: Tree = repo.index;
      let to: Tree = working;
      let onlyKnown = true;
      if (spec?.includes("..")) {
        const triple = spec.includes("...");
        const [left = "", right = ""] = spec.split(triple ? "..." : "..");
        const [a, b] = [resolveRev(repo, left || "HEAD"), resolveRev(repo, right || "HEAD")];
        if (!a || !b)
          return fail(repo, files, `fatal: ambiguous argument '${spec}': unknown revision`);
        const base = triple ? mergeBase(repo, a, b) : a;
        from = base ? (repo.commits[base]?.tree ?? {}) : {};
        to = repo.commits[b]?.tree ?? {};
        onlyKnown = false;
      } else if (spec) {
        const found = resolveRev(repo, spec);
        if (!found)
          return fail(repo, files, `fatal: ambiguous argument '${spec}': unknown revision`);
        from = repo.commits[found]?.tree ?? {};
      } else if (rest.includes("--staged") || rest.includes("--cached")) {
        from = committed;
        to = repo.index;
        onlyKnown = false;
      }
      const changed = changes(from, to).filter(
        (change) => !onlyKnown || change.path in from || change.path in repo.index,
      );
      if (changed.length === 0) return done(repo, []);
      if (patch) {
        const keep = new Set(changed.map((change) => change.path));
        const pick = (tree: Tree) =>
          Object.fromEntries(Object.entries(tree).filter(([path]) => keep.has(path)));
        return done(repo, patchLines(pick(from), pick(to)));
      }
      return done(
        repo,
        changed.map((change) => {
          const counts = lineCounts(from[change.path] ?? "", to[change.path] ?? "");
          return ` ${change.path} | +${counts.added} -${counts.removed}`;
        }),
      );
    }

    case "restore": {
      const path = rest.find((word) => !word.startsWith("-"));
      if (!path) return fail(repo, files, "Say which file: git restore index.html");
      if (rest.includes("--ours") || rest.includes("--theirs"))
        return takeSide(rest.includes("--ours") ? "ours" : "theirs", path);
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
      if (rest.includes("-d") || rest.includes("-D")) {
        if (!name) return fail(repo, files, "Say which branch: git branch -d feature");
        if (!(name in repo.branches))
          return fail(repo, files, `error: branch '${name}' not found.`);
        if (name === repo.head)
          return fail(
            repo,
            files,
            `error: cannot delete branch '${name}' while you are on it.`,
            "Switch to another branch first.",
          );
        const at = repo.branches[name] ?? null;
        if (rest.includes("-d") && at && !ancestorsOf(repo, tipId).has(at))
          return fail(
            repo,
            files,
            `error: the branch '${name}' is not fully merged.`,
            `If you are sure you want to delete it, run: git branch -D ${name}`,
          );
        repo.branches = without(repo.branches as Record<string, string>, name);
        return done(repo, [`Deleted branch ${name} (was ${at ? short(at) : "unborn"}).`]);
      }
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
      if (command === "checkout" && (rest.includes("--ours") || rest.includes("--theirs")))
        return takeSide(rest.includes("--ours") ? "ours" : "theirs", name ?? "");
      if (!name) return fail(repo, files, `Say which branch: git ${command} main`);
      if (repo.merging)
        return fail(
          repo,
          files,
          "error: you are in the middle of a merge.",
          "Finish it with git commit, or stop with git merge --abort.",
        );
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
      const named = rest.filter((word) => !word.startsWith("-"));
      const forced = rest.some(
        (word) => word === "-f" || word === "--force" || word === "--force-with-lease",
      );
      const tags = repo.tags ?? {};
      const sent = repo.pushedTags ?? {};
      const tagNames = rest.includes("--tags")
        ? Object.keys(tags)
        : named[1] && named[1] in tags && !(named[1] in repo.branches)
          ? [named[1]]
          : null;
      if (tagNames) {
        const fresh = tagNames.filter((name) => sent[name] !== tags[name]);
        if (fresh.length === 0) return done(repo, ["Everything up-to-date"]);
        repo.pushedTags = {
          ...sent,
          ...Object.fromEntries(fresh.map((name) => [name, tags[name] as string])),
        };
        return done(repo, [
          `To ${repo.remote}`,
          ...fresh.map((name) => ` * [new tag]         ${name} -> ${name}`),
        ]);
      }
      const branch = named[1] ?? repo.head;
      const at = repo.branches[branch];
      if (!at)
        return fail(repo, files, `error: src refspec ${branch} does not match any (commit first)`);
      const before = repo.pushed[branch] ?? null;
      if (before === at) return done(repo, ["Everything up-to-date"]);
      if (before && !ancestorsOf(repo, at).has(before) && !forced) {
        const known = repo.tracking?.[branch] === before;
        return fail(
          repo,
          files,
          `To ${repo.remote}`,
          ` ! [rejected]        ${branch} -> ${branch} (${known ? "non-fast-forward" : "fetch first"})`,
          "error: failed to push some refs",
          known
            ? "Your branch and GitHub have gone different ways. Merge them with git pull first."
            : "GitHub has commits you don't. Bring them in first with git pull.",
        );
      }
      repo.pushed[branch] = at;
      repo.tracking = { ...(repo.tracking ?? {}), [branch]: at };
      return done(repo, [
        `To ${repo.remote}`,
        before
          ? `${forced && !ancestorsOf(repo, at).has(before) ? " + " : "   "}${short(before)}..${short(at)}  ${branch} -> ${branch}${forced && !ancestorsOf(repo, at).has(before) ? " (forced update)" : ""}`
          : ` * [new branch]      ${branch} -> ${branch}`,
      ]);
    }

    case "fetch":
    case "pull": {
      if (!repo.remote)
        return fail(
          repo,
          files,
          "fatal: No remote repository specified.",
          "Add your GitHub repository first: git remote add origin https://github.com/<you>/<repo>.git",
        );
      const known = repo.tracking ?? {};
      const next: Record<string, string> = {};
      for (const [branch, at] of Object.entries(repo.pushed)) if (at) next[branch] = at;
      const lines = Object.entries(next)
        .filter(([branch, at]) => known[branch] !== at)
        .map(([branch, at]) =>
          known[branch]
            ? `   ${short(known[branch] as string)}..${short(at)}  ${branch}       -> origin/${branch}`
            : ` * [new branch]      ${branch}       -> origin/${branch}`,
        );
      repo.tracking = next;
      const fetched = lines.length ? [`From ${repo.remote}`, ...lines] : [];
      if (command === "fetch") return done(repo, fetched);
      if (!next[repo.head])
        return fail(
          repo,
          files,
          ...fetched,
          `There is nothing on GitHub called '${repo.head}' yet.`,
          `Send it first: git push -u origin ${repo.head}`,
        );
      const joined = runGit(
        repo,
        files,
        `git ${rest.includes("--rebase") ? "rebase" : "merge"} origin/${repo.head}`,
        now,
        author,
      );
      return {
        ...joined,
        output: [...fetched, ...joined.output],
      };
    }

    case "merge": {
      if (rest.includes("--abort")) {
        const merging = repo.merging;
        if (!merging)
          return fail(repo, files, "fatal: There is no merge to abort (MERGE_HEAD missing).");
        const tree = repo.commits[merging.ours]?.tree ?? {};
        const keep = new Set([...Object.keys(tree), ...merging.paths, ...Object.keys(repo.index)]);
        repo.merging = null;
        repo.index = { ...tree };
        return done(repo, [], swapFiles(files, keep, tree));
      }
      const target = rest.find((word) => !word.startsWith("-"));
      if (!target) return fail(repo, files, "Say which branch to bring in: git merge feature");
      if (repo.merging)
        return fail(
          repo,
          files,
          "error: you have not finished the last merge.",
          "Fix the conflicts and git commit, or stop with git merge --abort.",
        );
      const theirs = resolveRev(repo, target);
      if (!theirs) return fail(repo, files, `merge: ${target} - not something we can merge`);
      if (!tipId) return fail(repo, files, "fatal: make a commit on this branch first.");
      if (isDirty())
        return fail(
          repo,
          files,
          "error: your changes would be overwritten by the merge.",
          "Commit them first (git add, then git commit), or put them aside with git stash.",
        );
      if (ancestorsOf(repo, tipId).has(theirs)) return done(repo, ["Already up to date."]);
      const theirTree = repo.commits[theirs]?.tree ?? {};
      if (ancestorsOf(repo, theirs).has(tipId) && !rest.includes("--no-ff")) {
        repo.branches[repo.head] = theirs;
        repo.index = { ...theirTree };
        return done(
          repo,
          [
            `Updating ${short(tipId)}..${short(theirs)}`,
            "Fast-forward",
            ...treeSummary(committed, theirTree),
          ],
          swapFiles(files, owned(), theirTree),
        );
      }
      const base = mergeBase(repo, tipId, theirs);
      const outcome = mergeTrees(
        base ? (repo.commits[base]?.tree ?? {}) : {},
        committed,
        theirTree,
        target,
      );
      const notes = outcome.auto.map((path) => `Auto-merging ${path}`);
      if (outcome.conflicts.length) {
        repo.merging = {
          branch: target,
          ours: tipId,
          theirs,
          conflicts: outcome.conflicts,
          paths: outcome.paths,
        };
        repo.index = { ...outcome.tree };
        for (const path of outcome.conflicts) {
          if (path in committed) repo.index[path] = committed[path] as string;
          else repo.index = without(repo.index, path);
        }
        return fail(
          repo,
          swapFiles(files, owned(), outcome.tree),
          ...notes,
          ...outcome.conflicts.map((path) => `CONFLICT (content): Merge conflict in ${path}`),
          "Automatic merge failed; fix conflicts and then commit the result.",
        );
      }
      const flag = rest.findIndex((word) => word === "-m");
      const message = (flag >= 0 ? rest[flag + 1]?.trim() : "") || `Merge branch '${target}'`;
      record(repo, message, { ...outcome.tree }, now, author, theirs);
      repo.index = { ...outcome.tree };
      return done(
        repo,
        [...notes, "Merge made by the 'ort' strategy.", ...treeSummary(committed, outcome.tree)],
        swapFiles(files, owned(), outcome.tree),
      );
    }

    case "rebase": {
      const target = rest.find((word) => !word.startsWith("-"));
      if (!target) return fail(repo, files, "Say what to rebase onto: git rebase main");
      if (repo.merging) return fail(repo, files, "error: finish or abort the merge first.");
      const onto = resolveRev(repo, target);
      if (!onto) return fail(repo, files, `fatal: invalid upstream '${target}'`);
      if (!tipId) return fail(repo, files, "fatal: make a commit on this branch first.");
      if (isDirty())
        return fail(
          repo,
          files,
          "error: cannot rebase: you have changes that aren't committed.",
          "Commit them first, or put them aside with git stash.",
        );
      if (ancestorsOf(repo, tipId).has(onto))
        return done(repo, [`Current branch ${repo.head} is up to date.`]);
      const ontoTree = repo.commits[onto]?.tree ?? {};
      const finish = (tip: string, tree: Tree) => {
        repo.branches[repo.head] = tip;
        repo.index = { ...tree };
        return done(
          repo,
          [`Successfully rebased and updated refs/heads/${repo.head}.`],
          swapFiles(files, owned(), tree),
        );
      };
      if (ancestorsOf(repo, onto).has(tipId)) return finish(onto, ontoTree);
      const base = mergeBase(repo, tipId, onto);
      const chain: GitCommit[] = [];
      for (let id: string | null = tipId; id && id !== base;) {
        const commit: GitCommit | undefined = repo.commits[id];
        if (!commit) break;
        if (commit.mergeParent)
          return fail(
            repo,
            files,
            "Witness rebases a straight line of commits, and this branch has a merge in it.",
            "Use git merge instead.",
          );
        chain.unshift(commit);
        id = commit.parent;
      }
      let tip = onto;
      let tipTree = ontoTree;
      for (const commit of chain) {
        const before = commit.parent ? (repo.commits[commit.parent]?.tree ?? {}) : {};
        const outcome = mergeTrees(before, tipTree, commit.tree, firstLine(commit.message));
        if (outcome.conflicts.length)
          return fail(
            repoIn,
            files,
            ...outcome.conflicts.map((path) => `CONFLICT (content): Merge conflict in ${path}`),
            `Could not replay "${firstLine(commit.message)}" on top of ${target}.`,
            "Witness stops a rebase that conflicts and changes nothing. Use git merge, and settle the conflict there.",
          );
        if (JSON.stringify(outcome.tree) === JSON.stringify(tipTree)) continue;
        const saved = repo.branches[repo.head];
        repo.branches[repo.head] = tip;
        tip = record(repo, commit.message, outcome.tree, now, commit.author);
        repo.branches[repo.head] = saved ?? null;
        tipTree = outcome.tree;
      }
      return finish(tip, tipTree);
    }

    case "revert": {
      const target = rest.find((word) => !word.startsWith("-"));
      if (!target) return fail(repo, files, "Say which commit to undo: git revert HEAD");
      const found = resolveRev(repo, target);
      const commit = found ? repo.commits[found] : undefined;
      if (!found || !commit) return fail(repo, files, `fatal: bad revision '${target}'`);
      if (commit.mergeParent)
        return fail(
          repo,
          files,
          `error: commit ${short(found)} is a merge, and Witness can't revert those yet.`,
        );
      if (repo.merging || isDirty())
        return fail(
          repo,
          files,
          "error: your changes would be overwritten by the revert.",
          "Commit them first, or put them aside with git stash.",
        );
      if (!tipId) return fail(repo, files, "fatal: nothing to revert yet.");
      const before = commit.parent ? (repo.commits[commit.parent]?.tree ?? {}) : {};
      const outcome = mergeTrees(commit.tree, committed, before, `parent of ${short(found)}`);
      if (outcome.conflicts.length)
        return fail(
          repo,
          files,
          ...outcome.conflicts.map((path) => `CONFLICT (content): Merge conflict in ${path}`),
          `error: could not revert ${short(found)}: later commits changed the same lines.`,
          "Witness changes nothing here. Revert the newest commit first.",
        );
      if (JSON.stringify(outcome.tree) === JSON.stringify(committed))
        return fail(repo, files, "nothing to revert: that commit's changes are already undone.");
      const message = `Revert "${commit.message}"`;
      const id = record(repo, message, outcome.tree, now, author);
      repo.index = { ...outcome.tree };
      return done(
        repo,
        [`[${repo.head} ${short(id)}] ${message}`, ...treeSummary(committed, outcome.tree)],
        swapFiles(files, owned(), outcome.tree),
      );
    }

    case "reset": {
      const mode = rest.includes("--hard") ? "hard" : rest.includes("--soft") ? "soft" : "mixed";
      const target = rest.find((word) => !word.startsWith("-")) ?? "HEAD";
      const found = resolveRev(repo, target);
      if (!found) {
        return fail(
          repo,
          files,
          `fatal: ambiguous argument '${target}': unknown revision`,
          isFilePath(target)
            ? `To take a file out of the next commit, use git restore --staged ${target}`
            : "Try HEAD, HEAD~1, a branch name, or the start of a commit id from git log.",
        );
      }
      if (repo.merging && mode !== "hard")
        return fail(repo, files, "fatal: you are in the middle of a merge. Use git merge --abort.");
      const commit = repo.commits[found] as GitCommit;
      const keep = owned();
      repo.branches[repo.head] = found;
      if (mode === "soft") return done(repo, []);
      repo.index = { ...commit.tree };
      if (mode === "hard") {
        repo.merging = null;
        return done(
          repo,
          [`HEAD is now at ${short(found)} ${firstLine(commit.message)}`],
          swapFiles(files, keep, commit.tree),
        );
      }
      const left = changes(repo.index, working).filter(
        (change) => change.path in repo.index || change.kind === "deleted",
      );
      return done(
        repo,
        left.length
          ? [
              "Unstaged changes after reset:",
              ...left.map((change) => `${change.kind === "deleted" ? "D" : "M"}\t${change.path}`),
            ]
          : [],
      );
    }

    case "stash": {
      const sub = rest[0] && !rest[0].startsWith("-") ? rest[0] : "push";
      const saved = repo.stash ?? [];
      if (sub === "list")
        return done(
          repo,
          saved.map((entry, index) => `stash@{${index}}: ${entry.message}`),
        );
      if (sub === "push") {
        if (!tipId)
          return fail(
            repo,
            files,
            "You do not have a commit yet, so there is nothing to stash on.",
          );
        if (!isDirty()) return done(repo, ["No local changes to save"]);
        const named = rest.findIndex((word) => word === "-m");
        const message =
          named >= 0 && rest[named + 1]
            ? `On ${repo.head}: ${rest[named + 1]}`
            : `WIP on ${repo.head}: ${short(tipId)} ${firstLine(repo.commits[tipId]?.message ?? "")}`;
        const paths = [...new Set([...Object.keys(committed), ...Object.keys(repo.index)])];
        const tree = Object.fromEntries(
          paths.filter((path) => path in working).map((path) => [path, working[path] as string]),
        );
        const keep = owned();
        repo.stash = [{ message, tree, base: { ...committed } }, ...saved];
        repo.index = { ...committed };
        return done(
          repo,
          [`Saved working directory and index state ${message}`],
          swapFiles(files, keep, committed),
        );
      }
      if (sub === "pop" || sub === "apply") {
        const entry = saved[0];
        if (!entry)
          return fail(repo, files, "error: no stash entries found. Nothing was put aside.");
        if (isDirty())
          return fail(
            repo,
            files,
            "error: your changes would be overwritten by the stash.",
            "Commit them first, or stash them too.",
          );
        const outcome = mergeTrees(entry.base, committed, entry.tree, "Stashed changes");
        const next = swapFiles(files, owned(), outcome.tree);
        if (outcome.conflicts.length)
          return fail(
            repo,
            next,
            ...outcome.conflicts.map((path) => `CONFLICT (content): Merge conflict in ${path}`),
            "The stash is kept in case you need it again.",
          );
        if (sub === "pop") repo.stash = saved.slice(1);
        return done(
          repo,
          [`Brought back: ${entry.message}`, ...(sub === "pop" ? ["Dropped stash@{0}"] : [])],
          next,
        );
      }
      if (sub === "drop") {
        if (!saved[0]) return fail(repo, files, "error: no stash entries found.");
        repo.stash = saved.slice(1);
        return done(repo, [`Dropped stash@{0} (${saved[0].message})`]);
      }
      return fail(repo, files, "git stash: use push, pop, apply, list or drop");
    }

    case "tag": {
      const tags = repo.tags ?? {};
      if (rest[0] === "-d") {
        const name = rest[1] ?? "";
        if (!(name in tags)) return fail(repo, files, `error: tag '${name}' not found.`);
        const was = tags[name] as string;
        repo.tags = without(tags, name);
        return done(repo, [`Deleted tag '${name}' (was ${short(was)})`]);
      }
      const messageAt = rest.indexOf("-m");
      const given = rest.filter(
        (word, index) => !word.startsWith("-") && !(messageAt >= 0 && index === messageAt + 1),
      );
      if (given.length === 0) return done(repo, Object.keys(tags).sort());
      const name = given[0] as string;
      if (!/^[A-Za-z0-9][A-Za-z0-9._/-]{0,39}$/.test(name))
        return fail(repo, files, `fatal: '${name}' is not a valid tag name (try v1.0)`);
      if (name in tags) return fail(repo, files, `fatal: tag '${name}' already exists`);
      const found = resolveRev(repo, given[1] ?? "HEAD");
      if (!found)
        return fail(
          repo,
          files,
          `fatal: failed to resolve '${given[1] ?? "HEAD"}' as a valid ref.`,
        );
      repo.tags = { ...tags, [name]: found };
      return done(repo, []);
    }

    default:
      return fail(repo, files, `git: '${command}' isn't one Witness knows yet. Type help.`);
  }
}

/** Which of a terminal exercise's goals the repository meets. */
export function goalsMet(repo: GitRepo | null, files: Files, goals: TerminalGoal[]): boolean[] {
  const tip = repo ? (repo.branches[repo.head] ?? null) : null;
  const history = repo ? historyOf(repo, tip) : [];
  const lineLength = (() => {
    let count = 0;
    let id = tip;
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
        return lineLength >= goal.min;
      case "branch":
        return goal.name in repo.branches && Boolean(repo.branches[goal.name]);
      case "pushed":
        return Object.entries(repo.pushed).some(
          ([branch, at]) => at && at === repo.branches[branch],
        );
      case "clean": {
        const tree = tip ? (repo.commits[tip]?.tree ?? {}) : {};
        const working = Object.entries(files).filter(([, text]) => text !== undefined);
        return (
          Boolean(tip) &&
          !repo.merging &&
          working.length === Object.keys(tree).length &&
          working.every(([path, text]) => tree[path] === text) &&
          JSON.stringify(repo.index) === JSON.stringify(tree)
        );
      }
      case "merged": {
        const found = resolveRev(repo, goal.name);
        return Boolean(found && tip && ancestorsOf(repo, tip).has(found));
      }
      case "mergeCommit":
        return history.some((commit) => Boolean(commit.mergeParent));
      case "linear":
        return history.length > 0 && history.every((commit) => !commit.mergeParent);
      case "resolved":
        return (
          !repo.merging &&
          history.some((commit) => Boolean(commit.mergeParent)) &&
          Object.values(files).every((text) => !hasMarkers(text))
        );
      case "headMessage":
        return Boolean(
          tip && repo.commits[tip]?.message.toLowerCase().includes(goal.includes.toLowerCase()),
        );
      case "file": {
        const text = files[goal.path];
        if (text === undefined) return false;
        return (
          (goal.includes === undefined || text.includes(goal.includes)) &&
          (goal.excludes === undefined || !text.includes(goal.excludes))
        );
      }
      case "pushedBranch":
        return Boolean(
          repo.branches[goal.name] && repo.pushed[goal.name] === repo.branches[goal.name],
        );
      case "deleted":
        return !(goal.name in repo.branches);
      case "stashed":
        return (repo.stash?.length ?? 0) >= 1;
      case "tagged":
        return (
          goal.name in (repo.tags ?? {}) && (!goal.pushed || goal.name in (repo.pushedTags ?? {}))
        );
      case "synced":
        return Boolean(tip && repo.pushed[repo.head] === tip && repo.tracking?.[repo.head] === tip);
    }
  });
}
