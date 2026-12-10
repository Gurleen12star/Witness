import type { JsonValue, Task, TaskPrivate } from "@witness/shared";
import { call, p } from "../helpers.js";
import { MONGO_DATASETS } from "./mongo.datasets.js";
import { practiceId, practiceModule } from "./build.js";

/** What the student sees of a MongoDB problem. The tests' answers were worked out by running the reference function. */
export type MongoSpec = {
  slug: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  tags: string[];
  /** Which small database it starts from. */
  data: string;
  /** The function the tests call, with its parameters: `cityNames(city)`. */
  fn: string;
  text: string[];
  examples: [args: JsonValue[], expected: JsonValue][];
  hints: [string, string, string];
};

/** The hidden side: more calls, the reference function, and the usual slips. */
export type MongoSecret = {
  hidden: [args: JsonValue[], expected: JsonValue][];
  solution: string;
  mistakes: string[];
};

const NOTE = "// This data is already stored for you. Leave these lines as they are.\n";
const nameOf = (signature: string) => signature.slice(0, signature.indexOf("("));
const dataOf = (key: string) => {
  const data = MONGO_DATASETS[key];
  if (!data) throw new Error(`No MongoDB practice data called ${key}`);
  return data;
};

export function mongoTask(spec: MongoSpec): Task {
  const data = dataOf(spec.data);
  const fn = nameOf(spec.fn);
  return {
    id: practiceId("mongodb", spec.slug),
    moduleId: practiceModule("mongodb"),
    difficulty: spec.difficulty,
    title: spec.title,
    language: "mongo",
    statement: [
      ...spec.text.map(p),
      { type: "code", language: "text", code: data.note, caption: "The data" },
    ],
    examples: spec.examples.map(([args, expected]) => ({
      input: `${fn}(${args.map((arg) => JSON.stringify(arg)).join(", ")})`,
      output: JSON.stringify(expected),
    })),
    starter: {
      "script.js": `${NOTE}${data.seed}\n\nfunction ${spec.fn} {\n  // Your code here\n}\n`,
    },
    visibleChecks: spec.examples.map(([args, expected]) => call(fn, args, expected)),
    hints: spec.hints,
    flowchartRequired: false,
    tags: spec.tags,
  };
}

export function mongoSecret(spec: MongoSpec, secret: MongoSecret): TaskPrivate {
  const data = dataOf(spec.data);
  const fn = nameOf(spec.fn);
  return {
    hiddenChecks: secret.hidden.map(([args, expected]) => call(fn, args, expected)),
    solution: { "script.js": `${NOTE}${data.seed}\n\n${secret.solution}\n` },
    commonMistakes: secret.mistakes,
  };
}
