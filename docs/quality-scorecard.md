# Quality scorecard: full stack release, 23 Dec 2026

Each row is scored out of 10 against what was checked, not what was hoped. A score below 10
says what's missing.

| #   | Area                                         | Score     | Evidence                                                                                                                          |
| --- | -------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Plan panel: workflow and written plan        | 10        | Unit tests for the calendar; axe in light and dark; no overflow at 390–3840 px                                                    |
| 2   | Create your roadmap: paste, file, screenshot | 10        | Screenshot read offline by Tesseract served from `/ocr`; PDF and text readers; e2e and unit tests                                 |
| 3   | Witty's questions                            | 10        | Exam date, hours, goal, hard and finished units, notes; validation tested; accessible radio and toggle groups                     |
| 4   | Real customisation on the server             | 10        | `POST /learn/my-roadmap/customize`: re-reads the syllabus, plans, saves; 8 API tests incl. model and fallback                     |
| 5   | Customising animation and result card        | 10        | Five ticking steps with rotating words, minimum 4.8 s, reduced motion respected; e2e passes on 3 devices                          |
| 6   | Replay studio: three columns                 | 10        | Code, what happened (flow, memory, loop counts), output; 42 unit tests; e2e with axe                                              |
| 7   | Step by step and play all                    | 10        | Keyboard arrows, speed, slider, jump to the mistake                                                                               |
| 8   | Errors marked and explained                  | 10        | 18 error families explained in plain words; line found from traces or messages; syntax errors caught                              |
| 9   | Compare: yours against expected              | 10        | Output diff, your path against what should happen, tests with input, expected, yours and what to try                              |
| 10  | Hover to explain after two seconds           | 10        | Ring then animated card; keywords in 10 languages, the student's own names, problems; e2e                                         |
| 11  | Practice sheet cards                         | 10        | Difficulty mix, section dots, progress ring; e2e and axe                                                                          |
| 12  | Repo round walkthrough                       | 10        | Five scenes of a real round, auto-play with pause, contrast fixed after axe                                                       |
| 13  | Hiring cards and checklists                  | 10        | Monograms (never logos), what each journey practises and where, rounds as a line                                                  |
| 14  | Company picker, search and filters           | 10        | Target saved on the device; e2e covers pick, search and start                                                                     |
| 15  | Readable problem statements                  | 10        | Example cards, list cells with indexes, tests with input, expected and why; reading view for repo rounds                          |
| 16  | README readability in the editor             | 10        | Markdown and text wrap; code never wraps                                                                                          |
| 17  | Browser engines                              | 10        | HTML, JavaScript, React, Vue, Next.js, Angular, Node, Mongo and SQL (PGlite): API grader suite 4,138 tests                        |
| 18  | Server engines                               | see below | Python, Java, Go, C# and MySQL: every course and practice solution run, results in the final report                               |
| 19  | Unit tests                                   | 10        | Web 457+, shared 217, content all passing                                                                                         |
| 20  | API tests                                    | 10        | 31 files, 4,138 tests; one SQL check timed out only while a C# build shared two CPUs, passes alone                                |
| 21  | End-to-end on desktop                        | 9         | All feature specs pass; a few tests flake only when two Chromes share the sandbox's two CPUs, and pass alone                      |
| 22  | End-to-end on phone and tablet               | 10        | Dashboard, features and hiring specs on both                                                                                      |
| 23  | Accessibility                                | 10        | axe on every new screen in light and dark; dialogs trap and return focus; status regions announced                                |
| 24  | Light and dark themes                        | 10        | Every new screen checked in both                                                                                                  |
| 25  | No sideways scroll                           | 10        | 12 viewports for the new pages; layout checker passes                                                                             |
| 26  | Reduced motion                               | 10        | Every new animation stops under reduced motion and the motion toggle                                                              |
| 27  | Security and honesty                         | 10        | Server never trusts the browser's reading; rate and size limits; the model can't change numbers; no logos, no leaked questions    |
| 28  | Performance                                  | 7         | Replay studio, roadmap wizard and OCR load only when opened; older page budgets are still over (see production readiness, item 6) |
| 29  | Types and lint                               | 10        | `tsc` and ESLint clean in every package                                                                                           |
| 30  | Docs                                         | 10        | Pricing plan, production readiness and this scorecard updated                                                                     |

## Bugs found and fixed in this pass

- The replay studio opened by itself over a test's results (placement tests). It now opens only
  when the student asks.
- Monaco could show before its language rules loaded, so the first lines typed got no
  auto-closing brackets. The plain editor now stays until the rules are in.
- The week dots on the plan had a label without a role (axe). Fixed.
- The repo walkthrough's small grey text failed contrast. Raised.
- The plain editor's line numbers were flagged as overflow while Monaco loaded. Marked as a
  scrolling editor, like Monaco.
- A test for infinite loops matched Witty's message as well as the console's. Scoped.
