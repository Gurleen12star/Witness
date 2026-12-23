# AI and ML track: what's in it, and what isn't yet

As of 23 Dec 2026, on `feat/api`. Counts come from the built content package.

## Planned against built

| Part                      | Asked for                            | Built                                                                                                                                     |
| ------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Courses                   | 27                                   | 27                                                                                                                                        |
| Modules                   | 280                                  | **281, all open**                                                                                                                         |
| Modules in the full shape | 3 theory, 2 labs, a check with links | **10** (all of Python from the First Line, and gradient descent)                                                                          |
| Modules in a middle shape |                                      | **20** (Machine Learning and Deep Learning, modules 4 to 13): 3 lessons, the third a long worked example with a program and two questions |
| The other modules         |                                      | 251 in a shorter shape: mostly 2 lessons of about 170 words each, with a program to run and a question: 5 to 8 minutes                    |
| Graded problems           | 350                                  | **456**: 195 made for their module, 261 in the problem bank. Every module has at least one                                                |
| Simulation rounds         | About 200                            | **204**: 36 written one by one, and 24 kinds with 7 companies each                                                                        |
| Lab modules               | 90 to 100                            | **94**                                                                                                                                    |
| Papers                    | More                                 | **240** (was 120): five kinds of test, and five single subjects                                                                           |
| Drills                    |                                      | 56 by hand with new numbers each time, 40 graphs, 34 broken models, 99 quick questions                                                    |
| Repo rounds, full stack   | In the simulation room               | 343, each with a client, a board, a clock, tests and questions at the end                                                                 |
| Videos                    | One English and one Hindi each       | Only in the 10 full modules, where a link could be checked                                                                                |
| GATE DA                   | Questions come from the founder      | A roadmap only                                                                                                                            |
| OpenAI key                | Last                                 | Built and tested against a stand-in. Not yet tried with a real key                                                                        |

## Rules the content follows

- Everything is our own. Course outlines of universities showed what to cover; no text, question or
  figure is taken from them. No company's leaked questions.
- A video is linked only when its page could be opened or came from the course's own site. Each
  module aims at one English and one Hindi link; where none was found, the lesson says so.
- Every task's model answer passes all its checks and its starting file fails them. The tests run
  both with the real grader.

## How to add or change a lesson

Most lessons are plain text files: `packages/content/notes/<course>.txt`. The format is described at
the top of `packages/content/src/ai/notes/parse.ts`. Change the file, run `pnpm gen:ai`, then
`pnpm test` in `packages/content`: every program in a lesson is run, and every problem's solution is
graded.

The 65 older modules are written with the helpers in `packages/content/src/ai/parts.ts`.

New problems go into `packages/content/src/ai/bank/`, one call each. Name them in a module's
`tasks:` line to place them there; without that, they're in Practice only.

## Size

The AI pages load about 415 KB (compressed) at first. A course's notes (about 10 KB compressed)
are downloaded when its first lesson is opened, so new modules hardly add to the first load.
