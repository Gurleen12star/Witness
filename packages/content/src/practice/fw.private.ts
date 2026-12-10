import type { TaskPrivate } from "@witness/shared";
import { practiceId } from "./build.js";
import {
  ANGULAR_MISTAKES,
  ANGULAR_SOLUTIONS,
  VUE_MISTAKES,
  VUE_SOLUTIONS,
} from "./fw.data.private.js";
import { nextFiles } from "./fw.js";
import { extraPrivate } from "./fw-extra.js";
import { reactPracticePrivate } from "./react.private.js";
import { reactPractice2Private } from "./react-2.private.js";
import { reactPractice3Private } from "./react-3.private.js";

const REACT_PRIVATE: Record<string, TaskPrivate> = {
  ...reactPracticePrivate,
  ...reactPractice2Private,
  ...reactPractice3Private,
};

const slugOf = (id: string) => id.slice("p-re-".length);

function port(
  courseId: "vue" | "angular",
  solutions: Record<string, Record<string, string>>,
  mistakes: Record<string, readonly string[]>,
): Record<string, TaskPrivate> {
  const out: Record<string, TaskPrivate> = {};
  for (const [id, secret] of Object.entries(REACT_PRIVATE)) {
    const slug = slugOf(id);
    const solution = solutions[slug];
    if (!solution) continue;
    out[practiceId(courseId, slug)] = {
      hiddenChecks: secret.hiddenChecks,
      solution: { ...solution },
      commonMistakes: [...(mistakes[slug] ?? secret.commonMistakes)],
    };
  }
  return out;
}

export const vuePracticePrivate = {
  ...port("vue", VUE_SOLUTIONS, VUE_MISTAKES),
  ...extraPrivate("vue"),
};
export const angularPracticePrivate = {
  ...port("angular", ANGULAR_SOLUTIONS, ANGULAR_MISTAKES),
  ...extraPrivate("ng"),
};

export const nextPracticePrivate: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(REACT_PRIVATE).map(([id, secret]) => [
    practiceId("nextjs", slugOf(id)),
    { ...secret, solution: nextFiles(secret.solution) },
  ]),
);
