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

/** Classes in use: objects that keep rules, patterns that have a name, and which method really runs. */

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

/* ------------------------------------------------------------------ Classes that keep a rule */

/** One class: what it is told, what it answers to each order, and the number it holds at the end. */
type Machine = {
  id: string;
  name: string;
  level: Difficulty;
  module: number;
  tags: string[];
  /** The rules, with every order and its answer. */
  rules: string;
  order: (r: Rng, big: boolean) => string;
  edges: string[][];
  /** Runs the orders: an answer for each, and what's left at the end. */
  run: (orders: string[][]) => { said: string[]; left: number };
  end: string;
  hint: string;
  mistake: string;
};
const who = ["asha", "ravi", "meera"],
  thing = ["pen", "book", "lamp"];
const total = (m: Map<string, number>) => sum([...m.values()]);
const MACHINES: Machine[] = [
  {
    id: "account",
    name: "Bank Account",
    level: "easy",
    module: 1,
    tags: ["encapsulation"],
    rules:
      'The balance begins at 0. "add 50" pays in and answers the new balance. "take 30" pays out and answers the new balance, or "no" if there isn\'t enough, and then nothing changes.',
    order: (r, b) => `${r.next() < 0.55 ? "add" : "take"} ${r.int(1, b ? 500 : 60)}`,
    edges: [["take 5"], ["add 5", "take 5"]],
    run: (o) => {
      let have = 0;
      const said = o.map(([w, n]) => {
        const v = Number(n);
        if (w === "add") have += v;
        else if (v > have) return "no";
        else have -= v;
        return String(have);
      });
      return { said, left: have };
    },
    end: "the balance at the end",
    hint: "Keep the balance private and change it only in the two methods.",
    mistake: "Letting the balance fall below 0 for a moment.",
  },
  {
    id: "counter",
    name: "Counter With Limits",
    level: "easy",
    module: 1,
    tags: ["encapsulation"],
    rules:
      'The counter begins at 0 and never leaves the range from 0 to 10. "up 3" and "down 2" move it, stopping at the border. "reset" sets it to 0. Every order answers the new value.',
    order: (r) => {
      const x = r.next();
      return x < 0.5 ? `up ${r.int(1, 7)}` : x < 0.92 ? `down ${r.int(1, 5)}` : "reset";
    },
    edges: [["down 1"], ["up 11"]],
    run: (o) => {
      let v = 0;
      const said = o.map(([w, n]) => {
        v = w === "reset" ? 0 : Math.max(0, Math.min(10, v + (w === "up" ? 1 : -1) * Number(n)));
        return String(v);
      });
      return { said, left: v };
    },
    end: "the value at the end",
    hint: "One private method that puts a value back into the range.",
    mistake: "Refusing a step that's too large instead of stopping at the border.",
  },
  {
    id: "lights",
    name: "Traffic Light",
    level: "easy",
    module: 4,
    tags: ["state"],
    rules:
      'The light goes green (30 seconds), yellow (5), red (20), and again from the start; it begins with green. "wait 12" lets 12 seconds pass and answers the colour afterwards. When a colour\'s time is exactly over, the next colour is on. "skip" goes to the start of the next colour and answers it.',
    order: (r, b) => (r.next() < 0.8 ? `wait ${r.int(1, b ? 200 : 30)}` : "skip"),
    edges: [["wait 30"], ["skip"], ["wait 55"]],
    run: (o) => {
      const at = [30, 35, 55],
        names = ["green", "yellow", "red"];
      let t = 0;
      const now = () => at.findIndex((x) => t < x);
      const said = o.map(([w, n]) => {
        t = w === "wait" ? (t + Number(n)) % 55 : (at[now()] ?? 0) % 55;
        return names[now()] ?? "";
      });
      return { said, left: (at[now()] ?? 0) - t };
    },
    end: "how many seconds are left until the next change",
    hint: "The remainder by 55 tells you where in the circle you are.",
    mistake: "Counting second by second for long waits.",
  },
  {
    id: "stock",
    name: "Stock Room",
    level: "easy",
    module: 1,
    tags: ["encapsulation", "hashing"],
    rules:
      '"add pen 5" puts 5 pens in and answers how many pens there are. "sell pen 3" answers how many are left, or "no" if there are too few, and then nothing is sold. "count pen" answers how many there are.',
    order: (r) => {
      const x = r.next(),
        t = r.pick(thing);
      return x < 0.45
        ? `add ${t} ${r.int(1, 9)}`
        : x < 0.85
          ? `sell ${t} ${r.int(1, 9)}`
          : `count ${t}`;
    },
    edges: [["count pen"], ["sell pen 1"]],
    run: (o) => {
      const m = new Map<string, number>();
      const said = o.map(([w, t = "", n]) => {
        const have = m.get(t) ?? 0,
          v = Number(n);
        if (w === "add") m.set(t, have + v);
        else if (w === "sell") {
          if (v > have) return "no";
          m.set(t, have - v);
        }
        return String(m.get(t) ?? 0);
      });
      return { said, left: total(m) };
    },
    end: "how many things there are altogether",
    hint: "A dictionary from name to number.",
    mistake: "An error for a thing that was never added: it's simply 0.",
  },
  {
    id: "transfer",
    name: "Transfers Between Accounts",
    level: "medium",
    module: 1,
    tags: ["objects", "transactions"],
    rules:
      'Accounts begin at 0. "pay asha 50" pays in. "send asha ravi 20" moves money; it\'s refused if asha has too little or both names are the same. "undo" takes back the last payment or transfer that worked and wasn\'t taken back yet; it\'s refused if there is none. Every order answers "ok" or "no". (Taking back may leave an account below 0.)',
    order: (r) => {
      const x = r.next();
      return x < 0.4
        ? `pay ${r.pick(who)} ${r.int(5, 60)}`
        : x < 0.85
          ? `send ${r.pick(who)} ${r.pick(who)} ${r.int(5, 40)}`
          : "undo";
    },
    edges: [["undo"], ["send asha asha 5"]],
    run: (o) => {
      const m = new Map<string, number>(),
        log: [string, string, number][] = [];
      const move = (f: string, t: string, v: number) => {
        if (f) m.set(f, (m.get(f) ?? 0) - v);
        m.set(t, (m.get(t) ?? 0) + v);
      };
      const said = o.map(([w, a = "", b = "", n]) => {
        if (w === "undo") {
          const l = log.pop();
          if (!l) return "no";
          const [f, t, v] = l;
          if (f) m.set(f, (m.get(f) ?? 0) + v);
          m.set(t, (m.get(t) ?? 0) - v);
          return "ok";
        }
        if (w === "pay") {
          move("", a, Number(b));
          log.push(["", a, Number(b)]);
          return "ok";
        }
        if (a === b || (m.get(a) ?? 0) < Number(n)) return "no";
        move(a, b, Number(n));
        log.push([a, b, Number(n)]);
        return "ok";
      });
      return { said, left: m.get("asha") ?? 0 };
    },
    end: "asha's balance at the end (0 if she has no account)",
    hint: "A list of what was done, so the last can be turned round.",
    mistake: "Writing refused transfers into the list.",
  },
  {
    id: "parking",
    name: "Parking Lot",
    level: "medium",
    module: 5,
    tags: ["low level design"],
    rules:
      'There are places 1 to 4 for cars and 5 to 6 for bikes. "in car a" gives vehicle a the free place of its kind with the smallest number and answers it, or "no" if there\'s none or a is already inside. "out a" frees its place and answers the number, or "no" if a isn\'t inside.',
    order: (r) =>
      r.next() < 0.62
        ? `in ${r.next() < 0.65 ? "car" : "bike"} ${r.pick([..."abcdefgh"])}`
        : `out ${r.pick([..."abcdefgh"])}`,
    edges: [["out a"], ["in car a", "in car a"]],
    run: (o) => {
      const at = new Map<string, number>();
      const said = o.map(([w, a = "", b = ""]) => {
        if (w === "out") {
          const p = at.get(a);
          if (!p) return "no";
          at.delete(a);
          return String(p);
        }
        if (at.has(b)) return "no";
        const used = new Set(at.values());
        const p = (a === "car" ? [1, 2, 3, 4] : [5, 6]).find((x) => !used.has(x));
        if (!p) return "no";
        at.set(b, p);
        return String(p);
      });
      return { said, left: at.size };
    },
    end: "how many vehicles are inside",
    hint: "One dictionary from vehicle to place; the free ones are the rest.",
    mistake: "Letting the same vehicle in twice.",
  },
  {
    id: "vending",
    name: "Vending Machine",
    level: "medium",
    module: 4,
    tags: ["state", "low level design"],
    rules:
      'Tea costs 10, a snack 25, and there are 3 of each. "coin 5" adds to the money put in and answers the sum. "buy tea" answers the change and the money put in is 0 again; it answers "no" if the money isn\'t enough or it\'s sold out, and then the money stays. "back" gives all money back and answers it.',
    order: (r) => {
      const x = r.next();
      return x < 0.58
        ? `coin ${r.pick([5, 10, 20])}`
        : x < 0.92
          ? `buy ${r.pick(["tea", "snack"])}`
          : "back";
    },
    edges: [["buy tea"], ["back"]],
    run: (o) => {
      const price: Record<string, number> = { tea: 10, snack: 25 },
        left: Record<string, number> = { tea: 3, snack: 3 };
      let m = 0,
        earned = 0;
      const said = o.map(([w, x = ""]) => {
        if (w === "coin") return String((m += Number(x)));
        if (w === "back") {
          const b = m;
          m = 0;
          return String(b);
        }
        const p = price[x] ?? 0;
        if (m < p || !left[x]) return "no";
        left[x] = (left[x] ?? 0) - 1;
        const c = m - p;
        m = 0;
        earned += p;
        return String(c);
      });
      return { said, left: earned };
    },
    end: "how much the machine has earned",
    hint: "Two states: no money, and money put in.",
    mistake: "Keeping the change in the machine for the next one.",
  },
  {
    id: "library",
    name: "Library",
    level: "medium",
    module: 5,
    tags: ["low level design"],
    rules:
      'The library has one copy each of the books b1 to b5. "lend asha b1" is refused if the book is out or the person already has 2 books. "return b1" is refused if the book isn\'t out. Both answer "ok" or "no". "who b1" answers the name of the person who has it, or "none".',
    order: (r) => {
      const x = r.next(),
        b = `b${r.int(1, 5)}`;
      return x < 0.55 ? `lend ${r.pick(who)} ${b}` : x < 0.85 ? `return ${b}` : `who ${b}`;
    },
    edges: [["who b1"], ["return b1"]],
    run: (o) => {
      const has = new Map<string, string>();
      const said = o.map(([w, a = "", b = ""]) => {
        if (w === "who") return has.get(a) ?? "none";
        if (w === "return") return has.delete(a) ? "ok" : "no";
        if (has.has(b) || [...has.values()].filter((x) => x === a).length >= 2) return "no";
        has.set(b, a);
        return "ok";
      });
      return { said, left: has.size };
    },
    end: "how many books are out",
    hint: "From book to person; count the person's books from it.",
    mistake: "Storing the count twice and forgetting one of them on return.",
  },
  {
    id: "editor",
    name: "Text Editor With Undo",
    level: "medium",
    module: 4,
    tags: ["command pattern", "stack"],
    rules:
      'The text begins empty. "type abc" writes at the end, "erase 2" removes up to 2 letters from the end, "undo" takes back the last change that isn\'t taken back yet, "redo" does the last one taken back again. A new change empties what could be done again. undo and redo change nothing if there\'s nothing to do. Every order answers the text, or "-" if it\'s empty.',
    order: (r) => {
      const x = r.next();
      return x < 0.4
        ? `type ${r.many(r.int(1, 3), () => r.pick([..."abcxyz"])).join("")}`
        : x < 0.6
          ? `erase ${r.int(1, 3)}`
          : x < 0.85
            ? "undo"
            : "redo";
    },
    edges: [["undo"], ["type a", "undo", "redo"]],
    run: (o) => {
      let t = "",
        back: string[] = [],
        again: string[] = [];
      const said = o.map(([w, x = ""]) => {
        if (w === "undo") {
          const p = back.pop();
          if (p !== undefined) {
            again.push(t);
            t = p;
          }
        } else if (w === "redo") {
          const p = again.pop();
          if (p !== undefined) {
            back.push(t);
            t = p;
          }
        } else {
          back.push(t);
          again = [];
          t = w === "type" ? t + x : t.slice(0, Math.max(0, t.length - Number(x)));
        }
        if (t.length > 40) {
          back = [...back];
        }
        return t || "-";
      });
      return { said, left: t.length };
    },
    end: "how many letters the text has at the end",
    hint: "Two stacks: one to go back, one to go forward again.",
    mistake: "Keeping the redo stack after a new change.",
  },
  {
    id: "elevator",
    name: "Lift",
    level: "medium",
    module: 4,
    tags: ["state", "low level design"],
    rules:
      'A lift stands on floor 0 of a house with the floors 0 to 9, with its doors closed. "open" and "close" change the doors and answer "ok", or "no" if they\'re already so. "go 5" drives there and answers how many floors it moved, or "no" if the doors are open or the floor doesn\'t exist.',
    order: (r) => {
      const x = r.next();
      return x < 0.6 ? `go ${r.int(0, 10)}` : x < 0.78 ? "open" : "close";
    },
    edges: [["close"], ["go 10"], ["open", "go 1"]],
    run: (o) => {
      let f = 0,
        open = false,
        way = 0;
      const said = o.map(([w, x]) => {
        if (w === "go") {
          const t = Number(x);
          if (open || t > 9) return "no";
          const d = Math.abs(t - f);
          f = t;
          way += d;
          return String(d);
        }
        const to = w === "open";
        if (open === to) return "no";
        open = to;
        return "ok";
      });
      return { said, left: way };
    },
    end: "how many floors it moved altogether",
    hint: "Two fields: the floor, and whether the doors are open.",
    mistake: "Driving with open doors.",
  },
  {
    id: "playlist",
    name: "Music Player",
    level: "medium",
    module: 3,
    tags: ["iterator"],
    rules:
      'The list has the songs 1 to 5, and song 1 is on. "next" and "prev" go on and back; after 5 comes 1, before 1 comes 5. "repeat" turns the repeating of one song on or off; while it\'s on, "next" and "prev" stay where they are. "remove 3" takes a song out; if it was on, the one after it (going round) is on; the last remaining song can\'t be removed, and neither can one that isn\'t there: "no". Every other order answers the song that\'s on.',
    order: (r) => {
      const x = r.next();
      return x < 0.45 ? "next" : x < 0.65 ? "prev" : x < 0.78 ? "repeat" : `remove ${r.int(1, 5)}`;
    },
    edges: [["prev"], ["remove 1"]],
    run: (o) => {
      const s = [1, 2, 3, 4, 5];
      let i = 0,
        rep = false;
      const said = o.map(([w, x]) => {
        if (w === "repeat") rep = !rep;
        else if (w === "remove") {
          const j = s.indexOf(Number(x));
          if (j < 0 || s.length === 1) return "no";
          s.splice(j, 1);
          if (j < i) i -= 1;
          i %= s.length;
        } else if (!rep) i = (i + (w === "next" ? 1 : s.length - 1)) % s.length;
        return String(s[i]);
      });
      return { said, left: s.length };
    },
    end: "how many songs are left",
    hint: "A list and an index. Removing in front of the index moves it.",
    mistake: "Forgetting to correct the index when an earlier song goes.",
  },
  {
    id: "cart",
    name: "Shopping Cart",
    level: "medium",
    module: 3,
    tags: ["strategy pattern"],
    rules:
      '"put 200 2" puts 2 things of 200 rupees in the cart. "code none", "code ten" and "code flat" choose how the price is worked out: the full sum; 10 percent off, rounded down to whole rupees after taking off; or 100 rupees off from a sum of 500 on. "clear" empties the cart and keeps the code. Every order answers the price to pay.',
    order: (r) => {
      const x = r.next();
      return x < 0.58
        ? `put ${r.int(1, 30) * 10 + r.int(0, 9)} ${r.int(1, 3)}`
        : x < 0.95
          ? `code ${r.pick(["none", "ten", "flat"])}`
          : "clear";
    },
    edges: [["code ten"], ["put 500 1", "code flat"]],
    run: (o) => {
      let s = 0,
        c = "none";
      const pay = () =>
        c === "ten" ? Math.floor((s * 9) / 10) : c === "flat" && s >= 500 ? s - 100 : s;
      const said = o.map(([w, a = "", b]) => {
        if (w === "put") s += Number(a) * Number(b);
        else if (w === "code") c = a;
        else s = 0;
        return String(pay());
      });
      return { said, left: pay() };
    },
    end: "the price at the end",
    hint: "Each code is a small object or function with one method: price(sum).",
    mistake: "Taking the discount off the stored sum, again and again.",
  },
  {
    id: "observer",
    name: "Newsletter",
    level: "medium",
    module: 4,
    tags: ["observer pattern"],
    rules:
      '"join asha" adds a reader, "leave asha" removes one; both answer "ok", or "no" if she\'s already in, or not in. "send" gives one letter to everyone who\'s in and answers how many got it. "got asha" answers how many letters she has got so far (also from before she left).',
    order: (r) => {
      const x = r.next(),
        w = r.pick(who);
      return x < 0.35 ? `join ${w}` : x < 0.5 ? `leave ${w}` : x < 0.8 ? "send" : `got ${w}`;
    },
    edges: [["send"], ["leave asha"]],
    run: (o) => {
      const s = new Set<string>(),
        g = new Map<string, number>();
      const said = o.map(([w, a = ""]) => {
        if (w === "join") {
          if (s.has(a)) return "no";
          s.add(a);
          return "ok";
        }
        if (w === "leave") return s.delete(a) ? "ok" : "no";
        if (w === "send") {
          for (const x of s) g.set(x, (g.get(x) ?? 0) + 1);
          return String(s.size);
        }
        return String(g.get(a) ?? 0);
      });
      return { said, left: total(g) };
    },
    end: "how many letters were given out altogether",
    hint: "The sender knows only a list of readers, and calls the same method on each.",
    mistake: "Losing a reader's count when they leave.",
  },
  {
    id: "seats",
    name: "Seat Booking",
    level: "medium",
    module: 5,
    tags: ["low level design"],
    rules:
      'A hall has the rows A, B and C with the seats 1 to 4. "book asha 2" gives asha 2 seats next to each other: in the first row where that\'s possible, as far left as possible. It answers the first seat, such as "B3", or "no". "cancel asha" frees all her seats and answers how many there were.',
    order: (r) =>
      r.next() < 0.72 ? `book ${r.pick(who)} ${r.int(1, 3)}` : `cancel ${r.pick(who)}`,
    edges: [["cancel asha"], ["book asha 5"]],
    run: (o) => {
      const rows = ["A", "B", "C"].map(() => ["", "", "", ""]);
      const said = o.map(([w, a = "", n]) => {
        if (w === "cancel") {
          let c = 0;
          for (const row of rows)
            row.forEach((x, i) => {
              if (x === a) {
                row[i] = "";
                c += 1;
              }
            });
          return String(c);
        }
        const k = Number(n);
        for (const [i, row] of rows.entries())
          for (let j = 0; j + k <= 4; j += 1)
            if (row.slice(j, j + k).every((x) => !x)) {
              row.fill(a, j, j + k);
              return `${"ABC"[i]}${j + 1}`;
            }
        return "no";
      });
      return { said, left: rows.flat().filter((x) => !x).length };
    },
    end: "how many seats are free",
    hint: "A grid of names; an empty text means free.",
    mistake: "Putting a group over the end of a row.",
  },
  {
    id: "atm",
    name: "Cash Machine",
    level: "hard",
    module: 4,
    tags: ["chain of responsibility", "low level design"],
    rules:
      'The machine has notes of 500, 200 and 100; at the start 2 of each. "fill 200 3" adds 3 notes of 200 and answers the money inside. "take 900" pays out with as many large notes as possible, first 500, then 200, then 100, and answers the numbers of notes, such as "1 2 0"; if it can\'t pay the exact sum this way, it answers "no" and nothing changes.',
    order: (r) =>
      r.next() < 0.35
        ? `fill ${r.pick([100, 200, 500])} ${r.int(1, 2)}`
        : `take ${r.int(1, 12) * 100}`,
    edges: [["take 1600"], ["take 1700"], ["take 50"]],
    run: (o) => {
      const kinds = [500, 200, 100],
        n = [2, 2, 2];
      const inside = () => sum(kinds.map((k, i) => k * (n[i] ?? 0)));
      const said = o.map(([w, a, b]) => {
        if (w === "fill") {
          const i = kinds.indexOf(Number(a));
          n[i] = (n[i] ?? 0) + Number(b);
          return String(inside());
        }
        let left = Number(a);
        const give = kinds.map((k, i) => {
          const c = Math.min(n[i] ?? 0, Math.floor(left / k));
          left -= c * k;
          return c;
        });
        if (left) return "no";
        give.forEach((c, i) => {
          n[i] = (n[i] ?? 0) - c;
        });
        return give.join(" ");
      });
      return { said, left: inside() };
    },
    end: "how much money is inside at the end",
    hint: "Each kind of note takes what it can and hands the rest on.",
    mistake: "Taking notes out before you know that the sum works out.",
  },
  {
    id: "split",
    name: "Sharing Costs",
    level: "hard",
    module: 5,
    tags: ["low level design"],
    rules:
      'asha, ravi and meera share costs. "paid asha 90" means she paid 90 for all three: each owes a third (amounts can always be divided by 3). "settle ravi asha 20" means ravi gives asha 20. Both answer "ok". "balance asha" answers how much she is to get back (negative if she owes).',
    order: (r) => {
      const x = r.next();
      if (x < 0.5) return `paid ${r.pick(who)} ${r.int(1, 30) * 3}`;
      if (x < 0.65) {
        const [a, b] = r.shuffle(who);
        return `settle ${a} ${b} ${r.int(1, 20)}`;
      }
      return `balance ${r.pick(who)}`;
    },
    edges: [["balance asha"], ["paid asha 3", "balance ravi"]],
    run: (o) => {
      const m = new Map(who.map((w) => [w, 0]));
      const add = (k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);
      const said = o.map(([w, a = "", b = "", n]) => {
        if (w === "balance") return String(m.get(a) ?? 0);
        if (w === "paid") {
          add(a, Number(b));
          for (const x of who) add(x, -Number(b) / 3);
        } else {
          add(a, Number(n));
          add(b, -Number(n));
        }
        return "ok";
      });
      return { said, left: Math.max(...m.values()) };
    },
    end: "the largest amount that one person is to get back",
    hint: "One number for each person is enough. The three always add up to 0.",
    mistake: "Forgetting that the one who paid also owes a third.",
  },
  {
    id: "tictac",
    name: "Tic-Tac-Toe",
    level: "hard",
    module: 5,
    tags: ["low level design", "games"],
    rules:
      'Two players, x and o, mark the cells 1 to 9 of a 3 × 3 board (1 to 3 is the top row); x begins. "play 5" marks a cell for the one whose turn it is and answers "x wins", "o wins", "draw" when the board is full, or "go on". It answers "no" if the cell is taken or the game is over, and then the turn doesn\'t change. "new" starts a new game and answers "go on".',
    order: (r) => (r.next() < 0.95 ? `play ${r.int(1, 9)}` : "new"),
    edges: [
      ["play 1", "play 1"],
      ["play 1", "play 4", "play 2", "play 5", "play 3", "play 6"],
    ],
    run: (o) => {
      let b = "         ",
        turn = "x",
        over = false,
        wins = 0;
      const lines = [
        [0, 1, 2],
        [3, 4, 5],
        [6, 7, 8],
        [0, 3, 6],
        [1, 4, 7],
        [2, 5, 8],
        [0, 4, 8],
        [2, 4, 6],
      ];
      const said = o.map(([w, n]) => {
        if (w === "new") {
          b = "         ";
          turn = "x";
          over = false;
          return "go on";
        }
        const i = Number(n) - 1;
        if (over || b[i] !== " ") return "no";
        b = b.slice(0, i) + turn + b.slice(i + 1);
        const me = turn;
        turn = turn === "x" ? "o" : "x";
        if (lines.some((l) => l.every((c) => b[c] === me))) {
          over = true;
          wins += 1;
          return `${me} wins`;
        }
        if (!b.includes(" ")) {
          over = true;
          return "draw";
        }
        return "go on";
      });
      return { said, left: wins };
    },
    end: "how many games were won",
    hint: "Eight lines to test after each move, or counts for each row, column and diagonal.",
    mistake: "Changing the turn after a move that was refused.",
  },
  {
    id: "timer",
    name: "Task Scheduler",
    level: "hard",
    module: 5,
    tags: ["low level design", "heap"],
    rules:
      'The clock begins at 0. "at 9 wash" plans a task for time 9 and answers "ok", or "no" if that time is over or is now. "cancel wash" removes all its plans and answers how many there were. "tick 5" moves the clock 5 on and answers the names of the tasks that ran meanwhile, in the order of their times (equal times in the order they were planned), with commas between them, or "none".',
    order: (r) => {
      const x = r.next(),
        t = r.pick(["wash", "cook", "mail"]);
      return x < 0.55
        ? `at ${r.int(1, 25)} ${t}`
        : x < 0.65
          ? `cancel ${t}`
          : `tick ${r.int(1, 8)}`;
    },
    edges: [["tick 3"], ["at 0 wash"]],
    run: (o) => {
      let now = 0;
      let p: [number, string][] = [];
      const said = o.map(([w, a = "", b = ""]) => {
        if (w === "at") {
          if (Number(a) <= now) return "no";
          p.push([Number(a), b]);
          return "ok";
        }
        if (w === "cancel") {
          const c = p.length;
          p = p.filter(([, x]) => x !== a);
          return String(c - p.length);
        }
        now += Number(a);
        const ran = p
          .map((x, i) => [...x, i] as [number, string, number])
          .filter(([t]) => t <= now)
          .sort((x, y) => x[0] - y[0] || x[2] - y[2])
          .map(([, x]) => x);
        p = p.filter(([t]) => t > now);
        return ran.join(",") || "none";
      });
      return { said, left: p.length };
    },
    end: "how many tasks are still planned",
    hint: "A heap of (time, number, name): the number keeps equal times in order.",
    mistake: "Answering equal times in alphabetical order.",
  },
  {
    id: "auction",
    name: "Auction",
    level: "medium",
    module: 4,
    tags: ["state", "low level design"],
    rules:
      '"bid asha 50" is accepted if the auction is open, the bid is higher than the best one, and she isn\'t the one with the best bid already: "ok" or "no". "drop" takes back the best bid, so the one before it counts again: "ok", or "no" if there is none or the auction is closed. "close" ends it and answers the winner, or "none"; closed again, it answers the same.',
    order: (r) => {
      const x = r.next();
      return x < 0.82 ? `bid ${r.pick(who)} ${r.int(1, 99)}` : x < 0.95 ? "drop" : "close";
    },
    edges: [["close"], ["drop"]],
    run: (o) => {
      const s: [string, number][] = [];
      let open = true;
      const said = o.map(([w, a = "", n]) => {
        const top = s[s.length - 1];
        if (w === "close") {
          open = false;
          return top?.[0] ?? "none";
        }
        if (!open) return "no";
        if (w === "drop") return s.pop() ? "ok" : "no";
        if (top && (top[0] === a || top[1] >= Number(n))) return "no";
        s.push([a, Number(n)]);
        return "ok";
      });
      return { said, left: s[s.length - 1]?.[1] ?? 0 };
    },
    end: "the best bid at the end (0 if there is none)",
    hint: "A stack of accepted bids.",
    mistake: "Forgetting the bids before the best one.",
  },
  {
    id: "matrix-robot",
    name: "Robot on a Grid",
    level: "medium",
    module: 4,
    tags: ["command pattern"],
    rules:
      'A robot stands at (0, 0) of a 5 × 5 field and looks east; the first number grows to the east, the second to the north. "left" and "right" turn it and answer the direction ("N", "E", "S", "W"). "go 2" moves it step by step and stops at the border; it answers the place, such as "2,0". "home" brings it back to (0, 0), looking east, and answers "0,0".',
    order: (r) => {
      const x = r.next();
      return x < 0.5 ? `go ${r.int(1, 4)}` : x < 0.75 ? "left" : x < 0.96 ? "right" : "home";
    },
    edges: [["right", "go 1"], ["go 9"]],
    run: (o) => {
      let x = 0,
        y = 0,
        d = 1,
        way = 0;
      const D = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ];
      const said = o.map(([w, n]) => {
        if (w === "left") return "NESW"[(d = (d + 3) % 4)] ?? "";
        if (w === "right") return "NESW"[(d = (d + 1) % 4)] ?? "";
        if (w === "home") {
          x = 0;
          y = 0;
          d = 1;
          return "0,0";
        }
        const [dx = 0, dy = 0] = D[d] ?? [];
        for (let i = 0; i < Number(n); i += 1) {
          const a = x + dx,
            b = y + dy;
          if (a < 0 || b < 0 || a > 4 || b > 4) break;
          x = a;
          y = b;
          way += 1;
        }
        return `${x},${y}`;
      });
      return { said, left: way };
    },
    end: "how many steps it made with “go”",
    hint: "Directions as numbers 0 to 3: turning is adding 1 or 3, modulo 4.",
    mistake: "Letting it leave the field and come back.",
  },
  {
    id: "pool",
    name: "Pool of Connections",
    level: "medium",
    module: 3,
    tags: ["object pool", "singleton"],
    rules:
      'Connections are expensive, so they\'re used again; there may be at most 3, and they get the numbers 1, 2, 3 when they\'re made. "get asha" answers the number of the connection she gets: the free one with the smallest number, or a new one if none is free; "no" if all 3 are in use or she already has one. "give asha" gives hers back and answers its number, or "no".',
    order: (r) =>
      r.next() < 0.6
        ? `get ${r.pick([...who, "john", "sara"])}`
        : `give ${r.pick([...who, "john", "sara"])}`,
    edges: [["give asha"], ["get asha", "get asha"]],
    run: (o) => {
      const has = new Map<string, number>();
      let built = 0;
      const said = o.map(([w, a = ""]) => {
        const mine = has.get(a);
        if (w === "give") {
          if (!mine) return "no";
          has.delete(a);
          return String(mine);
        }
        if (mine) return "no";
        const used = new Set(has.values());
        let c = Array.from({ length: built }, (_, i) => i + 1).find((i) => !used.has(i));
        if (!c) {
          if (built === 3) return "no";
          c = built += 1;
        }
        has.set(a, c);
        return String(c);
      });
      return { said, left: built };
    },
    end: "how many connections were made",
    hint: "Look for a free one first, and only then make a new one.",
    mistake: "Making three connections at the start although one would do.",
  },
  {
    id: "thermo",
    name: "Thermostat",
    level: "easy",
    module: 1,
    tags: ["encapsulation", "state"],
    rules:
      'The heating is off and the goal is 20 degrees. "goal 22" sets the goal; only 10 to 30 is allowed, anything else answers "no". "feel 18" reports the temperature: below goal - 1 the heating goes on, above goal + 1 it goes off, in between it stays as it is. Orders that aren\'t refused answer "on" or "off". (Changing the goal alone doesn\'t switch anything.)',
    order: (r) => (r.next() < 0.25 ? `goal ${r.int(8, 32)}` : `feel ${r.int(15, 26)}`),
    edges: [["feel 19"], ["goal 31"]],
    run: (o) => {
      let g = 20,
        on = false,
        n = 0;
      const said = o.map(([w, x]) => {
        const v = Number(x);
        if (w === "goal") {
          if (v < 10 || v > 30) return "no";
          g = v;
        } else {
          const was = on;
          if (v < g - 1) on = true;
          else if (v > g + 1) on = false;
          if (was !== on) n += 1;
        }
        return on ? "on" : "off";
      });
      return { said, left: n };
    },
    end: "how many times the heating was switched on or off",
    hint: "The gap between the two borders keeps it from switching all the time.",
    mistake: "Switching at the goal itself.",
  },
  {
    id: "votes",
    name: "One Vote Each",
    level: "easy",
    module: 1,
    tags: ["encapsulation"],
    rules:
      '"vote asha red" gives a vote; voting again changes the vote. "count red" answers how many votes a colour has now. A vote answers how many votes its colour has afterwards.',
    order: (r) =>
      r.next() < 0.75
        ? `vote ${r.pick([...who, "john", "sara"])} ${r.pick(["red", "blue"])}`
        : `count ${r.pick(["red", "blue"])}`,
    edges: [["count red"], ["vote asha red", "vote asha blue", "count red"]],
    run: (o) => {
      const v = new Map<string, string>();
      const c = (k: string) => [...v.values()].filter((x) => x === k).length;
      const said = o.map(([w, a = "", b = ""]) => {
        if (w === "count") return String(c(a));
        v.set(a, b);
        return String(c(b));
      });
      return { said, left: Math.abs(c("red") - c("blue")) };
    },
    end: "by how many votes the leading colour is ahead",
    hint: "Store each person's vote, not only the counts.",
    mistake: "Counting a changed vote twice.",
  },
  {
    id: "tickets",
    name: "Ticket System",
    level: "hard",
    module: 4,
    tags: ["state", "low level design"],
    rules:
      'A ticket goes from "open" to "doing" to "done". "new t1" makes one: "open", or "no" if it exists. "start t1" is allowed for open tickets, and only while fewer than 2 are being done. "finish t1" is allowed for those being done. "reopen t1" is allowed for done ones. Orders that are allowed answer the new state, all others "no".',
    order: (r) => {
      const x = r.next(),
        t = `t${r.int(1, 5)}`;
      return x < 0.32
        ? `new ${t}`
        : x < 0.66
          ? `start ${t}`
          : x < 0.88
            ? `finish ${t}`
            : `reopen ${t}`;
    },
    edges: [["start t1"], ["new t1", "new t1"]],
    run: (o) => {
      const m = new Map<string, string>();
      const rule: Record<string, [string, string]> = {
        start: ["open", "doing"],
        finish: ["doing", "done"],
        reopen: ["done", "open"],
      };
      const said = o.map(([w = "", t = ""]) => {
        if (w === "new") {
          if (m.has(t)) return "no";
          m.set(t, "open");
          return "open";
        }
        const [from, to] = rule[w] ?? ["", ""];
        if (
          m.get(t) !== from ||
          (w === "start" && [...m.values()].filter((x) => x === "doing").length >= 2)
        )
          return "no";
        m.set(t, to);
        return to;
      });
      return { said, left: [...m.values()].filter((x) => x !== "done").length };
    },
    end: "how many tickets aren't done",
    hint: "A table: order → from which state into which.",
    mistake: "A long chain of ifs in which one wrong step slips through.",
  },
];
const ordersOf = (m: Machine): Gen<string[]> =>
  made(
    "1 to 300 orders of these kinds",
    (r: Rng, big: boolean) => r.many(big ? 250 : r.int(6, 9), () => m.order(r, big)),
    m.edges,
  );
const machines = (pick: (m: Machine) => boolean) => (): Problem[] =>
  MACHINES.filter(pick).flatMap((m) => {
    const run = (orders: string[]) => m.run(orders.map((x) => x.split(" ")));
    const tests = [["orders", "string[]", ordersOf(m)]] as Spec<[string[]]>["params"];
    const said = one<[string[]]>(
      `class-${m.id}`,
      `Write a Class: ${m.name}`,
      m.level,
      m.module,
      ["classes", ...m.tags],
      [
        m.rules,
        "Write the class, give it the `orders` one after the other and return its answers.",
      ],
      tests,
      "string[]",
      (o) => run(o).said,
      [
        m.hint,
        "One method for each kind of order; `solve` only reads the words and calls them.",
        "Test each method on its own before you run the whole list.",
      ],
      m.mistake,
    );
    const end = one<[string[]]>(
      `class-${m.id}-end`,
      `Write a Class: ${m.name} at the End`,
      m.level,
      m.module,
      ["classes", ...m.tags],
      [m.rules, `Write the class, give it all \`orders\` and return ${m.end}.`],
      tests,
      "int",
      (o) => run(o).left,
      [
        m.hint,
        "The answers of the orders aren't needed here, but the refused ones still change nothing.",
        "Add one method that reads this value: no field needs to be public.",
      ],
      m.mistake,
    );
    return [said, end];
  });

/* ---------------------------------------------------------------------- Which method runs? */

type Classes = Map<string, { up: string[]; own: string[] }>;
const readClasses = (l: string[]): Classes =>
  new Map(
    l.map((x) => {
      const [head = "", own = ""] = x.split(":");
      const [name = "", up = ""] = head.split("<");
      return [name, { up: up ? up.split(",") : [], own: own ? own.split(",") : [] }];
    }),
  );
const chain = (c: Classes, name: string): string[] => {
  const out: string[] = [];
  for (let at: string | undefined = name; at; at = c.get(at)?.up[0]) out.push(at);
  return out;
};
const TREE: Gen<string[]> = made(
  '1 to 60 classes such as "B<A:run,stop": class B extends A and has the methods run and stop itself. A class comes after its parent; "A:" has no parent and no methods',
  (r: Rng, big: boolean) => {
    const names = big ? r.many(40, (i) => `K${i}`) : [..."ABCDEF"].slice(0, r.int(3, 5));
    return names.map((x, i) => {
      const up = i && r.next() < 0.9 ? `<${names[r.int(Math.max(0, i - 3), i - 1)]}` : "";
      return `${x}${up}:${["run", "stop", "name"].filter(() => r.next() < (i ? 0.4 : 0.75)).join(",")}`;
    });
  },
  [["A:run"], ["A:", "B<A:run"]],
);
const lastClass = <T extends JsonValue[]>(args: T): T => {
  const l = args[0] as string[];
  const names = l.map((x) => x.split(/[<:]/)[0] ?? "");
  const want = args[1] as string;
  args[1] = names.includes(want) ? want : (names[names.length - 1] ?? "");
  return args;
};
const A_NAME: Gen<string> = made("the name of one of them", (r: Rng) => r.pick([..."CDEF"]), ["B"]);
const METHOD: Gen<string> = made(
  "the name of a method",
  (r: Rng) => r.pick(["run", "stop", "name"]),
  ["run"],
);
const treeParams: Spec<[string[], string]>["params"] = [
  ["classes", "string[]", TREE],
  ["of", "string", A_NAME],
];
const dispatch = (): Problem[] => [
  one<[string[], string, string]>(
    "mro-find",
    "Which Class Answers?",
    "medium",
    2,
    ["inheritance", "dispatch"],
    'An object of class `of` is asked to do `method`. The nearest class that has the method itself answers: its own class first, then the parent, then the parent\'s parent. Return the name of that class, or "error".',
    [
      ["classes", "string[]", TREE],
      ["of", "string", A_NAME],
      ["method", "string", METHOD],
    ],
    "string",
    (l, of, m) => {
      const c = readClasses(l);
      return chain(c, of).find((x) => c.get(x)?.own.includes(m)) ?? "error";
    },
    [
      "A dictionary from class to parent and methods.",
      "Walk up until you find it.",
      "The type of the variable doesn't matter, only that of the object.",
    ],
    "Beginning at the top of the tree.",
    { fit: lastClass },
  ),
  one<[string[], string]>(
    "mro-all",
    "Everything It Can Do",
    "medium",
    2,
    ["inheritance"],
    "Return all methods an object of class `of` has, its own and the inherited ones, each once, in alphabetical order.",
    treeParams,
    "string[]",
    (l, of) => {
      const c = readClasses(l);
      return [...new Set(chain(c, of).flatMap((x) => c.get(x)?.own ?? []))].sort();
    },
    ["Walk up and collect.", "A set removes what's overridden.", "Sort at the end."],
    "Listing an overridden method twice.",
    { fit: lastClass },
  ),
  one<[string[], string]>(
    "mro-overrides",
    "What Does It Override?",
    "medium",
    2,
    ["overriding"],
    "Return the methods class `of` has itself although one of its ancestors has them too, in alphabetical order.",
    treeParams,
    "string[]",
    (l, of) => {
      const c = readClasses(l);
      const up = chain(c, of)
        .slice(1)
        .flatMap((x) => c.get(x)?.own ?? []);
      return (c.get(of)?.own ?? []).filter((m) => up.includes(m)).sort();
    },
    ["Its own methods.", "All methods of the ancestors.", "What's in both is overridden."],
    "Looking at the direct parent only.",
    { fit: lastClass },
  ),
  one<[string[], string, string]>(
    "mro-super",
    "The Whole Chain of super()",
    "hard",
    2,
    ["inheritance", "super"],
    "Every version of a method first calls the parent's version (super) if there is one further up, and then prints the name of its own class. An object of class `of` is asked to do `method`. Return what is printed, in order; an empty list if nobody has the method.",
    [
      ["classes", "string[]", TREE],
      ["of", "string", A_NAME],
      ["method", "string", METHOD],
    ],
    "string[]",
    (l, of, m) => {
      const c = readClasses(l);
      return chain(c, of)
        .filter((x) => c.get(x)?.own.includes(m))
        .reverse();
    },
    [
      "Which classes on the way up have the method?",
      "Each calls super first, so the highest prints first.",
      "Classes without the method are passed over.",
    ],
    "Printing from the bottom up.",
    { fit: lastClass },
  ),
  one<[string[], string, string]>(
    "is-a",
    "Is It One of Those?",
    "easy",
    2,
    ["inheritance", "instanceof"],
    "Return true if an object of class `of` is also a `kind`: `kind` is its class or one of its ancestors.",
    [
      ["classes", "string[]", TREE],
      ["of", "string", A_NAME],
      ["kind", "string", made("a name", (r: Rng) => r.pick([..."AABC"]), ["A"])],
    ],
    "bool",
    (l, of, k) => chain(readClasses(l), of).includes(k),
    [
      "Walk up from `of`.",
      "Every object is one of its own class.",
      "The other way round isn't true: not every animal is a dog.",
    ],
    "Asking whether they share an ancestor.",
    { fit: lastClass },
  ),
  one<[string[]]>(
    "abstract-left",
    "Which Classes Can Be Created?",
    "hard",
    2,
    ["abstract classes", "interfaces"],
    "Every class must be able to do run, stop and name, itself or by inheritance; one that can't is abstract. Return the names of the classes from which objects can be made, in the given order.",
    [["classes", "string[]", TREE]],
    "string[]",
    (l) => {
      const c = readClasses(l);
      return [...c.keys()].filter((k) => {
        const all = new Set(chain(c, k).flatMap((x) => c.get(x)?.own ?? []));
        return ["run", "stop", "name"].every((m) => all.has(m));
      });
    },
    [
      "Collect the methods of each class with its ancestors.",
      "Are all three there?",
      "A child of a complete class is always complete.",
    ],
    "Asking that each class has all three itself.",
  ),
  one<[string[]]>(
    "tree-depth",
    "How Deep Is the Family?",
    "easy",
    2,
    ["inheritance"],
    "Return the length of the longest chain from a class up to one without a parent, both counted.",
    [["classes", "string[]", TREE]],
    "int",
    (l) => {
      const c = readClasses(l);
      return Math.max(...[...c.keys()].map((k) => chain(c, k).length));
    },
    [
      "The depth of a class is that of its parent plus 1.",
      "Parents come first, so one pass is enough.",
      "Deep trees are hard to change: prefer parts to parents.",
    ],
    "Counting the arrows instead of the classes.",
  ),
  one<[string[], string]>(
    "overload",
    "Which Overload Is Chosen?",
    "hard",
    2,
    ["overloading"],
    'A compiler chooses among methods of the same name by the types of the arguments. Here is a small version of the rule. `methods` are texts such as "int,double". A call with the types `call` fits a method if there are equally many and each can be widened: int → long → double; String only to String. Of those that fit, the one with the smallest total number of widening steps is chosen; if two have equally few, the call is ambiguous. Return the method, "none", or "ambiguous".',
    [
      [
        "methods",
        "string[]",
        made(
          "1 to 30 different texts of 1 to 3 types",
          (r: Rng, big: boolean) => [
            ...new Set(
              r.many(big ? 25 : r.int(3, 4), () =>
                r
                  .many(r.int(1, big ? 3 : 2), () => r.pick(["int", "long", "double", "String"]))
                  .join(","),
              ),
            ),
          ],
          [["int"], ["int,long", "long,int"]],
        ),
      ],
      [
        "call",
        "string",
        made(
          "1 to 3 types",
          (r: Rng) => r.many(r.int(1, 2), () => r.pick(["int", "int", "long", "String"])).join(","),
          ["int", "int,int"],
        ),
      ],
    ],
    "string",
    (ms, call) => {
      const order = ["int", "long", "double"];
      const steps = (a: string, b: string) =>
        a === b
          ? 0
          : a === "String" || b === "String" || order.indexOf(b) < order.indexOf(a)
            ? Infinity
            : order.indexOf(b) - order.indexOf(a);
      const c = call.split(",");
      const cost = ms.map((m) => {
        const p = m.split(",");
        return p.length === c.length ? sum(p.map((t, i) => steps(c[i] ?? "", t))) : Infinity;
      });
      const best = Math.min(...cost);
      if (best === Infinity) return "none";
      return cost.filter((x) => x === best).length > 1
        ? "ambiguous"
        : (ms[cost.indexOf(best)] ?? "");
    },
    [
      "Work out the steps for each argument.",
      "A method that doesn't fit costs infinitely much.",
      "This happens while compiling; overriding is decided while running.",
    ],
    "Narrowing a double to an int: that never happens by itself.",
  ),
];

/* ------------------------------------------------------------------------ Patterns by name */

const patterns = (): Problem[] => [
  one<[string]>(
    "pat-decorator",
    "Coffee With Everything",
    "easy",
    3,
    ["decorator pattern"],
    'A coffee costs 50. Every extra wraps what\'s there: "milk" adds 10, "cream" adds 20, "double" doubles the price of all that\'s inside it, "member" takes 5 off. `extras` lists them from the inside out, with spaces between them. Return the price.',
    [
      [
        "extras",
        "string",
        made(
          "0 to 20 of these words",
          (r: Rng, big: boolean) =>
            r
              .many(big ? 15 : r.int(2, 4), () =>
                big && r.next() < 0.7
                  ? r.pick(["milk", "cream"])
                  : r.pick(["milk", "cream", "double", "member"]),
              )
              .join(" "),
          ["", "double"],
        ),
      ],
    ],
    "int",
    (x) =>
      x
        .split(" ")
        .filter(Boolean)
        .reduce(
          (p, w) =>
            w === "milk" ? p + 10 : w === "cream" ? p + 20 : w === "double" ? p * 2 : p - 5,
          50,
        ),
    [
      "Each wrapper has a price() that asks the one inside.",
      "The order matters because of “double”.",
      "An empty text: just the coffee.",
    ],
    "Adding first and doubling at the end.",
  ),
  one<[string[], string]>(
    "pat-composite",
    "How Large Is the Folder?",
    "medium",
    3,
    ["composite pattern", "trees"],
    '`paths` are files as "folder/sub/file size". A folder is as large as everything in it. Return the size of the folder `of` (given as its path), or 0 if it doesn\'t exist.',
    [
      [
        "paths",
        "string[]",
        made(
          "1 to 200 files with different paths, sizes from 1 to 999",
          (r: Rng, big: boolean) => {
            const s = new Set<string>();
            while (s.size < (big ? 120 : 6))
              s.add(
                [
                  r.pick(["src", "docs", "src"]),
                  ...(r.next() < 0.6 ? [r.pick(["api", "web", "a"])] : []),
                  `f${r.int(1, big ? 60 : 9)}`,
                ].join("/"),
              );
            return [...s].map((p) => `${p} ${r.int(1, 99)}`);
          },
          [["src/f1 5"]],
        ),
      ],
      [
        "of",
        "string",
        made("a path", (r: Rng) => r.pick(["src", "docs", "src/api", "src/web"]), ["src", "sr"]),
      ],
    ],
    "int",
    (l, of) =>
      sum(
        l
          .map((x) => x.split(" "))
          .filter(([p = ""]) => p.startsWith(`${of}/`))
          .map(([, n]) => Number(n)),
      ),
    [
      "Files and folders have the same method: size().",
      "A folder adds up its children, whatever they are.",
      "“src/api” isn't inside “sr”.",
    ],
    "Comparing the beginning of the text without the slash.",
  ),
  one<[string[], number]>(
    "pat-chain",
    "Who May Approve?",
    "easy",
    4,
    ["chain of responsibility"],
    '`chain` lists people with their limits, such as "lead 1000", from the first to be asked to the last. Each approves an amount up to the limit or passes it on. Return the name of the one who approves `amount`, or "nobody".',
    [
      [
        "chain",
        "string[]",
        made(
          "1 to 50 people with different names",
          (r: Rng, big: boolean) =>
            big
              ? r.many(40, (i) => `p${i} ${r.int(1, 5000)}`)
              : ["lead", "manager", "head"]
                  .slice(0, r.int(2, 3))
                  .map((n, i) => `${n} ${r.int(1, 9) * 100 * 4 ** i}`),
          [["lead 100"]],
        ),
      ],
      ["amount", "int", whole(1, 4000, 5000)],
    ],
    "string",
    (l, a) => l.map((x) => x.split(" ")).find(([, n]) => Number(n) >= a)?.[0] ?? "nobody",
    [
      "Go along the chain.",
      "The first whose limit is enough takes it.",
      "Nobody has to know how long the chain is.",
    ],
    "Choosing the one with the closest limit instead of the first.",
  ),
  one<[string]>(
    "pat-visitor",
    "Work Out the Expression",
    "hard",
    4,
    ["interpreter pattern", "stack"],
    '`text` is an expression in front notation: "+ 2 * 3 4" means 2 + 3 × 4. Operators are +, - and *, each with two parts; numbers and operators are separated by spaces. Return its value.',
    [
      [
        "text",
        "string",
        made(
          "1 to 60 parts; every value stays within ±2,000,000,000",
          (r: Rng, big: boolean) => {
            const make = (d: number): string =>
              d === 0 || r.next() < 0.2
                ? String(r.int(0, 9))
                : `${r.pick(["+", "-", "*"])} ${make(d - 1)} ${make(d - 1)}`;
            return `${r.pick(["+", "-", "*"])} ${make(big ? 3 : 1)} ${make(big ? 3 : 1)}`;
          },
          ["7", "- 2 5"],
        ),
      ],
    ],
    "int",
    (t) => {
      const w = t.split(" ");
      let i = 0;
      const go = (): number => {
        const x = w[i++] ?? "0";
        if (!"+-*".includes(x)) return Number(x);
        const a = go(),
          b = go();
        return x === "+" ? a + b : x === "-" ? a - b : a * b;
      };
      return go();
    },
    [
      "Read one word: is it an operator?",
      "Then its two parts follow, each again an expression.",
      "Or read from the back with a stack.",
    ],
    "Mixing up the two parts of a subtraction.",
  ),
  one<[string[]]>(
    "pat-proxy",
    "A Proxy That Remembers",
    "medium",
    3,
    ["proxy pattern", "caching"],
    "Loading a picture takes 5 seconds. A proxy stands in front: it remembers up to the last 3 different pictures that were asked for (the one asked for longest ago is forgotten first) and then answers in 0 seconds. Return the seconds for all `asks`.",
    [
      [
        "asks",
        "string[]",
        made(
          "1 to 300 names",
          (r: Rng, big: boolean) => r.many(big ? 250 : r.int(6, 9), () => r.pick([..."abcde"])),
          [["a"], ["a", "a"]],
        ),
      ],
    ],
    "int",
    (l) => {
      let kept: string[] = [],
        t = 0;
      for (const x of l) {
        if (!kept.includes(x)) t += 5;
        kept = [x, ...kept.filter((k) => k !== x)].slice(0, 3);
      }
      return t;
    },
    [
      "The proxy has the same method as the picture store.",
      "Asking for a known one makes it the newest.",
      "Keep the order of use, not of loading.",
    ],
    "Forgetting the one that was loaded first.",
  ),
  one<[string[]]>(
    "pat-builder",
    "Build the Query",
    "medium",
    3,
    ["builder pattern"],
    '`calls` are the calls on a query builder: "from users", "select name" (several are joined with ", " in order), "where age>18" (several are joined with " AND "), "limit 5" (the last one counts). They come in any order; there\'s exactly one "from". Return the finished text: "SELECT name FROM users WHERE age>18 LIMIT 5", with * if nothing is selected, and without the parts that aren\'t there.',
    [
      [
        "calls",
        "string[]",
        made(
          "1 to 20 calls",
          (r: Rng, big: boolean) =>
            r.shuffle([
              "from users",
              ...r.many(big ? 10 : r.int(1, 4), () => {
                const x = r.next();
                return x < 0.45
                  ? `select ${r.pick(["name", "age", "city", "id"])}`
                  : x < 0.8
                    ? `where ${r.pick(["age>18", "id<9", "city=1"])}`
                    : `limit ${r.int(1, 20)}`;
              }),
            ]),
          [["from users"]],
        ),
      ],
    ],
    "string",
    (l) => {
      const of = (k: string) =>
        l.filter((x) => x.startsWith(`${k} `)).map((x) => x.slice(k.length + 1));
      const w = of("where"),
        n = of("limit").pop();
      return `SELECT ${of("select").join(", ") || "*"} FROM ${of("from")[0]}${w.length ? ` WHERE ${w.join(" AND ")}` : ""}${n ? ` LIMIT ${n}` : ""}`;
    },
    [
      "Collect the parts first, put the text together at the end.",
      "One list for the columns, one for the conditions.",
      "That's why a builder has a last step: build().",
    ],
    "Building the text while the calls come in.",
  ),
  one<[string[]]>(
    "pat-factory",
    "The Shape Factory",
    "easy",
    3,
    ["factory pattern", "polymorphism"],
    '`shapes` are texts: "square 4", "rect 3 5" or "triangle 6 4" (base and height; their product is always even). Anything else gives a shape without area. Return the sum of the areas.',
    [
      [
        "shapes",
        "string[]",
        made(
          "1 to 200 texts, numbers from 1 to 100",
          (r: Rng, big: boolean) =>
            r.many(big ? 180 : r.int(3, 5), () => {
              const a = r.int(1, big ? 100 : 9),
                b = r.int(1, big ? 100 : 9);
              return r.pick([
                `square ${a}`,
                `rect ${a} ${b}`,
                `triangle ${a * 2} ${b}`,
                `blob ${a}`,
              ]);
            }),
          [["blob 5"], ["square 1"]],
        ),
      ],
    ],
    "int",
    (l) =>
      sum(
        l.map((x) => {
          const [k, a = "0", b = "0"] = x.split(" ");
          const p = Number(a),
            q = Number(b);
          return k === "square" ? p * p : k === "rect" ? p * q : k === "triangle" ? (p * q) / 2 : 0;
        }),
      ),
    [
      "One place turns a word into an object.",
      "Every shape has area().",
      "A new shape is a new class: the loop that adds up never changes.",
    ],
    "A chain of ifs at every place that needs an area.",
  ),
  one<[number[][]]>(
    "pat-iterator",
    "Walk Through Lists of Lists",
    "easy",
    3,
    ["iterator pattern"],
    "An iterator walks through all numbers of `lists`, one list after the other, and passes over empty lists. Return the numbers at the places 0, 2, 4 … of this walk.",
    [
      [
        "lists",
        "int[][]",
        made(
          "1 to 100 lists of 0 to 50 numbers",
          (r: Rng, big: boolean) =>
            r.many(big ? 80 : r.int(3, 5), () =>
              r.many(r.int(0, big ? 40 : 3), () => r.int(1, 99)),
            ),
          [[[]], [[], [5], []]],
        ),
      ],
    ],
    "int[]",
    (l) => l.flat().filter((_, i) => i % 2 === 0),
    [
      "Two indexes: which list, and where in it.",
      "hasNext() has to jump over empty lists.",
      "Whoever walks doesn't know how the numbers are stored.",
    ],
    "Starting to count anew in every list.",
  ),
  one<[string[], string[]]>(
    "pat-adapter",
    "Old Plug, New Socket",
    "easy",
    3,
    ["adapter pattern"],
    'An old service gives dates as "25-12-2026", the new one as "2026/12/25". The app wants "2026-12-25". Return all dates of `old` and `fresh` in the app\'s form, in ascending order.',
    [
      [
        "old",
        "string[]",
        made(
          "1 to 100 dates of the old form",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 80 : r.int(1, 3),
              () =>
                `${String(r.int(1, 28)).padStart(2, "0")}-${String(r.int(1, 12)).padStart(2, "0")}-${r.int(2020, 2027)}`,
            ),
          [["01-01-2026"]],
        ),
      ],
      [
        "fresh",
        "string[]",
        made(
          "1 to 100 dates of the new form",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 80 : r.int(1, 3),
              () =>
                `${r.int(2020, 2027)}/${String(r.int(1, 12)).padStart(2, "0")}/${String(r.int(1, 28)).padStart(2, "0")}`,
            ),
          [["2026/01/01"]],
        ),
      ],
    ],
    "string[]",
    (a, b) =>
      [
        ...a.map((x) => x.split("-").reverse().join("-")),
        ...b.map((x) => x.replace(/\//g, "-")),
      ].sort(),
    [
      "One small adapter for each service.",
      "The rest of the app sees only one form.",
      "In the form year-month-day, sorting texts is sorting dates.",
    ],
    "Teaching the whole app all three forms.",
  ),
  one<[string[], string]>(
    "pat-events",
    "Who Hears It?",
    "medium",
    4,
    ["observer pattern"],
    '`listeners` are texts such as "asha order.*": asha hears all events that begin with "order."; "ravi order.paid" hears exactly this one; "meera *" hears all. Return the names of those who hear `event`, in the given order, each once.',
    [
      [
        "listeners",
        "string[]",
        made(
          "1 to 100 texts",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 80 : r.int(3, 5),
              () =>
                `${r.pick(big ? r.many(30, (i) => `u${i}`) : who)} ${r.pick(["order.*", "order.paid", "*", "user.*", "order.sent"])}`,
            ),
          [["asha *"], ["asha order"]],
        ),
      ],
      [
        "event",
        "string",
        made("two words with a dot", (r: Rng) => r.pick(["order.paid", "order.sent", "user.new"]), [
          "order.paid",
        ]),
      ],
    ],
    "string[]",
    (l, e) => [
      ...new Set(
        l
          .map((x) => x.split(" "))
          .filter(
            ([, p = ""]) =>
              p === "*" || p === e || (p.endsWith(".*") && e.startsWith(p.slice(0, -1))),
          )
          .map(([n = ""]) => n),
      ),
    ],
    [
      "Three kinds of patterns.",
      "Keep the dot when you compare the beginning.",
      "A name may match with two patterns: only once in the answer.",
    ],
    "Letting “order.*” hear “orders.new”.",
  ),
];

/* ------------------------------------------------------------------------- Good class design */

const design = (): Problem[] => [
  one<[string[]]>(
    "dep-cycle",
    "Classes That Need Each Other",
    "medium",
    5,
    ["coupling", "graph"],
    '`uses` are texts "Order>User": Order needs User. Return the names of all classes that lie on a circle, in alphabetical order: they can only be changed together.',
    [
      [
        "uses",
        "string[]",
        made(
          "1 to 200 texts",
          (r: Rng, big: boolean) => [
            ...new Set(
              r.many(big ? 45 : r.int(4, 6), () => {
                const n = big ? r.many(30, (i) => `C${i + 10}`) : [..."ABCDE"];
                const a = r.pick(n),
                  b = r.pick(n.filter((x) => x !== a));
                return `${a}>${b}`;
              }),
            ),
          ],
          [["A>B"], ["A>B", "B>A"]],
        ),
      ],
    ],
    "string[]",
    (l) => {
      const g = new Map<string, string[]>();
      for (const x of l) {
        const [a = "", b = ""] = x.split(">");
        g.set(a, [...(g.get(a) ?? []), b]);
      }
      const reach = (s: string) => {
        const seen = new Set<string>(),
          q = [...(g.get(s) ?? [])];
        while (q.length) {
          const x = q.pop() ?? "";
          if (!seen.has(x)) {
            seen.add(x);
            q.push(...(g.get(x) ?? []));
          }
        }
        return seen;
      };
      return [...g.keys()].filter((k) => reach(k).has(k)).sort();
    },
    [
      "Can you get from a class back to itself?",
      "One search for each class is enough here.",
      "Tarjan's algorithm finds all circles in one pass.",
    ],
    "Reporting classes that only lead to a circle.",
  ),
  one<[string[], string]>(
    "dep-change",
    "What Must Be Tested Again?",
    "medium",
    5,
    ["coupling", "graph"],
    '`uses` are texts "Order>User": Order needs User. The class `changed` is changed. Return all other classes that need it, directly or through others, in alphabetical order.',
    [
      [
        "uses",
        "string[]",
        made(
          "1 to 200 texts",
          (r: Rng, big: boolean) => [
            ...new Set(
              r.many(big ? 60 : r.int(4, 6), () => {
                const n = big ? r.many(40, (i) => `C${i + 10}`) : [..."ABCDE"];
                const a = r.pick(n),
                  b = r.pick(n.filter((x) => x !== a));
                return `${a}>${b}`;
              }),
            ),
          ],
          [["A>B"]],
        ),
      ],
      [
        "changed",
        "string",
        made("the name of a class", (r: Rng) => r.pick([..."ABCDE"]), ["B", "A"]),
      ],
    ],
    "string[]",
    (l, c) => {
      const back = l.map((x) => x.split(">"));
      const seen = new Set([c]),
        q = [c];
      while (q.length) {
        const x = q.pop();
        for (const [a = "", b] of back)
          if (b === x && !seen.has(a)) {
            seen.add(a);
            q.push(a);
          }
      }
      seen.delete(c);
      return [...seen].sort();
    },
    [
      "Turn the arrows round.",
      "Then collect everything you can reach.",
      "Few arrows into a class: it's easy to change.",
    ],
    "Following the arrows forwards: that's what it needs, not who needs it.",
  ),
  one<[string[], string]>(
    "dep-order",
    "In Which Order Are They Built?",
    "hard",
    5,
    ["dependency injection", "topological order"],
    '`needs` are texts "Order:User,Cart": to build Order, a User and a Cart are needed first; "User:" needs nothing. Nothing goes in circles. Return the order in which a container builds everything for `want`: for each class first its parts, in the given order, then the class itself; what\'s built already isn\'t built again.',
    [
      [
        "needs",
        "string[]",
        made(
          "1 to 100 texts",
          (r: Rng, big: boolean) => {
            const n = big ? r.many(40, (i) => `C${i}`) : [..."ABCDE"].slice(0, r.int(4, 5));
            return n.map(
              (x, i) =>
                `${x}:${r
                  .shuffle(n.slice(0, i))
                  .slice(0, r.int(0, Math.min(i, 2)))
                  .join(",")}`,
            );
          },
          [["A:"]],
        ),
      ],
      ["want", "string", made("the name of a class", (r: Rng) => r.pick([..."DDE"]), ["A"])],
    ],
    "string[]",
    (l, want) => {
      const m = new Map(
        l.map((x) => {
          const [k = "", v = ""] = x.split(":");
          return [k, v.split(",").filter(Boolean)];
        }),
      );
      const out: string[] = [];
      const go = (k: string) => {
        if (out.includes(k)) return;
        for (const p of m.get(k) ?? []) go(p);
        out.push(k);
      };
      go(want);
      return out;
    },
    [
      "Build the parts, then the class: that's recursion.",
      "Remember what's already built.",
      "Every class gets its parts from outside, so tests can hand in others.",
    ],
    "Building the same part twice.",
    {
      fit: (a) => {
        const names = a[0].map((x) => x.split(":")[0] ?? "");
        if (!names.includes(a[1])) a[1] = names[names.length - 1] ?? "";
        return a;
      },
    },
  ),
  one<[string[]]>(
    "cohesion",
    "One Class or Two?",
    "hard",
    5,
    ["cohesion", "union find"],
    '`methods` are texts "pay:amount,card": the method pay uses the fields amount and card. Two methods belong together if they share a field, directly or through others. Return into how many groups the methods fall: with more than one, the class does several jobs.',
    [
      [
        "methods",
        "string[]",
        made(
          "1 to 100 texts, each with 1 to 3 fields",
          (r: Rng, big: boolean) => {
            const f = big ? r.many(70, (i) => `f${i}`) : [..."abcdef"];
            return r.many(
              big ? 40 : r.int(3, 5),
              (i) => `m${i}:${r.shuffle(f).slice(0, r.int(1, 2)).join(",")}`,
            );
          },
          [["m0:a"]],
        ),
      ],
    ],
    "int",
    (l) => {
      const f = l.map((x) => new Set((x.split(":")[1] ?? "").split(",")));
      let g = f.map((x) => new Set(x));
      for (let i = 0; i < g.length;) {
        const j = g.findIndex((x, k) => k > i && [...x].some((y) => g[i]?.has(y)));
        if (j < 0) i += 1;
        else {
          for (const y of g[j] ?? []) g[i]?.add(y);
          g = g.filter((_, k) => k !== j);
        }
      }
      return g.length;
    },
    [
      "Methods and fields form a graph.",
      "Count its connected parts.",
      "Union-find: join all fields of each method.",
    ],
    "Comparing only neighbouring methods.",
  ),
  one<[string[]]>(
    "equals-hash",
    "Equal, but Not Found",
    "medium",
    2,
    ["equality", "hashing"],
    "`people` are texts \"id name\". Two are equal if they have the same id, whatever the name. They're put into a set one after the other; one that's equal to one inside isn't put in. Return the names that are in the set, in the order they came in.",
    [
      [
        "people",
        "string[]",
        made(
          "1 to 300 texts",
          (r: Rng, big: boolean) =>
            r.many(
              big ? 250 : r.int(4, 7),
              () => `${r.int(1, big ? 120 : 5)} ${r.pick(["asha", "ravi", "meera", "john"])}`,
            ),
          [["1 asha"], ["1 asha", "1 ravi"]],
        ),
      ],
    ],
    "string[]",
    (l) => {
      const seen = new Set<string>(),
        out: string[] = [];
      for (const x of l) {
        const [id = "", n = ""] = x.split(" ");
        if (!seen.has(id)) {
          seen.add(id);
          out.push(n);
        }
      }
      return out;
    },
    [
      "Equality looks at the id only.",
      "So the hash must be made of the id only.",
      "Equal objects with different hashes would both be in the set.",
    ],
    "Making the hash from id and name.",
  ),
  one<[string[]]>(
    "copies",
    "Shared or Copied?",
    "hard",
    1,
    ["references", "copying"],
    '`steps` work with lists: "new a" makes an empty list and calls it a, "same b a" lets b mean the same list as a, "copy b a" lets b mean a new copy of a\'s list, "add a" puts one thing into the list a means. A name can be given anew. Steps with a name that means nothing yet are passed over. Return how many things there are in the list each name means at the end, by name in alphabetical order.',
    [
      [
        "steps",
        "string[]",
        made(
          "1 to 300 steps with the names a to e",
          (r: Rng, big: boolean) => [
            "new a",
            ...r.many(big ? 200 : r.int(6, 9), () => {
              const n = [..."abcde"].slice(0, big ? 5 : 3);
              const x = r.next();
              return x < 0.5
                ? `add ${r.pick(n)}`
                : x < 0.75
                  ? `same ${r.pick(n)} ${r.pick(n)}`
                  : x < 0.93
                    ? `copy ${r.pick(n)} ${r.pick(n)}`
                    : `new ${r.pick(n)}`;
            }),
          ],
          [["new a"], ["new a", "same b a", "add b"]],
        ),
      ],
    ],
    "int[]",
    (l) => {
      const m = new Map<string, { n: number }>();
      for (const x of l) {
        const [w, a = "", b = ""] = x.split(" ");
        if (w === "new") m.set(a, { n: 0 });
        else if (w === "add") {
          const o = m.get(a);
          if (o) o.n += 1;
        } else {
          const o = m.get(b);
          if (o) m.set(a, w === "same" ? o : { n: o.n });
        }
      }
      return [...m].sort((p, q) => (p[0] < q[0] ? -1 : 1)).map(([, o]) => o.n);
    },
    [
      "A name is an arrow to a list, not the list.",
      "“same” copies the arrow, “copy” copies the list.",
      "Two arrows to one list: a change through one is seen through the other.",
    ],
    "Storing a number for each name and copying it with “same”.",
  ),
  one<[string[]]>(
    "refcount",
    "When Is It Thrown Away?",
    "hard",
    1,
    ["memory", "garbage collection"],
    '`steps` work with objects: "new a" makes an object and lets a mean it, "set b a" lets b mean what a means (nothing, if a means nothing), "drop a" lets a mean nothing. An object to which no name points any more is thrown away. Return how many are thrown away while the steps run.',
    [
      [
        "steps",
        "string[]",
        made(
          "1 to 300 steps with the names a to e",
          (r: Rng, big: boolean) =>
            r.many(big ? 250 : r.int(6, 9), () => {
              const n = [..."abcde"].slice(0, big ? 5 : 3);
              const x = r.next();
              return x < 0.45
                ? `new ${r.pick(n)}`
                : x < 0.75
                  ? `set ${r.pick(n)} ${r.pick(n)}`
                  : `drop ${r.pick(n)}`;
            }),
          [
            ["new a", "drop a"],
            ["new a", "set b a", "drop a"],
          ],
        ),
      ],
    ],
    "int",
    (l) => {
      const m = new Map<string, number>();
      let made_ = 0,
        gone = 0;
      for (const x of l) {
        const [w, a = "", b = ""] = x.split(" ");
        const was = m.get(a);
        if (w === "new") m.set(a, (made_ += 1));
        else if (w === "drop") m.delete(a);
        else {
          const o = m.get(b);
          if (o === undefined) m.delete(a);
          else m.set(a, o);
        }
        if (was !== undefined && ![...m.values()].includes(was)) gone += 1;
      }
      return gone;
    },
    [
      "Count the arrows to each object.",
      "Take the old arrow away before you look at the count, but set the new one first: “set a a” changes nothing.",
      "Circles of objects need more than counting: that's what a garbage collector is for.",
    ],
    "Throwing an object away on “set a a”.",
  ),
];

export const OOP_FAMILIES: Family[] = [
  family(
    "oop",
    "Classes that keep a rule",
    machines((m) => m.module <= 3),
  ),
  family(
    "oop",
    "Objects with a state",
    machines((m) => m.module === 4),
  ),
  family(
    "oop",
    "Small systems",
    machines((m) => m.module === 5),
  ),
  family("oop", "Which method runs?", dispatch),
  family("oop", "Patterns by name", patterns),
  family("oop", "Good design", design),
];
