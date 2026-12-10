import type { TaskPrivate } from "@witness/shared";
import { fnSecretRows } from "./build.js";

export const jsPractice2Private: Record<string, TaskPrivate> = fnSecretRows({
  "sum-digits": [
    [
      [[0], 0],
      [[99999], 45],
      [[1005], 6],
    ],
    "function sumDigits(n) {\n  let total = 0;\n  while (n > 0) {\n    total += n % 10;\n    n = Math.floor(n / 10);\n  }\n  return total;\n}\n",
    "Adding the digits as text, which joins them instead",
  ],
  "count-digits": [
    [
      [[0], 1],
      [[7], 1],
      [[-99999], 5],
    ],
    "function countDigits(n) {\n  return String(Math.abs(n)).length;\n}\n",
    "Counting the minus sign as a digit",
  ],
  "reverse-number": [
    [
      [[120], 21],
      [[0], 0],
      [[-1000], -1],
      [[9], 9],
    ],
    'function reverseNumber(n) {\n  const reversed = Number(String(Math.abs(n)).split("").reverse().join(""));\n  return n < 0 ? -reversed : reversed;\n}\n',
    "Reversing the minus sign too, which gives NaN",
  ],
  "leap-year": [
    [
      [[2023], false],
      [[2100], false],
      [[2400], true],
      [[1996], true],
    ],
    "function isLeap(year) {\n  return year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0);\n}\n",
    "Forgetting the 100 and 400 rules",
  ],
  grade: [
    [
      [[90], "A"],
      [[89], "B"],
      [[75], "B"],
      [[74], "C"],
      [[49], "F"],
      [[0], "F"],
    ],
    'function grade(marks) {\n  if (marks >= 90) return "A";\n  if (marks >= 75) return "B";\n  if (marks >= 50) return "C";\n  return "F";\n}\n',
    "Using > instead of >=, so 90 gets a B",
  ],
  "simple-interest": [
    [
      [[1000, 7.5, 2], 150],
      [[0, 5, 5], 0],
      [[5000, 10, 0], 0],
    ],
    "function interest(principal, rate, years) {\n  return (principal * rate * years) / 100;\n}\n",
    "Forgetting to divide by 100",
  ],
  "power-of-two": [
    [
      [[1], true],
      [[0], false],
      [[-8], false],
      [[1024], true],
      [[6], false],
    ],
    "function isPowerOfTwo(n) {\n  if (n < 1) return false;\n  while (n % 2 === 0) n /= 2;\n  return n === 1;\n}\n",
    "Looping forever on 0, which is always even",
  ],
  armstrong: [
    [
      [[9474], true],
      [[9], true],
      [[10], false],
      [[370], true],
      [[100], false],
    ],
    'function isArmstrong(n) {\n  const digits = String(n).split("").map(Number);\n  const total = digits.reduce((sum, d) => sum + d ** digits.length, 0);\n  return total === n;\n}\n',
    "Always cubing, which only works for three-digit numbers",
  ],
  "perfect-number": [
    [
      [[6], true],
      [[1], false],
      [[496], true],
      [[8128], true],
      [[27], false],
    ],
    "function isPerfect(n) {\n  let total = 0;\n  for (let d = 1; d < n; d++) if (n % d === 0) total += d;\n  return n > 1 && total === n;\n}\n",
    "Including n itself among its divisors",
  ],
  "count-words": [
    [
      [["one"], 1],
      [["   "], 0],
      [["a b  c\td"], 4],
    ],
    'function countWords(text) {\n  const trimmed = text.trim();\n  return trimmed === "" ? 0 : trimmed.split(/\\s+/).length;\n}\n',
    'split(" "), which counts empty strings between double spaces',
  ],
  "first-unique": [
    [
      [["loveleetcode"], 2],
      [["z"], 0],
      [[""], -1],
      [["aabbc"], 4],
    ],
    "function firstUnique(text) {\n  const counts = new Map();\n  for (const ch of text) counts.set(ch, (counts.get(ch) ?? 0) + 1);\n  for (let i = 0; i < text.length; i++) if (counts.get(text[i]) === 1) return i;\n  return -1;\n}\n",
    "Returning the character instead of its position",
  ],
  "mask-email": [
    [
      [["ravi.kumar@mail.co.in"], "r***@mail.co.in"],
      [["x@y.z"], "x***@y.z"],
    ],
    'function maskEmail(email) {\n  const at = email.indexOf("@");\n  return email[0] + "***" + email.slice(at);\n}\n',
    "Splitting on every dot instead of at the @",
  ],
  "camel-to-snake": [
    [
      [["getHTTPCode"], "get_h_t_t_p_code"],
      [["a"], "a"],
      [["isLoggedIn"], "is_logged_in"],
    ],
    'function toSnake(name) {\n  return name.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());\n}\n',
    "Leaving the capital letters in",
  ],
  pangram: [
    [
      [["Pack my box with five dozen liquor jugs"], true],
      [[""], false],
      [["abcdefghijklmnopqrstuvwxy"], false],
      [["ABCDEFGHIJKLMNOPQRSTUVWXYZ"], true],
    ],
    'function isPangram(text) {\n  const letters = new Set(text.toLowerCase().replace(/[^a-z]/g, ""));\n  return letters.size === 26;\n}\n',
    "Counting spaces and punctuation as letters",
  ],
  "common-prefix": [
    [
      [[["interview", "internet", "interval"]], "inter"],
      [[[]], ""],
      [[["alone"]], "alone"],
      [[["", ""]], ""],
    ],
    'function commonPrefix(words) {\n  if (words.length === 0) return "";\n  let prefix = words[0];\n  for (const word of words) while (!word.startsWith(prefix)) prefix = prefix.slice(0, -1);\n  return prefix;\n}\n',
    "Not handling an empty array",
  ],
  caesar: [
    [
      [["xyz", 1], "yza"],
      [["Hello", 2], "Hgnnq"],
      [["abc", 26], "abc"],
      [["abc", 52], "abc"],
    ],
    "function caesar(text, shift) {\n  return text.replace(/[a-z]/g, (c) =>\n    String.fromCharCode(97 + ((c.charCodeAt(0) - 97 + shift) % 26)),\n  );\n}\n",
    "Not wrapping from z back to a",
  ],
  average: [
    [
      [[[5]], 5],
      [[[1, 2]], 1.5],
      [[[-2, 2]], 0],
    ],
    "function average(nums) {\n  if (nums.length === 0) return 0;\n  return nums.reduce((sum, n) => sum + n, 0) / nums.length;\n}\n",
    "Returning NaN for an empty array",
  ],
  evens: [
    [
      [[[]], []],
      [[[1, 3]], []],
      [[[-2, 0, 7]], [-2, 0]],
    ],
    "function evens(nums) {\n  return nums.filter((n) => n % 2 === 0);\n}\n",
    "Changing the original array",
  ],
  spread: [
    [
      [[[-5, 5]], 10],
      [[[3, 3, 3]], 0],
    ],
    "function spread(nums) {\n  return Math.max(...nums) - Math.min(...nums);\n}\n",
    "Starting the smallest at 0, which is wrong for positive numbers",
  ],
  "count-of": [
    [
      [[[], 1], 0],
      [[[true, false, true], true], 2],
    ],
    "function countOf(items, value) {\n  return items.filter((item) => item === value).length;\n}\n",
    'Using == so 1 and "1" match',
  ],
  intersection: [
    [
      [[[5, 1, 5], [5]], [5]],
      [[[], [1]], []],
      [
        [
          [3, 2, 1],
          [1, 2, 3],
        ],
        [3, 2, 1],
      ],
    ],
    "function common(a, b) {\n  const inB = new Set(b);\n  const kept = new Set();\n  for (const value of a) if (inB.has(value)) kept.add(value);\n  return [...kept];\n}\n",
    "Keeping repeats of the same value",
  ],
  "move-zeros": [
    [
      [[[0]], [0]],
      [[[1, 2]], [1, 2]],
      [[[0, 0, 1]], [1, 0, 0]],
    ],
    "function moveZeros(nums) {\n  return [...nums.filter((n) => n !== 0), ...nums.filter((n) => n === 0)];\n}\n",
    "Sorting, which changes the order of the other numbers",
  ],
  "pair-count": [
    [
      [[[], 5], 0],
      [[[2, 4, 3, 3], 6], 2],
      [[[0, 0, 0, 0], 0], 6],
    ],
    "function pairCount(nums, target) {\n  const seen = new Map();\n  let count = 0;\n  for (const n of nums) {\n    count += seen.get(target - n) ?? 0;\n    seen.set(n, (seen.get(n) ?? 0) + 1);\n  }\n  return count;\n}\n",
    "Pairing a number with itself",
  ],
  "running-sum": [
    [
      [[[]], []],
      [[[5]], [5]],
      [[[3, -3, 3]], [3, 0, 3]],
    ],
    "function runningSum(nums) {\n  let total = 0;\n  return nums.map((n) => (total += n));\n}\n",
    "Pushing the total before adding the number",
  ],
  transpose: [
    [
      [[[[1]]], [[1]]],
      [[[[1, 2]]], [[1], [2]]],
      [[[[1], [2], [3]]], [[1, 2, 3]]],
    ],
    "function transpose(matrix) {\n  return matrix[0].map((_, c) => matrix.map((row) => row[c]));\n}\n",
    "Assuming the matrix is square",
  ],
  "diagonal-sum": [
    [
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
        ],
        10,
      ],
      [
        [
          [
            [1, 1, 1],
            [1, 1, 1],
            [1, 1, 1],
          ],
        ],
        5,
      ],
    ],
    "function diagonalSum(grid) {\n  const n = grid.length;\n  let total = 0;\n  for (let i = 0; i < n; i++) {\n    total += grid[i][i];\n    if (i !== n - 1 - i) total += grid[i][n - 1 - i];\n  }\n  return total;\n}\n",
    "Counting the centre twice",
  ],
  "word-frequency": [
    [
      [["a A a"], { a: 3 }],
      [["Go"], { go: 1 }],
    ],
    'function wordFrequency(text) {\n  const counts = {};\n  for (const word of text.toLowerCase().split(" ")) counts[word] = (counts[word] ?? 0) + 1;\n  return counts;\n}\n',
    "Counting The and the as different words",
  ],
  invert: [
    [
      [[{}], {}],
      [[{ one: "1", two: "2" }], { "1": "one", "2": "two" }],
    ],
    "function invert(obj) {\n  return Object.fromEntries(Object.entries(obj).map(([key, value]) => [value, key]));\n}\n",
    "Changing the original object",
  ],
  "most-frequent": [
    [
      [[[7]], 7],
      [[[1, 2, 2, 1, 1]], 1],
      [[["x", "y", "y", "x"]], "y"],
    ],
    "function mostFrequent(items) {\n  const counts = new Map();\n  let best;\n  let bestCount = 0;\n  for (const item of items) {\n    const count = (counts.get(item) ?? 0) + 1;\n    counts.set(item, count);\n    if (count > bestCount) {\n      best = item;\n      bestCount = count;\n    }\n  }\n  return best;\n}\n",
    "Breaking ties by which value appears first, not which reaches the count first",
  ],
  "group-anagrams": [
    [
      [[[]], []],
      [[["a"]], [["a"]]],
      [
        [["abc", "bca", "xyz", "cab", "zyx"]],
        [
          ["abc", "bca", "cab"],
          ["xyz", "zyx"],
        ],
      ],
    ],
    'function groupAnagrams(words) {\n  const groups = new Map();\n  for (const word of words) {\n    const key = [...word].sort().join("");\n    if (!groups.has(key)) groups.set(key, []);\n    groups.get(key).push(word);\n  }\n  return [...groups.values()];\n}\n',
    "Using a plain object, which can reorder keys",
  ],
  "stock-profit": [
    [
      [[[1, 2]], 1],
      [[[2, 4, 1]], 2],
      [[[]], 0],
      [[[3, 3, 5, 0, 0, 3, 1, 4]], 4],
    ],
    "function maxProfit(prices) {\n  let lowest = Infinity;\n  let best = 0;\n  for (const price of prices) {\n    lowest = Math.min(lowest, price);\n    best = Math.max(best, price - lowest);\n  }\n  return best;\n}\n",
    "Selling before buying, by taking the highest minus the lowest anywhere",
  ],
  stairs: [
    [
      [[1], 1],
      [[2], 2],
      [[10], 89],
      [[45], 1836311903],
    ],
    "function ways(n) {\n  let a = 1;\n  let b = 1;\n  for (let i = 2; i <= n; i++) [a, b] = [b, a + b];\n  return b;\n}\n",
    "Recursing without remembering, which is far too slow for 45",
  ],
  "max-depth": [
    [
      [["()"], 1],
      [[""], 0],
      [["((()))()"], 3],
    ],
    'function maxDepth(text) {\n  let depth = 0;\n  let best = 0;\n  for (const ch of text) {\n    if (ch === "(") best = Math.max(best, ++depth);\n    else if (ch === ")") depth--;\n  }\n  return best;\n}\n',
    "Counting every bracket instead of the nesting",
  ],
  "bubble-sort": [
    [
      [[[]], []],
      [[[3, 3, 1]], [1, 3, 3]],
      [[[-1, 10, 0]], [-1, 0, 10]],
    ],
    "function bubbleSort(nums) {\n  const out = [...nums];\n  let swapped = true;\n  while (swapped) {\n    swapped = false;\n    for (let i = 0; i + 1 < out.length; i++) {\n      if (out[i] > out[i + 1]) {\n        [out[i], out[i + 1]] = [out[i + 1], out[i]];\n        swapped = true;\n      }\n    }\n  }\n  return out;\n}\n",
    "Stopping after one pass",
  ],
  "kth-largest": [
    [
      [[[1], 1], 1],
      [[[7, 7, 7, 1], 4], 1],
      [[[5, 9, 2], 3], 2],
    ],
    "function kthLargest(nums, k) {\n  return [...nums].sort((a, b) => b - a)[k - 1];\n}\n",
    "Sorting without a compare function, which sorts as text",
  ],
  power: [
    [
      [[3, 3], 27],
      [[-2, 3], -8],
      [[7, 1], 7],
    ],
    "function power(base, exp) {\n  return exp === 0 ? 1 : base * power(base, exp - 1);\n}\n",
    "Missing the base case, so it never stops",
  ],
  "count-leaves": [
    [
      [[[]], 0],
      [[["a", ["b"], [["c", ["d"]]]]], 4],
    ],
    "function countValues(items) {\n  let total = 0;\n  for (const item of items) total += Array.isArray(item) ? countValues(item) : 1;\n  return total;\n}\n",
    "Counting the arrays themselves",
  ],
  "rle-decode": [
    [
      [[""], ""],
      [["z1"], "z"],
      [["a12"], "aaaaaaaaaaaa"],
      [["a1b2c3"], "abbccc"],
    ],
    "function decode(text) {\n  return text.replace(/([a-z])(\\d+)/g, (_, letter, count) => letter.repeat(Number(count)));\n}\n",
    "Reading only one digit, so a12 becomes a and a 2",
  ],
});
