import type { Block, Check, Files, JsonValue, RunLanguage, TaskPrivate } from "@witness/shared";

/** The five server courses that share one set of API tasks, each solved in its own language. */
export type ServerLang = "go" | "fastapi" | "django" | "spring" | "aspnet";

export const SERVER_LANGS: Record<
  ServerLang,
  { courseId: string; prefix: string; language: RunLanguage; label: string }
> = {
  go: { courseId: "go", prefix: "go", language: "go", label: "Go" },
  fastapi: { courseId: "fastapi", prefix: "fastapi", language: "python", label: "FastAPI" },
  django: { courseId: "django", prefix: "django", language: "python", label: "Django" },
  spring: { courseId: "spring_boot", prefix: "spring", language: "java", label: "Spring Boot" },
  aspnet: { courseId: "aspnet", prefix: "aspnet", language: "csharp", label: "ASP.NET Core" },
};

export type Expected = {
  status: number;
  body?: JsonValue;
  /** Response headers by lower-case name. `contains:x` matches any value that includes x. */
  headers?: Record<string, string | null>;
};

export type RequestSpec = {
  method?: string;
  path: string;
  json?: JsonValue;
  text?: string;
  headers?: Record<string, string>;
  /** Keep a value from the answer for later requests, as `{{name}}`. */
  save?: { name: string; from: string };
};

/** A server check: send one request to the student's server and compare the answer. */
export const serve = (spec: RequestSpec, expected: Expected, label?: string): Check => {
  const wanted = expected.headers ? Object.keys(expected.headers) : undefined;
  const sent = { method: "GET", ...spec, ...(wanted ? { headers_out: wanted } : {}) };
  return {
    kind: "call",
    fn: "__request",
    args: [sent as unknown as JsonValue],
    expected: expected as unknown as JsonValue,
    label: label ?? `${sent.method} ${spec.path} answers ${expected.status}`,
  };
};

/** A program check: run the program with this input and compare what it prints. */
export const stdio = (input: string, expected: string, label?: string): Check => ({
  kind: "call",
  fn: "__run",
  args: [input],
  expected,
  label: label ?? `Input ${JSON.stringify(input.length > 24 ? `${input.slice(0, 24)}…` : input)}`,
});

export type Level = "easy" | "medium" | "hard";

/** What every language shares for one task: the story, the checks, the hints and the mistakes. */
export type Spec = {
  /** "1e" is module 1, easy; "3h" is module 3, hard. Test questions use "ft1", "it4", "at6". */
  key: string;
  title: string;
  statement: Block[];
  examples?: { input: string; output: string }[];
  visible: Check[];
  hidden: Check[];
  hints: [string, string];
  mistakes: string[];
};

/** What one language adds: the file the student starts from, the answer, and the last hint. */
export type Variant = { starter: Files; solution: Files; hint: string };

export type LangKit = Record<string, Variant>;

export type Built = {
  tasks: import("@witness/shared").Task[];
  secrets: Record<string, TaskPrivate>;
};
