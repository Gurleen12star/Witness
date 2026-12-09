import type { Block, Files, Lesson } from "@witness/shared";
import { check, h, list, p, tip, warn } from "../helpers.js";

/** A block of plain text: commands and pictures made of characters. */
const plain = (code: string, caption?: string): Block =>
  caption
    ? { type: "code", language: "text", code, caption }
    : { type: "code", language: "text", code };

const site: Files = {
  "index.html": "<h1>My site</h1>\n<p>Work in progress.</p>\n",
  "style.css": "h1 { color: navy; }\n",
};

const FOOTER = "<footer>Made by me</footer>";

/** A repository with one commit of the site, already on GitHub. */
const PUBLISHED = [
  "git init",
  "git add .",
  'git commit -m "Start the site"',
  "git remote add origin https://github.com/you/site.git",
  "git push -u origin main",
];

/** The site, with one commit, and no GitHub. */
const START = ["git init", "git add .", 'git commit -m "Start the site"'];

/** `add-footer` has a commit that main doesn't, and you are back on main. */
const BEHIND_MAIN = [
  ...START,
  "git switch -c add-footer",
  `echo "${FOOTER}" >> index.html`,
  "git add .",
  'git commit -m "Add a footer"',
  "git switch main",
];

/** Your commit is local, Sam's is on GitHub: the two have gone different ways. */
const DIVERGED = [
  ...PUBLISHED,
  'teammate append style.css "p { margin: 0; }" "Sam resets paragraph margins"',
  `echo "${FOOTER}" >> index.html`,
  "git add .",
  'git commit -m "Add a footer"',
];

/** Git and GitHub, Intermediate and Advanced: pull requests, merging, teamwork and automation. */
export const gitMoreLessons: Lesson[] = [
  /* ------------------------------------------------------------ Module 4: pull requests */
  {
    id: "git-4-1",
    title: "Branch, push and open a pull request",
    minutes: 10,
    blocks: [
      p(
        'On a team nobody commits straight to `main`. You work on a **branch**, push it to GitHub, and open a **pull request** (a PR): a page that says "here is my change, please look before it goes in". Teammates read it, comment on it, and when they approve, it is merged.',
      ),
      p("The loop you will repeat every working day:"),
      list(
        [
          "`git switch -c add-footer`: a branch named for the change.",
          'Edit, `git add .`, `git commit -m "Add a footer"`: one or more commits.',
          "`git push -u origin add-footer`: send the branch to GitHub. `-u` links the two, so later a plain `git push` is enough.",
          'On GitHub, GitHub shows a banner "Compare & pull request". Click it, write a title and a description, and open it.',
        ],
        true,
      ),
      plain(
        `main:        A --- B
                    \\
add-footer:          C --- D`,
        "A branch is a line of commits that grows on its own. main is untouched until the pull request is merged.",
      ),
      p(
        "A pull request is not a Git command: it is a GitHub feature built on top of branches. That is why the branch has to be on GitHub first. Everything you push to the branch afterwards shows up in the pull request automatically.",
      ),
      {
        type: "terminal",
        prompt:
          'Make a branch called add-footer, add a footer to index.html with `echo "<footer>Made by me</footer>" >> index.html`, commit it, and push the branch to GitHub.',
        files: site,
        setup: PUBLISHED,
        setupNote: "Your site is committed on main and already pushed to GitHub.",
        done: [
          { kind: "branch", label: "A branch called add-footer", name: "add-footer" },
          {
            kind: "file",
            label: "index.html has the footer",
            path: "index.html",
            includes: "<footer>",
          },
          { kind: "clean", label: "Everything is committed" },
          {
            kind: "pushedBranch",
            label: "add-footer is on GitHub: git push -u origin add-footer",
            name: "add-footer",
          },
        ],
      },
      tip(
        "Name branches for what they do, in lowercase with dashes: add-footer, fix-menu-on-phones. Anyone reading the list of branches should know what each one is for.",
      ),
      check(
        "git-4-1-a",
        "What is a pull request?",
        [
          "A Git command that downloads changes",
          "A GitHub page asking for a branch to be reviewed and merged",
          "A copy of the repository",
          "Another name for a commit",
        ],
        1,
        "A pull request is a conversation on GitHub about a branch: people review the changes, comment, and then merge it.",
      ),
      check(
        "git-4-1-b",
        "You pushed your branch and want to add one more change to the open pull request. What do you do?",
        [
          "Open a second pull request",
          "Commit on the same branch and push again",
          "Delete the branch and start again",
          "Email the reviewer",
        ],
        1,
        "The pull request follows the branch. New commits you push to it appear in the pull request by themselves.",
      ),
    ],
  },
  {
    id: "git-4-2",
    title: "Reviewing: reading changes and answering feedback",
    minutes: 11,
    blocks: [
      p(
        "A review is how a team keeps quality up and shares knowledge. As the **author** you make the change easy to read. As the **reviewer** you look for problems and ask questions. Both sides get better at it with practice.",
      ),
      h("Reading a change"),
      p("Before you open a pull request, read it yourself the way a reviewer would:"),
      list([
        "`git log main..add-footer --oneline`: the commits on your branch that main doesn't have.",
        '`git diff main...add-footer`: everything your branch changes, compared with where it left main. Three dots means "since the branches parted".',
        "`git diff main...add-footer -p`: the same, line by line: `-` lines were removed, `+` lines were added.",
        "`git show`: the latest commit alone, with its message and its changes.",
      ]),
      h("What makes a pull request easy to review"),
      list([
        "**Small**: one idea, a few files. A reviewer can really read 100 lines; at 1,000 they skim.",
        "**A clear title** that says what changed, and a description that says why, and how to see it working.",
        "**Commits with good messages**, so the history still makes sense after the merge.",
        "**No surprises**: no unrelated clean-ups, no half-finished files.",
      ]),
      h("When the reviewer asks for changes"),
      p(
        'Reviewers comment on lines. You change the code, commit, and push to the same branch: the comments are resolved against the new commits. You do not close the pull request and start another. If you only need to fix the wording of your **last** commit before anyone has seen it, `git commit --amend -m "New message"` rewrites it instead of adding a commit.',
      ),
      warn(
        "Amend only commits you haven't pushed. Once other people have seen a commit, changing it makes your history differ from theirs. You will meet that problem in the team lessons.",
      ),
      {
        type: "terminal",
        prompt:
          "The reviewer asked for a contact link in the footer. Add one with `echo '<a href=\"mailto:me@example.com\">Contact</a>' >> index.html`, commit it on the same branch and push. Try `git show` first to see what the reviewer sees.",
        files: site,
        setup: [
          ...PUBLISHED,
          "git switch -c add-footer",
          `echo "${FOOTER}" >> index.html`,
          "git add .",
          'git commit -m "Add a footer"',
          "git push -u origin add-footer",
        ],
        setupNote:
          "Your add-footer branch is on GitHub with its pull request open. A reviewer has left a comment.",
        done: [
          {
            kind: "file",
            label: "index.html has a mailto link",
            path: "index.html",
            includes: "mailto:",
          },
          { kind: "commits", label: "A new commit on the branch", min: 3 },
          {
            kind: "pushedBranch",
            label: "The branch is pushed again: git push",
            name: "add-footer",
          },
        ],
      },
      check(
        "git-4-2-a",
        "A reviewer asks you to change a line. What is the best way to answer?",
        [
          "Close the pull request and open a new one",
          "Commit the change to the same branch and push",
          "Merge your own pull request",
          "Delete the file",
        ],
        1,
        "New commits on the branch update the open pull request, and the conversation stays in one place.",
      ),
      check(
        "git-4-2-b",
        "Which pull request is easiest to review?",
        [
          "40 changed lines that do one thing",
          "900 changed lines with several features",
          "Any, if the code is good",
          "One with no description",
        ],
        0,
        "Small, focused changes get read properly. Large ones get skimmed, and mistakes slip through.",
      ),
    ],
  },

  /* ---------------------------------------------------- Module 5: merging and conflicts */
  {
    id: "git-5-1",
    title: "Merging branches",
    minutes: 10,
    blocks: [
      p(
        "To bring a branch into another you **merge** it: stand on the branch that should receive the work (usually `main`) and run `git merge <branch>`. Git does it in one of two ways, depending on what happened since the branch was made.",
      ),
      h("Fast-forward: main hasn't moved"),
      plain(
        `before:   main            add-footer
            v                  v
            A --- B ---------- C

after:                      main, add-footer
                                  v
            A --- B ---------- C`,
        "Nothing on main is new, so Git just moves main forward to C. No new commit is made.",
      ),
      {
        type: "terminal",
        prompt:
          "You're on main, and add-footer has one commit that main doesn't. Merge it, check with `git log --oneline`, then delete the branch you no longer need with `git branch -d add-footer`.",
        files: site,
        setup: BEHIND_MAIN,
        setupNote: "main is at the first commit, and add-footer is one commit ahead of it.",
        done: [
          {
            kind: "file",
            label: "main has the footer: git merge add-footer",
            path: "index.html",
            includes: "<footer>",
          },
          { kind: "deleted", label: "The merged branch is deleted", name: "add-footer" },
        ],
      },
      p(
        "`git branch -d` only deletes a branch whose work is already merged, so it protects you. `-D` forces it, and the commits on that branch are lost unless somebody has a copy.",
      ),
      h("A merge commit: both branches moved"),
      plain(
        `before:   A --- B --- D        main
                   \\
                    C              add-contact

after:    A --- B --- D --- M      main
                   \\       /
                    C -----        add-contact`,
        "Both sides have new commits, so Git makes a merge commit M with two parents, joining the two lines.",
      ),
      p(
        "If the two branches changed different files, or different parts of the same file, Git combines them by itself. `git log` marks the result with a line like `Merge: a1b2c3d e4f5a6b`, the two commits it joined.",
      ),
      {
        type: "terminal",
        prompt:
          "This time both main and add-contact have moved on. Merge add-contact into main and see Git make a merge commit.",
        files: site,
        setup: [
          ...START,
          "git switch -c add-contact",
          "echo '<a href=\"mailto:me@example.com\">Contact</a>' >> index.html",
          "git add .",
          'git commit -m "Add a contact link"',
          "git switch main",
          'echo "p { margin: 0; }" >> style.css',
          "git add .",
          'git commit -m "Reset paragraph margins"',
        ],
        setupNote: "main and add-contact each have a commit that the other doesn't.",
        done: [
          { kind: "mergeCommit", label: "A merge commit joins the two: git merge add-contact" },
          {
            kind: "file",
            label: "The contact link is in index.html",
            path: "index.html",
            includes: "mailto:",
          },
          {
            kind: "file",
            label: "The margin rule is in style.css",
            path: "style.css",
            includes: "margin: 0",
          },
          { kind: "clean", label: "Nothing left uncommitted" },
        ],
      },
      tip(
        "Merge only when `git status` is clean. If you have unfinished changes, commit them, or put them aside with `git stash`, which you will learn in a moment.",
      ),
      check(
        "git-5-1-a",
        "Which branch do you stand on to merge add-footer into main?",
        ["add-footer", "main", "Either one", "A new branch"],
        1,
        "You merge into the branch you are on. Switch to main first, then run git merge add-footer.",
      ),
      check(
        "git-5-1-b",
        "When does Git make a merge commit instead of fast-forwarding?",
        [
          "When the branch has more than one commit",
          "When both branches have commits the other doesn't",
          "Always",
          "When the branch is on GitHub",
        ],
        1,
        "If main hasn't moved, Git can slide it forward. If both moved, a merge commit has to join them.",
      ),
    ],
  },
  {
    id: "git-5-2",
    title: "Resolving a merge conflict",
    minutes: 11,
    blocks: [
      p(
        "Sooner or later two people change the **same line** differently. Git can't know which one is right, so it stops and asks you. That is a **merge conflict**. It looks scary the first time, and it is only a file with some extra lines you have to tidy up.",
      ),
      p("When a merge hits a conflict, Git marks the file like this:"),
      plain(
        `<<<<<<< HEAD
h1 { color: crimson; }
=======
h1 { color: teal; }
>>>>>>> teal`,
        "Between the first two lines is your side (HEAD, the branch you're on). Between the last two is the other branch.",
      ),
      h("How to settle it"),
      list(
        [
          '`git status` lists the files with conflicts, under "Unmerged paths".',
          "Open each file and decide: keep yours, keep theirs, or write something that combines both.",
          "Delete the three marker lines (`<<<<<<<`, `=======`, `>>>>>>>`). They are not code.",
          '`git add <file>` to say "this one is settled", then `git commit` to finish the merge.',
        ],
        true,
      ),
      p(
        "To take one whole side without editing, use `git checkout --ours <file>` (your version) or `git checkout --theirs <file>` (the other branch's). To give up and go back to how things were before the merge, run `git merge --abort`.",
      ),
      warn(
        "Never commit the marker lines. A file that still has `<<<<<<<` in it is broken, and Witness won't let you `git add` it until they are gone.",
      ),
      {
        type: "terminal",
        prompt:
          "Merge teal into main. Git will stop with a conflict in style.css. Settle it so the headings are teal, then finish the merge. Use `git status` and `cat style.css`, then `git checkout --theirs style.css` or write the line yourself with `echo`.",
        files: { "index.html": "<h1>My site</h1>\n", "style.css": "h1 { color: navy; }\n" },
        setup: [
          ...START,
          "git switch -c teal",
          'echo "h1 { color: teal; }" > style.css',
          "git add .",
          'git commit -m "Make headings teal"',
          "git switch main",
          'echo "h1 { color: crimson; }" > style.css',
          "git add .",
          'git commit -m "Make headings crimson"',
        ],
        setupNote: "main made the headings crimson, and the teal branch made them teal.",
        done: [
          { kind: "resolved", label: "The merge is finished, with no conflict lines left" },
          {
            kind: "file",
            label: "style.css keeps the teal heading",
            path: "style.css",
            includes: "teal",
          },
          {
            kind: "file",
            label: "The crimson line is gone",
            path: "style.css",
            excludes: "crimson",
          },
        ],
      },
      p(
        "Conflicts are easier to settle when branches are short-lived and merged often, because there is less time for two people to touch the same lines. Talking to the teammate whose change you are overwriting also helps more than any command.",
      ),
      check(
        "git-5-2-a",
        "What do the lines `<<<<<<<`, `=======` and `>>>>>>>` mean?",
        [
          "Git's way of showing both versions of a conflicting change",
          "A comment style in CSS",
          "A successful merge",
          "An error in your commit message",
        ],
        0,
        "Git writes both versions into the file between those markers. You choose what stays and delete the markers.",
      ),
      check(
        "git-5-2-b",
        "You fixed the conflict in style.css. What do you do next?",
        [
          "git push straight away",
          "git add style.css, then git commit",
          "git merge --abort",
          "Delete the branch",
        ],
        1,
        "Adding the file tells Git the conflict is settled. When every file is added, git commit finishes the merge.",
      ),
    ],
  },
  {
    id: "git-5-3",
    title: "Undoing things safely",
    minutes: 12,
    blocks: [
      p(
        "Everyone commits something wrong. Git gives you several ways to undo, and the right one depends on one question: **has anyone else seen the commit?**",
      ),
      list([
        "**Not committed yet**: `git restore <file>` throws away your edits to a file. `git stash` puts them aside to bring back later.",
        "**Committed, not pushed**: `git commit --amend` fixes the last commit. `git reset` moves the branch back.",
        "**Already pushed or merged**: `git revert <commit>` makes a new commit that does the opposite. History stays honest, and nobody's copy breaks.",
      ]),
      h("Revert: undo a commit by adding another"),
      p(
        '`git revert HEAD` undoes the newest commit by making a new one that removes its changes. The old commit stays in the history, with a message like `Revert "Add a sale banner"`. This is the safe choice for anything shared.',
      ),
      {
        type: "terminal",
        prompt:
          "The sale banner in the last commit should never have gone live. Undo that commit with git revert, without losing the footer commit before it. Use `git log --oneline` to see the history afterwards.",
        files: site,
        setup: [
          ...START,
          `echo "${FOOTER}" >> index.html`,
          "git add .",
          'git commit -m "Add a footer"',
          'echo "<p>SALE! Everything must go!</p>" >> index.html',
          "git add .",
          'git commit -m "Add a sale banner"',
        ],
        setupNote: "The last commit added a sale banner that was never meant to be published.",
        done: [
          { kind: "headMessage", label: "A revert commit sits on top", includes: "Revert" },
          {
            kind: "file",
            label: "The banner is gone from index.html",
            path: "index.html",
            excludes: "SALE",
          },
          {
            kind: "file",
            label: "The footer is still there",
            path: "index.html",
            includes: "<footer>",
          },
          { kind: "commits", label: "History is kept: now four commits", min: 4 },
        ],
      },
      h("Amend: fix the last commit"),
      p(
        "A typo in the message, or a file you forgot to add? `git commit --amend` replaces the last commit instead of adding one. Stage anything you forgot first. It changes the commit, so only do it before you push.",
      ),
      {
        type: "terminal",
        prompt:
          'The last commit says "Add a fotter". Fix its message without making another commit: `git commit --amend -m "Add a footer"`.',
        files: site,
        setup: [
          ...START,
          `echo "${FOOTER}" >> index.html`,
          "git add .",
          'git commit -m "Add a fotter"',
        ],
        setupNote: "Your last commit has a typo in its message.",
        done: [
          { kind: "headMessage", label: "The message now says footer", includes: "footer" },
          { kind: "commits", label: "Still two commits, not three", min: 2 },
          { kind: "clean", label: "Nothing left uncommitted" },
        ],
      },
      h("Stash: put work aside"),
      p(
        "You are halfway through something when you need to switch branches. `git stash` saves your uncommitted changes and leaves a clean folder. `git stash pop` brings them back. `git stash list` shows what is waiting.",
      ),
      {
        type: "terminal",
        prompt:
          "index.html has a half-finished change. Put it aside with git stash so the folder is clean. Later you can bring it back with `git stash pop`.",
        files: site,
        setup: [...START, 'echo "<p>Half-finished idea</p>" >> index.html'],
        setupNote: "index.html has a change that isn't committed.",
        done: [
          { kind: "stashed", label: "The change is stashed: git stash" },
          { kind: "clean", label: "The working folder is clean" },
          {
            kind: "file",
            label: "index.html is back to the last commit",
            path: "index.html",
            excludes: "Half-finished",
          },
        ],
      },
      h("Reset: move the branch back"),
      p(
        "`git reset HEAD~1` moves the branch back one commit. By default the changes stay in your files, ready to commit again differently. `git reset --soft HEAD~1` keeps them staged. `git reset --hard HEAD~1` throws the changes away completely.",
      ),
      warn(
        "`git reset --hard` deletes work that was not committed, and moving a branch back after you pushed it forces everybody else to untangle the difference. Use revert for anything that has been shared.",
      ),
      check(
        "git-5-3-a",
        "A bad commit is already on main and your teammates have pulled it. What is the safest way to undo it?",
        [
          "git reset --hard HEAD~1 and push",
          "git revert HEAD",
          "Delete the repository",
          "git stash",
        ],
        1,
        "Revert adds a new commit that cancels the old one. Nobody's history is rewritten, so nothing breaks for anyone.",
      ),
      check(
        "git-5-3-b",
        "What does `git stash` do?",
        [
          "Deletes your changes",
          "Saves uncommitted changes aside and cleans the folder",
          "Pushes to GitHub",
          "Makes a branch",
        ],
        1,
        "Stash keeps your unfinished edits safe somewhere else, so you can switch branches and come back with git stash pop.",
      ),
    ],
  },

  /* --------------------------------------------------------- Module 6: working in a team */
  {
    id: "git-6-1",
    title: "Staying in step: fetch, pull and rejected pushes",
    minutes: 11,
    blocks: [
      p(
        "On a team, GitHub gets commits that you don't have yet. Your computer only knows what GitHub looked like the last time you talked to it. Three commands keep you in step:",
      ),
      list([
        "`git fetch`: ask GitHub what's new and update your picture of it (`origin/main`). Your own files don't change.",
        "`git pull`: fetch, then merge what came in into your branch.",
        "`git push`: send your commits up.",
      ]),
      p(
        "`git status` tells you where you stand: \"Your branch is behind 'origin/main' by 1 commit\" means GitHub has something you need to pull.",
      ),
      {
        type: "terminal",
        prompt:
          "Sam pushed a change to main. Run `git fetch` then `git status` to see that you're behind, then `git pull` to catch up.",
        files: site,
        setup: [
          ...PUBLISHED,
          'teammate append style.css "p { margin: 0; }" "Sam resets paragraph margins"',
        ],
        setupNote:
          "Your site is on GitHub. Sam has pushed a commit to main that you don't have yet.",
        done: [
          {
            kind: "file",
            label: "Sam's margin rule is in your style.css",
            path: "style.css",
            includes: "margin: 0",
          },
          { kind: "synced", label: "Your main and GitHub's are on the same commit" },
        ],
      },
      h("When a push is rejected"),
      p(
        "You commit, then `git push`, and GitHub answers `! [rejected] main -> main (fetch first)`. This is not an error to fear: GitHub has commits you don't, and it won't let you overwrite them. The fix is always the same: pull, settle any conflict, push again.",
      ),
      plain(
        `you:      A --- B --- C            (your commit, not on GitHub)
GitHub:   A --- B --- S            (Sam's commit)

git pull:
          A --- B --- C --- M      (M joins yours and Sam's)
                 \\         /
                  S -------`,
        "After pulling, your branch has both. Now a push is allowed, because it only adds to what GitHub has.",
      ),
      {
        type: "terminal",
        prompt:
          "You committed a footer. Sam pushed a style change meanwhile. Try `git push` and read the rejection, then `git pull`, then push again.",
        files: site,
        setup: DIVERGED,
        setupNote:
          "You have a commit that isn't on GitHub, and Sam has a commit on GitHub that you don't have.",
        done: [
          {
            kind: "file",
            label: "Sam's margin rule and your footer are both here",
            path: "style.css",
            includes: "margin: 0",
          },
          { kind: "mergeCommit", label: "The two lines of work are joined" },
          { kind: "synced", label: "Pushed: your main and GitHub's match" },
        ],
      },
      tip(
        "Pull before you start work each day, and before you push. Small, frequent pulls mean small conflicts.",
      ),
      warn(
        "`git push --force` overwrites what's on GitHub with your version, deleting your teammates' commits. Do not use it on a shared branch. When people say \"never force push\", this is the reason.",
      ),
      check(
        "git-6-1-a",
        '`git push` is rejected with "fetch first". What does it mean?',
        [
          "Your internet is down",
          "GitHub has commits you don't have yet",
          "Your commit message is too short",
          "You must delete the branch",
        ],
        1,
        "Someone else pushed first. Pull their commits, settle any conflicts, and push again.",
      ),
      check(
        "git-6-1-b",
        "What is the difference between fetch and pull?",
        [
          "None",
          "Fetch only updates what you know about GitHub; pull also merges it into your branch",
          "Pull sends your commits",
          "Fetch deletes branches",
        ],
        1,
        "Fetch looks, pull looks and merges. That is why pull can cause conflicts and fetch can't.",
      ),
    ],
  },
  {
    id: "git-6-2",
    title: "A clean history with rebase",
    minutes: 11,
    blocks: [
      p(
        "Merging keeps every merge as a commit. On a busy team the history fills with `Merge branch 'main'` commits and zig-zags. **Rebase** is the other way to bring changes together: it takes your commits and replays them on top of the latest work, so the history stays one straight line.",
      ),
      plain(
        `before:   A --- B --- D            main
                   \\
                    C              add-footer

after:    A --- B --- D            main
                       \\
                        C'         add-footer (C replayed on D)`,
        "C' is a new commit with the same changes and message as C, built on top of D. The old C is left behind.",
      ),
      list([
        "`git rebase main` (on your branch): replay your commits on top of main.",
        "`git pull --rebase`: fetch, then rebase your local commits on top of what came in, instead of merging.",
        "Afterwards a merge into main can be a simple fast-forward.",
      ]),
      {
        type: "terminal",
        prompt:
          "You are on add-footer, which started from an older main, and main has moved on since. Run `git rebase main`, then look at `git log --oneline`: one straight line.",
        files: site,
        setup: [
          ...START,
          "git switch -c add-footer",
          `echo "${FOOTER}" >> index.html`,
          "git add .",
          'git commit -m "Add a footer"',
          "git switch main",
          'echo "p { margin: 0; }" >> style.css',
          "git add .",
          'git commit -m "Reset paragraph margins"',
          "git switch add-footer",
        ],
        setupNote: "You are on add-footer. main has a newer commit that add-footer doesn't have.",
        done: [
          { kind: "linear", label: "The history is a straight line, with no merge commits" },
          { kind: "merged", label: "add-footer now includes everything on main", name: "main" },
          {
            kind: "file",
            label: "The footer is still there",
            path: "index.html",
            includes: "<footer>",
          },
          {
            kind: "file",
            label: "And so is main's margin rule",
            path: "style.css",
            includes: "margin: 0",
          },
        ],
      },
      h("pull --rebase: stay in step without a merge commit"),
      p(
        "The rejected push from the last lesson can be fixed with a rebase too. Your commit is lifted off, GitHub's new commits come in, and your commit goes back on top.",
      ),
      {
        type: "terminal",
        prompt:
          "Sam pushed while you had a commit of your own. Bring Sam's work in with `git pull --rebase`, then push.",
        files: site,
        setup: DIVERGED,
        setupNote: "You have a commit that isn't on GitHub, and Sam has one that you don't have.",
        done: [
          { kind: "linear", label: "No merge commit: your footer sits on top of Sam's commit" },
          {
            kind: "file",
            label: "Sam's margin rule is here",
            path: "style.css",
            includes: "margin: 0",
          },
          { kind: "synced", label: "Pushed, and in step with GitHub" },
        ],
      },
      warn(
        "The golden rule of rebase: **never rebase commits that other people already have**. Rebase makes new commits with new ids, so anyone who had the old ones ends up with a tangled history. Rebase your own unpushed work; merge shared work.",
      ),
      p(
        "If a rebase hits a conflict, real Git stops in the middle and asks you to settle each commit in turn. Witness stops and changes nothing; use a merge to practise settling the conflict.",
      ),
      check(
        "git-6-2-a",
        "What does `git rebase main` do on your branch?",
        [
          "Deletes main",
          "Replays your commits on top of the latest main",
          "Pushes to GitHub",
          "Merges main with a merge commit",
        ],
        1,
        "Rebase moves the start of your branch up to the latest main by re-making your commits there.",
      ),
      check(
        "git-6-2-b",
        "When should you not rebase?",
        [
          "On a branch only you have, before pushing",
          "On commits that teammates have already pulled",
          "When you want a straight history",
          "When you have no conflicts",
        ],
        1,
        "Rebasing rewrites commits. If other people have the originals, their history and yours no longer match.",
      ),
    ],
  },
  {
    id: "git-6-3",
    title: "Forks, issues and open source",
    minutes: 10,
    blocks: [
      p(
        "On your own projects, and in your team's repository, you push branches straight to the repository. For a project you **don't** have write access to, such as a library you want to improve, you work through a **fork**.",
      ),
      h("Forks"),
      list(
        [
          "**Fork** on GitHub: GitHub makes your own copy of the project under your account.",
          "`git clone` your fork, make a branch, commit and push to **your** copy.",
          "Open a pull request from your fork's branch to the original project. The maintainers review it, and may merge it.",
          "Add the original as a second remote, usually called `upstream`, and pull from it to keep your fork up to date: `git remote add upstream <url>`, then `git pull upstream main`.",
        ],
        true,
      ),
      plain(
        `original project (upstream)  <---- pull request ----
       |                                          |
     fork (origin, yours)  ---- push ---- your branch
       |
     clone on your computer`,
        "Your computer pushes to your fork. The pull request carries the change from your fork to the original.",
      ),
      h("Issues"),
      p(
        "An **issue** is a tracked piece of work or a bug report: a title, a description, labels, and who is working on it. Good issues say what you expected, what happened, and how to reproduce it. Reading the open issues is how you find work to do.",
      ),
      list([
        "Write `Fixes #12` in a pull request, and issue 12 closes by itself when the pull request is merged.",
        "Labels such as `bug`, `enhancement` and `good first issue` help people find the right work.",
        "Comment before starting a large change, to check the maintainers want it.",
      ]),
      h("Contributing well"),
      list([
        "Read the `README` and `CONTRIBUTING` files first. They explain how the project wants changes.",
        "Make small pull requests that fix one thing, and run the project's checks before you open them.",
        "Be patient and polite. Maintainers are often volunteers, and a clear, friendly pull request gets reviewed faster.",
        "Your first contribution can be a typo fix in the documentation. Those count, and they show up on your GitHub profile.",
      ]),
      tip(
        "Recruiters read your GitHub. A few merged pull requests to real projects say more about how you work than a long list of skills.",
      ),
      check(
        "git-6-3-a",
        "You want to fix a bug in a library you can't push to. What do you do first?",
        [
          "Email the maintainer your files",
          "Fork it, then clone your fork",
          "Run git push --force",
          "Delete your repository",
        ],
        1,
        "A fork gives you your own copy to push to. From there you open a pull request to the original.",
      ),
      check(
        "git-6-3-b",
        "What does writing `Fixes #12` in a pull request do?",
        [
          "Nothing",
          "Closes issue 12 when the pull request is merged",
          "Deletes the branch",
          "Assigns the issue to you",
        ],
        1,
        "GitHub links the pull request to the issue and closes the issue when the change reaches the main branch.",
      ),
      check(
        "git-6-3-c",
        "Which file tells you how a project wants contributions?",
        ["package.json", "CONTRIBUTING", "index.html", "LICENSE"],
        1,
        "CONTRIBUTING explains the steps, standards and tests a project expects from outside contributors.",
      ),
    ],
  },

  /* ------------------------------------------------------------------ Module 7: automation */
  {
    id: "git-7-1",
    title: "Checks that run on every push",
    minutes: 11,
    blocks: [
      p(
        "Reviewers are people, and people miss things. So teams ask a machine to check every change first. This is **continuous integration** (CI): each time someone pushes, a server downloads the code, installs it, runs the tests and the linter, and reports **pass** or **fail** next to the commit and on the pull request.",
      ),
      p(
        "On GitHub this is **GitHub Actions**. You describe the work in a file inside the repository, at `.github/workflows/ci.yml`, and GitHub runs it on its own servers:",
      ),
      plain(
        `name: CI
on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test`,
        ".github/workflows/ci.yml",
      ),
      list([
        "`on`: **when** it runs: on pushes to main, and on every pull request.",
        "`jobs`: groups of work. Each job gets a fresh machine (`runs-on`).",
        "`steps`: the list of things to do, in order. `uses` borrows a ready-made step; `run` types a command, exactly as you would in your terminal.",
        "If any step fails, the job fails: a red cross on the commit, and the pull request says so.",
      ]),
      p(
        "That is why the commands in a project's `package.json` matter: `npm run lint` and `npm test` are the same ones you run locally. If they pass on your computer and fail in CI, the difference is usually a missing file, a different version, or a secret that is only on your machine.",
      ),
      h("Secrets"),
      p(
        "Workflows sometimes need a password or a token, for example to deploy. Never write them in the workflow file or anywhere in the repository. Store them in **Settings, Secrets and variables, Actions** on GitHub, and read them in the workflow as `${{ secrets.NAME }}`. They are hidden in logs.",
      ),
      warn(
        "A key pushed to a public repository is public within minutes, even if you delete it afterwards. If you ever do it by mistake, treat the key as stolen: revoke it and make a new one.",
      ),
      tip(
        "A good first workflow is small: install, lint, test. Add a build step once those are green, and a deploy step last.",
      ),
      check(
        "git-7-1-a",
        "Where does a GitHub Actions workflow live?",
        [
          "On your computer only",
          "In a YAML file under .github/workflows in the repository",
          "In the commit message",
          "In package.json",
        ],
        1,
        "Workflows are files in the repository, so they are reviewed, versioned and shared like any other code.",
      ),
      check(
        "git-7-1-b",
        "Your CI run fails on a pull request. What happens to the PR?",
        [
          "It is merged anyway",
          "It shows a failing check, and can be blocked from merging",
          "It is deleted",
          "Nothing",
        ],
        1,
        "Checks are shown on the pull request, and a repository can require them to pass before the merge button works.",
      ),
      check(
        "git-7-1-c",
        "Where should an API key for a workflow be stored?",
        [
          "In the workflow file",
          "In README.md",
          "In the repository's Actions secrets",
          "In a commit message",
        ],
        2,
        "Secrets are stored by GitHub, kept out of the code, and hidden in logs.",
      ),
    ],
  },
  {
    id: "git-7-2",
    title: "Releases and protecting main",
    minutes: 11,
    blocks: [
      h("Protecting main"),
      p(
        "When a team depends on `main`, the repository itself should stop mistakes. In **Settings, Branches** you add a rule for `main`:",
      ),
      list([
        "**Require a pull request** before merging: nobody pushes to main directly.",
        "**Require approvals**: at least one teammate must review.",
        "**Require status checks to pass**: the CI from the last lesson must be green.",
        "**Block force pushes**: nobody can rewrite the history of main.",
      ]),
      p(
        "Together with CI, this means a broken change can't reach main by accident, even from the most senior person on the team.",
      ),
      h("Tags and releases"),
      p(
        "When a version is ready to ship, you give it a name. A **tag** is a permanent label on one commit. Teams name them with **semantic versioning**: `v1.4.2` is major version 1, minor 4, patch 2.",
      ),
      list([
        "**Patch** (1.4.2 to 1.4.3): bug fixes only.",
        "**Minor** (1.4.2 to 1.5.0): new features that don't break anything.",
        "**Major** (1.4.2 to 2.0.0): changes that can break the people who use it.",
      ]),
      p(
        "`git tag v1.0.0` tags the latest commit. Tags aren't sent by a plain `git push`: send one with `git push origin v1.0.0`, or all of them with `git push --tags`. On GitHub, a tag can become a **release** with notes about what changed, and a list of every version people can go back to.",
      ),
      {
        type: "terminal",
        prompt:
          "The site is ready to ship. Tag the latest commit v1.0.0, check it with `git log --oneline`, and push the tag to GitHub.",
        files: site,
        setup: [
          "git init",
          "git add .",
          'git commit -m "Start the site"',
          `echo "${FOOTER}" >> index.html`,
          "git add .",
          'git commit -m "Add a footer"',
          "git remote add origin https://github.com/you/site.git",
          "git push -u origin main",
        ],
        setupNote: "Two commits are on main, and main is on GitHub.",
        done: [
          { kind: "tagged", label: "The latest commit is tagged v1.0.0", name: "v1.0.0" },
          {
            kind: "tagged",
            label: "The tag is on GitHub: git push origin v1.0.0",
            name: "v1.0.0",
            pushed: true,
          },
        ],
      },
      h("A working day, start to finish"),
      list(
        [
          "`git switch main`, `git pull`: start from the latest.",
          "`git switch -c fix-menu-on-phones`: one branch per change.",
          "Edit, `git add`, `git commit`: small commits with clear messages.",
          "`git push -u origin fix-menu-on-phones`, then open a pull request.",
          "CI runs. A teammate reviews. You answer comments with new commits.",
          "Merged. Delete the branch, `git switch main`, `git pull`. Next.",
        ],
        true,
      ),
      p(
        "That is the whole workflow of most software teams. Nothing here is specific to one company, so you can describe it with confidence in an interview.",
      ),
      check(
        "git-7-2-a",
        "A bug-fix release changes version 2.3.0 to which version?",
        ["3.0.0", "2.4.0", "2.3.1", "1.3.0"],
        2,
        "Bug fixes that don't change how anything works are patch releases: the last number goes up.",
      ),
      check(
        "git-7-2-b",
        "Why protect the main branch?",
        [
          "To make Git faster",
          "So changes need review and passing checks before they reach it",
          "To hide the code",
          "Because GitHub requires it",
        ],
        1,
        "Protection turns good habits into rules: no direct pushes, no merging while the checks fail.",
      ),
      check(
        "git-7-2-c",
        "You ran `git tag v1.0.0` and `git push`. Is the tag on GitHub?",
        [
          "Yes, push sends everything",
          "No, tags are sent with git push origin v1.0.0 or git push --tags",
          "Yes, but only on Tuesdays",
          "No, tags can't be sent",
        ],
        1,
        "A plain push sends branches only. Tags have to be pushed on purpose.",
      ),
    ],
  },
];
