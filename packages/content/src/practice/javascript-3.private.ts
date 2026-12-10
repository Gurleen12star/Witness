import type { JsonValue, TaskPrivate } from "@witness/shared";
import { fnSecretRows } from "./build.js";

/** Driver code shared between the starter and the reference solution of a driver-based problem. */
const CURRY_DRIVER = `
function add3(a, b, c) {
  return a + b + c;
}
function runCurry(groups) {
  let step = curry(add3);
  for (const group of groups) step = step(...group);
  return step;
}
`;
const PIPE_DRIVER = `
const STEPS = { inc: (x) => x + 1, double: (x) => x * 2, square: (x) => x * x, negate: (x) => -x };
function runPipe(names, x) {
  return pipe(...names.map((name) => STEPS[name]))(x);
}
`;
const MEMO_DRIVER = `
let runs = 0;
function slowSquare(n) {
  runs += 1;
  return n * n;
}
function memoRuns(keys) {
  runs = 0;
  const fast = memoize(slowSquare);
  const results = keys.map((key) => fast(key));
  return [results, runs];
}
`;
const ONCE_DRIVER = `
let calls = 0;
function counter() {
  calls += 1;
  return calls;
}
function onceResults(n) {
  calls = 0;
  const first = once(counter);
  return Array.from({ length: n }, () => first());
}
`;
const EMITTER_DRIVER = `
function emitterLog(ops) {
  const emitter = new EventEmitter();
  const log = [];
  const handlers = {};
  for (const [type, event, extra] of ops) {
    if (type === "emit") {
      emitter.emit(event, ...extra);
    } else {
      if (!handlers[extra]) handlers[extra] = (...args) => log.push(extra + ":" + args.join(","));
      emitter[type](event, handlers[extra]);
    }
  }
  return log;
}
`;
const LRU_DRIVER = `
function lruRun(capacity, ops) {
  const cache = new LRUCache(capacity);
  const out = [];
  for (const [type, key, value] of ops) {
    if (type === "put") cache.put(key, value);
    else out.push(cache.get(key));
  }
  return out;
}
`;
const MINSTACK_DRIVER = `
function minStackRun(ops) {
  const stack = new MinStack();
  const out = [];
  for (const [type, value] of ops) {
    if (type === "push") stack.push(value);
    else if (type === "pop") stack.pop();
    else out.push(type === "top" ? stack.top() : stack.min());
  }
  return out;
}
`;
const QUEUE_DRIVER = `
function queueRun(ops) {
  const queue = new Queue();
  const out = [];
  for (const [type, value] of ops) {
    if (type === "enqueue") queue.enqueue(value);
    else out.push(type === "dequeue" ? queue.dequeue() : queue.peek());
  }
  return out;
}
`;
const MAP_DRIVER = `
const MAPPERS = { double: (x) => x * 2, text: (x) => String(x), indexed: (x, i) => x + i };
function runMap(name, arr) {
  return myMap(arr, MAPPERS[name]);
}
`;
const FILTER_DRIVER = `
const FILTERS = {
  even: (x) => x % 2 === 0,
  longer: (s) => s.length > 3,
  atEvenSpot: (x, i) => i % 2 === 0,
};
function runFilter(name, arr) {
  return myFilter(arr, FILTERS[name]);
}
`;
const REDUCE_DRIVER = `
const REDUCERS = {
  sum: (total, x) => total + x,
  biggest: (best, x) => Math.max(best, x),
  join: (text, x) => text + x,
};
function runReduce(name, arr, initial) {
  return initial === null ? myReduce(arr, REDUCERS[name]) : myReduce(arr, REDUCERS[name], initial);
}
`;
const CLONE_DRIVER = `
function bump(x) {
  for (const key of Object.keys(x)) {
    if (typeof x[key] === "number") x[key] += 1;
    else if (x[key] && typeof x[key] === "object") bump(x[key]);
  }
}
function cloneIsolated(value) {
  const copy = deepClone(value);
  bump(copy);
  return [value, copy];
}
`;

const TREE = (v: number, l: JsonValue = null, r: JsonValue = null): JsonValue => ({
  val: v,
  left: l,
  right: r,
});
const list = (...v: number[]): JsonValue =>
  v.reduceRight<JsonValue>((next, val) => ({ val, next }), null);

export const jsPractice3Private: Record<string, TaskPrivate> = fnSecretRows({
  "debounce-fires": [
    [
      [[[], 100], []],
      [[[0, 50, 100, 150], 100], [250]],
      [
        [[0, 100], 100],
        [100, 200],
      ],
      [[[5], 10], [15]],
    ],
    "function debounceFires(calls, wait) {\n  const fired = [];\n  for (let i = 0; i < calls.length; i++) {\n    const next = calls[i + 1];\n    if (next === undefined || next - calls[i] >= wait) fired.push(calls[i] + wait);\n  }\n  return fired;\n}\n",
    "Running the function at the start of the burst instead of when it goes quiet",
  ],
  "throttle-fires": [
    [
      [[[], 10], []],
      [
        [[0, 10, 20, 30], 10],
        [0, 10, 20, 30],
      ],
      [
        [[0, 99, 100, 101, 250], 100],
        [0, 100, 250],
      ],
    ],
    "function throttleFires(calls, wait) {\n  const fired = [];\n  let last = null;\n  for (const time of calls) {\n    if (last === null || time - last >= wait) {\n      fired.push(time);\n      last = time;\n    }\n  }\n  return fired;\n}\n",
    "Measuring from the last call instead of from the last run",
  ],
  "curry-add": [
    [
      [[[[1], [2, 3]]], 6],
      [[[[1, 2, 3]]], 6],
      [[[[1], [2], [3]]], 6],
      [[[[0], [0], [5]]], 5],
    ],
    "function curry(fn) {\n  return function collect(...args) {\n    if (args.length >= fn.length) return fn(...args);\n    return (...more) => collect(...args, ...more);\n  };\n}\n" +
      CURRY_DRIVER,
    "Only handling one argument per call",
    "runCurry",
  ],
  "pipe-fns": [
    [
      [[[], 5], 5],
      [[["square", "negate", "inc"], 3], -8],
      [[["negate"], 0], 0],
    ],
    "function pipe(...fns) {\n  return (x) => fns.reduce((value, fn) => fn(value), x);\n}\n" +
      PIPE_DRIVER,
    "Applying the functions right to left",
    "runPipe",
  ],
  "memoize-fn": [
    [
      [[[0, 0, 0]], [[0, 0, 0], 1]],
      [[[1, 2, 3, 1, 2, 3]], [[1, 4, 9, 1, 4, 9], 3]],
      [[[5]], [[25], 1]],
    ],
    "function memoize(fn) {\n  const cache = new Map();\n  return (arg) => {\n    if (!cache.has(arg)) cache.set(arg, fn(arg));\n    return cache.get(arg);\n  };\n}\n" +
      MEMO_DRIVER,
    "Checking if (cache[arg]), which re-runs fn when the answer is 0",
    "memoRuns",
  ],
  "once-fn": [
    [
      [[1], [1]],
      [[5], [1, 1, 1, 1, 1]],
    ],
    "function once(fn) {\n  let done = false;\n  let answer;\n  return (...args) => {\n    if (!done) {\n      done = true;\n      answer = fn(...args);\n    }\n    return answer;\n  };\n}\n" +
      ONCE_DRIVER,
    "Running fn again each time but ignoring the answer",
    "onceResults",
  ],
  "event-emitter": [
    [
      [[[["emit", "none", [1]]]], []],
      [
        [
          [
            ["on", "a", "A"],
            ["on", "b", "B"],
            ["emit", "a", [1]],
            ["emit", "b", [2]],
          ],
        ],
        ["A:1", "B:2"],
      ],
      [
        [
          [
            ["on", "a", "A"],
            ["on", "a", "B"],
            ["off", "a", "A"],
            ["emit", "a", [9, 8]],
          ],
        ],
        ["B:9,8"],
      ],
      [
        [
          [
            ["off", "a", "A"],
            ["emit", "a", []],
          ],
        ],
        [],
      ],
    ],
    "class EventEmitter {\n  constructor() {\n    this.listeners = {};\n  }\n  on(event, fn) {\n    (this.listeners[event] ||= []).push(fn);\n  }\n  off(event, fn) {\n    this.listeners[event] = (this.listeners[event] || []).filter((item) => item !== fn);\n  }\n  emit(event, ...args) {\n    for (const fn of [...(this.listeners[event] || [])]) fn(...args);\n  }\n}\n" +
      EMITTER_DRIVER,
    "Sharing one list of listeners between all events",
    "emitterLog",
  ],
  "lru-cache": [
    [
      [
        [
          2,
          [
            ["put", 1, 1],
            ["put", 2, 2],
            ["get", 1],
            ["put", 3, 3],
            ["get", 2],
            ["get", 1],
            ["get", 3],
          ],
        ],
        [1, -1, 1, 3],
      ],
      [
        [
          2,
          [
            ["put", 1, 1],
            ["put", 2, 2],
            ["put", 1, 10],
            ["put", 3, 3],
            ["get", 1],
            ["get", 2],
          ],
        ],
        [10, -1],
      ],
      [
        [
          1,
          [
            ["put", 1, 1],
            ["put", 2, 2],
            ["get", 1],
            ["get", 2],
          ],
        ],
        [-1, 2],
      ],
    ],
    "class LRUCache {\n  constructor(capacity) {\n    this.capacity = capacity;\n    this.map = new Map();\n  }\n  get(key) {\n    if (!this.map.has(key)) return -1;\n    const value = this.map.get(key);\n    this.map.delete(key);\n    this.map.set(key, value);\n    return value;\n  }\n  put(key, value) {\n    this.map.delete(key);\n    this.map.set(key, value);\n    if (this.map.size > this.capacity) this.map.delete(this.map.keys().next().value);\n  }\n}\n" +
      LRU_DRIVER,
    "Not counting get as a use",
    "lruRun",
  ],
  "min-stack": [
    [
      [[[["push", 3], ["push", 3], ["pop"], ["min"]]], [3]],
      [[[["push", -1], ["push", 4], ["min"], ["top"]]], [-1, 4]],
    ],
    "class MinStack {\n  constructor() {\n    this.items = [];\n    this.mins = [];\n  }\n  push(n) {\n    this.items.push(n);\n    this.mins.push(this.mins.length ? Math.min(n, this.mins.at(-1)) : n);\n  }\n  pop() {\n    this.mins.pop();\n    return this.items.pop();\n  }\n  top() {\n    return this.items.at(-1);\n  }\n  min() {\n    return this.mins.at(-1);\n  }\n}\n" +
      MINSTACK_DRIVER,
    "Keeping one minimum, which is wrong after the smallest is popped",
    "minStackRun",
  ],
  "queue-two-stacks": [
    [
      [[[["peek"], ["enqueue", 4], ["peek"]]], [-1, 4]],
      [
        [
          [
            ["enqueue", 1],
            ["enqueue", 2],
            ["dequeue"],
            ["enqueue", 3],
            ["dequeue"],
            ["dequeue"],
            ["dequeue"],
          ],
        ],
        [1, 2, 3, -1],
      ],
    ],
    "class Queue {\n  constructor() {\n    this.inbox = [];\n    this.outbox = [];\n  }\n  enqueue(x) {\n    this.inbox.push(x);\n  }\n  move() {\n    if (this.outbox.length === 0) while (this.inbox.length) this.outbox.push(this.inbox.pop());\n  }\n  dequeue() {\n    this.move();\n    return this.outbox.length ? this.outbox.pop() : -1;\n  }\n  peek() {\n    this.move();\n    return this.outbox.length ? this.outbox.at(-1) : -1;\n  }\n}\n" +
      QUEUE_DRIVER,
    "Moving the inbox over on every dequeue, which scrambles the order",
    "queueRun",
  ],
  "my-map": [
    [
      [
        ["text", [1, 2]],
        ["1", "2"],
      ],
      [["double", []], []],
      [
        ["indexed", [0, 0, 0]],
        [0, 1, 2],
      ],
    ],
    "function myMap(arr, fn) {\n  const out = [];\n  for (let i = 0; i < arr.length; i++) out.push(fn(arr[i], i));\n  return out;\n}\n" +
      MAP_DRIVER,
    "Changing the original array instead of building a new one",
    "runMap",
  ],
  "my-filter": [
    [
      [
        ["longer", ["hi", "hello", "yes", "okay"]],
        ["hello", "okay"],
      ],
      [["even", []], []],
      [
        ["atEvenSpot", [1, 2, 3, 4, 5]],
        [1, 3, 5],
      ],
    ],
    "function myFilter(arr, fn) {\n  const out = [];\n  for (let i = 0; i < arr.length; i++) if (fn(arr[i], i)) out.push(arr[i]);\n  return out;\n}\n" +
      FILTER_DRIVER,
    "Not passing the index to fn",
    "runFilter",
  ],
  "my-reduce": [
    [
      [["biggest", [3, 9, 2], null], 9],
      [["sum", [], 7], 7],
      [["join", ["a", "b", "c"], null], "abc"],
      [["sum", [5], null], 5],
    ],
    "function myReduce(arr, fn, initial) {\n  let total = initial;\n  let start = 0;\n  if (arguments.length < 3) {\n    total = arr[0];\n    start = 1;\n  }\n  for (let i = start; i < arr.length; i++) total = fn(total, arr[i], i);\n  return total;\n}\n" +
      REDUCE_DRIVER,
    "Starting at the first item even when initial is given, which counts it twice",
    "runReduce",
  ],
  "deep-clone": [
    [
      [
        [{ list: [{ n: 1 }, { n: 2 }], flag: true, name: "x", none: null }],
        [
          { list: [{ n: 1 }, { n: 2 }], flag: true, name: "x", none: null },
          { list: [{ n: 2 }, { n: 3 }], flag: true, name: "x", none: null },
        ],
      ],
      [[[]], [[], []]],
    ],
    'function deepClone(value) {\n  if (value === null || typeof value !== "object") return value;\n  if (Array.isArray(value)) return value.map(deepClone);\n  const copy = {};\n  for (const key of Object.keys(value)) copy[key] = deepClone(value[key]);\n  return copy;\n}\n' +
      CLONE_DRIVER,
    "Copying only the top level, so nested arrays are shared",
    "cloneIsolated",
  ],
  "flatten-object": [
    [
      [[{}], {}],
      [[{ a: { b: { c: { d: 1 } } } }], { "a.b.c.d": 1 }],
      [[{ k: null, n: { arr: [{ x: 1 }] } }], { k: null, "n.arr": [{ x: 1 }] }],
    ],
    'function flattenObject(obj, prefix = "", out = {}) {\n  for (const key of Object.keys(obj)) {\n    const path = prefix ? prefix + "." + key : key;\n    const value = obj[key];\n    if (value && typeof value === "object" && !Array.isArray(value)) flattenObject(value, path, out);\n    else out[path] = value;\n  }\n  return out;\n}\n',
    "Opening up arrays too",
  ],
  "flat-to-tree": [
    [
      [
        [
          [
            { id: 2, parent: 1 },
            { id: 1, parent: null },
          ],
        ],
        [{ id: 1, children: [{ id: 2, children: [] }] }],
      ],
      [[[]], []],
      [
        [
          [
            { id: 1, parent: null },
            { id: 2, parent: 3 },
            { id: 3, parent: null },
            { id: 4, parent: 3 },
          ],
        ],
        [
          { id: 1, children: [] },
          {
            id: 3,
            children: [
              { id: 2, children: [] },
              { id: 4, children: [] },
            ],
          },
        ],
      ],
    ],
    "function buildTree(items) {\n  const nodes = new Map(items.map((item) => [item.id, { id: item.id, children: [] }]));\n  const roots = [];\n  for (const item of items) {\n    const node = nodes.get(item.id);\n    if (item.parent === null) roots.push(node);\n    else nodes.get(item.parent).children.push(node);\n  }\n  return roots;\n}\n",
    "Assuming a parent always comes before its children",
  ],
  "deep-equal": [
    [
      [[{ a: { b: [1, { c: 2 }] } }, { a: { b: [1, { c: 2 }] } }], true],
      [[{ a: 1 }, { a: 1, b: 2 }], false],
      [[null, null], true],
      [[null, {}], false],
      [
        [
          [1, [2, 3]],
          [1, [2, 4]],
        ],
        false,
      ],
      [[[], {}], false],
    ],
    'function deepEqual(a, b) {\n  if (a === b) return true;\n  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;\n  if (Array.isArray(a) !== Array.isArray(b)) return false;\n  const keysA = Object.keys(a);\n  if (keysA.length !== Object.keys(b).length) return false;\n  return keysA.every((key) => key in b && deepEqual(a[key], b[key]));\n}\n',
    "Comparing objects with === or JSON.stringify, which depends on key order",
  ],
  "event-loop-order": [
    [
      [
        [
          [
            ["micro", "a"],
            ["micro", "b"],
            ["sync", "c"],
          ],
        ],
        ["c", "a", "b"],
      ],
      [[[]], []],
      [
        [
          [
            ["macro", "t1"],
            ["macro", "t2"],
            ["sync", "s"],
            ["micro", "m"],
          ],
        ],
        ["s", "m", "t1", "t2"],
      ],
    ],
    'function eventLoopOrder(tasks) {\n  const names = (kind) => tasks.filter(([k]) => k === kind).map(([, name]) => name);\n  return [...names("sync"), ...names("micro"), ...names("macro")];\n}\n',
    "Running timers before promise callbacks",
  ],
  "retry-attempts": [
    [
      [[[true], 3], 1],
      [[[false, true], 1], -1],
      [[[false], 3], -1],
      [[[false, false, false, true], 4], 4],
    ],
    "function attemptsNeeded(outcomes, max) {\n  for (let attempt = 1; attempt <= max; attempt++) if (outcomes[attempt - 1] === true) return attempt;\n  return -1;\n}\n",
    "Counting attempts past max",
  ],
  "promise-all-model": [
    [
      [[[]], { status: "fulfilled", value: [] }],
      [[["err:a", "ok:1"]], { status: "rejected", reason: "a" }],
      [[["ok:a:b"]], { status: "fulfilled", value: ["a:b"] }],
    ],
    'function allResult(outcomes) {\n  const part = (text) => text.slice(text.indexOf(":") + 1);\n  const failed = outcomes.find((text) => text.startsWith("err:"));\n  if (failed !== undefined) return { status: "rejected", reason: part(failed) };\n  return { status: "fulfilled", value: outcomes.map(part) };\n}\n',
    "Using split(':'), which breaks values that contain a colon",
  ],
  "longest-unique-substring": [
    [
      [["pwwkew"], 3],
      [[""], 0],
      [["abba"], 2],
      [["dvdf"], 3],
    ],
    "function longestUnique(s) {\n  const seen = new Map();\n  let start = 0;\n  let best = 0;\n  for (let end = 0; end < s.length; end++) {\n    if (seen.has(s[end]) && seen.get(s[end]) >= start) start = seen.get(s[end]) + 1;\n    seen.set(s[end], end);\n    best = Math.max(best, end - start + 1);\n  }\n  return best;\n}\n",
    "Moving the window start backwards when an old repeat shows up (try abba)",
  ],
  "max-water": [
    [
      [[[4, 3, 2, 1, 4]], 16],
      [[[1, 2, 1]], 2],
      [[[0, 0]], 0],
    ],
    "function maxWater(heights) {\n  let left = 0;\n  let right = heights.length - 1;\n  let best = 0;\n  while (left < right) {\n    best = Math.max(best, (right - left) * Math.min(heights[left], heights[right]));\n    if (heights[left] < heights[right]) left++;\n    else right--;\n  }\n  return best;\n}\n",
    "Trying every pair, which is correct but far too slow for big lists",
  ],
  "merge-intervals": [
    [
      [
        [
          [
            [8, 10],
            [1, 3],
            [2, 4],
          ],
        ],
        [
          [1, 4],
          [8, 10],
        ],
      ],
      [
        [
          [
            [1, 10],
            [2, 3],
          ],
        ],
        [[1, 10]],
      ],
      [[[]], []],
    ],
    "function mergeIntervals(ranges) {\n  const sorted = ranges.map((r) => [...r]).sort((a, b) => a[0] - b[0]);\n  const out = [];\n  for (const range of sorted) {\n    const last = out.at(-1);\n    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);\n    else out.push(range);\n  }\n  return out;\n}\n",
    "Not sorting first, or letting a short range shrink the end",
  ],
  "product-except-self": [
    [
      [[[0, 0, 3]], [0, 0, 0]],
      [[[5]], [1]],
      [[[-1, 2, -3]], [-6, 3, -2]],
    ],
    "function productExceptSelf(nums) {\n  const out = new Array(nums.length).fill(1);\n  let left = 1;\n  for (let i = 0; i < nums.length; i++) {\n    out[i] = left;\n    left *= nums[i];\n  }\n  let right = 1;\n  for (let i = nums.length - 1; i >= 0; i--) {\n    out[i] *= right;\n    right *= nums[i];\n  }\n  return out;\n}\n",
    "Dividing the total by each number, which fails on zeros",
  ],
  "top-k-frequent": [
    [
      [
        [[7, 7, 8, 8, 9], 2],
        [7, 8],
      ],
      [[[1], 1], [1]],
      [
        [[3, 3, 3, 1, 1, 2], 3],
        [3, 1, 2],
      ],
    ],
    "function topK(nums, k) {\n  const counts = new Map();\n  for (const n of nums) counts.set(n, (counts.get(n) || 0) + 1);\n  return [...counts.entries()]\n    .sort((a, b) => b[1] - a[1] || a[0] - b[0])\n    .slice(0, k)\n    .map(([n]) => n);\n}\n",
    "Sorting the numbers as text, so 10 comes before 9",
  ],
  "majority-element": [
    [
      [[[1]], 1],
      [[[6, 5, 5]], 5],
      [[[9, 9, 9, 1, 2]], 9],
    ],
    "function majority(nums) {\n  let candidate = null;\n  let count = 0;\n  for (const n of nums) {\n    if (count === 0) candidate = n;\n    count += n === candidate ? 1 : -1;\n  }\n  return candidate;\n}\n",
    "Returning the most common number without checking it is above half",
  ],
  "rotate-matrix": [
    [
      [[[[1]]], [[1]]],
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
        ],
        [
          [3, 1],
          [4, 2],
        ],
      ],
      [
        [
          [
            [1, 2, 3, 4],
            [5, 6, 7, 8],
            [9, 10, 11, 12],
            [13, 14, 15, 16],
          ],
        ],
        [
          [13, 9, 5, 1],
          [14, 10, 6, 2],
          [15, 11, 7, 3],
          [16, 12, 8, 4],
        ],
      ],
    ],
    "function rotateMatrix(grid) {\n  const n = grid.length;\n  return grid.map((_, r) => grid.map((__, c) => grid[n - 1 - c][r]));\n}\n",
    "Turning it anticlockwise",
  ],
  "spiral-order": [
    [
      [[[[1]]], [1]],
      [[[[1, 2, 3, 4]]], [1, 2, 3, 4]],
      [[[[1], [2], [3]]], [1, 2, 3]],
      [
        [
          [
            [1, 2, 3, 4],
            [5, 6, 7, 8],
            [9, 10, 11, 12],
          ],
        ],
        [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7],
      ],
    ],
    "function spiral(grid) {\n  const out = [];\n  let top = 0;\n  let bottom = grid.length - 1;\n  let left = 0;\n  let right = grid[0].length - 1;\n  while (top <= bottom && left <= right) {\n    for (let c = left; c <= right; c++) out.push(grid[top][c]);\n    top++;\n    for (let r = top; r <= bottom; r++) out.push(grid[r][right]);\n    right--;\n    if (top <= bottom) for (let c = right; c >= left; c--) out.push(grid[bottom][c]);\n    bottom--;\n    if (left <= right) for (let r = bottom; r >= top; r--) out.push(grid[r][left]);\n    left++;\n  }\n  return out;\n}\n",
    "Reading a row or column twice when one is left over",
  ],
  "all-subsets": [
    [
      [[[]], [[]]],
      [[[5]], [[], [5]]],
      [
        [[1, 2, 3, 4]],
        [
          [],
          [1],
          [1, 2],
          [1, 2, 3],
          [1, 2, 3, 4],
          [1, 2, 4],
          [1, 3],
          [1, 3, 4],
          [1, 4],
          [2],
          [2, 3],
          [2, 3, 4],
          [2, 4],
          [3],
          [3, 4],
          [4],
        ],
      ],
    ],
    "function subsets(nums) {\n  const out = [];\n  function go(start, current) {\n    out.push([...current]);\n    for (let i = start; i < nums.length; i++) {\n      current.push(nums[i]);\n      go(i + 1, current);\n      current.pop();\n    }\n  }\n  go(0, []);\n  return out;\n}\n",
    "Saving the same array each time instead of a copy",
  ],
  "all-orders": [
    [
      [[[1]], [[1]]],
      [
        [[1, 2, 3, 4]],
        [
          [1, 2, 3, 4],
          [1, 2, 4, 3],
          [1, 3, 2, 4],
          [1, 3, 4, 2],
          [1, 4, 2, 3],
          [1, 4, 3, 2],
          [2, 1, 3, 4],
          [2, 1, 4, 3],
          [2, 3, 1, 4],
          [2, 3, 4, 1],
          [2, 4, 1, 3],
          [2, 4, 3, 1],
          [3, 1, 2, 4],
          [3, 1, 4, 2],
          [3, 2, 1, 4],
          [3, 2, 4, 1],
          [3, 4, 1, 2],
          [3, 4, 2, 1],
          [4, 1, 2, 3],
          [4, 1, 3, 2],
          [4, 2, 1, 3],
          [4, 2, 3, 1],
          [4, 3, 1, 2],
          [4, 3, 2, 1],
        ],
      ],
    ],
    "function permutations(nums) {\n  const out = [];\n  const used = new Array(nums.length).fill(false);\n  const current = [];\n  function go() {\n    if (current.length === nums.length) {\n      out.push([...current]);\n      return;\n    }\n    for (let i = 0; i < nums.length; i++) {\n      if (used[i]) continue;\n      used[i] = true;\n      current.push(nums[i]);\n      go();\n      current.pop();\n      used[i] = false;\n    }\n  }\n  go();\n  return out;\n}\n",
    "Using a number twice in one ordering",
  ],
  "coin-change": [
    [
      [[[1], 0], 0],
      [[[5, 2], 3], -1],
      [[[1, 5, 10, 25], 63], 6],
      [[[3, 7], 14], 2],
    ],
    "function coinChange(coins, amount) {\n  const best = new Array(amount + 1).fill(Infinity);\n  best[0] = 0;\n  for (let a = 1; a <= amount; a++)\n    for (const coin of coins) if (coin <= a) best[a] = Math.min(best[a], best[a - coin] + 1);\n  return best[amount] === Infinity ? -1 : best[amount];\n}\n",
    "Taking the biggest coin first (greedy), which fails for some coin sets",
  ],
  "longest-increasing": [
    [
      [[[0, 1, 0, 3, 2, 3]], 4],
      [[[]], 0],
      [[[5, 4, 3, 2, 1]], 1],
      [[[1, 3, 6, 7, 9, 4, 10, 5, 6]], 6],
    ],
    "function lis(nums) {\n  const best = new Array(nums.length).fill(1);\n  let longest = 0;\n  for (let i = 0; i < nums.length; i++) {\n    for (let j = 0; j < i; j++) if (nums[j] < nums[i]) best[i] = Math.max(best[i], best[j] + 1);\n    longest = Math.max(longest, best[i]);\n  }\n  return longest;\n}\n",
    "Allowing equal numbers to count as increasing",
  ],
  "house-robber": [
    [
      [[[]], 0],
      [[[5]], 5],
      [[[2, 1, 1, 2]], 4],
      [[[10, 1, 1, 10, 1]], 20],
    ],
    "function rob(money) {\n  let skip = 0;\n  let take = 0;\n  for (const m of money) {\n    const next = Math.max(take, skip + m);\n    skip = take;\n    take = next;\n  }\n  return take;\n}\n",
    "Adding up every other house, which misses 2, 1, 1, 2",
  ],
  "reverse-words": [
    [
      [["a  b   c"], "c b a"],
      [[""], ""],
      [["  hello world  "], "world hello"],
    ],
    'function reverseWords(s) {\n  return s.split(" ").filter(Boolean).reverse().join(" ");\n}\n',
    "Reversing the letters too",
  ],
  "is-subsequence": [
    [
      [["", "abc"], true],
      [["abc", ""], false],
      [["axc", "ahbgdc"], false],
      [["abc", "ahbgdc"], true],
    ],
    "function isSubsequence(a, b) {\n  let i = 0;\n  for (const letter of b) if (i < a.length && letter === a[i]) i++;\n  return i === a.length;\n}\n",
    "Treating it as 'a is inside b' as one block of text",
  ],
  "count-primes": [
    [
      [[0], 0],
      [[3], 1],
      [[20], 8],
      [[100], 25],
    ],
    "function countPrimes(n) {\n  if (n < 3) return 0;\n  const composite = new Array(n).fill(false);\n  let count = 0;\n  for (let p = 2; p < n; p++) {\n    if (composite[p]) continue;\n    count++;\n    for (let m = p * p; m < n; m += p) composite[m] = true;\n  }\n  return count;\n}\n",
    "Counting n itself, though it must be smaller than n",
  ],
  "pascal-row": [
    [
      [[1], [1, 1]],
      [[2], [1, 2, 1]],
      [[5], [1, 5, 10, 10, 5, 1]],
    ],
    "function pascalRow(n) {\n  let row = [1];\n  for (let i = 0; i < n; i++) {\n    const next = [1];\n    for (let j = 1; j < row.length; j++) next.push(row[j - 1] + row[j]);\n    next.push(1);\n    row = next;\n  }\n  return row;\n}\n",
    "Returning row n+1 because the rows are counted from 1",
  ],
  "to-binary": [
    [
      [[1], "1"],
      [[2], "10"],
      [[255], "11111111"],
      [[1024], "10000000000"],
    ],
    'function toBinary(n) {\n  if (n === 0) return "0";\n  let text = "";\n  while (n > 0) {\n    text = (n % 2) + text;\n    n = Math.floor(n / 2);\n  }\n  return text;\n}\n',
    "Building the digits in the wrong order",
  ],
  lcm: [
    [
      [[6, 8], 24],
      [[7, 7], 7],
      [[1, 9], 9],
      [[12, 18], 36],
    ],
    "function lcm(a, b) {\n  let x = a;\n  let y = b;\n  while (y) [x, y] = [y, x % y];\n  return (a / x) * b;\n}\n",
    "Multiplying the two numbers, which is only right when they share no factor",
  ],
  "strong-number": [
    [
      [[1], true],
      [[2], true],
      [[40585], true],
      [[100], false],
    ],
    'function isStrong(n) {\n  const fact = (d) => (d <= 1 ? 1 : d * fact(d - 1));\n  return String(n).split("").reduce((sum, digit) => sum + fact(Number(digit)), 0) === n;\n}\n',
    "Treating 0! as 0 instead of 1",
  ],
  pyramid: [
    [
      [[2], [" *", "***"]],
      [[4], ["   *", "  ***", " *****", "*******"]],
      [[0], []],
    ],
    'function pyramid(n) {\n  const lines = [];\n  for (let i = 1; i <= n; i++) lines.push(" ".repeat(n - i) + "*".repeat(2 * i - 1));\n  return lines;\n}\n',
    "Leaving out the spaces on the left",
  ],
  "string-rotation": [
    [
      [["abc", "bca"], true],
      [["abc", "abcd"], false],
      [["aa", "aa"], true],
      [["", ""], true],
    ],
    "function isRotation(a, b) {\n  return a.length === b.length && (a + a).includes(b);\n}\n",
    "Forgetting to check the lengths first (ab and abab)",
  ],
  "trapping-water": [
    [
      [[[]], 0],
      [[[1, 2, 3]], 0],
      [[[4, 2, 0, 3, 2, 5]], 9],
      [[[2, 0, 2]], 2],
    ],
    "function trapped(heights) {\n  let left = 0;\n  let right = heights.length - 1;\n  let leftMax = 0;\n  let rightMax = 0;\n  let water = 0;\n  while (left < right) {\n    if (heights[left] < heights[right]) {\n      leftMax = Math.max(leftMax, heights[left]);\n      water += leftMax - heights[left];\n      left++;\n    } else {\n      rightMax = Math.max(rightMax, heights[right]);\n      water += rightMax - heights[right];\n      right--;\n    }\n  }\n  return water;\n}\n",
    "Using only the tallest wall overall instead of the tallest on each side",
  ],
  "next-greater": [
    [
      [[[]], []],
      [[[1, 2, 3, 4]], [2, 3, 4, -1]],
      [[[4, 5, 2, 25]], [5, 25, 25, -1]],
      [[[3, 3]], [-1, -1]],
    ],
    "function nextGreater(nums) {\n  const out = new Array(nums.length).fill(-1);\n  const waiting = [];\n  for (let i = 0; i < nums.length; i++) {\n    while (waiting.length && nums[waiting.at(-1)] < nums[i]) out[waiting.pop()] = nums[i];\n    waiting.push(i);\n  }\n  return out;\n}\n",
    "Treating an equal number as bigger",
  ],
  "warmer-days": [
    [
      [[[]], []],
      [[[1, 2, 3, 4]], [1, 1, 1, 0]],
      [[[50, 40, 45, 60]], [3, 1, 1, 0]],
      [[[5, 5]], [0, 0]],
    ],
    "function warmerDays(temps) {\n  const out = new Array(temps.length).fill(0);\n  const waiting = [];\n  for (let i = 0; i < temps.length; i++) {\n    while (waiting.length && temps[waiting.at(-1)] < temps[i]) {\n      const day = waiting.pop();\n      out[day] = i - day;\n    }\n    waiting.push(i);\n  }\n  return out;\n}\n",
    "Counting days to the next warmer day by looking only at the following day",
  ],
  "count-islands": [
    [
      [[[]], 0],
      [
        [
          [
            [1, 0, 1],
            [0, 1, 0],
            [1, 0, 1],
          ],
        ],
        5,
      ],
      [
        [
          [
            [1, 1, 1],
            [1, 0, 1],
            [1, 1, 1],
          ],
        ],
        1,
      ],
    ],
    "function islands(grid) {\n  const g = grid.map((row) => [...row]);\n  let count = 0;\n  const sink = (r, c) => {\n    if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] !== 1) return;\n    g[r][c] = 0;\n    sink(r + 1, c);\n    sink(r - 1, c);\n    sink(r, c + 1);\n    sink(r, c - 1);\n  };\n  for (let r = 0; r < g.length; r++)\n    for (let c = 0; c < g[0].length; c++)\n      if (g[r][c] === 1) {\n        count++;\n        sink(r, c);\n      }\n  return count;\n}\n",
    "Counting diagonal neighbours as joined",
  ],
  "word-break": [
    [
      [["applepenapple", ["apple", "pen"]], true],
      [["a", ["b"]], false],
      [["aaaa", ["a", "aa"]], true],
      [["", ["a"]], true],
    ],
    "function wordBreak(s, words) {\n  const set = new Set(words);\n  const ok = new Array(s.length + 1).fill(false);\n  ok[0] = true;\n  for (let i = 1; i <= s.length; i++)\n    for (let j = 0; j < i; j++)\n      if (ok[j] && set.has(s.slice(j, i))) {\n        ok[i] = true;\n        break;\n      }\n  return ok[s.length];\n}\n",
    "Cutting greedily at the first word that fits",
  ],
  "grid-paths": [
    [
      [[1, 1], 1],
      [[2, 2], 2],
      [[3, 7], 28],
      [[5, 5], 70],
    ],
    "function gridPaths(rows, cols) {\n  const ways = Array.from({ length: rows }, () => new Array(cols).fill(1));\n  for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) ways[r][c] = ways[r - 1][c] + ways[r][c - 1];\n  return ways[rows - 1][cols - 1];\n}\n",
    "Mixing up rows and columns",
  ],
  "level-order": [
    [
      [[TREE(1)], [[1]]],
      [[TREE(1, TREE(2, TREE(4)), TREE(3))], [[1], [2, 3], [4]]],
      [[TREE(1, null, TREE(2, null, TREE(3)))], [[1], [2], [3]]],
    ],
    "function levelOrder(root) {\n  if (!root) return [];\n  const levels = [];\n  let level = [root];\n  while (level.length) {\n    levels.push(level.map((node) => node.val));\n    level = level.flatMap((node) => [node.left, node.right]).filter(Boolean);\n  }\n  return levels;\n}\n",
    "Reading the tree depth-first, which mixes the levels",
  ],
  "reverse-list": [
    [
      [[list(1)], list(1)],
      [[list(1, 2, 3, 4, 5)], list(5, 4, 3, 2, 1)],
    ],
    "function reverseList(head) {\n  let previous = null;\n  let current = head;\n  while (current) {\n    const next = current.next;\n    current.next = previous;\n    previous = current;\n    current = next;\n  }\n  return previous;\n}\n",
    "Overwriting next before saving it, which loses the rest of the list",
  ],
  "middle-node": [
    [
      [[list(7)], 7],
      [[list(1, 2, 3, 4)], 3],
      [[list(1, 2, 3, 4, 5)], 3],
    ],
    "function middleValue(head) {\n  let slow = head;\n  let fast = head;\n  while (fast && fast.next) {\n    slow = slow.next;\n    fast = fast.next.next;\n  }\n  return slow.val;\n}\n",
    "Returning the first middle when there are two",
  ],
  "edit-distance": [
    [
      [["", "abc"], 3],
      [["intention", "execution"], 5],
      [["kitten", "sitting"], 3],
      [["a", ""], 1],
    ],
    "function editDistance(a, b) {\n  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);\n  for (let j = 0; j <= b.length; j++) d[0][j] = j;\n  for (let i = 1; i <= a.length; i++)\n    for (let j = 1; j <= b.length; j++)\n      d[i][j] =\n        a[i - 1] === b[j - 1]\n          ? d[i - 1][j - 1]\n          : 1 + Math.min(d[i - 1][j], d[i][j - 1], d[i - 1][j - 1]);\n  return d[a.length][b.length];\n}\n",
    "Counting a replace as two edits",
  ],
  "list-duplicates": [
    [
      [[[]], []],
      [[[1, 1, 1, 1]], [1]],
      [[[9, 3, 9, 3, 5]], [3, 9]],
    ],
    "function duplicates(nums) {\n  const seen = new Set();\n  const repeated = new Set();\n  for (const n of nums) (seen.has(n) ? repeated : seen).add(n);\n  return [...repeated].sort((a, b) => a - b);\n}\n",
    "Listing a number every time it repeats instead of once",
  ],
});
