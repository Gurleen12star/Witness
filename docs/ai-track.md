# AI and ML track: what's in it, and what isn't yet

As of 25 Dec 2026, on `feat/api`. Counts come from the built content package.

## What's built

| Part                    | Built                                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Courses                 | 28, grouped as beginner, intermediate and advanced                                                                 |
| Modules                 | 305, all open: theory, a lab in the editor, a quiz and three tasks each                                            |
| Theory                  | An easy start and a deep dive for every module, plus the older notes; five courses also have a lesson “at work”    |
| In the long lessons     | About 186,000 words, tables and formulas included, 422 programs that run in the page, 165 flowcharts               |
| Practice                | 455 problems that are in no module, each with an ID such as `CV-P07`, and 2,205 questions as quizzes of ten        |
| Simulation rounds       | 214. Ten of them are AI agent rounds with hundreds of rows, a flawed agent to watch and a playground for one's own |
| Visualizations          | 94 lab modules and 8 studios; every point says its values and what they mean                                       |
| Papers and drills       | 240 papers; 56 drills by hand, 40 graphs, 34 broken models, 99 quick questions                                     |
| Repo rounds, full stack | 343, each with a client, a board, a clock, tests and questions at the end                                          |
| Videos                  | Only where a link could be checked                                                                                 |
| GATE DA                 | A roadmap only: the questions come from the founder                                                                |
| OpenAI key              | Built and tested against a stand-in. Not yet tried with a real key                                                 |

## Rules the content follows

- Everything is our own. Course outlines of universities showed what to cover; no text, question or
  figure is taken from them. No company's leaked questions.
- A video is linked only when its page could be opened or came from the course's own site. Each
  module aims at one English and one Hindi link; where none was found, the lesson says so.
- Every task's model answer passes all its checks and its starting file fails them. The tests run
  both with the real grader.

## How to add or change a lesson

Everything is plain text in `packages/content`:

| Folder                  | Holds                                                                       |
| ----------------------- | --------------------------------------------------------------------------- |
| `deep/<course>.txt`     | The long lessons: `== start`, `== core` and `== deep` under each `# module` |
| `notes/<course>.txt`    | The shorter notes and which bank problems a module uses                     |
| `workbook/<course>.txt` | Labs, questions and tasks of the modules                                    |
| `practice/<course>.txt` | Problems that are only in Practice                                          |
| `studios.txt`           | The theory beside the big visualizations                                    |

The format of lessons is described at the top of `src/ai/notes/parse.ts`, that of problems at the top
of `src/ai/workbook/parse.ts`. After a change run `pnpm gen:desk` and `pnpm gen:titles`, then
`pnpm test`: every program in a lesson is run, and every problem's solution is graded.

Agent rounds are written in `src/sim/agent-rounds-*.private.ts`; run `pnpm gen:sims` after a change.

## Size

A tab's code is downloaded when the pointer or a finger comes near it, a course's text when its first
lesson opens. `pnpm size` in `apps/web` checks the limits.
