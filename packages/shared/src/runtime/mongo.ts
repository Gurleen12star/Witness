/* eslint-disable @typescript-eslint/no-explicit-any */
declare const console: { log(...values: unknown[]): void };

/**
 * A small MongoDB for the course, in memory: the `db` of mongosh with `find`, `insertMany`,
 * `updateOne`, `aggregate` and the rest, so a student's queries run for real in the browser and on
 * the server alike. Like the Express and Node runtimes it is written as a function (so it's
 * type-checked) and sent as its own source text; it must not use anything from outside itself and
 * must not use `eval` or `new Function`, which the sandboxes forbid.
 *
 * It covers what the course teaches (queries with their operators, projection, sort, skip and
 * limit, updates with the update operators and upserts, deletes, unique indexes and the usual
 * aggregation stages), and says so plainly when a student reaches past it.
 */
function mongoRuntime() {
  const g = globalThis as any;

  /* ------------------------------------------------------------------------- ObjectId */

  let serial = 0;
  class ObjectId {
    hex: string;
    constructor(value?: unknown) {
      if (value instanceof ObjectId) this.hex = value.hex;
      else if (typeof value === "string") {
        if (!/^[0-9a-f]{24}$/i.test(value))
          throw new Error(
            "BSONError: input must be a 24 character hex string, 12 byte Uint8Array, or an integer",
          );
        this.hex = value.toLowerCase();
      } else {
        serial += 1;
        // Deterministic, so what a student sees is the same on every run: a fixed time part, then a counter.
        this.hex = "65a0c0de0000000000" + (serial + 0x100000).toString(16).padStart(6, "0");
      }
    }
    toString() {
      return this.hex;
    }
    toHexString() {
      return this.hex;
    }
    toJSON() {
      return this.hex;
    }
    equals(other: unknown) {
      return other instanceof ObjectId && other.hex === this.hex;
    }
    getTimestamp() {
      return new Date(0x65a0c0de * 1000);
    }
  }
  g.ObjectId = ObjectId;

  /* -------------------------------------------------------------------------- Values */

  const isObject = (value: unknown): value is Record<string, any> =>
    value !== null && typeof value === "object" && !Array.isArray(value);
  const isPlain = (value: unknown): value is Record<string, any> =>
    isObject(value) &&
    !(value instanceof Date) &&
    !(value instanceof ObjectId) &&
    !(value instanceof RegExp);

  const clone = (value: any): any => {
    if (Array.isArray(value)) return value.map(clone);
    if (value instanceof Date) return new Date(value.getTime());
    if (value instanceof ObjectId || value instanceof RegExp) return value;
    if (isObject(value)) {
      const out: Record<string, any> = {};
      for (const key of Object.keys(value)) out[key] = clone(value[key]);
      return out;
    }
    return value;
  };

  /** BSON's order between kinds of value, for sorting and for comparing. */
  const rank = (value: any): number => {
    if (value === undefined || value === null) return 1;
    if (typeof value === "number") return 2;
    if (typeof value === "string") return 3;
    if (Array.isArray(value)) return 5;
    if (value instanceof ObjectId) return 7;
    if (typeof value === "boolean") return 8;
    if (value instanceof Date) return 9;
    if (value instanceof RegExp) return 11;
    return 4;
  };

  const compare = (a: any, b: any): number => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra < rb ? -1 : 1;
    if (ra === 1) return 0;
    if (ra === 2) return a < b ? -1 : a > b ? 1 : 0;
    if (ra === 3) return a < b ? -1 : a > b ? 1 : 0;
    if (ra === 7) return a.hex < b.hex ? -1 : a.hex > b.hex ? 1 : 0;
    if (ra === 8) return a === b ? 0 : a ? 1 : -1;
    if (ra === 9) return a.getTime() - b.getTime();
    if (ra === 5) {
      for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
        const c = compare(a[i], b[i]);
        if (c !== 0) return c;
      }
      return a.length - b.length;
    }
    if (ra === 4) {
      const ka = Object.keys(a);
      const kb = Object.keys(b);
      for (let i = 0; i < Math.min(ka.length, kb.length); i += 1) {
        if (ka[i] !== kb[i]) return (ka[i] as string) < (kb[i] as string) ? -1 : 1;
        const c = compare(a[ka[i] as string], b[kb[i] as string]);
        if (c !== 0) return c;
      }
      return ka.length - kb.length;
    }
    return 0;
  };

  const equal = (a: any, b: any): boolean => compare(a, b) === 0 && rank(a) === rank(b);

  const show = (value: any): string => {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  };

  /* ------------------------------------------------------------------------- Paths */

  /** Every value a dotted path reaches in a document, looking through arrays on the way. */
  const reach = (doc: any, path: string): any[] => {
    const parts = path.split(".");
    let found: any[] = [doc];
    for (let index = 0; index < parts.length; index += 1) {
      const part = parts[index] as string;
      const next: any[] = [];
      for (const item of found) {
        if (Array.isArray(item)) {
          if (/^\d+$/.test(part)) {
            if (item[Number(part)] !== undefined) next.push(item[Number(part)]);
          } else {
            for (const inner of item) {
              if (isObject(inner) && part in inner) next.push(inner[part]);
            }
          }
        } else if (isObject(item) && part in item) {
          next.push(item[part]);
        }
      }
      found = next;
    }
    return found;
  };

  const getPath = (doc: any, path: string): any => {
    const values = reach(doc, path);
    return values.length === 0 ? undefined : values[0];
  };

  const setPath = (doc: any, path: string, value: any) => {
    const parts = path.split(".");
    let at = doc;
    for (let index = 0; index < parts.length - 1; index += 1) {
      const part = parts[index] as string;
      if (Array.isArray(at) && /^\d+$/.test(part)) {
        const slot = Number(part);
        if (at[slot] === undefined || at[slot] === null) at[slot] = {};
        at = at[slot];
      } else {
        if (!isObject(at[part])) {
          if (at[part] !== undefined && at[part] !== null && !Array.isArray(at[part]))
            throw new Error(
              `Cannot create field '${parts[index + 1]}' in element {${part}: ${show(at[part])}}`,
            );
          if (at[part] === undefined || at[part] === null) at[part] = {};
        }
        at = at[part];
      }
    }
    const last = parts[parts.length - 1] as string;
    if (Array.isArray(at) && /^\d+$/.test(last)) {
      while (at.length < Number(last)) at.push(null);
      at[Number(last)] = value;
    } else at[last] = value;
  };

  const unsetPath = (doc: any, path: string) => {
    const parts = path.split(".");
    let at = doc;
    for (let index = 0; index < parts.length - 1; index += 1) {
      at = at === undefined || at === null ? undefined : at[parts[index] as string];
    }
    if (at === undefined || at === null) return;
    const last = parts[parts.length - 1] as string;
    if (Array.isArray(at) && /^\d+$/.test(last)) at[Number(last)] = null;
    else delete at[last];
  };

  /* ------------------------------------------------------------------------ Queries */

  const typeName = (value: any): string => {
    if (value === null) return "null";
    if (typeof value === "number") return Number.isInteger(value) ? "int" : "double";
    if (typeof value === "string") return "string";
    if (typeof value === "boolean") return "bool";
    if (Array.isArray(value)) return "array";
    if (value instanceof Date) return "date";
    if (value instanceof ObjectId) return "objectId";
    if (value instanceof RegExp) return "regex";
    return "object";
  };

  /** Whether one value satisfies `{ $op: argument }` style conditions. */
  const comparable = (a: any, b: any) => rank(a) === rank(b) && a !== undefined && a !== null;

  const matchesValue = (values: any[], condition: any): boolean => {
    if (condition instanceof RegExp) {
      return values.some(
        (value) =>
          (typeof value === "string" && condition.test(value)) ||
          (Array.isArray(value) &&
            value.some((item) => typeof item === "string" && condition.test(item))),
      );
    }
    const operators =
      isPlain(condition) &&
      Object.keys(condition).length > 0 &&
      Object.keys(condition).every((key) => key.charAt(0) === "$");
    if (!operators) {
      // Plain equality: the field equals it, or an array field holds it.
      if (values.length === 0) return condition === null || condition === undefined;
      return values.some(
        (value) =>
          equal(value, condition) ||
          (Array.isArray(value) && value.some((item) => equal(item, condition))),
      );
    }
    for (const op of Object.keys(condition)) {
      const arg = condition[op];
      if (op === "$options") continue;
      if (op === "$exists") {
        if (values.length > 0 !== Boolean(arg)) return false;
        continue;
      }
      if (op === "$regex") {
        const re =
          arg instanceof RegExp ? arg : new RegExp(String(arg), String(condition.$options ?? ""));
        if (!matchesValue(values, re)) return false;
        continue;
      }
      if (op === "$not") {
        if (matchesValue(values, arg)) return false;
        continue;
      }
      if (op === "$elemMatch") {
        const ok = values.some(
          (value) =>
            Array.isArray(value) &&
            value.some((item) =>
              isPlain(arg) &&
              Object.keys(arg).some(
                (key) => key.charAt(0) !== "$" || key === "$and" || key === "$or",
              )
                ? matchDoc(item, arg)
                : matchesValue([item], arg),
            ),
        );
        if (!ok) return false;
        continue;
      }
      if (op === "$size") {
        if (!values.some((value) => Array.isArray(value) && value.length === arg)) return false;
        continue;
      }
      if (op === "$all") {
        const wanted: any[] = Array.isArray(arg) ? arg : [arg];
        const ok = wanted.every((want) => matchesValue(values, want));
        if (!ok) return false;
        continue;
      }
      if (op === "$type") {
        const names: any[] = Array.isArray(arg) ? arg : [arg];
        const ok = values.some(
          (value) =>
            names.includes(typeName(value)) ||
            (names.includes("number") && typeof value === "number"),
        );
        if (!ok) return false;
        continue;
      }
      if (op === "$mod") {
        if (!values.some((value) => typeof value === "number" && value % arg[0] === arg[1]))
          return false;
        continue;
      }
      if (op === "$eq") {
        if (!matchesValue(values, arg)) return false;
        continue;
      }
      if (op === "$ne") {
        if (matchesValue(values, arg)) return false;
        continue;
      }
      if (op === "$in" || op === "$nin") {
        if (!Array.isArray(arg)) throw new Error(`${op} needs an array`);
        const hit = arg.some((want: any) => matchesValue(values, want));
        if (op === "$in" ? !hit : hit) return false;
        continue;
      }
      if (op === "$gt" || op === "$gte" || op === "$lt" || op === "$lte") {
        const candidates = values.flatMap((value) =>
          Array.isArray(value) ? [value, ...value] : [value],
        );
        const ok = candidates.some((value) => {
          if (!comparable(value, arg)) return false;
          const c = compare(value, arg);
          return op === "$gt" ? c > 0 : op === "$gte" ? c >= 0 : op === "$lt" ? c < 0 : c <= 0;
        });
        if (!ok) return false;
        continue;
      }
      throw new Error(`unknown operator: ${op}`);
    }
    return true;
  };

  const matchDoc = (doc: any, filter: any): boolean => {
    if (!isObject(filter)) throw new Error("filter must be an object");
    for (const key of Object.keys(filter)) {
      const condition = filter[key];
      if (key === "$and" || key === "$or" || key === "$nor") {
        if (!Array.isArray(condition) || condition.length === 0)
          throw new Error(`${key} must be a nonempty array`);
        const results = condition.map((part: any) => matchDoc(doc, part));
        if (key === "$and" && !results.every(Boolean)) return false;
        if (key === "$or" && !results.some(Boolean)) return false;
        if (key === "$nor" && results.some(Boolean)) return false;
        continue;
      }
      if (key === "$expr") {
        if (!evaluate(condition, doc)) return false;
        continue;
      }
      if (key.charAt(0) === "$") throw new Error(`unknown top level operator: ${key}`);
      if (!matchesValue(reach(doc, key), condition)) return false;
    }
    return true;
  };

  /* ---------------------------------------------------------------- Expressions ($ in aggregate) */

  /** `$a.b` in an expression: through a list of documents it gives the list of every `b`. */
  const exprPath = (doc: any, path: string): any => {
    if (!path.includes(".")) return getPath(doc, path);
    const parts = path.split(".");
    let at = doc;
    for (let index = 0; index < parts.length; index += 1) {
      const part = parts[index] as string;
      if (Array.isArray(at) && !/^\d+$/.test(part)) {
        const rest = parts.slice(index).join(".");
        const found: any[] = [];
        for (const item of at) {
          const value = isObject(item) ? exprPath(item, rest) : undefined;
          if (value !== undefined) found.push(value);
        }
        return found;
      }
      if (at === null || typeof at !== "object") return undefined;
      at = at[part];
      if (at === undefined) return undefined;
    }
    return at;
  };

  const numeric = (value: any) => (value === null || value === undefined ? null : Number(value));

  const evaluate = (expr: any, doc: any): any => {
    if (typeof expr === "string") {
      if (expr.startsWith("$$")) return expr === "$$ROOT" || expr === "$$CURRENT" ? doc : undefined;
      if (expr.charAt(0) === "$") return exprPath(doc, expr.slice(1));
      return expr;
    }
    if (Array.isArray(expr)) return expr.map((item) => evaluate(item, doc));
    if (!isPlain(expr)) return expr;
    const keys = Object.keys(expr);
    const first = keys[0];
    if (keys.length === 1 && first !== undefined && first.charAt(0) === "$") {
      const arg = expr[first];
      const list = () =>
        Array.isArray(arg) ? arg.map((item: any) => evaluate(item, doc)) : [evaluate(arg, doc)];
      switch (first) {
        case "$literal":
          return arg;
        case "$add": {
          const values = list();
          if (values.some((v: any) => v === null || v === undefined)) return null;
          if (values.some((v: any) => v instanceof Date))
            return new Date(
              values.reduce(
                (sum: number, v: any) => sum + (v instanceof Date ? v.getTime() : v),
                0,
              ),
            );
          return values.reduce((sum: number, v: any) => sum + v, 0);
        }
        case "$subtract": {
          const [a, b] = list();
          if (a === null || a === undefined || b === null || b === undefined) return null;
          return a instanceof Date && b instanceof Date ? a.getTime() - b.getTime() : a - b;
        }
        case "$multiply": {
          const values = list();
          if (values.some((v: any) => v === null || v === undefined)) return null;
          return values.reduce((p: number, v: any) => p * v, 1);
        }
        case "$divide": {
          const [a, b] = list();
          if (a === null || a === undefined || b === null || b === undefined) return null;
          if (b === 0) throw new Error("can't $divide by zero");
          return a / b;
        }
        case "$mod": {
          const [a, b] = list();
          return a % b;
        }
        case "$abs":
          return numeric(list()[0]) === null ? null : Math.abs(list()[0]);
        case "$floor":
          return numeric(list()[0]) === null ? null : Math.floor(list()[0]);
        case "$ceil":
          return numeric(list()[0]) === null ? null : Math.ceil(list()[0]);
        case "$round": {
          const [value, place] = list();
          if (value === null || value === undefined) return null;
          const scale = Math.pow(10, place ?? 0);
          const scaled = value * scale;
          const down = Math.floor(scaled);
          const diff = scaled - down;
          // Rounds half to even, as MongoDB does.
          const rounded =
            diff > 0.5 ? down + 1 : diff < 0.5 ? down : down % 2 === 0 ? down : down + 1;
          return rounded / scale;
        }
        case "$concat": {
          const values = list();
          if (values.some((v: any) => v === null || v === undefined)) return null;
          return values.join("");
        }
        case "$toUpper":
          return String(list()[0] ?? "").toUpperCase();
        case "$toLower":
          return String(list()[0] ?? "").toLowerCase();
        case "$strLenCP":
          return String(list()[0] ?? "").length;
        case "$substrCP": {
          const [s, start, len] = list();
          return String(s ?? "").substr(start, len);
        }
        case "$size": {
          const value = list()[0];
          if (!Array.isArray(value)) throw new Error("The argument to $size must be an array");
          return value.length;
        }
        case "$arrayElemAt": {
          const [array, at] = list();
          if (!Array.isArray(array)) return null;
          return array[at < 0 ? array.length + at : at];
        }
        case "$sum": {
          const value = Array.isArray(arg) ? list() : evaluate(arg, doc);
          return Array.isArray(value)
            ? value.reduce((s: number, v: any) => s + (typeof v === "number" ? v : 0), 0)
            : typeof value === "number"
              ? value
              : 0;
        }
        case "$avg": {
          const value = Array.isArray(arg) ? list() : evaluate(arg, doc);
          const nums = (Array.isArray(value) ? value : [value]).filter(
            (v: any) => typeof v === "number",
          );
          return nums.length ? nums.reduce((s: number, v: number) => s + v, 0) / nums.length : null;
        }
        case "$max":
        case "$min": {
          const value = Array.isArray(arg) ? list() : evaluate(arg, doc);
          const items = (Array.isArray(value) ? value : [value]).filter(
            (v: any) => v !== null && v !== undefined,
          );
          if (!items.length) return null;
          return items.reduce((best: any, v: any) =>
            (first === "$max" ? compare(v, best) > 0 : compare(v, best) < 0) ? v : best,
          );
        }
        case "$eq":
          return equal(list()[0], list()[1]);
        case "$ne":
          return !equal(list()[0], list()[1]);
        case "$gt":
        case "$gte":
        case "$lt":
        case "$lte": {
          const [a, b] = list();
          const c = compare(a, b);
          return first === "$gt"
            ? c > 0
            : first === "$gte"
              ? c >= 0
              : first === "$lt"
                ? c < 0
                : c <= 0;
        }
        case "$and":
          return list().every(Boolean);
        case "$or":
          return list().some(Boolean);
        case "$not":
          return !list()[0];
        case "$in": {
          const [value, array] = list();
          return Array.isArray(array) && array.some((item: any) => equal(item, value));
        }
        case "$ifNull": {
          const values = list();
          for (let i = 0; i < values.length - 1; i += 1)
            if (values[i] !== null && values[i] !== undefined) return values[i];
          return values[values.length - 1];
        }
        case "$cond": {
          const [test, yes, no] = Array.isArray(arg) ? arg : [arg.if, arg.then, arg.else];
          return evaluate(test, doc) ? evaluate(yes, doc) : evaluate(no, doc);
        }
        case "$year":
        case "$month":
        case "$dayOfMonth":
        case "$dayOfWeek": {
          const date = list()[0];
          if (!(date instanceof Date)) return null;
          if (first === "$year") return date.getUTCFullYear();
          if (first === "$month") return date.getUTCMonth() + 1;
          if (first === "$dayOfMonth") return date.getUTCDate();
          return date.getUTCDay() + 1;
        }
        case "$toString": {
          const value = list()[0];
          return value === null || value === undefined
            ? null
            : value instanceof Date
              ? value.toISOString()
              : String(value);
        }
        case "$toInt":
        case "$toDouble": {
          const value = list()[0];
          return value === null || value === undefined
            ? null
            : first === "$toInt"
              ? Math.trunc(Number(value))
              : Number(value);
        }
        case "$isArray":
          return Array.isArray(list()[0]);
        case "$concatArrays":
          return list().reduce((all: any[], v: any) => all.concat(v ?? []), []);
        default:
          throw new Error(`Unrecognized expression '${first}'`);
      }
    }
    const out: Record<string, any> = {};
    for (const key of keys) out[key] = evaluate(expr[key], doc);
    return out;
  };

  /* ------------------------------------------------------------------- Projection, sort */

  const project = (doc: any, spec: any): any => {
    if (!spec || Object.keys(spec).length === 0) return doc;
    const keys = Object.keys(spec);
    const includes = keys.filter(
      (key) =>
        key !== "_id" &&
        (spec[key] === 1 ||
          spec[key] === true ||
          isObject(spec[key]) ||
          typeof spec[key] === "string"),
    );
    const excludes = keys.filter(
      (key) => key !== "_id" && (spec[key] === 0 || spec[key] === false),
    );
    if (includes.length > 0 && excludes.length > 0)
      throw new Error("Cannot do exclusion on field " + excludes[0] + " in inclusion projection");
    const keepId = !(spec._id === 0 || spec._id === false);
    if (includes.length === 0 && (excludes.length > 0 || !keepId)) {
      const out = clone(doc);
      for (const key of excludes) unsetPath(out, key);
      if (!keepId) delete out._id;
      return out;
    }
    const out: Record<string, any> = {};
    if (keepId && doc._id !== undefined) out._id = doc._id;
    for (const key of includes) {
      if (isObject(spec[key]) || typeof spec[key] === "string") {
        out[key] = evaluate(spec[key], doc);
        continue;
      }
      const values = reach(doc, key);
      if (values.length) setPath(out, key, clone(values[0]));
    }
    return out;
  };

  const sortDocs = (docs: any[], spec: any): any[] => {
    const keys = Object.keys(spec);
    if (keys.length === 0) return docs;
    for (const key of keys) {
      if (spec[key] !== 1 && spec[key] !== -1) throw new Error("bad sort specification");
    }
    return docs
      .map((doc, at) => ({ doc, at }))
      .sort((a, b) => {
        for (const key of keys) {
          const direction = spec[key] as number;
          const av = getPath(a.doc, key);
          const bv = getPath(b.doc, key);
          const c = compare(av === undefined ? null : av, bv === undefined ? null : bv);
          if (c !== 0) return c * direction;
        }
        return a.at - b.at;
      })
      .map((entry) => entry.doc);
  };

  /* --------------------------------------------------------------------- Updates */

  const applyUpdate = (doc: any, update: any, inserting: boolean) => {
    const keys = Object.keys(update);
    if (keys.length === 0 || keys.some((key) => key.charAt(0) !== "$"))
      throw new Error("Update document requires atomic operators");
    for (const op of keys) {
      const spec = update[op];
      if (!isObject(spec))
        throw new Error(`Modifiers operate on fields but we found type ${typeName(spec)} instead.`);
      for (const path of Object.keys(spec)) {
        const value = spec[path];
        if (path === "_id" && op !== "$setOnInsert") {
          if (!inserting && !equal(getPath(doc, "_id"), value))
            throw new Error(
              "Performing an update on the path '_id' would modify the immutable field '_id'",
            );
        }
        if (path.indexOf("$") >= 0)
          throw new Error(
            "The positional operator isn't supported here. Use an array filter in a query instead.",
          );
        const current = getPath(doc, path);
        switch (op) {
          case "$set":
            setPath(doc, path, clone(value));
            break;
          case "$setOnInsert":
            if (inserting) setPath(doc, path, clone(value));
            break;
          case "$unset":
            unsetPath(doc, path);
            break;
          case "$inc":
          case "$mul": {
            if (typeof value !== "number")
              throw new Error(
                `Cannot apply ${op} to a value of non-numeric type. {_id: ${show(doc._id)}} has the field '${path}' of non-numeric type ${typeName(value)}`,
              );
            if (current !== undefined && typeof current !== "number")
              throw new Error(
                `Cannot apply ${op} to a value of non-numeric type. {_id: ${show(doc._id)}} has the field '${path}' of non-numeric type ${typeName(current)}`,
              );
            setPath(doc, path, op === "$inc" ? (current ?? 0) + value : (current ?? 0) * value);
            break;
          }
          case "$min":
            if (current === undefined || compare(value, current) < 0)
              setPath(doc, path, clone(value));
            break;
          case "$max":
            if (current === undefined || compare(value, current) > 0)
              setPath(doc, path, clone(value));
            break;
          case "$rename":
            if (current !== undefined) {
              unsetPath(doc, path);
              setPath(doc, String(value), current);
            }
            break;
          case "$currentDate":
            setPath(doc, path, new Date(0x65a0c0de * 1000));
            break;
          case "$push":
          case "$addToSet": {
            if (current !== undefined && !Array.isArray(current))
              throw new Error(
                `The field '${path}' must be an array but is of type ${typeName(current)} in document {_id: ${show(doc._id)}}`,
              );
            const array: any[] = current === undefined ? [] : current;
            const each = isPlain(value) && Array.isArray(value.$each) ? value.$each : [value];
            for (const item of each) {
              if (op === "$push") {
                if (isPlain(value) && typeof value.$position === "number")
                  array.splice(value.$position, 0, clone(item));
                else array.push(clone(item));
              } else if (!array.some((existing) => equal(existing, item))) array.push(clone(item));
            }
            if (isPlain(value) && typeof value.$slice === "number") {
              const keep = value.$slice;
              const cut = keep >= 0 ? array.slice(0, keep) : array.slice(keep);
              array.length = 0;
              for (const item of cut) array.push(item);
            }
            if (isPlain(value) && isObject(value.$sort)) {
              const sorted = sortDocs(array.slice(), value.$sort);
              array.length = 0;
              for (const item of sorted) array.push(item);
            } else if (isPlain(value) && (value.$sort === 1 || value.$sort === -1)) {
              array.sort((a, b) => compare(a, b) * value.$sort);
            }
            if (current === undefined) setPath(doc, path, array);
            break;
          }
          case "$pull": {
            if (!Array.isArray(current)) break;
            const keep = current.filter((item: any) =>
              isPlain(value) &&
              Object.keys(value).some((key) => key.charAt(0) !== "$") &&
              isPlain(item)
                ? !matchDoc(item, value)
                : !matchesValue([item], value),
            );
            current.length = 0;
            for (const item of keep) current.push(item);
            break;
          }
          case "$pullAll": {
            if (!Array.isArray(current)) break;
            const keep = current.filter(
              (item: any) => !value.some((gone: any) => equal(item, gone)),
            );
            current.length = 0;
            for (const item of keep) current.push(item);
            break;
          }
          case "$pop":
            if (Array.isArray(current)) {
              if (value === 1) current.pop();
              else current.shift();
            }
            break;
          default:
            throw new Error(
              `Unknown modifier: ${op}. Expected a valid update modifier or pipeline-style update specified as an array`,
            );
        }
      }
    }
  };

  /* ------------------------------------------------------------------- Aggregation */

  const groupKey = (expr: any, doc: any) => (expr === null ? null : evaluate(expr, doc));

  const accumulate = (docs: any[], spec: any): any => {
    const [op] = Object.keys(spec);
    if (op === undefined) throw new Error("accumulator needs an operator");
    const arg = spec[op];
    const values = () => docs.map((doc) => evaluate(arg, doc));
    switch (op) {
      case "$sum":
        return values().reduce((sum: number, v: any) => sum + (typeof v === "number" ? v : 0), 0);
      case "$avg": {
        const nums = values().filter((v: any) => typeof v === "number");
        return nums.length ? nums.reduce((s: number, v: number) => s + v, 0) / nums.length : null;
      }
      case "$min":
      case "$max": {
        const items = values().filter((v: any) => v !== null && v !== undefined);
        if (!items.length) return null;
        return items.reduce((best: any, v: any) =>
          (op === "$max" ? compare(v, best) > 0 : compare(v, best) < 0) ? v : best,
        );
      }
      case "$push":
        return values().map(clone);
      case "$addToSet": {
        const out: any[] = [];
        for (const v of values())
          if (!out.some((existing) => equal(existing, v))) out.push(clone(v));
        return out;
      }
      case "$first":
        return docs.length ? (evaluate(arg, docs[0]) ?? null) : null;
      case "$last":
        return docs.length ? (evaluate(arg, docs[docs.length - 1]) ?? null) : null;
      case "$count":
        return docs.length;
      default:
        throw new Error(`Unknown group operator '${op}'`);
    }
  };

  const runPipeline = (input: any[], pipeline: any[], lookup: (name: string) => any[]): any[] => {
    if (!Array.isArray(pipeline)) throw new Error("aggregate needs an array of stages");
    let docs = input.map(clone);
    for (const stage of pipeline) {
      const keys = Object.keys(stage);
      if (keys.length !== 1)
        throw new Error("A pipeline stage specification object must contain exactly one field.");
      const name = keys[0] as string;
      const arg = stage[name];
      switch (name) {
        case "$match":
          docs = docs.filter((doc) => matchDoc(doc, arg));
          break;
        case "$sort":
          docs = sortDocs(docs, arg);
          break;
        case "$limit":
          docs = docs.slice(0, arg);
          break;
        case "$skip":
          docs = docs.slice(arg);
          break;
        case "$count":
          docs = [{ [arg]: docs.length }];
          break;
        case "$project":
          docs = docs.map((doc) => project(doc, arg));
          break;
        case "$addFields":
        case "$set":
          docs = docs.map((doc) => {
            const out = clone(doc);
            for (const key of Object.keys(arg)) setPath(out, key, evaluate(arg[key], doc));
            return out;
          });
          break;
        case "$unset":
          docs = docs.map((doc) => {
            const out = clone(doc);
            for (const key of Array.isArray(arg) ? arg : [arg]) unsetPath(out, key);
            return out;
          });
          break;
        case "$unwind": {
          const path = String(isObject(arg) ? arg.path : arg).replace(/^\$/, "");
          const keepEmpty = isObject(arg) && arg.preserveNullAndEmptyArrays === true;
          const out: any[] = [];
          for (const doc of docs) {
            const value = getPath(doc, path);
            if (Array.isArray(value) && value.length > 0) {
              for (const item of value) {
                const copy = clone(doc);
                setPath(copy, path, clone(item));
                out.push(copy);
              }
            } else if (value !== undefined && value !== null && !Array.isArray(value))
              out.push(doc);
            else if (keepEmpty) out.push(doc);
          }
          docs = out;
          break;
        }
        case "$group": {
          if (!("_id" in arg)) throw new Error("a group specification must include an _id");
          const groups: { key: any; docs: any[] }[] = [];
          for (const doc of docs) {
            const key = groupKey(arg._id, doc);
            const found = groups.find((entry) => equal(entry.key, key));
            if (found) found.docs.push(doc);
            else groups.push({ key, docs: [doc] });
          }
          docs = groups.map((entry) => {
            const out: Record<string, any> = { _id: entry.key === undefined ? null : entry.key };
            for (const field of Object.keys(arg)) {
              if (field !== "_id") out[field] = accumulate(entry.docs, arg[field]);
            }
            return out;
          });
          break;
        }
        case "$sortByCount": {
          const counts: { key: any; count: number }[] = [];
          for (const doc of docs) {
            const key = evaluate(arg, doc);
            const found = counts.find((entry) => equal(entry.key, key));
            if (found) found.count += 1;
            else counts.push({ key, count: 1 });
          }
          docs = sortDocs(
            counts.map((entry) => ({ _id: entry.key, count: entry.count })),
            { count: -1 },
          );
          break;
        }
        case "$lookup": {
          const other = lookup(arg.from);
          docs = docs.map((doc) => {
            const out = clone(doc);
            const local = reach(doc, arg.localField);
            const wanted = local.flatMap((value: any) => (Array.isArray(value) ? value : [value]));
            out[arg.as] = other
              .filter((candidate) => {
                const have = reach(candidate, arg.foreignField);
                const flat = have.flatMap((value: any) => (Array.isArray(value) ? value : [value]));
                return flat.some((a: any) => wanted.some((b: any) => equal(a, b)));
              })
              .map(clone);
            return out;
          });
          break;
        }
        case "$replaceRoot":
          docs = docs.map((doc) => evaluate(arg.newRoot, doc));
          break;
        default:
          throw new Error(`Unrecognized pipeline stage name: '${name}'`);
      }
    }
    return docs;
  };

  /* -------------------------------------------------------------------- Collections */

  const databases: Record<string, Collection> = {};

  class Cursor {
    private source: () => any[];
    private sorting: any = {};
    private skipped = 0;
    private limited: number | null = null;
    private projection: any = null;
    private position = 0;
    private rows: any[] | null = null;
    constructor(source: () => any[], projection?: any) {
      this.source = source;
      this.projection = projection ?? null;
    }
    sort(spec: any) {
      this.sorting = spec;
      return this;
    }
    skip(n: number) {
      this.skipped = n;
      return this;
    }
    limit(n: number) {
      this.limited = n;
      return this;
    }
    project(spec: any) {
      this.projection = spec;
      return this;
    }
    private load() {
      if (this.rows) return this.rows;
      let docs = sortDocs(this.source(), this.sorting);
      docs = docs.slice(this.skipped);
      if (this.limited !== null && this.limited > 0) docs = docs.slice(0, this.limited);
      this.rows = docs.map((doc) => clone(this.projection ? project(doc, this.projection) : doc));
      return this.rows;
    }
    toArray() {
      return this.load().slice();
    }
    count() {
      return this.load().length;
    }
    forEach(fn: (doc: any) => void) {
      this.load().forEach((doc) => fn(doc));
    }
    map(fn: (doc: any) => any) {
      return this.load().map((doc) => fn(doc));
    }
    hasNext() {
      return this.position < this.load().length;
    }
    next() {
      const rows = this.load();
      if (this.position >= rows.length) throw new Error("Cursor is exhausted");
      this.position += 1;
      return rows[this.position - 1];
    }
    [Symbol.iterator]() {
      return this.load()[Symbol.iterator]();
    }
    toJSON() {
      return this.load();
    }
  }

  type Index = { name: string; keys: Record<string, number>; unique: boolean };

  class Collection {
    name: string;
    docs: any[] = [];
    indexes: Index[] = [{ name: "_id_", keys: { _id: 1 }, unique: true }];
    constructor(name: string) {
      this.name = name;
    }

    private checkUnique(candidate: any, ignore: any | null) {
      for (const index of this.indexes) {
        if (!index.unique) continue;
        const fields = Object.keys(index.keys);
        const mine = fields.map((field) => getPath(candidate, field));
        // MongoDB treats a missing field as null for uniqueness; a document with every field missing still counts once.
        for (const other of this.docs) {
          if (other === ignore) continue;
          const theirs = fields.map((field) => getPath(other, field));
          if (mine.every((value, at) => equal(value ?? null, theirs[at] ?? null))) {
            const shown = fields
              .map((field, at) => `${field}: ${show(mine[at] ?? null)}`)
              .join(", ");
            throw new Error(
              `E11000 duplicate key error collection: ${this.name} index: ${index.name} dup key: { ${shown} }`,
            );
          }
        }
      }
    }

    private prepare(doc: any) {
      if (!isPlain(doc)) throw new Error("document to insert must be an object");
      const copy = clone(doc);
      if (copy._id === undefined) {
        const withId: Record<string, any> = { _id: new ObjectId() };
        for (const key of Object.keys(copy)) withId[key] = copy[key];
        return withId;
      }
      return copy;
    }

    insertOne(doc: any) {
      const copy = this.prepare(doc);
      this.checkUnique(copy, null);
      this.docs.push(copy);
      return { acknowledged: true, insertedId: copy._id };
    }
    insertMany(list: any[]) {
      if (!Array.isArray(list)) throw new Error("insertMany needs an array of documents");
      const insertedIds: Record<string, any> = {};
      list.forEach((doc, at) => {
        const copy = this.prepare(doc);
        this.checkUnique(copy, null);
        this.docs.push(copy);
        insertedIds[String(at)] = copy._id;
      });
      return { acknowledged: true, insertedIds };
    }

    find(filter?: any, projection?: any) {
      const where = filter ?? {};
      return new Cursor(() => this.docs.filter((doc) => matchDoc(doc, where)), projection);
    }
    findOne(filter?: any, projection?: any) {
      const found = this.find(filter, projection).limit(1).toArray();
      return found.length ? found[0] : null;
    }
    countDocuments(filter?: any) {
      return this.docs.filter((doc) => matchDoc(doc, filter ?? {})).length;
    }
    estimatedDocumentCount() {
      return this.docs.length;
    }
    distinct(field: string, filter?: any) {
      const out: any[] = [];
      for (const doc of this.docs.filter((d) => matchDoc(d, filter ?? {}))) {
        for (const value of reach(doc, field)) {
          for (const item of Array.isArray(value) ? value : [value]) {
            if (!out.some((existing) => equal(existing, item))) out.push(clone(item));
          }
        }
      }
      return sortDocs(
        out.map((value) => ({ v: value })),
        { v: 1 },
      ).map((entry) => entry.v);
    }

    private change(filter: any, update: any, options: any, many: boolean) {
      const where = filter ?? {};
      const hits = this.docs.filter((doc) => matchDoc(doc, where));
      const targets = many ? hits : hits.slice(0, 1);
      let modified = 0;
      for (const doc of targets) {
        const before = JSON.stringify(doc);
        const next = clone(doc);
        applyUpdate(next, update, false);
        this.checkUnique(next, doc);
        if (JSON.stringify(next) !== before) {
          this.docs[this.docs.indexOf(doc)] = next;
          modified += 1;
        }
      }
      if (targets.length === 0 && options && options.upsert) {
        const fresh: Record<string, any> = {};
        for (const key of Object.keys(where)) {
          const condition = where[key];
          if (key.charAt(0) === "$") continue;
          if (isPlain(condition) && Object.keys(condition).some((k) => k.charAt(0) === "$")) {
            if ("$eq" in condition) setPath(fresh, key, clone(condition.$eq));
          } else setPath(fresh, key, clone(condition));
        }
        applyUpdate(fresh, update, true);
        const doc = this.prepare(fresh);
        this.checkUnique(doc, null);
        this.docs.push(doc);
        return {
          acknowledged: true,
          matchedCount: 0,
          modifiedCount: 0,
          upsertedCount: 1,
          upsertedId: doc._id,
        };
      }
      return {
        acknowledged: true,
        matchedCount: targets.length,
        modifiedCount: modified,
        upsertedCount: 0,
        upsertedId: null,
      };
    }
    updateOne(filter: any, update: any, options?: any) {
      return this.change(filter, update, options, false);
    }
    updateMany(filter: any, update: any, options?: any) {
      return this.change(filter, update, options, true);
    }
    replaceOne(filter: any, replacement: any) {
      if (Object.keys(replacement).some((key) => key.charAt(0) === "$"))
        throw new Error("Replacement document must not contain atomic operators");
      const doc = this.docs.find((d) => matchDoc(d, filter ?? {}));
      if (!doc)
        return {
          acknowledged: true,
          matchedCount: 0,
          modifiedCount: 0,
          upsertedCount: 0,
          upsertedId: null,
        };
      const next = clone(replacement);
      next._id = doc._id;
      this.checkUnique(next, doc);
      this.docs[this.docs.indexOf(doc)] = next;
      return {
        acknowledged: true,
        matchedCount: 1,
        modifiedCount: 1,
        upsertedCount: 0,
        upsertedId: null,
      };
    }
    findOneAndUpdate(filter: any, update: any, options?: any) {
      const doc = this.docs.find((d) => matchDoc(d, filter ?? {}));
      if (!doc) return null;
      const before = clone(doc);
      this.updateOne({ _id: doc._id }, update);
      return options && options.returnDocument === "after"
        ? clone(this.docs.find((d) => d._id === doc._id || equal(d._id, doc._id)))
        : before;
    }
    deleteOne(filter: any) {
      const doc = this.docs.find((d) => matchDoc(d, filter ?? {}));
      if (doc) this.docs.splice(this.docs.indexOf(doc), 1);
      return { acknowledged: true, deletedCount: doc ? 1 : 0 };
    }
    deleteMany(filter: any) {
      const keep = this.docs.filter((doc) => !matchDoc(doc, filter ?? {}));
      const deleted = this.docs.length - keep.length;
      this.docs = keep;
      return { acknowledged: true, deletedCount: deleted };
    }
    findOneAndDelete(filter: any) {
      const doc = this.docs.find((d) => matchDoc(d, filter ?? {}));
      if (!doc) return null;
      this.docs.splice(this.docs.indexOf(doc), 1);
      return clone(doc);
    }
    aggregate(pipeline: any[]) {
      return new Cursor(() => runPipeline(this.docs, pipeline, (name) => collection(name).docs));
    }
    createIndex(keys: Record<string, number>, options?: any) {
      const name =
        (options && options.name) ||
        Object.keys(keys)
          .map((key) => `${key}_${keys[key]}`)
          .join("_");
      if (this.indexes.some((index) => index.name === name)) return name;
      const index = { name, keys, unique: Boolean(options && options.unique) };
      if (index.unique) {
        const saved = this.indexes;
        this.indexes = [index];
        const seen: any[] = [];
        for (const doc of this.docs) {
          const mine = Object.keys(keys).map((field) => getPath(doc, field) ?? null);
          if (seen.some((other) => mine.every((value, at) => equal(value, other[at])))) {
            this.indexes = saved;
            throw new Error(
              `E11000 duplicate key error collection: ${this.name} index: ${name} dup key: { ${Object.keys(
                keys,
              )
                .map((field, at) => `${field}: ${show(mine[at])}`)
                .join(", ")} }`,
            );
          }
          seen.push(mine);
        }
        this.indexes = saved;
      }
      this.indexes.push(index);
      return name;
    }
    getIndexes() {
      return this.indexes.map((index) => ({
        v: 2,
        key: clone(index.keys),
        name: index.name,
        ...(index.unique && index.name !== "_id_" ? { unique: true } : {}),
      }));
    }
    dropIndex(name: string) {
      this.indexes = this.indexes.filter((index) => index.name !== name || index.name === "_id_");
      return { ok: 1 };
    }
    drop() {
      this.docs = [];
      this.indexes = [this.indexes[0] as Index];
      delete databases[this.name];
      return true;
    }
    explain() {
      return {
        queryPlanner: {
          note: "This course database has no query planner; use countDocuments to measure.",
        },
      };
    }
  }

  const collection = (name: string): Collection => {
    let found = databases[name];
    if (!found) {
      found = new Collection(name);
      databases[name] = found;
    }
    return found;
  };

  /** `db.students` is a collection, made the first time it's named, as in mongosh. */
  const reserved: Record<string, unknown> = {
    getCollection: (name: string) => collection(name),
    getCollectionNames: () => Object.keys(databases).sort(),
    createCollection: (name: string) => {
      collection(name);
      return { ok: 1 };
    },
    dropDatabase: () => {
      for (const key of Object.keys(databases)) delete databases[key];
      return { ok: 1 };
    },
  };
  g.db = new Proxy(reserved, {
    get(target, key) {
      if (typeof key !== "string") return undefined;
      if (key in target) return target[key];
      if (key === "toJSON" || key === "then") return undefined;
      return collection(key);
    },
  });

  /** Prints values as one line each of JSON, the way a mongosh result reads. */
  g.print = (...values: unknown[]) => {
    console.log(values.map((value) => (typeof value === "string" ? value : show(value))).join(" "));
  };

  /**
   * How the hidden checks ask a question of the database after a student's script has run: a plain
   * description (data, not code), answered by the same engine, handed back as plain JSON.
   */
  g.__mongo = (spec: any) => {
    const c = collection(spec.c);
    let result: any;
    if (spec.find !== undefined) {
      const cursor = c.find(spec.find, spec.project);
      if (spec.sort) cursor.sort(spec.sort);
      if (spec.skip) cursor.skip(spec.skip);
      if (spec.limit) cursor.limit(spec.limit);
      result = cursor.toArray();
    } else if (spec.count !== undefined) result = c.countDocuments(spec.count);
    else if (spec.aggregate !== undefined) result = c.aggregate(spec.aggregate).toArray();
    else if (spec.distinct !== undefined) result = c.distinct(spec.distinct, spec.filter);
    else if (spec.indexes) result = c.getIndexes().map((index: any) => index.name);
    else if (spec.indexKeys)
      result = c
        .getIndexes()
        .map((index: any) => Object.keys(index.key).map((field) => `${field}:${index.key[field]}`));
    else if (spec.tryInsert !== undefined) {
      // Whether the collection would take this document: tried, then taken back out.
      try {
        const added = c.insertOne(spec.tryInsert);
        c.deleteOne({ _id: added.insertedId });
        result = { refused: false };
      } catch (failure) {
        const text = failure instanceof Error ? failure.message : String(failure);
        result = { refused: true, duplicate: /E11000/.test(text) };
      }
    } else if (spec.names) result = Object.keys(databases).sort();
    else throw new Error("unknown question");
    return JSON.parse(JSON.stringify(result === undefined ? null : result));
  };
}

/** The engine as source text, to run before a student's script. */
export const MONGO_RUNTIME = `(${mongoRuntime.toString()})();\n`;
