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
| `textbook/<course>.txt`        | The long chapters: theory, solved problems, exam answers, simulations          | `src/desk/book/`             |
| `chapters/<course>.txt`        | One long chapter per module; `chapters/stack/` for full stack                  | `src/desk/notes/textbook.ts` |
| `more/<course>.txt`            | More text for a section that exists; `more/stack/` for full stack              | `src/more.ts`                |
| `studios.txt`                  | The theory under each lab and studio, on three levels                          | `src/desk/labs/`             |
| `college/*.txt`                | Classic lab experiments with programs that run                                 | `scripts/gen-college.ts`     |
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

## Making a section longer

Each section (1.1, 1.2 …) can grow without touching the course's own file. In `more/ml.txt`, the
module stands after `#` and the end of the section's id after its minutes:

```text
# 1
## 12 | start
### A heading
The text goes on here, in the same marks as a chapter.
```

`start` is `ai-ml-1-start`; `l1`, `core`, `deep`, `t1`, `c1` are the others. For full stack, a file
of `more/stack/` is named after the course's ids (`html`, `js`, `ng` …), or begins with
`for: spring go` when several courses share the text, and `## 10 | 2` is the module's second
section. The text goes in front of the questions a section ends with; its own come after them.

A chapter's marks beyond the notes: `picture` (icons with captions), `worked`, `compare`,
`syntax`, `sequence`, `exam`, and a line `& cosine softmax` for playgrounds. Run `pnpm gen:desk`
or `pnpm gen:chapters`, then `pnpm gen:titles` after new chapters. The tests run every program.

The topics follow the outlines of textbooks and certificates. The words, numbers and examples are
always our own.

## The foundry

A **family** is one idea, written once with its reference answer, such as “the longest window that
keeps a rule”. Its problems are the ways the idea is asked. Expected answers are never typed: every
test comes from running the reference, and slow, obvious solutions check the clever ones.

Add a family in `src/foundry/families/`, list it in `index.ts`, and use its problems in a course as
`~slug`. Ids are for ever: a student's progress hangs on them.

## What's built from it

| Command            | Writes                                                                        |
| ------------------ | ----------------------------------------------------------------------------- |
| `pnpm gen:fixes`   | Quick Fixes: short programs with one mistake, run by the real engines         |
| `pnpm gen:series`  | Placement and interview sheets, over a hundred items each, none in two sheets |
| `pnpm gen:college` | The College tab's labs: every program is run with gcc, javac and Python       |
| `pnpm gen:titles`  | The list of titles that search and the menus read                             |

Interview questions have their answers in `src/desk/answers/`: the ideas a good answer holds, and a
model answer. The tests check that each model answer passes its own key, and that no question is
without one.

The guided labs live with their studio in `apps/web/src/features/labs/studio/`: `net/net-labs.ts`
and `linux/linux-labs.ts`. A step says what to do, why, the lines that do it, and how to see that
it's done. The tests play every lab: no step may be done before its turn, and its own lines must
finish it.

## Rules

- Everything is our own. A syllabus shows what to cover; no text, question or figure is copied. No
  company's leaked questions, and no page claims to know what a company will ask.
- A question's wrong answers are mistakes people really make.
- A video is linked only when its page could be opened.
- Plain, simple English. Lesson titles in Title Case.
- A practice set has at least forty problems. The tests check it.
