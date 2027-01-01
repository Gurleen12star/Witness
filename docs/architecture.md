# How Witness is built

Read this on your first day. It takes ten minutes, and tells you where a change belongs.

## The packages

```mermaid
flowchart LR
  shared[packages/shared<br/>types, rules, engines] --> content[packages/content<br/>courses, problems, answers]
  shared --> web[apps/web<br/>React, prerendered]
  shared --> api[apps/api<br/>Fastify, PostgreSQL]
  content -->|public half| web
  content -->|everything| api
```

| Package            | Knows                                                                       | Doesn't know             |
| ------------------ | --------------------------------------------------------------------------- | ------------------------ |
| `packages/shared`  | Types, validation, grading rules, the sheet, DAX, shell and network engines | React, the database      |
| `packages/content` | Every lesson, problem and answer, as text files and typed modules           | Who the student is       |
| `apps/api`         | Accounts, progress, grading in a sandbox, Witty                             | How a page looks         |
| `apps/web`         | Pages                                                                       | Hidden tests and answers |

**Answers never reach the browser.** Files named `*.private.ts` and the entry points
`@witness/content/private`, `/foundry/private` and so on are for the API only. The linter stops the
web app from importing one.

## Six tracks, two dashboards

- **Full stack** has a dashboard of its own (`features/dashboard`): a student chooses a stack.
- **Every other track** (AI and ML, data, fundamentals, DSA, HFT) shares one, called **the desk**
  (`features/desk`). A track is data, not code: its courses in `shared/src/desk/courses.ts`, its
  words and tabs in `features/desk/desks.ts`, its hiring rounds in `content/src/desk/hiring-tracks.ts`.

To add a track: an id in `shared/src/desk/tracks.ts`, its courses, its entry in `DESKS`, and a page
folder with an `index.html` like `apps/web/dsa/`. TypeScript names the places that are still missing.

## The web app

`src/features/<feature>` holds a feature's components, state and tests side by side. Features may
use `components/`, `lib/` and other features' exported parts; `components/` never uses a feature.

| Folder        | What it is                                                                 |
| ------------- | -------------------------------------------------------------------------- |
| `workspace`   | The editor: lessons, tasks, running code, submissions, replay              |
| `desk`        | Dashboard, Learn, Practice, Roadmaps, Hiring, Progress, Profile of a track |
| `desk/design` | The design room: draw, write, defend, report                               |
| `sim`         | Repo rounds and the whiteboard                                             |
| `labs`        | The visualizations                                                         |
| `hiring`      | Rounds and interviews                                                      |
| `pair`        | AI coding rounds: an assistant that makes planned mistakes                 |
| `revision`    | The daily revision: what a student is about to forget                      |
| `match`       | Resume and job match, worked out in the browser                            |
| `campus`      | Placement batches: the report a college sees, and a student's consent      |
| `hindi`       | The idea of a module in Hindi, read or heard; the whole chapter translated |
| `offline`     | Saving a course, the data saver, and what waits to be sent                 |
| `catalog`     | The public pages about tracks and courses                                  |

**Pages.** Each folder with an `index.html` is a page with its own bundle. `scripts/prerender.mjs`
renders all of them to HTML at build time, and writes the public pages under `/tracks/` and
`/courses/`, which carry no JavaScript, with the sitemap. (They exist only in a build, not in
`pnpm dev`.)

**Size.** Views load when a student points at a link to them; engines when they first run. `pnpm size`
fails when a page grows past its budget. Raise a budget only with a reason beside it.

**Offline.** `public/sw.js` keeps the pages a student opened and the courses they saved
(`scripts/offline-lib.mjs` lists each course's files at build time). Work done offline waits in
`src/lib/outbox.ts`. The service worker runs only when the site is at the root of its address.

**Testing what ships.** `scripts/serve-dist.mjs` serves `dist/` with the real security headers, and
the browser tests use it: a page that the live site would block fails here too.

## How a submission is graded

1. The browser runs the visible tests (Python in WebAssembly, SQL in PGlite, sheets and shells in
   our own engines).
2. On Submit, the API runs visible and hidden tests in a sandbox with limits on time and memory. On
   a server this happens in the **runner** (`apps/api/src/runner.ts`), a second container with no keys,
   no database and no way out to the network; the API reaches it at `RUNNER_URL`.
3. It stores the result, and answers with what passed, never with a hidden test's data.
4. Without an API (`VITE_DEMO=true`), the browser grades the visible tests and keeps progress in
   `localStorage`. That's what the preview uses.

## What a student keeps

Graded work, lessons and plans live in the API's own tables. Everything else a student makes
(questions answered, timed tests, designs and drawings, hiring scores) goes through
`apps/web/src/lib/notebook.ts`: read and written in the browser at once, sent to `/learn/notebook`
two seconds later, and fetched when a page opens. Two devices that changed the same note are joined
by `join-notes.ts`, so neither loses anything. A browser holds one student's notebook: another
student's log-in, or logging out, clears it.

Use `readNote` and `writeNote` for anything that belongs to the student. Use `localStorage` only for
choices about the device, such as the theme, and add those keys to `DEVICE` in `notebook.ts`.

## What a college sees

A placement cell makes a batch and gets a code. A student who types the code reads what's shared, then
agrees, and can leave at any time. The report (`apps/api/src/modules/campus`) holds activity, solved
tasks and test marks. It never holds code, chats or mock interviews.

## Azure

`infra/main.bicep` describes all of it, and each service is optional in the code: without a key, the
API says so and the feature rests (`apps/api/src/azure`). Hindi translation and speech are made once
for each lesson and kept in the database. [imagine-cup/deploy.md](imagine-cup/deploy.md) has the steps.

## Where to look

| You want to                    | Start at                                                         |
| ------------------------------ | ---------------------------------------------------------------- |
| Fix a sentence in a lesson     | [authoring.md](authoring.md)                                     |
| Add a problem                  | `packages/content/src/foundry/families`                          |
| Change how a task is judged    | `packages/shared/src/grading.ts`, `apps/api/src/modules/grading` |
| Add an API route               | `apps/api/src/modules/<module>/routes.ts`                        |
| Change a colour or a font size | `apps/web/src/styles/index.css`, the tokens at the top           |
| Know why something is as it is | [adr](adr)                                                       |
