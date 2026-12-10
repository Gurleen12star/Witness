import type { Task } from "@witness/shared";
import { fnRows } from "./build.js";

/*
 * JavaScript practice, third set: the questions interviews and campus tests keep coming back to.
 * Where a question is really "write a function that takes a function" (debounce, curry, a cache),
 * the starter holds a small driver that feeds your code plain data, so it can be graded.
 */

const CURRY = `function add3(a, b, c) {
  return a + b + c;
}

// Write curry(fn): it returns a function that keeps collecting arguments
// until it has as many as fn needs, then calls fn.
function curry(fn) {
  // Your code here
}

function runCurry(groups) {
  let step = curry(add3);
  for (const group of groups) step = step(...group);
  return step;
}
`;

const PIPE = `const STEPS = {
  inc: (x) => x + 1,
  double: (x) => x * 2,
  square: (x) => x * x,
  negate: (x) => -x,
};

// Write pipe(...fns): it returns a function that passes x through each fn, left to right.
function pipe(...fns) {
  // Your code here
}

function runPipe(names, x) {
  return pipe(...names.map((name) => STEPS[name]))(x);
}
`;

const MEMO = `let runs = 0;
function slowSquare(n) {
  runs += 1;
  return n * n;
}

// Write memoize(fn): it returns a function that remembers answers, so fn runs once per argument.
function memoize(fn) {
  // Your code here
}

function memoRuns(keys) {
  runs = 0;
  const fast = memoize(slowSquare);
  const results = keys.map((key) => fast(key));
  return [results, runs];
}
`;

const ONCE = `let calls = 0;
function counter() {
  calls += 1;
  return calls;
}

// Write once(fn): it returns a function that runs fn the first time only,
// and gives back that first answer every time after.
function once(fn) {
  // Your code here
}

function onceResults(n) {
  calls = 0;
  const first = once(counter);
  return Array.from({ length: n }, () => first());
}
`;

const EMITTER = `// Write the class: on(event, fn), off(event, fn) and emit(event, ...args).
class EventEmitter {
  // Your code here
}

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

const LRU = `// Write the class: constructor(capacity), get(key) and put(key, value).
// get gives -1 for a missing key. When full, put drops the key used longest ago.
class LRUCache {
  // Your code here
}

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

const MINSTACK = `// Write the class: push(n), pop(), top() and min(). Each must be quick, even min().
class MinStack {
  // Your code here
}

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

const QUEUE = `// Write the class: enqueue(x), dequeue() and peek(), using two arrays that you only push to and pop from.
// dequeue and peek give -1 when the queue is empty.
class Queue {
  // Your code here
}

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

const MAPPERS = `const MAPPERS = {
  double: (x) => x * 2,
  text: (x) => String(x),
  indexed: (x, i) => x + i,
};

// Write myMap(arr, fn) without using the built-in map. fn gets (item, index).
function myMap(arr, fn) {
  // Your code here
}

function runMap(name, arr) {
  return myMap(arr, MAPPERS[name]);
}
`;

const FILTERS = `const FILTERS = {
  even: (x) => x % 2 === 0,
  longer: (s) => s.length > 3,
  atEvenSpot: (x, i) => i % 2 === 0,
};

// Write myFilter(arr, fn) without using the built-in filter. fn gets (item, index).
function myFilter(arr, fn) {
  // Your code here
}

function runFilter(name, arr) {
  return myFilter(arr, FILTERS[name]);
}
`;

const REDUCERS = `const REDUCERS = {
  sum: (total, x) => total + x,
  biggest: (best, x) => Math.max(best, x),
  join: (text, x) => text + x,
};

// Write myReduce(arr, fn, initial) without the built-in reduce. fn gets (total, item, index).
// When initial isn't given, start from the first item.
function myReduce(arr, fn, initial) {
  // Your code here
}

function runReduce(name, arr, initial) {
  return initial === null ? myReduce(arr, REDUCERS[name]) : myReduce(arr, REDUCERS[name], initial);
}
`;

const CLONE = `// Write deepClone(value): a copy that shares nothing with the original, however deep.
function deepClone(value) {
  // Your code here
}

function bump(x) {
  for (const key of Object.keys(x)) {
    if (typeof x[key] === "number") x[key] += 1;
    else if (x[key] && typeof x[key] === "object") bump(x[key]);
  }
}

// Adds 1 to every number in the copy, then shows the original and the copy.
function cloneIsolated(value) {
  const copy = deepClone(value);
  bump(copy);
  return [value, copy];
}
`;

export const jsPractice3: Task[] = fnRows([
  [
    "debounce-fires",
    "Debounce, on a timeline",
    "medium",
    "timing",
    "A debounced function waits for quiet: each call restarts a timer of `wait` milliseconds, and the function runs only when the timer ends with no newer call.\n\nWrite `debounceFires(calls, wait)`. `calls` are the times (in ms, sorted) something was called. Return the times the debounced function actually runs. A call runs at `time + wait` unless the next call comes before then.",
    "debounceFires(calls, wait)",
    [
      [
        [[0, 100, 200, 1000], 300],
        [500, 1300],
        "Only the calls at 200 and 1000 are followed by enough quiet.",
      ],
      [
        [[0, 500], 200],
        [200, 700],
      ],
    ],
    [
      "A call is cancelled if the next call comes less than wait later.",
      "Look at each call and the one after it.",
      "The last call always runs, at time + wait.",
    ],
  ],
  [
    "throttle-fires",
    "Throttle, on a timeline",
    "medium",
    "timing",
    "A throttled function runs at most once every `wait` ms. The first call runs at once; after that, a call runs only if at least `wait` ms have passed since the last run, and other calls are ignored.\n\nWrite `throttleFires(calls, wait)` that takes the sorted call times and returns the times the function actually runs.",
    "throttleFires(calls, wait)",
    [
      [
        [[0, 50, 100, 150, 200], 100],
        [0, 100, 200],
      ],
      [[[10, 20, 30], 50], [10]],
    ],
    [
      "Remember when the function last ran.",
      "A call runs if nothing has run yet, or time - last >= wait.",
      "When it runs, update last to that call's time.",
    ],
  ],
  [
    "curry-add",
    "Curry",
    "medium",
    "closures",
    "A curried function can be called a few arguments at a time: `add(1)(2)(3)`, `add(1, 2)(3)` and `add(1, 2, 3)` all give 6.\n\nWrite `curry(fn)` in the starter. It should work for any `fn`, using `fn.length` (how many arguments fn declares).",
    "runCurry(groups)",
    [
      [[[[1], [2], [3]]], 6],
      [[[[1, 2], [3]]], 6],
    ],
    [
      "Return a function that collects arguments.",
      "When you have at least fn.length of them, call fn(...args); otherwise return another collector.",
      "Use rest parameters: (...more) => collect(...args, ...more).",
    ],
    CURRY,
  ],
  [
    "pipe-fns",
    "Pipe",
    "easy",
    "higher-order",
    "Write `pipe(...fns)` in the starter. It returns a function that passes its input through each function in turn, left to right. With no functions, it returns the input unchanged.",
    "runPipe(names, x)",
    [
      [[["inc", "double"], 3], 8, "(3 + 1) * 2"],
      [[["double", "inc"], 3], 7],
    ],
    [
      "pipe returns a function of x.",
      "Start with x and replace it by each function's answer.",
      "fns.reduce((value, fn) => fn(value), x)",
    ],
    PIPE,
  ],
  [
    "memoize-fn",
    "Memoize",
    "medium",
    "closures",
    "Write `memoize(fn)` in the starter. It returns a function that remembers each answer, so `fn` runs only once for each argument, even when the answer is 0 or false.",
    "memoRuns(keys)",
    [
      [[[2, 3, 2, 2]], [[4, 9, 4, 4], 2], "slowSquare ran twice: for 2 and for 3."],
      [[[]], [[], 0]],
    ],
    [
      "Keep a Map next to the function.",
      "Check cache.has(arg), not whether the answer is truthy.",
      "If it isn't there, call fn, store the answer, and return it.",
    ],
    MEMO,
  ],
  [
    "once-fn",
    "Run once",
    "easy",
    "closures",
    "Write `once(fn)` in the starter. It returns a function that runs `fn` the first time it is called and, every time after, returns that first answer without running `fn` again.",
    "onceResults(n)",
    [
      [[3], [1, 1, 1]],
      [[0], []],
    ],
    [
      "The returned function needs to remember two things.",
      "Whether fn already ran, and its answer.",
      "let done = false; let answer;",
    ],
    ONCE,
  ],
  [
    "event-emitter",
    "Event emitter",
    "medium",
    "classes",
    "Write the `EventEmitter` class in the starter. `on(event, fn)` adds a listener, `off(event, fn)` removes it, and `emit(event, ...args)` calls every listener of that event, in the order they were added, with the arguments. Emitting an event nobody listens to does nothing.",
    "emitterLog(ops)",
    [
      [
        [
          [
            ["on", "hi", "A"],
            ["emit", "hi", [1, 2]],
            ["off", "hi", "A"],
            ["emit", "hi", [3]],
          ],
        ],
        ["A:1,2"],
      ],
      [
        [
          [
            ["on", "x", "A"],
            ["on", "x", "B"],
            ["emit", "x", [7]],
          ],
        ],
        ["A:7", "B:7"],
      ],
    ],
    [
      "Keep an object that maps an event name to an array of listeners.",
      "emit loops over a copy of that array.",
      "off filters out the listener that is the same function.",
    ],
    EMITTER,
  ],
  [
    "lru-cache",
    "LRU cache",
    "hard",
    "classes",
    "Write the `LRUCache` class in the starter. It holds at most `capacity` keys. `get(key)` gives the value, or -1, and counts as a use. `put(key, value)` adds or updates a key (also a use); when the cache is over capacity it drops the key that was used longest ago.",
    "lruRun(capacity, ops)",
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
            ["get", 3],
          ],
        ],
        [1, -1, 3],
        "Key 2 was the oldest when 3 arrived.",
      ],
      [
        [
          1,
          [
            ["put", 5, 9],
            ["get", 5],
            ["put", 6, 1],
            ["get", 5],
          ],
        ],
        [9, -1],
      ],
    ],
    [
      "A Map remembers the order its keys were added.",
      "To mark a key as used, delete it and set it again.",
      "To drop the oldest, take map.keys().next().value.",
    ],
    LRU,
  ],
  [
    "min-stack",
    "Stack with a minimum",
    "medium",
    "stacks",
    "Write the `MinStack` class in the starter: `push`, `pop`, `top` and `min`, where `min()` gives the smallest value on the stack without searching it.",
    "minStackRun(ops)",
    [
      [
        [[["push", 5], ["push", 2], ["push", 7], ["min"], ["pop"], ["top"], ["pop"], ["min"]]],
        [2, 2, 5],
      ],
      [[[["push", 4], ["min"]]], [4]],
    ],
    [
      "Keep a second stack of minimums.",
      "When you push, also push the smaller of the new value and the current minimum.",
      "When you pop, pop both stacks.",
    ],
    MINSTACK,
  ],
  [
    "queue-two-stacks",
    "A queue from two stacks",
    "medium",
    "stacks",
    "Write the `Queue` class in the starter using two arrays that you only `push` to and `pop` from. `enqueue` adds to the back, `dequeue` takes from the front, `peek` looks at the front. Empty gives -1.",
    "queueRun(ops)",
    [
      [
        [
          [
            ["enqueue", 1],
            ["enqueue", 2],
            ["peek"],
            ["dequeue"],
            ["enqueue", 3],
            ["dequeue"],
            ["dequeue"],
          ],
        ],
        [1, 1, 2, 3],
      ],
      [[[["dequeue"]]], [-1]],
    ],
    [
      "One stack takes new items; the other hands them out.",
      "When the out stack is empty, move everything over from the in stack.",
      "Moving reverses the order, which is exactly what you want.",
    ],
    QUEUE,
  ],
  [
    "my-map",
    "Write your own map",
    "easy",
    "higher-order",
    "Write `myMap(arr, fn)` in the starter without using the built-in `map`. It returns a new array with `fn(item, index)` for every item, and leaves `arr` alone.",
    "runMap(name, arr)",
    [
      [
        ["double", [1, 2, 3]],
        [2, 4, 6],
      ],
      [
        ["indexed", [10, 20]],
        [10, 21],
      ],
    ],
    [
      "Build a new array in a loop.",
      "Call fn with the item and its index.",
      "result.push(fn(arr[i], i))",
    ],
    MAPPERS,
  ],
  [
    "my-filter",
    "Write your own filter",
    "easy",
    "higher-order",
    "Write `myFilter(arr, fn)` in the starter without using the built-in `filter`. It returns a new array of the items for which `fn(item, index)` is truthy.",
    "runFilter(name, arr)",
    [
      [
        ["even", [1, 2, 3, 4]],
        [2, 4],
      ],
      [
        ["atEvenSpot", ["a", "b", "c"]],
        ["a", "c"],
      ],
    ],
    [
      "Loop over the items.",
      "Keep an item only if fn says so.",
      "if (fn(arr[i], i)) result.push(arr[i])",
    ],
    FILTERS,
  ],
  [
    "my-reduce",
    "Write your own reduce",
    "medium",
    "higher-order",
    "Write `myReduce(arr, fn, initial)` in the starter without the built-in `reduce`. It folds the array into one value with `fn(total, item, index)`. If `initial` isn't given, the total starts as the first item and the loop starts from the second.",
    "runReduce(name, arr, initial)",
    [
      [["sum", [1, 2, 3], null], 6],
      [["join", ["a", "b"], "x"], "xab"],
    ],
    [
      "Check how many arguments you were given: arguments.length.",
      "With no initial, take arr[0] and begin at index 1.",
      "Then total = fn(total, arr[i], i) for the rest.",
    ],
    REDUCERS,
  ],
  [
    "deep-clone",
    "Deep clone",
    "medium",
    "objects",
    "Write `deepClone(value)` in the starter. It copies numbers, strings, booleans, null, arrays and objects of any depth, and the copy shares no array or object with the original.",
    "cloneIsolated(value)",
    [
      [
        [{ a: 1, b: { c: [2, 3] } }],
        [
          { a: 1, b: { c: [2, 3] } },
          { a: 2, b: { c: [3, 4] } },
        ],
        "Changing the copy leaves the original alone.",
      ],
      [
        [[1, [2]]],
        [
          [1, [2]],
          [2, [3]],
        ],
      ],
    ],
    [
      "A spread only copies the top level.",
      "Copy arrays and objects by looping and cloning each part.",
      "Anything that isn't an object or array can be returned as it is.",
    ],
    CLONE,
  ],
  [
    "flatten-object",
    "Flatten an object",
    "medium",
    "objects",
    "Write `flattenObject(obj)` that turns nested objects into one level, joining the keys with dots. Arrays and other values stay as they are. Nested objects are never empty.",
    "flattenObject(obj)",
    [
      [[{ a: { b: 1, c: { d: 2 } }, e: 3 }], { "a.b": 1, "a.c.d": 2, e: 3 }],
      [[{ x: [1, 2], y: { z: "q" } }], { x: [1, 2], "y.z": "q" }],
    ],
    [
      "Walk the object with a function that also carries the key path so far.",
      "When a value is a plain object (not an array, not null), go deeper.",
      "Otherwise store it under the joined path.",
    ],
  ],
  [
    "flat-to-tree",
    "From a flat list to a tree",
    "hard",
    "trees",
    "Each item has an `id` and a `parent` (the id of its parent, or null for a top item). Write `buildTree(items)` that returns the top items as `{ id, children }` objects with the children nested inside, in the order the items came. A parent can appear after its children in the list.",
    "buildTree(items)",
    [
      [
        [
          [
            { id: 1, parent: null },
            { id: 2, parent: 1 },
            { id: 3, parent: 1 },
            { id: 4, parent: 2 },
          ],
        ],
        [
          {
            id: 1,
            children: [
              { id: 2, children: [{ id: 4, children: [] }] },
              { id: 3, children: [] },
            ],
          },
        ],
      ],
      [
        [
          [
            { id: 5, parent: null },
            { id: 6, parent: null },
          ],
        ],
        [
          { id: 5, children: [] },
          { id: 6, children: [] },
        ],
      ],
    ],
    [
      "First make a node for every item and keep them by id.",
      "Then go through the items again and put each node into its parent's children.",
      "Items with a null parent are the answer.",
    ],
  ],
  [
    "deep-equal",
    "Are they the same?",
    "medium",
    "recursion",
    "Write `deepEqual(a, b)` for values made of numbers, strings, booleans, null, arrays and objects. Two values are equal when they have the same shape and values at every level. The order of an object's keys doesn't matter; the order of an array's items does.",
    "deepEqual(a, b)",
    [
      [
        [
          { a: 1, b: [1, 2] },
          { b: [1, 2], a: 1 },
        ],
        true,
      ],
      [
        [
          [1, 2],
          [2, 1],
        ],
        false,
      ],
    ],
    [
      "Compare simple values with ===.",
      "For arrays, compare lengths, then each item. For objects, compare key counts, then each key.",
      "Treat null and arrays carefully: typeof null is 'object'.",
    ],
  ],
  [
    "event-loop-order",
    "Who runs first?",
    "easy",
    "event loop",
    "JavaScript runs plain code first, then promise callbacks (microtasks), then timer callbacks (macrotasks). Each task has a kind: `sync`, `micro` or `macro`, and a name.\n\nWrite `eventLoopOrder(tasks)` that takes the tasks in the order they were written and returns their names in the order they run. Inside one kind the order stays the same.",
    "eventLoopOrder(tasks)",
    [
      [
        [
          [
            ["sync", "A"],
            ["macro", "B"],
            ["micro", "C"],
            ["sync", "D"],
          ],
        ],
        ["A", "D", "C", "B"],
      ],
      [
        [
          [
            ["macro", "x"],
            ["micro", "y"],
          ],
        ],
        ["y", "x"],
      ],
    ],
    [
      "Three groups, run in a fixed order.",
      "Filter the tasks by kind.",
      "Join the three lists: sync, then micro, then macro.",
    ],
  ],
  [
    "retry-attempts",
    "Retry until it works",
    "easy",
    "timing",
    "An action is tried again when it fails, up to `max` attempts. `outcomes` says how each attempt goes (true = it worked). Write `attemptsNeeded(outcomes, max)` that returns the number of attempts it took to succeed, or -1 if every one of the `max` attempts failed. Attempts beyond the list count as failures.",
    "attemptsNeeded(outcomes, max)",
    [
      [[[false, false, true], 5], 3],
      [[[false, false, false], 2], -1],
    ],
    [
      "Try attempt 1, 2, 3 and so on, up to max.",
      "Stop at the first success.",
      "outcomes[i] === true",
    ],
  ],
  [
    "promise-all-model",
    "What Promise.all would say",
    "medium",
    "promises",
    '`Promise.all` fulfils with every value if all promises succeed, and rejects with the first failure. Here each promise is a string: `ok:value` succeeds with that value, `err:reason` fails with that reason.\n\nWrite `allResult(outcomes)` that returns `{ status: "fulfilled", value: [values] }`, or `{ status: "rejected", reason }` for the first failure in the list.',
    "allResult(outcomes)",
    [
      [[["ok:1", "ok:2"]], { status: "fulfilled", value: ["1", "2"] }],
      [[["ok:1", "err:boom", "err:late"]], { status: "rejected", reason: "boom" }],
    ],
    [
      "Look for the first outcome that starts with err:.",
      "If there isn't one, every outcome is ok.",
      "outcome.slice(outcome.indexOf(':') + 1) is the part after the colon.",
    ],
  ],
  [
    "longest-unique-substring",
    "Longest run without repeats",
    "medium",
    "strings",
    "Write `longestUnique(s)` that returns the length of the longest stretch of `s` in which no character appears twice.",
    "longestUnique(s)",
    [
      [["abcabcbb"], 3],
      [["bbbbb"], 1],
    ],
    [
      "Keep a window with a start and an end.",
      "Remember where each character was last seen.",
      "When a character repeats inside the window, move the start past its last position.",
    ],
  ],
  [
    "max-water",
    "Most water between two poles",
    "medium",
    "arrays",
    "Poles of different heights stand in a row, one unit apart. Two poles and the ground hold water as wide as the distance between them and as tall as the shorter pole.\n\nWrite `maxWater(heights)` that returns the most water any two poles can hold.",
    "maxWater(heights)",
    [
      [[[1, 8, 6, 2, 5, 4, 8, 3, 7]], 49],
      [[[1, 1]], 1],
    ],
    [
      "Water = distance * the shorter height.",
      "Start with poles at both ends and move inward.",
      "Move the shorter pole: moving the taller one can only lose water.",
    ],
  ],
  [
    "merge-intervals",
    "Merge overlapping ranges",
    "medium",
    "arrays",
    "Write `mergeIntervals(ranges)` where each range is `[start, end]`. Ranges that overlap or touch (one ends where the next starts) become one. Return the merged ranges sorted by start.",
    "mergeIntervals(ranges)",
    [
      [
        [
          [
            [1, 3],
            [2, 6],
            [8, 10],
            [15, 18],
          ],
        ],
        [
          [1, 6],
          [8, 10],
          [15, 18],
        ],
      ],
      [
        [
          [
            [1, 4],
            [4, 5],
          ],
        ],
        [[1, 5]],
      ],
    ],
    [
      "Sort the ranges by start first.",
      "Keep the last merged range; compare each new range's start with its end.",
      "If it overlaps, stretch the end; otherwise add the range.",
    ],
  ],
  [
    "product-except-self",
    "Product of the others",
    "medium",
    "arrays",
    "Write `productExceptSelf(nums)` that returns an array where each place holds the product of all the other numbers. Don't divide: the list can contain zeros.",
    "productExceptSelf(nums)",
    [
      [[[1, 2, 3, 4]], [24, 12, 8, 6]],
      [[[2, 0, 5]], [0, 10, 0]],
    ],
    [
      "For each place: product of everything on its left times everything on its right.",
      "Go left to right building the products of the left parts.",
      "Then go right to left multiplying in the right parts.",
    ],
  ],
  [
    "top-k-frequent",
    "The k most common",
    "medium",
    "maps",
    "Write `topK(nums, k)` that returns the `k` numbers that appear most often, the most frequent first. When two numbers appear equally often, the smaller one comes first.",
    "topK(nums, k)",
    [
      [
        [[1, 1, 1, 2, 2, 3], 2],
        [1, 2],
      ],
      [[[4, 5, 5, 4, 9], 1], [4], "4 and 5 both appear twice; 4 is smaller."],
    ],
    [
      "Count every number in a Map.",
      "Turn the counts into a list and sort it.",
      "Sort by count (high first), then by number (low first), and take k.",
    ],
  ],
  [
    "majority-element",
    "The majority",
    "easy",
    "arrays",
    "Write `majority(nums)` that returns the number that appears more than half the time. One always exists.",
    "majority(nums)",
    [
      [[[3, 2, 3]], 3],
      [[[2, 2, 1, 1, 1, 2, 2]], 2],
    ],
    [
      "Counting works, but there is a neat way without a Map.",
      "Keep a candidate and a count; same number adds, a different one subtracts.",
      "When the count hits 0, pick the next number as the candidate.",
    ],
  ],
  [
    "rotate-matrix",
    "Turn the grid",
    "medium",
    "arrays",
    "Write `rotateMatrix(grid)` that returns an n by n grid turned a quarter turn clockwise.",
    "rotateMatrix(grid)",
    [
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
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
        ],
        [
          [7, 4, 1],
          [8, 5, 2],
          [9, 6, 3],
        ],
      ],
    ],
    [
      "The first row of the answer is the first column of the grid, read from the bottom up.",
      "Row r, column c of the answer comes from grid[n - 1 - c][r].",
      "Build a new grid with two loops.",
    ],
  ],
  [
    "spiral-order",
    "Read in a spiral",
    "medium",
    "arrays",
    "Write `spiral(grid)` that reads a grid of numbers clockwise in a spiral, starting at the top left, and returns the numbers in that order.",
    "spiral(grid)",
    [
      [
        [
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
        ],
        [1, 2, 3, 6, 9, 8, 7, 4, 5],
      ],
      [
        [
          [
            [1, 2],
            [3, 4],
            [5, 6],
          ],
        ],
        [1, 2, 4, 6, 5, 3],
      ],
    ],
    [
      "Track four edges: top, bottom, left, right.",
      "Read the top row, right column, bottom row, left column, then shrink each edge.",
      "Stop when the edges cross, and check before the bottom row and left column.",
    ],
  ],
  [
    "all-subsets",
    "Every subset",
    "medium",
    "recursion",
    "Write `subsets(nums)` that returns every subset of an array of different numbers, in this order: for each number in turn, the subset ending there comes before the subsets that add later numbers. For `[1, 2]` that is `[[], [1], [1, 2], [2]]`.",
    "subsets(nums)",
    [
      [[[1, 2]], [[], [1], [1, 2], [2]]],
      [[[1, 2, 3]], [[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]],
    ],
    [
      "Write a helper that takes where to start and the subset so far.",
      "Save the subset so far, then try adding each later number.",
      "After the call returns, take that number back out.",
    ],
  ],
  [
    "all-orders",
    "Every order",
    "medium",
    "recursion",
    "Write `permutations(nums)` that returns every ordering of an array of different numbers (given sorted). Return them in dictionary order: for `[1, 2, 3]` that starts `[1, 2, 3]`, `[1, 3, 2]`, `[2, 1, 3]`.",
    "permutations(nums)",
    [
      [
        [[1, 2]],
        [
          [1, 2],
          [2, 1],
        ],
      ],
      [
        [[1, 2, 3]],
        [
          [1, 2, 3],
          [1, 3, 2],
          [2, 1, 3],
          [2, 3, 1],
          [3, 1, 2],
          [3, 2, 1],
        ],
      ],
    ],
    [
      "Build the order one place at a time.",
      "At each place, try every number that isn't used yet, in order.",
      "When the order is as long as the array, save a copy.",
    ],
  ],
  [
    "coin-change",
    "Fewest coins",
    "medium",
    "dynamic programming",
    "Write `coinChange(coins, amount)` that returns the fewest coins that add up to `amount` (each coin can be used many times), or -1 if it can't be done.",
    "coinChange(coins, amount)",
    [
      [[[1, 2, 5], 11], 3],
      [[[2], 3], -1],
    ],
    [
      "Work out the best answer for every amount from 0 up to amount.",
      "best[a] = 1 + the smallest best[a - coin] over the coins that fit.",
      "Start with best[0] = 0 and everything else Infinity.",
    ],
  ],
  [
    "longest-increasing",
    "Longest climb",
    "hard",
    "dynamic programming",
    "Write `lis(nums)` that returns the length of the longest increasing subsequence: numbers taken in order (not necessarily next to each other), each bigger than the one before.",
    "lis(nums)",
    [
      [[[10, 9, 2, 5, 3, 7, 101, 18]], 4],
      [[[7, 7, 7]], 1],
    ],
    [
      "For each place, what is the longest climb that ends there?",
      "Look at every earlier number that is smaller and take the best plus one.",
      "The answer is the biggest of those.",
    ],
  ],
  [
    "house-robber",
    "No two neighbours",
    "medium",
    "dynamic programming",
    "Houses stand in a row, each with some money. You can't take from two houses that are next to each other. Write `rob(money)` that returns the most you can take.",
    "rob(money)",
    [
      [[[1, 2, 3, 1]], 4],
      [[[2, 7, 9, 3, 1]], 12],
    ],
    [
      "At each house you either take it or skip it.",
      "best at i = max(best at i-1, best at i-2 + money[i]).",
      "You only need the last two values.",
    ],
  ],
  [
    "reverse-words",
    "Reverse the words",
    "easy",
    "strings",
    "Write `reverseWords(s)` that returns the words of `s` in the opposite order, separated by single spaces, with no space at the start or end. The text may have extra spaces.",
    "reverseWords(s)",
    [
      [["  the sky  is blue "], "blue is sky the"],
      [["one"], "one"],
    ],
    [
      "Split on spaces and drop the empty pieces.",
      "s.split(' ').filter(Boolean)",
      "Then reverse and join with a single space.",
    ],
  ],
  [
    "is-subsequence",
    "Hidden inside",
    "easy",
    "strings",
    "Write `isSubsequence(a, b)` that tells whether the letters of `a` appear in `b` in the same order, not necessarily next to each other.",
    "isSubsequence(a, b)",
    [
      [["ace", "abcde"], true],
      [["aec", "abcde"], false],
    ],
    [
      "Walk through b once.",
      "Keep a pointer into a; move it when the letters match.",
      "At the end, did the pointer reach the end of a?",
    ],
  ],
  [
    "count-primes",
    "How many primes?",
    "medium",
    "numbers",
    "Write `countPrimes(n)` that returns how many prime numbers are smaller than `n`.",
    "countPrimes(n)",
    [
      [[10], 4, "2, 3, 5 and 7."],
      [[2], 0],
    ],
    [
      "Checking every number one by one is slow for big n.",
      "Use a sieve: mark the multiples of each prime as not prime.",
      "Start crossing out at p * p.",
    ],
  ],
  [
    "pascal-row",
    "A row of Pascal's triangle",
    "easy",
    "arrays",
    "Write `pascalRow(n)` that returns row `n` of Pascal's triangle (row 0 is `[1]`). Each number is the sum of the two above it.",
    "pascalRow(n)",
    [
      [[3], [1, 3, 3, 1]],
      [[0], [1]],
    ],
    [
      "Start from [1] and build the next row from the last one.",
      "The ends are always 1.",
      "Each middle number is prev[i - 1] + prev[i].",
    ],
  ],
  [
    "to-binary",
    "Decimal to binary",
    "easy",
    "numbers",
    'Write `toBinary(n)` that returns the binary form of a whole number as text, without using `toString(2)`. `toBinary(0)` is `"0"`.',
    "toBinary(n)",
    [
      [[10], "1010"],
      [[0], "0"],
    ],
    [
      "Divide by 2 again and again.",
      "The remainders, read backwards, are the binary digits.",
      "Put each new digit at the front of the text.",
    ],
  ],
  [
    "lcm",
    "Least common multiple",
    "easy",
    "numbers",
    "Write `lcm(a, b)` that returns the smallest number both whole numbers divide into.",
    "lcm(a, b)",
    [
      [[4, 6], 12],
      [[5, 7], 35],
    ],
    [
      "lcm times gcd is a times b.",
      "Find the gcd first with the remainder trick.",
      "lcm = a / gcd * b.",
    ],
  ],
  [
    "strong-number",
    "Strong number",
    "easy",
    "numbers",
    "A number is strong when the factorials of its digits add up to the number itself: 145 = 1! + 4! + 5!. Write `isStrong(n)`.",
    "isStrong(n)",
    [
      [[145], true],
      [[146], false],
    ],
    [
      "Take the digits one at a time.",
      "Add up the factorial of each.",
      "Compare the total with n.",
    ],
  ],
  [
    "pyramid",
    "Star pyramid",
    "easy",
    "strings",
    'Write `pyramid(n)` that returns an array of `n` lines. Line `i` (from 1) has `n - i` spaces, then `2i - 1` stars. For 3 that gives `["  *", " ***", "*****"]`.',
    "pyramid(n)",
    [
      [[3], ["  *", " ***", "*****"]],
      [[1], ["*"]],
    ],
    [
      "One line per loop turn.",
      "' '.repeat(n - i) and '*'.repeat(2 * i - 1).",
      "Join the two parts and push the line.",
    ],
  ],
  [
    "string-rotation",
    "A rotated word",
    "easy",
    "strings",
    "Write `isRotation(a, b)` that tells whether `b` is `a` with some letters moved from the front to the back, like `erbottlewat` and `waterbottle`.",
    "isRotation(a, b)",
    [
      [["waterbottle", "erbottlewat"], true],
      [["abc", "acb"], false],
    ],
    [
      "The lengths must match.",
      "Every rotation of a sits inside a + a.",
      "(a + a).includes(b), once the lengths are equal.",
    ],
  ],
  [
    "trapping-water",
    "Rain between the walls",
    "hard",
    "arrays",
    "Walls of different heights stand side by side, each one unit wide. After rain, water collects between them. Write `trapped(heights)` that returns how many units of water are held.",
    "trapped(heights)",
    [
      [[[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], 6],
      [[[3, 0, 3]], 3],
    ],
    [
      "Above one place, the water is as tall as the lower of the tallest wall on its left and on its right, minus the wall itself.",
      "Work out the tallest wall to the left and to the right of each place.",
      "Add up max(0, min(left, right) - height).",
    ],
  ],
  [
    "next-greater",
    "Next bigger number",
    "medium",
    "stacks",
    "Write `nextGreater(nums)` that returns, for each number, the first bigger number to its right, or -1 if there is none.",
    "nextGreater(nums)",
    [
      [[[2, 1, 2, 4, 3]], [4, 2, 4, -1, -1]],
      [[[5, 4, 3]], [-1, -1, -1]],
    ],
    [
      "A stack of places still waiting for a bigger number works well.",
      "For each new number, pop every waiting place whose number is smaller and answer it.",
      "Then push the new place.",
    ],
  ],
  [
    "warmer-days",
    "Days until warmer",
    "medium",
    "stacks",
    "Write `warmerDays(temps)` that returns, for each day, how many days you wait until a warmer one, or 0 if there isn't one.",
    "warmerDays(temps)",
    [
      [[[73, 74, 75, 71, 69, 72, 76, 73]], [1, 1, 4, 2, 1, 1, 0, 0]],
      [[[30, 20]], [0, 0]],
    ],
    [
      "It is next greater again, but you want the distance.",
      "Keep a stack of day numbers waiting for a warmer day.",
      "When a warmer day arrives, answer each waiting day with the difference in days.",
    ],
  ],
  [
    "count-islands",
    "Count the islands",
    "medium",
    "grids",
    "A grid of 1s (land) and 0s (water). An island is land joined up, down, left or right. Write `islands(grid)` that returns how many islands there are.",
    "islands(grid)",
    [
      [
        [
          [
            [1, 1, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
        ],
        2,
      ],
      [
        [
          [
            [0, 0],
            [0, 0],
          ],
        ],
        0,
      ],
    ],
    [
      "Look at every cell.",
      "When you find land, count one island and sink all the land joined to it.",
      "Sinking is a recursive walk that turns 1s into 0s in four directions.",
    ],
  ],
  [
    "word-break",
    "Break into words",
    "hard",
    "dynamic programming",
    "Write `wordBreak(s, words)` that tells whether `s` can be cut into pieces that are all in the list `words` (words can be used again).",
    "wordBreak(s, words)",
    [
      [["leetcode", ["leet", "code"]], true],
      [["catsandog", ["cats", "dog", "sand", "and", "cat"]], false],
    ],
    [
      "ok[i] means the first i letters can be cut up.",
      "ok[0] is true.",
      "ok[i] is true if some j < i has ok[j] and s.slice(j, i) is a word.",
    ],
  ],
  [
    "grid-paths",
    "Ways across a grid",
    "medium",
    "dynamic programming",
    "A robot starts at the top left of a grid with `rows` rows and `cols` columns and can only move right or down. Write `gridPaths(rows, cols)` that returns how many different routes reach the bottom right.",
    "gridPaths(rows, cols)",
    [
      [[3, 3], 6],
      [[1, 5], 1],
    ],
    [
      "Every cell in the first row or column has one way.",
      "Any other cell is reached from above or from the left.",
      "ways[r][c] = ways[r-1][c] + ways[r][c-1]",
    ],
  ],
  [
    "level-order",
    "A tree, level by level",
    "medium",
    "trees",
    "A tree node is `{ val, left, right }`, where a missing child is `null`. Write `levelOrder(root)` that returns the values level by level, top to bottom, left to right, as an array of arrays. An empty tree (`null`) gives `[]`.",
    "levelOrder(root)",
    [
      [
        [
          {
            val: 3,
            left: { val: 9, left: null, right: null },
            right: { val: 20, left: { val: 15, left: null, right: null }, right: null },
          },
        ],
        [[3], [9, 20], [15]],
      ],
      [[null], []],
    ],
    [
      "Use a queue holding the nodes of one level.",
      "For each level, collect the values and gather the children for the next level.",
      "Stop when the next level is empty.",
    ],
  ],
  [
    "reverse-list",
    "Reverse a linked list",
    "easy",
    "linked lists",
    "A linked list node is `{ val, next }`, ending with `next: null`. Write `reverseList(head)` that returns the head of the list turned around. `null` gives `null`.",
    "reverseList(head)",
    [
      [
        [{ val: 1, next: { val: 2, next: { val: 3, next: null } } }],
        { val: 3, next: { val: 2, next: { val: 1, next: null } } },
      ],
      [[null], null],
    ],
    [
      "Walk the list keeping two pointers: previous and current.",
      "Point current.next back at previous.",
      "Save the old next before you overwrite it.",
    ],
  ],
  [
    "middle-node",
    "Middle of a list",
    "easy",
    "linked lists",
    "A linked list node is `{ val, next }`. Write `middleValue(head)` that returns the value in the middle node; with two middle nodes, the second one.",
    "middleValue(head)",
    [
      [[{ val: 1, next: { val: 2, next: { val: 3, next: null } } }], 2],
      [[{ val: 1, next: { val: 2, next: null } }], 2],
    ],
    [
      "Use a slow and a fast pointer.",
      "The fast one moves two steps for each step of the slow one.",
      "When fast runs out, slow is in the middle.",
    ],
  ],
  [
    "edit-distance",
    "How many edits?",
    "hard",
    "dynamic programming",
    "Write `editDistance(a, b)` that returns the fewest single-letter changes (insert, delete or replace) that turn `a` into `b`.",
    "editDistance(a, b)",
    [
      [["horse", "ros"], 3],
      [["abc", "abc"], 0],
    ],
    [
      "d[i][j] is the cost of turning the first i letters of a into the first j of b.",
      "If the letters match, it is d[i-1][j-1].",
      "Otherwise 1 + the smallest of d[i-1][j], d[i][j-1] and d[i-1][j-1].",
    ],
  ],
  [
    "list-duplicates",
    "Which repeat?",
    "easy",
    "arrays",
    "Write `duplicates(nums)` that returns the numbers that appear more than once, each once, sorted from small to big.",
    "duplicates(nums)",
    [
      [[[4, 3, 2, 7, 8, 2, 3, 1]], [2, 3]],
      [[[1, 2]], []],
    ],
    [
      "Count them, or remember what you have seen.",
      "A number is a duplicate the second time you meet it.",
      "Sort the answer at the end.",
    ],
  ],
]);
