import { family, made, sum, whole, type Family, type Gen, type Problem, type Rng } from "../kit.js";
import { nums, one } from "./data-describe.js";

/** The machine half of a trading firm: order books, memory, caches and the wire between them. */

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/* -------------------------------------------------------------------------------- Order books */

type Side = "B" | "S";
type Order = { id: number; side: Side; price: number; size: number };
const ORDERS = (extra: string[] = []): Gen<string[]> =>
  made(
    `1 to 300 texts "B 101 5" (buy 5 at up to 101) or "S 103 2" (sell 2 at 103 or more)${extra.length ? ` or ${extra.join(" or ")}` : ""}; an order's number is its place in the list, from 1`,
    (r: Rng, big: boolean) =>
      r.many(big ? 250 : r.int(5, 8), (i) => {
        if (extra.length && i > 1 && r.next() < 0.22) return `C ${r.int(1, i)}`;
        const s = r.next() < 0.5 ? "B" : "S";
        return `${s} ${(s === "B" ? 100 : 101) + r.int(-3, 3)} ${r.int(1, 9)}`;
      }),
    [["B 100 1"], ["B 100 1", "S 100 1"]],
  );
type Fill = { price: number; size: number; maker: number; taker: number };
/** How resting orders of one price share an incoming one: by time, or by size. */
type Rule = "time" | "size" | "last";
const match = (texts: string[], rule: Rule = "time"): { book: Order[]; fills: Fill[] } => {
  let book: Order[] = [];
  const fills: Fill[] = [];
  texts.forEach((x, i) => {
    const [k = "", a, b] = x.split(" ");
    if (k === "C") {
      book = book.filter((o) => o.id !== Number(a));
      return;
    }
    const market = k[1] === "M",
      brief = k[1] === "I";
    const me: Order = {
      id: i + 1,
      side: k[0] as Side,
      price: market ? (k[0] === "B" ? Infinity : 0) : Number(a),
      size: Number(market ? a : b),
    };
    const others = book
      .filter(
        (o) => o.side !== me.side && (me.side === "B" ? o.price <= me.price : o.price >= me.price),
      )
      .sort(
        (p, q) =>
          (me.side === "B" ? p.price - q.price : q.price - p.price) ||
          (rule === "size" ? q.size - p.size : 0) ||
          (rule === "last" ? q.id - p.id : p.id - q.id),
      );
    for (const o of others) {
      if (!me.size) break;
      const n = Math.min(o.size, me.size);
      o.size -= n;
      me.size -= n;
      fills.push({ price: o.price, size: n, maker: o.id, taker: me.id });
    }
    book = book.filter((o) => o.size);
    if (me.size && !market && !brief) book.push(me);
  });
  return { book, fills };
};
const best = (b: Order[], s: Side) => {
  const p = b.filter((o) => o.side === s).map((o) => o.price);
  return p.length ? (s === "B" ? Math.max(...p) : Math.min(...p)) : 0;
};
const RULES =
  "An incoming order trades at once with resting orders of the other side whose price fits: the best price first, at equal prices the earlier order; it trades at the resting order's price. What's left rests in the book.";
const BOOKASKS: {
  id: string;
  name: string;
  level: "medium" | "hard";
  text: string;
  returns: "int" | "int[]" | "int[][]";
  get: (m: ReturnType<typeof match>) => number | number[] | number[][];
}[] = [
  {
    id: "best",
    name: "The Best Prices",
    level: "medium",
    text: "Return `[best buy price, best sell price]` in the book at the end, 0 for an empty side.",
    returns: "int[]",
    get: ({ book }) => [best(book, "B"), best(book, "S")],
  },
  {
    id: "volume",
    name: "How Much Was Traded?",
    level: "medium",
    text: "Return the number of pieces that were traded.",
    returns: "int",
    get: ({ fills }) => sum(fills.map((f) => f.size)),
  },
  {
    id: "fills",
    name: "Every Trade",
    level: "hard",
    text: "Return the trades in order as `[resting order's number, incoming order's number, price, pieces]`.",
    returns: "int[][]",
    get: ({ fills }) => fills.map((f) => [f.maker, f.taker, f.price, f.size]),
  },
  {
    id: "depth",
    name: "The Levels",
    level: "hard",
    text: "Return the buy side at the end as `[price, pieces]`, the highest price first, with all orders of a price added up.",
    returns: "int[][]",
    get: ({ book }) => {
      const m = new Map<number, number>();
      for (const o of book) if (o.side === "B") m.set(o.price, (m.get(o.price) ?? 0) + o.size);
      return [...m].sort((a, b) => b[0] - a[0]).map((r) => [...r]);
    },
  },
  {
    id: "left",
    name: "Who Is Still Waiting?",
    level: "hard",
    text: "Return the numbers of the orders that rest in the book at the end, ascending.",
    returns: "int[]",
    get: ({ book }) => book.map((o) => o.id).sort((a, b) => a - b),
  },
];
const bookProblems = (cancel: boolean): Problem[] =>
  BOOKASKS.filter((a) => !cancel || a.id !== "volume").map((a) =>
    one<[string[]]>(
      `book-${cancel ? "cancel-" : ""}${a.id}`,
      `${cancel ? "Matching Engine With Cancels" : "Matching Engine"}: ${a.name}`,
      cancel ? "hard" : a.level,
      1,
      ["order book", "matching"],
      [
        "`orders` arrive one after the other.",
        RULES,
        ...(cancel
          ? ['"C 3" takes order 3 out of the book; if it isn\'t there any more, nothing happens.']
          : []),
        a.text,
      ],
      [["orders", "string[]", ORDERS(cancel ? ['"C 3"'] : [])]],
      a.returns,
      (o) => a.get(match(o)),
      [
        "Two sorted sides. For each price a queue, first come first served.",
        "While the incoming order has pieces left and the best price fits: trade.",
        cancel
          ? "Keep a map from an order's number to where it stands, so that a cancel costs O(1)."
          : "In C++: std::map of price levels, or an array when prices lie close together.",
      ],
      "Trading at the incoming order's price.",
    ),
  );

const MARKET: Gen<string[]> = made(
  '1 to 300 texts "B 101 5", "S 103 2", or without a price "BM 5" and "SM 2"; an order\'s number is its place in the list, from 1',
  (r: Rng, big: boolean) =>
    r.many(big ? 250 : r.int(6, 9), () => {
      const s = r.next() < 0.5 ? "B" : "S";
      return r.next() < 0.28
        ? `${s}M ${r.int(1, 12)}`
        : `${s} ${(s === "B" ? 100 : 101) + r.int(-3, 1)} ${r.int(1, 9)}`;
    }),
  [["BM 1"], ["S 100 1", "BM 5"]],
);
const variant = (
  id: string,
  name: string,
  more: string,
  gen: Gen<string[]>,
  rule: Rule,
  hint: string,
): Problem[] =>
  BOOKASKS.map((a) =>
    one<[string[]]>(
      `book-${id}-${a.id}`,
      `${name}: ${a.name}`,
      a.level,
      1,
      ["order book", "matching"],
      ["`orders` arrive one after the other.", RULES, more, a.text],
      [["orders", "string[]", gen]],
      a.returns,
      (o) => a.get(match(o, rule)),
      [
        hint,
        "While the incoming order has pieces left and the best price fits: trade.",
        "Write the matching once, and change only the rule.",
      ],
      "Trading at the incoming order's price.",
    ),
  );

const BRIEF: Gen<string[]> = made(
  '1 to 300 texts "B 101 5", "S 103 2", "BI 101 5" or "SI 100 2"; an order\'s number is its place in the list, from 1',
  (r: Rng, big: boolean) =>
    r.many(big ? 250 : r.int(6, 9), () => {
      const s = r.next() < 0.5 ? "B" : "S";
      return `${s}${r.next() < 0.35 ? "I" : ""} ${(s === "B" ? 100 : 101) + r.int(-3, 3)} ${r.int(1, 9)}`;
    }),
  [["BI 100 1"], ["S 100 1", "BI 100 5"]],
);

const LEVELS: Gen<number[][]> = made(
  "1 to 50 rows [price, pieces], best price first (ascending)",
  (r: Rng, big: boolean) => {
    let p = 100;
    return r.many(big ? 40 : r.int(3, 5), () => [(p += r.int(1, 3)), r.int(1, 20)]);
  },
  [[[100, 5]]],
);
const FIVE = "Answers with decimals are compared up to five places.";
const markets = (): Problem[] => [
  one<[number, number, number, number]>(
    "mk-micro",
    "Not Quite the Middle",
    "easy",
    2,
    ["microprice"],
    [
      "The best buy is `bid` with `bidsize` pieces, the best sell `ask` with `asksize`. Return the microprice (bid × asksize + ask × bidsize) / (bidsize + asksize).",
      FIVE,
    ],
    [
      ["bid", "int", whole(90, 100, 1000)],
      ["bidsize", "int", whole(1, 90)],
      ["ask", "int", whole(101, 110, 1010)],
      ["asksize", "int", whole(1, 90)],
    ],
    "double",
    (b, x, a, y) => (b * y + a * x) / (x + y),
    [
      "Many buyers push the price up: towards the ask.",
      "Each price is weighted with the size of the OTHER side.",
      "It predicts the next move better than the mid.",
    ],
    "Weighting each price with its own size.",
    { fit: ([b, x, a, y]) => [b, x, Math.max(a, b + 1), y] },
  ),
  one<[number[][], number]>(
    "mk-walk",
    "What Does a Large Order Cost?",
    "medium",
    2,
    ["order book", "impact"],
    "You buy `n` pieces at once against the sell side `levels`. Return the total you pay; if there aren't enough pieces, -1.",
    [
      ["levels", "int[][]", LEVELS],
      ["n", "int", whole(1, 40, 900)],
    ],
    "int",
    (l, n) => {
      let t = 0,
        k = n;
      for (const [p = 0, q = 0] of l) {
        const m = Math.min(k, q);
        t += m * p;
        k -= m;
      }
      return k ? -1 : t;
    },
    [
      "Take the cheapest level first.",
      "min(what's left, what's there).",
      "The difference to n × best price is your impact.",
    ],
    "Multiplying everything by the best price.",
  ),
  one<[number[][]]>(
    "mk-vwap",
    "The Price of the Day",
    "easy",
    2,
    ["VWAP"],
    ["Rows are trades [price, pieces]. Return the volume-weighted average price.", FIVE],
    [
      [
        "trades",
        "int[][]",
        made(
          "1 to 300 rows",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(3, 6), () => [r.int(95, 110), r.int(1, 50)]),
          [[[100, 1]]],
        ),
      ],
    ],
    "double",
    (t) => sum(t.map(([p = 0, q = 0]) => p * q)) / sum(t.map((r) => r[1] ?? 0)),
    [
      "Money / pieces.",
      "A trade of 50 counts fifty times.",
      "Large orders are measured against it.",
    ],
    "Averaging the prices.",
  ),
  one<[number[][]]>(
    "mk-imbalance",
    "More Buyers Than Sellers?",
    "easy",
    2,
    ["order flow"],
    "Rows are [size of the best buy, size of the best sell] over time. Return 100 × (Σ buy − Σ sell) / (Σ buy + Σ sell), rounded down.",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 rows of 2 numbers from 1 to 100",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(3, 6), () => [r.int(1, 100), r.int(1, 100)]),
          [[[1, 1]]],
        ),
      ],
    ],
    "int",
    (r) => {
      const b = sum(r.map((x) => x[0] ?? 0)),
        s = sum(r.map((x) => x[1] ?? 0));
      return Math.floor((100 * (b - s)) / (b + s));
    },
    [
      "Two sums.",
      "From −100 to 100.",
      "Above 0: the next move is more often up, for a few milliseconds.",
    ],
    "Rounding towards 0 for negative numbers.",
  ),
  one<[number[], number]>(
    "mk-inventory",
    "Lean Against What You Hold",
    "medium",
    3,
    ["market making"],
    "You hold `inventory[i]` pieces at moment i. Your quote's middle is mid − inventory × `skew`, where mid is 100. Return the buy and sell price `[middle − 2, middle + 2]` for each moment.",
    [
      ["inventory", "int[]", nums(-10, 10)],
      ["skew", "int", whole(0, 2)],
    ],
    "int[][]",
    (v, k) => v.map((x) => [100 - x * k - 2, 100 - x * k + 2]),
    [
      "Too much in stock: move both prices down.",
      "Then others buy from you rather than sell to you.",
      "The spread stays the same.",
    ],
    "Changing only one of the two prices.",
  ),
  one<[string[]]>(
    "mk-tick",
    "Who Started the Trade?",
    "easy",
    2,
    ["trade classification"],
    '`trades` are texts "price bid ask": the trade\'s price and the best prices before it. Return for each 1 if a buyer started it (price ≥ ask), -1 if a seller did (price ≤ bid), else 0.',
    [
      [
        "trades",
        "string[]",
        made(
          "1 to 300 texts",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(3, 6), () => {
              const b = r.int(95, 105),
                a = b + r.int(1, 3);
              return `${r.int(b, a)} ${b} ${a}`;
            }),
          [["100 100 101"]],
        ),
      ],
    ],
    "int[]",
    (t) =>
      t.map((x) => {
        const [p = 0, b = 0, a = 0] = x.split(" ").map(Number);
        return p >= a ? 1 : p <= b ? -1 : 0;
      }),
    ["Who crossed the spread?", "At the ask: a buyer in a hurry.", "In the middle, nobody knows."],
    "Comparing with the price after the trade.",
  ),
  one<[number[], number]>(
    "mk-twap",
    "Little by Little",
    "easy",
    4,
    ["execution"],
    "You must buy `total` pieces over as many moments as `volume` has numbers, in proportion to the expected volume, rounded down; what's left goes into the last moment. Return the pieces for each moment.",
    [
      ["volume", "int[]", nums(1, 90, 2)],
      ["total", "int", whole(20, 500, 100000)],
    ],
    "int[]",
    (v, t) => {
      const s = sum(v),
        o = v.map((x) => Math.floor((x * t) / s));
      o[o.length - 1] = (o.at(-1) ?? 0) + t - sum(o);
      return o;
    },
    [
      "Share of the volume × total.",
      "Follow the crowd: then you move the price least.",
      "The sum must be exactly total.",
    ],
    "Losing the rounded-off pieces.",
  ),
  one<[number[], number[]]>(
    "mk-shortfall",
    "What Did Waiting Cost?",
    "medium",
    4,
    ["execution", "implementation shortfall"],
    "You decided to buy when the price was `prices[0]`. At moment i you bought `pieces[i]` at `prices[i]`. Return what you paid more than if everything had been bought at once at the first price.",
    [
      ["prices", "int[]", nums(90, 110, 2)],
      ["pieces", "int[]", nums(0, 50, 2)],
    ],
    "int",
    (p, q) => sum(p.map((x, i) => (x - (p[0] ?? 0)) * (q[i] ?? 0))),
    [
      "Difference to the first price × pieces.",
      "Below 0: waiting paid off.",
      "Too fast moves the price, too slow risks it running away.",
    ],
    "Comparing with the last price.",
    {
      fit: ([a, b]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n)];
      },
    },
  ),
  one<[number, number, number]>(
    "mk-fees",
    "Is the Spread Enough?",
    "easy",
    3,
    ["fees", "market making"],
    "You buy at the bid and sell at the ask, `spread` paise apart, `pieces` at a time. Each side costs `fee` paise per 100 pieces, rounded up to full hundreds. Return the profit of one round trip in paise.",
    [
      ["spread", "int", whole(1, 20)],
      ["pieces", "int", whole(1, 500)],
      ["fee", "int", whole(0, 300)],
    ],
    "int",
    (s, n, f) => s * n - 2 * f * Math.ceil(n / 100),
    [
      "Two trades, two fees.",
      "Hundreds are rounded up.",
      "Many markets can't be made because of this line.",
    ],
    "Charging the fee once.",
  ),
  one<[number[], number[]]>(
    "mk-adverse",
    "They Knew More Than You",
    "hard",
    3,
    ["adverse selection"],
    "Each fill i: `side[i]` is 1 if you bought, −1 if you sold (0 never comes), and `move[i]` how far the price went in the second after. Each fill earned half the spread, 2. Return `[total of all fills, number of fills that lost money]`, where a fill brings 2 + side × move.",
    [
      [
        "side",
        "int[]",
        made(
          "numbers 1 or -1",
          (r: Rng, big: boolean) => r.many(big ? 300 : r.int(4, 8), () => r.pick([1, -1])),
          [[1]],
        ),
      ],
      ["move", "int[]", nums(-6, 6)],
    ],
    "int[]",
    (s, m) => {
      const v = s.map((x, i) => 2 + x * (m[i] ?? 0));
      return [sum(v), v.filter((x) => x < 0).length];
    },
    [
      "You bought and it fell: that hurts.",
      "Half the spread is all you have against it.",
      "Who trades with you often knows something.",
    ],
    "Counting only the spread as profit.",
    {
      fit: ([a, b]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n)];
      },
    },
  ),
  one<[number[][], number]>(
    "mk-candles",
    "Candles From Trades",
    "easy",
    2,
    ["market data", "candles"],
    "Rows are [second, price], by time. Return for each piece of `size` seconds that has a trade `[piece, first, highest, lowest, last price]`.",
    [
      [
        "trades",
        "int[][]",
        made(
          "1 to 400 rows",
          (r: Rng, big: boolean) => {
            let t = 0;
            return r.many(big ? 350 : r.int(5, 8), () => [(t += r.int(0, 9)), r.int(95, 106)]);
          },
          [[[0, 100]]],
        ),
      ],
      ["size", "int", whole(5, 20)],
    ],
    "int[][]",
    (t, s) => {
      const m = new Map<number, number[]>();
      for (const [x = 0, p = 0] of t) {
        const k = Math.floor(x / s);
        m.set(k, [...(m.get(k) ?? []), p]);
      }
      return [...m].map(([k, v]) => [k, v[0] ?? 0, Math.max(...v), Math.min(...v), v.at(-1) ?? 0]);
    },
    [
      "Piece = second / size, rounded down.",
      "Open, high, low, close.",
      "Pieces without a trade are left out here; a chart must decide what to draw.",
    ],
    "Sorting the prices: then first and last are lost.",
  ),
  one<[number, number, number]>(
    "mk-tickround",
    "Only Some Prices Are Allowed",
    "easy",
    1,
    ["tick size"],
    "Prices must be multiples of `tick` paise. Return `[the highest allowed price not above want, the lowest allowed price not below want, the one of the two for a buyer who never pays more than want]`. `day` is the reference price: the result must stay within ±10 percent of it, else return [0, 0, 0] when want itself is outside.",
    [
      ["want", "int", whole(900, 1100, 10000)],
      ["tick", "int", made("1, 5, 10 or 25", (r: Rng) => r.pick([1, 5, 10, 25]), [5])],
      ["day", "int", whole(950, 1050, 10000)],
    ],
    "int[]",
    (w, t, d) => {
      if (10 * w > 11 * d || 10 * w < 9 * d) return [0, 0, 0];
      const a = Math.floor(w / t) * t,
        b = Math.ceil(w / t) * t;
      return [a, b, a];
    },
    [
      "Round down and round up to the tick.",
      "A buyer rounds down, a seller up.",
      "Outside the band the exchange refuses the order.",
    ],
    "Rounding to the nearest: a buyer might pay too much.",
  ),
  one<[number[], number[], number]>(
    "mk-basket",
    "The Whole and Its Parts",
    "medium",
    3,
    ["arbitrage", "index"],
    "A fund holds `pieces[i]` shares of each company, whose prices are `prices[i]`. The fund itself trades at `fund`. Return the riskless profit of buying the cheaper side and selling the dearer one, after a cost of 1 for each company and 1 for the fund; 0 if nothing is left.",
    [
      ["pieces", "int[]", nums(1, 9, 2)],
      ["prices", "int[]", nums(5, 60, 2)],
      ["fund", "int", whole(200, 900, 100000)],
    ],
    "int",
    (q, p, f) => Math.max(0, Math.abs(sum(q.map((x, i) => x * (p[i] ?? 0))) - f) - q.length - 1),
    [
      "Value of the parts = Σ pieces × price.",
      "The gap, whichever way, minus the costs.",
      "Many watch this gap: it lives for microseconds.",
    ],
    "Forgetting the costs.",
    {
      fit: ([a, b, f]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n), f];
      },
    },
  ),
  one<[string[]]>(
    "mk-position",
    "Long, Short or Flat",
    "easy",
    4,
    ["position"],
    '`fills` are texts "TCS B 5". Return "name position" for each stock whose position (bought − sold) isn\'t 0, by name.',
    [
      [
        "fills",
        "string[]",
        made(
          "1 to 300 texts",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 250 : r.int(4, 7),
              () =>
                `${r.pick(["TCS", "INFY", "SBIN", ...(big ? ["ITC", "LT"] : [])])} ${r.pick(["B", "S"])} ${r.int(1, 9)}`,
            ),
          [["TCS B 5", "TCS S 5"]],
        ),
      ],
    ],
    "string[]",
    (f) => {
      const m = new Map<string, number>();
      for (const x of f) {
        const [n = "", s, q] = x.split(" ");
        m.set(n, (m.get(n) ?? 0) + (s === "B" ? 1 : -1) * Number(q));
      }
      return [...m]
        .filter((x) => x[1])
        .sort((a, b) => (a[0] < b[0] ? -1 : 1))
        .map(([n, q]) => `${n} ${q}`);
    },
    [
      "A dictionary from name to number.",
      "Below 0 means short.",
      "At the end of the day, many want all of them at 0.",
    ],
    "Keeping stocks at 0 in the list.",
  ),
  one<[string[]]>(
    "mk-auction",
    "One Price for Everyone",
    "hard",
    1,
    ["auction"],
    [
      "`orders` as in an order book, but nothing trades until the auction. Return `[price, pieces]`: the price at which most pieces can trade; of equal ones, the lowest. At price p, buyers with a limit ≥ p and sellers with a limit ≤ p take part; min(both sums) trades. Only limits of the orders are possible prices.",
      "If nothing can trade, return [0, 0].",
    ],
    [["orders", "string[]", ORDERS()]],
    "int[]",
    (l) => {
      const o = l.map((x) => x.split(" ")).map(([s, p, q]) => ({ s, p: Number(p), q: Number(q) }));
      let top = [0, 0];
      for (const p of [...new Set(o.map((x) => x.p))].sort((a, b) => a - b)) {
        const n = Math.min(
          sum(o.filter((x) => x.s === "B" && x.p >= p).map((x) => x.q)),
          sum(o.filter((x) => x.s === "S" && x.p <= p).map((x) => x.q)),
        );
        if (n > (top[1] ?? 0)) top = [p, n];
      }
      return top;
    },
    [
      "Try every price that occurs.",
      "Demand falls with the price, supply rises.",
      "That's how exchanges open in the morning.",
    ],
    "Matching the orders one by one.",
  ),
];

/* --------------------------------------------------------------------- Memory, written by hand */

const OPS = (kinds: [string, number, boolean][]): Gen<string[]> =>
  made(
    `1 to 400 orders of the kinds ${kinds.map(([k, , n]) => `"${k}${n ? " 5" : ""}"`).join(", ")}`,
    (r: Rng, big: boolean) =>
      r.many(big ? 350 : r.int(7, 10), () => {
        let x = r.next() * sum(kinds.map((k) => k[1]));
        for (const [k, w, n] of kinds) {
          x -= w;
          if (x <= 0) return n ? `${k} ${r.int(1, big ? 60 : 9)}` : k;
        }
        return kinds[0]?.[0] ?? "";
      }),
    [[`${kinds[0]?.[0]}${kinds[0]?.[2] ? " 1" : ""}`]],
  );
const cpp = (): Problem[] => [
  one<[string[]]>(
    "cx-vector",
    "A Vector That Doubles",
    "easy",
    3,
    ["vector", "amortised cost"],
    'Write a vector: it begins with room for 1; "push x" doubles the room first if it\'s full, and moves all elements; "pop" removes the last one if there is one. Return `[size, room, elements moved in all]`.',
    [
      [
        "ops",
        "string[]",
        OPS([
          ["push", 3, true],
          ["pop", 1, false],
        ]),
      ],
    ],
    "int[]",
    (o) => {
      let n = 0,
        c = 1,
        m = 0;
      for (const x of o)
        if (x === "pop") n = Math.max(0, n - 1);
        else {
          if (n === c) {
            m += n;
            c *= 2;
          }
          n += 1;
        }
      return [n, c, m];
    },
    [
      "Only growing moves elements.",
      "On average less than two moves for each push.",
      "reserve(n) avoids them: in fast code, always.",
    ],
    "Growing by a fixed number: then n pushes cost n².",
  ),
  one<[string[]]>(
    "cx-shared",
    "Who Still Points at It?",
    "medium",
    2,
    ["shared_ptr", "reference counting"],
    '"make a" lets a own a new object, "copy a b" lets b share what a owns, "move a b" gives it to b and leaves a empty, "reset a" empties a. Names are a, b, c; whatever a name owned before is given up. Empty names may be copied or moved. Return for each step how many objects are alive after it.',
    [
      [
        "ops",
        "string[]",
        made(
          "1 to 300 steps",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(5, 8), () => {
              const n = () => r.pick(["a", "b", "c"]);
              const x = r.next();
              if (x < 0.35) return `make ${n()}`;
              if (x < 0.8) {
                const a = n();
                const b = r.pick(["a", "b", "c"].filter((y) => y !== a));
                return `${x < 0.6 ? "copy" : "move"} ${a} ${b}`;
              }
              return `reset ${n()}`;
            }),
          [["make a"], ["reset a"]],
        ),
      ],
    ],
    "int[]",
    (o) => {
      const m = new Map<string, number>();
      let id = 0;
      return o.map((x) => {
        const [k, a = "", b = ""] = x.split(" ");
        const v = m.get(a);
        if (k === "make") m.set(a, (id += 1));
        else if (k === "reset") m.delete(a);
        else {
          if (v === undefined) m.delete(b);
          else m.set(b, v);
          if (k === "move") m.delete(a);
        }
        return new Set(m.values()).size;
      });
    },
    [
      "Which object does each name own?",
      "Alive = different objects that are owned.",
      "A unique_ptr can only be moved.",
    ],
    "Forgetting that the old object of b may die.",
  ),
  one<[string[]]>(
    "cx-pool",
    "A Pool Instead of new",
    "medium",
    4,
    ["memory pool", "free list"],
    'A pool has 8 slots, 0 to 7. "get" gives the slot that was given back last, or, if none was, the lowest one never used; -1 if all are in use. "put 5" gives slot 5 back if it\'s in use, else nothing happens. Return the answers of all "get".',
    [
      [
        "ops",
        "string[]",
        made(
          '1 to 400 orders "get" or "put 3"',
          (r: Rng, big: boolean) => [
            "get",
            ...r.many(big ? 350 : r.int(6, 9), () =>
              r.next() < 0.65 ? "get" : `put ${r.int(0, big ? 7 : 3)}`,
            ),
          ],
          [["get"], ["put 0", "get"]],
        ),
      ],
    ],
    "int[]",
    (o) => {
      const free: number[] = [],
        used = new Set<number>();
      let next = 0;
      const out: number[] = [];
      for (const x of o) {
        if (x === "get") {
          const s = free.pop() ?? (next < 8 ? next++ : -1);
          if (s >= 0) used.add(s);
          out.push(s);
        } else {
          const s = Number(x.split(" ")[1]);
          if (used.delete(s)) free.push(s);
        }
      }
      return out;
    },
    [
      "A stack of free slots.",
      "The last one given back is still in the cache.",
      "No lock, no system call: a few nanoseconds.",
    ],
    "Giving a slot back twice.",
  ),
  one<[number[]]>(
    "cx-pad",
    "Holes in a Struct",
    "medium",
    4,
    ["alignment", "padding"],
    "A struct's members have the sizes `sizes` (1, 2, 4 or 8). Each member begins at a multiple of its own size, and the struct's size is a multiple of its largest member. Return `[size in this order, size with the largest members first]`.",
    [
      [
        "sizes",
        "int[]",
        made(
          "1 to 20 numbers out of 1, 2, 4, 8",
          (r: Rng, big: boolean) => r.many(big ? 18 : r.int(3, 6), () => r.pick([1, 2, 4, 8, 1])),
          [[1], [1, 8]],
        ),
      ],
    ],
    "int[]",
    (v) => {
      const size = (l: number[]) => {
        let at = 0;
        for (const s of l) at = Math.ceil(at / s) * s + s;
        const m = Math.max(...l);
        return Math.ceil(at / m) * m;
      };
      return [size(v), size([...v].sort((a, b) => b - a))];
    },
    [
      "Round the place up before you put a member down.",
      "Don't forget the holes at the end.",
      "char, double, char: 24 bytes instead of 16.",
    ],
    "Adding up the sizes.",
  ),
  one<[string[]]>(
    "cx-copies",
    "Copies You Didn't See",
    "hard",
    2,
    ["copy", "move"],
    'A big object is handed around: "value lvalue" (a function takes it by value, you pass a variable), "value rvalue" (you pass a temporary or std::move), "cref" (by const&), "rref" (by &&, and stored by moving). Return `[copies, moves]`: value lvalue costs 1 copy, value rvalue 1 move, cref nothing, rref 1 move.',
    [
      [
        "calls",
        "string[]",
        made(
          "1 to 200 texts",
          (r: Rng, big: boolean) =>
            r.many(big ? 180 : r.int(4, 7), () =>
              r.pick(["value lvalue", "value rvalue", "cref", "rref"]),
            ),
          [["cref"]],
        ),
      ],
    ],
    "int[]",
    (c) => [
      c.filter((x) => x === "value lvalue").length,
      c.filter((x) => x === "value rvalue" || x === "rref").length,
    ],
    [
      "Count two kinds.",
      "Reading only? const& is free.",
      "A move of a vector copies three pointers, a copy all elements.",
    ],
    "Believing that std::move moves by itself: it only allows it.",
  ),
  one<[number[], number]>(
    "cx-lower",
    "Your Own lower_bound",
    "easy",
    3,
    ["binary search"],
    "Return the index of the first number in the sorted `v` that's not less than `x`; the length if there's none. Write it without a call to the library.",
    [
      [
        "v",
        "int[]",
        made(
          "1 to 1,000 numbers, ascending",
          (r: Rng, big: boolean) =>
            r.many(big ? 900 : r.int(5, 8), () => r.int(0, big ? 5000 : 30)).sort((a, b) => a - b),
          [[5]],
        ),
      ],
      ["x", "int", whole(0, 31, 5001)],
    ],
    "int",
    (v, x) => {
      let a = 0,
        b = v.length;
      while (a < b) {
        const m = (a + b) >> 1;
        if ((v[m] ?? 0) < x) a = m + 1;
        else b = m;
      }
      return a;
    },
    [
      "Half-open range [a, b).",
      "v[m] < x: go right with m + 1.",
      "A version without branches is faster still.",
    ],
    "(a + b) / 2 overflowing for huge arrays.",
  ),
  one<[string[]]>(
    "cx-string",
    "Small Strings Live Inside",
    "easy",
    4,
    ["small string optimisation"],
    "A string of up to 15 characters is stored inside the object; a longer one needs memory from the heap. `words` are put into strings; then all of them are joined into one. Return the number of heap allocations: one for each long word and one for the joined text if it's long.",
    [
      [
        "words",
        "string[]",
        made(
          "1 to 100 words of 1 to 30 letters",
          (r: Rng, big: boolean) =>
            r.many(big ? 80 : r.int(2, 4), () =>
              "abcdefghijklmnopqrstuvwxyzabcd".slice(0, r.pick([3, 5, 15, 16, 20])),
            ),
          [["a"], ["abcdefghijklmnop"]],
        ),
      ],
    ],
    "int",
    (w) => w.filter((x) => x.length > 15).length + Number(w.join("").length > 15),
    [
      "Exactly 15 still fits.",
      "The joined one may need memory although no part did.",
      "Reserve the length first, or it grows several times.",
    ],
    "Counting 15 as long.",
  ),
  one<[string[]]>(
    "cx-lifetime",
    "Pointing at Nothing",
    "hard",
    2,
    ["lifetime", "dangling"],
    '"open x" makes a variable x in a new inner block (its name is new), "close" ends the innermost block and its variable dies, "ref r x" lets r refer to x, "use r" reads through r. References live outside all blocks and can be set again. Return how many uses go through a reference whose variable is dead (or that was never set).',
    [
      [
        "ops",
        "string[]",
        made(
          "1 to 300 steps; names x1, x2 … and r, s",
          (r: Rng, big: boolean) => {
            let n = 0;
            const open: string[] = [];
            return [
              "open x0",
              ...r.many(big ? 250 : r.int(6, 9), () => {
                if (!open.length && !n) open.push("x0");
                const x = r.next();
                if (x < 0.25) {
                  n += 1;
                  open.push(`x${n}`);
                  return `open x${n}`;
                }
                if (x < 0.45 && open.length) {
                  open.pop();
                  return "close";
                }
                if (x < 0.7 && open.length) return `ref ${r.pick(["r", "s"])} ${r.pick(open)}`;
                return `use ${r.pick(["r", "s"])}`;
              }),
            ];
          },
          [["use r"], ["open x0", "ref r x0", "close", "use r"]],
        ),
      ],
    ],
    "int",
    (o) => {
      const open: string[] = [];
      const ref = new Map<string, string>();
      let bad = 0;
      for (const x of o) {
        const [k, a = "", b = ""] = x.split(" ");
        if (k === "open") open.push(a);
        else if (k === "close") open.pop();
        else if (k === "ref") ref.set(a, b);
        else if (!open.includes(ref.get(a) ?? "")) bad += 1;
      }
      return bad;
    },
    [
      "A stack of open blocks.",
      "Is the variable still on the stack when it's used?",
      "The compiler won't tell you; a sanitizer will.",
    ],
    "Checking when the reference is set instead of when it's used.",
  ),
];

/* ------------------------------------------------------------------ Caches, bits and lock-free */

const TOUCH: Gen<number[]> = made(
  "1 to 1,000 addresses from 0 to 4,095",
  (r: Rng, big: boolean) => {
    let a = r.int(0, 500);
    return r.many(
      big ? 900 : r.int(7, 10),
      () =>
        (a = r.next() < 0.6 ? Math.min(4095, a + r.pick([4, 8, 64])) : r.int(0, big ? 4095 : 700)),
    );
  },
  [[0], [0, 63, 64]],
);
const lowlat = (): Problem[] => [
  one<[number[], number]>(
    "ll-direct",
    "Hits in a Simple Cache",
    "medium",
    1,
    ["cache"],
    "A cache holds `lines` lines of 64 bytes. Address a lies in the block a / 64, and block b can only stand in line b % lines. Return the number of hits.",
    [
      ["touch", "int[]", TOUCH],
      ["lines", "int", whole(1, 8, 64)],
    ],
    "int",
    (t, n) => {
      const c = new Map<number, number>();
      let h = 0;
      for (const a of t) {
        const b = Math.floor(a / 64);
        if (c.get(b % n) === b) h += 1;
        else c.set(b % n, b);
      }
      return h;
    },
    [
      "Block first, then line.",
      "A hit needs the right block in the line.",
      "Neighbours come along for free: 64 bytes at a time.",
    ],
    "Comparing addresses instead of blocks.",
  ),
  one<[number[], number]>(
    "ll-assoc",
    "Two Places for Each Block",
    "hard",
    1,
    ["cache", "LRU"],
    "A cache has `sets` sets of 2 lines with 64 bytes. Block b = a / 64 can stand in either line of set b % sets; the one used longer ago is replaced. Return the number of hits.",
    [
      ["touch", "int[]", TOUCH],
      ["sets", "int", whole(1, 4, 32)],
    ],
    "int",
    (t, n) => {
      const c = new Map<number, number[]>();
      let h = 0;
      for (const a of t) {
        const b = Math.floor(a / 64),
          s = c.get(b % n) ?? [];
        if (s.includes(b)) h += 1;
        c.set(b % n, [b, ...s.filter((x) => x !== b)].slice(0, 2));
      }
      return h;
    },
    [
      "A tiny list for each set, newest first.",
      "A hit also moves the block to the front.",
      "Two arrays that lie badly fight for the same set.",
    ],
    "Forgetting to renew the order on a hit.",
  ),
  one<[number, number]>(
    "ll-order",
    "Rows or Columns First?",
    "easy",
    1,
    ["cache", "loops"],
    "An n × n table of 8-byte numbers lies row after row in memory, beginning at 0. The cache holds only one line of 64 bytes. Return `[misses going row by row, misses going column by column]`; `n` is a multiple of 8. `rounds` times in a row.",
    [
      ["n", "int", made("a multiple of 8 from 8 to 64", (r: Rng) => 8 * r.int(1, 8), [8])],
      ["rounds", "int", whole(1, 5)],
    ],
    "int[]",
    (n, k) => [k * n * (n / 8), n * n * k],
    [
      "Eight numbers fit into a line.",
      "Going down a column, each step is a new line.",
      "Swapping two loops can make a program ten times faster.",
    ],
    "Expecting both to be the same.",
    {},
  ),
  one<[number[]]>(
    "ll-branch",
    "How Often Does It Guess Wrong?",
    "medium",
    2,
    ["branch prediction"],
    "A two-bit counter starts at 0 and predicts “taken” when it's 2 or 3. After each branch it goes up by 1 if it was taken (at most 3), down by 1 if not (at least 0). `taken` holds 1 and 0. Return the number of wrong guesses.",
    [
      [
        "taken",
        "int[]",
        made(
          "1 to 1,000 numbers, 0 or 1",
          (r: Rng, big: boolean) => {
            const p = r.pick([0.5, 0.85, 0.95]);
            return r.many(big ? 900 : r.int(6, 10), () => Number(r.next() < p));
          },
          [[1], [0]],
        ),
      ],
    ],
    "int",
    (t) => {
      let c = 0,
        w = 0;
      for (const x of t) {
        if (Number(c >= 2) !== x) w += 1;
        c = x ? Math.min(3, c + 1) : Math.max(0, c - 1);
      }
      return w;
    },
    [
      "Guess, compare, then learn.",
      "One exception doesn't change its mind.",
      "Each miss costs about 15 cycles: sorted data runs faster.",
    ],
    "Changing the counter before guessing.",
  ),
  one<[string[], number]>(
    "ll-ring",
    "One Writer, One Reader",
    "medium",
    3,
    ["ring buffer", "lock-free"],
    'A ring has `size` slots (a power of two). "put 7" answers 1, or 0 if it\'s full; "get" answers the oldest value, or -1 if it\'s empty. Head and tail only ever grow; the slot is tail & (size − 1). Return all answers.',
    [
      [
        "ops",
        "string[]",
        OPS([
          ["put", 3, true],
          ["get", 2, false],
        ]),
      ],
      ["size", "int", made("2, 4, 8 or 16", (r: Rng) => r.pick([2, 4, 4, 8, 16]), [2])],
    ],
    "int[]",
    (o, n) => {
      const b = Array.from({ length: n }, () => 0);
      let h = 0,
        t = 0;
      return o.map((x) => {
        if (x === "get") {
          if (h === t) return -1;
          const v = b[h & (n - 1)] ?? -1;
          h += 1;
          return v;
        }
        if (t - h === n) return 0;
        b[t & (n - 1)] = Number(x.split(" ")[1]);
        t += 1;
        return 1;
      });
    },
    [
      "Full: tail − head = size.",
      "& (size − 1) is a remainder without a division.",
      "The writer changes only tail, the reader only head: no lock needed.",
    ],
    "Using head == tail for both full and empty.",
  ),
  one<[number[]]>(
    "ll-percentile",
    "The Slowest One in a Hundred",
    "easy",
    5,
    ["latency", "percentiles"],
    "Return `[p50, p99, largest]` of the times in nanoseconds, where the percentile q is the value at index floor(n × q / 100) of the sorted list (at most the last).",
    [["times", "int[]", nums(80, 4000)]],
    "int[]",
    (t) => {
      const s = [...t].sort((a, b) => a - b),
        at = (q: number) => s[Math.min(s.length - 1, Math.floor((s.length * q) / 100))] ?? 0;
      return [at(50), at(99), s.at(-1) ?? 0];
    },
    [
      "Sort once.",
      "The mean hides what hurts.",
      "Orders are lost in the tail: it comes when everybody trades.",
    ],
    "Averaging.",
  ),
  one<[number[], number]>(
    "ll-buckets",
    "A Histogram Without Memory",
    "medium",
    5,
    ["latency", "bits"],
    "Put each time into the bucket floor(log₂(time)): 1 → 0, 2 and 3 → 1, 4 to 7 → 2 … Return the counts of the buckets 0 to `top`; larger ones go into the last.",
    [
      ["times", "int[]", nums(1, 5000)],
      ["top", "int", whole(5, 12)],
    ],
    "int[]",
    (t, k) => {
      const o = range(k + 1).map(() => 0);
      for (const x of t) {
        const b = Math.min(k, 31 - Math.clz32(x));
        o[b] = (o[b] ?? 0) + 1;
      }
      return o;
    },
    [
      "The place of the highest bit: std::bit_width(x) − 1.",
      "One instruction, no division.",
      "Twelve counters instead of a million stored times.",
    ],
    "Working with floating-point logarithms: 8 may land in bucket 2.",
  ),
  one<[number]>(
    "ll-pow2",
    "The Next Power of Two",
    "easy",
    2,
    ["bits"],
    "Return the smallest power of two that's at least `n`, without a loop over all of them if you can.",
    [["n", "int", whole(1, 5000, 1000000000)]],
    "int",
    (n) => (n <= 1 ? 1 : 2 ** (32 - Math.clz32(n - 1))),
    [
      "Take n − 1, find its highest bit, go one further.",
      "std::bit_ceil does it.",
      "A power of two stays what it is.",
    ],
    "Doubling powers of two.",
  ),
  one<[number[]]>(
    "ll-minbits",
    "Without an If",
    "easy",
    2,
    ["branchless", "bits"],
    "`v` holds pairs: v[0] and v[1], v[2] and v[3] … Return the smaller one of each pair. Try b ^ ((a ^ b) & −(a < b)).",
    [
      [
        "v",
        "int[]",
        made(
          "an even number of values from -1,000 to 1,000",
          (r: Rng, big: boolean) => r.many((big ? 200 : r.int(2, 4)) * 2, () => r.int(-1000, 1000)),
          [[1, 2]],
        ),
      ],
    ],
    "int[]",
    (v) => range(v.length / 2).map((i) => Math.min(v[2 * i] ?? 0, v[2 * i + 1] ?? 0)),
    [
      "−(true) is all ones, −(false) all zeros.",
      "a ^ b & mask switches between the two.",
      "Good compilers do it for you: look at what they made.",
    ],
    "Using it where the branch is nearly always the same: then the if is faster.",
  ),
  one<[number[][]]>(
    "ll-false",
    "Two Threads, One Line",
    "medium",
    3,
    ["false sharing"],
    "Rows are [thread, address] of writes in order of time. A write is slow if the last write to the same 64-byte line came from another thread. Return `[slow writes, slow writes if the last write went to another address of the line]`: the second number is false sharing.",
    [
      [
        "writes",
        "int[][]",
        made(
          "1 to 500 rows, threads 0 to 3, addresses from 0 to 255",
          (r: Rng, big: boolean) =>
            r.many(big ? 400 : r.int(6, 9), () => [
              r.int(0, big ? 3 : 1),
              r.pick([0, 8, 64, 72, 128, r.int(0, 255)]),
            ]),
          [
            [[0, 0]],
            [
              [0, 0],
              [1, 8],
            ],
          ],
        ),
      ],
    ],
    "int[]",
    (w) => {
      const m = new Map<number, [number, number]>();
      let a = 0,
        f = 0;
      for (const [t = 0, x = 0] of w) {
        const l = Math.floor(x / 64),
          o = m.get(l);
        if (o && o[0] !== t) {
          a += 1;
          if (o[1] !== x) f += 1;
        }
        m.set(l, [t, x]);
      }
      return [a, f];
    },
    [
      "Remember thread and address of the last write to each line.",
      "The line travels between the cores.",
      "alignas(64) keeps the counters of two threads apart.",
    ],
    "Looking at addresses only.",
  ),
  one<[string[]]>(
    "ll-cas",
    "Compare and Swap",
    "hard",
    3,
    ["atomics", "CAS"],
    'A shared number begins at 0. "load a" lets thread a read it; "cas a 5" lets thread a try to write what it read last plus 5: it works only if the number is still what a read last; otherwise a\'s memory is refreshed with the present number (as compare_exchange does). A thread that never loaded remembers 0. Return `[final number, failed tries]`.',
    [
      [
        "steps",
        "string[]",
        made(
          "1 to 400 steps, threads a, b, c",
          (r: Rng, big: boolean) =>
            r.many(big ? 350 : r.int(6, 9), () => {
              const t = r.pick(["a", "b", "c"]);
              return r.next() < 0.35 ? `load ${t}` : `cas ${t} ${r.int(1, 9)}`;
            }),
          [["cas a 1"], ["cas a 1", "cas b 1"]],
        ),
      ],
    ],
    "int[]",
    (s) => {
      let v = 0,
        bad = 0;
      const m = new Map<string, number>();
      for (const x of s) {
        const [k, t = "", n] = x.split(" ");
        if (k === "load") m.set(t, v);
        else if ((m.get(t) ?? 0) === v) {
          v += Number(n);
          m.set(t, v);
        } else {
          bad += 1;
          m.set(t, v);
        }
      }
      return [v, bad];
    },
    [
      "Three things: what's there, what I believe, what I want.",
      "After a success, the thread knows the new value.",
      "That's why it always stands in a loop.",
    ],
    "Writing what was read long ago.",
  ),
  one<[number, number, number]>(
    "ll-budget",
    "A Budget in Nanoseconds",
    "easy",
    5,
    ["latency"],
    "A packet travels `metres` metres of cable (5 ns per metre), passes `switches` switches (350 ns each) and is handled in `cycles` processor cycles at 4 per nanosecond, rounded up. Return the total in nanoseconds.",
    [
      ["metres", "int", whole(1, 300, 100000)],
      ["switches", "int", whole(0, 5)],
      ["cycles", "int", whole(100, 20000, 1000000)],
    ],
    "int",
    (m, s, c) => 5 * m + 350 * s + Math.ceil(c / 4),
    [
      "Three parts.",
      "In glass, light makes 20 cm in a nanosecond.",
      "Which part is largest? Begin there.",
    ],
    "Mixing up nano and micro.",
  ),
];

/* --------------------------------------------------------------------------- Feeds and gateways */

const SEQ: Gen<number[]> = made(
  "1 to 500 sequence numbers",
  (r: Rng, big: boolean) => {
    let n = 1;
    const v: number[] = [];
    const len = big ? 400 : r.int(6, 9);
    while (v.length < len) {
      if (r.next() < 0.18) n += r.int(1, 3);
      v.push(n);
      if (r.next() < 0.15) v.push(Math.max(1, n - r.int(0, 2)));
      n += 1;
    }
    return v;
  },
  [[1], [2, 1]],
);
const systems = (): Problem[] => [
  ...bookProblems(true),
  one<[number[]]>(
    "sy-gaps",
    "Something Is Missing",
    "easy",
    2,
    ["sequence numbers", "market data"],
    "The feed's messages are numbered from 1. `seq` are the numbers as they arrive. Return the numbers up to the largest one seen that never arrived, ascending; at most the first 50.",
    [["seq", "int[]", SEQ]],
    "int[]",
    (s) => {
      const h = new Set(s);
      return range(Math.max(...s))
        .map((i) => i + 1)
        .filter((x) => !h.has(x))
        .slice(0, 50);
    },
    [
      "A set of what came.",
      "UDP loses packets: you must notice.",
      "Then ask for them again, or for a fresh picture of the book.",
    ],
    "Comparing neighbours only: late ones fill gaps.",
  ),
  one<[number[]]>(
    "sy-reorder",
    "Hand Them Out in Order",
    "medium",
    2,
    ["sequence numbers", "buffer"],
    "Messages numbered from 1 arrive in the order `seq`; repeats are ignored. A message may only be handed on when all before it were. Return after each arrival how many messages have been handed on in all.",
    [["seq", "int[]", SEQ]],
    "int[]",
    (s) => {
      const w = new Set<number>();
      let n = 0;
      return s.map((x) => {
        if (x > n) w.add(x);
        while (w.has(n + 1)) {
          n += 1;
          w.delete(n);
        }
        return n;
      });
    },
    [
      "Keep early ones in a buffer.",
      "When the missing one comes, several go out at once.",
      "Too long a wait: give up and ask for a snapshot.",
    ],
    "Handing on what's larger than the last one.",
  ),
  one<[number[], number[]]>(
    "sy-ab",
    "Two Lines, the Faster Wins",
    "medium",
    2,
    ["A/B feeds"],
    "The same messages come over two lines; `a[i]` and `b[i]` are the arrival times of message i, or -1 if it was lost there. Return `[messages lost on both, messages where b was strictly faster or the only one, sum of the arrival times used]`.",
    [
      [
        "a",
        "int[]",
        made(
          "1 to 300 numbers",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(4, 7), (i) => (r.next() < 0.2 ? -1 : i * 5 + r.int(0, 9))),
          [[1]],
        ),
      ],
      [
        "b",
        "int[]",
        made(
          "1 to 300 numbers",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(4, 7), (i) => (r.next() < 0.2 ? -1 : i * 5 + r.int(0, 9))),
          [[2]],
        ),
      ],
    ],
    "int[]",
    (a, b) => {
      let l = 0,
        f = 0,
        t = 0;
      a.forEach((x, i) => {
        const y = b[i] ?? -1;
        if (x < 0 && y < 0) l += 1;
        else if (y >= 0 && (x < 0 || y < x)) {
          f += 1;
          t += y;
        } else t += x;
      });
      return [l, f, t];
    },
    [
      "Four cases for each message.",
      "Use the first, throw the second away by its number.",
      "Two lines lose much less than one.",
    ],
    "Treating −1 as a very early time.",
    {
      fit: ([a, b]) => {
        const n = Math.min(a.length, b.length);
        return [a.slice(0, n), b.slice(0, n)];
      },
    },
  ),
  one<[string]>(
    "sy-fix",
    "Read a FIX Message",
    "easy",
    3,
    ["FIX", "parsing"],
    '`text` is "8=FIX.4.4|35=D|55=TCS|54=1|38=100|44=3500|10=000" with | between the fields: 55 is the symbol, 54 the side (1 buy, 2 sell), 38 the pieces, 44 the price. Return "symbol buy pieces price" (or sell); fields may stand in any order, others are ignored.',
    [
      [
        "text",
        "string",
        made(
          "a message with the fields 55, 54, 38, 44 and some others",
          (r: Rng) =>
            [
              "8=FIX.4.4",
              ...r.shuffle([
                `55=${r.pick(["TCS", "INFY", "SBIN"])}`,
                `54=${r.int(1, 2)}`,
                `38=${r.int(1, 900)}`,
                `44=${r.int(100, 4000)}`,
                "35=D",
                `11=${r.int(1, 999)}`,
              ]),
              "10=000",
            ].join("|"),
          [],
        ),
      ],
    ],
    "string",
    (t) => {
      const m = new Map(t.split("|").map((x) => x.split("=") as [string, string]));
      return `${m.get("55")} ${m.get("54") === "1" ? "buy" : "sell"} ${m.get("38")} ${m.get("44")}`;
    },
    [
      "Split at |, then at =.",
      "A map from tag to value.",
      "Fast code walks over the bytes once and allocates nothing.",
    ],
    "Relying on the order of the fields.",
  ),
  one<[string]>(
    "sy-checksum",
    "The Last Field",
    "easy",
    3,
    ["FIX", "checksum"],
    "FIX's checksum is the sum of all bytes of the text before it, modulo 256, written with three digits. Return it for `text`.",
    [
      [
        "text",
        "string",
        made(
          "1 to 200 letters, digits, = and |",
          (r: Rng, big: boolean) =>
            r.many(big ? 180 : r.int(6, 14), () => r.pick([..."8=FIX35D|10249"])).join(""),
          ["A"],
        ),
      ],
    ],
    "string",
    (t) => String(sum([...t].map((c) => c.charCodeAt(0))) % 256).padStart(3, "0"),
    ["Add up the codes.", "% 256 is keeping the lowest byte.", "“7” must become “007”."],
    "Leaving out the zeros in front.",
  ),
  one<[string[], number]>(
    "sy-risk",
    "Stop Before It Leaves",
    "medium",
    4,
    ["risk checks"],
    '`orders` are texts "B 100 5" or "S 101 3" (side, price, pieces), all filled at once if they pass. An order is refused if it has more than 50 pieces, or if your position (bought − sold) would go beyond ±`limit`. Return `[position at the end, refused orders]`.',
    [
      [
        "orders",
        "string[]",
        made(
          "1 to 300 texts",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 250 : r.int(5, 8),
              () => `${r.pick(["B", "S", "B"])} ${r.int(95, 105)} ${r.int(1, 60)}`,
            ),
          [["B 100 51"]],
        ),
      ],
      ["limit", "int", whole(20, 100, 300)],
    ],
    "int[]",
    (o, l) => {
      let p = 0,
        n = 0;
      for (const x of o) {
        const [s, , q] = x.split(" ");
        const k = Number(q) * (s === "B" ? 1 : -1);
        if (Number(q) > 50 || Math.abs(p + k) > l) n += 1;
        else p += k;
      }
      return [p, n];
    },
    [
      "Work out the position AFTER the order.",
      "Two rules, both before sending.",
      "In 2012 a firm lost 440 million dollars in 45 minutes for want of such checks.",
    ],
    "Checking the position before the order.",
  ),
  one<[number[], number, number]>(
    "sy-throttle",
    "Not Too Many Messages",
    "medium",
    4,
    ["rate limit"],
    "The exchange allows `limit` messages in any `span` milliseconds. You want to send at the times `want`, in order. Each goes out as early as possible: not before it's wanted, not before the one ahead, and never as the (limit + 1)-th within span. Return the sending times. (Message i must be at least span after message i − limit.)",
    [
      [
        "want",
        "int[]",
        made(
          "1 to 300 times, never falling",
          (r: Rng, big: boolean) => {
            let t = 0;
            return r.many(big ? 250 : r.int(6, 9), () => (t += r.pick([0, 0, 1, 3, 10])));
          },
          [[0], [0, 0, 0]],
        ),
      ],
      ["limit", "int", whole(1, 3, 20)],
      ["span", "int", whole(5, 20, 1000)],
    ],
    "int[]",
    (w, l, s) => {
      const o: number[] = [];
      w.forEach((x, i) => o.push(Math.max(x, o[i - 1] ?? 0, i >= l ? (o[i - l] ?? 0) + s : 0)));
      return o;
    },
    [
      "Three lower limits, take the largest.",
      "Look at your own sending times, not at the wishes.",
      "Cancel orders first: they lower your risk.",
    ],
    "Counting per calendar second.",
  ),
  one<[string[]]>(
    "sy-kill",
    "The Red Button",
    "medium",
    4,
    ["risk", "state"],
    'Events: "new 7" (order 7 is sent), "done 7" (filled or cancelled), "kill" (all open orders must be cancelled, and from now on new ones are refused), "on" (new ones are allowed again). Return the order numbers in the order in which cancels are sent: at each kill all open ones, ascending; a cancelled one counts as done.',
    [
      [
        "events",
        "string[]",
        made(
          "1 to 300 events; each number is new at most once",
          (r: Rng, big: boolean) => {
            let n = 0;
            return r.many(big ? 250 : r.int(7, 10), () => {
              const x = r.next();
              if (x < 0.6) {
                n += 1;
                return `new ${n}`;
              }
              if (x < 0.8 && n) return `done ${r.int(1, n)}`;
              return x < 0.92 ? "kill" : "on";
            });
          },
          [["kill"], ["new 1", "kill"]],
        ),
      ],
    ],
    "int[]",
    (e) => {
      let open = new Set<number>(),
        dead = false;
      const out: number[] = [];
      for (const x of e) {
        const [k, a] = x.split(" ");
        if (k === "new") {
          if (!dead) open.add(Number(a));
        } else if (k === "done") open.delete(Number(a));
        else if (k === "on") dead = false;
        else {
          dead = true;
          out.push(...[...open].sort((p, q) => p - q));
          open = new Set();
        }
      }
      return out;
    },
    [
      "A set of open orders and one flag.",
      "Refused orders were never open.",
      "The button must work without the strategy's help.",
    ],
    "Cancelling orders that are done.",
  ),
  one<[number[][]]>(
    "sy-latency",
    "Tick to Trade",
    "easy",
    5,
    ["latency", "measurement"],
    "Rows are [message number, time in, time out] in nanoseconds, time out is -1 if nothing was sent. Return `[messages answered, their smallest, their largest time from in to out]`; if none was answered, [0, 0, 0].",
    [
      [
        "rows",
        "int[][]",
        made(
          "1 to 300 rows",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(3, 6), (i) => {
              const t = 1000 * i + r.int(0, 99);
              return [i + 1, t, r.next() < 0.35 ? -1 : t + r.int(300, 4000)];
            }),
          [[[1, 0, -1]]],
        ),
      ],
    ],
    "int[]",
    (r) => {
      const v = r.filter((x) => (x[2] ?? -1) >= 0).map((x) => (x[2] ?? 0) - (x[1] ?? 0));
      return v.length ? [v.length, Math.min(...v), Math.max(...v)] : [0, 0, 0];
    },
    [
      "Leave out what wasn't answered.",
      "Out − in.",
      "Measure on the network card, not in your program.",
    ],
    "Letting −1 into the minimum.",
  ),
  one<[number[][]]>(
    "sy-pnl",
    "What Have You Earned So Far?",
    "medium",
    5,
    ["profit", "position"],
    "Rows are your fills [side, price, pieces], side 1 for bought and −1 for sold. After each fill, value what you hold at that fill's price. Return the profit after each fill: money received − money paid + position × price.",
    [
      [
        "fills",
        "int[][]",
        made(
          "1 to 300 rows",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(3, 6), () => [r.pick([1, -1]), r.int(95, 105), r.int(1, 9)]),
          [[[1, 100, 1]]],
        ),
      ],
    ],
    "int[]",
    (f) => {
      let c = 0,
        q = 0;
      return f.map(([s = 0, p = 0, n = 0]) => {
        c -= s * p * n;
        q += s * n;
        return c + q * p;
      });
    },
    [
      "Two numbers: money and position.",
      "Buying costs money and adds pieces.",
      "At the first fill it's 0.",
    ],
    "Valuing at the price you paid.",
  ),
  one<[string[]]>(
    "sy-itch",
    "Follow an Order's Life",
    "hard",
    1,
    ["market data", "order book"],
    'Messages: "A 5 B 100 30" (order 5 is added: buy 30 at 100), "E 5 10" (10 of it are executed), "X 5 10" (10 are cancelled), "D 5" (it\'s deleted), "R 5 9 101 20" (order 5 is replaced by order 9 at 101 with 20 pieces, on the same side). Return the total of pieces resting on `[buy side, sell side]` at the end. Every number used is in the book.',
    [
      [
        "messages",
        "string[]",
        made(
          "1 to 300 messages",
          (r: Rng, big: boolean) => {
            const live = new Map<number, number>();
            let id = 0;
            return r.many(big ? 250 : r.int(6, 9), () => {
              const k = [...live.keys()];
              const x = r.next();
              if (!k.length || x < 0.45) {
                id += 1;
                const q = r.int(10, 60);
                live.set(id, q);
                return `A ${id} ${r.pick(["B", "S"])} ${r.int(98, 103)} ${q}`;
              }
              const o = r.pick(k),
                q = live.get(o) ?? 1;
              if (x < 0.8) {
                const n = r.int(1, q);
                if (n === q) live.delete(o);
                else live.set(o, q - n);
                return `${x < 0.65 ? "E" : "X"} ${o} ${n}`;
              }
              live.delete(o);
              if (x < 0.9) return `D ${o}`;
              id += 1;
              const n = r.int(10, 60);
              live.set(id, n);
              return `R ${o} ${id} ${r.int(98, 103)} ${n}`;
            });
          },
          [["A 1 B 100 5"]],
        ),
      ],
    ],
    "int[]",
    (m) => {
      const b = new Map<string, [string, number]>();
      for (const x of m) {
        const [k, a = "", c = "", , e = ""] = x.split(" ");
        const o = b.get(a) ?? ["B", 0];
        if (k === "A") b.set(a, [c, Number(e)]);
        else if (k === "D") b.delete(a);
        else if (k === "R") {
          b.delete(a);
          b.set(c, [o[0], Number(e)]);
        } else {
          const n = o[1] - Number(c);
          if (n > 0) b.set(a, [o[0], n]);
          else b.delete(a);
        }
      }
      const t = (s: string) => sum([...b.values()].filter((o) => o[0] === s).map((o) => o[1]));
      return [t("B"), t("S")];
    },
    [
      "A map from an order's number to side and pieces.",
      "Five kinds of messages, one switch.",
      "Real feeds send millions of these in a second at the open.",
    ],
    "Losing the side when an order is replaced.",
  ),
];

export const LOW_FAMILIES: Family[] = [
  family("hft_markets", "Matching orders", () => [
    ...bookProblems(false),
    ...variant(
      "market",
      "Orders Without a Price",
      "An order without a price takes whatever is there; what it can't get is dropped and never rests.",
      MARKET,
      "time",
      "Give a market order the limit infinity (or 0 for a sell).",
    ),
    ...variant(
      "size",
      "The Largest First",
      "But here, at equal prices, the resting order with the most pieces left comes first (equal ones: the earlier).",
      ORDERS(),
      "size",
      "Only the order within one price changes: by size left, then by time.",
    ),
    ...variant(
      "brief",
      "Now or Never",
      "An order with an I behind its side trades what it can at once, and the rest of it is dropped: it never rests.",
      BRIEF,
      "time",
      "Match it like any other; only the last step, resting, is left out.",
    ),
  ]),
  family("hft_markets", "Prices, flow and execution", markets),
  family("hft_cpp", "Memory and containers", cpp),
  family("hft_lowlat", "Caches, bits and queues", lowlat),
  family("hft_systems", "Feeds, books and gateways", systems),
];
