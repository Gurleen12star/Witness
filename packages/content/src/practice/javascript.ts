import type { Task } from "@witness/shared";
import { fnTask } from "./build.js";

/** JavaScript practice: one function each, from first steps to classic interview problems. */
export const jsPractice: Task[] = [
  fnTask({
    slug: "celsius",
    title: "Fever check",
    difficulty: "easy",
    tags: ["numbers"],
    text: [
      "Witty's thermometer shows Celsius, but the clinic's chart is in Fahrenheit. Write `toFahrenheit(celsius)` that returns the temperature in Fahrenheit, rounded to one decimal place.",
      "Fahrenheit is Celsius times 9, divided by 5, plus 32.",
    ],
    fn: "toFahrenheit",
    params: "celsius",
    examples: [
      [[37], 98.6],
      [[0], 32],
    ],
    hints: [
      "Work out the formula first, then round the answer.",
      "To round to one decimal place: multiply by 10, round, divide by 10.",
      "Math.round(value * 10) / 10, where value is celsius * 9 / 5 + 32.",
    ],
  }),
  fnTask({
    slug: "even-odd",
    title: "Even or odd",
    difficulty: "easy",
    tags: ["numbers", "conditions"],
    text: ['Write `parity(n)` that returns the string `"even"` or `"odd"` for a whole number n.'],
    fn: "parity",
    params: "n",
    examples: [
      [[4], "even"],
      [[7], "odd"],
    ],
    hints: [
      "A number is even when 2 divides it with nothing left over.",
      "The % operator gives the remainder of a division.",
      'If n % 2 === 0 return "even", otherwise "odd". Mind negative numbers: -3 % 2 is -1.',
    ],
  }),
  fnTask({
    slug: "max-of-three",
    title: "Topper of three",
    difficulty: "easy",
    tags: ["conditions"],
    text: [
      "Write `maxOfThree(a, b, c)` that returns the largest of three numbers, without using `Math.max`.",
    ],
    fn: "maxOfThree",
    params: "a, b, c",
    examples: [
      [[3, 9, 4], 9],
      [[-1, -5, -2], -1],
    ],
    hints: [
      "Keep the biggest one seen so far.",
      "Start with a, then compare it with b, then with c.",
      "let best = a; if (b > best) best = b; if (c > best) best = c; return best;",
    ],
  }),
  fnTask({
    slug: "reverse-string",
    title: "Mirror words",
    difficulty: "easy",
    tags: ["strings", "loops"],
    text: ["Write `reverse(text)` that returns the text written backwards."],
    fn: "reverse",
    params: "text",
    examples: [
      [["witty"], "yttiw"],
      [[""], ""],
    ],
    hints: [
      "Build a new string from the last character to the first.",
      "A loop from text.length - 1 down to 0 visits the characters backwards.",
      'Or: text.split("") makes an array, .reverse() turns it round, .join("") makes a string again.',
    ],
  }),
  fnTask({
    slug: "count-vowels",
    title: "Count the vowels",
    difficulty: "easy",
    tags: ["strings", "loops"],
    text: [
      "Write `countVowels(text)` that returns how many vowels (a, e, i, o, u, in either case) the text has.",
    ],
    fn: "countVowels",
    params: "text",
    examples: [
      [["Namaste"], 3],
      [["RHYTHM"], 0],
    ],
    hints: [
      "Look at each character and count the ones that are vowels.",
      "Make the text lower case first, so you only compare with five letters.",
      '"aeiou".includes(character) tells you whether a character is a vowel.',
    ],
  }),
  fnTask({
    slug: "fizzbuzz",
    title: "FizzBuzz",
    difficulty: "easy",
    tags: ["loops", "conditions", "arrays"],
    text: [
      'Write `fizzBuzz(n)` that returns an array of strings for the numbers 1 to n. A number divisible by 3 becomes `"Fizz"`, by 5 becomes `"Buzz"`, by both becomes `"FizzBuzz"`, and any other number is written as itself.',
    ],
    fn: "fizzBuzz",
    params: "n",
    examples: [[[5], ["1", "2", "Fizz", "4", "Buzz"]]],
    hints: [
      "Loop from 1 to n and push one string each round.",
      'Check "divisible by both" first, or it will never be reached.',
      "i % 15 === 0 means divisible by both 3 and 5. String(i) writes the number as text.",
    ],
  }),
  fnTask({
    slug: "sum-array",
    title: "Total marks",
    difficulty: "easy",
    tags: ["arrays", "loops"],
    text: [
      "Write `total(marks)` that returns the sum of the numbers in an array. An empty array totals 0.",
    ],
    fn: "total",
    params: "marks",
    examples: [
      [[[80, 92, 75]], 247],
      [[[]], 0],
    ],
    hints: [
      "Keep a running total that starts at 0.",
      "Add each number to it in a for...of loop.",
      "Or use marks.reduce((sum, mark) => sum + mark, 0).",
    ],
  }),
  fnTask({
    slug: "factorial",
    title: "Factorial",
    difficulty: "easy",
    tags: ["loops", "math"],
    text: ["Write `factorial(n)` that returns n! = 1 × 2 × … × n. The factorial of 0 is 1."],
    fn: "factorial",
    params: "n",
    examples: [
      [[5], 120],
      [[0], 1],
    ],
    hints: [
      "Start with 1 and multiply as you go.",
      "Multiply by every number from 2 up to n.",
      "let result = 1; for (let i = 2; i <= n; i++) result *= i; return result;",
    ],
  }),
  fnTask({
    slug: "longest-word",
    title: "Longest word",
    difficulty: "easy",
    tags: ["strings", "arrays"],
    text: [
      "Write `longestWord(sentence)` that returns the longest word in a sentence of words separated by single spaces. If two words tie, return the first.",
    ],
    fn: "longestWord",
    params: "sentence",
    examples: [
      [["I love writing JavaScript"], "JavaScript"],
      [["cat dog"], "cat"],
    ],
    hints: [
      "Split the sentence into words, then keep the longest seen so far.",
      "Only replace your answer when a word is strictly longer, so ties keep the first.",
      'sentence.split(" ") gives the words.',
    ],
  }),
  fnTask({
    slug: "palindrome",
    title: "Palindrome check",
    difficulty: "medium",
    tags: ["strings"],
    text: [
      "Write `isPalindrome(text)` that returns true when the text reads the same forwards and backwards, ignoring case and anything that isn't a letter or a digit.",
    ],
    fn: "isPalindrome",
    params: "text",
    examples: [
      [["Malayalam"], true],
      [["Never odd or even!"], true],
      [["Witness"], false],
    ],
    hints: [
      "Clean the text first: lower case, letters and digits only.",
      'text.toLowerCase().replace(/[^a-z0-9]/g, "") keeps only letters and digits.',
      "Then compare the cleaned text with its reverse, or compare characters from both ends.",
    ],
  }),
  fnTask({
    slug: "second-largest",
    title: "Runner-up",
    difficulty: "medium",
    tags: ["arrays"],
    text: [
      "Write `secondLargest(nums)` that returns the second largest **different** value in the array, or `null` if there isn't one.",
    ],
    fn: "secondLargest",
    params: "nums",
    examples: [
      [[[4, 9, 7, 9]], 7, "9 is the largest; the next different value is 7."],
      [[[5, 5]], null],
    ],
    hints: [
      "Track two values: the largest and the second largest.",
      "When a number beats the largest, the old largest becomes second. Skip numbers equal to the largest.",
      "Start both at -Infinity, and return null if second is still -Infinity at the end.",
    ],
  }),
  fnTask({
    slug: "unique",
    title: "Remove duplicates",
    difficulty: "medium",
    tags: ["arrays", "sets"],
    text: [
      "Write `unique(items)` that returns a new array with each value once, in the order it first appeared.",
    ],
    fn: "unique",
    params: "items",
    examples: [[[[3, 1, 3, 2, 1]], [3, 1, 2]]],
    hints: [
      "Remember what you've already seen.",
      "A Set remembers values and answers .has(value) quickly.",
      "Or in one line: [...new Set(items)] keeps first appearances in order.",
    ],
  }),
  fnTask({
    slug: "two-sum",
    title: "Two sum",
    difficulty: "medium",
    tags: ["arrays", "maps"],
    text: [
      "Write `twoSum(nums, target)` that returns the positions `[i, j]` (with i < j) of two numbers that add up to target. Exactly one pair does.",
      "Try for one pass through the array instead of checking every pair.",
    ],
    fn: "twoSum",
    params: "nums, target",
    examples: [
      [
        [[2, 7, 11, 15], 9],
        [0, 1],
      ],
      [
        [[3, 2, 4], 6],
        [1, 2],
      ],
    ],
    hints: [
      "For each number, the partner you need is target minus that number.",
      "Keep a Map from each number seen so far to its position.",
      "If the map already has target - nums[j], answer [map.get(target - nums[j]), j]; otherwise store nums[j].",
    ],
  }),
  fnTask({
    slug: "title-case",
    title: "Title case",
    difficulty: "medium",
    tags: ["strings"],
    text: [
      "Write `titleCase(text)` that capitalises the first letter of every word and makes the rest lower case. Words are separated by single spaces.",
    ],
    fn: "titleCase",
    params: "text",
    examples: [[["hELLO from witty"], "Hello From Witty"]],
    hints: [
      "Split into words, change each word, join them back with spaces.",
      "word[0].toUpperCase() is the first letter in capitals; word.slice(1).toLowerCase() is the rest.",
      'text.split(" ").map(...).join(" ").',
    ],
  }),
  fnTask({
    slug: "char-count",
    title: "Letter count",
    difficulty: "medium",
    tags: ["strings", "objects"],
    text: [
      "Write `letterCount(word)` that returns an object with how many times each character appears.",
    ],
    fn: "letterCount",
    params: "word",
    examples: [[["banana"], { b: 1, a: 3, n: 2 }]],
    hints: [
      "Start with an empty object and add to it for each character.",
      "counts[ch] is undefined the first time you see ch.",
      "counts[ch] = (counts[ch] ?? 0) + 1;",
    ],
  }),
  fnTask({
    slug: "anagram",
    title: "Anagrams",
    difficulty: "medium",
    tags: ["strings", "sorting"],
    text: [
      "Write `isAnagram(a, b)` that returns true when the two words use exactly the same letters the same number of times. Ignore case.",
    ],
    fn: "isAnagram",
    params: "a, b",
    examples: [
      [["Listen", "Silent"], true],
      [["apple", "paper"], false],
    ],
    hints: [
      "Two anagrams look the same once their letters are sorted.",
      "Lower case, split into letters, sort, join.",
      "Compare the two sorted strings with ===.",
    ],
  }),
  fnTask({
    slug: "fibonacci",
    title: "Fibonacci",
    difficulty: "medium",
    tags: ["loops", "math"],
    text: [
      "In the Fibonacci sequence 0, 1, 1, 2, 3, 5, 8, … each number is the sum of the two before it. Write `fib(n)` that returns the number at position n, counting from 0. It must be quick for n up to 70.",
    ],
    fn: "fib",
    params: "n",
    examples: [
      [[0], 0],
      [[6], 8],
    ],
    hints: [
      "Calling fib twice inside itself is far too slow for n = 70.",
      "Keep only the last two numbers and step forward n times.",
      "let a = 0, b = 1; repeat n times: [a, b] = [b, a + b]; then return a.",
    ],
  }),
  fnTask({
    slug: "is-prime",
    title: "Prime or not",
    difficulty: "medium",
    tags: ["math", "loops"],
    text: [
      "Write `isPrime(n)` that returns true when n is a prime number: a whole number above 1 that only 1 and itself divide.",
    ],
    fn: "isPrime",
    params: "n",
    examples: [
      [[7], true],
      [[1], false],
      [[21], false],
    ],
    hints: [
      "Numbers below 2 are never prime.",
      "Try dividing by every number from 2 upwards. Any divisor means it isn't prime.",
      "You can stop at the square root: for (let d = 2; d * d <= n; d++).",
    ],
  }),
  fnTask({
    slug: "gcd",
    title: "Greatest common divisor",
    difficulty: "medium",
    tags: ["math", "recursion"],
    text: [
      "Write `gcd(a, b)` that returns the largest number dividing both a and b (both positive whole numbers).",
    ],
    fn: "gcd",
    params: "a, b",
    examples: [
      [[12, 18], 6],
      [[7, 5], 1],
    ],
    hints: [
      "Euclid's idea: gcd(a, b) is the same as gcd(b, a % b).",
      "When b reaches 0, the answer is a.",
      "while (b !== 0) [a, b] = [b, a % b]; return a;",
    ],
  }),
  fnTask({
    slug: "chunk",
    title: "Split into groups",
    difficulty: "medium",
    tags: ["arrays"],
    text: [
      "Write `chunk(items, size)` that splits an array into groups of `size`. The last group may be smaller.",
    ],
    fn: "chunk",
    params: "items, size",
    examples: [
      [
        [[1, 2, 3, 4, 5], 2],
        [[1, 2], [3, 4], [5]],
      ],
    ],
    hints: [
      "Step through the array size places at a time.",
      "items.slice(i, i + size) is one group.",
      "for (let i = 0; i < items.length; i += size) groups.push(items.slice(i, i + size));",
    ],
  }),
  fnTask({
    slug: "rotate",
    title: "Rotate the queue",
    difficulty: "medium",
    tags: ["arrays"],
    text: [
      "Write `rotate(items, k)` that moves the array k places to the right: the last k items come to the front. k can be larger than the array's length.",
    ],
    fn: "rotate",
    params: "items, k",
    examples: [
      [
        [[1, 2, 3, 4, 5], 2],
        [4, 5, 1, 2, 3],
      ],
      [[[1, 2, 3], 4], [3, 1, 2], "Rotating 3 items by 3 changes nothing, so 4 is the same as 1."],
    ],
    hints: [
      "Rotating by the array's length gives the same array back.",
      "Use k % items.length, and mind an empty array.",
      "Then the answer is the last k items followed by the rest: slice twice and join them.",
    ],
  }),
  fnTask({
    slug: "missing-number",
    title: "The missing roll number",
    difficulty: "medium",
    tags: ["arrays", "math"],
    text: [
      "The roll numbers 0 to n were handed out, but one is missing from the list. Write `missing(rolls)` that returns it. The list has n numbers in any order.",
    ],
    fn: "missing",
    params: "rolls",
    examples: [
      [[[3, 0, 1]], 2],
      [[[0, 1]], 2],
    ],
    hints: [
      "If nothing were missing, what would the numbers add up to?",
      "0 + 1 + … + n is n × (n + 1) / 2, with n = rolls.length.",
      "The missing number is that total minus the sum of the list.",
    ],
  }),
  fnTask({
    slug: "compress",
    title: "Squeeze the string",
    difficulty: "medium",
    tags: ["strings"],
    text: [
      "Write `compress(text)` that writes each run of the same character as the character and the length of the run.",
    ],
    fn: "compress",
    params: "text",
    examples: [
      [["aaabcc"], "a3b1c2"],
      [[""], ""],
    ],
    hints: [
      "Walk through the text counting how long the current run is.",
      "When the character changes (or the text ends), write the run out and start a new count.",
      "Compare text[i] with text[i + 1]; text[text.length] is undefined, which ends the last run.",
    ],
  }),
  fnTask({
    slug: "binary-search",
    title: "Binary search",
    difficulty: "medium",
    tags: ["arrays", "searching"],
    text: [
      "Write `search(sorted, target)` that returns the position of target in a sorted array, or -1 if it isn't there. Halve the part you look at each step instead of checking every item.",
    ],
    fn: "search",
    params: "sorted, target",
    examples: [
      [[[1, 3, 5, 7, 9, 11], 7], 3],
      [[[1, 3, 5], 4], -1],
    ],
    hints: [
      "Keep two ends, low and high, of the part that could still hold the target.",
      "Look at the middle. If it's too small, the target is to the right; too big, to the left.",
      "while (low <= high) { const mid = Math.floor((low + high) / 2); ... }",
    ],
  }),
  fnTask({
    slug: "merge-sorted",
    title: "Merge two sorted lists",
    difficulty: "medium",
    tags: ["arrays", "sorting"],
    text: [
      "Write `merge(a, b)` that joins two sorted arrays into one sorted array, in a single pass (don't sort the result).",
    ],
    fn: "merge",
    params: "a, b",
    examples: [
      [
        [
          [1, 4, 9],
          [2, 3, 10],
        ],
        [1, 2, 3, 4, 9, 10],
      ],
    ],
    hints: [
      "Keep one position in each array.",
      "Take the smaller of the two front items, and move that array's position on.",
      "When one array runs out, add the rest of the other.",
    ],
  }),
  fnTask({
    slug: "group-by-city",
    title: "Students by city",
    difficulty: "hard",
    tags: ["objects", "arrays"],
    text: [
      'Each student is an object like `{ name: "Asha", city: "Pune" }`. Write `byCity(students)` that returns an object mapping each city to the names of its students, in the order they appear.',
    ],
    fn: "byCity",
    params: "students",
    examples: [
      [
        [
          [
            { name: "Asha", city: "Pune" },
            { name: "Ravi", city: "Delhi" },
            { name: "Meena", city: "Pune" },
          ],
        ],
        { Pune: ["Asha", "Meena"], Delhi: ["Ravi"] },
      ],
    ],
    hints: [
      "Start with an empty object; each city gets an array.",
      "The first time a city appears, make its array.",
      "(groups[s.city] ??= []).push(s.name);",
    ],
  }),
  fnTask({
    slug: "brackets",
    title: "Balanced brackets",
    difficulty: "hard",
    tags: ["strings", "stacks"],
    text: [
      "Write `balanced(text)` that returns true when every `(`, `[` and `{` is closed by the right bracket in the right order. Other characters don't matter.",
    ],
    fn: "balanced",
    params: "text",
    examples: [
      [["{[()]}"], true],
      [["([)]"], false],
      [["if (a[0]) { b(); }"], true],
    ],
    hints: [
      'The most recently opened bracket must be closed first. What remembers "most recent first"?',
      "Push each opening bracket onto an array; on a closing bracket, pop and check they match.",
      "At the end the array must be empty, or something was never closed.",
    ],
  }),
  fnTask({
    slug: "flatten",
    title: "Flatten nested lists",
    difficulty: "hard",
    tags: ["arrays", "recursion"],
    text: [
      "Write `flatten(items)` that returns all the values of a nested array in one flat array, however deep the nesting goes. Don't use `.flat`.",
    ],
    fn: "flatten",
    params: "items",
    examples: [[[[1, [2, [3, [4]], 5]]], [1, 2, 3, 4, 5]]],
    hints: [
      "An item is either a value, or another array to flatten the same way.",
      "Array.isArray(item) tells the two apart.",
      "For an array, call flatten on it and push everything it gives back.",
    ],
  }),
  fnTask({
    slug: "roman",
    title: "Roman numerals",
    difficulty: "hard",
    tags: ["strings", "maps"],
    text: [
      "Write `fromRoman(numeral)` that turns a Roman numeral (I, V, X, L, C, D, M) into a number. A smaller symbol before a larger one is taken away, as in IV = 4 and XC = 90.",
    ],
    fn: "fromRoman",
    params: "numeral",
    examples: [
      [["XIV"], 14],
      [["MCMXCIV"], 1994],
    ],
    hints: [
      "Give each symbol its value with an object.",
      "Go left to right. If a symbol is smaller than the one after it, subtract it; otherwise add it.",
      "values[numeral[i]] < values[numeral[i + 1]] means subtract.",
    ],
  }),
  fnTask({
    slug: "max-subarray",
    title: "Best run of days",
    difficulty: "hard",
    tags: ["arrays", "dynamic programming"],
    text: [
      "A stall's daily profit (negative for a loss) is in an array. Write `bestRun(profits)` that returns the largest total of any run of one or more days in a row.",
    ],
    fn: "bestRun",
    params: "profits",
    examples: [
      [[[-2, 1, -3, 4, -1, 2, 1, -5, 4]], 6, "4, -1, 2, 1 adds up to 6."],
      [[[-3, -1, -2]], -1],
    ],
    hints: [
      "Checking every run is slow. Can you decide, day by day, whether to carry on or start again?",
      "If the run so far is negative, it only drags the next day down: start a new run there.",
      "current = Math.max(day, current + day); best = Math.max(best, current); start both at the first day.",
    ],
  }),
];
