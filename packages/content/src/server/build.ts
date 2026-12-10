import type { Difficulty, Task, TaskPrivate } from "@witness/shared";
import { SERVER_LANGS, type Built, type LangKit, type ServerLang, type Spec } from "./kit.js";
import { TASK_SPECS, TEST_SPECS } from "./specs.js";

const LEVELS: Record<string, Difficulty> = { e: "easy", m: "medium", h: "hard" };
const TEST_DIFFICULTY: Difficulty[] = ["easy", "easy", "medium", "medium", "medium", "hard"];

/** The task id, module and difficulty of a spec key: "3m" is module 3, medium; "it4" is test 4. */
function placeOf(
  prefix: string,
  key: string,
): { id: string; moduleId: string; difficulty: Difficulty } {
  const test = /^(ft|it|at)(\d)$/.exec(key);
  if (test) {
    return {
      id: `${prefix}-${test[1]}-${test[2]}`,
      moduleId: `${prefix}-test`,
      difficulty: TEST_DIFFICULTY[Number(test[2]) - 1] ?? "medium",
    };
  }
  const step = /^(\d)([emh])$/.exec(key);
  if (!step) throw new Error(`Unknown task key ${key}`);
  const level = LEVELS[step[2] ?? "e"] ?? "easy";
  return {
    id: `${prefix}-${step[1]}-${level}`,
    moduleId: `${prefix}-${step[1]}`,
    difficulty: level,
  };
}

/** One language's tasks and hidden checks, built from the shared specs and that language's answers. */
export function buildServerCourse(lang: ServerLang, kit: LangKit): Built {
  const { prefix, language } = SERVER_LANGS[lang];
  const tasks: Task[] = [];
  const secrets: Record<string, TaskPrivate> = {};
  for (const spec of [...TASK_SPECS, ...TEST_SPECS] as Spec[]) {
    const variant = kit[spec.key];
    if (!variant) throw new Error(`${lang} has no answer for ${spec.key}`);
    const place = placeOf(prefix, spec.key);
    tasks.push({
      id: place.id,
      moduleId: place.moduleId,
      difficulty: place.difficulty,
      title: spec.title,
      language,
      statement: spec.statement,
      examples: spec.examples ?? [],
      starter: variant.starter,
      visibleChecks: spec.visible,
      hints: [spec.hints[0], spec.hints[1], variant.hint],
      flowchartRequired: false,
    });
    secrets[place.id] = {
      hiddenChecks: spec.hidden,
      solution: variant.solution,
      commonMistakes: spec.mistakes,
    };
  }
  return { tasks, secrets };
}
