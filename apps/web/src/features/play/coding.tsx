import { again, Boxes, Choice, concept, list, num, Slide } from "./kit";

const SORTED = [3, 8, 12, 17, 21, 26, 34, 41, 55, 63];
type Search = { target: number; low: number; high: number; looks: number };
const freshSearch = (target: number): Search => ({
  target,
  low: 0,
  high: SORTED.length - 1,
  looks: 0,
});
const middle = (s: Search) => Math.floor((s.low + s.high) / 2);
const search = concept<Search>({
  id: "binary-search",
  title: "Binary search",
  blurb: "In a sorted list one look throws half of it away. Choose a number and count the looks.",
  formula: "looks ≤ ⌈log₂(n + 1)⌉",
  hint: "Choose what to look for, then press Play or Step.",
  language: "python",
  code: `def binary_search(a, target):
    low, high = 0, len(a) - 1
    while low <= high:
        mid = (low + high) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
  goals: [
    ["Find a number in the first look", (s) => s.looks === 0 && SORTED[middle(s)] === s.target],
    ["Find one that needs 4 looks", (s) => s.looks === 3 && SORTED[middle(s)] === s.target],
  ],
  start: freshSearch(41),
  every: 1300,
  tick: (s) => {
    const mid = middle(s);
    const value = SORTED[mid] ?? 0;
    if (value === s.target || s.low > s.high) return freshSearch(s.target);
    return value < s.target
      ? { ...s, low: mid + 1, looks: s.looks + 1 }
      : { ...s, high: mid - 1, looks: s.looks + 1 };
  },
  lines: (s) => {
    const value = SORTED[middle(s)] ?? 0;
    return value === s.target ? [5, 6] : value < s.target ? [7, 8] : [9, 10];
  },
  View: ({ s, set }) => {
    const mid = middle(s);
    return (
      <div className="grid gap-3">
        <Boxes
          items={SORTED}
          onPick={(i) => set(freshSearch(SORTED[i] ?? 0))}
          tone={(i) =>
            i === mid
              ? SORTED[mid] === s.target
                ? "hit"
                : "now"
              : i < s.low || i > s.high
                ? "off"
                : undefined
          }
          under={(i) =>
            [i === s.low && "low", i === mid && "mid", i === s.high && "high"]
              .filter(Boolean)
              .join(" ")
          }
        />
        <p className="text-center text-[0.8125rem] text-muted">
          Looking for <b className="font-mono text-ink">{s.target}</b>. Looks so far:{" "}
          <b className="font-mono text-ink">{s.looks + 1}</b>
        </p>
      </div>
    );
  },
  call: ({ target }) => `binary_search(a, ${String(target)})`,
  out: (s) =>
    SORTED[middle(s)] === s.target
      ? String(middle(s))
      : `a[${String(middle(s))}] = ${String(SORTED[middle(s)])}, go on`,
});

const PAIR = [1, 3, 4, 6, 8, 11, 15];
type Two = { k: number; l: number; r: number };
const pointers = concept<Two>({
  id: "two-pointers",
  title: "Two pointers",
  blurb:
    "Two fingers start at the ends. Whether the sum is too small or too large says which one moves.",
  formula: "n − 1 moves instead of n(n − 1) ÷ 2 pairs",
  hint: "Choose the sum to find, then press Play.",
  language: "python",
  code: `def pair_with_sum(a, k):
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == k:
            return a[l], a[r]
        if s < k:
            l += 1
        else:
            r -= 1`,
  goals: [
    ["Find a pair", ({ k, l, r }) => l < r && (PAIR[l] ?? 0) + (PAIR[r] ?? 0) === k],
    ["Find a sum that no pair gives", ({ l, r }) => l >= r],
  ],
  start: { k: 14, l: 0, r: PAIR.length - 1 },
  every: 1200,
  tick: (s) => {
    const sum = (PAIR[s.l] ?? 0) + (PAIR[s.r] ?? 0);
    if (sum === s.k || s.l >= s.r) return { ...s, l: 0, r: PAIR.length - 1 };
    return sum < s.k ? { ...s, l: s.l + 1 } : { ...s, r: s.r - 1 };
  },
  lines: (s) => {
    const sum = (PAIR[s.l] ?? 0) + (PAIR[s.r] ?? 0);
    return s.l >= s.r ? [3] : sum === s.k ? [5, 6] : sum < s.k ? [7, 8] : [9, 10];
  },
  View: ({ s, set }) => {
    const found = s.l < s.r && (PAIR[s.l] ?? 0) + (PAIR[s.r] ?? 0) === s.k;
    return (
      <div className="grid gap-3">
        <Boxes
          items={PAIR}
          tone={(i) =>
            i === s.l || i === s.r
              ? found
                ? "hit"
                : "now"
              : i < s.l || i > s.r
                ? "off"
                : undefined
          }
          under={(i) => (i === s.l && i === s.r ? "l r" : i === s.l ? "l" : i === s.r ? "r" : "")}
        />
        <Slide
          label="Sum k"
          min={4}
          max={26}
          value={s.k}
          onChange={(k) => set({ k, l: 0, r: PAIR.length - 1 })}
        />
      </div>
    );
  },
  call: ({ k }) => `pair_with_sum(a, ${String(k)})`,
  out: ({ k, l, r }) => {
    const [a, b] = [PAIR[l] ?? 0, PAIR[r] ?? 0];
    return l >= r
      ? "None"
      : a + b === k
        ? `(${String(a)}, ${String(b)})`
        : `${String(a)} + ${String(b)} = ${String(a + b)}`;
  },
});

const NAMES = ["asha", "ravi", "meena", "kabir", "zoya", "dev", "tara", "om"];
const code = (name: string) => [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 100000, 7);
const hashing = concept<{ n: number; size: number }>({
  id: "hashing",
  title: "A hash table",
  blurb:
    "The key itself says which bucket to open. With too few buckets, names pile up and the look-up slows down.",
  formula: "bucket = hash(key) mod size;  load α = n ÷ size",
  hint: "Add names, then change the number of buckets.",
  language: "python",
  code: `def put(table, key, value):
    i = hash(key) % len(table)
    for pair in table[i]:
        if pair[0] == key:
            pair[1] = value
            return
    table[i].append([key, value])`,
  goals: [
    [
      "Give every name its own bucket",
      ({ n, size }) =>
        n > 3 && new Set(NAMES.slice(0, n).map((name) => code(name) % size)).size === n,
    ],
    ["Bring the load above 2", ({ n, size }) => n / size > 2],
  ],
  start: { n: 5, size: 7 },
  lines: () => [2, 7],
  View: ({ s, set }) => (
    <div className="grid gap-3">
      <ol className="grid gap-1 text-[0.8125rem]">
        {Array.from({ length: s.size }, (_, i) => (
          <li key={i} className="flex min-h-7 items-center gap-2">
            <span className="w-5 text-right font-mono text-muted">{i}</span>
            <span className="flex min-h-7 flex-1 flex-wrap gap-1 rounded-md border border-line bg-canvas p-0.5">
              {NAMES.slice(0, s.n)
                .filter((name) => code(name) % s.size === i)
                .map((name, k) => (
                  <span
                    key={name}
                    className={`rounded px-1.5 font-mono ${k ? "bg-signal text-on-signal" : "bg-signal-soft"}`}
                  >
                    {name}
                  </span>
                ))}
            </span>
          </li>
        ))}
      </ol>
      <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        <Slide label="Names" min={1} max={8} value={s.n} onChange={(n) => set({ ...s, n })} />
        <Slide
          label="Buckets"
          min={2}
          max={9}
          value={s.size}
          onChange={(size) => set({ ...s, size })}
        />
      </div>
    </div>
  ),
  call: ({ n, size }) => `hash("${NAMES[n - 1] ?? ""}") % ${String(size)}`,
  out: ({ n, size }) =>
    `bucket ${String(code(NAMES[n - 1] ?? "") % size)}   load α = ${num(n / size)}`,
});

const stack = concept<{ items: string[]; next: number }>({
  id: "stack",
  title: "A stack",
  blurb: "Last in, first out, like plates. Only the top can be touched.",
  formula: "push, pop and top: O(1)",
  hint: "Push a few, then pop. Which one leaves first?",
  language: "python",
  code: `stack = []

def push(x):
    stack.append(x)

def pop():
    return stack.pop()`,
  goals: [
    ["Empty the stack", ({ items }) => items.length === 0],
    ["Fill it with 6 plates", ({ items }) => items.length === 6],
  ],
  start: { items: ["A", "B", "C"], next: 3 },
  lines: ({ items }) => (items.length > 3 ? [4] : [7]),
  View: ({ s, set }) => (
    <div className="grid justify-items-center gap-3">
      <ol className="flex h-44 w-40 flex-col-reverse gap-1 rounded-b-xl border-2 border-t-0 border-line-strong p-2">
        {s.items.map((item, i) => (
          <li
            key={item}
            className={`grid h-6 place-items-center rounded-md font-mono text-[0.8125rem] font-semibold ${i === s.items.length - 1 ? "bg-signal text-on-signal" : "bg-surface-strong"}`}
          >
            {item}
          </li>
        ))}
      </ol>
      <div className="flex gap-2">
        <button
          type="button"
          className={again}
          disabled={s.items.length >= 6}
          onClick={() =>
            set({ items: [...s.items, String.fromCharCode(65 + (s.next % 26))], next: s.next + 1 })
          }
        >
          push
        </button>
        <button
          type="button"
          className={again}
          disabled={!s.items.length}
          onClick={() => set({ ...s, items: s.items.slice(0, -1) })}
        >
          pop
        </button>
      </div>
    </div>
  ),
  call: () => "stack",
  out: ({ items }) =>
    items.length
      ? `${list(items.map((i) => `'${i}'`))}   top = '${items.at(-1) ?? ""}'`
      : "[]   empty: pop would fail",
});

const growth = concept<{ n: number }>({
  id: "growth",
  title: "How work grows",
  blurb:
    "The same problem, four ways to solve it. Make the input larger and watch who can keep up.",
  formula: "log n < n < n log n < n²",
  hint: "Move n from 10 to a million.",
  language: "python",
  code: `import math

def steps(n):
    return {
        "log n": math.log2(n),
        "n": n,
        "n log n": n * math.log2(n),
        "n^2": n ** 2,
    }`,
  goals: [
    ["Find where n² first takes over a minute", ({ n }) => (10 ** n) ** 2 / 1e8 >= 60],
    ["Look at a million items", ({ n }) => n >= 5.95],
  ],
  start: { n: 3 },
  lines: () => [8],
  View: ({ s, set }) => {
    const n = Math.round(10 ** s.n);
    const rows: [string, number][] = [
      ["log n", Math.log2(n)],
      ["n", n],
      ["n log n", n * Math.log2(n)],
      ["n²", n * n],
    ];
    return (
      <div className="grid gap-3">
        <dl className="grid gap-2">
          {rows.map(([name, steps]) => (
            <div
              key={name}
              className="grid grid-cols-[4.5rem_minmax(0,1fr)_6rem] items-center gap-2 text-[0.8125rem]"
            >
              <dt className="font-mono">{name}</dt>
              <dd className="h-4 overflow-hidden rounded bg-surface-strong">
                <span
                  className="block h-full rounded bg-signal transition-[width] duration-200"
                  style={{ width: `${String(Math.max(1.5, (Math.log10(steps) / 12) * 100))}%` }}
                />
              </dd>
              <dd className="text-right font-mono text-[0.75rem] text-muted">{seconds(steps)}</dd>
            </div>
          ))}
        </dl>
        <Slide
          label="n"
          min={1}
          max={6}
          step={0.1}
          show={n.toLocaleString("en-IN")}
          value={s.n}
          onChange={(v) => set({ n: v })}
        />
        <p className="text-[0.75rem] text-muted">
          Bars are on a log scale; times are at 100 million steps a second.
        </p>
      </div>
    );
  },
  call: ({ n }) => `steps(${String(Math.round(10 ** n))})["n^2"]`,
  out: ({ n }) => (Math.round(10 ** n) ** 2).toLocaleString("en-IN"),
});
function seconds(steps: number) {
  const s = steps / 1e8;
  return s < 1e-6
    ? "< 1 µs"
    : s < 1e-3
      ? `${num(s * 1e6, 0)} µs`
      : s < 1
        ? `${num(s * 1e3, 1)} ms`
        : s < 90
          ? `${num(s, 1)} s`
          : s < 5400
            ? `${num(s / 60, 0)} min`
            : `${num(s / 3600, 1)} h`;
}

const recursion = concept<{ n: number; memo: "plain" | "with memory" }>({
  id: "recursion",
  title: "Recursion and memory",
  blurb:
    "Plain Fibonacci asks the same questions again and again. A small memory asks each one once.",
  formula: "calls ≈ 1.6ⁿ  against  2n − 1",
  hint: "Raise n in both modes and compare the calls.",
  language: "python",
  code: `def fib(n, memo=None):
    if n < 2:
        return n
    if memo is not None and n in memo:
        return memo[n]
    answer = fib(n - 1, memo) + fib(n - 2, memo)
    if memo is not None:
        memo[n] = answer
    return answer`,
  goals: [
    [
      "Make plain Fibonacci call itself over a million times",
      ({ n, memo }) => memo === "plain" && calls(n, memo) > 1e6,
    ],
    ["Answer n = 30 in under 60 calls", ({ n, memo }) => n === 30 && calls(n, memo) < 60],
  ],
  start: { n: 6, memo: "plain" },
  lines: ({ memo }) => (memo === "plain" ? [6] : [4, 5]),
  View: ({ s, set }) => (
    <div className="grid gap-3">
      <Choice
        label="How"
        options={["plain", "with memory"] as const}
        value={s.memo}
        onChange={(memo) => set({ ...s, memo })}
      />
      <Slide label="n" min={1} max={30} value={s.n} onChange={(n) => set({ ...s, n })} />
      <p className="text-center">
        <span className="block font-mono text-[2.25rem] leading-tight font-semibold tabular-nums">
          {calls(s.n, s.memo).toLocaleString("en-IN")}
        </span>
        <span className="text-[0.8125rem] text-muted">calls of fib</span>
      </p>
    </div>
  ),
  call: ({ n, memo }) => `fib(${String(n)}${memo === "plain" ? "" : ", {}"})`,
  out: ({ n }) => fib(n).toLocaleString("en-IN"),
});
function fib(n: number) {
  let [a, b] = [0, 1];
  for (let i = 0; i < n; i++) [a, b] = [b, a + b];
  return a;
}
const calls = (n: number, memo: string) =>
  memo === "plain" ? 2 * fib(n + 1) - 1 : Math.max(1, 2 * n - 1);

/* ------------------------------------------------------------------ Core subjects */

const JOBS = [
  { name: "P1", burst: 5 },
  { name: "P2", burst: 3 },
  { name: "P3", burst: 6 },
];
function robin(q: number) {
  const left = JOBS.map((job) => job.burst);
  const bars: { name: string; from: number; to: number }[] = [];
  const done: number[] = [];
  let t = 0;
  while (left.some((b) => b > 0))
    left.forEach((b, i) => {
      if (b <= 0) return;
      const run = Math.min(q, b);
      bars.push({ name: JOBS[i]?.name ?? "", from: t, to: t + run });
      t += run;
      left[i] = b - run;
      if (b === run) done[i] = t;
    });
  const wait = done.reduce((a, end, i) => a + end - (JOBS[i]?.burst ?? 0), 0) / JOBS.length;
  return { bars, total: t, wait };
}
const LANE = ["bg-signal text-on-signal", "bg-success text-canvas", "bg-ink text-canvas"];
const roundRobin = concept<{ q: number }>({
  id: "round-robin",
  title: "Round robin scheduling",
  blurb: "Everybody gets the processor for one slice, then goes to the back of the queue.",
  formula: "waiting time = finish − arrival − burst",
  hint: "Make the slice 1, then 6. When does it become first come, first served?",
  language: "python",
  code: `from collections import deque

def round_robin(bursts, q):
    queue, t, wait = deque(enumerate(bursts)), 0, {}
    while queue:
        i, left = queue.popleft()
        run = min(q, left)
        t += run
        if left > run:
            queue.append((i, left - run))
        else:
            wait[i] = t - bursts[i]
    return sum(wait.values()) / len(wait)`,
  goals: [
    ["Make it behave like first come, first served", ({ q }) => q === 6],
    ["Cause the most switches", ({ q }) => q === 1],
  ],
  start: { q: 2 },
  lines: () => [7, 10],
  View: ({ s, set }) => {
    const { bars, total } = robin(s.q);
    return (
      <div className="grid gap-4">
        <div>
          <ol className="flex h-11 overflow-hidden rounded-lg border border-line-strong">
            {bars.map((bar, i) => (
              <li
                key={i}
                style={{ width: `${String(((bar.to - bar.from) / total) * 100)}%` }}
                className={`grid min-w-0 place-items-center border-r border-canvas text-[0.75rem] font-semibold last:border-r-0 ${LANE[Number(bar.name[1]) - 1] ?? ""}`}
              >
                {bar.name}
              </li>
            ))}
          </ol>
          <div className="relative mt-1 h-4 font-mono text-[0.6875rem] text-muted">
            {[0, ...bars.map((bar) => bar.to)].map((t) => (
              <span
                key={t}
                className="absolute -translate-x-1/2"
                style={{ left: `${String((t / total) * 100)}%` }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
        <Slide
          label="Time slice (quantum)"
          min={1}
          max={6}
          value={s.q}
          onChange={(q) => set({ q })}
        />
        <p className="text-center text-[0.8125rem] text-muted">
          Switches between processes: <b className="font-mono text-ink">{bars.length - 1}</b>
        </p>
      </div>
    );
  },
  call: ({ q }) => `round_robin([5, 3, 6], q=${String(q)})`,
  out: ({ q }) => `average wait = ${num(robin(q).wait)}`,
});

const ASKED = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3];
type Rule = "FIFO" | "LRU" | "Optimal";
function faults(frames: number, rule: Rule) {
  const held: number[] = [];
  const used = new Map<number, number>();
  const steps = ASKED.map((page, i) => {
    const hit = held.includes(page);
    if (!hit) {
      if (held.length < frames) held.push(page);
      else {
        const next = (p: number) => {
          const at = ASKED.indexOf(p, i + 1);
          return at < 0 ? Infinity : at;
        };
        const out =
          rule === "FIFO"
            ? (held[0] ?? 0)
            : rule === "LRU"
              ? held.reduce((a, b) => ((used.get(a) ?? 0) <= (used.get(b) ?? 0) ? a : b))
              : held.reduce((a, b) => (next(a) >= next(b) ? a : b));
        held.splice(held.indexOf(out), 1);
        held.push(page);
      }
    }
    used.set(page, i);
    return { page, hit, held: [...held] };
  });
  return { steps, count: steps.filter((step) => !step.hit).length };
}
const paging = concept<{ frames: number; rule: Rule }>({
  id: "paging",
  title: "Page replacement",
  blurb:
    "Memory is full and a new page is needed. Who has to go? The rule decides how often the disk is read.",
  formula: "hit ratio = hits ÷ references",
  hint: "Compare the three rules with 3 frames, then add one.",
  language: "python",
  code: `def lru(pages, frames):
    memory, faults = [], 0
    for page in pages:
        if page in memory:
            memory.remove(page)
        else:
            faults += 1
            if len(memory) == frames:
                memory.pop(0)
        memory.append(page)
    return faults`,
  goals: [
    [
      "Find the rule with the fewest faults at 3 frames",
      ({ frames, rule }) => frames === 3 && rule === "Optimal",
    ],
    [
      "Make LRU as good as Optimal",
      ({ frames, rule }) =>
        rule === "LRU" && faults(frames, rule).count === faults(frames, "Optimal").count,
    ],
  ],
  start: { frames: 3, rule: "LRU" },
  lines: () => [7, 9],
  View: ({ s, set }) => (
    <div className="grid gap-3">
      <Choice
        label="Rule"
        options={["FIFO", "LRU", "Optimal"] as const}
        value={s.rule}
        onChange={(rule) => set({ ...s, rule })}
      />
      <Boxes
        items={ASKED}
        tone={(i) => (faults(s.frames, s.rule).steps[i]?.hit ? "hit" : "in")}
        under={(i) => (faults(s.frames, s.rule).steps[i]?.hit ? "hit" : "fault")}
      />
      <Slide
        label="Frames"
        min={1}
        max={5}
        value={s.frames}
        onChange={(frames) => set({ ...s, frames })}
      />
    </div>
  ),
  call: ({ frames, rule }) => `${rule.toLowerCase()}(pages, frames=${String(frames)})`,
  out: ({ frames, rule }) => {
    const { count } = faults(frames, rule);
    return `${String(count)} faults   hit ratio = ${num((ASKED.length - count) / ASKED.length)}`;
  },
});

const ip = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");
const HOST = ((192 << 24) | (168 << 16) | (10 << 8) | 77) >>> 0;
const net = (p: number) => {
  const mask = p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
  const first = (HOST & mask) >>> 0;
  return { mask, first, last: (first | ~mask) >>> 0, hosts: Math.max(0, 2 ** (32 - p) - 2) };
};
const subnet = concept<{ p: number }>({
  id: "subnet",
  title: "Subnet masks",
  blurb: "The mask cuts an address into the street and the house. One bit more halves the street.",
  formula: "hosts = 2^(32 − prefix) − 2",
  hint: "Move the cut and read the network, the broadcast and the hosts.",
  language: "python",
  code: `import ipaddress

def subnet(address, prefix):
    net = ipaddress.ip_network(
        f"{address}/{prefix}", strict=False)
    return (net.network_address,
            net.broadcast_address,
            net.num_addresses - 2)`,
  goals: [
    ["Make room for just 30 hosts", ({ p }) => p === 27],
    ["Put the network at 192.168.0.0", ({ p }) => ip(net(p).first) === "192.168.0.0"],
  ],
  start: { p: 26 },
  lines: () => [6, 7, 8],
  View: ({ s, set }) => {
    const { mask, first, last } = net(s.p);
    const bits = HOST.toString(2).padStart(32, "0");
    return (
      <div className="grid gap-3">
        <div className="flex flex-wrap justify-center gap-x-2 gap-y-1 font-mono text-[0.8125rem]">
          {[0, 8, 16, 24].map((at) => (
            <span key={at}>
              {[...bits.slice(at, at + 8)].map((bit, i) => (
                <span
                  key={i}
                  className={at + i < s.p ? "font-semibold text-signal-strong" : "text-muted"}
                >
                  {bit}
                </span>
              ))}
            </span>
          ))}
        </div>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[0.8125rem]">
          {[
            ["Address", ip(HOST)],
            ["Mask", ip(mask)],
            ["Network", ip(first)],
            ["Broadcast", ip(last)],
          ].map(([name, value]) => (
            <div key={name} className="contents">
              <dt className="text-muted">{name}</dt>
              <dd className="font-mono">{value}</dd>
            </div>
          ))}
        </dl>
        <Slide
          label="Prefix"
          min={16}
          max={30}
          show={`/${String(s.p)}`}
          value={s.p}
          onChange={(p) => set({ p })}
        />
      </div>
    );
  },
  call: ({ p }) => `subnet("192.168.10.77", ${String(p)})`,
  out: ({ p }) => `${ip(net(p).first)}   ${net(p).hosts.toLocaleString("en-IN")} hosts`,
});

const PEOPLE = [
  [1, "Asha", 10],
  [2, "Ravi", 20],
  [3, "Meena", null],
] as const;
const DEPTS = [
  [10, "CSE"],
  [20, "ECE"],
  [30, "Civil"],
] as const;
type Join = "INNER" | "LEFT" | "RIGHT" | "FULL";
const joined = (kind: Join): [string, string][] => [
  ...PEOPLE.flatMap(([, name, dept]): [string, string][] => {
    const match = DEPTS.find(([id]) => id === dept);
    return match ? [[name, match[1]]] : kind === "LEFT" || kind === "FULL" ? [[name, "NULL"]] : [];
  }),
  ...(kind === "RIGHT" || kind === "FULL"
    ? DEPTS.filter(([id]) => !PEOPLE.some(([, , dept]) => dept === id)).map(
        ([, name]): [string, string] => ["NULL", name],
      )
    : []),
];
const join = concept<{ kind: Join }>({
  id: "join",
  title: "SQL joins",
  blurb: "Meena has no department and Civil has no student. The kind of join decides who may stay.",
  formula: "LEFT keeps the first table whole, RIGHT the second, FULL both",
  hint: "Choose a join and look for the NULLs.",
  language: "sql",
  code: `SELECT s.name, d.name AS dept
FROM students s
/* INNER, LEFT, RIGHT or FULL */
JOIN departments d
  ON s.dept_id = d.id;`,
  goals: [
    ["Bring Meena into the answer", ({ kind }) => kind === "LEFT" || kind === "FULL"],
    ["Bring Civil in as well", ({ kind }) => kind === "FULL"],
  ],
  start: { kind: "INNER" },
  lines: () => [3, 4],
  View: ({ s, set }) => (
    <div className="grid gap-3">
      <Choice
        label="Kind of join"
        options={["INNER", "LEFT", "RIGHT", "FULL"] as const}
        value={s.kind}
        onChange={(kind) => set({ kind })}
      />
      <div className="grid grid-cols-2 gap-3 text-[0.8125rem]">
        <Mini
          head={["student", "dept_id"]}
          rows={PEOPLE.map(([, name, dept]) => [name, String(dept ?? "NULL")])}
        />
        <Mini head={["id", "dept"]} rows={DEPTS.map(([id, name]) => [String(id), name])} />
      </div>
      <Mini head={["name", "dept"]} rows={joined(s.kind)} strong />
    </div>
  ),
  call: ({ kind }) => `${kind} JOIN`,
  out: ({ kind }) => `${String(joined(kind).length)} rows`,
});
function Mini({ head, rows, strong }: { head: string[]; rows: string[][]; strong?: boolean }) {
  return (
    <table
      className={`w-full overflow-hidden rounded-lg border text-left text-[0.8125rem] ${strong ? "border-signal" : "border-line-strong"}`}
    >
      <thead>
        <tr className="bg-surface-strong">
          {head.map((cell) => (
            <th key={cell} className="px-2 py-1 font-medium">
              {cell}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-t border-line">
            {row.map((cell, j) => (
              <td
                key={j}
                className={`px-2 py-1 font-mono ${cell === "NULL" ? "text-signal-strong" : ""}`}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const CODING = [search, pointers, hashing, stack, growth, recursion];
export const CORE = [roundRobin, paging, subnet, join];
