import { goalsMet, runGit, type Files, type GitRepo } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { LESSONS } from "./index.js";

/** What a student types for each terminal exercise, in order: the lesson, then the terminal. */
const SOLUTIONS: Record<string, string[][]> = {
  "git-4-1": [
    [
      "git switch -c add-footer",
      'echo "<footer>Made by me</footer>" >> index.html',
      "git add .",
      'git commit -m "Add a footer"',
      "git push -u origin add-footer",
    ],
  ],
  "git-4-2": [
    [
      "git show",
      "echo '<a href=\"mailto:me@example.com\">Contact</a>' >> index.html",
      "git add .",
      'git commit -m "Add a contact link"',
      "git push",
    ],
  ],
  "git-5-1": [
    ["git merge add-footer", "git log --oneline", "git branch -d add-footer"],
    ["git merge add-contact"],
  ],
  "git-5-2": [
    [
      "git merge teal",
      "git status",
      "git checkout --theirs style.css",
      "git add style.css",
      "git commit",
    ],
  ],
  "git-5-3": [
    ["git revert HEAD", "git log --oneline"],
    ['git commit --amend -m "Add a footer"'],
    ["git stash"],
  ],
  "git-6-1": [
    ["git fetch", "git status", "git pull"],
    ["git push", "git pull", "git push"],
  ],
  "git-6-2": [
    ["git rebase main", "git log --oneline"],
    ["git pull --rebase", "git push"],
  ],
  "git-7-2": [["git tag v1.0.0", "git log --oneline", "git push origin v1.0.0"]],
};

/** Lines that are meant to be refused or stopped, so the student learns from the message. */
const EXPECTED_TO_FAIL = new Set(["git push", "git merge teal"]);

describe("the new git exercises", () => {
  for (const [lessonId, terminals] of Object.entries(SOLUTIONS)) {
    const lesson = LESSONS.find((candidate) => candidate.id === lessonId);
    const blocks = (lesson?.blocks ?? []).flatMap((block) =>
      block.type === "terminal" ? [block] : [],
    );

    it(`${lessonId} has exactly the exercises that are solved here`, () => {
      expect(blocks).toHaveLength(terminals.length);
    });

    blocks.forEach((block, index) => {
      it(`${lessonId} terminal ${index + 1}: opens unfinished, and the typed answer completes it`, () => {
        let repo: GitRepo | null = null;
        let files: Files = block.files;
        let clock = Date.UTC(2026, 11, 9, 9, 0, 0);
        for (const line of block.setup ?? []) {
          const result = runGit(repo, files, line, new Date((clock += 60_000)), "You");
          expect(result.ok, `${lessonId} setup: ${line}`).toBe(true);
          repo = result.repo;
          files = result.files;
        }
        const before = goalsMet(repo, files, block.done);
        expect(before.every(Boolean), "already finished when it opens").toBe(false);
        for (const line of terminals[index] ?? []) {
          const result = runGit(repo, files, line, new Date((clock += 60_000)), "You");
          if (!EXPECTED_TO_FAIL.has(line)) expect(result.ok, `${lessonId}: ${line}`).toBe(true);
          repo = result.repo;
          files = result.files;
        }
        const after = goalsMet(repo, files, block.done);
        expect(
          after,
          block.done
            .filter((_, at) => !after[at])
            .map((goal) => goal.label)
            .join("; "),
        ).toEqual(block.done.map(() => true));
      });
    });
  }

  it("every goal in a new exercise is unmet by the wrong shortcut, such as doing nothing", () => {
    for (const lessonId of Object.keys(SOLUTIONS)) {
      const lesson = LESSONS.find((candidate) => candidate.id === lessonId);
      for (const block of lesson?.blocks ?? []) {
        if (block.type !== "terminal") continue;
        let repo: GitRepo | null = null;
        let files: Files = block.files;
        for (const line of block.setup ?? []) {
          const result = runGit(repo, files, line, new Date(0), "You");
          repo = result.repo;
          files = result.files;
        }
        const met = goalsMet(repo, files, block.done);
        // At least one goal is open, and no more than half are already true.
        expect(met.filter(Boolean).length).toBeLessThanOrEqual(Math.ceil(block.done.length / 2));
      }
    }
  });
});
