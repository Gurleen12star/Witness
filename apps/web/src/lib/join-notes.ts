type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const isObject = (value: Json): value is { [key: string]: Json } =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const dateOf = (value: Json) =>
  isObject(value) && typeof value["at"] === "string" ? value["at"] : null;

/** How good a result is, for records that keep a best one. */
const markOf = (value: { [key: string]: Json }) =>
  [value["best"], value["score"]].find((mark) => typeof mark === "number") ?? null;

/** Answers in order: the second is the answer to the second question, whatever it says. */
const inOrder = (mine: Json[], theirs: Json[]): Json[] =>
  Array.from({ length: Math.max(mine.length, theirs.length) }, (_, at) =>
    mine[at] ? (mine[at] as Json) : (theirs[at] ?? mine[at] ?? ""),
  );

/**
 * Joins two copies of the same record that two devices changed: nothing either one did is lost.
 * Records are joined by key and lists hold every entry once, in order of time when they have one.
 * A yes beats a no and the higher count wins; for words, those of the better result or else this
 * device's.
 */
function join(mine: Json, theirs: Json, name = ""): Json {
  if (isObject(mine) && isObject(theirs)) {
    // One company's plan at a time: the one made last.
    if (
      name === "check" &&
      (mine["company"] !== theirs["company"] || mine["made"] !== theirs["made"])
    )
      return String(theirs["made"]) > String(mine["made"]) ? theirs : mine;
    const [a, b] = [markOf(mine), markOf(theirs)];
    const [first, second] = a !== null && b !== null && b > a ? [theirs, mine] : [mine, theirs];
    const out: { [key: string]: Json } = { ...second };
    for (const [key, value] of Object.entries(first)) {
      const other = Object.hasOwn(second, key) ? second[key] : undefined;
      out[key] = other === undefined ? value : join(value, other, key);
    }
    return out;
  }
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    if (name === "whys") return inOrder(mine, theirs);
    const seen = new Set(theirs.map((entry) => JSON.stringify(entry)));
    const all = [...theirs, ...mine.filter((entry) => !seen.has(JSON.stringify(entry)))];
    return all.every((entry) => dateOf(entry) !== null)
      ? all.sort((x, y) => (dateOf(x) ?? "").localeCompare(dateOf(y) ?? ""))
      : all;
  }
  if (typeof mine === "boolean" && typeof theirs === "boolean") return mine || theirs;
  if (typeof mine === "number" && typeof theirs === "number") return Math.max(mine, theirs);
  return mine ?? theirs;
}

/** One piece of work each, such as a drawing: joining two would put every box on it twice. */
const WHOLE = /^witness-(board-|portfolio$|netlab-free$)/;

export function joinNotes(key: string, mine: string, theirs: string): string {
  if (WHOLE.test(key) || mine === theirs) return mine;
  try {
    return JSON.stringify(join(JSON.parse(mine) as Json, JSON.parse(theirs) as Json));
  } catch {
    // Not a record: a choice such as the target company, where the last one stands.
    return mine;
  }
}
