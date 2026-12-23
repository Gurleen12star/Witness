import type { Check, CheckResult, JsonValue } from "./curriculum.js";
import type { ApiMock, DomExpect, ScenarioStep } from "./runtime/scenario.js";

/**
 * A test case the student writes for a web round, in a few plain lines:
 *
 *   POST /books {"title": "Dune"}        click #save
 *   status 201                           see .error "Enter a name"
 *   body.id = 13                         count li 3
 *
 * A case either sends requests to the server or uses the page. It's read here, so the same words
 * mean the same thing everywhere, and a mistake is explained with its line.
 */
export type RequestStep = {
  method: string;
  url: string;
  body: JsonValue;
  wants: { path: string[]; equals: JsonValue }[];
  status: number | null;
};
export type OwnCaseRead =
  | { kind: "requests"; steps: RequestStep[] }
  | { kind: "page"; steps: ScenarioStep[]; expect: DomExpect[] }
  | { kind: "problem"; line: number; text: string }
  | { kind: "empty" };

const quoted = String.raw`"((?:[^"\\]|\\.)*)"`;
const unquote = (text: string): string => JSON.parse(`"${text}"`) as string;

function valueOf(text: string): { ok: true; value: JsonValue } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) as JsonValue };
  } catch {
    return { ok: false };
  }
}

export function readOwnCase(text: string): OwnCaseRead {
  const lines = text
    .split("\n")
    .map((line, i) => ({ text: line.trim(), line: i + 1 }))
    .filter((line) => line.text && !line.text.startsWith("//") && !line.text.startsWith("#"));
  // "#save" alone starts with the same sign as a comment, but no line here starts with a selector.
  if (!lines.length) return { kind: "empty" };
  const requests: RequestStep[] = [];
  const steps: ScenarioStep[] = [];
  let expects: DomExpect[] = [];
  const problem = (line: number, why: string): OwnCaseRead => ({
    kind: "problem",
    line,
    text: `Line ${line}: ${why}`,
  });
  const see = (want: DomExpect) => {
    expects.push(want);
  };
  const act = (step: ScenarioStep) => {
    if (expects.length) steps.push({ expect: expects });
    expects = [];
    steps.push(step);
  };

  for (const { text: row, line } of lines) {
    const request = /^(GET|POST|PUT|PATCH|DELETE)\s+(\/\S*)(?:\s+(.+))?$/i.exec(row);
    if (request) {
      let body: JsonValue = null;
      if (request[3]) {
        const read = valueOf(request[3]);
        if (!read.ok) return problem(line, "the body isn't valid JSON. Names need double quotes.");
        body = read.value;
      }
      requests.push({
        method: (request[1] ?? "GET").toUpperCase(),
        url: request[2] ?? "/",
        body,
        wants: [],
        status: null,
      });
      continue;
    }
    const status = /^status\s+(\d{3})$/i.exec(row);
    const body = /^body((?:\.[\w-]+|\[\d+\])*)\s*=\s*(.+)$/.exec(row);
    if (status || body) {
      const last = requests.at(-1);
      if (!last) return problem(line, "send a request first, such as GET /health.");
      if (status) last.status = Number(status[1]);
      if (body) {
        const read = valueOf(body[2] ?? "");
        if (!read.ok) return problem(line, 'write the value as JSON: 12, true or "text".');
        last.wants.push({
          path: (body[1] ?? "").match(/[\w-]+/g) ?? [],
          equals: read.value,
        });
      }
      continue;
    }
    const click = /^(click|submit)\s+(\S.*)$/i.exec(row);
    if (click) {
      act(
        click[1]?.toLowerCase() === "submit"
          ? { submit: click[2] ?? "" }
          : { click: click[2] ?? "" },
      );
      continue;
    }
    if (/^answer$/i.test(row)) {
      act({ respond: true });
      continue;
    }
    const typed = new RegExp(`^(type|choose)\\s+(\\S+)\\s+${quoted}$`, "i").exec(row);
    if (typed) {
      const value = unquote(typed[3] ?? "");
      act(
        typed[1]?.toLowerCase() === "choose"
          ? { select: typed[2] ?? "", value }
          : { type: typed[2] ?? "", text: value },
      );
      continue;
    }
    const seen = new RegExp(`^see\\s+(.+?)(?:\\s+${quoted})?$`, "i").exec(row);
    const gone = /^gone\s+(\S.*)$/i.exec(row);
    const count = /^count\s+(.+?)\s+(\d+)$/i.exec(row);
    if (count) see({ selector: count[1] ?? "", count: Number(count[2]) });
    else if (gone) see({ selector: gone[1] ?? "", exists: false });
    else if (seen)
      see(
        seen[2] === undefined
          ? { selector: seen[1] ?? "" }
          : { selector: seen[1] ?? "", includes: unquote(seen[2]) },
      );
    else
      return problem(
        line,
        "that isn't a step. Use GET, POST, status, body, click, type, answer, see, count or gone.",
      );
  }
  if (requests.length && (steps.length || expects.length))
    return problem(1, "one case tests the server or the page, not both. Split it in two.");
  if (requests.length) {
    if (requests.every((step) => step.status === null && !step.wants.length))
      return problem(1, "say what must come back, such as: status 200");
    return { kind: "requests", steps: requests };
  }
  if (!expects.length && !steps.some((step) => "expect" in step))
    return problem(1, 'say what must be on the page, such as: see h1 "Books"');
  return { kind: "page", steps, expect: expects };
}

/** A page case as a check the runner knows, with the pretend server the round's own tests use. */
export function pageCheck(
  label: string,
  read: Extract<OwnCaseRead, { kind: "page" }>,
  api: ApiMock | undefined,
): Check {
  return {
    kind: "scenario",
    label,
    // An app that loads data gets its first answer at once, so a case can begin with a click.
    steps: api ? [{ respond: true }, ...read.steps] : read.steps,
    expect: read.expect,
    ...(api ? { api } : {}),
  };
}

const show = (value: unknown) => (value === undefined ? "nothing" : JSON.stringify(value));

/** Compares one reply with what the case wants. Null when it's all there. */
export function judgeStep(
  step: RequestStep,
  reply: { status: number; body: unknown },
): { expected: string; got: string } | null {
  if (step.status !== null && step.status !== reply.status)
    return {
      expected: `status ${step.status}`,
      got: `status ${reply.status}, ${show(reply.body)}`,
    };
  for (const want of step.wants) {
    let at: unknown = reply.body;
    for (const key of want.path)
      at = at !== null && typeof at === "object" ? (at as Record<string, unknown>)[key] : undefined;
    if (JSON.stringify(at) !== JSON.stringify(want.equals))
      return {
        expected: `body${want.path.map((key) => `.${key}`).join("")} = ${show(want.equals)}`,
        got: show(at),
      };
  }
  return null;
}

/** Runs a server case with whatever sends the requests, in order, and says how it went. */
export async function runRequests(
  label: string,
  steps: readonly RequestStep[],
  send: (
    method: string,
    url: string,
    body: JsonValue,
  ) => Promise<{ ok: boolean; value?: unknown; error?: string }>,
): Promise<CheckResult> {
  for (const step of steps) {
    const done = await send(step.method, step.url, step.body);
    if (!done.ok)
      return {
        label,
        passed: false,
        expected: `${step.method} ${step.url} answers`,
        got: `error: ${done.error ?? "no answer"}`,
      };
    const wrong = judgeStep(step, done.value as { status: number; body: unknown });
    if (wrong)
      return {
        label,
        passed: false,
        expected: `${step.method} ${step.url}: ${wrong.expected}`,
        got: wrong.got,
      };
  }
  return { label, passed: true };
}

const text = (value: unknown) => JSON.stringify(value);
const wantLines = (want: DomExpect): string[] => {
  if (want.exists === false) return [`gone ${want.selector}`];
  const out: string[] = [];
  if (want.count !== undefined) out.push(`count ${want.selector} ${want.count}`);
  const words = want.text ?? want.includes;
  if (words !== undefined) out.push(`see ${want.selector} ${text(words)}`);
  return out.length ? out : [`see ${want.selector}`];
};

/** A given test in the same plain lines, so it can be read and used as a start. Null for others. */
export function caseLines(check: Check): string | null {
  if (check.kind === "call" && check.fn === "__req") {
    const [method, url, body] = check.args;
    const wanted = check.expected as { status?: number; body?: JsonValue } | null;
    return [
      `${String(method)} ${String(url)}${body === null || body === undefined ? "" : ` ${text(body)}`}`,
      ...(wanted?.status === undefined ? [] : [`status ${wanted.status}`]),
      ...(wanted?.body === undefined ? [] : [`body = ${text(wanted.body)}`]),
    ].join("\n");
  }
  if (check.kind !== "scenario") return null;
  return [
    ...check.steps.flatMap((step, i): string[] => {
      if ("click" in step) return [`click ${step.click}`];
      if ("submit" in step) return [`submit ${step.submit}`];
      if ("type" in step) return [`type ${step.type} ${text(step.text)}`];
      if ("select" in step) return [`choose ${step.select} ${text(step.value)}`];
      // The first answer comes by itself in a student's case.
      if ("respond" in step) return i === 0 && check.api ? [] : ["answer"];
      return step.expect.flatMap(wantLines);
    }),
    ...check.expect.flatMap(wantLines),
  ].join("\n");
}
