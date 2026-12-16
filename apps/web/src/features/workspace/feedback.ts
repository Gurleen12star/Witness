import type { SubmitResult } from "@witness/content";

/**
 * Step-by-step feedback on a submission that didn't pass: what to fix first, then next, in the
 * order that unblocks the most. One change at a time, run after each.
 */
export function fixSteps(submission: SubmitResult): string[] {
  if (submission.passed) return [];
  const steps: string[] = [];
  if (submission.flowchartProblems.length > 0) {
    steps.push(`Fix your flowchart first: ${submission.flowchartProblems[0]}`);
  }
  const visible = submission.results.filter((result) => !result.hidden && !result.passed);
  const hidden = submission.results.filter((result) => result.hidden && !result.passed);
  const [first, ...rest] = visible;
  if (first) {
    const detail =
      first.expected !== undefined
        ? ` It expected ${first.expected} but got ${first.got ?? "nothing"}.`
        : "";
    steps.push(`Make "${first.label}" pass.${detail} Find the line that makes that value.`);
    if (rest.length > 0) {
      const names = rest.slice(0, 2).map((result) => `"${result.label}"`);
      steps.push(
        `Then ${names.join(" and ")}${rest.length > 2 ? `, and ${rest.length - 2} more` : ""}. Often the same fix makes several pass.`,
      );
    }
  }
  if (hidden.length > 0) {
    steps.push(
      visible.length === 0
        ? `Every test you can see passes, but ${hidden.length} hidden ${hidden.length === 1 ? "test fails" : "tests fail"}. Hidden tests try the edges: empty input, zero, negatives, the largest values, text where a number was expected. Try each by hand.`
        : `${hidden.length} hidden ${hidden.length === 1 ? "test also fails" : "tests also fail"}; fix the visible ones first, then try the edge cases.`,
    );
  }
  steps.push("Change one thing at a time and press Run after each, so you know what fixed it.");
  return steps;
}
