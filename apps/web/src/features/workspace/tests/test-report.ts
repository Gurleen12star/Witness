import type { TestResult } from "@witness/content";
import type { CheckResult } from "@witness/shared";
import { diagnose } from "../insight";

type Question = TestResult["questions"][number];
export type Verdict = "accepted" | "partly" | "not-yet" | "empty";
export type QuestionReport = {
  taskId: string;
  title: string;
  verdict: Verdict;
  shown: { passed: number; of: number };
  hidden: { passed: number; of: number };
  /** What to look at first, in words. Nothing for an accepted answer. */
  look: { title: string; tip: string } | null;
};
export type TestReport = {
  questions: QuestionReport[];
  accepted: number;
  strong: string[];
  weak: string[];
  next: string[];
};

export const VERDICT: Record<Verdict, string> = {
  accepted: "Accepted",
  partly: "Partly right",
  "not-yet": "Not right yet",
  empty: "Not answered",
};

const tally = (results: readonly CheckResult[]) => ({
  passed: results.filter((result) => result.passed).length,
  of: results.length,
});

function questionOf(question: Question): QuestionReport {
  const { results } = question;
  const all = tally(results);
  const failing = results.filter((result) => !result.passed);
  // A test the student can see says most about a mistake, so it's explained before a hidden one.
  const first = failing.find((result) => !result.hidden) ?? failing[0];
  const untouched =
    all.passed === 0 &&
    results.length > 0 &&
    results.every((result) => result.hidden || /^(?:None|null|undefined)?$/.test(result.got ?? ""));
  return {
    taskId: question.taskId,
    title: question.title,
    verdict:
      all.of > 0 && all.passed === all.of
        ? "accepted"
        : untouched
          ? "empty"
          : all.passed > 0
            ? "partly"
            : "not-yet",
    shown: tally(results.filter((result) => !result.hidden)),
    hidden: tally(results.filter((result) => result.hidden)),
    look: first ? diagnose(first) : null,
  };
}

/** What a test says about the student: question by question, by skill, and what to do next. */
export function testReport(result: TestResult): TestReport {
  const questions = result.questions.map(questionOf);
  const tagsOf = (wanted: boolean) => [
    ...new Set(
      result.questions.flatMap((question, i) =>
        (questions[i]?.verdict === "accepted") === wanted ? (question.tags ?? []) : [],
      ),
    ),
  ];
  const strong = tagsOf(true);
  const weak = tagsOf(false).filter((tag) => !strong.includes(tag));
  const kinds = new Set(
    result.questions.flatMap((question) =>
      question.results.filter((check) => check.hidden && !check.passed).map((check) => check.label),
    ),
  );
  const shownPass = questions.some(
    (question) => question.verdict === "partly" && question.shown.passed === question.shown.of,
  );
  const next = [
    ...(questions.some((question) => question.verdict === "empty")
      ? [
          "Write the simplest answer that works for every question first. Slow and right earns marks.",
        ]
      : []),
    ...(shownPass
      ? [
          "An answer passed every test you could see and failed hidden ones. Before you submit, try an empty input, one item, and repeats.",
        ]
      : []),
    ...(kinds.has("A long input") && !kinds.has("A corner case")
      ? ["Only long inputs broke your code: the idea is right, the loop inside a loop is too slow."]
      : []),
    ...(weak.length
      ? [`Practise ${weak.slice(0, 3).join(", ")} at your own pace, then take the next test.`]
      : []),
    ...(questions.every((question) => question.verdict === "accepted")
      ? ["Everything accepted. Take the next draw, or a harder sheet."]
      : []),
  ];
  return {
    questions,
    accepted: questions.filter((question) => question.verdict === "accepted").length,
    strong,
    weak,
    next,
  };
}
