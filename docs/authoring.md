# Writing content

Everything a student reads is plain text in `packages/content`. You never edit generated files: you
change a text file, run one command, and the tests tell you what's wrong and on which line.

```bash
cd packages/content
pnpm gen:desk        # text files → typed modules, answers worked out by the real engines
pnpm build           # types, and the foundry's problems
npx vitest run src/desk src/foundry
```

## Where things are

| Folder                         | Holds                                                                          | Format described in          |
| ------------------------------ | ------------------------------------------------------------------------------ | ---------------------------- |
| `courses/<course>.txt`         | A whole course: lessons, labs, questions, tasks (data, fundamentals, DSA, HFT) | `src/desk/course-file.ts`    |
| `notes/`, `deep/`, `workbook/` | The same for the AI courses, in three files each                               | `src/desk/notes/parse.ts`    |
| `practice/<course>.txt`        | Problems in a tool: SQL, sheets, DAX, a shell                                  | `src/desk/workbook/parse.ts` |
| `given/*.txt`                  | Tables those problems share                                                    | the same                     |
| `questions/<course>.txt`       | Questions that are only in Practice                                            | `src/desk/asked/parse.ts`    |
| `questions/made/`              | Questions with computed answers. Written by `scripts/made_questions.py`        | the script                   |
| `designs/*.txt`                | Systems to design: the drawing, the sheet, the questions at the end            | `src/desk/designs/parse.ts`  |
| `src/foundry/families/`        | Coding problems, made from families with a reference answer                    | `src/foundry/kit.ts`         |

## A course in one minute

```text
# 1 | Processes | What a running program is.
tasks: ~run-fcfs-finish ~proc-tree ~proc-zombies

== start | One Counter, Many Customers
Text, with **bold** and `code`.

| A table | is written |
| like    | this       |

? A question right after the idea
* The right answer
- A wrong one
- Another one
= Why it's right.

== deep | Round Robin
== Lab: The Long One in Front
== Questions
```

Cells that run stand between fences: `run` (Python), `query` (SQL), `excel`, `dax`, `shell`. A lab
can also be a `network` to wire up or a `board` to draw on. Every cell is run by the tests.

## The foundry

A **family** is one idea, written once with its reference answer, such as “the longest window that
keeps a rule”. Its problems are the ways the idea is asked. Expected answers are never typed: every
test comes from running the reference, and slow, obvious solutions check the clever ones.

Add a family in `src/foundry/families/`, list it in `index.ts`, and use its problems in a course as
`~slug`. Ids are for ever: a student's progress hangs on them.

## Rules

- Everything is our own. A syllabus shows what to cover; no text, question or figure is copied. No
  company's leaked questions, and no page claims to know what a company will ask.
- A question's wrong answers are mistakes people really make.
- A video is linked only when its page could be opened.
- Plain, simple English. Lesson titles in Title Case.
- A practice set has at least forty problems. The tests check it.
