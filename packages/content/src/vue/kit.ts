import type {
  Block,
  Check,
  Difficulty,
  Files,
  Lesson,
  RunLanguage,
  Task,
  TaskPrivate,
} from "@witness/shared";
import { check, p } from "../helpers.js";

export type Quiz = [question: string, options: string[], answer: number, why: string];

/** A code block in a Vue lesson: single-file components read like HTML, so they are coloured as HTML. */
export const vue = (code: string, caption?: string): Block =>
  caption
    ? { type: "code", language: "html", code, caption }
    : { type: "code", language: "html", code };

/** A code block of plain JavaScript (a router, a store). */
export const jsCode = (code: string, caption?: string): Block =>
  caption
    ? { type: "code", language: "javascript", code, caption }
    : { type: "code", language: "javascript", code };

/** One lesson: the teaching blocks, a component to run, and two questions. */
export function lesson(
  id: string,
  title: string,
  minutes: number,
  blocks: Block[],
  tryit: { code: string; prompt: string },
  quiz: [Quiz, Quiz],
  language: RunLanguage = "vue",
): Lesson {
  return {
    id,
    title,
    minutes,
    blocks: [
      ...blocks,
      { type: "tryit", language, code: tryit.code, prompt: tryit.prompt },
      ...quiz.map(([question, options, answer, why], at) =>
        check(`${id}-${at === 0 ? "a" : "b"}`, question, options, answer, why),
      ),
    ],
  };
}

/** A Vue task as written: what the student sees, and what only the server knows. */
export type VueSpec = {
  /** `vue-1-easy`, or a level-test question such as `vue-ft-1`. */
  id: string;
  module: string;
  difficulty: Difficulty;
  title: string;
  text: string[];
  starter: Files;
  visible: Check[];
  hidden: Check[];
  solution: Files;
  hints: [string, string, string];
  mistakes: string[];
  example?: [input: string, output: string];
};

/** Writes the lines of a `.vue` file, so files read well in the specs. */
export const sfc = (template: string, script = "", style = ""): string =>
  `${script ? `<script setup>\n${script}\n</script>\n\n` : ""}<template>\n${template}\n</template>${style ? `\n\n<style>\n${style}\n</style>` : ""}\n`;

export function vueTask(
  spec: VueSpec,
  language: RunLanguage = "vue",
): { task: Task; secret: TaskPrivate } {
  return {
    task: {
      id: spec.id,
      moduleId: spec.module,
      difficulty: spec.difficulty,
      title: spec.title,
      language,
      statement: spec.text.map(p),
      examples: spec.example ? [{ input: spec.example[0], output: spec.example[1] }] : [],
      starter: spec.starter,
      visibleChecks: spec.visible,
      hints: spec.hints,
      flowchartRequired: false,
    },
    secret: {
      hiddenChecks: spec.hidden,
      solution: spec.solution,
      commonMistakes: spec.mistakes,
    },
  };
}
