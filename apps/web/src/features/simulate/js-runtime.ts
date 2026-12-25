import type { Shown, Step } from "@witness/mini";

/**
 * What runs beside a JavaScript program in the sandboxed frame while its steps are recorded.
 * It's sent there as its own source text, so it must not use anything from outside itself.
 */
export function stepRuntime(most: number) {
  const steps: Step[] = [];
  const stack: { name: string; label: string }[] = [{ name: "main", label: "main" }];
  let printed = "";
  let cut = false;
  let done = 0;
  let quiet = false;
  const ids = new WeakMap<object, number>();
  let nextId = 1;
  const started = performance.now();

  const idOf = (value: object) => {
    const old = ids.get(value);
    if (old) return old;
    ids.set(value, nextId);
    return nextId++;
  };
  const word = (w: string): Shown => ({ k: "word", w });
  const shown = (value: unknown, seen: Set<number>, depth: number): Shown => {
    if (value === undefined) return word("undefined");
    if (value === null || typeof value === "boolean") return value;
    if (typeof value === "number") return Number.isFinite(value) ? value : word(String(value));
    if (typeof value === "string") return value.length > 120 ? `${value.slice(0, 119)}…` : value;
    if (typeof value === "function") return word(`${value.name || "function"}()`);
    if (typeof value !== "object") return word(String(value));
    const id = idOf(value);
    if (seen.has(id) || depth > 6 || seen.size > 80) return { k: "ref", id };
    seen.add(id);
    const each = (list: unknown[]) => list.slice(0, 40).map((x) => shown(x, seen, depth + 1));
    const more = (n: number) => (n > 40 ? { more: n - 40 } : {});
    if (Array.isArray(value))
      return { k: "array", v: each(value as unknown[]), id, ...more(value.length) };
    if (value instanceof Set) return { k: "set", v: each([...value]), id, ...more(value.size) };
    if (value instanceof Map)
      return {
        k: "map",
        e: [...value]
          .slice(0, 40)
          .map(([k, v]) => [shown(k, seen, depth + 1), shown(v, seen, depth + 1)]),
        id,
        ...more(value.size),
      };
    if (value instanceof Error) return word(`${value.name}: ${value.message}`);
    const own = Object.entries(value).slice(0, 40);
    const kind = (value.constructor as { name?: string } | undefined)?.name ?? "Object";
    if (kind === "Object")
      return { k: "map", e: own.map(([k, v]) => [k, shown(v, seen, depth + 1)]), id };
    return {
      k: "obj",
      c: kind,
      f: own.map(([k, v]): [string, Shown] => [k, shown(v, seen, depth + 1)]),
      id,
    };
  };
  const text = (value: unknown): string => {
    if (typeof value === "string") return JSON.stringify(value);
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      const kind = (value.constructor as { name?: string } | undefined)?.name ?? "Object";
      const first = Object.values(value).find((x) => x !== null && typeof x !== "object");
      if (kind !== "Object")
        return first === undefined ? kind : `${kind}(${String(first).slice(0, 12)})`;
    }
    try {
      const s = value !== null && typeof value === "object" ? JSON.stringify(value) : String(value);
      return s.length > 40 ? `${s.slice(0, 39)}…` : s;
    } catch {
      return "{…}";
    }
  };
  type Vars = () => [string, () => unknown][];
  const push = (line: number, vars: Vars | null, note: string, test?: boolean) => {
    done += 1;
    if (done % 500 === 0 && performance.now() - started > 4_000)
      throw new Error(
        "Your code ran for too long, so it was stopped. Is there a loop that never ends?",
      );
    if (quiet) return;
    if (steps.length >= most) {
      cut = true;
      return;
    }
    const seen = new Set<number>();
    const v: [string, Shown][] = [];
    for (const [name, read] of vars?.() ?? []) {
      try {
        const value = read();
        if (typeof value !== "function") v.push([name, shown(value, seen, 0)]);
      } catch {
        // Declared further down: not there yet.
      }
    }
    steps.push({
      l: line,
      v,
      o: printed.length,
      n: note,
      s: stack.map((x) => x.label),
      ...(test === undefined ? {} : { t: test }),
    });
  };

  const show = (value: unknown, depth = 0): string => {
    if (typeof value === "string") return depth === 0 ? value : `'${value}'`;
    if (value === null || typeof value !== "object")
      return typeof value === "function" ? `[Function: ${value.name}]` : String(value);
    if (depth > 2) return Array.isArray(value) ? "[Array]" : "[Object]";
    if (Array.isArray(value))
      return value.length ? `[ ${value.map((x) => show(x, depth + 1)).join(", ")} ]` : "[]";
    if (value instanceof Error) return `${value.name}: ${value.message}`;
    if (value instanceof Map)
      return `Map(${String(value.size)}) { ${[...value].map(([k, v]) => `${show(k, 1)} => ${show(v, 1)}`).join(", ")} }`;
    if (value instanceof Set)
      return `Set(${String(value.size)}) { ${[...value].map((x) => show(x, 1)).join(", ")} }`;
    const fields = Object.entries(value).map(([k, v]) => `${k}: ${show(v, depth + 1)}`);
    return fields.length ? `{ ${fields.join(", ")} }` : "{}";
  };
  for (const level of ["log", "info", "warn", "error", "debug"] as const)
    console[level] = (...values: unknown[]) => {
      if (!quiet) printed += `${values.map((x) => show(x)).join(" ")}\n`;
    };

  return {
    s: (line: number, vars: Vars) => push(line, vars, ""),
    t<T>(line: number, vars: Vars, value: T): T {
      push(line, vars, "", Boolean(value));
      return value;
    },
    r<T>(line: number, vars: Vars, value?: T): T | undefined {
      const name = stack.at(-1)?.name ?? "main";
      push(
        line,
        vars,
        value === undefined ? `${name} ends here.` : `${name} returns ${text(value)}.`,
      );
      return value;
    },
    f(name: string, args: [string, unknown][], line: number, vars: Vars) {
      stack.push({ name, label: `${name}(${args.map(([, v]) => text(v)).join(", ")})` });
      if (stack.length > 2000) throw new RangeError("Maximum call stack size exceeded");
      push(
        line,
        vars,
        args.length
          ? `${name} starts with ${args.map(([k, v]) => `${k} = ${text(v)}`).join(", ")}.`
          : `${name} starts.`,
      );
    },
    e: () => void stack.pop(),
    quiet(on: boolean) {
      quiet = on;
    },
    answer: () => ({ steps, out: printed, cut }),
  };
}
