import type { TaskPrivate } from "@witness/shared";
import { fnSecret, practiceId, type FnSecret } from "./build.js";

const secrets: Record<string, FnSecret> = {
  celsius: {
    fn: "toFahrenheit",
    hidden: [
      [[100], 212],
      [[-40], -40],
      [[36.6], 97.9],
      [[25], 77],
    ],
    solution:
      "function toFahrenheit(celsius) {\n  return Math.round((celsius * 9) / 5 * 10 + 320) / 10;\n}\n",
    mistakes: ["Adding 32 before multiplying", "Forgetting to round to one decimal place"],
  },
  "even-odd": {
    fn: "parity",
    hidden: [
      [[0], "even"],
      [[-3], "odd"],
      [[-8], "even"],
      [[1001], "odd"],
    ],
    solution: 'function parity(n) {\n  return n % 2 === 0 ? "even" : "odd";\n}\n',
    mistakes: ["Checking n % 2 === 1, which is false for negative odd numbers"],
  },
  "max-of-three": {
    fn: "maxOfThree",
    hidden: [
      [[1, 2, 3], 3],
      [[3, 2, 1], 3],
      [[5, 5, 2], 5],
      [[0, -1, 0], 0],
    ],
    solution:
      "function maxOfThree(a, b, c) {\n  let best = a;\n  if (b > best) best = b;\n  if (c > best) best = c;\n  return best;\n}\n",
    mistakes: ["Comparing only a with b and c, not b with c"],
  },
  "reverse-string": {
    fn: "reverse",
    hidden: [
      [["a"], "a"],
      [["Namaste India"], "aidnI etsamaN"],
      [["12345"], "54321"],
    ],
    solution:
      'function reverse(text) {\n  let out = "";\n  for (let i = text.length - 1; i >= 0; i--) out += text[i];\n  return out;\n}\n',
    mistakes: ["Starting the loop at text.length, which is past the end"],
  },
  "count-vowels": {
    fn: "countVowels",
    hidden: [
      [[""], 0],
      [["AEIOU aeiou"], 10],
      [["Bengaluru"], 4],
    ],
    solution:
      'function countVowels(text) {\n  let count = 0;\n  for (const ch of text.toLowerCase()) if ("aeiou".includes(ch)) count++;\n  return count;\n}\n',
    mistakes: ["Counting only lower-case vowels"],
  },
  fizzbuzz: {
    fn: "fizzBuzz",
    hidden: [
      [[1], ["1"]],
      [
        [15],
        [
          "1",
          "2",
          "Fizz",
          "4",
          "Buzz",
          "Fizz",
          "7",
          "8",
          "Fizz",
          "Buzz",
          "11",
          "Fizz",
          "13",
          "14",
          "FizzBuzz",
        ],
      ],
      [[0], []],
    ],
    solution:
      'function fizzBuzz(n) {\n  const out = [];\n  for (let i = 1; i <= n; i++) {\n    if (i % 15 === 0) out.push("FizzBuzz");\n    else if (i % 3 === 0) out.push("Fizz");\n    else if (i % 5 === 0) out.push("Buzz");\n    else out.push(String(i));\n  }\n  return out;\n}\n',
    mistakes: ["Checking 3 and 5 before 15", "Pushing numbers instead of strings"],
  },
  "sum-array": {
    fn: "total",
    hidden: [
      [[[5]], 5],
      [[[-2, 2, 10]], 10],
      [[[0.5, 0.25]], 0.75],
    ],
    solution:
      "function total(marks) {\n  let sum = 0;\n  for (const mark of marks) sum += mark;\n  return sum;\n}\n",
    mistakes: ["Starting the total at the first item, which fails for an empty array"],
  },
  factorial: {
    fn: "factorial",
    hidden: [
      [[1], 1],
      [[3], 6],
      [[10], 3628800],
    ],
    solution:
      "function factorial(n) {\n  let result = 1;\n  for (let i = 2; i <= n; i++) result *= i;\n  return result;\n}\n",
    mistakes: ["Starting the product at 0", "Returning 0 for factorial(0)"],
  },
  "longest-word": {
    fn: "longestWord",
    hidden: [
      [["hello"], "hello"],
      [["a bb ccc dd"], "ccc"],
      [["one two six"], "one"],
    ],
    solution:
      'function longestWord(sentence) {\n  let best = "";\n  for (const word of sentence.split(" ")) if (word.length > best.length) best = word;\n  return best;\n}\n',
    mistakes: ["Using >= so a later word of the same length wins"],
  },
  palindrome: {
    fn: "isPalindrome",
    hidden: [
      [[""], true],
      [["A man, a plan, a canal: Panama"], true],
      [["ab"], false],
      [["12321"], true],
    ],
    solution:
      'function isPalindrome(text) {\n  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, "");\n  return clean === [...clean].reverse().join("");\n}\n',
    mistakes: ["Forgetting to ignore case", "Keeping spaces and punctuation"],
  },
  "second-largest": {
    fn: "secondLargest",
    hidden: [
      [[[1]], null],
      [[[1, 2]], 1],
      [[[-5, -1, -3]], -3],
      [[[10, 10, 9, 8]], 9],
    ],
    solution:
      "function secondLargest(nums) {\n  let first = -Infinity;\n  let second = -Infinity;\n  for (const n of nums) {\n    if (n > first) {\n      second = first;\n      first = n;\n    } else if (n < first && n > second) {\n      second = n;\n    }\n  }\n  return second === -Infinity ? null : second;\n}\n",
    mistakes: ["Sorting and taking the second item, which can be a duplicate of the largest"],
  },
  unique: {
    fn: "unique",
    hidden: [
      [[[]], []],
      [[["a", "b", "a"]], ["a", "b"]],
      [[[1, 1, 1]], [1]],
    ],
    solution: "function unique(items) {\n  return [...new Set(items)];\n}\n",
    mistakes: ["Sorting the result, which changes the order"],
  },
  "two-sum": {
    fn: "twoSum",
    hidden: [
      [
        [[3, 3], 6],
        [0, 1],
      ],
      [
        [[1, 5, 8, 12], 20],
        [2, 3],
      ],
      [
        [[-1, 4, 7], 3],
        [0, 1],
      ],
    ],
    solution:
      "function twoSum(nums, target) {\n  const seen = new Map();\n  for (let j = 0; j < nums.length; j++) {\n    const need = target - nums[j];\n    if (seen.has(need)) return [seen.get(need), j];\n    seen.set(nums[j], j);\n  }\n  return [];\n}\n",
    mistakes: ["Using the same number twice", "Returning the numbers instead of their positions"],
  },
  "title-case": {
    fn: "titleCase",
    hidden: [
      [["a"], "A"],
      [["JAVA script"], "Java Script"],
      [["new delhi railway station"], "New Delhi Railway Station"],
    ],
    solution:
      'function titleCase(text) {\n  return text\n    .split(" ")\n    .map((word) => word.slice(0, 1).toUpperCase() + word.slice(1).toLowerCase())\n    .join(" ");\n}\n',
    mistakes: ["Leaving the rest of each word in its old case"],
  },
  "char-count": {
    fn: "letterCount",
    hidden: [
      [[""], {}],
      [["aaa"], { a: 3 }],
      [["Aa"], { A: 1, a: 1 }],
    ],
    solution:
      "function letterCount(word) {\n  const counts = {};\n  for (const ch of word) counts[ch] = (counts[ch] ?? 0) + 1;\n  return counts;\n}\n",
    mistakes: ["Adding 1 to undefined, which gives NaN"],
  },
  anagram: {
    fn: "isAnagram",
    hidden: [
      [["Dusty", "Study"], true],
      [["aab", "abb"], false],
      [["abc", "abcd"], false],
    ],
    solution:
      'function isAnagram(a, b) {\n  const key = (word) => [...word.toLowerCase()].sort().join("");\n  return key(a) === key(b);\n}\n',
    mistakes: ["Only checking that each letter appears, not how many times"],
  },
  fibonacci: {
    fn: "fib",
    hidden: [
      [[1], 1],
      [[2], 1],
      [[10], 55],
      [[70], 190392490709135],
    ],
    solution:
      "function fib(n) {\n  let a = 0;\n  let b = 1;\n  for (let i = 0; i < n; i++) [a, b] = [b, a + b];\n  return a;\n}\n",
    mistakes: ["Calling fib(n - 1) + fib(n - 2), which never finishes for 70"],
  },
  "is-prime": {
    fn: "isPrime",
    hidden: [
      [[2], true],
      [[0], false],
      [[97], true],
      [[49], false],
      [[-7], false],
    ],
    solution:
      "function isPrime(n) {\n  if (n < 2) return false;\n  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;\n  return true;\n}\n",
    mistakes: ["Calling 1 prime", "Stopping the loop before the square root, missing 49 = 7 × 7"],
  },
  gcd: {
    fn: "gcd",
    hidden: [
      [[100, 75], 25],
      [[9, 9], 9],
      [[1, 50], 1],
    ],
    solution: "function gcd(a, b) {\n  while (b !== 0) [a, b] = [b, a % b];\n  return a;\n}\n",
    mistakes: ["Swapping a and b wrongly, so the loop never ends"],
  },
  chunk: {
    fn: "chunk",
    hidden: [
      [[[], 3], []],
      [[[1, 2, 3], 3], [[1, 2, 3]]],
      [[[1, 2, 3], 5], [[1, 2, 3]]],
    ],
    solution:
      "function chunk(items, size) {\n  const groups = [];\n  for (let i = 0; i < items.length; i += size) groups.push(items.slice(i, i + size));\n  return groups;\n}\n",
    mistakes: ["Dropping a last group that isn't full"],
  },
  rotate: {
    fn: "rotate",
    hidden: [
      [[[], 3], []],
      [
        [[1, 2], 0],
        [1, 2],
      ],
      [
        [[1, 2, 3, 4], 6],
        [3, 4, 1, 2],
      ],
    ],
    solution:
      "function rotate(items, k) {\n  if (items.length === 0) return [];\n  const shift = k % items.length;\n  return [...items.slice(items.length - shift), ...items.slice(0, items.length - shift)];\n}\n",
    mistakes: ["Not handling k larger than the length", "Dividing by zero on an empty array"],
  },
  "missing-number": {
    fn: "missing",
    hidden: [
      [[[1]], 0],
      [[[0]], 1],
      [[[9, 6, 4, 2, 3, 5, 7, 0, 1]], 8],
    ],
    solution:
      "function missing(rolls) {\n  const n = rolls.length;\n  let sum = 0;\n  for (const r of rolls) sum += r;\n  return (n * (n + 1)) / 2 - sum;\n}\n",
    mistakes: ["Using n = rolls.length - 1, forgetting one number is missing"],
  },
  compress: {
    fn: "compress",
    hidden: [
      [["a"], "a1"],
      [["aaaaaaaaaaaa"], "a12"],
      [["abab"], "a1b1a1b1"],
    ],
    solution:
      'function compress(text) {\n  let out = "";\n  let run = 1;\n  for (let i = 0; i < text.length; i++) {\n    if (text[i] === text[i + 1]) run++;\n    else {\n      out += text[i] + run;\n      run = 1;\n    }\n  }\n  return out;\n}\n',
    mistakes: ["Forgetting the last run", "Counting all a's together instead of runs in a row"],
  },
  "binary-search": {
    fn: "search",
    hidden: [
      [[[], 1], -1],
      [[[5], 5], 0],
      [[[1, 2, 3, 4, 5, 6, 7, 8], 1], 0],
      [[[1, 2, 3, 4, 5, 6, 7, 8], 8], 7],
    ],
    solution:
      "function search(sorted, target) {\n  let low = 0;\n  let high = sorted.length - 1;\n  while (low <= high) {\n    const mid = Math.floor((low + high) / 2);\n    if (sorted[mid] === target) return mid;\n    if (sorted[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}\n",
    mistakes: [
      "Using low < high, which misses the last item",
      "Setting low = mid, which can loop forever",
    ],
  },
  "merge-sorted": {
    fn: "merge",
    hidden: [
      [
        [[], [1, 2]],
        [1, 2],
      ],
      [
        [[1, 1], [1]],
        [1, 1, 1],
      ],
      [
        [
          [5, 6],
          [1, 2],
        ],
        [1, 2, 5, 6],
      ],
    ],
    solution:
      "function merge(a, b) {\n  const out = [];\n  let i = 0;\n  let j = 0;\n  while (i < a.length && j < b.length) out.push(a[i] <= b[j] ? a[i++] : b[j++]);\n  return [...out, ...a.slice(i), ...b.slice(j)];\n}\n",
    mistakes: ["Forgetting the items left in one array"],
  },
  "group-by-city": {
    fn: "byCity",
    hidden: [
      [[[]], {}],
      [
        [
          [
            { name: "A", city: "X" },
            { name: "B", city: "X" },
            { name: "C", city: "X" },
          ],
        ],
        { X: ["A", "B", "C"] },
      ],
    ],
    solution:
      "function byCity(students) {\n  const groups = {};\n  for (const s of students) (groups[s.city] ??= []).push(s.name);\n  return groups;\n}\n",
    mistakes: ["Storing the whole student object instead of the name"],
  },
  brackets: {
    fn: "balanced",
    hidden: [
      [[""], true],
      [["("], false],
      [[")("], false],
      [["{}[]()"], true],
      [["((]]"], false],
    ],
    solution:
      'function balanced(text) {\n  const pairs = { ")": "(", "]": "[", "}": "{" };\n  const stack = [];\n  for (const ch of text) {\n    if ("([{".includes(ch)) stack.push(ch);\n    else if (ch in pairs && stack.pop() !== pairs[ch]) return false;\n  }\n  return stack.length === 0;\n}\n',
    mistakes: [
      "Only counting brackets, which passes ([)]",
      "Forgetting to check the stack is empty at the end",
    ],
  },
  flatten: {
    fn: "flatten",
    hidden: [
      [[[]], []],
      [[[[[[]]]]], []],
      [[["a", ["b", ["c"]]]], ["a", "b", "c"]],
    ],
    solution:
      "function flatten(items) {\n  const out = [];\n  for (const item of items) {\n    if (Array.isArray(item)) out.push(...flatten(item));\n    else out.push(item);\n  }\n  return out;\n}\n",
    mistakes: ["Flattening only one level"],
  },
  roman: {
    fn: "fromRoman",
    hidden: [
      [["I"], 1],
      [["IV"], 4],
      [["MMXXVI"], 2026],
      [["CDXLIV"], 444],
    ],
    solution:
      "function fromRoman(numeral) {\n  const values = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };\n  let total = 0;\n  for (let i = 0; i < numeral.length; i++) {\n    const value = values[numeral[i]];\n    const next = values[numeral[i + 1]] ?? 0;\n    total += value < next ? -value : value;\n  }\n  return total;\n}\n",
    mistakes: ["Adding every symbol, so IV becomes 6"],
  },
  "max-subarray": {
    fn: "bestRun",
    hidden: [
      [[[5]], 5],
      [[[1, 2, 3]], 6],
      [[[2, -1, 2, -10, 3]], 3],
    ],
    solution:
      "function bestRun(profits) {\n  let current = profits[0];\n  let best = profits[0];\n  for (let i = 1; i < profits.length; i++) {\n    current = Math.max(profits[i], current + profits[i]);\n    best = Math.max(best, current);\n  }\n  return best;\n}\n",
    mistakes: ["Starting best at 0, which is wrong when every day is a loss"],
  },
};

export const jsPracticePrivate: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, secret]) => [
    practiceId("javascript", slug),
    fnSecret(secret),
  ]),
);
