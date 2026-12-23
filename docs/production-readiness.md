# Production readiness: 20,000 to 50,000 students, and where AI is needed

_December 2026. Covers the web app, the API and the content packages on `feat/api`._

## What load looks like

Assume 50,000 registered students, 10% active on a busy evening (5,000), and 5% of those
doing something at the same second (about 250 requests a second at peak). Most requests are
small reads (dashboard, progress, a lesson). The expensive ones are grading a submission and
anything that calls a language model.

| Request                                               | Share at peak | Cost                                             |
| ----------------------------------------------------- | ------------- | ------------------------------------------------ |
| Static pages, lessons, practice statements            | ~70%          | Static files on a CDN: no server work            |
| Progress reads and saves (drafts, runs, time)         | ~25%          | One or two indexed Postgres queries              |
| Submissions (grading)                                 | ~4%           | CPU in the grader worker pool, 50 to 500 ms each |
| Witty with a model (coach, interviewer, logic review) | ~1%           | An external API call, 1 to 5 s, metered          |

## What's already in place

- **Stateless API** (Fastify). Any number of instances behind a load balancer; sessions and
  rate limits live in Postgres, so every instance shares them.
- **Indexes on every hot path**: runs by user and task, test sessions by user and test,
  integrity events, coach messages, sessions by expiry, rate limits by reset time.
- **Connection pool per instance** (`DATABASE_POOL_MAX`, default 10) with a 10 s statement
  timeout and a 5 s connect timeout, so a slow database fails fast instead of queueing.
- **Grading in a worker pool** (`GRADER_WORKERS`), sandboxed, with a per-run timeout
  (`GRADER_TIMEOUT_MS`). Python, Java, Go, C# and SQL run server-side; HTML, CSS and
  JavaScript run in the student's browser for Run, and on the server for Submit.
- **Rate limits** on sign-in, the coach and profile changes, atomic in Postgres.
- **The browser does most of the work**: Run, the playground (a worker with no network and a
  3 s limit), ghost text, click-to-explain, the logic coach, the architecture diagram and
  project-zip reading all run on the student's device and cost the server nothing.
- **New in this release: a housekeeping sweep** deletes expired sessions, one-time tokens,
  pending sign-ups and rate-limit counters every ten minutes (`lib/housekeeping.ts`), so the
  tables behind every request stay small.

## Sizing for 50,000 students

| Part       | Setting                                           | Why                                                          |
| ---------- | ------------------------------------------------- | ------------------------------------------------------------ |
| API        | 3 instances × 2 vCPU, autoscale to 6              | ~250 req/s peak with headroom; one can fail                  |
| Grader     | `GRADER_WORKERS` = vCPUs − 1 per instance         | Grading is CPU-bound                                         |
| Postgres   | 4 vCPU, 16 GB, managed, with a read replica later | Pool 3 × 10 = 30 connections; add PgBouncer past 6 instances |
| Static web | CDN (Azure Front Door or Static Web Apps)         | 70% of traffic never reaches the API                         |
| AI         | Azure OpenAI with a per-student daily budget      | See below                                                    |

Cost stays low because the free parts (Run, hints, explanations, the logic coach) need no model.

## To do before launch

1. **Content Security Policy** on the main pages, with `worker-src 'self' blob:` for the
   playground and Monaco workers.
2. **PgBouncer** once there are more than six API instances.
3. **Partition or archive `runs`** past about 20 million rows (roughly 400 runs a student).
4. **Load test** with k6 at 300 req/s mixed traffic before the first big college onboarding.
5. Set **`PROJECT_SEED`** (16+ characters) so AI project test labels aren't the development seed.
6. **Bundle budgets**: the workspace (288 KB gzipped against a 134 KB budget), dashboard and preview
   content chunks are over the budgets in `scripts/check-bundle-size.mjs`. Split Monaco's language
   services and the preview content per course before launch, or set new budgets with reasons.
7. **Screenshot reading** (Create your roadmap) serves Tesseract from `/ocr` (about 15 MB, fetched
   only when a student adds a screenshot). Cache `/ocr/*` for a year at the CDN, and keep
   `Content-Type: application/gzip` for `eng.traineddata.gz` without `Content-Encoding`.
8. **Customising roadmaps** (`POST /learn/my-roadmap/customize`) is limited to 12 an hour per student
   and 160 KB a request; the model only rewrites tips, never weeks or hours.

## Where AI is needed, and where it isn't

Everything below already works with no model, using rules that run in the browser or on the
server. A model makes the marked parts better; the same request and response shapes accept one,
so turning it on is configuration, not a rewrite.

| Feature                        | Works without a model                                                                                 | What a model adds                                                                                                                                                              | Priority                                      |
| ------------------------------ | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| Witty in lessons (teacher)     | Scripted help, explanations, writes code in lessons                                                   | Free conversation about the student's own code                                                                                                                                 | **High**: already wired to Azure OpenAI       |
| Witty in tasks (hints only)    | Hint ladder with point costs, test diagnosis                                                          | Hints tailored to the student's code, still never the answer                                                                                                                   | High                                          |
| Logic coach (Plan with Witty)  | Splits the plan into steps, finds missing pieces, asks questions, draws the flowchart                 | Understands unusual wording; checks the plan against the task's hidden cases                                                                                                   | Medium                                        |
| Submission review              | Names the likely mistake per failed test, fixes in order                                              | Points at the exact line, in the student's words                                                                                                                               | Medium                                        |
| Interviewer (hiring journeys)  | Follow-ups on what an answer leaves out; rubric with evidence; proctoring signals                     | **Built**: `/coach/interview/turn` judges each answer and its code right, partly or wrong and adapts the follow-up; `/coach/interview/report` scores the rubric with a summary | On once `AZURE_OPENAI_CHAT_DEPLOYMENT` is set |
| Live mentor in the editor      | Built-in checker: renamed functions, stray brackets, run errors, failing tests, a student who stopped | **Built**: `/coach/watch` judges the code written so far, even one line, and speaks only when it helps                                                                         | On with the same setting                      |
| Project deep dive              | Questions from the project's files, packages and structure                                            | Reads the code itself and asks about specific functions                                                                                                                        | High                                          |
| Repo rounds (Ask, Plan, Agent) | Scripted help per round                                                                               | A real coding assistant over the repository                                                                                                                                    | High                                          |
| Create your roadmap            | Reads the syllabus (text, PDF or screenshot), plans weeks, hours and tips from the student's answers  | **Built**: rewrites each step's tip and the summary in Witty's voice; numbers stay the rules'                                                                                  | On with the same setting                      |
| Video mock interview           | Placeholder                                                                                           | Avatar and real-time voice (Azure GPT Realtime)                                                                                                                                | Later                                         |

**Spending guard**: give each student a daily model budget (for example 30 coach turns and two
mock interviews), fall back to the rule-based answer when it's used, and never let a model call
block grading. Model replies are never trusted for scores: scores come from tests and the fixed
rubric.

## Turning on the model

Witty, the interviewer's follow-ups and the roadmap tips all work without a model. To add one, put
your own key in `apps/api/.env` (or Key Vault) and restart the API. No code changes.

| Setting                 | What it does                                                             |
| ----------------------- | ------------------------------------------------------------------------ |
| `OPENAI_API_KEY`        | Your key. It stays on the server and is never logged                     |
| `OPENAI_CHAT_MODEL`     | The model for typed answers, interviews and simulations' reviews         |
| `OPENAI_REALTIME_MODEL` | The model for voice. Leave it out and the browser's own voice is used    |
| `AI_DAILY_CALLS`        | Calls one student may cause in a day (150). Then the built-in brain runs |
| `AI_DAILY_VOICE`        | Voice sessions one student may start in a day (4, ten minutes each)      |

`pnpm --filter @witness/api check:ai` tries each model once and says what works. For voice, also
build the site with `VITE_REALTIME_ORIGIN=https://api.openai.com`, or its security policy blocks
the call. If `AZURE_OPENAI_*` is set too, Azure is used.

## Checks run for this release

- Type checks and lint across every package: clean.
- Unit tests: web 457+, shared 217, content (every solution run), API 4,138 across 31 files
  (one SQL check timed out only while a C# build shared the two CPUs; it passes on its own).
- End-to-end (Playwright) with axe checks in light and dark on desktop, tablet and phone for the
  dashboard, roadmaps, hiring, features, learn, account (non-preview build) and responsive pages.
- See `docs/quality-scorecard.md` for the 30-point scorecard of this release.
