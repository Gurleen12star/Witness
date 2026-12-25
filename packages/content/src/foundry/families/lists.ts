import type { Difficulty, JsonValue } from "@witness/shared";
import {
  digits,
  family,
  harder,
  ints,
  problem,
  ruled,
  RULES,
  sum,
  title,
  whole,
  type Family,
  type Gen,
  type Problem,
} from "../kit.js";

const chain = ints(1, 60, { least: 0, small: [5, 8], most: 500 });
const HEAD = "`head` is the first node of a linked list.";

/* ---------------------------------------------------------------------------- Nodes that follow a rule */

const rules = RULES.filter((r) => !["negative", "positive", "semi"].includes(r.id));
const DOES: {
  id: string;
  name: (a: string) => string;
  text: (t: string) => string;
  level: Difficulty;
  returns: "list" | "int";
  run: (l: number[], ok: (v: number) => boolean) => JsonValue;
  hint: string;
}[] = [
  {
    id: "remove",
    name: (a) => `Remove ${a} nodes`,
    text: (t) =>
      `Remove every node whose value fits: values that ${t}. Return the first node of what's left.`,
    level: "easy",
    returns: "list",
    run: (l, ok) => l.filter((v) => !ok(v)),
    hint: "A helper node before the head saves you the special case of a head that goes.",
  },
  {
    id: "split",
    name: (a) => `${a} nodes first`,
    text: (t) =>
      `Put all nodes with values that ${t} in front of all others. Inside both parts the order stays. Return the new first node.`,
    level: "medium",
    returns: "list",
    run: (l, ok) => [...l.filter(ok), ...l.filter((v) => !ok(v))],
    hint: "Build two lists and hang one behind the other. The end of the second must point to nothing.",
  },
  {
    id: "count",
    name: (a) => `Count ${a} values in a list`,
    text: (t) => `Return how many nodes have values that ${t}.`,
    level: "easy",
    returns: "int",
    run: (l, ok) => l.filter(ok).length,
    hint: "Follow `next` until there is no node.",
  },
  {
    id: "sum",
    name: (a) => `Add up ${a} values in a list`,
    text: (t) => `Return the sum of all values that ${t}.`,
    level: "easy",
    returns: "int",
    run: (l, ok) => sum(l.filter(ok)),
    hint: "Follow `next` until there is no node.",
  },
  {
    id: "double",
    name: (a) => `Say ${a} nodes twice`,
    text: (t) =>
      `Behind each node whose value fits, insert a new node with the same value. The values that fit ${t}. Return the first node.`,
    level: "easy",
    returns: "list",
    run: (l, ok) => l.flatMap((v) => (ok(v) ? [v, v] : [v])),
    hint: "After inserting, go on behind the new node, or you'll double it again.",
  },
  {
    id: "from-end",
    name: (a) => `The last ${a} node`,
    text: (t) =>
      `Return the place of the last node with a value that fits, counted from the **end** (the last node is 1), or 0 if there is none. The values that fit ${t}.`,
    level: "medium",
    returns: "int",
    run: (l, ok) => {
      const i = l.findLastIndex(ok);
      return i < 0 ? 0 : l.length - i;
    },
    hint: "Count how many nodes come after the last match.",
  },
];
const byRule = (): Problem[] =>
  rules.flatMap((rule) =>
    DOES.map((does) =>
      problem<[number[]]>({
        slug: `ll-${does.id}-${rule.id}`,
        title: title(does.name(rule.adj).replace(/^./, (c) => c.toUpperCase())),
        level: harder(does.level, rule.level),
        module: 1,
        tags: ["linked list", rule.tag],
        text: `${HEAD} ${does.text(rule.that)}`,
        name: "solve",
        params: [
          [
            "head",
            "list",
            {
              ...ruled(rule, 1, 60, { small: [5, 8], most: 500 }),
              edges: [[], [7]],
              say: chain.say,
            },
          ],
        ],
        returns: does.returns,
        solve: (l) => does.run(l, rule.test),
        hints: [
          "Draw four boxes and the arrows between them. Which arrow changes?",
          rule.hint,
          does.hint,
        ],
        mistake: "Losing the rest of the list by changing `next` before you've saved it.",
        aim: "O(n)",
      }),
    ),
  );

/* --------------------------------------------------------------------------------- Two moves in a row */

type Move = {
  id: string;
  name: string;
  text: string;
  run: (l: number[]) => number[];
  hint: string;
};
const MOVES: Move[] = [
  {
    id: "reverse",
    name: "Reverse",
    text: "turn the list round",
    run: (l) => [...l].reverse(),
    hint: "To reverse, keep three references: the node before, this one, and the next.",
  },
  {
    id: "drop-first",
    name: "Drop the First",
    text: "remove the first node",
    run: (l) => l.slice(1),
    hint: "Without the first node the second one is the head, if there is one.",
  },
  {
    id: "drop-last",
    name: "Drop the Last",
    text: "remove the last node",
    run: (l) => l.slice(0, -1),
    hint: "Stop at the last node but one.",
  },
  {
    id: "drop-middle",
    name: "Drop the Middle",
    text: "remove the middle node (of two middle ones, the second)",
    run: (l) => l.filter((_, i) => i !== Math.floor(l.length / 2)),
    hint: "A slow and a fast walker find the middle; remember the node before the slow one.",
  },
  {
    id: "swap",
    name: "Swap Pairs",
    text: "swap the nodes in pairs: the first with the second, the third with the fourth and so on",
    run: (l) => l.flatMap((v, i) => (i % 2 ? [v, l[i - 1] ?? 0] : i === l.length - 1 ? [v] : [])),
    hint: "For each pair three arrows change.",
  },
  {
    id: "odd-first",
    name: "Odd Places First",
    text: "put the nodes at places 1, 3, 5 and so on first, and those at 2, 4, 6 behind them",
    run: (l) => [...l.filter((_, i) => i % 2 === 0), ...l.filter((_, i) => i % 2)],
    hint: "Two chains, then one behind the other.",
  },
  {
    id: "rotate",
    name: "Last to the Front",
    text: "move the last node to the front",
    run: (l) => (l.length ? [l.at(-1) ?? 0, ...l.slice(0, -1)] : l),
    hint: "The last node but one becomes the end.",
  },
  {
    id: "first-back",
    name: "First to the End",
    text: "move the first node to the end",
    run: (l) => (l.length ? [...l.slice(1), l[0] ?? 0] : l),
    hint: "The old first node must point to nothing.",
  },
  {
    id: "dedupe",
    name: "Drop Equal Neighbours",
    text: "wherever equal values stand side by side, keep only one of them",
    run: (l) => l.filter((v, i) => !i || v !== l[i - 1]),
    hint: "While the next node has the same value, jump over it.",
  },
  {
    id: "fold",
    name: "Fold",
    text: "fold the list: first node, last node, second, second to last, and so on",
    run: (l) => {
      const c = [...l],
        o: number[] = [];
      while (c.length) {
        o.push(c.shift() ?? 0);
        if (c.length) o.push(c.pop() ?? 0);
      }
      return o;
    },
    hint: "Find the middle, reverse the second half, and merge the two by turns.",
  },
  {
    id: "half",
    name: "Keep Every Second",
    text: "remove the nodes at the places 2, 4, 6 and so on",
    run: (l) => l.filter((_, i) => i % 2 === 0),
    hint: "Jump over the next node, then step on.",
  },
  {
    id: "swap-ends",
    name: "Swap Both Ends",
    text: "swap the first and the last node",
    run: (l) => (l.length < 2 ? l : [l.at(-1) ?? 0, ...l.slice(1, -1), l[0] ?? 0]),
    hint: "With two nodes the first one is also the one before the last.",
  },
  {
    id: "biggest",
    name: "Largest to the Front",
    text: "move the node with the largest value (of several, the first) to the front",
    run: (l) => {
      const i = l.indexOf(Math.max(...l));
      return l.length ? [l[i] ?? 0, ...l.filter((_, j) => j !== i)] : l;
    },
    hint: "Remember the node before the largest one.",
  },
  {
    id: "differences",
    name: "Steps to the Next",
    text: "replace each value by the next value minus it, and the last one by 0",
    run: (l) => l.map((v, i) => (i < l.length - 1 ? (l[i + 1] ?? 0) - v : 0)),
    hint: "The next value must be read before it's changed: from the left that works by itself.",
  },
  {
    id: "add-one",
    name: "Running Sums",
    text: "replace each value by the sum of all values up to it",
    run: (l) => {
      let s = 0;
      return l.map((v) => (s += v));
    },
    hint: "Carry the sum along.",
  },
];
const moves = (): Problem[] => {
  const low = ints(1, 9, { least: 0, small: [5, 8], most: 500 });
  const single = MOVES.map((m) =>
    problem<[number[]]>({
      slug: `ll-move-${m.id}`,
      title: `${m.name}`,
      level: m.id === "fold" || m.id === "swap" || m.id === "odd-first" ? "medium" : "easy",
      module: m.id === "fold" || m.id === "drop-middle" ? 2 : 1,
      tags: ["linked list"],
      text: `${HEAD} Do this: ${m.text}. Return the first node of the result. An empty list stays empty.`,
      name: "change",
      params: [["head", "list", low]],
      returns: "list",
      solve: m.run,
      hints: [
        "Draw four boxes and the arrows between them. Which arrows change?",
        m.hint,
        "Test an empty list, one node and two nodes.",
      ],
      mistake: "Falling over an empty list or a single node.",
      aim: "O(n), moving nodes, not values",
    }),
  );
  const skip = new Set([
    "reverse+reverse",
    "drop-first+drop-last",
    "rotate+first-back",
    "first-back+rotate",
  ]);
  const double = MOVES.flatMap((a) =>
    MOVES.filter((b) => a !== b && !skip.has(`${a.id}+${b.id}`)).map((b) =>
      problem<[number[]]>({
        slug: `ll-two-${a.id}-${b.id}`,
        title: `${a.name}, Then ${b.name}`,
        level: [a, b].some((m) => ["fold", "swap", "odd-first", "drop-middle"].includes(m.id))
          ? "medium"
          : "easy",
        module: 2,
        tags: ["linked list", "two steps"],
        text: `${HEAD} First ${a.text}. After that, ${b.text}. Return the first node of the result. An empty list stays empty.`,
        name: "change",
        params: [["head", "list", low]],
        returns: "list",
        solve: (l) => b.run(a.run(l)),
        hints: [
          `Write two functions and call one after the other. ${a.hint}`,
          b.hint,
          "Can one walk do both? That's what an interviewer asks next.",
        ],
        mistake: "Doing the steps in the wrong order: it often gives another result.",
        aim: "O(n)",
      }),
    ),
  );
  return [...single, ...double];
};

/* --------------------------------------------------------------------------------- Moves with a number */

const withNumber = (): Problem[] => {
  const pieces = (l: number[], k: number) =>
    Array.from({ length: Math.ceil(l.length / k) }, (_, i) => l.slice(i * k, (i + 1) * k));
  const list = ints(1, 60, { small: [5, 9], most: 500 });
  const mk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "list" | "int",
    run: (l: number[], k: number) => JsonValue,
    hint: string,
    module: 1 | 2 | 3 = 2,
  ) =>
    problem<[number[], number]>({
      slug: `ll-k-${id}`,
      title: name,
      level,
      module,
      tags: ["linked list"],
      text: `${HEAD} ${text}`,
      name: "solve",
      params: [
        ["head", "list", list],
        ["k", "int", whole(1, 4, 500)],
      ],
      returns,
      solve: run,
      hints: [
        "Draw the list and mark the place where something changes.",
        hint,
        "What if k is larger than the list?",
      ],
      mistake: "Being one node off. Test k = 1.",
      aim: "O(n)",
    });
  return [
    mk(
      "nth",
      "Node Number K",
      "easy",
      "Return the value of node number `k`, counted from 1, or -1 if the list is shorter.",
      "int",
      (l, k) => l[k - 1] ?? -1,
      "Take k - 1 steps.",
      1,
    ),
    mk(
      "nth-end",
      "Node Number K From the End",
      "easy",
      "Return the value of node number `k` counted from the end, where the last node is 1, or -1 if the list is shorter.",
      "int",
      (l, k) => l[l.length - k] ?? -1,
      "Two walkers with k nodes between them.",
    ),
    mk(
      "remove",
      "Remove Node K",
      "easy",
      "Remove node number `k`, counted from 1, if there is one. Return the first node.",
      "list",
      (l, k) => l.filter((_, i) => i !== k - 1),
      "Stop one node before it.",
      1,
    ),
    mk(
      "remove-end",
      "Remove Node K From the End",
      "medium",
      "Remove node number `k` counted from the end, where the last node is 1, if there is one. Return the first node.",
      "list",
      (l, k) => l.filter((_, i) => i !== l.length - k),
      "Two walkers with k nodes between them, both starting at a helper node before the head.",
    ),
    mk(
      "rotate-right",
      "Rotate a List to the Right",
      "medium",
      "Move the last node to the front, `k` times. Return the first node.",
      "list",
      (l, k) => {
        const c = k % l.length;
        return c ? [...l.slice(-c), ...l.slice(0, -c)] : l;
      },
      "Close the list to a ring, then cut it at the right place.",
    ),
    mk(
      "rotate-left",
      "Rotate a List to the Left",
      "medium",
      "Move the first node to the end, `k` times. Return the first node.",
      "list",
      (l, k) => [...l.slice(k % l.length), ...l.slice(0, k % l.length)],
      "Take the remainder by the length first.",
    ),
    mk(
      "groups",
      "Reverse in Groups of K",
      "hard",
      "Cut the list into groups of `k` nodes and reverse each group. A last group that's shorter stays as it is. Return the first node.",
      "list",
      (l, k) => pieces(l, k).flatMap((p) => (p.length === k ? p.reverse() : p)),
      "Check that k nodes are left, reverse them, and join them to what came before.",
      3,
    ),
    mk(
      "groups-all",
      "Reverse Every Group of K",
      "hard",
      "Cut the list into groups of `k` nodes and reverse each group, a shorter last one too. Return the first node.",
      "list",
      (l, k) => pieces(l, k).flatMap((p) => p.reverse()),
      "The first node of a group is its last one afterwards.",
      3,
    ),
    mk(
      "groups-second",
      "Reverse Every Second Group of Nodes",
      "hard",
      "Cut the list into groups of `k` nodes. Reverse the first group, leave the second, reverse the third, and so on. Shorter last groups are treated the same. Return the first node.",
      "list",
      (l, k) => pieces(l, k).flatMap((p, i) => (i % 2 ? p : p.reverse())),
      "Reverse k nodes, then step over k nodes.",
      3,
    ),
    mk(
      "first-k",
      "Reverse the First K",
      "medium",
      "Reverse the first `k` nodes (all, if there are fewer) and leave the rest. Return the first node.",
      "list",
      (l, k) => [...l.slice(0, k).reverse(), ...l.slice(k)],
      "The old first node must point to the rest.",
    ),
    mk(
      "last-k",
      "Reverse the Last K",
      "medium",
      "Reverse the last `k` nodes (all, if there are fewer) and leave those before them. Return the first node.",
      "list",
      (l, k) => {
        const c = Math.max(0, l.length - k);
        return [...l.slice(0, c), ...l.slice(c).reverse()];
      },
      "Find the node before them with two walkers.",
    ),
    mk(
      "every",
      "Remove Every K-th Node",
      "easy",
      "Remove the nodes at the places `k`, 2`k`, 3`k` and so on, counted from 1. Return the first node, or an empty list.",
      "list",
      (l, k) => l.filter((_, i) => (i + 1) % k !== 0),
      "Count while you walk.",
    ),
    mk(
      "swap-ends",
      "Swap Node K From Both Ends",
      "medium",
      "Swap the **values** of node number `k` from the front and node number `k` from the end. If the list is shorter, change nothing. Return the first node.",
      "list",
      (l, k) => {
        const c = [...l];
        if (k <= l.length) [c[k - 1], c[c.length - k]] = [c[c.length - k] ?? 0, c[k - 1] ?? 0];
        return c;
      },
      "The two may be the same node.",
    ),
    mk(
      "around",
      "Smaller Ones First",
      "medium",
      "Put all nodes with values less than `k` in front of all others. Inside both parts the order stays. Return the first node.",
      "list",
      (l, k) => [...l.filter((v) => v < k), ...l.filter((v) => v >= k)],
      "Two chains, joined at the end.",
    ),
    mk(
      "remove-value",
      "Remove a Value",
      "easy",
      "Remove every node whose value is `k`. Return the first node, or an empty list.",
      "list",
      (l, k) => l.filter((v) => v !== k),
      "A helper node before the head.",
      1,
    ),
    mk(
      "insert-sorted",
      "Insert Into a Sorted List",
      "easy",
      "Sort the list's values in ascending order, then insert a node with the value `k` at its place. Return the first node.",
      "list",
      (l, k) => [...l, k].sort((a, b) => a - b),
      "In a sorted list, stop before the first larger value.",
      1,
    ),
    mk(
      "sums",
      "Sums of Groups of K",
      "medium",
      "Cut the list into groups of `k` nodes (the last may be shorter) and replace each group by one node with its sum. Return the first node.",
      "list",
      (l, k) => pieces(l, k).map(sum),
      "Keep a sum and a counter.",
    ),
    mk(
      "greater",
      "Add K at the End",
      "easy",
      "Append a node with the value `k` to the list. Return the first node.",
      "list",
      (l, k) => [...l, k],
      "Walk to the node that has no next one.",
      1,
    ),
  ];
};

/* ----------------------------------------------------------------------------------- One list, one question */

const questions = (): Problem[] => {
  const near = ints(1, 9, { small: [5, 9], most: 500 });
  const one = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "list" | "int" | "bool" | "int[]",
    run: (l: number[]) => JsonValue,
    hint: string,
    gen: Gen<number[]> = near,
    module: 1 | 2 | 3 = 2,
  ) =>
    problem<[number[]]>({
      slug: `ll-ask-${id}`,
      title: name,
      level,
      module,
      tags: ["linked list"],
      text: `${HEAD} ${text}`,
      name: "solve",
      params: [["head", "list", gen]],
      returns,
      solve: run,
      hints: [
        "You can only walk forwards, from the head.",
        hint,
        "Copying the values into an array works. Then try it with no extra memory.",
      ],
      mistake: "Forgetting a list with one node.",
      aim: "O(n)",
    });
  const pal: Gen<number[]> = {
    say: "1 to 500 nodes with values from 0 to 9",
    small: (r) => {
      const h = r.many(r.int(2, 4), () => r.int(1, 3));
      return [...h, ...(r.int(0, 1) ? [5] : []), ...(r.int(0, 2) ? [...h].reverse() : h)];
    },
    big: (r) => {
      const h = r.many(200, () => r.int(0, 9));
      return [...h, ...[...h].reverse()];
    },
    edges: [[1], [1, 2]],
  };
  const twin = (l: number[]) =>
    l.slice(0, Math.floor(l.length / 2)).map((v, i) => v + (l[l.length - 1 - i] ?? 0));
  const even = ints(1, 9, { least: 2, small: [6, 8], most: 500 });
  const sorted = ints(1, 9, { small: [6, 9], sorted: true, most: 500 });
  return [
    one(
      "length",
      "How Long Is It?",
      "easy",
      "Return how many nodes it has.",
      "int",
      (l) => l.length,
      "Count while you follow `next`.",
      ints(1, 9, { least: 0, small: [4, 8], most: 500 }),
      1,
    ),
    one(
      "middle",
      "The Middle Node",
      "easy",
      "Return the value of the middle node; of two middle ones, the second.",
      "int",
      (l) => l[Math.floor(l.length / 2)] ?? 0,
      "One walker takes one step, another two. When the fast one is through, the slow one stands in the middle.",
    ),
    one(
      "middle-first",
      "The Middle Node, First of Two",
      "easy",
      "Return the value of the middle node; of two middle ones, the first.",
      "int",
      (l) => l[Math.floor((l.length - 1) / 2)] ?? 0,
      "Stop the fast walker one step earlier.",
    ),
    one(
      "second-half",
      "The Second Half",
      "easy",
      "Return the list from its middle node on; of two middle ones, from the second.",
      "list",
      (l) => l.slice(Math.floor(l.length / 2)),
      "Return the node, not its value.",
    ),
    one(
      "first-half",
      "The First Half",
      "medium",
      "Return the first half of the list. With an odd number of nodes the middle one belongs to it.",
      "list",
      (l) => l.slice(0, Math.ceil(l.length / 2)),
      "Cut the list: the last node of the half must point to nothing.",
    ),
    one(
      "palindrome",
      "The Same Backwards?",
      "easy",
      "Return true if its values read the same from both ends.",
      "bool",
      (l) => l.join() === [...l].reverse().join(),
      "Reverse the second half and compare.",
      pal,
    ),
    one(
      "binary",
      "A Number in a List",
      "easy",
      "Its values are the digits of a number in base 10, the highest first. Return the number's remainder by 1,000,003.",
      "int",
      (l) => l.reduce((a, v) => (a * 10 + v) % 1000003, 0),
      "The value so far times 10, plus the next digit.",
      near,
      1,
    ),
    one(
      "twin-max",
      "The Best Twin Sum",
      "medium",
      "The first and the last node are twins, the second and the second to last, and so on. A middle node has no twin. Return the largest sum of two twins, or 0.",
      "int",
      (l) => Math.max(0, ...twin(l)),
      "Reverse the second half, then walk both halves together.",
      even,
    ),
    one(
      "twins",
      "All Twin Sums",
      "medium",
      "The first and the last node are twins, the second and the second to last, and so on. A middle node has no twin. Return the sums of the twins, from the outside in.",
      "int[]",
      twin,
      "Reverse the second half, then walk both halves together.",
      even,
    ),
    one(
      "next-greater",
      "The Next Larger Node",
      "medium",
      "Return for each node the value of the first later node that's larger, or 0.",
      "int[]",
      (l) => l.map((v, i) => l.slice(i + 1).find((w) => w > v) ?? 0),
      "Keep a stack of nodes that still wait for a larger one.",
    ),
    one(
      "dedupe",
      "Each Value Once",
      "medium",
      "Keep only the first node of each value. Return the first node.",
      "list",
      (l) => [...new Set(l)],
      "A set of the values you've seen.",
    ),
    one(
      "dedupe-sorted",
      "Copies in a Sorted List",
      "easy",
      "The values are sorted. Keep each value only once. Return the first node.",
      "list",
      (l) => [...new Set(l)],
      "While the next node has the same value, jump over it.",
      sorted,
      1,
    ),
    one(
      "only-single",
      "Only Values Without a Copy",
      "medium",
      "The values are sorted. Remove every value that comes more than once, all of its nodes. Return the first node, or an empty list.",
      "list",
      (l) => l.filter((v) => l.indexOf(v) === l.lastIndexOf(v)),
      "Stay on the node before a group until you know whether the group is larger than one.",
      sorted,
    ),
    one(
      "sort",
      "Sort a List",
      "medium",
      "Return the list with its values in ascending order.",
      "list",
      (l) => [...l].sort((a, b) => a - b),
      "Merge sort suits lists: halve, sort both halves, merge.",
      ints(-40, 60, { least: 0, small: [5, 9], most: 500 }),
      3,
    ),
    one(
      "sort-down",
      "Sort a List Downwards",
      "medium",
      "Return the list with its values in descending order.",
      "list",
      (l) => [...l].sort((a, b) => b - a),
      "Merge sort with the comparison turned round.",
      ints(-40, 60, { least: 0, small: [5, 9], most: 500 }),
      3,
    ),
    one(
      "max",
      "The Largest Value to the End",
      "easy",
      "Move the node with the largest value to the end; of several, the first. Return the first node.",
      "list",
      (l) => {
        const i = l.indexOf(Math.max(...l));
        return [...l.filter((_, j) => j !== i), l[i] ?? 0];
      },
      "Remember the node **before** the largest.",
    ),
    one(
      "greatest-right",
      "Only the Leaders",
      "medium",
      "Remove every node that has a larger value somewhere after it. Return the first node.",
      "list",
      (l) => l.filter((v, i) => l.slice(i + 1).every((w) => w <= v)),
      "Reverse the list, keep the records, reverse again.",
    ),
    one(
      "insert-gcd",
      "Something in Between",
      "medium",
      "Between each two neighbours insert a node with the absolute difference of their values. Return the first node.",
      "list",
      (l) => l.flatMap((v, i) => (i ? [Math.abs(v - (l[i - 1] ?? 0)), v] : [v])),
      "After inserting, step on by two.",
    ),
    one(
      "critical",
      "Tops and Valleys",
      "medium",
      "A node is special when it's larger than both neighbours or smaller than both; the first and the last never are. Return the largest distance between two special nodes, or -1 if there are fewer than two.",
      "int",
      (l) => {
        const at = l.flatMap((v, i) => {
          const a = l[i - 1],
            b = l[i + 1];
          return a !== undefined && b !== undefined && ((v > a && v > b) || (v < a && v < b))
            ? [i]
            : [];
        });
        return at.length < 2 ? -1 : (at.at(-1) ?? 0) - (at[0] ?? 0);
      },
      "Only the first and the last special node matter.",
    ),
    one(
      "zero-sums",
      "Between the Zeros",
      "medium",
      "It begins and ends with 0. Replace each stretch between two zeros by one node with its sum, and drop the zeros. Return the first node.",
      "list",
      (l) => {
        const out: number[] = [];
        let s = 0;
        l.slice(1).forEach((v) => {
          if (v) s += v;
          else {
            out.push(s);
            s = 0;
          }
        });
        return out;
      },
      "Add until you meet a zero.",
      {
        say: "3 to 500 nodes; the first and the last are 0, and no two zeros stand side by side",
        small: (r) => [
          0,
          ...r.many(r.int(2, 3), () => [...r.many(r.int(1, 3), () => r.int(1, 9)), 0]).flat(),
        ],
        big: (r) => [
          0,
          ...r.many(120, () => [...r.many(r.int(1, 4), () => r.int(1, 9)), 0]).flat(),
        ],
        edges: [[0, 4, 0]],
      },
    ),
    one(
      "cancel",
      "What Adds Up to Zero Goes",
      "hard",
      "As long as some stretch of neighbours adds up to 0, remove the one that begins first; of several with that beginning, the longest. Return the first node of what's left, or an empty list.",
      "list",
      (l) => {
        let c = [...l];
        for (;;) {
          let cut: [number, number] | null = null;
          for (let i = 0; i < c.length && !cut; i += 1)
            for (let j = c.length; j > i; j -= 1)
              if (sum(c.slice(i, j)) === 0) {
                cut = [i, j];
                break;
              }
          if (!cut) return c;
          c = [...c.slice(0, cut[0]), ...c.slice(cut[1])];
        }
      },
      "The same running sum twice means that everything between can go. Keep the last node for each sum.",
      ints(-3, 3, { small: [5, 8], most: 60 }),
      3,
    ),
    one(
      "double",
      "Twice the Number",
      "medium",
      "Its values are the digits of a number, the highest first. Return the list of twice that number.",
      "list",
      (l) => digitsOf(2n * BigInt(l.join(""))),
      "Look one node ahead: a next digit of 5 or more carries 1 over.",
    ),
    one(
      "plus-one",
      "The Number Plus One",
      "medium",
      "Its values are the digits of a number, the highest first. Return the list of that number plus one.",
      "list",
      (l) => digitsOf(1n + BigInt(l.join(""))),
      "Find the last digit that isn't 9.",
      {
        ...near,
        small: (r) => [...r.many(r.int(1, 3), () => r.int(1, 9)), ...r.many(r.int(0, 3), () => 9)],
      },
    ),
    one(
      "components",
      "Rising Steps",
      "easy",
      "Return the length of the longest stretch of nodes whose values rise strictly.",
      "int",
      (l) => {
        let b = 0,
          r = 0;
        l.forEach((v, i) => {
          r = i && v > (l[i - 1] ?? 0) ? r + 1 : 1;
          b = Math.max(b, r);
        });
        return b;
      },
      "Compare each node with the one before.",
      near,
      1,
    ),
  ];
};
const digitsOf = (v: bigint) => [...v.toString()].map(Number);

/* ----------------------------------------------------------------------------------------- Two lists */

const two = (): Problem[] => {
  const s = ints(1, 40, { least: 0, small: [3, 6], sorted: true, most: 300 });
  const d: Gen<number[]> = {
    say: "1 to 200 digits; the last isn't 0 unless it's the only one",
    small: (r) => [...r.many(r.int(1, 3), () => r.int(0, 9)), r.int(1, 9)],
    big: (r) => [...r.many(199, () => r.int(0, 9)), r.int(1, 9)],
    edges: [[0], [9, 9]],
  };
  const f: Gen<number[]> = {
    ...d,
    say: "1 to 200 digits; the first isn't 0 unless it's the only one",
    small: (r) => [...d.small(r)].reverse(),
    big: (r) => [...d.big(r)].reverse(),
  };
  const any = ints(1, 12, { small: [3, 6], most: 300 });
  const mk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "list" | "int" | "bool",
    run: (a: number[], b: number[]) => JsonValue,
    hint: string,
    gen: Gen<number[]>,
    module: 1 | 2 | 3 = 3,
  ) =>
    problem<[number[], number[]]>({
      slug: `ll-pair-${id}`,
      title: name,
      level,
      module,
      tags: ["linked list", "two lists"],
      text: `\`a\` and \`b\` are the first nodes of two linked lists. ${text}`,
      name: "solve",
      params: [
        ["a", "list", gen],
        ["b", "list", gen],
      ],
      returns,
      solve: run,
      hints: ["One reference in each list.", hint, "One list ends before the other: what then?"],
      mistake: "Stopping as soon as the shorter list ends.",
      aim: "O(n + m)",
    });
  const val = (l: number[]) => BigInt(l.join(""));
  return [
    mk(
      "merge",
      "Merge Two Sorted Chains",
      "easy",
      "Both are sorted. Join them into one sorted list and return its first node.",
      "list",
      (a, b) => [...a, ...b].sort((x, y) => x - y),
      "A helper node in front, and always hang on the smaller one.",
      s,
    ),
    mk(
      "merge-down",
      "Merge, Largest First",
      "medium",
      "Both are sorted in ascending order. Join them into one list in **descending** order and return its first node.",
      "list",
      (a, b) => [...a, ...b].sort((x, y) => y - x),
      "Take the smaller one each time, but put it in **front** of the result.",
      s,
    ),
    mk(
      "union",
      "Merge Without Copies",
      "medium",
      "Both are sorted. Return a sorted list with every value once.",
      "list",
      (a, b) => [...new Set([...a, ...b])].sort((x, y) => x - y),
      "Skip a value that equals the last one in the result.",
      s,
    ),
    mk(
      "shared",
      "Values in Both",
      "medium",
      "Both are sorted. Return a sorted list of the values that stand in both, each once.",
      "list",
      (a, b) => [...new Set(a)].filter((v) => b.includes(v)),
      "Move on in the list with the smaller value.",
      s,
    ),
    mk(
      "add",
      "Add Two Numbers",
      "medium",
      "Each holds the digits of a number, the **lowest first**. Return their sum in the same form.",
      "list",
      (a, b) => digitsOf(val([...a].reverse()) + val([...b].reverse())).reverse(),
      "Digit plus digit plus carry. A last carry becomes a new node.",
      d,
    ),
    mk(
      "add-forward",
      "Add Two Numbers, Highest First",
      "medium",
      "Each holds the digits of a number, the **highest first**. Return their sum in the same form.",
      "list",
      (a, b) => digitsOf(val(a) + val(b)),
      "Reverse both, or use two stacks.",
      f,
    ),
    mk(
      "minus",
      "The Difference of Two Numbers",
      "hard",
      "Each holds the digits of a number, the highest first. Return the larger minus the smaller, in the same form.",
      "list",
      (a, b) => {
        const x = val(a),
          y = val(b);
        return digitsOf(x > y ? x - y : y - x);
      },
      "Find the larger one first: more digits, or the first digit that's larger. Then borrow.",
      f,
    ),
    mk(
      "compare",
      "Which Number Is Larger?",
      "easy",
      "Each holds the digits of a number, the highest first. Return 1 if `a` is larger, -1 if `b` is, and 0 if they're equal.",
      "int",
      (a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0),
      "With the same length the first difference decides. Remember it while you walk.",
      f,
    ),
    mk(
      "zip",
      "By Turns",
      "easy",
      "Take a node of `a`, then one of `b`, and so on. When one has ended, the rest of the other follows. Return the first node.",
      "list",
      (a, b) =>
        Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [
          ...a.slice(i, i + 1),
          ...b.slice(i, i + 1),
        ]).flat(),
      "Save both next nodes before you change anything.",
      any,
    ),
    mk(
      "equal",
      "Are They Equal?",
      "easy",
      "Return true if both hold the same values in the same order.",
      "bool",
      (a, b) => a.join() === b.join(),
      "Both must end at the same time.",
      {
        ...any,
        small: (r) =>
          r.pick([
            [1, 2, 3],
            [1, 2],
            [1, 2, 3],
            [3, 2, 1],
          ]),
        edges: [[1], [1, 1]],
      },
      1,
    ),
    mk(
      "minus-values",
      "In A but Not in B",
      "easy",
      "Return the list `a` without the values that stand in `b`.",
      "list",
      (a, b) => a.filter((v) => !b.includes(v)),
      "Put the values of b into a set.",
      any,
    ),
    mk(
      "append",
      "One Behind the Other",
      "easy",
      "Hang `b` behind the end of `a`. Return the first node.",
      "list",
      (a, b) => [...a, ...b],
      "`a` may be empty.",
      ints(1, 40, { least: 0, small: [3, 5], most: 300 }),
      1,
    ),
    mk(
      "contains",
      "One List Inside the Other",
      "medium",
      "Return true if the values of `b` stand in `a` as a stretch of neighbours.",
      "bool",
      (a, b) => `,${a.join()},`.includes(`,${b.join()},`),
      "Try every node of a as the beginning.",
      {
        ...any,
        small: (r) =>
          r.pick([
            [1, 2],
            [2, 1],
            [1, 2, 1, 1, 2, 3],
            [2, 2, 1, 2],
            [1, 1],
          ]),
        big: (r) => r.many(200, () => r.int(1, 2)),
        edges: [[1], [2]],
      },
    ),
    mk(
      "product",
      "Sum of Products",
      "easy",
      "Multiply the first values, the second values and so on, as long as both lists have a node, and return the sum of the products.",
      "int",
      (a, b) => sum(a.map((v, i) => v * (b[i] ?? 0))),
      "Walk both together.",
      any,
      1,
    ),
  ];
};

/* ------------------------------------------------------------------------------------- Between two places */

const between = (): Problem[] => {
  const g = ints(1, 60, { small: [6, 9], most: 500 });
  const mk = (
    id: string,
    name: string,
    level: Difficulty,
    text: string,
    returns: "list" | "int",
    run: (l: number[], a: number, b: number) => JsonValue,
    hint: string,
  ) =>
    problem<[number[], number, number]>({
      slug: `ll-range-${id}`,
      title: name,
      level,
      module: 3,
      tags: ["linked list"],
      text: `${HEAD} \`left\` and \`right\` are two places in it, counted from 1, and \`left\` isn't greater than \`right\`. ${text}`,
      name: "solve",
      params: [
        ["head", "list", g],
        ["left", "int", whole(1, 9, 500)],
        ["right", "int", whole(1, 9, 500)],
      ],
      returns,
      fit: ([l, a, b]) => {
        const p = [((a - 1) % l.length) + 1, ((b - 1) % l.length) + 1].sort((x, y) => x - y);
        return [l, p[0] ?? 1, p[1] ?? 1];
      },
      solve: run,
      hints: [
        "You need the node **before** place `left`.",
        hint,
        "A helper node before the head saves the case left = 1.",
      ],
      mistake: "Losing what comes after `right`.",
      aim: "O(n)",
    });
  return [
    mk(
      "reverse",
      "Reverse a Part",
      "medium",
      "Reverse the nodes from `left` to `right`, both included, and return the first node.",
      "list",
      (l, a, b) => [...l.slice(0, a - 1), ...l.slice(a - 1, b).reverse(), ...l.slice(b)],
      "Take the next node out and put it at the front of the part, again and again.",
    ),
    mk(
      "remove",
      "Remove a Part",
      "easy",
      "Remove the nodes from `left` to `right`, both included. Return the first node, or an empty list.",
      "list",
      (l, a, b) => [...l.slice(0, a - 1), ...l.slice(b)],
      "One arrow jumps over all of them.",
    ),
    mk(
      "keep",
      "Keep Only a Part",
      "easy",
      "Return only the nodes from `left` to `right`, both included.",
      "list",
      (l, a, b) => l.slice(a - 1, b),
      "The last one must point to nothing.",
    ),
    mk(
      "front",
      "A Part to the Front",
      "medium",
      "Move the nodes from `left` to `right` to the front, in their old order. Return the first node.",
      "list",
      (l, a, b) => [...l.slice(a - 1, b), ...l.slice(0, a - 1), ...l.slice(b)],
      "Three arrows change.",
    ),
    mk(
      "end",
      "A Part to the End",
      "medium",
      "Move the nodes from `left` to `right` to the end, in their old order. Return the first node.",
      "list",
      (l, a, b) => [...l.slice(0, a - 1), ...l.slice(b), ...l.slice(a - 1, b)],
      "If the part is already at the end, nothing changes.",
    ),
    mk(
      "swap",
      "Swap Two Nodes",
      "medium",
      "Swap the nodes at the places `left` and `right`. Return the first node.",
      "list",
      (l, a, b) => {
        const c = [...l];
        [c[a - 1], c[b - 1]] = [c[b - 1] ?? 0, c[a - 1] ?? 0];
        return c;
      },
      "Neighbours are the special case.",
    ),
    mk(
      "sum",
      "Sum of a Part",
      "easy",
      "Return the sum of the values from place `left` to place `right`.",
      "int",
      (l, a, b) => sum(l.slice(a - 1, b)),
      "Count the places while you walk.",
    ),
    mk(
      "max",
      "Largest in a Part",
      "easy",
      "Return the largest value from place `left` to place `right`.",
      "int",
      (l, a, b) => Math.max(...l.slice(a - 1, b)),
      "Begin the best with the first value of the part.",
    ),
    mk(
      "collapse",
      "A Part Becomes One Node",
      "medium",
      "Replace the nodes from `left` to `right` by a single node with their sum. Return the first node.",
      "list",
      (l, a, b) => [...l.slice(0, a - 1), sum(l.slice(a - 1, b)), ...l.slice(b)],
      "Add while you walk, then change one value and one arrow.",
    ),
    mk(
      "digit",
      "Digits of a Part",
      "medium",
      "Return the sum of all digits of the values from place `left` to place `right`.",
      "int",
      (l, a, b) => sum(l.slice(a - 1, b).flatMap(digits)),
      "A small function for the digit sum.",
    ),
  ];
};

export const LISTS: Family[] = [
  family("dsa_lists", "Nodes that follow a rule", byRule),
  family("dsa_lists", "Moves, one or two in a row", moves),
  family("dsa_lists", "Moves with a number", withNumber),
  family("dsa_lists", "Questions about one list", questions),
  family("dsa_lists", "Between two places", between),
  family("dsa_lists", "Two lists", two),
];
