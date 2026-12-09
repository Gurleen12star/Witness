import type { Files, Lesson } from "@witness/shared";
import { check, list, p, page, tip, warn } from "../helpers.js";

const site: Files = {
  "index.html": page("My site", "<h1>My site</h1>\n<p>Work in progress.</p>"),
};

const twoPages: Files = {
  ...site,
  "pages/about.html": page("About", "<h1>About me</h1>"),
};

/** A repository with one commit of the site. */
const START = ["git init", "git add .", 'git commit -m "Start the site"'];

/** Git and GitHub, Foundation: lessons with a terminal where the student types real Git commands. */
export const gitLessons: Lesson[] = [
  /* --------------------------------------------------------- Module 1: saving work with Git */
  {
    id: "git-1-1",
    title: "Git: snapshots of your project",
    minutes: 10,
    blocks: [
      p(
        "Every developer uses **Git**. It keeps snapshots of a project, called **commits**, so you can see what changed, when and why, and go back when something breaks. Companies ask for it in every interview.",
      ),
      p("Git works in three places:"),
      list(
        [
          "Your **working folder**: the files as you edit them.",
          "The **staging area**: the changes you've picked for the next snapshot, with `git add`.",
          "The **repository**: every commit so far, saved with `git commit`.",
        ],
        true,
      ),
      p("The everyday loop is always the same:"),
      list([
        "`git status`: what has changed?",
        "`git add <file>` (or `git add .` for everything): stage it.",
        '`git commit -m "Add the home page"`: save a snapshot with a message saying what it does.',
      ]),
      tip(
        'A good commit message finishes the sentence "This commit will…": Add the home page, Fix the menu on phones.',
      ),
      {
        type: "terminal",
        prompt:
          "Start a repository, stage index.html and make your first commit. Type git status between each step to watch the file move.",
        files: site,
        done: [
          { kind: "initialised", label: "Start a repository: git init" },
          { kind: "commits", label: "Make your first commit", min: 1 },
        ],
      },
      check(
        "git-1-1-a",
        "You changed index.html. What do you run before `git commit`?",
        ["git push", "git add index.html", "git init", "Nothing"],
        1,
        "Commit saves only what's staged, so stage the change first with git add.",
      ),
      check(
        "git-1-1-b",
        "What is a commit?",
        [
          "A file on GitHub",
          "A snapshot of the staged files, with a message",
          "A copy of Git",
          "A branch",
        ],
        1,
        "A commit records the staged files as they are, with your message, the time and who made it.",
      ),
    ],
  },
  {
    id: "git-1-2",
    title: "History, differences and undo",
    minutes: 9,
    blocks: [
      p("Once there are commits, Git can tell the story of your project:"),
      list([
        "`git log --oneline`: every commit, newest first, one per line.",
        "`git diff`: what changed in your files since they were staged or committed.",
        "`git restore <file>`: throw away changes to a file and go back to the saved version.",
      ]),
      warn(
        "`git restore` really throws your changes away. Run `git diff` first to be sure what you're losing.",
      ),
      {
        type: "terminal",
        prompt:
          'The repository has one commit. Add a line to the page (echo "<p>Now with a contact link</p>" >> index.html), look at git diff, then commit it. Finish with nothing left to commit.',
        files: site,
        setup: START,
        done: [
          { kind: "commits", label: "Two commits in the history", min: 2 },
          { kind: "clean", label: "Nothing left to commit" },
        ],
      },
      check(
        "git-1-2-a",
        "Which command shows the history, one line per commit?",
        ["git status", "git log --oneline", "git diff", "git history"],
        1,
        "git log shows commits; --oneline makes each one a single line.",
      ),
    ],
  },

  /* ------------------------------------------------------------------ Module 2: branches */
  {
    id: "git-2-1",
    title: "Branches: try things safely",
    minutes: 10,
    blocks: [
      p(
        "A **branch** is a line of commits. `main` is the one everyone trusts. To try something new without breaking it, make a branch, work there, and only bring it back when it's ready.",
      ),
      list([
        "`git branch`: list the branches; the star is where you are.",
        "`git switch -c about-page`: make a branch and move to it.",
        "`git switch main`: go back. Your files change to match the branch.",
      ]),
      p(
        "Teams work this way every day: each feature on its own branch, then a **pull request** on GitHub asks to bring it into main after someone reviews it.",
      ),
      {
        type: "terminal",
        prompt:
          "Make a branch called about, add the about page there and commit it. Then switch back to main and run ls: the about page isn't on main yet.",
        files: twoPages,
        setup: ["git init", "git add index.html", 'git commit -m "Start the site"'],
        done: [
          { kind: "branch", label: "A branch called about", name: "about" },
          { kind: "commits", label: "At least one commit on the branch you're on", min: 1 },
        ],
      },
      check(
        "git-2-1-a",
        "Why work on a branch instead of main?",
        [
          "Branches are faster",
          "main stays working while you try things",
          "GitHub needs it",
          "Commits only work on branches",
        ],
        1,
        "A branch keeps unfinished work away from the version everyone relies on.",
      ),
    ],
  },

  /* -------------------------------------------------------------------- Module 3: GitHub */
  {
    id: "git-3-1",
    title: "Your project on GitHub",
    minutes: 10,
    blocks: [
      p(
        "**GitHub** keeps a copy of your repository online: a backup, a portfolio recruiters look at, and the place teams work together. Your local repository and the one on GitHub are linked by a **remote**, called `origin`.",
      ),
      list(
        [
          "Make an empty repository on GitHub.",
          "`git remote add origin https://github.com/<you>/<repo>.git` names it.",
          "`git push -u origin main` sends your commits; after that, `git push` is enough.",
        ],
        true,
      ),
      p(
        "On Witness, every test you take from here on is saved to **your own GitHub repository**, one commit per test, so your GitHub shows real work you did yourself. Connect GitHub from the course map when you're ready.",
      ),
      {
        type: "terminal",
        prompt:
          "Commit the site, add your GitHub repository as origin (any https://github.com/you/site.git address works here) and push it.",
        files: site,
        done: [
          { kind: "commits", label: "At least one commit", min: 1 },
          { kind: "pushed", label: "Pushed to origin" },
        ],
      },
      tip("Never commit passwords or keys. Anything pushed to a public repository is public."),
      check(
        "git-3-1-a",
        "What does `git push` do?",
        [
          "Saves a commit",
          "Sends your commits to the remote repository",
          "Downloads changes",
          "Makes a branch",
        ],
        1,
        "Push sends commits you've made locally to the remote, such as GitHub.",
      ),
    ],
  },
];
