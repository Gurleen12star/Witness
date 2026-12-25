import { family, made, sum, whole, type Family, type Gen, type Problem, type Rng } from "../kit.js";
import { mean, median, nums, one, sorted } from "./data-describe.js";

/** More of an analyst's day: event logs, tests that go wrong, plans with a budget, and reports that add up. */

const FIVE = "Answers with decimals are compared up to five places.";
/** [user, minute, action]: 1 opens the app, 2 searches, 3 adds, 4 buys. */
const LOG: Gen<number[][]> = made(
  "1 to 400 rows [user, minute, action], by minute; users from 1 to 40, actions from 1 to 4",
  (r: Rng, big: boolean) => {
    let t = 0;
    return r.many(big ? 350 : r.int(8, 11), () => [
      r.int(1, big ? 40 : 3),
      (t += r.int(0, big ? 9 : 14)),
      r.int(1, 4),
    ]);
  },
  [
    [[1, 0, 1]],
    [
      [1, 0, 1],
      [1, 5, 4],
    ],
  ],
);
const LOGTEXT =
  "`log` holds rows [user, minute, action]; the actions are 1 open, 2 search, 3 add to cart, 4 buy.";
const perUser = (log: number[][]) => {
  const m = new Map<number, number[][]>();
  for (const r of log) m.set(r[0] ?? 0, [...(m.get(r[0] ?? 0) ?? []), r]);
  return [...m].sort((a, b) => a[0] - b[0]);
};
const at = (r: number[] | undefined, i: number) => r?.[i] ?? 0;

const logs = (): Problem[] => [
  one<[number[][]]>(
    "log-active",
    "Who Did Something Real?",
    "easy",
    1,
    ["events", "definitions"],
    [
      LOGTEXT,
      "Opening alone doesn't count. Return how many different users searched, added or bought.",
    ],
    [["log", "int[][]", LOG]],
    "int",
    (l) => new Set(l.filter((r) => at(r, 2) > 1).map((r) => r[0])).size,
    [
      "Filter by action, then a set of users.",
      "“Active” is a definition: write it down.",
      "A user counts once.",
    ],
    "Counting rows.",
  ),
  one<[number[][]]>(
    "log-buyers",
    "Share of Buyers",
    "easy",
    1,
    ["events", "conversion"],
    [LOGTEXT, "Return the percentage of users who bought at least once, rounded down."],
    [["log", "int[][]", LOG]],
    "int",
    (l) =>
      Math.floor(
        (100 * new Set(l.filter((r) => r[2] === 4).map((r) => r[0])).size) /
          new Set(l.map((r) => r[0])).size,
      ),
    ["Two sets: all users, buyers.", "Multiply by 100 before dividing.", "Users, not visits."],
    "Dividing the number of purchases by the number of rows.",
  ),
  one<[number[][], number]>(
    "log-visits",
    "Cut Into Visits",
    "medium",
    2,
    ["events", "sessions"],
    [
      LOGTEXT,
      "A user's visit ends when nothing happens for more than `gap` minutes. Return the number of visits of all users.",
    ],
    [
      ["log", "int[][]", LOG],
      ["gap", "int", whole(5, 30)],
    ],
    "int",
    (l, g) =>
      sum(
        perUser(l).map(([, r]) => r.filter((x, i) => !i || at(x, 1) - at(r[i - 1], 1) > g).length),
      ),
    [
      "Each user on their own.",
      "A new visit begins at the first event and after each long gap.",
      "Exactly `gap` minutes still belongs together.",
    ],
    "Looking at gaps between different users.",
  ),
  one<[number[][]]>(
    "log-time-to-buy",
    "How Long Until They Buy?",
    "medium",
    2,
    ["events", "time"],
    [
      LOGTEXT,
      "For each user who bought: the minutes from the first event to the first purchase. Return the median of these times; -1 if nobody bought.",
      FIVE,
    ],
    [["log", "int[][]", LOG]],
    "double",
    (l) => {
      const t = perUser(l).flatMap(([, r]) => {
        const b = r.find((x) => x[2] === 4);
        return b ? [at(b, 1) - at(r[0], 1)] : [];
      });
      return t.length ? median(t) : -1;
    },
    [
      "First event and first purchase of each user.",
      "Leave out who didn't buy.",
      "The median isn't disturbed by the one who took a week.",
    ],
    "Taking the last purchase.",
  ),
  one<[number[][]]>(
    "log-after-search",
    "What Comes After a Search?",
    "medium",
    2,
    ["events", "paths"],
    [
      LOGTEXT,
      "Return how often a user's search is followed, as that user's next event, by each of the four actions, and how often by nothing: `[open, search, add, buy, nothing]`.",
    ],
    [["log", "int[][]", LOG]],
    "int[]",
    (l) => {
      const o = [0, 0, 0, 0, 0];
      for (const [, r] of perUser(l))
        r.forEach((x, i) => {
          if (x[2] === 2) {
            const k = i + 1 < r.length ? at(r[i + 1], 2) - 1 : 4;
            o[k] = (o[k] ?? 0) + 1;
          }
        });
      return o;
    },
    ["The next event of the same user.", "Five counters.", "“Nothing” is where people give up."],
    "Taking the next row of the log, whoever it belongs to.",
  ),
  one<[number[][]]>(
    "log-abandoned",
    "Carts Left Behind",
    "medium",
    2,
    ["events", "funnel"],
    [
      LOGTEXT,
      "Return, ascending, the users whose last “add” isn't followed by a purchase of theirs.",
    ],
    [["log", "int[][]", LOG]],
    "int[]",
    (l) =>
      perUser(l)
        .filter(([, r]) => {
          const a = r.map((x) => x[2]).lastIndexOf(3);
          return a >= 0 && !r.slice(a + 1).some((x) => x[2] === 4);
        })
        .map(([u]) => u),
    [
      "Find the last add of each user.",
      "Is there a purchase behind it?",
      "These are the people for a reminder.",
    ],
    "Counting users who bought before and then added again as done.",
  ),
  one<[number[][], number]>(
    "log-aha",
    "What Did Those Who Stayed Do?",
    "hard",
    3,
    ["retention", "comparison"],
    [
      LOGTEXT,
      "A user stayed if there's an event at least `days` minutes after their first one. Return `[stayed and had searched before then, stayed, left and had searched, left]`, where “before then” and “had searched” mean: a search less than `days` minutes after the first event.",
    ],
    [
      ["log", "int[][]", LOG],
      ["days", "int", whole(15, 45)],
    ],
    "int[]",
    (l, d) => {
      const o = [0, 0, 0, 0];
      for (const [, r] of perUser(l)) {
        const f = at(r[0], 1);
        const stay = r.some((x) => at(x, 1) - f >= d) ? 0 : 2;
        const s = r.some((x) => x[2] === 2 && at(x, 1) - f < d);
        o[stay + 1] = (o[stay + 1] ?? 0) + 1;
        if (s) o[stay] = (o[stay] ?? 0) + 1;
      }
      return o;
    },
    [
      "First split the users into two groups.",
      "Then count the searchers in each.",
      "A difference is a clue, not a cause.",
    ],
    "Using searches that came later: those who stayed had more time for them.",
  ),
  one<[number[][]]>(
    "log-power",
    "Your Most Faithful",
    "easy",
    3,
    ["events", "ranking"],
    [
      LOGTEXT,
      "Return the users in the order of their number of purchases, the most first, equal ones by number; users without a purchase are left out.",
    ],
    [["log", "int[][]", LOG]],
    "int[]",
    (l) =>
      perUser(l)
        .map(([u, r]) => [u, r.filter((x) => x[2] === 4).length] as const)
        .filter((x) => x[1])
        .sort((a, b) => b[1] - a[1] || a[0] - b[0])
        .map((x) => x[0]),
    [
      "Count purchases for each user.",
      "Sort by (−count, user).",
      "Write to the first ten and ask why they come.",
    ],
    "Sorting by all events.",
  ),
  one<[number[][], number]>(
    "log-hour",
    "When Are They Here?",
    "easy",
    1,
    ["events", "time"],
    [
      LOGTEXT,
      "Cut the time into pieces of `size` minutes, beginning at 0. Return the piece with the most different users; of equal ones, the first.",
    ],
    [
      ["log", "int[][]", LOG],
      ["size", "int", whole(10, 60)],
    ],
    "int",
    (l, s) => {
      const m = new Map<number, Set<number>>();
      for (const r of l) {
        const k = Math.floor(at(r, 1) / s);
        m.set(k, (m.get(k) ?? new Set()).add(at(r, 0)));
      }
      return [...m].sort((a, b) => b[1].size - a[1].size || a[0] - b[0])[0]?.[0] ?? 0;
    },
    [
      "Piece = minute / size, rounded down.",
      "A set of users for each piece.",
      "Send the message then, not at 3 a.m.",
    ],
    "Counting events: one busy user would decide.",
  ),
];

const GROUPS: Gen<number[][]> = made(
  "4 to 400 rows [group, value]: group 0 or 1, both there, values from 0 to 200",
  (r: Rng, big: boolean) => [
    [0, r.int(0, 60)],
    [1, r.int(0, 60)],
    ...r.many(big ? 350 : r.int(5, 7), () => [r.int(0, 1), r.int(0, big ? 200 : 60)]),
  ],
  [
    [
      [0, 10],
      [1, 12],
      [0, 14],
      [1, 20],
    ],
  ],
);
const tests = (): Problem[] => [
  one<[number[][]]>(
    "exp-lift",
    "Money per User, Not Clicks",
    "easy",
    5,
    ["A/B test"],
    [
      "Rows are [group, rupees spent by one user], group 0 is the old version, 1 the new one. Return the mean of group 1 minus the mean of group 0.",
      FIVE,
    ],
    [["rows", "int[][]", GROUPS]],
    "double",
    (r) =>
      mean(r.filter((x) => x[0] === 1).map((x) => at(x, 1))) -
      mean(r.filter((x) => x[0] === 0).map((x) => at(x, 1))),
    [
      "Two sums and two counts.",
      "Users who spent nothing are in it with 0.",
      "Conversion may rise while money falls.",
    ],
    "Leaving out the users with 0.",
  ),
  one<[number[][], number]>(
    "exp-cap",
    "One Whale Decides?",
    "medium",
    5,
    ["A/B test", "outliers"],
    [
      "Rows are [group, rupees spent by one user]. Cut every value above `cap` down to cap. Return the mean of group 1 minus the mean of group 0 afterwards.",
      FIVE,
    ],
    [
      ["rows", "int[][]", GROUPS],
      ["cap", "int", whole(20, 60)],
    ],
    "double",
    (r, c) => {
      const f = (g: number) => mean(r.filter((x) => x[0] === g).map((x) => Math.min(c, at(x, 1))));
      return f(1) - f(0);
    },
    [
      "min(value, cap) for each row.",
      "Decide on the cap before you look.",
      "If the sign changes, one customer made the result.",
    ],
    "Deleting the rows above the cap.",
  ),
  one<[number[][], number]>(
    "exp-daily",
    "Did the Effect Fade?",
    "medium",
    5,
    ["A/B test", "novelty"],
    "Rows are [day, buyers in A, buyers in B] with equally many visitors in both groups each day, by day. Return true if B had more buyers in the first `k` days altogether, but not in the days after them.",
    [
      [
        "rows",
        "int[][]",
        made(
          "2 to 60 rows",
          (r: Rng, big: boolean) => {
            const fade = r.next() < 0.6;
            return r.many(big ? 50 : r.int(4, 6), (i) => [
              i + 1,
              r.int(20, 40),
              r.int(20, 40) + (fade ? (i < 2 ? 12 : -6) : r.int(-5, 8)),
            ]);
          },
          [
            [
              [1, 5, 9],
              [2, 7, 7],
            ],
          ],
        ),
      ],
      ["k", "int", whole(1, 2)],
    ],
    "bool",
    (r, k) => {
      const d = (x: number[][]) => sum(x.map((y) => at(y, 2) - at(y, 1)));
      return d(r.slice(0, k)) > 0 && d(r.slice(k)) <= 0;
    },
    ["Two sums of differences.", "“Not more” includes equal.", "People click on what's new."],
    "Judging by the total.",
  ),
  one<[number[][]]>(
    "exp-segments",
    "Good for Some, Bad for Others",
    "hard",
    5,
    ["A/B test", "segments"],
    "Rows are [segment, visitors A, buyers A, visitors B, buyers B]. Return, ascending, the segments in which B's rate is lower than A's although B's rate over all segments is higher; an empty list if B isn't higher over all.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 12 rows, 100 to 1,000 visitors",
          (r: Rng, big: boolean) =>
            r.many(big ? 12 : r.int(3, 4), (i) => {
              const a = r.int(100, 1000),
                b = r.int(100, 1000);
              return [
                i + 1,
                a,
                Math.floor((a * r.int(5, 20)) / 100),
                b,
                Math.floor((b * r.int(7, 24)) / 100),
              ];
            }),
          [[[1, 100, 10, 100, 9]]],
        ),
      ],
    ],
    "int[]",
    (r) => {
      const t = [1, 2, 3, 4].map((i) => sum(r.map((x) => at(x, i)))) as [
        number,
        number,
        number,
        number,
      ];
      return t[3] * t[0] > t[1] * t[2]
        ? r.filter((x) => at(x, 4) * at(x, 1) < at(x, 2) * at(x, 3)).map((x) => at(x, 0))
        : [];
    },
    [
      "First the totals.",
      "Then each segment by itself.",
      "Don't trust a single small segment: with many, some look bad by chance.",
    ],
    "Averaging the rates of the segments.",
  ),
  one<[number, number, number]>(
    "exp-days",
    "How Long Must It Run?",
    "easy",
    5,
    ["A/B test", "planning"],
    "Each of two groups needs `need` people. Of `visitors` a day, `percent` percent take part and are shared equally. Return the number of days, rounded up to full weeks.",
    [
      ["need", "int", whole(500, 20000, 1000000)],
      ["visitors", "int", whole(500, 9000, 100000)],
      ["percent", "int", whole(10, 100)],
    ],
    "int",
    (n, v, p) => Math.ceil(Math.ceil((2 * n * 100) / (v * p)) / 7) * 7,
    [
      "Both groups together need 2 × need.",
      "People per day = visitors × percent / 100.",
      "Full weeks hold every weekday.",
    ],
    "Forgetting that the people are shared by two groups.",
  ),
  one<[number[], number[]]>(
    "did",
    "Take Away What Would Have Come Anyway",
    "medium",
    6,
    ["difference in differences"],
    [
      "`changed` = [before, after] of the city with the new price, `other` = [before, after] of a similar city without it. Return the effect in percent: (growth of changed − growth of other) × 100, with growth = after / before − 1.",
      FIVE,
    ],
    [
      [
        "changed",
        "int[]",
        made("2 numbers from 10 to 10,000", (r: Rng) => [r.int(100, 900), r.int(100, 900)], [
          [100, 90],
        ]),
      ],
      [
        "other",
        "int[]",
        made("2 numbers from 10 to 10,000", (r: Rng) => [r.int(100, 900), r.int(100, 900)], [
          [100, 110],
        ]),
      ],
    ],
    "double",
    ([a = 1, b = 1], [c = 1, d = 1]) => 100 * (b / a - d / c),
    [
      "Two growth rates.",
      "Their difference is the effect.",
      "It assumes that both would have moved alike.",
    ],
    "Comparing the two cities only after the change.",
  ),
];

const money = (): Problem[] => [
  one<[number[][], number]>(
    "budget-channels",
    "Spend It Where the Next Customer Is Cheapest",
    "hard",
    4,
    ["budget", "greedy"],
    "Each row is [cost of a first customer, extra cost of each further one] for one channel: its customers cost c, c + e, c + 2e … Return how many customers you win at most with `budget`.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 10 rows, costs from 1 to 200, extra from 1 to 50",
          (r: Rng, big: boolean) =>
            r.many(big ? 9 : r.int(2, 3), () => [
              r.int(10, big ? 200 : 60),
              r.int(1, big ? 50 : 20),
            ]),
          [[[10, 1]]],
        ),
      ],
      ["budget", "int", whole(20, 400, 50000)],
    ],
    "int",
    (rows, b) => {
      const next = rows.map((r) => at(r, 0));
      let left = b,
        n = 0;
      for (;;) {
        const i = next.indexOf(Math.min(...next));
        const c = next[i] ?? Infinity;
        if (c > left) return n;
        left -= c;
        n += 1;
        next[i] = c + at(rows[i], 1);
      }
    },
    [
      "Always buy the cheapest next customer.",
      "That channel then becomes dearer.",
      "A heap makes it quick.",
    ],
    "Putting everything into the channel with the lowest first cost.",
  ),
  one<[number[], number[]]>(
    "mix-shift",
    "Better Everywhere, Worse Overall",
    "hard",
    4,
    ["mix", "decomposition"],
    [
      "Each segment i had `before` and `after` = [visitors, buyers, visitors, buyers …], two numbers for each. Return the part of the change of the overall rate (in percent points) that comes from the mix alone: Σ (share after − share before) × rate before × 100, where the share is the segment's part of the visitors.",
      FIVE,
    ],
    [
      [
        "before",
        "int[]",
        made(
          "an even number of values",
          (r: Rng, big: boolean) =>
            r
              .many(big ? 8 : 2, () => {
                const n = r.int(50, 900);
                return [n, Math.floor((n * r.int(2, 30)) / 100)];
              })
              .flat(),
          [[100, 10]],
        ),
      ],
      [
        "after",
        "int[]",
        made(
          "as many values",
          (r: Rng, big: boolean) =>
            r
              .many(big ? 8 : 2, () => {
                const n = r.int(50, 900);
                return [n, Math.floor((n * r.int(2, 30)) / 100)];
              })
              .flat(),
          [[50, 9]],
        ),
      ],
    ],
    "double",
    (a, b) => {
      const v = (x: number[]) => x.filter((_, i) => i % 2 === 0),
        w = (x: number[]) => x.filter((_, i) => i % 2 === 1);
      const [va, vb, ba] = [v(a), v(b), w(a)];
      const [ta, tb] = [sum(va), sum(vb)];
      return 100 * sum(va.map((n, i) => ((vb[i] ?? 0) / tb - n / ta) * ((ba[i] ?? 0) / n)));
    },
    [
      "Shares of the visitors, before and after.",
      "Keep the old rates and change only the shares.",
      "The rest of the change comes from the rates.",
    ],
    "Using the new rates.",
    {
      fit: ([a, b]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n)];
      },
    },
  ),
  one<[number[], number]>(
    "concentration",
    "Depending on a Few",
    "medium",
    4,
    ["concentration"],
    "Return which percentage of the sales the best `k` customers bring, rounded down.",
    [
      ["sales", "int[]", nums(1, 900, 2)],
      ["k", "int", whole(1, 3, 20)],
    ],
    "int",
    (v, k) => Math.floor((100 * sum(sorted(v).reverse().slice(0, k))) / sum(v)),
    [
      "Sort from large to small.",
      "Sum of the first k / sum of all.",
      "Above 50%, losing one of them hurts.",
    ],
    "Taking the first k of the list.",
  ),
  one<[number[][], number]>(
    "ltv-cohort",
    "What Has This Year's Group Brought?",
    "medium",
    4,
    ["LTV", "cohorts"],
    "Rows are [user, month of the order, amount]. A user's month 0 is that of the first order. Return for each month from 0 to `most` the amount all users together had spent up to then, counted from each one's own month 0.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 rows, months from 0 to 23",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(6, 8), () => [
              r.int(1, big ? 40 : 3),
              r.int(0, big ? 23 : 5),
              r.int(5, 99),
            ]),
          [[[1, 3, 5]]],
        ),
      ],
      ["most", "int", whole(1, 4, 12)],
    ],
    "int[]",
    (rows, m) => {
      const f = new Map<number, number>();
      for (const [u = 0, t = 0] of rows) f.set(u, Math.min(f.get(u) ?? 99, t));
      return Array.from({ length: m + 1 }, (_, k) =>
        sum(rows.filter((r) => at(r, 1) - (f.get(at(r, 0)) ?? 0) <= k).map((r) => at(r, 2))),
      );
    },
    [
      "First month of each user.",
      "Age of an order = its month − the user's first.",
      "The curve can't fall.",
    ],
    "Using calendar months.",
  ),
  one<[number[], number[], number]>(
    "price-test",
    "Fewer Buyers, More Money?",
    "easy",
    5,
    ["pricing"],
    "`price[i]` was shown to equally many people, and `buyers[i]` of them bought. Each piece costs `cost`. Return the price with the largest profit; of equal ones, the lowest price. The prices are all different.",
    [
      [
        "price",
        "int[]",
        made(
          "1 to 50 different numbers from 10 to 500",
          (r: Rng, big: boolean) => {
            const s = new Set<number>();
            while (s.size < (big ? 40 : 4)) s.add(r.int(10, big ? 500 : 90));
            return [...s];
          },
          [[20]],
        ),
      ],
      ["buyers", "int[]", nums(0, 90)],
      ["cost", "int", whole(0, 30)],
    ],
    "int",
    (p, b, c) =>
      p
        .map((x, i) => [(x - c) * (b[i] ?? 0), x] as const)
        .sort((a, z) => z[0] - a[0] || a[1] - z[1])[0]?.[1] ?? 0,
    [
      "Profit = (price − cost) × buyers.",
      "The most buyers isn't the goal.",
      "Below the cost, every sale loses.",
    ],
    "Maximising the number of buyers.",
    {
      fit: ([a, b, c]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n), c];
      },
    },
  ),
  one<[number[][]]>(
    "overlap",
    "One Person, Two Channels",
    "easy",
    6,
    ["attribution", "sets"],
    "Rows are [user, channel 1 to 3]. Return `[only channel 1, only 2, only 3, more than one]` as numbers of users.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 rows",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(5, 8), () => [r.int(1, big ? 90 : 5), r.int(1, 3)]),
          [[[1, 1]]],
        ),
      ],
    ],
    "int[]",
    (rows) => {
      const m = new Map<number, Set<number>>();
      for (const [u = 0, c = 0] of rows) m.set(u, (m.get(u) ?? new Set()).add(c));
      const o = [0, 0, 0, 0];
      for (const s of m.values()) {
        const k = s.size > 1 ? 3 : ([...s][0] ?? 1) - 1;
        o[k] = (o[k] ?? 0) + 1;
      }
      return o;
    },
    [
      "A set of channels for each user.",
      "One element or more?",
      "If each channel reports its own number, the sum is more than the people there are.",
    ],
    "Adding up the channels' numbers.",
  ),
];

const YS = nums(5, 200, 6);
const plans = (): Problem[] => [
  one<[number[], number]>(
    "pl-capacity",
    "Forecast, Then Decide",
    "easy",
    1,
    ["forecast", "decision"],
    "Tomorrow's demand is forecast as the mean of the last three days, rounded up. One worker handles `each` pieces. Return how many workers are needed.",
    [
      ["past", "int[]", YS],
      ["each", "int", whole(5, 40)],
    ],
    "int",
    (y, e) => Math.ceil(Math.ceil(sum(y.slice(-3)) / 3) / e),
    [
      "Two roundings, both upwards.",
      "The last three, not the first three.",
      "A forecast is only useful with a decision behind it.",
    ],
    "Rounding down: somebody has to wait.",
  ),
  one<[number[]]>(
    "pl-weekday",
    "The Same Weekday",
    "medium",
    2,
    ["seasons"],
    [
      "The series holds daily sales, day 0 first, over at least one week. Forecast the next day as the mean of all earlier days with the same place in the week (7 days back, 14 days back, …).",
      FIVE,
    ],
    [["sales", "int[]", nums(5, 200, 8)]],
    "double",
    (y) => mean(y.filter((_, i) => (y.length - i) % 7 === 0)),
    [
      "The next day has the index n.",
      "Same weekday: (n − i) is a multiple of 7.",
      "One look at last week alone is noisier.",
    ],
    "Counting from the start of the list without looking at where it ends.",
  ),
  one<[number[], number]>(
    "pl-holiday",
    "Leave the Strike Day Out",
    "medium",
    2,
    ["outliers", "events"],
    [
      "Day `bad` was a strike. Return the mean of the sales without it, minus the mean with it.",
      FIVE,
    ],
    [
      ["sales", "int[]", YS],
      ["bad", "int", whole(0, 5)],
    ],
    "double",
    (y, b) => mean(y.filter((_, i) => i !== b)) - mean(y),
    [
      "Two means.",
      "Mark such days in the data for next year.",
      "One bad day in a short history moves the forecast a lot.",
    ],
    "Setting it to 0: that's the opposite.",
  ),
  one<[number[], number, number]>(
    "pl-stock",
    "Will the Stock Last?",
    "medium",
    5,
    ["stock"],
    "`demand` is the forecast for the coming days. There are `stock` pieces now, and `more` pieces arrive at the start of every third day (the days 2, 5, 8 …, counted from 0). Return the first day on which the demand can't be met in full, or -1.",
    [
      ["demand", "int[]", nums(1, 60, 3)],
      ["stock", "int", whole(30, 150, 5000)],
      ["more", "int", whole(0, 90, 300)],
    ],
    "int",
    (d, s, m) => {
      let have = s;
      for (const [i, x] of d.entries()) {
        if (i % 3 === 2) have += m;
        if (x > have) return i;
        have -= x;
      }
      return -1;
    },
    [
      "Go day by day.",
      "First what arrives, then what's sold.",
      "Order today for the day that fails.",
    ],
    "Letting the stock fall below 0 and recover.",
  ),
  one<[number[], number]>(
    "pl-reorder",
    "When to Order Again",
    "medium",
    5,
    ["stock", "uncertainty"],
    "Delivery takes `days` days. Return the reorder point: the largest total demand of any `days` neighbouring days in the past.",
    [
      ["past", "int[]", YS],
      ["days", "int", whole(1, 5)],
    ],
    "int",
    (y, k) => Math.max(...y.slice(k - 1).map((_, i) => sum(y.slice(i, i + k)))),
    [
      "Sliding window.",
      "Below this stock you risk running out while waiting.",
      "It's careful: the worst case so far.",
    ],
    "Taking the mean demand × days: then you run out every other time.",
  ),
  one<[number[], number[], number]>(
    "pl-blend",
    "Two Forecasts Are Better",
    "medium",
    3,
    ["combination"],
    [
      "`a` and `b` are two forecasts of the `truth` value for the same day by several methods: a[i] and b[i] belong to test i, and the truth is the same number each time. Return the mean absolute error of the average (a[i] + b[i]) / 2.",
      FIVE,
    ],
    [
      ["a", "int[]", nums(0, 200, 3)],
      ["b", "int[]", nums(0, 200, 3)],
      ["truth", "int", whole(20, 150)],
    ],
    "double",
    (a, b, t) => mean(a.map((x, i) => Math.abs((x + (b[i] ?? 0)) / 2 - t))),
    [
      "Average first, then the error.",
      "Errors in opposite directions cancel out.",
      "That's why simple averages are hard to beat.",
    ],
    "Averaging the two errors.",
    {
      fit: ([a, b, t]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n), t];
      },
    },
  ),
  one<[number[], number]>(
    "pl-share-out",
    "From the Whole to the Parts",
    "medium",
    2,
    ["top-down", "rounding"],
    "A total of `total` pieces is shared out in proportion to last year's sales. Give each shop the rounded-down number first; the pieces that are left go one by one to the shops with the largest cut-off fraction (equal ones: the first shop). Return the numbers.",
    [
      ["last", "int[]", nums(1, 90, 2)],
      ["total", "int", whole(10, 300, 100000)],
    ],
    "int[]",
    (v, t) => {
      const s = sum(v),
        base = v.map((x) => Math.floor((x * t) / s));
      const order = v
        .map((x, i) => [(x * t) % s, i] as const)
        .sort((a, b) => b[0] - a[0] || a[1] - b[1]);
      for (let k = 0; k < t - sum(base); k += 1)
        order.length > k && (base[order[k]?.[1] ?? 0] = (base[order[k]?.[1] ?? 0] ?? 0) + 1);
      return base;
    },
    [
      "Compare the remainders of x × total / sum.",
      "The parts must add up to the total.",
      "Seats in parliaments are shared out like this.",
    ],
    "Rounding each part: the sum is off by one or two.",
  ),
  one<[number[][]]>(
    "pl-drift",
    "Is the Model Growing Old?",
    "medium",
    5,
    ["drift", "monitoring"],
    "Rows are [forecast, truth], one for each week. The usual error is the mean absolute error of the first half (rounded down in length). Return the index of the first week after that in which the absolute error is more than twice the usual one, or -1.",
    [
      [
        "rows",
        "int[][]",
        made(
          "4 to 200 rows",
          (r: Rng, big: boolean) =>
            r.many(big ? 150 : r.int(6, 9), (i) => {
              const t = r.int(50, 150);
              return [t + r.int(-6, 6) + (i > (big ? 110 : 5) ? r.int(8, 25) : 0), t];
            }),
          [
            [
              [10, 10],
              [10, 12],
              [10, 11],
              [10, 20],
            ],
          ],
        ),
      ],
    ],
    "int",
    (rows) => {
      const e = rows.map((r) => Math.abs(at(r, 0) - at(r, 1))),
        h = e.length >> 1;
      const u = sum(e.slice(0, h));
      return e.findIndex((x, i) => i >= h && x * h > 2 * u);
    },
    [
      "Absolute errors first.",
      "Compare error × h with 2 × the sum: no decimals.",
      "One alarm is a question, three in a row an answer.",
    ],
    "Working out the usual error with the new weeks in it.",
  ),
  one<[number[], number]>(
    "pl-goal",
    "Will We Reach the Goal?",
    "easy",
    1,
    ["run rate"],
    "`days` are the sales of this month so far. If the rest of the month (30 days in all) goes on at the mean so far, what will the month bring? Return the difference to `goal`, rounded down.",
    [
      [
        "days",
        "int[]",
        made(
          "1 to 29 numbers from 0 to 200",
          (r: Rng, big: boolean) => r.many(big ? 28 : r.int(4, 7), () => r.int(5, big ? 200 : 60)),
          [[10]],
        ),
      ],
      ["goal", "int", whole(200, 1500, 6000)],
    ],
    "int",
    (d, g) => Math.floor((30 * sum(d)) / d.length) - g,
    [
      "Mean per day × 30.",
      "Weekends may change that: check the days so far.",
      "Below 0 means: short of the goal.",
    ],
    "Adding only the sales so far.",
  ),
  one<[number, number]>(
    "pl-compound",
    "Growing by the Same Percent",
    "easy",
    2,
    ["growth"],
    "Sales are `first` now and grow by `percent` percent a month, rounded down to whole pieces each month. Return the sales of the next 6 months.",
    [
      ["first", "int", whole(1, 900, 10000)],
      ["percent", "int", whole(1, 40)],
    ],
    "int[]",
    (f, p) => {
      let v = f;
      return Array.from({ length: 6 }, () => (v = Math.floor((v * (100 + p)) / 100)));
    },
    [
      "Each month builds on the last one.",
      "Round at every step.",
      "Growth on growth: that's why it bends upwards.",
    ],
    "Adding the same number each month.",
  ),
  one<[number[], number[]]>(
    "pl-knn",
    "The Three Most Similar Days",
    "hard",
    3,
    ["regression", "neighbours"],
    [
      "`temp[i]` and `sold[i]` describe past days; the last entry of `temp` is tomorrow's temperature, for which nothing is known yet. Forecast tomorrow: the mean of sold on the 3 days with the nearest temperature (equally near: the earlier day).",
      FIVE,
    ],
    [
      ["temp", "int[]", nums(5, 45, 5)],
      ["sold", "int[]", nums(0, 200, 5)],
    ],
    "double",
    (t, s) => {
      const x = t[t.length - 1] ?? 0;
      return mean(
        t
          .slice(0, -1)
          .map((v, i) => [Math.abs(v - x), i] as const)
          .sort((a, b) => a[0] - b[0] || a[1] - b[1])
          .slice(0, 3)
          .map(([, i]) => s[i] ?? 0),
      );
    },
    [
      "Distance in degrees, then sort.",
      "Pairs of (distance, index) keep the order.",
      "No formula, no line: just “what happened on such days?”.",
    ],
    "Including tomorrow itself: its distance is 0.",
    {
      fit: ([t, s]) => {
        const n = Math.min(t.length, s.length);
        return [t.slice(0, n), s.slice(0, n - 1)];
      },
    },
  ),
  one<[number[], number, number]>(
    "pl-scenario",
    "Best, Usual, Worst",
    "medium",
    5,
    ["scenarios", "decision"],
    "`demand` are possible demands, all equally likely. You buy `buy` pieces for 6 each and sell what's asked for at 10; what's left brings `rest` each. Return `[worst profit, best profit, sum of all profits]`.",
    [
      ["demand", "int[]", nums(0, 200, 3)],
      ["buy", "int", whole(20, 150)],
      ["rest", "int", whole(0, 5)],
    ],
    "int[]",
    (d, b, r) => {
      const p = d.map((x) => {
        const s = Math.min(x, b);
        return 10 * s + r * (b - s) - 6 * b;
      });
      return [Math.min(...p), Math.max(...p), sum(p)];
    },
    [
      "Sold = min(demand, bought).",
      "Three parts: sales, leftovers, cost.",
      "Compare a few values of buy before you decide.",
    ],
    "Selling more than you bought.",
  ),
];

const reports = (): Problem[] => [
  one<[number[][]]>(
    "rp-subtotals",
    "A Report That Adds Up",
    "medium",
    3,
    ["report", "grouping"],
    "Rows are [region, shop, sales], sorted by region. Return the report's lines: each row, after the last row of a region a line [region, 0, its sum], and at the end [0, 0, the grand total].",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 200 rows, regions from 1 to 9",
          (r: Rng, big: boolean) =>
            r
              .many(big ? 150 : r.int(4, 6), () => [
                r.int(1, big ? 9 : 3),
                r.int(1, 50),
                r.int(1, 99),
              ])
              .sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0)),
          [[[1, 1, 5]]],
        ),
      ],
    ],
    "int[][]",
    (rows) => {
      const o: number[][] = [];
      let s = 0;
      rows.forEach((r, i) => {
        o.push(r);
        s += at(r, 2);
        if (at(rows[i + 1], 0) !== r[0]) {
          o.push([at(r, 0), 0, s]);
          s = 0;
        }
      });
      return [...o, [0, 0, sum(rows.map((r) => at(r, 2)))]];
    },
    [
      "Look ahead: does the region change?",
      "Then write the sum and begin anew.",
      "The grand total comes from the rows, not from the subtotals.",
    ],
    "Adding the subtotals into the grand total.",
  ),
  one<[number[]]>(
    "rp-spark",
    "A Chart Made of Letters",
    "easy",
    1,
    ["chart", "scaling"],
    "Draw the values as one character each: the digits 0 to 9, where 0 is the smallest and 9 the largest: 9 × (value − smallest) / (largest − smallest), rounded down. If all are equal, all are 0.",
    [["values", "int[]", nums(0, 300, 2)]],
    "string",
    (v) => {
      const a = Math.min(...v),
        b = Math.max(...v);
      return v.map((x) => (a === b ? 0 : Math.floor((9 * (x - a)) / (b - a)))).join("");
    },
    [
      "Find the borders first.",
      "One digit for each value, joined.",
      "A small line in a table says more than ten numbers.",
    ],
    "Dividing by the largest value.",
  ),
  one<[number[], number[]]>(
    "rp-plan",
    "Against the Plan",
    "easy",
    4,
    ["plan", "comparison"],
    "Return for each month `[difference to the plan, difference since the start of the year]`.",
    [
      ["actual", "int[]", nums(0, 200)],
      ["plan", "int[]", nums(0, 200)],
    ],
    "int[][]",
    (a, b) => {
      let t = 0;
      return a.map((x, i) => {
        const d = x - (b[i] ?? 0);
        t += d;
        return [d, t];
      });
    },
    [
      "Difference first, then a running sum of it.",
      "A bad month may be fine over the year.",
      "Positive means above the plan.",
    ],
    "Running totals of only one of the two.",
    {
      fit: ([a, b]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n)];
      },
    },
  ),
  one<[number[], number]>(
    "rp-alarm",
    "Unusual or Not?",
    "medium",
    5,
    ["monitoring"],
    "Return the indexes i ≥ `k` at which the value differs from the median of the `k` values before it by more than half of that median.",
    [
      ["values", "int[]", nums(10, 200, 5)],
      ["k", "int", whole(3, 4)],
    ],
    "int[]",
    (v, k) =>
      v
        .map((_, i) => i)
        .filter(
          (i) =>
            i >= k &&
            2 * Math.abs((v[i] ?? 0) - median(v.slice(i - k, i))) > median(v.slice(i - k, i)),
        ),
    [
      "The median of the window before.",
      "It isn't disturbed by one earlier outlier.",
      "More than half, not exactly half.",
    ],
    "Using the mean, which one outlier moves.",
  ),
  one<[string[], number]>(
    "rp-top-others",
    "The Best, and the Rest",
    "easy",
    3,
    ["report", "ranking"],
    '`sales` are texts "name amount" with different names. Return "name amount" for the `n` largest (equal ones by name) and at the end "others amount" if there are more.',
    [
      [
        "sales",
        "string[]",
        made(
          "1 to 100 texts",
          (r: Rng, big: boolean) =>
            (big
              ? r.many(80, (i) => `p${i}`)
              : r.shuffle(["tea", "pen", "lamp", "bag", "rug", "cup"]).slice(0, r.int(3, 6))
            ).map((n) => `${n} ${r.int(1, 90)}`),
          [["tea 5"]],
        ),
      ],
      ["n", "int", whole(1, 3, 10)],
    ],
    "string[]",
    (l, n) => {
      const r = l
        .map((x) => x.split(" "))
        .map(([a = "", b]) => [a, Number(b)] as const)
        .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
      return [
        ...r.slice(0, n).map(([a, b]) => `${a} ${b}`),
        ...(r.length > n ? [`others ${sum(r.slice(n).map((x) => x[1]))}`] : []),
      ];
    },
    [
      "Sort by (−amount, name).",
      "Cut, and add up what's left.",
      "Nobody reads a legend with forty entries.",
    ],
    "Writing “others 0”.",
  ),
  one<[number[]]>(
    "rp-round",
    "Percent That Make 100",
    "hard",
    3,
    ["rounding", "shares"],
    "Return the shares of the values in percent as whole numbers that add up to exactly 100: round all down, then give the missing points one by one to those with the largest cut-off fraction, equal ones from the left.",
    [["values", "int[]", nums(1, 90, 2)]],
    "int[]",
    (v) => {
      const w = 100;
      const s = sum(v),
        base = v.map((x) => Math.floor((x * w) / s));
      const order = v
        .map((x, i) => [(x * w) % s, i] as const)
        .sort((a, b) => b[0] - a[0] || a[1] - b[1]);
      const miss = w - sum(base);
      for (const [, i] of order.slice(0, miss)) base[i] = (base[i] ?? 0) + 1;
      return base;
    },
    ["Round down first.", "How many points are missing?", "The remainders say who gets them."],
    "Ordinary rounding: 33 + 33 + 33 = 99.",
  ),
  one<[number[][]]>(
    "rp-pivot-total",
    "Rows, Columns and the Corner",
    "easy",
    3,
    ["pivot"],
    "Add to the table a last column with the sum of each row, and a last row with the sum of each column (the corner holds everything).",
    [
      [
        "table",
        "int[][]",
        made(
          "1 to 30 rows of 3 numbers from 0 to 50",
          (r: Rng, big: boolean) =>
            r.many(big ? 25 : r.int(2, 3), () => r.many(3, () => r.int(0, 50))),
          [[[1, 2, 3]]],
        ),
      ],
    ],
    "int[][]",
    (t) => {
      const w = t.map((r) => [...r, sum(r)]);
      return [...w, (w[0] ?? []).map((_, i) => sum(w.map((r) => at(r, i))))];
    },
    [
      "Rows first, then the columns of the wider table.",
      "The corner is right by itself.",
      "Check: both ways of adding give the same.",
    ],
    "Adding the row sums into the columns twice.",
  ),
];

export const MORE_DATA_FAMILIES: Family[] = [
  family("product_analytics", "Reading an event log", logs),
  family("product_analytics", "Experiments in rupees", tests),
  family("product_analytics", "Budgets and mixes", money),
  family("predictive", "From a forecast to a plan", plans),
  family("descriptive", "Reports that add up", reports),
];
