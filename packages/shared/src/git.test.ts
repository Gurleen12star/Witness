import { describe, expect, it } from "vitest";
import { goalsMet, runGit, words, type GitRepo } from "./git.js";
import type { Files } from "./curriculum.js";

/** Runs commands in order, like a student at the terminal, and keeps every screen. */
function session(start: Files = {}) {
  let repo: GitRepo | null = null;
  let files: Files = start;
  let clock = Date.UTC(2026, 11, 9, 10, 0, 0);
  const run = (line: string) => {
    clock += 60_000;
    const result = runGit(repo, files, line, new Date(clock), "Asha");
    repo = result.repo;
    files = result.files;
    return result;
  };
  return {
    run,
    get repo() {
      return repo;
    },
    get files() {
      return files;
    },
    edit(path: string, text: string) {
      files = { ...files, [path]: text };
    },
  };
}

describe("git in the browser", () => {
  it("splits a command line, keeping quoted messages whole", () => {
    expect(words('git commit -m "Add the home page"')).toEqual([
      "git",
      "commit",
      "-m",
      "Add the home page",
    ]);
    expect(words("git  add   .")).toEqual(["git", "add", "."]);
  });

  it("needs git init first, and says so", () => {
    const git = session({ "index.html": "<h1>Hi</h1>" });
    expect(git.run("git status")).toMatchObject({
      ok: false,
      output: ["fatal: not a git repository", "Start one first: git init"],
    });
    expect(git.run("git init").output).toEqual([
      "Initialized empty Git repository in /project/.git/",
    ]);
  });

  it("stages, commits and shows history, like Git", () => {
    const git = session({ "index.html": "<h1>Hi</h1>" });
    git.run("git init");
    expect(git.run("git status").output).toEqual([
      "On branch main",
      "",
      "No commits yet",
      "",
      "Untracked files:",
      '  (use "git add <file>" to include them)',
      "  index.html",
    ]);
    expect(git.run('git commit -m "First"')).toMatchObject({ ok: false });
    git.run("git add .");
    expect(git.run("git status").output).toContain("  new file:   index.html");
    const first = git.run('git commit -m "Add the home page"');
    expect(first.output[0]).toMatch(/^\[main \(root-commit\) [0-9a-f]{7}\] Add the home page$/);
    expect(first.output[1]).toBe(" 1 file changed, 1 insertion(+), 0 deletions(-)");
    expect(git.run("git status").output).toEqual([
      "On branch main",
      "",
      "nothing to commit, working tree clean",
    ]);

    git.edit("index.html", "<h1>Hello</h1>\n<p>New</p>");
    expect(git.run("git status").output).toContain("  modified:   index.html");
    expect(git.run("git diff").output).toEqual([" index.html | +2 -1"]);
    git.run("git add index.html");
    git.run('git commit -m "Say hello"');
    const log = git.run("git log --oneline").output;
    expect(log).toHaveLength(2);
    expect(log[0]).toMatch(/^[0-9a-f]{7} \(HEAD -> main\) Say hello$/);
    expect(log[1]).toMatch(/^[0-9a-f]{7} Add the home page$/);
    expect(git.run("git log").output[1]).toBe("Author: Asha");
  });

  it("undoes changes to a file with restore", () => {
    const git = session({ "index.html": "<h1>Hi</h1>" });
    git.run("git init");
    git.run("git add .");
    git.run('git commit -m "Home"');
    git.edit("index.html", "oops");
    git.run("git restore index.html");
    expect(git.files["index.html"]).toBe("<h1>Hi</h1>");
  });

  it("makes branches and switches between them, files and all", () => {
    const git = session({ "index.html": "<h1>Home</h1>" });
    git.run("git init");
    git.run("git add .");
    git.run('git commit -m "Home"');
    expect(git.run("git switch -c about-page").output).toEqual([
      "Switched to a new branch 'about-page'",
    ]);
    git.edit("pages/about.html", "<h1>About</h1>");
    git.run("git add pages/about.html");
    git.run('git commit -m "About page"');
    expect(git.run("git branch").output).toEqual(["* about-page", "  main"]);
    git.run("git switch main");
    expect(git.files["pages/about.html"]).toBeUndefined();
    git.run("git switch about-page");
    expect(git.files["pages/about.html"]).toBe("<h1>About</h1>");
    // Uncommitted work blocks a switch instead of being lost.
    git.edit("index.html", "changed");
    git.run("git add .");
    expect(git.run("git switch main")).toMatchObject({ ok: false });
    expect(git.run("git switch nowhere").output[0]).toBe("fatal: invalid reference: nowhere");
  });

  it("pushes to a GitHub remote once one is added", () => {
    const git = session({ "index.html": "<h1>Hi</h1>" });
    git.run("git init");
    git.run("git add .");
    git.run('git commit -m "Home"');
    expect(git.run("git push").output[0]).toBe("fatal: No configured push destination.");
    expect(git.run("git remote add origin http://evil.example/x").ok).toBe(false);
    git.run("git remote add origin https://github.com/asha/portfolio.git");
    expect(git.run("git push -u origin main").output).toEqual([
      "To https://github.com/asha/portfolio.git",
      " * [new branch]      main -> main",
    ]);
    expect(git.run("git push").output).toEqual(["Everything up-to-date"]);
  });

  it("has a few shell commands, and says when one isn't there", () => {
    const git = session({ "index.html": "<p>x</p>" });
    expect(git.run("ls").output).toEqual(["index.html"]);
    expect(git.run("cat index.html").output).toEqual(["<p>x</p>"]);
    git.run("touch css/site.css");
    expect(git.files["css/site.css"]).toBe("");
    expect(git.run("touch ../x.sh").ok).toBe(false);
    expect(git.run("rm -rf /").output[0]).toMatch(/command not found/);
    expect(git.run("clear").clear).toBe(true);
    git.run('echo "<h1>Notes</h1>" > notes.html');
    git.run('echo "<p>More</p>" >> notes.html');
    expect(git.files["notes.html"]).toBe("<h1>Notes</h1>\n<p>More</p>\n");
  });

  it("says which of an exercise's goals are met", () => {
    const git = session({ "index.html": "<h1>Hi</h1>" });
    const goals = [
      { kind: "initialised" as const, label: "a repository" },
      { kind: "commits" as const, label: "two commits", min: 2 },
      { kind: "clean" as const, label: "nothing left to commit" },
      { kind: "branch" as const, label: "a branch called about", name: "about" },
      { kind: "pushed" as const, label: "pushed" },
    ];
    expect(goalsMet(git.repo, git.files, goals)).toEqual([false, false, false, false, false]);
    git.run("git init");
    git.run("git add .");
    git.run('git commit -m "One"');
    git.edit("index.html", "<h1>Hello</h1>");
    expect(goalsMet(git.repo, git.files, goals)).toEqual([true, false, false, false, false]);
    git.run("git add .");
    git.run('git commit -m "Two"');
    git.run("git branch about");
    git.run("git remote add origin https://github.com/asha/site.git");
    git.run("git push -u origin main");
    expect(goalsMet(git.repo, git.files, goals)).toEqual([true, true, true, true, true]);
  });
});
