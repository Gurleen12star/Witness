import { brief, type Shown, type Step } from "./record.js";

/**
 * Says in a sentence what each step did, for the steps that don't say it themselves. It reads only
 * the recorded values and the code's text, so it works the same for every language.
 */
export function narrate(steps: readonly Step[], code: string): Step[] {
  const lines = code.split("\n");
  /** The last step of each open function, by how deep it is. */
  const last: Step[] = [];
  let printed = 0;
  return steps.map((step) => {
    const depth = step.s.length;
    const label = step.s.at(-1);
    const before =
      last[depth] && last[depth]?.s.at(-1) === label && step.n !== `${label ?? ""} starts.`
        ? last[depth]
        : undefined;
    last.length = depth;
    last[depth] = step;
    const out = step.o - printed;
    const from = printed;
    printed = step.o;
    void from;
    if (step.n) return step;
    const line = lines[step.l - 1] ?? "";
    const changes = differences(before?.v ?? [], step.v, objects(step));
    if (step.t !== undefined) return { ...step, n: tested(line, step, changes) };
    const said = changes.slice(0, 3);
    if (changes.length > 3)
      said.push(`${String(changes.length - 3)} more change${changes.length > 4 ? "s" : ""}`);
    if (out > 0) said.push(out === 1 ? "the line on the screen ends" : "it prints on the screen");
    if (said.length > 0) return { ...step, n: `${capital(said.join(", "))}.` };
    if (/^\s*(continue)\b/.test(line)) return { ...step, n: "The loop goes to its next round." };
    if (/^\s*(break)\b/.test(line)) return { ...step, n: "The loop stops here." };
    return { ...step, n: "This line runs. Nothing you can see here changes." };
  });
}
const capital = (s: string) => (s.startsWith("`") ? s : s.charAt(0).toUpperCase() + s.slice(1));

const simple = (v: Shown): boolean =>
  v === null ||
  typeof v !== "object" ||
  ("c" in v && !("k" in v)) ||
  ("k" in v && (v.k === "word" || v.k === "at"));
type Items = { k: string; v: Shown[]; id?: number };
const isItems = (v: Shown): v is Items => v !== null && typeof v === "object" && "v" in v;
const isMap = (v: Shown): v is { k: "map"; e: [Shown, Shown][] } =>
  v !== null && typeof v === "object" && "e" in v;
const isObject = (v: Shown): v is { k: "obj"; c: string; f: [string, Shown][]; id: number } =>
  v !== null && typeof v === "object" && "f" in v;
const isRef = (v: Shown): v is { k: "ref"; id: number } =>
  v !== null && typeof v === "object" && "k" in v && v.k === "ref";
/** Equal, where an object and a mention of the same object count as equal. */
const same = (a: Shown, b: Shown): boolean => {
  if ((isObject(a) || isRef(a)) && (isObject(b) || isRef(b)) && (isRef(a) || isRef(b)))
    return a.id === b.id;
  return JSON.stringify(a) === JSON.stringify(b);
};
/** An object in a few letters: `Node(7)`. */
const short = (v: Shown, all: ReadonlyMap<number, Shown>): string => {
  const o = isRef(v) ? (all.get(v.id) ?? v) : v;
  if (!isObject(o)) return isRef(o) ? "an object" : brief(o);
  const first = o.f.find(([, x]) => simple(x) && x !== null);
  return `${o.c}(${first ? brief(first[1], 16) : ""})`;
};
/** Every object of a step, by its number. */
function objects(step: Step): Map<number, Shown> {
  const all = new Map<number, Shown>();
  const visit = (v: Shown) => {
    if (isObject(v)) {
      all.set(v.id, v);
      for (const [, x] of v.f) visit(x);
    } else if (isItems(v)) v.v.forEach(visit);
    else if (isMap(v))
      for (const [k, x] of v.e) {
        visit(k);
        visit(x);
      }
  };
  for (const [, v] of step.v) visit(v);
  return all;
}

function differences(old: Step["v"], now: Step["v"], all: ReadonlyMap<number, Shown>): string[] {
  const before = new Map(old);
  const out: string[] = [];
  const told = new Set<string>();
  for (const [name, value] of now) {
    if (!before.has(name)) {
      if (value !== null && typeof value === "object" && "w" in value && value.w === "?")
        out.push(`\`${name}\` is made, with no value yet`);
      else
        out.push(
          isObject(value) || isRef(value)
            ? `\`${name}\` points to \`${short(value, all)}\``
            : simple(value)
              ? `\`${name}\` starts at \`${brief(value)}\``
              : `\`${name}\` is made: \`${brief(value)}\``,
        );
      continue;
    }
    const was = before.get(name) as Shown;
    if (same(was, value)) continue;
    for (const line of change(name, was, value, all))
      if (!told.has(line)) {
        told.add(line);
        out.push(line);
      }
  }
  return out;
}

function change(name: string, was: Shown, now: Shown, all: ReadonlyMap<number, Shown>): string[] {
  if (isItems(was) && isItems(now) && was.k === now.k) {
    const a = was.v;
    const b = now.v;
    if (b.length === a.length + 1) {
      const at = b.findIndex((v, i) => !same(v, a[i] as Shown));
      return [`\`${brief(b[at] as Shown)}\` goes into \`${name}\``];
    }
    if (a.length === b.length + 1) {
      const at = a.findIndex((v, i) => i >= b.length || !same(v, b[i] as Shown));
      return [`\`${brief(a[at] as Shown)}\` leaves \`${name}\``];
    }
    if (a.length === b.length) {
      const moved = b.flatMap((v, i) => (same(v, a[i] as Shown) ? [] : [i]));
      if (moved.length === 2) {
        const [i, j] = moved as [number, number];
        if (same(a[i] as Shown, b[j] as Shown) && same(a[j] as Shown, b[i] as Shown))
          return [`\`${name}[${String(i)}]\` and \`${name}[${String(j)}]\` change places`];
      }
      if (moved.length <= 2)
        return moved.flatMap((i) =>
          simple(b[i] as Shown)
            ? [`\`${name}[${String(i)}]\` becomes \`${brief(b[i] as Shown)}\``]
            : change(`${name}[${String(i)}]`, a[i] as Shown, b[i] as Shown, all),
        );
    }
    return [`\`${name}\` is now \`${brief(now)}\``];
  }
  if (isMap(was) && isMap(now)) {
    const old = new Map(was.e.map(([k, v]) => [JSON.stringify(k), v]));
    const fresh = now.e.filter(
      ([k, v]) => !old.has(JSON.stringify(k)) || !same(old.get(JSON.stringify(k)) as Shown, v),
    );
    if (fresh.length > 0 && fresh.length <= 2)
      return fresh.map(
        ([k, v]) =>
          `\`${name}[${brief(k)}]\` ${old.has(JSON.stringify(k)) ? "becomes" : "is set to"} \`${brief(v)}\``,
      );
    const kept = new Set(now.e.map(([k]) => JSON.stringify(k)));
    const gone = was.e.filter(([k]) => !kept.has(JSON.stringify(k)));
    if (gone.length > 0 && gone.length <= 2)
      return gone.map(([k]) => `\`${brief(k)}\` leaves \`${name}\``);
    return [`\`${name}\` is now \`${brief(now)}\``];
  }
  if (isObject(was) && isObject(now) && was.id === now.id) {
    const old = new Map(was.f);
    const said = now.f.flatMap(([key, value]) =>
      !old.has(key)
        ? [
            `\`${name}.${key}\` becomes \`${isObject(value) || isRef(value) ? short(value, all) : brief(value)}\``,
          ]
        : same(old.get(key) as Shown, value)
          ? []
          : change(`${name}.${key}`, old.get(key) as Shown, value, all),
    );
    return said.slice(0, 2);
  }
  if (now !== null && typeof now === "object" && "rows" in now)
    return [`\`${name}\` is now ${brief(now)}`];
  if (isObject(now) || isRef(now)) return [`\`${name}\` now points to \`${short(now, all)}\``];
  if (now === null && !simple(was)) return [`\`${name}\` now points to nothing`];
  return [`\`${name}\` becomes \`${brief(now)}\``];
}

/** `i < n` with its values: "`i < n` is `2 < 5`: true, so the loop goes on." */
function tested(line: string, step: Step, changes: string[]): string {
  const yes = step.t === true;
  const loop = /^\s*(?:\}?\s*)?(for|while|do)\b/.test(line) || /^\s*\}?\s*while\b/.test(line);
  const text = condition(line);
  const first = changes.length > 0 ? `${capital(changes.slice(0, 2).join(", "))}. ` : "";
  const after = loop
    ? yes
      ? "the loop goes on"
      : "the loop ends"
    : yes
      ? "the lines inside run"
      : "they are skipped";
  if (!text)
    return loop && yes && changes.length > 0
      ? `${first}The loop runs with it.`
      : `${first}${yes ? "Yes" : "No"}, so ${after}.`;
  const filled = fill(text, step.v);
  const with_ = filled !== text ? `, that is \`${filled}\`,` : "";
  return `${first}\`${text}\`${with_} is ${yes ? "true" : "false"}, so ${after}.`;
}

function condition(line: string): string | null {
  const python = /^\s*(?:if|elif|while)\s+(.+?):\s*(?:#.*)?$/.exec(line);
  if (python) return python[1] as string;
  const start = /\b(for|if|while)\s*\(/.exec(line);
  if (!start) return null;
  let depth = 0;
  const from = start.index + start[0].length;
  for (let i = from - 1; i < line.length; i++) {
    if (line[i] === "(") depth += 1;
    else if (line[i] === ")" && --depth === 0) {
      const inside = line.slice(from, i);
      if (start[1] !== "for") return inside.trim();
      const parts = inside.split(";");
      return parts.length === 3 && parts[1]?.trim() ? parts[1].trim() : null;
    }
  }
  return null;
}

function fill(text: string, vars: Step["v"]): string {
  const known = new Map(vars);
  const short = (v: Shown | undefined) =>
    v !== undefined &&
    simple(v) &&
    !(v !== null && typeof v === "object" && "w" in v && v.w === "?")
      ? brief(v, 24)
      : null;
  const count = (name: string): string | null => {
    const v = known.get(name);
    if (typeof v === "string") return String(v.length);
    if (v === undefined || v === null || typeof v !== "object") return null;
    if ("more" in v && v.more) return null;
    return isItems(v) ? String(v.v.length) : isMap(v) ? String(v.e.length) : null;
  };
  return text
    .replace(
      /\b([A-Za-z_]\w*)\.(?:size\(\)|length\(\)|length\b(?!\())|\blen\(([A-Za-z_]\w*)\)/g,
      (whole, a?: string, b?: string) => count(a ?? b ?? "") ?? whole,
    )
    .replace(
      /\b([A-Za-z_]\w*)\[([A-Za-z_]\w*|\d+)(?:\s*([+-])\s*(\d+))?\]/g,
      (whole, list: string, index: string, sign?: string, by?: string) => {
        const items = known.get(list);
        const base = /^\d+$/.test(index) ? Number(index) : known.get(index);
        if (typeof base !== "number") {
          if (items !== undefined && isMap(items) && base !== undefined) {
            const found = items.e.find(([k]) => same(k, base));
            return found ? (short(found[1]) ?? whole) : whole;
          }
          return whole;
        }
        const at = base + (sign ? (sign === "+" ? 1 : -1) * Number(by) : 0);
        if (typeof items === "string") return items[at] === undefined ? whole : `'${items[at]}'`;
        return items !== undefined && isItems(items) ? (short(items.v[at]) ?? whole) : whole;
      },
    )
    .replace(
      /(^|[^\w.'"\]>])([A-Za-z_]\w*)(?![\w('"[]|\s*\(|\.|->)/g,
      (whole, lead: string, name: string) => {
        const value = short(known.get(name));
        return value === null || !known.has(name) ? whole : `${lead}${value}`;
      },
    );
}
