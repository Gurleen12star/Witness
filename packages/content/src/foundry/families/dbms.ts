import type { Difficulty, JsonValue, SolveType } from "@witness/shared";
import {
  family,
  made,
  problem,
  sum,
  whole,
  type Family,
  type Gen,
  type Problem,
  type Rng,
  type Spec,
} from "../kit.js";

/** Databases in code: dependencies, keys, schedules, and what a query engine does with rows. */

const one = <A extends JsonValue[]>(
  slug: string,
  title: string,
  level: Difficulty,
  module: number,
  tags: string[],
  text: string | string[],
  params: Spec<A>["params"],
  returns: SolveType,
  solve: (...args: A) => JsonValue,
  hints: [string, string, string],
  mistake: string,
  more: Partial<Spec<A>> = {},
) =>
  problem<A>({
    slug,
    title,
    level,
    module,
    tags,
    text,
    name: "solve",
    params,
    returns,
    solve,
    hints,
    mistake,
    ...more,
  });

/* ------------------------------------------------------------------------------ Dependencies */

const sortText = (s: Iterable<string>) => [...new Set(s)].sort().join("");
const closure = (of: string, rules: readonly string[]): string => {
  const have = new Set(of);
  for (let grew = true; grew;) {
    grew = false;
    for (const rule of rules) {
      const [left = "", right = ""] = rule.split("->");
      if ([...left].every((c) => have.has(c)) && [...right].some((c) => !have.has(c))) {
        for (const c of right) have.add(c);
        grew = true;
      }
    }
  }
  return sortText(have);
};
const subsets = (all: string): string[] =>
  Array.from({ length: 2 ** all.length }, (_, m) =>
    [...all].filter((_c, i) => (m >> i) & 1).join(""),
  ).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
const keysOf = (all: string, rules: readonly string[]): string[] => {
  const keys: string[] = [];
  for (const s of subsets(all))
    if (s && !keys.some((k) => [...k].every((c) => s.includes(c))) && closure(s, rules) === all)
      keys.push(s);
  return keys;
};
const ALL: Gen<string> = made(
  "3 to 7 different capital letters in alphabetical order: the columns",
  (r: Rng, big: boolean) => "ABCDEFG".slice(0, big ? 7 : r.int(4, 5)),
  ["ABC"],
);
const RULES: Gen<string[]> = made(
  '1 to 10 dependencies such as "AB->C", over the columns',
  (r: Rng, big: boolean) =>
    r.many(big ? 7 : r.int(3, 4), () => {
      const l = sortText(r.many(r.int(1, 2), () => r.pick([..."ABCD"])));
      const right = r.pick([..."ABCDEFG"].filter((c) => !l.includes(c)));
      return `${l}->${right}`;
    }),
  [["A->B"], ["A->B", "B->A"]],
);
const fitRules = <T extends JsonValue[]>(args: T): T => {
  const [all, rules] = args as unknown as [string, string[]];
  const kept = [...new Set(rules)].filter((x) =>
    [...x.replace("->", "")].every((c) => all.includes(c)),
  );
  args[1] = kept.length ? kept : ["A->B"];
  return args;
};
const DEP =
  '`rules` are functional dependencies of a table with the columns `all`: "AB->C" means that rows with equal A and B always have equal C.';
const depParams = [
  ["all", "string", ALL],
  ["rules", "string[]", RULES],
] as Spec<[string, string[]]>["params"];
const split = (rule: string): [string, string] => {
  const [a = "", b = ""] = rule.split("->");
  return [a, b];
};
const dependencies = (): Problem[] => [
  one<[string, string[], string]>(
    "fd-closure",
    "What Follows From These Columns?",
    "medium",
    3,
    ["functional dependencies", "closure"],
    [
      DEP,
      "Return the closure of the columns `of`: all columns whose values are fixed once these are known, `of` included, in alphabetical order.",
    ],
    [
      ...depParams,
      [
        "of",
        "string",
        made(
          "1 to 3 of the columns",
          (r: Rng) => sortText(r.many(r.int(1, 2), () => r.pick([..."ABC"]))),
          ["A"],
        ),
      ],
    ],
    "string",
    (_, rules, of) => closure(of, rules),
    [
      "Begin with the columns themselves.",
      "If the left side of a rule is there, add its right side.",
      "Repeat until a whole round adds nothing.",
    ],
    "Going through the rules only once.",
    { fit: fitRules },
  ),
  one<[string, string[], string]>(
    "fd-superkey",
    "Is It a Superkey?",
    "medium",
    3,
    ["keys", "closure"],
    [DEP, "Return true if the columns `of` fix all columns of the table."],
    [
      ...depParams,
      [
        "of",
        "string",
        made(
          "1 to 3 of the columns",
          (r: Rng) => sortText(r.many(r.int(1, 3), () => r.pick([..."ABC"]))),
          ["A"],
        ),
      ],
    ],
    "bool",
    (all, rules, of) => closure(of, rules) === all,
    [
      "Work out the closure of `of`.",
      "Compare it with all columns.",
      "A superkey may hold more columns than it needs.",
    ],
    "Asking for the smallest key: a superkey may be larger.",
    {
      fit: (args) => {
        const [all, rules, of] = fitRules(args);
        if ((all.length + rules.join("").length + of.length) % 2)
          args[2] = sortText((keysOf(all, rules)[0] ?? all) + of.slice(0, 1));
        args[2] = [...args[2]].filter((c) => all.includes(c)).join("");
        return args;
      },
    },
  ),
  one<[string, string[]]>(
    "fd-keys",
    "All Candidate Keys",
    "hard",
    3,
    ["keys", "subsets"],
    [
      DEP,
      "Return all candidate keys: sets of columns that fix the whole table and from which no column can be left out. Each key's letters in alphabetical order, the keys in any order.",
    ],
    depParams,
    "string[]",
    (all, rules) => keysOf(all, rules),
    [
      "Go through the subsets from small to large.",
      "Skip a set that holds a key you've found.",
      "A column that's on no right side is in every key.",
    ],
    "Reporting superkeys that hold a smaller key.",
    { any: "order", fit: fitRules },
  ),
  one<[string, string[]]>(
    "fd-prime",
    "Prime Columns",
    "hard",
    3,
    ["keys", "normal forms"],
    [
      DEP,
      "A column is prime if it's part of at least one candidate key. Return the prime columns in alphabetical order.",
    ],
    depParams,
    "string",
    (all, rules) => sortText(keysOf(all, rules).join("")),
    [
      "Find all candidate keys first.",
      "Join their letters.",
      "Third normal form needs exactly this set.",
    ],
    "Looking at one key only.",
    { fit: fitRules },
  ),
  one<[string, string[]]>(
    "fd-bcnf",
    "Rules That Break BCNF",
    "hard",
    4,
    ["normal forms", "BCNF"],
    [
      DEP,
      "Return those rules (as they're written, in their order) whose left side isn't a superkey: each of them breaks Boyce-Codd normal form.",
    ],
    depParams,
    "string[]",
    (all, rules) => rules.filter((r) => closure(split(r)[0], rules) !== all),
    [
      "For each rule: the closure of its left side.",
      "Is that everything?",
      "A rule that breaks BCNF tells you how to split the table.",
    ],
    "Testing whether the left side is a candidate key: a superkey is enough.",
    { fit: fitRules },
  ),
  one<[string, string[]]>(
    "fd-3nf",
    "Rules That Break the Third Normal Form",
    "hard",
    4,
    ["normal forms", "3NF"],
    [
      DEP,
      "Every rule has one column on the right. Return those rules (in their order) that break third normal form: the left side isn't a superkey, and the column on the right isn't part of any candidate key.",
    ],
    depParams,
    "string[]",
    (all, rules) => {
      const prime = keysOf(all, rules).join("");
      return rules.filter((r) => {
        const [l, x] = split(r);
        return closure(l, rules) !== all && !prime.includes(x);
      });
    },
    [
      "Both conditions must fail.",
      "You need all candidate keys for the second one.",
      "BCNF is the same without the second way out.",
    ],
    "Forgetting the way out for prime columns.",
    { fit: fitRules },
  ),
  one<[string, string[]]>(
    "fd-2nf",
    "Rules That Break the Second Normal Form",
    "hard",
    4,
    ["normal forms", "2NF"],
    [
      DEP,
      "Every rule has one column on the right. Return those rules (in their order) whose left side is a part of some candidate key, but not the whole key, while the column on the right belongs to no candidate key.",
    ],
    depParams,
    "string[]",
    (all, rules) => {
      const keys = keysOf(all, rules),
        prime = keys.join("");
      return rules.filter((r) => {
        const [l, x] = split(r);
        return (
          !prime.includes(x) &&
          keys.some((k) => l.length < k.length && [...l].every((c) => k.includes(c)))
        );
      });
    },
    [
      "Only keys of several columns can have parts.",
      "The left side must be a real part of one key.",
      "Example: (student, course) is the key, and course alone fixes the teacher.",
    ],
    "Reporting rules whose left side has a column outside the key.",
    { fit: fitRules },
  ),
  one<[string, string[], string, string]>(
    "fd-lossless",
    "Does the Split Lose Anything?",
    "hard",
    4,
    ["decomposition", "closure"],
    [
      DEP,
      "The table is split into two tables with the columns `one` and `two`, which together hold all columns. Return true if joining them always gives back exactly the old rows: that's so when the shared columns fix all of `one` or all of `two`.",
    ],
    [
      ...depParams,
      ["one", "string", made("some of the columns", () => "ABC", ["AB"])],
      [
        "two",
        "string",
        made("some of the columns", (r: Rng) => r.pick(["CD", "BCD", "AD", "ACD"]), ["BC"]),
      ],
    ],
    "bool",
    (_, rules, a, b) => {
      const c = closure([...a].filter((x) => b.includes(x)).join(""), rules);
      return [...a].every((x) => c.includes(x)) || [...b].every((x) => c.includes(x));
    },
    ["Find the shared columns.", "Work out their closure.", "Is one of the two tables inside it?"],
    "Accepting any split that has a shared column.",
    {
      fit: (args) => {
        const [all, , a, b] = fitRules(args);
        const two = sortText([...b, ...[...all].filter((c) => !a.includes(c))]);
        args[2] = sortText([...a].filter((c) => all.includes(c)));
        args[3] = [...two].filter((c) => all.includes(c)).join("");
        return args;
      },
    },
  ),
  one<[number[][], number, number]>(
    "fd-holds",
    "Does the Rule Hold Here?",
    "medium",
    3,
    ["functional dependencies", "hashing"],
    "`rows` is a table of numbers. Return true if rows with equal values in column `x` always have equal values in column `y`.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 rows of 3 columns, values from 0 to 30",
          (r: Rng, big: boolean) => {
            const map = new Map<number, number>();
            const good = r.next() < 0.5;
            return r.many(big ? 250 : r.int(4, 6), () => {
              const a = r.int(0, big ? 30 : 3);
              if (!map.has(a)) map.set(a, r.int(0, 5));
              return [a, good || r.next() < 0.7 ? (map.get(a) ?? 0) : r.int(0, 5), r.int(0, 4)];
            });
          },
          [[[1, 2, 3]]],
        ),
      ],
      ["x", "int", whole(0, 2)],
      ["y", "int", whole(0, 2)],
    ],
    "bool",
    (rows, x, y) => {
      const m = new Map<number, number>();
      return rows.every((r) => {
        const k = r[x] ?? 0,
          v = r[y] ?? 0;
        if (!m.has(k)) m.set(k, v);
        return m.get(k) === v;
      });
    },
    [
      "A dictionary from x to y.",
      "The first row with an x sets its y.",
      "Any later row that differs breaks the rule.",
    ],
    "Taking a rule that holds in these rows for a rule of the table: data can only refute it.",
  ),
  one<[string[], number]>(
    "fd-unique",
    "Which Column Could Be a Key?",
    "easy",
    3,
    ["keys", "hashing"],
    "`rows` are texts with `columns` values each, separated by commas. Return the indexes of the columns in which no value occurs twice.",
    [
      [
        "rows",
        "string[]",
        made(
          "1 to 300 rows",
          (r: Rng, big: boolean) =>
            Array.from({ length: big ? 200 : r.int(3, 5) }, (_, i) =>
              [i + 1, r.pick(["pune", "delhi", "agra", "goa"]), r.int(10, big ? 400 : 60)].join(
                ",",
              ),
            ),
          [["1,pune,10"]],
        ),
      ],
      ["columns", "int", whole(3, 3)],
    ],
    "int[]",
    (rows, n) =>
      Array.from({ length: n }, (_, i) => i).filter(
        (i) => new Set(rows.map((x) => x.split(",")[i])).size === rows.length,
      ),
    [
      "One set for each column.",
      "As many different values as rows: no repeat.",
      "For a real key it must also be true tomorrow.",
    ],
    "Stopping after the first such column.",
  ),
];

/* -------------------------------------------------------------------------------- Schedules */

type Op = { kind: string; who: number; on: string };
const readOp = (text: string): Op => {
  const [, kind = "r", who = "1", on = ""] = /^([rwc])(\d+)(?:\((\w)\))?$/.exec(text) ?? [];
  return { kind, who: Number(who), on };
};
const conflict = (a: Op, b: Op) =>
  a.who !== b.who && a.on !== "" && a.on === b.on && (a.kind === "w" || b.kind === "w");
const arrows = (s: Op[]): Map<number, Set<number>> => {
  const m = new Map<number, Set<number>>();
  for (const o of s) if (!m.has(o.who)) m.set(o.who, new Set());
  s.forEach((a, i) =>
    s.slice(i + 1).forEach((b) => {
      if (conflict(a, b)) m.get(a.who)?.add(b.who);
    }),
  );
  return m;
};
const serial = (s: Op[]): number[] => {
  const g = arrows(s),
    out: number[] = [];
  const left = new Set([...g.keys()].sort((a, b) => a - b));
  while (left.size) {
    const free = [...left].find((t) => ![...left].some((u) => g.get(u)?.has(t)));
    if (free === undefined) return [];
    left.delete(free);
    out.push(free);
  }
  return out;
};
const SCHEDULE = (commits: boolean): Gen<string[]> =>
  made(
    `1 to 60 steps such as "r1(x)"${commits ? ', "w2(y)" or "c1" (commit; each transaction commits once, as its last step)' : ' or "w2(y)"'}; up to 6 transactions, 1 to 6`,
    (r: Rng, big: boolean) => {
      const n = big ? 6 : r.int(2, 3);
      const plans = Array.from({ length: n }, (_, i) => [
        ...r.many(
          big ? 8 : r.int(2, 3),
          () =>
            `${r.next() < 0.5 ? "r" : "w"}${i + 1}(${r.pick(big ? ["x", "y", "z", "u", "v"] : ["x", "y"])})`,
        ),
        ...(commits ? [`c${i + 1}`] : []),
      ]);
      const out: string[] = [];
      while (plans.some((p) => p.length)) {
        const p = r.pick(plans.filter((q) => q.length));
        out.push(p.shift() ?? "");
      }
      return out;
    },
    commits
      ? [
          ["w1(x)", "c1"],
          ["w1(x)", "r2(x)", "c2", "c1"],
        ]
      : [["r1(x)"], ["r1(x)", "w2(x)", "w1(x)"]],
  );
const SAY =
  '`steps` is a schedule: "r1(x)" means transaction 1 reads x, "w2(x)" means transaction 2 writes x.';
const CONF =
  "Two steps conflict if they're from different transactions, on the same item, and at least one is a write.";
/** Who read from whom: the last write of the item before the read, if another transaction made it. */
const readsFrom = (s: Op[]): [reader: number, writer: number, at: number][] =>
  s.flatMap((o, i): [number, number, number][] => {
    if (o.kind !== "r") return [];
    const w = s
      .slice(0, i)
      .reverse()
      .find((p) => p.kind === "w" && p.on === o.on);
    return w && w.who !== o.who ? [[o.who, w.who, i]] : [];
  });
const commitAt = (s: Op[], who: number) => s.findIndex((o) => o.kind === "c" && o.who === who);
const schedules = (): Problem[] => [
  one<[string[]]>(
    "tx-conflicts",
    "Count the Conflicts",
    "easy",
    5,
    ["transactions", "conflicts"],
    [SAY, `${CONF} Return the number of pairs of steps that conflict.`],
    [["steps", "string[]", SCHEDULE(false)]],
    "int",
    (t) => {
      const s = t.map(readOp);
      return sum(s.map((a, i) => s.slice(i + 1).filter((b) => conflict(a, b)).length));
    },
    [
      "Read each step into kind, transaction and item.",
      "Compare every pair.",
      "Two reads never conflict.",
    ],
    "Counting steps of the same transaction.",
  ),
  one<[string[]]>(
    "tx-serial",
    "Is It As Good as One After the Other?",
    "medium",
    5,
    ["transactions", "serializability", "graph"],
    [
      SAY,
      `${CONF} Draw an arrow from one transaction to another if a step of the first comes before a conflicting one of the second. Return true if the arrows form no circle: then the schedule is conflict-serializable.`,
    ],
    [["steps", "string[]", SCHEDULE(false)]],
    "bool",
    (t) => serial(t.map(readOp)).length > 0,
    [
      "Build the graph of transactions.",
      "Look for a circle.",
      "Take away transactions without incoming arrows until none is left.",
    ],
    "Drawing the arrow against the order of time.",
  ),
  one<[string[]]>(
    "tx-order",
    "In Which Order, Then?",
    "hard",
    5,
    ["transactions", "topological order"],
    [
      SAY,
      `${CONF} Draw an arrow from one transaction to another if a step of the first comes before a conflicting one of the second. Return an equal serial order: again and again take the smallest transaction into which no arrow from the remaining ones leads. Return an empty list if there's a circle.`,
    ],
    [["steps", "string[]", SCHEDULE(false)]],
    "int[]",
    (t) => serial(t.map(readOp)),
    [
      "It's a topological order.",
      "Always the smallest free transaction.",
      "A circle leaves some that are never free.",
    ],
    "Leaving out transactions that conflict with nobody.",
  ),
  one<[string[]]>(
    "tx-arrows",
    "The Precedence Graph",
    "medium",
    5,
    ["transactions", "graph"],
    [
      SAY,
      `${CONF} Return the arrows as pairs [a, b]: some step of a comes before a conflicting step of b. Each pair once, in any order.`,
    ],
    [["steps", "string[]", SCHEDULE(false)]],
    "int[][]",
    (t) => [...arrows(t.map(readOp))].flatMap(([a, set]) => [...set].map((b) => [a, b])),
    [
      "Compare each step with all later ones.",
      "Keep the pairs in a set.",
      "Both [1, 2] and [2, 1] may occur: that's a circle.",
    ],
    "Reporting a pair for each conflict.",
    { any: "order" },
  ),
  one<[string[]]>(
    "tx-dirty",
    "Dirty Reads",
    "medium",
    5,
    ["transactions", "isolation"],
    [
      SAY,
      '"c1" is the commit of transaction 1. Return how many reads are dirty: the last write of that item before the read was made by another transaction that hasn\'t committed yet.',
    ],
    [["steps", "string[]", SCHEDULE(true)]],
    "int",
    (t) => {
      const s = t.map(readOp);
      return readsFrom(s).filter(([, w, i]) => commitAt(s, w) > i).length;
    },
    [
      "Remember who wrote each item last.",
      "Remember who has committed.",
      "Reading your own write isn't dirty.",
    ],
    "Counting reads of values that were committed before.",
  ),
  one<[string[]]>(
    "tx-recoverable",
    "Can It Be Undone?",
    "hard",
    5,
    ["transactions", "recovery"],
    [
      SAY,
      '"c1" is the commit of transaction 1. A schedule is recoverable if every transaction commits only after all transactions from which it has read (the last writer of the item before the read) have committed. Return true if it is.',
    ],
    [["steps", "string[]", SCHEDULE(true)]],
    "bool",
    (t) => {
      const s = t.map(readOp);
      return readsFrom(s).every(([r, w]) => commitAt(s, w) < commitAt(s, r));
    },
    [
      "For each read: from whom?",
      "Compare the places of the two commits.",
      "Otherwise a rollback would take away what somebody has already built on.",
    ],
    "Asking that the writer commits before the read: that's stricter.",
  ),
  one<[string[]]>(
    "tx-cascade",
    "No Falling Dominoes",
    "hard",
    5,
    ["transactions", "recovery"],
    [
      SAY,
      '"c1" is the commit of transaction 1. Return true if every read of a value written by another transaction comes after that one\'s commit: then one rollback never forces another.',
    ],
    [["steps", "string[]", SCHEDULE(true)]],
    "bool",
    (t) => {
      const s = t.map(readOp);
      return readsFrom(s).every(([, w, i]) => commitAt(s, w) < i);
    },
    [
      "Find the last writer before each read.",
      "Has it committed by then?",
      "Every such schedule is recoverable, but not the other way round.",
    ],
    "Looking at writes as well: that would be a strict schedule.",
  ),
  one<[string[]]>(
    "tx-strict",
    "Strict Schedules",
    "hard",
    5,
    ["transactions", "recovery"],
    [
      SAY,
      '"c1" is the commit of transaction 1. Return true if no item is read or written by a transaction while another one that wrote it hasn\'t committed.',
    ],
    [["steps", "string[]", SCHEDULE(true)]],
    "bool",
    (t) => {
      const s = t.map(readOp);
      return s.every(
        (o, i) =>
          o.kind === "c" ||
          !s
            .slice(0, i)
            .some(
              (p) => p.kind === "w" && p.on === o.on && p.who !== o.who && commitAt(s, p.who) > i,
            ),
      );
    },
    [
      "Keep for each item who has written it and not yet committed.",
      "Any step of another transaction on it breaks the rule.",
      "Two-phase locking that holds its locks to the end gives strict schedules.",
    ],
    "Testing reads only.",
  ),
  one<[string[]]>(
    "tx-lost",
    "Lost Updates",
    "hard",
    5,
    ["transactions", "anomalies"],
    [
      SAY,
      "Transaction a loses an update of an item if it writes the item, then another transaction b that had read the item before a's write writes it too, without having read it again in between. Return the number of such pairs of a write of a and the next write of that item, by b.",
    ],
    [["steps", "string[]", SCHEDULE(false)]],
    "int",
    (t) => {
      const s = t.map(readOp);
      let n = 0;
      s.forEach((o, i) => {
        if (o.kind !== "w") return;
        const j = s.findIndex((p, k) => k > i && p.kind === "w" && p.on === o.on);
        const b = s[j];
        if (!b || b.who === o.who) return;
        const reads = s
          .map((p, k) => (p.kind === "r" && p.who === b.who && p.on === o.on ? k : -1))
          .filter((k) => k >= 0 && k < j);
        if (reads.length && Math.max(...reads) < i) n += 1;
      });
      return n;
    },
    [
      "For each write find the next write of the same item.",
      "It must be another transaction's.",
      "When did that one last read the item: before or after the first write?",
    ],
    "Counting writers that never read the item: they overwrite blindly, which is another matter.",
    { first: [[["r1(x)", "r2(x)", "w1(x)", "w2(x)"]], [["r1(x)", "w1(x)", "r2(x)", "w2(x)"]]] },
  ),
  one<[string[]]>(
    "lock-grant",
    "Shared and Exclusive Locks",
    "medium",
    5,
    ["locks"],
    '`asks` are texts such as "S1(x)" (transaction 1 wants a shared lock on x), "X2(x)" (an exclusive one) or "U1(x)" (transaction 1 gives up its lock on x). A lock is granted if nobody else holds an exclusive one on the item and, for an exclusive one, if nobody else holds any. One that isn\'t granted is forgotten. A transaction may turn its shared lock into an exclusive one under the same rule. Return how many wishes aren\'t granted.',
    [
      [
        "asks",
        "string[]",
        made(
          "1 to 200 texts, transactions 1 to 5",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 180 : r.int(5, 8),
              () =>
                `${r.pick(["S", "S", "X", "U"])}${r.int(1, big ? 5 : 3)}(${r.pick(big ? ["x", "y", "z"] : ["x", "y"])})`,
            ),
          [["S1(x)", "X2(x)"], ["X1(x)"]],
        ),
      ],
    ],
    "int",
    (l) => {
      const held = new Map<string, Map<number, string>>();
      let no = 0;
      for (const t of l) {
        const [, k = "S", w = "1", on = ""] = /^([SXU])(\d+)\((\w)\)$/.exec(t) ?? [];
        const who = Number(w),
          m = held.get(on) ?? new Map<number, string>();
        held.set(on, m);
        if (k === "U") {
          m.delete(who);
          continue;
        }
        const others = [...m].filter(([o]) => o !== who).map(([, v]) => v);
        if (others.includes("X") || (k === "X" && others.length)) no += 1;
        else if (m.get(who) !== "X") m.set(who, k);
      }
      return no;
    },
    [
      "For each item: who holds which lock.",
      "Only the others' locks can be in the way.",
      "Who holds an exclusive lock keeps it when asking for a shared one.",
    ],
    "Letting a transaction block itself.",
  ),
];

/* -------------------------------------------------------------------------------- Rows */

const table = (cols: number, key = 6): Gen<number[][]> =>
  made(
    `1 to 300 rows of ${cols} numbers from 0 to 100`,
    (r: Rng, big: boolean) =>
      r.many(big ? 200 : r.int(4, 6), () =>
        Array.from({ length: cols }, (_, i) =>
          i ? r.int(1, big ? 100 : 30) : r.int(1, big ? 40 : key),
        ),
      ),
    [[Array.from({ length: cols }, (_, i) => i + 1)]],
  );
const JOINS: {
  id: string;
  name: string;
  sql: string;
  text: string;
  level: Difficulty;
  run: (a: number[][], b: number[][]) => number[][];
}[] = [
  {
    id: "inner",
    name: "Inner Join",
    sql: "JOIN",
    level: "medium",
    text: "for every pair of a row of `a` and a row of `b` with equal keys: [key, a's value, b's value]",
    run: (a, b) =>
      a.flatMap(([k = 0, x = 0]) => b.filter((r) => r[0] === k).map((r) => [k, x, r[1] ?? 0])),
  },
  {
    id: "left",
    name: "Left Join",
    sql: "LEFT JOIN",
    level: "medium",
    text: "for every pair of rows with equal keys [key, a's value, b's value], and for every row of `a` without a partner [key, a's value, -1]",
    run: (a, b) =>
      a.flatMap(([k = 0, x = 0]) => {
        const m = b.filter((r) => r[0] === k);
        return m.length ? m.map((r) => [k, x, r[1] ?? 0]) : [[k, x, -1]];
      }),
  },
  {
    id: "full",
    name: "Full Outer Join",
    sql: "FULL JOIN",
    level: "hard",
    text: "for every pair of rows with equal keys [key, a's value, b's value]; for every row without a partner on the other side, -1 for the missing value",
    run: (a, b) => [
      ...a.flatMap(([k = 0, x = 0]) => {
        const m = b.filter((r) => r[0] === k);
        return m.length ? m.map((r) => [k, x, r[1] ?? 0]) : [[k, x, -1]];
      }),
      ...b.filter((r) => !a.some((s) => s[0] === r[0])).map((r) => [r[0] ?? 0, -1, r[1] ?? 0]),
    ],
  },
  {
    id: "semi",
    name: "Semi Join",
    sql: "EXISTS",
    level: "easy",
    text: "the rows of `a` whose key occurs in `b`, each once however many partners it has",
    run: (a, b) => a.filter((r) => b.some((s) => s[0] === r[0])),
  },
  {
    id: "anti",
    name: "Anti Join",
    sql: "NOT EXISTS",
    level: "easy",
    text: "the rows of `a` whose key doesn't occur in `b`",
    run: (a, b) => a.filter((r) => !b.some((s) => s[0] === r[0])),
  },
];
const GROUPS: { id: string; name: string; text: string; get: (v: number[]) => number }[] = [
  { id: "count", name: "COUNT", text: "how many rows it has", get: (v) => v.length },
  { id: "sum", name: "SUM", text: "the sum of its values", get: (v) => sum(v) },
  { id: "max", name: "MAX", text: "its largest value", get: (v) => Math.max(...v) },
  {
    id: "distinct",
    name: "COUNT DISTINCT",
    text: "how many different values it has",
    get: (v) => new Set(v).size,
  },
  {
    id: "range",
    name: "MAX - MIN",
    text: "its largest value minus its smallest",
    get: (v) => Math.max(...v) - Math.min(...v),
  },
];
const groupsOf = (rows: number[][]) => {
  const m = new Map<number, number[]>();
  for (const [k = 0, v = 0] of rows) m.set(k, [...(m.get(k) ?? []), v]);
  return [...m].sort((a, b) => a[0] - b[0]);
};
const pairOf = (a: number[], b: number[]) => a.join() === b.join();
const uniq = (rows: number[][]) => rows.filter((r, i) => rows.findIndex((s) => pairOf(r, s)) === i);
const rowsWork = (): Problem[] => [
  ...JOINS.map((j) =>
    one<[number[][], number[][]]>(
      `join-${j.id}`,
      `Write a Join: ${j.name}`,
      j.level,
      2,
      ["joins", "hashing"],
      `Rows are [key, value], and a key may occur several times on either side. Do what ${j.sql} does: return ${j.text}. Any order.`,
      [
        ["a", "int[][]", table(2)],
        ["b", "int[][]", table(2)],
      ],
      "int[][]",
      (a, b) => j.run(a, b),
      [
        "Put the rows of `b` into a dictionary by key.",
        "Then walk along `a` once: that's a hash join.",
        "Think of a key that occurs twice on both sides.",
      ],
      "Keeping one row of `b` for each key.",
      { any: "order", aim: "O(rows + results)" },
    ),
  ),
  ...JOINS.slice(0, 3).map((j) =>
    one<[number[][], number[][]]>(
      `join-${j.id}-rows`,
      `How Many Rows? ${j.name}`,
      "medium",
      2,
      ["joins", "counting"],
      `Rows are [key, value], and a key may occur several times on either side. Return how many rows ${j.sql} on the key gives.`,
      [
        ["a", "int[][]", table(2)],
        ["b", "int[][]", table(2)],
      ],
      "int",
      (a, b) => j.run(a, b).length,
      [
        "Count how often each key occurs on each side.",
        "A key that occurs 3 times here and 2 times there gives 6 rows.",
        "Rows without a partner count once in an outer join.",
      ],
      "Expecting as many rows as the larger table has.",
    ),
  ),
  ...GROUPS.map((g) =>
    one<[number[][]]>(
      `group-${g.id}`,
      `GROUP BY With ${g.name}`,
      "easy",
      2,
      ["grouping", "hashing"],
      `Rows are [key, value]. Return for each key [key, x], keys ascending, where x is ${g.text}.`,
      [["rows", "int[][]", table(2)]],
      "int[][]",
      (rows) => groupsOf(rows).map(([k, v]) => [k, g.get(v)]),
      [
        "A dictionary from key to what you need so far.",
        "One pass over the rows.",
        "Sort the keys at the end.",
      ],
      "Sorting the values when one pass is enough.",
    ),
  ),
  ...GROUPS.slice(0, 4).map((g) =>
    one<[number[][], number]>(
      `having-${g.id}`,
      `HAVING ${g.name} of at Least K`,
      "medium",
      2,
      ["grouping", "hashing"],
      `Rows are [key, value]. Return the keys, ascending, for which x is at least \`k\`, where x is ${g.text}.`,
      [
        ["rows", "int[][]", table(2, 4)],
        ["k", "int", whole(1, g.id === "sum" || g.id === "max" ? 40 : 3, 200)],
      ],
      "int[]",
      (rows, k) =>
        groupsOf(rows)
          .filter(([, v]) => g.get(v) >= k)
          .map(([key]) => key),
      [
        "Group first, then filter the groups.",
        "WHERE works on rows, HAVING on groups.",
        "Sort the keys.",
      ],
      "Filtering the rows before grouping.",
    ),
  ),
  one<[number[][], number[][]]>(
    "set-union",
    "UNION",
    "easy",
    2,
    ["sets"],
    "Return the rows that are in `a` or in `b`, each different row once, in any order.",
    [
      ["a", "int[][]", table(2, 3)],
      ["b", "int[][]", table(2, 3)],
    ],
    "int[][]",
    (a, b) => uniq([...a, ...b]),
    [
      "Turn a row into something that can be in a set.",
      "UNION removes repeats, UNION ALL doesn't.",
      "Repeats inside `a` go as well.",
    ],
    "Removing only rows that are on both sides.",
    { any: "order" },
  ),
  one<[number[][], number[][]]>(
    "set-except",
    "EXCEPT",
    "easy",
    2,
    ["sets"],
    "Return the different rows of `a` that aren't in `b`, in any order.",
    [
      ["a", "int[][]", table(1)],
      ["b", "int[][]", table(1)],
    ],
    "int[][]",
    (a, b) => uniq(a).filter((r) => !b.some((s) => pairOf(r, s))),
    [
      "A set of the rows of `b`.",
      "Each row of `a` once.",
      "It isn't symmetric: b EXCEPT a is something else.",
    ],
    "Keeping repeats of `a`.",
    { any: "order" },
  ),
  one<[number[][], number[]]>(
    "divide",
    "Who Has Taken Every Course?",
    "hard",
    2,
    ["relational algebra", "division"],
    "`taken` are pairs [student, course], `required` the courses that are needed. Return, ascending, the students who have taken all of them. (The relational algebra calls it division.)",
    [
      [
        "taken",
        "int[][]",
        made(
          "1 to 300 pairs, students and courses from 1 to 30",
          (r: Rng, big: boolean) =>
            r.many(big ? 280 : r.int(8, 11), () => [r.int(1, big ? 12 : 3), r.int(1, big ? 8 : 4)]),
          [[[1, 1]]],
        ),
      ],
      [
        "required",
        "int[]",
        made(
          "1 to 10 different courses",
          (r: Rng) => [...new Set(r.many(r.int(1, 3), () => r.int(1, 4)))],
          [[1]],
        ),
      ],
    ],
    "int[]",
    (t, need) =>
      [...new Set(t.map((r) => r[0] ?? 0))]
        .sort((a, b) => a - b)
        .filter((s) => need.every((c) => t.some((r) => r[0] === s && r[1] === c))),
    [
      "A set of courses for each student.",
      "Are all required ones in it?",
      "In SQL: count the different required courses and compare, or two NOT EXISTS.",
    ],
    "Comparing the number of courses taken, others included.",
  ),
  one<[number[][]]>(
    "window-rank",
    "RANK, DENSE_RANK, ROW_NUMBER",
    "medium",
    2,
    ["window functions"],
    "`rows` are [department, salary]. Return for each row, in the given order, [rank, dense rank] of its salary within its department, highest first. Equal salaries share both; after a tie, rank skips places and dense rank doesn't.",
    [["rows", "int[][]", table(2, 2)]],
    "int[][]",
    (rows) =>
      rows.map(([d, s = 0]) => {
        const all = rows.filter((r) => r[0] === d).map((r) => r[1] ?? 0);
        return [1 + all.filter((v) => v > s).length, 1 + new Set(all.filter((v) => v > s)).size];
      }),
    [
      "Rank = 1 + how many are higher.",
      "Dense rank = 1 + how many different values are higher.",
      "Sort each department once to be fast.",
    ],
    "Ranking over all departments together.",
  ),
  one<[number[][]]>(
    "window-running",
    "A Running Total per Key",
    "easy",
    2,
    ["window functions"],
    "`rows` are [key, value] in order of time. Return for each row the sum of the values of its key up to and including this row.",
    [["rows", "int[][]", table(2, 3)]],
    "int[]",
    (rows) => {
      const m = new Map<number, number>();
      return rows.map(([k = 0, v = 0]) => {
        m.set(k, (m.get(k) ?? 0) + v);
        return m.get(k) ?? 0;
      });
    },
    [
      "One total for each key.",
      "Add first, then write down.",
      "In SQL: SUM(value) OVER (PARTITION BY key ORDER BY time).",
    ],
    "One total for all keys.",
  ),
  one<[number[][]]>(
    "window-lag",
    "Compared With the One Before",
    "medium",
    2,
    ["window functions"],
    "`rows` are [key, value] in order of time. Return for each row the value minus the value of the row before it with the same key, or 0 for the first one.",
    [["rows", "int[][]", table(2, 3)]],
    "int[]",
    (rows) => {
      const m = new Map<number, number>();
      return rows.map(([k = 0, v = 0]) => {
        const d = v - (m.get(k) ?? v);
        m.set(k, v);
        return d;
      });
    },
    [
      "Remember the last value of each key.",
      "The first one has nothing before it.",
      "In SQL: LAG(value) OVER (PARTITION BY key ORDER BY time).",
    ],
    "Comparing with the row directly above, whatever its key.",
  ),
];

/* ------------------------------------------------------------------------ Inside the machine */

const inside = (): Problem[] => [
  one<[number, number]>(
    "btree-height",
    "How Deep Is the Index?",
    "medium",
    6,
    ["B+ tree", "logarithm"],
    "In a B+ tree every node holds up to `fan` entries: leaves hold `fan` keys, inner nodes point to `fan` children. Return the smallest number of levels (leaves included) with room for `keys` keys.",
    [
      ["keys", "int", whole(1, 5000, 2000000000)],
      ["fan", "int", whole(3, 100, 500)],
    ],
    "int",
    (k, f) => {
      let h = 1,
        room = f;
      while (room < k) {
        room *= f;
        h += 1;
      }
      return h;
    },
    [
      "One level holds fan keys, two hold fan × fan.",
      "Multiply until there's room.",
      "With 200 entries per node, three levels hold eight million keys.",
    ],
    "Halving, as in a binary tree.",
  ),
  one<[number, number, number, number]>(
    "join-cost",
    "Two Ways to Join",
    "medium",
    6,
    ["query plans", "joins"],
    "Table A has `a` pages, B has `b`. A nested loop reads A once and, for every `buffer` pages of A (the last group may be smaller), all of B. A hash join reads and writes both once to split them, then reads both again: 3 × (a + b). Return `[nested, hash]` page reads and writes. `rows` isn't needed for this.",
    [
      ["a", "int", whole(1, 100, 5000)],
      ["b", "int", whole(1, 100, 5000)],
      ["buffer", "int", whole(1, 10, 200)],
      ["rows", "int", whole(1, 1000, 100000)],
    ],
    "int[]",
    (a, b, m) => [a + Math.ceil(a / m) * b, 3 * (a + b)],
    [
      "Groups of A = a / buffer, rounded up.",
      "For each group, B is read completely.",
      "When A fits into the buffer, the nested loop is hard to beat.",
    ],
    "Reading B once for every page of A although a buffer is there.",
  ),
  one<[number, number, number, number]>(
    "index-or-scan",
    "Index or Full Scan?",
    "medium",
    6,
    ["query plans", "indexes"],
    'A table has `pages` pages with `per` rows each. A query wants `match` rows. A full scan reads all pages. The index costs `depth` page reads, and then one read for each matching row. Return "index" if it needs fewer reads than the scan, else "scan".',
    [
      ["pages", "int", whole(10, 1000, 100000)],
      ["per", "int", whole(10, 100, 500)],
      ["match", "int", whole(1, 1200, 1000000)],
      ["depth", "int", whole(1, 4)],
    ],
    "string",
    (p, per, m, d) => (d + Math.min(m, p * per) < p ? "index" : "scan"),
    [
      "Scan: all pages, whatever is wanted.",
      "Index: depth + number of rows.",
      "A query that wants a tenth of the rows usually doesn't use the index.",
    ],
    "Always choosing the index.",
  ),
  one<[string[], string]>(
    "log-redo",
    "After the Crash",
    "hard",
    6,
    ["recovery", "logging"],
    '`log` is what survived a crash: "start 1", "commit 1", and "write 1 x 5 9" (transaction 1 changed x from 5 to 9). Every write is in the log, but the disk may hold any of them. Redo the writes of committed transactions in order, and undo those of the others from the end. Return the value of `item` afterwards, or -1 if the log never writes it.',
    [
      [
        "log",
        "string[]",
        made(
          "1 to 200 entries, values from 0 to 99",
          (r: Rng, big: boolean) => {
            const value: Record<string, number> = { x: 5, y: 7 };
            const n = big ? 12 : 3;
            const out: string[] = [];
            for (let t = 1; t <= n; t += 1) {
              out.push(`start ${t}`);
              for (let i = 0; i < r.int(1, 2); i += 1) {
                const k = r.pick(["x", "y"]),
                  v = r.int(1, 99);
                out.push(`write ${t} ${k} ${value[k]} ${v}`);
                value[k] = v;
              }
              if (t < n && r.next() < 0.99) out.push(`commit ${t}`);
              else if (r.next() < 0.25) out.push(`commit ${t}`);
            }
            return out;
          },
          [
            ["start 1", "write 1 x 5 9"],
            ["start 1", "write 1 x 5 9", "commit 1"],
          ],
        ),
      ],
      ["item", "string", made("x or y", (r: Rng) => r.pick(["x", "y"]), ["x"])],
    ],
    "int",
    (log, item) => {
      const done = new Set(log.filter((l) => l.startsWith("commit")).map((l) => l.split(" ")[1]));
      let v = -1;
      const w = log.map((l) => l.split(" ")).filter((l) => l[0] === "write" && l[2] === item);
      for (const l of w) if (done.has(l[1])) v = Number(l[4]);
      for (const l of [...w].reverse()) if (!done.has(l[1])) v = Number(l[3]);
      return v;
    },
    [
      "First find out who has committed.",
      "Forwards: the new values of the committed ones.",
      "Backwards: the old values of the others.",
    ],
    "Undoing from the front.",
  ),
  one<[number[][], number]>(
    "mvcc",
    "Which Version Do I See?",
    "hard",
    6,
    ["MVCC", "isolation"],
    "Versions of a row are `[created, removed, value]` in `versions`: the times at which it was committed and replaced (0 if it still stands). A transaction that began at `time` sees the version with created ≤ time and (removed = 0 or removed > time). Return its value, or -1.",
    [
      [
        "versions",
        "int[][]",
        made(
          "1 to 100 versions, one after the other",
          (r: Rng, big: boolean) => {
            let t = r.int(1, 5);
            const n = big ? 80 : r.int(2, 4);
            return Array.from({ length: n }, (_, i) => {
              const from = t;
              t += r.int(1, 8);
              return [from, i === n - 1 && r.next() < 0.7 ? 0 : t, r.int(1, 99)];
            });
          },
          [[[3, 0, 7]]],
        ),
      ],
      ["time", "int", whole(1, 18, 700)],
    ],
    "int",
    (v, t) => v.find(([a = 0, b = 0]) => a <= t && (b === 0 || b > t))?.[2] ?? -1,
    [
      "Two conditions for each version.",
      "At the very moment of removal it's already gone.",
      "Readers don't have to wait for writers: that's the point.",
    ],
    "Showing the newest version to an old transaction.",
  ),
  one<[string, string]>(
    "like",
    "How LIKE Works",
    "hard",
    1,
    ["SQL", "patterns"],
    "Return true if `text` matches the SQL pattern `pattern`: % stands for any number of characters (also none), _ for exactly one; everything else for itself, capitals included.",
    [
      [
        "text",
        "string",
        made(
          "0 to 60 letters",
          (r: Rng, big: boolean) =>
            r.many(big ? 50 : r.int(3, 6), () => r.pick(["a", "b", "n"])).join(""),
          ["", "banana"],
        ),
      ],
      [
        "pattern",
        "string",
        made(
          "1 to 30 characters",
          (r: Rng, big: boolean) =>
            r.many(big ? 14 : r.int(2, 4), () => r.pick(["a", "b", "n", "_", "%", "%"])).join(""),
          ["%", "_"],
        ),
      ],
    ],
    "bool",
    (t, p) => new RegExp(`^${p.replace(/%/g, ".*").replace(/_/g, ".")}$`).test(t),
    [
      "Match the first characters, then the rest.",
      "% may take nothing, or one more character.",
      "A table over both lengths avoids doing work twice.",
    ],
    "Finding the pattern somewhere inside: it must match the whole text.",
  ),
  one<[string[]]>(
    "three-valued",
    "NULL Is Not False",
    "medium",
    1,
    ["SQL", "NULL"],
    'SQL knows true ("T"), false ("F") and unknown ("U"). `parts` are joined with AND. Return the result: false if any is false; else unknown if any is unknown; else true.',
    [
      [
        "parts",
        "string[]",
        made(
          '1 to 100 of "T", "F", "U"',
          (r: Rng, big: boolean) =>
            r.many(big ? 60 : r.int(2, 4), () => r.pick(["T", "T", "T", "U", "F"])),
          [["U"], ["F", "U"]],
        ),
      ],
    ],
    "string",
    (l) => (l.includes("F") ? "F" : l.includes("U") ? "U" : "T"),
    [
      "False wins over everything.",
      "Unknown wins over true.",
      "WHERE keeps a row only when the result is true.",
    ],
    "Treating unknown as false inside NOT.",
  ),
  one<[number[], number]>(
    "extendible",
    "Buckets That Split",
    "hard",
    6,
    ["hashing", "indexes"],
    "Keys go into buckets by their last d bits, where d begins at 0 (one bucket) and is the same for all. A bucket holds up to `size` different keys. When a new key would make its bucket too full, d grows by 1 and all keys are shared out anew, until every bucket fits. Return d after all `keys` are in.",
    [
      [
        "keys",
        "int[]",
        made(
          "1 to 200 different numbers from 0 to 1,023",
          (r: Rng, big: boolean) => [
            ...new Set(r.many(big ? 160 : r.int(5, 8), () => r.int(0, big ? 1023 : 40))),
          ],
          [[7]],
        ),
      ],
      ["size", "int", whole(1, 3, 16)],
    ],
    "int",
    (keys, size) => {
      let d = 0;
      for (;;) {
        const c = new Map<number, number>();
        for (const k of keys) c.set(k % 2 ** d, (c.get(k % 2 ** d) ?? 0) + 1);
        if (Math.max(...c.values()) <= size) return d;
        d += 1;
      }
    },
    [
      "The bucket is key % 2^d.",
      "Does the order in which the keys come matter for the final d?",
      "Try d = 0, 1, 2 … until the fullest bucket fits.",
    ],
    "Taking the first bits instead of the last ones.",
  ),
];

export const DBMS_FAMILIES: Family[] = [
  family("dbms", "Dependencies and normal forms", dependencies),
  family("dbms", "Transactions", schedules),
  family("dbms", "What a query does with rows", rowsWork),
  family("dbms", "Inside the machine", inside),
];
