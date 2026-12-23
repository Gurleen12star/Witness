# AI and ML track: what's in it, and what isn't yet

As of 23 Dec 2026, on `feat/api`. Counts come from the built content package.

## Planned against built

| Part                      | Planned                              | Built                                                                                                  |
| ------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Courses                   | 27                                   | 27, each with at least one written module                                                              |
| Modules                   | 248                                  | **65 written**. The rest show their topic, "Being written", and the labs and rounds that teach part    |
| Lessons in the full shape | 3 theory, 2 labs, a check with links | 10 modules (all of Python from the First Line, and gradient descent). The other 55 are shorter         |
| Graded tasks              | 3 for each module                    | 195: every written module has easy, medium and hard, each checked by hidden tests                      |
| Simulation rounds         | 150                                  | **36**: three for each of 12 roles, in a repository with a manager, a clock, hidden tests and a report |
| Lab                       | About 60 modules                     | 66, plus "What's New in the Field"                                                                     |
| Practice, by hand         | 40                                   | 29, with new numbers each time                                                                         |
| Practice, fix the model   | 30                                   | 34                                                                                                     |
| Practice, read the graph  | 40                                   | 19                                                                                                     |
| Practice, quick questions | Not planned                          | 28                                                                                                     |
| Practice, train a model   | 24                                   | None as a set. Some module tasks train models                                                          |
| Code problems             | 300                                  | 195                                                                                                    |
| Papers                    | 40, 20, 30, 30                       | 120. They draw from the drill bank, so questions come back across papers                               |
| GATE DA                   | A practice set                       | A roadmap only                                                                                         |
| Hiring                    | Role paths, company check            | 12 role paths, the check, and a plan by day                                                            |
| OpenAI key                | Last                                 | Built and tested against a stand-in. Not yet tried with a real key                                     |

## Rules the content follows

- Everything is our own. Course outlines of universities showed what to cover; no text, question or
  figure is taken from them. No company's leaked questions.
- A video is linked only when its page could be opened or came from the course's own site. Each
  module aims at one English and one Hindi link; where none was found, the lesson says so.
- Every task's model answer passes all its checks and its starting file fails them. The tests run
  both with the real grader.

## How to add a module

1. Write lessons with the helpers in `packages/content/src/ai/parts.ts`, and tasks with `pyTask`.
2. Add them to the outline of the course, and remove the module from `meanwhile.ts`.
3. `pnpm gen:ai`, then `pnpm test` in `packages/content`.

## Size

The AI pages load 412 KB (compressed) at first. The lessons travel together in one file. Before the
rest of the modules are added, split them by course, or that number grows with every module.
