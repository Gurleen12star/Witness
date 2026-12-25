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

/** The parts of large systems, small enough to write: limits, caches, rings, queues and sums on the back of an envelope. */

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
const times = (most = 300, small = 40): Gen<number[]> =>
  made(
    `1 to ${most} whole numbers, never falling: times in seconds`,
    (r: Rng, big: boolean) => {
      let t = r.int(0, 3);
      return r.many(
        big ? most : r.int(7, 10),
        () => (t += r.int(0, Math.max(1, Math.round(small / 9)))),
      );
    },
    [[0], [5, 5, 5]],
  );

/* ------------------------------------------------------------------------------ Estimates */

const estimates = (): Problem[] => [
  one<[number, number, number]>(
    "est-rps",
    "Requests per Second",
    "easy",
    1,
    ["estimates"],
    "`users` people use an app every day, each making `each` requests. The busiest second has `peak` times the average. Return `[average, busiest]` requests per second, the average rounded down first. A day has 86,400 seconds.",
    [
      ["users", "int", whole(10000, 5000000, 20000000)],
      ["each", "int", whole(1, 50, 100)],
      ["peak", "int", whole(2, 5, 10)],
    ],
    "int[]",
    (u, e, p) => {
      const a = Math.floor((u * e) / 86400);
      return [a, a * p];
    },
    [
      "Requests per day = users × each.",
      "Divide by 86,400 (or by 100,000 in your head).",
      "Systems are built for the busiest second.",
    ],
    "Overflowing 32 bits: use a long for the requests of a day.",
  ),
  one<[number, number, number]>(
    "est-storage",
    "How Much Storage?",
    "easy",
    1,
    ["estimates"],
    "`posts` posts of `bytes` bytes arrive each day and are kept `years` years of 365 days. Return the storage in whole gigabytes, rounded up (1 gigabyte = 1,000,000,000 bytes).",
    [
      ["posts", "int", whole(1000, 2000000, 50000000)],
      ["bytes", "int", whole(100, 3000, 100000)],
      ["years", "int", whole(1, 5, 10)],
    ],
    "long",
    (p, b, y) => Math.ceil((p * b * 365 * y) / 1e9),
    [
      "Per day first.",
      "Then × 365 × years.",
      "Then copies: with three replicas it's three times as much.",
    ],
    "Mixing up megabytes and gigabytes.",
  ),
  one<[number, number, number]>(
    "est-servers",
    "How Many Servers?",
    "easy",
    1,
    ["estimates"],
    "At the busiest moment there are `rps` requests per second. One server handles `one` of them, but shouldn't be loaded beyond `percent` percent. Return how many servers are needed, plus one that may fail.",
    [
      ["rps", "int", whole(100, 20000, 1000000)],
      ["one", "int", whole(50, 1000, 5000)],
      ["percent", "int", whole(50, 80)],
    ],
    "int",
    (r, o, p) => Math.ceil((r * 100) / (o * p)) + 1,
    [
      "What one server may really take: one × percent / 100.",
      "Divide and round up.",
      "Avoid decimals: multiply by 100 on the other side.",
    ],
    "Rounding what one server takes, and with it the answer.",
  ),
  one<[number, number, number]>(
    "est-cache",
    "What Does the Cache Save?",
    "medium",
    2,
    ["estimates", "caching"],
    "Of 100 reads, `hit` are answered by the cache in `fast` milliseconds. The others look into the cache as well and then need `slow` milliseconds for the database. Return the time of 100 reads together.",
    [
      ["hit", "int", whole(0, 100)],
      ["fast", "int", whole(1, 5)],
      ["slow", "int", whole(10, 100, 500)],
    ],
    "int",
    (h, f, s) => 100 * f + (100 - h) * s,
    [
      "Every read looks into the cache.",
      "Only the misses go on.",
      "From 90 to 95 hits, the database's load is halved.",
    ],
    "Leaving out the look into the cache for a miss.",
  ),
  one<[number[]]>(
    "est-uptime",
    "Services in a Row",
    "medium",
    6,
    ["availability"],
    "A request passes through several services, one after the other; `up[i]` is the share of time service i works, in tenths of a percent (999 means 99.9%). Return how many of a million requests succeed, rounded down after each service.",
    [
      [
        "up",
        "int[]",
        made(
          "1 to 50 numbers from 900 to 1,000",
          (r: Rng, big: boolean) => r.many(big ? 40 : r.int(2, 4), () => r.int(950, 1000)),
          [[999]],
        ),
      ],
    ],
    "int",
    (u) => u.reduce((n, v) => Math.floor((n * v) / 1000), 1000000),
    [
      "Begin with a million.",
      "Each service lets its share through.",
      "Ten services of 99.9% are only about 99% together.",
    ],
    "Taking the worst service alone, or the average.",
  ),
  one<[number, number]>(
    "est-replicas",
    "Copies Against Failure",
    "medium",
    6,
    ["availability"],
    "One server fails with a chance of 1 in `chance`. Copies fail independently. Return the smallest number of copies so that the chance that all fail at once is at most 1 in `goal`.",
    [
      ["chance", "int", whole(2, 100, 1000)],
      ["goal", "int", whole(10, 1000000, 1000000000)],
    ],
    "int",
    (c, g) => {
      let n = 1,
        p = c;
      while (p < g) {
        p *= c;
        n += 1;
      }
      return n;
    },
    [
      "Two copies fail together 1 in chance × chance.",
      "Multiply until you're there.",
      "In real life they aren't independent: same rack, same bug.",
    ],
    "Adding the chances instead of multiplying.",
  ),
  one<[number, number, number]>(
    "est-bandwidth",
    "Video for Everyone",
    "easy",
    1,
    ["estimates"],
    "`viewers` people watch at the same time, each at `kbps` kilobits a second. The CDN serves `cdn` percent of it. Return how many megabits a second your own servers must send, rounded up (1 megabit = 1,000 kilobits).",
    [
      ["viewers", "int", whole(100, 100000, 1000000)],
      ["kbps", "int", whole(300, 5000)],
      ["cdn", "int", whole(0, 99)],
    ],
    "int",
    (v, k, c) => Math.ceil((v * k * (100 - c)) / 100000),
    [
      "All together: viewers × kbps.",
      "Keep the share the CDN doesn't serve.",
      "Divide by 1,000 for megabits, and by 100 for the percent: once, at the end.",
    ],
    "Rounding twice.",
  ),
];

/* ------------------------------------------------------------------------------ Rate limits */

type Limiter = (at: number[], limit: number, span: number) => boolean[];
const LIMITERS: {
  id: string;
  name: string;
  text: string;
  level: Difficulty;
  run: Limiter;
  hint: string;
}[] = [
  {
    id: "fixed",
    name: "Fixed Window",
    level: "easy",
    text: "Time is cut into windows of `span` seconds, beginning at 0. In each window the first `limit` requests are let through.",
    run: (at, limit, span) => {
      const n = new Map<number, number>();
      return at.map((t) => {
        const w = Math.floor(t / span);
        const c = n.get(w) ?? 0;
        if (c < limit) n.set(w, c + 1);
        return c < limit;
      });
    },
    hint: "window = time / span, rounded down. One counter is enough.",
  },
  {
    id: "log",
    name: "Sliding Log",
    level: "medium",
    text: "A request at time t is let through if fewer than `limit` requests were let through at times greater than t - span.",
    run: (at, limit, span) => {
      const kept: number[] = [];
      return at.map((t) => {
        while (kept.length && (kept[0] ?? 0) <= t - span) kept.shift();
        if (kept.length >= limit) return false;
        kept.push(t);
        return true;
      });
    },
    hint: "A queue of the times that were let through; old ones leave at the front.",
  },
  {
    id: "strict",
    name: "Sliding Log That Counts Everything",
    level: "medium",
    text: "A request at time t is let through if there were fewer than `limit` requests before it at times greater than t - span, refused ones included.",
    run: (at, limit, span) => {
      const seen: number[] = [];
      return at.map((t) => {
        while (seen.length && (seen[0] ?? 0) <= t - span) seen.shift();
        seen.push(t);
        return seen.length <= limit;
      });
    },
    hint: "Every request goes into the queue, so somebody who keeps trying stays locked out.",
  },
  {
    id: "bucket",
    name: "Token Bucket",
    level: "hard",
    text: "A bucket holds up to `limit` tokens and begins full. Every `span` full seconds since time 0 add one token (never above the limit). A request takes a token, or is refused if there's none. Tokens due at a request's time come in first.",
    run: (at, limit, span) => {
      let have = limit,
        last = 0;
      return at.map((t) => {
        const ticks = Math.floor(t / span) - Math.floor(last / span);
        have = Math.min(limit, have + ticks);
        last = t;
        if (!have) return false;
        have -= 1;
        return true;
      });
    },
    hint: "You needn't add tokens every second: work out how many came in since the last request.",
  },
];
const limits = (): Problem[] =>
  LIMITERS.flatMap((l) =>
    [
      {
        id: "through",
        name: "Who Gets Through?",
        text: "Return for each request 1 if it's let through and 0 if not.",
        returns: "int[]" as const,
        get: (b: boolean[]) => b.map(Number),
        hint: "Go through the requests in order and keep the state between them.",
      },
      {
        id: "refused",
        name: "How Many Are Refused?",
        text: "Return how many requests are refused.",
        returns: "int" as const,
        get: (b: boolean[]) => b.filter((x) => !x).length,
        hint: "Count while you decide; there's no need for a second pass.",
      },
    ].map((ask) =>
      one<[number[], number, number]>(
        `limit-${l.id}-${ask.id}`,
        `Rate Limiter, ${l.name}: ${ask.name}`,
        l.level,
        4,
        ["rate limiting", "simulation"],
        [`\`at\` are the times of one user's requests. ${l.text}`, ask.text],
        [
          ["at", "int[]", times()],
          ["limit", "int", whole(1, 4, 20)],
          ["span", "int", whole(2, 9, 60)],
        ],
        ask.returns,
        (at, limit, span) => ask.get(l.run(at, limit, span)),
        [l.hint, ask.hint, "Several requests may come in the same second."],
        "Storing every request forever: what's too old must go.",
      ),
    ),
  );

/* ------------------------------------------------------------------------------ Caches */

type Cached = { hits: number; left: string[]; out: string[] };
const CACHES: {
  id: string;
  name: string;
  text: string;
  level: Difficulty;
  pick: (
    keys: string[],
    s: { used: Map<string, number>; came: Map<string, number>; count: Map<string, number> },
  ) => string;
}[] = [
  {
    id: "lru",
    name: "LRU Cache",
    level: "medium",
    text: "the key whose last use is longest ago",
    pick: (k, s) => [...k].sort((a, b) => (s.used.get(a) ?? 0) - (s.used.get(b) ?? 0))[0] ?? "",
  },
  {
    id: "fifo",
    name: "FIFO Cache",
    level: "easy",
    text: "the key that came in first",
    pick: (k, s) => [...k].sort((a, b) => (s.came.get(a) ?? 0) - (s.came.get(b) ?? 0))[0] ?? "",
  },
  {
    id: "lfu",
    name: "LFU Cache",
    level: "hard",
    text: "the key with the fewest uses since it came in (of several, the one whose last use is longest ago)",
    pick: (k, s) =>
      [...k].sort(
        (a, b) =>
          (s.count.get(a) ?? 0) - (s.count.get(b) ?? 0) ||
          (s.used.get(a) ?? 0) - (s.used.get(b) ?? 0),
      )[0] ?? "",
  },
];
const cached = (reads: string[], size: number, pick: (typeof CACHES)[number]["pick"]): Cached => {
  const s = {
    used: new Map<string, number>(),
    came: new Map<string, number>(),
    count: new Map<string, number>(),
  };
  const run: Cached = { hits: 0, left: [], out: [] };
  reads.forEach((k, i) => {
    if (run.left.includes(k)) run.hits += 1;
    else {
      if (run.left.length === size) {
        const gone = pick(run.left, s);
        run.left = run.left.filter((x) => x !== gone);
        run.out.push(gone);
      }
      run.left.push(k);
      s.came.set(k, i);
      s.count.set(k, 0);
    }
    s.used.set(k, i);
    s.count.set(k, (s.count.get(k) ?? 0) + 1);
  });
  return run;
};
const readsGen: Gen<string[]> = made(
  "1 to 500 keys of lowercase letters",
  (r: Rng, big: boolean) =>
    r.many(big ? 400 : r.int(8, 12), () =>
      big ? `k${r.pick([..."abcdefghijklmnopqrst"])}` : r.pick([..."abcde"]),
    ),
  [["a"], ["a", "a"]],
);
const caches = (): Problem[] => [
  ...CACHES.flatMap((c) =>
    (
      [
        {
          id: "hits",
          name: "Hits",
          text: "Return how many reads find their key in the cache.",
          returns: "int",
          get: (r) => r.hits,
          hint: "The first read of a key is never a hit.",
        },
        {
          id: "left",
          name: "What's Inside at the End?",
          text: "Return the keys in the cache at the end, in alphabetical order.",
          returns: "string[]",
          get: (r) => [...r.left].sort(),
          hint: "Sort only the answer, not the cache.",
        },
        {
          id: "out",
          name: "Who Is Thrown Out?",
          text: "Return the keys in the order in which they're thrown out.",
          returns: "string[]",
          get: (r) => r.out,
          hint: "A key may be thrown out several times.",
        },
      ] satisfies {
        id: string;
        name: string;
        text: string;
        returns: SolveType;
        get: (r: Cached) => JsonValue;
        hint: string;
      }[]
    ).map((ask) =>
      one<[string[], number]>(
        `cache-${c.id}-${ask.id}`,
        `${c.name}: ${ask.name}`,
        c.level,
        2,
        ["caching", c.id === "lru" ? "linked list" : "hashing"],
        [
          `A cache has room for \`size\` keys. Every read of a key that isn't there loads it; if the cache is full, ${c.text} is thrown out first.`,
          ask.text,
        ],
        [
          ["reads", "string[]", readsGen],
          ["size", "int", whole(2, 3, 12)],
        ],
        ask.returns,
        (reads, size) => ask.get(cached(reads, size, c.pick)),
        [
          c.id === "lru"
            ? "In Python an OrderedDict, elsewhere a hash map and a list with links both ways."
            : c.id === "fifo"
              ? "A queue and a set. A hit changes nothing."
              : "Keep a count and the last use for each key.",
          ask.hint,
          "Hit or miss? If it's a miss: is there room?",
        ],
        "Throwing something out on a hit.",
      ),
    ),
  ),
  one<[string[], number]>(
    "cache-ttl",
    "Entries That Expire",
    "medium",
    2,
    ["caching", "TTL"],
    "`reads` are texts \"time key\", in order of time. A key that isn't in the cache is loaded and stays valid for `ttl` seconds: at time + ttl it's no longer valid. Reading doesn't make it last longer. Return how many times the database is asked.",
    [
      [
        "reads",
        "string[]",
        made(
          "1 to 400 texts",
          (r: Rng, big: boolean) => {
            let t = 0;
            return r.many(
              big ? 300 : r.int(6, 9),
              () => `${(t += r.int(0, 6))} ${r.pick([..."abc"])}`,
            );
          },
          [["0 a"], ["0 a", "5 a"]],
        ),
      ],
      ["ttl", "int", whole(2, 9, 60)],
    ],
    "int",
    (reads, ttl) => {
      const until = new Map<string, number>();
      let n = 0;
      for (const x of reads) {
        const [t = "0", k = ""] = x.split(" ");
        if (!((until.get(k) ?? -1) > Number(t))) {
          n += 1;
          until.set(k, Number(t) + ttl);
        }
      }
      return n;
    },
    [
      "Store for each key until when it's valid.",
      "Compare with the time of the read.",
      "A short ttl means fresher data and more load.",
    ],
    "Extending the time at every read.",
  ),
  one<[string[], string]>(
    "cache-stale",
    "Read From a Stale Cache",
    "hard",
    2,
    ["caching", "consistency"],
    '`steps` are "write k 5" (the database gets the new value), "read k" (from the cache if the key is there, otherwise from the database, and then it\'s put into the cache) and "drop k" (the key is removed from the cache). A key that was never written has the value 0. `mode` is "aside" (a write changes only the database) or "through" (a write also puts the value into the cache). Return how many reads give an old value.',
    [
      [
        "steps",
        "string[]",
        made(
          "1 to 300 steps",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(6, 9), () => {
              const k = r.pick(["a", "b"]);
              return r.next() < 0.4
                ? `write ${k} ${r.int(1, 9)}`
                : r.next() < 0.85
                  ? `read ${k}`
                  : `drop ${k}`;
            }),
          [["read a"], ["read a", "write a 5", "read a"]],
        ),
      ],
      [
        "mode",
        "string",
        made('"aside" or "through"', (r: Rng) => (r.next() < 0.8 ? "aside" : "through"), [
          "aside",
          "through",
        ]),
      ],
    ],
    "int",
    (steps, mode) => {
      const db = new Map<string, number>(),
        c = new Map<string, number>();
      let old = 0;
      for (const s of steps) {
        const [what, k = "", v] = s.split(" ");
        if (what === "write") {
          db.set(k, Number(v));
          if (mode === "through") c.set(k, Number(v));
        } else if (what === "drop") c.delete(k);
        else {
          const now = db.get(k) ?? 0;
          if (!c.has(k)) c.set(k, now);
          if (c.get(k) !== now) old += 1;
        }
      }
      return old;
    },
    [
      "Two dictionaries: the database and the cache.",
      "Compare what a read gives with what's in the database.",
      "That's why a write is usually followed by a drop.",
    ],
    "Counting a read as old although the value happens to be equal.",
  ),
];

/* ------------------------------------------------------------------------- Spreading the load */

const servers: Gen<number> = whole(2, 4, 20);
const loads: Gen<number[]> = made(
  "1 to 300 whole numbers from 1 to 100",
  (r: Rng, big: boolean) => r.many(big ? 250 : r.int(6, 9), () => r.int(1, big ? 100 : 9)),
  [[1], [5, 5]],
);
const ringOwner = (nodes: number[], key: number) => {
  const s = [...nodes].sort((a, b) => a - b);
  return s.find((n) => n >= key) ?? s[0] ?? 0;
};
const ringGen: Gen<number[]> = made(
  "1 to 100 different places from 0 to 999",
  (r: Rng, big: boolean) => {
    const s = new Set<number>();
    while (s.size < (big ? 60 : r.int(3, 4))) s.add(r.int(0, big ? 999 : 99));
    return [...s];
  },
  [[50]],
);
const keysGen: Gen<number[]> = made(
  "1 to 500 numbers from 0 to 999",
  (r: Rng, big: boolean) => r.many(big ? 400 : r.int(5, 8), () => r.int(0, big ? 999 : 99)),
  [[0], [999]],
);
const spread = (): Problem[] => [
  one<[number, number[]]>(
    "lb-robin",
    "Round Robin",
    "easy",
    4,
    ["load balancing"],
    "Requests with the costs `costs` go to `servers` servers in turn: the first to server 0, the next to server 1, and so on. Return the total cost each server gets.",
    [
      ["servers", "int", servers],
      ["costs", "int[]", loads],
    ],
    "int[]",
    (n, c) => {
      const out = Array.from({ length: n }, () => 0);
      c.forEach((v, i) => {
        out[i % n] = (out[i % n] ?? 0) + v;
      });
      return out;
    },
    [
      "The remainder of the index says which server.",
      "One total for each server.",
      "It's fair in number, not in cost.",
    ],
    "Beginning with server 1.",
  ),
  one<[number, number[]]>(
    "lb-least",
    "To the Least Loaded",
    "medium",
    4,
    ["load balancing", "heap"],
    "Requests with the costs `costs` come one after the other. Each goes to the server with the smallest total cost so far (of equal ones, the smallest number). Return the server of each request.",
    [
      ["servers", "int", servers],
      ["costs", "int[]", loads],
    ],
    "int[]",
    (n, c) => {
      const t = Array.from({ length: n }, () => 0);
      return c.map((v) => {
        const i = t.indexOf(Math.min(...t));
        t[i] = (t[i] ?? 0) + v;
        return i;
      });
    },
    [
      "A heap of (total, number).",
      "Take the top, add the cost, put it back.",
      "Real balancers count open connections instead.",
    ],
    "Forgetting to add the cost before the next choice.",
  ),
  one<[number[], number]>(
    "lb-weighted",
    "Weighted Round Robin",
    "medium",
    4,
    ["load balancing"],
    "Server i has the weight `weights[i]`. In each round, server 0 gets weights[0] requests in a row, then server 1 gets weights[1], and so on; then it begins anew. Return which server gets request number `k`, counted from 0.",
    [
      [
        "weights",
        "int[]",
        made(
          "1 to 100 numbers from 1 to 50",
          (r: Rng, big: boolean) => r.many(big ? 80 : r.int(3, 4), () => r.int(1, big ? 50 : 4)),
          [[1]],
        ),
      ],
      ["k", "int", whole(0, 40, 1000000000)],
    ],
    "int",
    (w, k) => {
      let left = k % sum(w);
      for (let i = 0; i < w.length; i += 1) {
        left -= w[i] ?? 0;
        if (left < 0) return i;
      }
      return 0;
    },
    [
      "One round has as many requests as the sum of the weights.",
      "Take the remainder.",
      "Then walk along the weights, or use prefix sums and binary search.",
    ],
    "Simulating a thousand million requests.",
  ),
  one<[number[], number[]]>(
    "ring-owner",
    "The Hash Ring",
    "medium",
    3,
    ["consistent hashing", "binary search"],
    "Servers stand on a ring with the places 0 to 999, at `nodes`. A key belongs to the first server at or after its own place; behind the last server the ring begins anew. Return the place of the server for each of the `keys`.",
    [
      ["nodes", "int[]", ringGen],
      ["keys", "int[]", keysGen],
    ],
    "int[]",
    (n, k) => k.map((x) => ringOwner(n, x)),
    [
      "Sort the servers.",
      "Binary search for the first one that's ≥ the key.",
      "None? Then it's the first server of the ring.",
    ],
    "Choosing the nearest server in either direction.",
  ),
  one<[number[], number[], number]>(
    "ring-moved",
    "A Server Joins: Who Moves?",
    "medium",
    3,
    ["consistent hashing"],
    "Servers stand on a ring with the places 0 to 999, at `nodes`; a key belongs to the first server at or after its place, going round. A new server joins at place `join`. Return how many of the `keys` get another server.",
    [
      ["nodes", "int[]", ringGen],
      ["keys", "int[]", keysGen],
      ["join", "int", whole(0, 99, 999)],
    ],
    "int",
    (n, k, j) => k.filter((x) => ringOwner(n, x) !== ringOwner([...n, j], x)).length,
    [
      "Only keys between the server before and the new one move.",
      "All others stay: that's why the ring is used.",
      "Compare the owner before and after.",
    ],
    "Expecting that all keys move, as with key % servers.",
  ),
  one<[number, number[]]>(
    "shard-moved",
    "What a Plain Modulo Costs",
    "easy",
    3,
    ["sharding"],
    "Keys are on server key % `servers`. One more server is added, and now they belong to key % (servers + 1). Return how many of the `keys` have to move.",
    [
      ["servers", "int", servers],
      ["keys", "int[]", keysGen],
    ],
    "int",
    (n, k) => k.filter((x) => x % n !== x % (n + 1)).length,
    ["Two remainders for each key.", "Count those that differ.", "It's nearly all of them."],
    "Counting only the keys that go to the new server.",
  ),
  one<[number[], number]>(
    "shard-hot",
    "The Hot Shard",
    "medium",
    3,
    ["sharding"],
    "Key i is asked for `reads[i]` times and lives on shard i % `shards`. Return `[shard, reads]` of the busiest shard; of equal ones, the smallest number.",
    [
      ["reads", "int[]", loads],
      ["shards", "int", whole(2, 4, 30)],
    ],
    "int[]",
    (l, n) => {
      const t = Array.from({ length: n }, () => 0);
      l.forEach((v, i) => {
        t[i % n] = (t[i % n] ?? 0) + v;
      });
      const m = Math.max(...t);
      return [t.indexOf(m), m];
    },
    [
      "One total for each shard.",
      "Then the largest.",
      "A single famous key can't be spread by sharding: it needs copies.",
    ],
    "Looking for the busiest key instead of the busiest shard.",
  ),
  one<[number[], number]>(
    "shard-range",
    "Shards by Range",
    "medium",
    3,
    ["sharding", "binary search"],
    "Shard 0 holds keys below `borders[0]`, shard 1 those from borders[0] to below borders[1], and so on; the last shard holds everything from the last border on. The borders are in ascending order. Return the shard of `key`.",
    [
      [
        "borders",
        "int[]",
        made(
          "1 to 300 different numbers from 1 to 100,000, ascending",
          (r: Rng, big: boolean) => {
            const s = new Set<number>();
            while (s.size < (big ? 250 : r.int(3, 5))) s.add(r.int(1, big ? 100000 : 60));
            return [...s].sort((a, b) => a - b);
          },
          [[10]],
        ),
      ],
      ["key", "int", whole(0, 70, 120000)],
    ],
    "int",
    (b, k) => b.filter((x) => x <= k).length,
    [
      "How many borders are ≤ the key?",
      "Binary search finds that in O(log n).",
      "Ranges make “from A to B” quick, and new keys all land on the last shard.",
    ],
    "Putting a key that equals a border into the shard before it.",
  ),
];

/* --------------------------------------------------------------------- Ids, queues and copies */

const B62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const more = (): Problem[] => [
  one<[number]>(
    "short-code",
    "A Short Link",
    "easy",
    5,
    ["encoding", "ids"],
    `A link shortener turns the number of a link into a short code: base 62 with the digits "${B62}". Return the code of \`id\`.`,
    [["id", "long", whole(0, 5000000, 900000000000)]],
    "string",
    (id) => {
      let n = id,
        s = "";
      do {
        s = (B62[n % 62] ?? "") + s;
        n = Math.floor(n / 62);
      } while (n);
      return s;
    },
    [
      "The remainder by 62 is the last character.",
      "Divide by 62 and go on.",
      "Seven characters are enough for 3,500,000,000,000 links.",
    ],
    "Returning nothing for 0.",
  ),
  one<[string]>(
    "short-back",
    "Back to the Number",
    "easy",
    5,
    ["encoding", "ids"],
    `Short codes are numbers in base 62 with the digits "${B62}". Return the number of the \`code\`.`,
    [
      [
        "code",
        "string",
        made(
          "1 to 7 of these characters",
          (r: Rng, big: boolean) =>
            r.many(big ? 7 : r.int(1, 4), () => B62[r.int(0, 61)] ?? "0").join(""),
          ["0", "Z"],
        ),
      ],
    ],
    "long",
    (c) => [...c].reduce((n, x) => n * 62 + B62.indexOf(x), 0),
    [
      "Read from the left.",
      "result = result × 62 + digit.",
      "The digit is the character's place in the alphabet.",
    ],
    "Using a number type that's too small for seven characters.",
  ),
  one<[number, number, number]>(
    "snowflake",
    "An Id Without Asking Anyone",
    "medium",
    5,
    ["ids", "bits"],
    "Each server makes ids alone: id = `time` × 2^12 + `server` × 2^7 + `count`, where server is below 32 and count below 128. Return the id.",
    [
      ["time", "int", whole(1, 5000, 100000000)],
      ["server", "int", whole(0, 31)],
      ["count", "int", whole(0, 127)],
    ],
    "long",
    (t, s, c) => t * 4096 + s * 128 + c,
    [
      "Three fields side by side in one number.",
      "2^12 = 4096, 2^7 = 128.",
      "Newer ids are larger, so sorting by id is sorting by time.",
    ],
    "Shifting beyond 32 bits in a language where numbers end there.",
  ),
  one<[number]>(
    "snowflake-read",
    "Read an Id",
    "medium",
    5,
    ["ids", "bits"],
    "An id was built as time × 2^12 + server × 2^7 + count, with server below 32 and count below 128. Return `[time, server, count]`.",
    [["id", "long", whole(1, 90000000, 400000000000)]],
    "int[]",
    (id) => [Math.floor(id / 4096), Math.floor(id / 128) % 32, id % 128],
    [
      "The count is the remainder by 128.",
      "Divide by 128, then the server is the remainder by 32.",
      "What's left is the time.",
    ],
    "Reading the fields from the wrong end.",
  ),
  one<[string[]]>(
    "queue-once",
    "At Least Once",
    "easy",
    4,
    ["queues", "idempotence"],
    'A queue delivers messages at least once, so some come again. `messages` are texts "id amount". Return the sum of the amounts if every id counts once, the first time.',
    [
      [
        "messages",
        "string[]",
        made(
          "1 to 400 texts",
          (r: Rng, big: boolean) =>
            r.many(big ? 300 : r.int(5, 8), () => {
              const id = r.int(1, big ? 200 : 5);
              return `m${id} ${id * 7 + 3}`;
            }),
          [["m1 10"], ["m1 10", "m1 10"]],
        ),
      ],
    ],
    "int",
    (m) => {
      const seen = new Set<string>();
      let t = 0;
      for (const x of m) {
        const [id = "", v] = x.split(" ");
        if (!seen.has(id)) {
          seen.add(id);
          t += Number(v);
        }
      }
      return t;
    },
    [
      "A set of the ids you've handled.",
      "Skip a message whose id is in it.",
      "In a database: a unique key on the id, in the same transaction.",
    ],
    "Comparing amounts instead of ids.",
  ),
  one<[number[], number, number]>(
    "queue-lag",
    "The Queue Grows",
    "medium",
    4,
    ["queues", "simulation"],
    "In second i, `arrive[i]` messages arrive. `workers` workers handle `each` messages a second each, from the same second on. Return `[longest queue at the end of a second, seconds after the last one until it's empty]`.",
    [
      [
        "arrive",
        "int[]",
        made(
          "1 to 500 numbers from 0 to 1,000",
          (r: Rng, big: boolean) => r.many(big ? 400 : r.int(4, 7), () => r.int(0, big ? 300 : 30)),
          [[0], [50]],
        ),
      ],
      ["workers", "int", whole(1, 3, 20)],
      ["each", "int", whole(1, 6, 20)],
    ],
    "int[]",
    (a, w, e) => {
      let q = 0,
        most = 0;
      for (const n of a) {
        q = Math.max(0, q + n - w * e);
        most = Math.max(most, q);
      }
      return [most, Math.ceil(q / (w * e))];
    },
    [
      "queue = queue + arriving - handled, never below 0.",
      "Keep the longest.",
      "After the last second only the workers matter.",
    ],
    "Letting the queue go below 0, as if workers could work ahead.",
  ),
  one<[number, number, number]>(
    "quorum",
    "Read What Was Written",
    "easy",
    6,
    ["replication", "quorum"],
    "Data has `n` copies. A write waits for `w` of them, a read asks `r`. Return `[1 if a read surely sees the last write else 0, copies that may fail so that writes still work, copies that may fail so that reads still work]`.",
    [
      ["n", "int", whole(1, 5, 9)],
      ["w", "int", whole(1, 5, 9)],
      ["r", "int", whole(1, 5, 9)],
    ],
    "int[]",
    (n, w, r) => [w + r > n ? 1 : 0, n - w, n - r],
    [
      "Two groups must share a copy.",
      "They surely do if w + r > n.",
      "The price of a large w: fewer copies may fail.",
    ],
    "Testing w + r ≥ n.",
    { fit: ([n, w, r]) => [n, Math.min(n, w), Math.min(n, r)] },
  ),
  one<[number[]]>(
    "majority",
    "Who Is the Leader?",
    "medium",
    6,
    ["consensus"],
    "`votes[i]` is the candidate that server i votes for, or -1 for no vote. A leader needs more than half of all servers, also of those that didn't vote. Return the leader, or -1.",
    [
      [
        "votes",
        "int[]",
        made(
          "1 to 301 numbers from -1 to 9",
          (r: Rng, big: boolean) => {
            const top = r.int(0, 3);
            return r.many(big ? 251 : r.int(3, 7), () => (r.next() < 0.55 ? top : r.int(-1, 3)));
          },
          [[0], [-1]],
        ),
      ],
    ],
    "int",
    (v) => {
      const c = new Map<number, number>();
      for (const x of v) c.set(x, (c.get(x) ?? 0) + 1);
      return [...c].find(([k, n]) => k >= 0 && 2 * n > v.length)?.[0] ?? -1;
    },
    [
      "Count the votes.",
      "Compare with half of all servers.",
      "Two leaders at once are impossible: two majorities share a server.",
    ],
    "Taking the candidate with the most votes, without a majority.",
  ),
  one<[string[], number, number]>(
    "breaker",
    "The Circuit Breaker",
    "hard",
    6,
    ["resilience", "simulation"],
    '`calls` are texts "time ok" or "time fail": when a call is made, and how it would end. After `trip` failures in a row (of calls that really went out), the breaker opens at that time: calls before that time + `rest` are refused. The first call from then on is let through as a test: if it fails, the breaker opens again at once; if it\'s fine, everything goes on normally and the count of failures is 0. Return how many calls are refused.',
    [
      [
        "calls",
        "string[]",
        made(
          "1 to 300 texts, in order of time",
          (r: Rng, big: boolean) => {
            let t = 0;
            return r.many(
              big ? 250 : r.int(8, 11),
              () => `${(t += r.int(0, 4))} ${r.next() < 0.45 ? "ok" : "fail"}`,
            );
          },
          [["0 ok"], ["0 fail", "1 fail"]],
        ),
      ],
      ["trip", "int", whole(1, 3, 5)],
      ["rest", "int", whole(3, 9, 60)],
    ],
    "int",
    (calls, trip, rest) => {
      let row = 0,
        until = -1,
        test = false,
        no = 0;
      for (const x of calls) {
        const [a = "0", how] = x.split(" ");
        const t = Number(a);
        if (t < until) {
          no += 1;
          continue;
        }
        if (until >= 0) {
          test = true;
          until = -1;
        }
        if (how === "ok") {
          row = 0;
          test = false;
        } else {
          row += 1;
          if (test || row >= trip) {
            until = t + rest;
            row = 0;
          }
        }
      }
      return no;
    },
    [
      "Three states: closed, open, and trying.",
      "While it's open, calls don't count as failures.",
      "One failed test opens it again, whatever `trip` is.",
    ],
    "Counting refused calls as failures.",
  ),
  one<[number, number, number]>(
    "backoff",
    "Wait Longer Each Time",
    "easy",
    6,
    ["resilience"],
    "A failed call is tried again after `base` milliseconds, then after twice as long, and so on, but never waiting more than `cap`. Return the waiting times before each of the `tries` new tries.",
    [
      ["base", "int", whole(50, 400, 1000)],
      ["cap", "int", whole(500, 5000, 60000)],
      ["tries", "int", whole(1, 6, 20)],
    ],
    "int[]",
    (b, c, n) => Array.from({ length: n }, (_, i) => Math.min(c, b * 2 ** i)),
    [
      "Double after each try.",
      "Compare with the cap.",
      "In real systems add some chance, or all clients come back at the same moment.",
    ],
    "Doubling the capped value and letting it overflow.",
  ),
  one<[number[][], number]>(
    "feed",
    "Merge the Feeds",
    "medium",
    5,
    ["feeds", "heap"],
    "`posts[i]` are the times of the posts of person i you follow, the newest first. Return the `k` newest times of all of them, the newest first (or all, if there are fewer).",
    [
      [
        "posts",
        "int[][]",
        made(
          "1 to 100 lists of 1 to 100 times, each in descending order",
          (r: Rng, big: boolean) =>
            r.many(big ? 60 : 3, () =>
              r
                .many(big ? 60 : r.int(2, 4), () => r.int(1, big ? 100000 : 60))
                .sort((a, b) => b - a),
            ),
          [[[5]]],
        ),
      ],
      ["k", "int", whole(1, 6, 50)],
    ],
    "int[]",
    (p, k) =>
      p
        .flat()
        .sort((a, b) => b - a)
        .slice(0, k),
    [
      "One pointer for each list.",
      "A heap of the fronts gives the newest next.",
      "You only touch about k posts, however long the lists are.",
    ],
    "Sorting every post of everyone for the ten that are shown.",
  ),
  one<[string[], string, number]>(
    "suggest",
    "Suggestions While Typing",
    "medium",
    5,
    ["autocomplete", "trie"],
    '`searches` are texts "count word". Return the up to `k` words that begin with `typed`, the most frequent first, equal counts by alphabet.',
    [
      [
        "searches",
        "string[]",
        made(
          "1 to 300 texts with different words",
          (r: Rng, big: boolean) => {
            const s = new Set<string>();
            while (s.size < (big ? 200 : 6))
              s.add(
                r.pick(["ca", "ca", "do", "de"]) +
                  r.many(r.int(1, big ? 5 : 2), () => r.pick([..."rtnes"])).join(""),
              );
            return [...s].map((w) => `${r.int(1, 9)} ${w}`);
          },
          [["3 cat"]],
        ),
      ],
      [
        "typed",
        "string",
        made("1 or 2 letters", (r: Rng) => r.pick(["c", "ca", "d", "de"]), ["c", "x"]),
      ],
      ["k", "int", whole(1, 3, 10)],
    ],
    "string[]",
    (l, t, k) =>
      l
        .map((x) => x.split(" ") as [string, string])
        .filter(([, w]) => w.startsWith(t))
        .sort((a, b) => Number(b[0]) - Number(a[0]) || (a[1] < b[1] ? -1 : 1))
        .slice(0, k)
        .map(([, w]) => w),
    [
      "Filter by the beginning.",
      "Sort by (-count, word).",
      "At scale: store the best k at each node of a trie.",
    ],
    "Sorting the counts as texts.",
  ),
  one<[number[], number, number]>(
    "page-cursor",
    "The Next Page",
    "easy",
    5,
    ["APIs", "pagination"],
    "`ids` are the ids of posts in descending order, the newest first. The client has seen everything down to and including the id `cursor` (0 means nothing yet). Return the next `size` ids. New posts at the front must not shift the pages.",
    [
      [
        "ids",
        "int[]",
        made(
          "1 to 500 different numbers, in descending order",
          (r: Rng, big: boolean) => {
            const s = new Set<number>();
            while (s.size < (big ? 400 : r.int(6, 9))) s.add(r.int(1, big ? 9999 : 60));
            return [...s].sort((a, b) => b - a);
          },
          [[7]],
        ),
      ],
      ["cursor", "int", whole(0, 60, 9999)],
      ["size", "int", whole(1, 4, 50)],
    ],
    "int[]",
    (ids, c, n) => ids.filter((x) => c === 0 || x < c).slice(0, n),
    [
      "Ids below the cursor come next.",
      "The cursor's own post may have been deleted meanwhile.",
      "WHERE id < cursor ORDER BY id DESC LIMIT size uses an index; OFFSET doesn't.",
    ],
    "Looking for the place of the cursor: it may be gone.",
  ),
  one<[number[], number[], number]>(
    "bloom",
    "Surely Not There",
    "hard",
    5,
    ["Bloom filter", "hashing"],
    "A Bloom filter has `size` bits, all 0. Adding x sets the bits x % size and (7x + 3) % size. All numbers in `added` are added. Return for each number in `asked` 1 if it may be there (both bits are set), and 0 if it's surely not.",
    [
      [
        "added",
        "int[]",
        made(
          "1 to 200 numbers from 0 to 9,999",
          (r: Rng, big: boolean) => r.many(big ? 60 : r.int(2, 4), () => r.int(0, big ? 9999 : 99)),
          [[5]],
        ),
      ],
      [
        "asked",
        "int[]",
        made(
          "1 to 200 numbers from 0 to 9,999",
          (r: Rng, big: boolean) =>
            r.many(big ? 180 : r.int(5, 7), () => r.int(0, big ? 9999 : 99)),
          [[5]],
        ),
      ],
      ["size", "int", whole(8, 20, 1009)],
    ],
    "int[]",
    (a, q, m) => {
      const s = new Set(a.flatMap((x) => [x % m, (7 * x + 3) % m]));
      return q.map((x) => Number(s.has(x % m) && s.has((7 * x + 3) % m)));
    },
    [
      "A set of the bits that are on.",
      "Both must be on for a “maybe”.",
      "It can be wrong with “maybe”, never with “no”.",
    ],
    "Asking for one of the bits only.",
  ),
];

export const SYS_FAMILIES: Family[] = [
  family("sys_design", "On the back of an envelope", estimates),
  family("sys_design", "Rate limiters", limits),
  family("sys_design", "Caches", caches),
  family("sys_design", "Load balancers and shards", spread),
  family("sys_design", "Ids, queues and copies", more),
];
