import { brief, type Shown, type Step } from "@witness/mini";

/** A question put before a step: the student says what the line will do, then sees it happen. */
export type Ask = {
  /** The step it's asked before. */
  at: number;
  question: string;
  options: string[];
  right: number;
  /** Said after an answer: why it's so. */
  because: string;
};

const plain = (v: Shown | undefined): v is number | string | boolean =>
  typeof v === "number" || typeof v === "boolean" || (typeof v === "string" && v.length < 16);

/** Numbers near the answer that a slip would give, and never the answer itself. */
function near(right: number, was: Shown | undefined, others: number[]): string[] {
  const out = new Set<string>();
  const add = (n: number) => {
    if (n !== right && Number.isFinite(n)) out.add(brief(Number(n.toPrecision(8))));
  };
  if (typeof was === "number") add(was);
  others.forEach(add);
  add(right + 1);
  add(right - 1);
  add(right * 2);
  add(right + 2);
  return [...out].slice(0, 3);
}

/** The same order every time, without the right answer always being in the same place. */
function place(options: string[], right: string, seed: number) {
  const all = [...options];
  const at = seed % (all.length + 1);
  all.splice(at, 0, right);
  return { options: all, right: at };
}

function askBefore(steps: readonly Step[], i: number, lines: string[]): Ask | null {
  const step = steps[i];
  const before = steps[i - 1];
  if (!step || !before || step.s.length !== before.s.length || step.s.at(-1) !== before.s.at(-1))
    return null;
  const line = (lines[step.l - 1] ?? "").trim();
  if (!line) return null;
  if (step.t !== undefined) {
    if (!/\b(if|while|for|elif)\b/.test(line)) return null;
    const loop = /\b(while|for)\b/.test(line);
    return {
      at: i,
      question: loop ? "Will the loop go round again?" : "Will the lines inside this `if` run?",
      options: ["Yes", "No"],
      right: step.t ? 0 : 1,
      because: step.n,
    };
  }
  const was = new Map(before.v);
  const changed = step.v.filter(
    ([name, v]) => plain(v) && JSON.stringify(was.get(name)) !== JSON.stringify(v),
  );
  const [only] = changed;
  if (changed.length !== 1 || !only) return null;
  const [name, value] = only;
  if (typeof value !== "number") return null;
  const others = before.v.flatMap(([, v]) => (typeof v === "number" ? [v] : []));
  const wrong = near(value, was.get(name), others);
  if (wrong.length < 2) return null;
  return {
    at: i,
    question: `What will \`${name}\` be after this line?`,
    ...place(wrong, brief(value), i),
    because: step.n,
  };
}

/**
 * A few questions for a whole run: never on the first time round, when the student is still
 * watching, and never two close together.
 */
export function questionsFor(steps: readonly Step[], code: string, most = 5): Ask[] {
  const lines = code.split("\n");
  const seen = new Map<number, number>();
  const out: Ask[] = [];
  const gap = Math.max(4, Math.floor(steps.length / (most + 1)));
  let last = 0;
  const kinds = new Map<string, number>();
  for (let i = 0; i < steps.length && out.length < most; i++) {
    const { l } = steps[i] as Step;
    const times = seen.get(l) ?? 0;
    seen.set(l, times + 1);
    if (i < 3 || i - last < gap || (times === 0 && steps.length > 12)) continue;
    const ask = askBefore(steps, i, lines);
    if (!ask) continue;
    const kind = ask.options.length === 2 ? "test" : "value";
    // Values teach more than yes and no: a test is asked at most twice.
    if (kind === "test" && (kinds.get(kind) ?? 0) >= 2) continue;
    kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
    out.push(ask);
    last = i;
  }
  return out;
}
