import { describe, expect, it } from "vitest";
import { goalsMet, runGit, type GitRepo } from "./git.js";
import type { Files } from "./curriculum.js";

/** A student at the terminal, with a clock that moves a minute per command. */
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
  const all = (...lines: string[]) => lines.forEach(run);
  return {
    run,
    all,
    get repo() {
      return repo as GitRepo;
    },
    get files() {
      return files;
    },
    edit(path: string, text: string) {
      files = { ...files, [path]: text };
    },
  };
}

const START = { "style.css": "h1 {\n  color: navy;\n}\n", "index.html": "<h1>Hi</h1>\n" };

/** main has one commit; `feature` has moved ahead of it. */
function withBranch() {
  const git = session(START);
  git.all("git init", "git add .", 'git commit -m "Start"');
  git.run("git switch -c feature");
  git.run('echo "<p>New</p>" >> index.html');
  git.all("git add .", 'git commit -m "Add a paragraph"');
  return git;
}

describe("merging", () => {
  it("fast-forwards when main has not moved", () => {
    const git = withBranch();
    git.run("git switch main");
    expect(git.files["index.html"]).toBe("<h1>Hi</h1>\n");
    const result = git.run("git merge feature");
    expect(result.ok).toBe(true);
    expect(result.output[1]).toBe("Fast-forward");
    expect(git.files["index.html"]).toBe("<h1>Hi</h1>\n<p>New</p>\n");
    expect(git.run("git log --oneline").output).toHaveLength(2);
  });

  it("says when there is nothing to merge", () => {
    const git = withBranch();
    expect(git.run("git merge main").output).toEqual(["Already up to date."]);
    expect(git.run("git merge nope")).toMatchObject({ ok: false });
  });

  it("joins branches that changed different files, with a merge commit", () => {
    const git = withBranch();
    git.run("git switch main");
    git.run('echo "p { margin: 0; }" >> style.css');
    git.all("git add .", 'git commit -m "Reset paragraph margin"');
    const result = git.run("git merge feature");
    expect(result.ok).toBe(true);
    expect(result.output).toContain("Merge made by the 'ort' strategy.");
    expect(git.files["index.html"]).toBe("<h1>Hi</h1>\n<p>New</p>\n");
    expect(git.files["style.css"]).toContain("p { margin: 0; }");
    const log = git.run("git log").output;
    expect(log.some((line) => line.startsWith("Merge: "))).toBe(true);
    expect(git.run("git log --oneline").output).toHaveLength(4);
    expect(git.run("git status").output).toContain("nothing to commit, working tree clean");
  });

  it("combines edits to different lines of one file", () => {
    const git = session({ "page.html": "<h1>A</h1>\n<p>B</p>\n<p>C</p>\n" });
    git.all("git init", "git add .", 'git commit -m "Start"', "git switch -c top");
    git.run('echo "<h1>A2</h1>\n<p>B</p>\n<p>C</p>" > page.html');
    git.all("git add .", 'git commit -m "Change the heading"', "git switch main");
    git.run('echo "<h1>A</h1>\n<p>B</p>\n<p>C2</p>" > page.html');
    git.all("git add .", 'git commit -m "Change the end"');
    const result = git.run("git merge top");
    expect(result.ok).toBe(true);
    expect(result.output).toContain("Auto-merging page.html");
    expect(git.files["page.html"]).toBe("<h1>A2</h1>\n<p>B</p>\n<p>C2</p>\n");
  });

  it("stops on a conflict, marks the file, and finishes once it is settled", () => {
    const git = withBranch();
    git.run("git switch main");
    git.run('echo "<h1>Hi</h1>\n<p>Main</p>" > index.html');
    git.all("git add .", 'git commit -m "Main paragraph"');
    const merged = git.run("git merge feature");
    expect(merged.ok).toBe(false);
    expect(merged.output).toContain("CONFLICT (content): Merge conflict in index.html");
    expect(git.files["index.html"]).toBe(
      "<h1>Hi</h1>\n<<<<<<< HEAD\n<p>Main</p>\n=======\n<p>New</p>\n>>>>>>> feature\n",
    );
    expect(git.run("git status").output).toEqual(
      expect.arrayContaining(["You have unmerged paths.", "  both modified:   index.html"]),
    );
    // The student cannot commit or add it while the markers are in.
    expect(git.run('git commit -m "Merge"').ok).toBe(false);
    expect(git.run("git add index.html").output[0]).toMatch(/still has/);
    expect(git.run("git switch feature").ok).toBe(false);
    git.run('echo "<h1>Hi</h1>\n<p>Main</p>\n<p>New</p>" > index.html');
    expect(git.run("git add index.html").ok).toBe(true);
    expect(git.run("git status").output).toContain(
      "All conflicts fixed but you are still merging.",
    );
    // Without -m, Git writes its usual message for a merge.
    expect(git.run("git commit").ok).toBe(true);
    expect(git.repo.merging).toBeNull();
    expect(git.run("git log --oneline").output[0]).toMatch(/Merge branch 'feature'$/);
  });

  it("takes one side with checkout --ours and --theirs", () => {
    const git = withBranch();
    git.run("git switch main");
    git.run('echo "<h1>Hi</h1>\n<p>Main</p>" > index.html');
    git.all("git add .", 'git commit -m "Main paragraph"');
    git.run("git merge feature");
    git.run("git checkout --theirs index.html");
    expect(git.files["index.html"]).toBe("<h1>Hi</h1>\n<p>New</p>\n");
    git.run("git checkout --ours index.html");
    expect(git.files["index.html"]).toBe("<h1>Hi</h1>\n<p>Main</p>\n");
    expect(git.run("git add index.html").ok).toBe(true);
    expect(git.run('git commit -m "Keep main"').ok).toBe(true);
  });

  it("can be abandoned with --abort, leaving the files as they were", () => {
    const git = withBranch();
    git.run("git switch main");
    git.run('echo "<h1>Hi</h1>\n<p>Main</p>" > index.html');
    git.all("git add .", 'git commit -m "Main paragraph"');
    git.run("touch notes.html");
    git.run("git merge feature");
    expect(git.run("git merge --abort").ok).toBe(true);
    expect(git.files["index.html"]).toBe("<h1>Hi</h1>\n<p>Main</p>\n");
    expect(git.files["notes.html"]).toBe("");
    expect(git.run("git status").output).not.toContain("You have unmerged paths.");
    expect(git.run("git merge --abort").ok).toBe(false);
  });

  it("refuses to merge over uncommitted work, and deletes merged branches", () => {
    const git = withBranch();
    git.run("git switch main");
    git.edit("index.html", "<h1>Changed</h1>\n");
    expect(git.run("git merge feature").ok).toBe(false);
    git.run("git restore index.html");
    git.run("git merge feature");
    expect(git.run("git branch -d feature").output[0]).toMatch(/^Deleted branch feature/);
    expect(git.run("git branch").output).toEqual(["* main"]);
    expect(git.run("git branch -d main").ok).toBe(false);
  });

  it("will not delete a branch that was never merged, unless forced", () => {
    const git = withBranch();
    git.run("git switch main");
    expect(git.run("git branch -d feature").output[0]).toMatch(/not fully merged/);
    expect(git.run("git branch -D feature").ok).toBe(true);
  });
});

describe("rebasing", () => {
  it("replays a branch on top of main, keeping a straight line", () => {
    const git = withBranch();
    git.run("git switch main");
    git.run('echo "p { margin: 0; }" >> style.css');
    git.all("git add .", 'git commit -m "Reset margin"', "git switch feature");
    const result = git.run("git rebase main");
    expect(result.ok).toBe(true);
    expect(result.output[0]).toMatch(/Successfully rebased/);
    expect(
      git.run("git log --oneline").output.map((line) => line.replace(/^\w+ (\(.*?\) )?/, "")),
    ).toEqual(["Add a paragraph", "Reset margin", "Start"]);
    expect(git.files["style.css"]).toContain("margin: 0");
    expect(git.files["index.html"]).toContain("<p>New</p>");
    expect(goalsMet(git.repo, git.files, [{ kind: "linear", label: "straight" }])).toEqual([true]);
  });

  it("fast-forwards, and stops (changing nothing) on a conflict", () => {
    const git = withBranch();
    expect(git.run("git rebase feature").output[0]).toMatch(/up to date/);
    git.run("git switch main");
    expect(git.run("git rebase feature").output[0]).toMatch(/Successfully rebased/);
    git.run("git switch -c other");
    git.run('echo "<h1>Other</h1>" > index.html');
    git.all("git add .", 'git commit -m "Other heading"', "git switch main");
    git.run('echo "<h1>Main</h1>" > index.html');
    git.all("git add .", 'git commit -m "Main heading"', "git switch other");
    const before = git.repo.branches.other;
    const result = git.run("git rebase main");
    expect(result.ok).toBe(false);
    expect(result.output.join(" ")).toMatch(/CONFLICT/);
    expect(git.repo.branches.other).toBe(before);
  });
});

describe("undoing", () => {
  function twoCommits() {
    const git = session(START);
    git.all("git init", "git add .", 'git commit -m "Start"');
    git.run('echo "<p>Two</p>" >> index.html');
    git.all("git add .", 'git commit -m "Add two"');
    git.run('echo "<p>Three</p>" >> index.html');
    git.all("git add .", 'git commit -m "Add three"');
    return git;
  }

  it("reverts a commit with a new commit, keeping history", () => {
    const git = twoCommits();
    const result = git.run("git revert HEAD");
    expect(result.ok).toBe(true);
    expect(git.run("git log --oneline").output).toHaveLength(4);
    expect(git.run("git log --oneline").output[0]).toMatch(/Revert "Add three"$/);
    expect(git.files["index.html"]).toBe("<h1>Hi</h1>\n<p>Two</p>\n");
    expect(git.run("git revert HEAD~2").ok).toBe(true);
  });

  it("reverts an older commit that later ones did not touch the same lines of", () => {
    const git = twoCommits();
    expect(git.run("git revert HEAD~1").ok).toBe(false); // lines moved on
  });

  it("resets softly, mixed and hard", () => {
    const git = twoCommits();
    git.run("git reset --soft HEAD~1");
    expect(git.run("git status").output).toContain("Changes to be committed:");
    expect(git.run("git log --oneline").output).toHaveLength(2);
    git.run('git commit -m "Add three again"');
    git.run("git reset HEAD~1");
    expect(git.run("git status").output).toContain("Changes not staged for commit:");
    expect(git.files["index.html"]).toContain("<p>Three</p>");
    git.run("git reset --hard HEAD~1");
    expect(git.files["index.html"]).toBe("<h1>Hi</h1>\n");
    expect(git.run("git log --oneline").output).toHaveLength(1);
    expect(git.run("git reset nonsense").ok).toBe(false);
    expect(git.run("git reset index.html").output.join(" ")).toMatch(/restore --staged/);
  });

  it("amends the last commit's message or contents", () => {
    const git = twoCommits();
    git.run('git commit --amend -m "Add the third paragraph"');
    expect(git.run("git log --oneline").output[0]).toMatch(/Add the third paragraph$/);
    expect(git.run("git log --oneline").output).toHaveLength(3);
    git.run('echo "<p>Four</p>" >> index.html');
    git.run("git add .");
    git.run("git commit --amend --no-edit");
    expect(git.run("git log --oneline").output).toHaveLength(3);
    expect(git.run("git show").output.join("\n")).toContain("+<p>Four</p>");
    expect(git.run("git commit --amend").ok).toBe(false);
  });

  it("puts work aside with stash and brings it back", () => {
    const git = twoCommits();
    git.edit("index.html", "<h1>Draft</h1>\n<p>Two</p>\n<p>Three</p>\n");
    git.run("touch notes.html");
    const saved = git.run("git stash");
    expect(saved.output[0]).toMatch(/^Saved working directory and index state WIP on main/);
    expect(git.files["index.html"]).toBe("<h1>Hi</h1>\n<p>Two</p>\n<p>Three</p>\n");
    expect(git.files["notes.html"]).toBe("");
    expect(git.run("git stash list").output).toHaveLength(1);
    expect(git.run("git stash").output).toEqual(["No local changes to save"]);
    git.run("git stash pop");
    expect(git.files["index.html"]).toBe("<h1>Draft</h1>\n<p>Two</p>\n<p>Three</p>\n");
    expect(git.run("git stash list").output).toEqual([]);
    expect(git.run("git stash pop").ok).toBe(false);
  });

  it("tags a commit by name", () => {
    const git = twoCommits();
    git.run("git tag v1.0");
    git.run('git tag -a v0.1 -m "First" HEAD~2');
    expect(git.run("git tag").output).toEqual(["v0.1", "v1.0"]);
    expect(git.run("git log --oneline").output[0]).toContain("tag: v1.0");
    expect(git.run("git tag v1.0").ok).toBe(false);
    expect(git.run("git tag -d v0.1").ok).toBe(true);
    expect(git.run("git tag bad name!").ok).toBe(false);
  });
});

describe("working with GitHub and a team", () => {
  function published() {
    const git = session(START);
    git.all(
      "git init",
      "git add .",
      'git commit -m "Start"',
      "git remote add origin https://github.com/asha/site.git",
      "git push -u origin main",
    );
    return git;
  }

  it("pulls in a teammate's commit, and push is rejected until you do", () => {
    const git = published();
    git.run('teammate append index.html "<p>From Sam</p>" "Sam adds a line"');
    git.run('echo "<p>Mine</p>" >> index.html');
    git.all("git add .", 'git commit -m "My line"');
    const rejected = git.run("git push");
    expect(rejected.ok).toBe(false);
    expect(rejected.output.join(" ")).toMatch(/rejected.*fetch first/);
    const fetched = git.run("git fetch");
    expect(fetched.output[0]).toMatch(/^From https:\/\/github.com/);
    expect(git.run("git status").output.join(" ")).toMatch(/have diverged/);
    expect(git.run("git push").output.join(" ")).toMatch(/non-fast-forward/);
    const pulled = git.run("git pull");
    expect(pulled.ok).toBe(false); // both added to the end of the file: a conflict
    git.run('echo "<h1>Hi</h1>\n<p>From Sam</p>\n<p>Mine</p>" > index.html');
    git.all("git add .", 'git commit -m "Merge origin/main"');
    expect(git.run("git push").ok).toBe(true);
    expect(
      goalsMet(git.repo, git.files, [
        { kind: "synced", label: "in step" },
        { kind: "merged", label: "has Sam's work", name: "origin/main" },
        { kind: "resolved", label: "settled" },
      ]),
    ).toEqual([true, true, true]);
  });

  it("pulls cleanly when the changes are in different files", () => {
    const git = published();
    git.run('teammate append style.css "p { margin: 0; }" "Sam styles paragraphs"');
    expect(git.run("git fetch").ok).toBe(true);
    expect(git.run("git status").output.join(" ")).toMatch(/behind 'origin\/main' by 1 commit/);
    const pulled = git.run("git pull");
    expect(pulled.ok).toBe(true);
    expect(pulled.output.join(" ")).toMatch(/Fast-forward/);
    expect(git.files["style.css"]).toContain("margin: 0");
    expect(git.run("git status").output.join(" ")).toMatch(/up to date with 'origin\/main'/);
    expect(git.run("git pull").output).toEqual(["Already up to date."]);
  });

  it("pull --rebase keeps history straight", () => {
    const git = published();
    git.run('teammate append style.css "p { margin: 0; }" "Sam styles paragraphs"');
    git.run('echo "<p>Mine</p>" >> index.html');
    git.all("git add .", 'git commit -m "My line"');
    const pulled = git.run("git pull --rebase");
    expect(pulled.ok).toBe(true);
    expect(goalsMet(git.repo, git.files, [{ kind: "linear", label: "straight" }])).toEqual([true]);
    expect(git.run("git push").ok).toBe(true);
  });

  it("needs a remote and a pushed main for the teammate", () => {
    const git = session(START);
    git.all("git init", "git add .", 'git commit -m "Start"');
    expect(git.run('teammate append index.html "x" "m"').ok).toBe(false);
    expect(git.run("git fetch").ok).toBe(false);
    expect(git.run("git pull").ok).toBe(false);
  });

  it("force-pushes only when asked, and pushes tags", () => {
    const git = published();
    git.run('git commit --amend -m "Start, reworded"');
    expect(git.run("git push").ok).toBe(false);
    expect(git.run("git push --force").output.join(" ")).toMatch(/forced update/);
    git.run("git tag v1.0");
    expect(git.run("git push origin v1.0").output.join(" ")).toMatch(/new tag.*v1.0/);
    expect(git.run("git push --tags").output).toEqual(["Everything up-to-date"]);
    expect(
      goalsMet(git.repo, git.files, [
        { kind: "tagged", label: "released", name: "v1.0", pushed: true },
      ]),
    ).toEqual([true]);
  });

  it("reviews a branch with log and diff ranges", () => {
    const git = withBranch();
    expect(git.run("git log main..feature --oneline").output).toHaveLength(1);
    expect(git.run("git log feature..main --oneline").output).toEqual([]);
    expect(git.run("git diff main..feature").output).toEqual([" index.html | +1 -0"]);
    expect(git.run("git diff main...feature -p").output).toEqual([
      "diff --git a/index.html b/index.html",
      "--- a/index.html",
      "+++ b/index.html",
      "@@ line 2 @@",
      "+<p>New</p>",
    ]);
    git.run('echo "x" >> index.html');
    expect(git.run("git diff --staged").output).toEqual([]);
    git.run("git add .");
    expect(git.run("git diff --staged").output).toEqual([" index.html | +1 -0"]);
    expect(git.run("git log nope").ok).toBe(false);
  });

  it("counts the new goals", () => {
    const git = withBranch();
    git.run("git switch main");
    git.run('echo "p { margin: 0; }" >> style.css');
    git.all("git add .", 'git commit -m "Reset margin"', "git merge feature");
    expect(
      goalsMet(git.repo, git.files, [
        { kind: "merged", label: "feature in main", name: "feature" },
        { kind: "mergeCommit", label: "a merge commit" },
        { kind: "linear", label: "straight" },
        { kind: "headMessage", label: "message", includes: "merge branch" },
        { kind: "file", label: "has p", path: "index.html", includes: "<p>New</p>" },
        { kind: "file", label: "no markers", path: "index.html", excludes: "<<<<" },
        { kind: "stashed", label: "stashed" },
        { kind: "clean", label: "clean" },
      ]),
    ).toEqual([true, true, false, true, true, true, false, true]);
  });

  it("lists every branch with log --all, and counts branch goals", () => {
    const git = withBranch();
    git.run("git switch main");
    expect(git.run("git log --oneline").output).toHaveLength(1);
    expect(git.run("git log --all --oneline").output).toHaveLength(2);
    git.run("git remote add origin https://github.com/asha/site.git");
    git.run("git push -u origin feature");
    git.run("git merge feature");
    git.run("git branch -d feature");
    expect(
      goalsMet(git.repo, git.files, [
        { kind: "deleted", label: "gone", name: "feature" },
        { kind: "pushedBranch", label: "main is pushed", name: "main" },
        { kind: "pushedBranch", label: "nothing here", name: "nope" },
      ]),
    ).toEqual([true, false, false]);
  });
});
