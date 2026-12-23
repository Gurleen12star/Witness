import type { AssistantChange } from "./sim.js";

/**
 * Putting the assistant's changes into a file, and showing what they do. A change is a few lines;
 * where they go is worked out from the file as it is now, because the student has been typing too.
 */

/** The comment every unfinished file has where the student's work begins. */
export const YOUR_TURN = /^\s*(#|--|\/\/|\{?\/\*)\s*Your turn\b/i;

export type DiffLine = { kind: "same" | "add" | "remove"; text: string };

const trimEnd = (text: string) => text.replace(/\s+$/, "");
const body = (code: string) => trimEnd(code.replace(/^\n+/, "")).split("\n");

/** The lines of one function: from its first line to the next one that isn't inside it. */
function spanOf(lines: string[], name: string): [number, number] {
  const opening = new RegExp(
    `^\\s*(?:(?:export\\s+)?(?:default\\s+)?(?:async\\s+)?(?:def|function)|(?:export\\s+)?const)\\s+${name}\\b`,
  );
  const start = lines.findIndex((line) => opening.test(line));
  if (start < 0) return [0, lines.length];
  const depth = /^\s*/.exec(lines[start] ?? "")?.[0].length ?? 0;
  const stop = lines.findIndex(
    (line, i) => i > start && line.trim() !== "" && (/^\s*/.exec(line)?.[0].length ?? 0) <= depth,
  );
  if (stop < 0) return [start, lines.length];
  // JavaScript closes a function with a line of its own, which still belongs to it.
  return [start, /^\s*[)}\]]/.test(lines[stop] ?? "") ? stop + 1 : stop];
}

/** Whether a line means enough to anchor on: a lone bracket or `else:` is in every file. */
const telling = (line: string) =>
  line.trim().length > 6 && !/^\s*(#|\/\/|return$|else:$)/.test(line);

/**
 * The file with the change in it. Lines it replaces are found first (named by the change, or lines
 * the change repeats); then the "Your turn" comment; then the end of the file.
 */
export function placeChange(
  text: string,
  change: Pick<AssistantChange, "code" | "replaces" | "within">,
): { after: string; how: "replaced" | "started" | "added" | "already" } {
  const lines = text.split("\n");
  const [first, end] = change.within ? spanOf(lines, change.within) : [0, lines.length];
  const added = body(change.code);
  if (added.every((line) => !line.trim() || lines.some((have) => trimEnd(have) === trimEnd(line))))
    return { after: text, how: "already" };
  const wanted = new Set(
    (change.replaces ?? added.filter(telling)).map((line) => line.trim()).filter(Boolean),
  );
  const hits = lines.flatMap((line, i) =>
    i >= first && i < end && wanted.has(line.trim()) ? [i] : [],
  );
  const from = hits[0];
  const to = hits.at(-1);
  // Lines that match far apart aren't one block; replacing everything between would eat work.
  if (from !== undefined && to !== undefined && to - from <= added.length + wanted.size + 4)
    return {
      after: [...lines.slice(0, from), ...added, ...lines.slice(to + 1)].join("\n"),
      how: "replaced",
    };
  const marker = lines.findIndex((line, i) => i >= first && i < end && YOUR_TURN.test(line));
  if (marker >= 0) {
    let after = marker + 1;
    while (after < lines.length && /^\s*(#|\/\/)/.test(lines[after] ?? "")) after++;
    return {
      after: [...lines.slice(0, marker), ...added, ...lines.slice(after)].join("\n"),
      how: "started",
    };
  }
  return { after: `${trimEnd(text)}\n${added.join("\n")}\n`, how: "added" };
}

/** What changed between two versions of a file, line by line (longest common run of lines). */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.split("\n");
  const b = after.split("\n");
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const mid = middle(a.slice(start, endA), b.slice(start, endB));
  const same = (lines: string[]): DiffLine[] => lines.map((text) => ({ kind: "same", text }));
  return [...same(a.slice(0, start)), ...mid, ...same(a.slice(endA))];
}

function middle(a: string[], b: string[]): DiffLine[] {
  const remove = (lines: string[]): DiffLine[] => lines.map((text) => ({ kind: "remove", text }));
  const add = (lines: string[]): DiffLine[] => lines.map((text) => ({ kind: "add", text }));
  // A rewrite too large to compare quickly is shown as everything out, everything in.
  if (a.length * b.length > 400_000) return [...remove(a), ...add(b)];
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  const at = (i: number, j: number) => table[i * width + j] ?? 0;
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      table[i * width + j] =
        a[i] === b[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push({ kind: "same", text: a[i] ?? "" });
      i++;
      j++;
    } else if (at(i + 1, j) >= at(i, j + 1)) out.push({ kind: "remove", text: a[i++] ?? "" });
    else out.push({ kind: "add", text: b[j++] ?? "" });
  }
  return [...out, ...remove(a.slice(i)), ...add(b.slice(j))];
}

/** The changed lines with a little around them, for a small preview. Null marks a gap. */
export function diffHunks(lines: DiffLine[], around = 3): (DiffLine | null)[] {
  const keep = new Set<number>();
  lines.forEach((line, i) => {
    if (line.kind === "same") return;
    for (let k = Math.max(0, i - around); k <= Math.min(lines.length - 1, i + around); k++)
      keep.add(k);
  });
  const out: (DiffLine | null)[] = [];
  let last = -1;
  for (const i of [...keep].sort((x, y) => x - y)) {
    if (i > last + 1) out.push(null);
    const line = lines[i];
    if (line) out.push(line);
    last = i;
  }
  if (last >= 0 && last < lines.length - 1) out.push(null);
  return out;
}
