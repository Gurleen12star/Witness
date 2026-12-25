import type { Experiment } from "./types.js";

/** Written by `pnpm gen:college` from packages/content/college: don't edit. */
export const EXPERIMENTS: Experiment[] = [
  {
    id: "largest-three",
    title: "Find the largest of three numbers",
    subject: "C programming",
    language: "c",
    keys: [
      "largest of three",
      "greatest of three",
      "biggest of three",
      "largest among three",
      "greatest among three",
      "maximum of three",
    ],
    aim: "To write a program that reads three numbers and prints the largest of them.",
    theory:
      "A decision compares values and chooses what runs next. With three numbers it's enough to compare each with the best one found so far: start with the first as the best, then let the second and the third replace it if they are larger. This works for equal numbers too, and the same idea finds the largest of any number of values.",
    steps: [
      "Start",
      "Read three numbers a, b and c",
      "Take max = a",
      "If b is larger than max, set max = b",
      "If c is larger than max, set max = c",
      "Print max",
      "Stop",
    ],
    cost: "2 comparisons, always; no extra memory.",
    code: '#include <stdio.h>\n\nint main() {\n    int a, b, c;\n    scanf("%d %d %d", &a, &b, &c);\n    int max = a;\n    if (b > max) max = b;\n    if (c > max) max = c;\n    printf("Largest: %d\\n", max);\n    return 0;\n}\n',
    tries: [
      { input: "12 45 30\n", output: "Largest: 45\n" },
      { input: "7 7 7\n", output: "Largest: 7\n" },
      { input: "-5 -2 -9\n", output: "Largest: -2\n" },
    ],
    learn: [
      "Use if to choose between values",
      "Keep the best value so far",
      "Test equal and negative numbers",
    ],
    viva: [
      {
        question: "Why does your program start with max = a and not max = 0?",
        points: [
          {
            label: "all numbers may be negative",
            any: ["negative", "below zero", "less than zero", "minus"],
          },
          {
            label: "0 might not be one of the numbers",
            any: [
              "nobody typed",
              "typed it",
              "not one",
              "not in",
              "wrong",
              "never entered",
              "isn't there",
            ],
          },
        ],
        model:
          "If all three are negative, 0 would win although nobody typed it. Starting with a real value is always safe.",
      },
      {
        question: "What changes if there are 100 numbers instead of three?",
        points: [
          { label: "a loop instead of more ifs", any: ["loop", "for", "while", "repeat*"] },
          { label: "the same comparison inside", any: ["same", "compare*", "max", "each"] },
        ],
        model:
          "The comparison stays; it goes into a loop that reads each number and keeps the largest so far.",
      },
    ],
  },
  {
    id: "even-odd",
    title: "Check whether a number is even or odd",
    subject: "C programming",
    language: "c",
    keys: ["even or odd", "odd or even", "even odd", "odd even"],
    aim: "To write a program that reads a whole number and says whether it is even or odd.",
    theory:
      "A number is even when dividing it by 2 leaves nothing over. In C the operator % gives the remainder, so n % 2 is 0 for even numbers. For a negative odd number the remainder is -1, not 1; that's why the test compares with 0.",
    steps: [
      "Start",
      "Read a number n",
      "Find the remainder of n divided by 2",
      "If the remainder is 0, print Even",
      "Otherwise print Odd",
      "Stop",
    ],
    cost: "One division; no extra memory.",
    code: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    if (n % 2 == 0)\n        printf("%d is Even\\n", n);\n    else\n        printf("%d is Odd\\n", n);\n    return 0;\n}\n',
    tries: [
      { input: "8\n", output: "8 is Even\n" },
      { input: "15\n", output: "15 is Odd\n" },
      { input: "0\n", output: "0 is Even\n" },
      { input: "-7\n", output: "-7 is Odd\n" },
    ],
    learn: [
      "Use the remainder operator",
      "Write an if with else",
      "Know what happens with 0 and negatives",
    ],
    viva: [
      {
        question: "Is 0 even or odd, and what does your program say?",
        points: [
          { label: "0 is even", any: ["even"] },
          { label: "0 divided by 2 leaves nothing", any: ["remainder", "divide*", "0", "nothing"] },
        ],
        model: "Even: 0 divided by 2 leaves no remainder, so the first branch prints Even.",
      },
      {
        question: "Why do you compare with 0 and not with 1?",
        points: [
          { label: "negative odd numbers give -1", any: ["negative", "-1", "minus"] },
          {
            label: "0 is right in every case",
            any: ["all numbers", "right for", "always", "every", "safe", "correct"],
          },
        ],
        model:
          "In C, -7 % 2 is -1, so a test for 1 would call -7 even. Testing for 0 is right for all numbers.",
      },
    ],
  },
  {
    id: "swap",
    title: "Swap two numbers with and without a third variable",
    subject: "C programming",
    language: "c",
    keys: ["swap two", "swapping", "interchange two", "exchange two", "swap of two"],
    aim: "To exchange the values of two variables, first with a helper variable and then without one.",
    theory:
      "A variable holds one value; writing a new one destroys the old. So one value must be kept somewhere before it's overwritten: in a third variable, or hidden in a sum. With a sum, a = a + b holds both values, and each can be taken out again. The sum can overflow for very large numbers, so programs normally use the helper.",
    steps: [
      "Start",
      "Read a and b",
      "Put a into temp",
      "Put b into a",
      "Put temp into b",
      "Print a and b",
      "Now a = a + b, then b = a - b, then a = a - b",
      "Print a and b",
      "Stop",
    ],
    cost: "3 assignments; one extra variable, or none.",
    code: '#include <stdio.h>\n\nint main() {\n    int a, b;\n    scanf("%d %d", &a, &b);\n    int temp = a;\n    a = b;\n    b = temp;\n    printf("With a helper: %d %d\\n", a, b);\n    a = a + b;\n    b = a - b;\n    a = a - b;\n    printf("Swapped back: %d %d\\n", a, b);\n    return 0;\n}\n',
    tries: [
      { input: "10 20\n", output: "With a helper: 20 10\nSwapped back: 10 20\n" },
      { input: "-3 8\n", output: "With a helper: 8 -3\nSwapped back: -3 8\n" },
      { input: "5 5\n", output: "With a helper: 5 5\nSwapped back: 5 5\n" },
    ],
    learn: [
      "Know that assignment overwrites",
      "Trace values line by line",
      "Weigh a trick against a clear way",
    ],
    viva: [
      {
        question: "What happens if you write a = b; b = a; without a helper?",
        points: [
          { label: "the old a is lost", any: ["lost", "overwrit*", "gone", "destroy*"] },
          { label: "both hold b", any: ["both", "same", "b"] },
        ],
        model:
          "After a = b the old value of a is gone, so b = a gives b its own value. Both hold b.",
      },
      {
        question: "What is the danger of swapping with a sum?",
        points: [
          {
            label: "the sum may be too large for the type",
            any: ["overflow", "too large", "large", "limit", "range"],
          },
          { label: "a helper is clearer", any: ["clear*", "helper", "temp", "safe*"] },
        ],
        model:
          "For large numbers a + b doesn't fit into an int, which is undefined behaviour in C. A helper variable is safe and easier to read.",
      },
    ],
  },
  {
    id: "simple-interest",
    title: "Calculate simple interest",
    subject: "C programming",
    language: "c",
    keys: ["simple interest", "calculate interest"],
    aim: "To read principal, rate and time and calculate the simple interest and the total amount.",
    theory:
      "Simple interest is paid only on the money first deposited: SI = P x R x T / 100, with the rate in percent for a year and the time in years. The amounts have paise, so they're stored as float or double, and %.2f prints two digits after the point.",
    steps: [
      "Start",
      "Read principal p, rate r and time t",
      "Work out si = p * r * t / 100",
      "Work out total = p + si",
      "Print si and total",
      "Stop",
    ],
    cost: "A fixed number of operations.",
    code: '#include <stdio.h>\n\nint main() {\n    double p, r, t;\n    scanf("%lf %lf %lf", &p, &r, &t);\n    double si = p * r * t / 100;\n    printf("Interest: %.2f\\n", si);\n    printf("Total: %.2f\\n", p + si);\n    return 0;\n}\n',
    tries: [
      { input: "10000 7.5 2\n", output: "Interest: 1500.00\nTotal: 11500.00\n" },
      { input: "500 10 1\n", output: "Interest: 50.00\nTotal: 550.00\n" },
    ],
    learn: ["Turn a formula into code", "Choose a type for money", "Print with two decimals"],
    viva: [
      {
        question: "Why is p stored as a double and not as an int?",
        points: [
          { label: "parts of a rupee", any: ["paise", "decimal*", "point", "fraction*", "part*"] },
          {
            label: "whole numbers cut them off",
            any: ["cut*", "lose*", "lost", "truncat*", "integer"],
          },
        ],
        model:
          "Interest has parts of a rupee. With whole numbers C would cut everything after the point.",
      },
      {
        question: "How is compound interest different?",
        points: [
          {
            label: "interest on interest",
            any: ["interest on", "added", "grows", "on the interest"],
          },
          { label: "a power or a loop over the years", any: ["power", "pow", "loop", "year*"] },
        ],
        model:
          "The interest of each year is added to the principal and earns interest too: P x (1 + R/100) to the power T.",
      },
    ],
  },
  {
    id: "leap-year",
    title: "Check whether a year is a leap year",
    subject: "C programming",
    language: "c",
    keys: ["leap year"],
    aim: "To read a year and say whether it is a leap year.",
    theory:
      "The earth needs about 365.2422 days for a round, so a day is added every fourth year. That's slightly too much, so years divisible by 100 don't get it, except those divisible by 400. In code: (y % 4 == 0 && y % 100 != 0) || y % 400 == 0.",
    steps: [
      "Start",
      "Read the year y",
      "If y is divisible by 400, it's a leap year",
      "Otherwise, if it's divisible by 100, it isn't",
      "Otherwise, if it's divisible by 4, it is",
      "Otherwise it isn't",
      "Print the answer",
      "Stop",
    ],
    cost: "At most three divisions.",
    code: '#include <stdio.h>\n\nint main() {\n    int y;\n    scanf("%d", &y);\n    if ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0)\n        printf("%d is a leap year\\n", y);\n    else\n        printf("%d is not a leap year\\n", y);\n    return 0;\n}\n',
    tries: [
      { input: "2024\n", output: "2024 is a leap year\n" },
      { input: "1900\n", output: "1900 is not a leap year\n" },
      { input: "2000\n", output: "2000 is a leap year\n" },
      { input: "2027\n", output: "2027 is not a leap year\n" },
    ],
    learn: ["Combine conditions with && and ||", "Test the exceptions, not only the rule"],
    viva: [
      {
        question: "Why isn't 1900 a leap year although 4 divides it?",
        points: [
          { label: "divisible by 100", any: ["100", "hundred", "century"] },
          { label: "not by 400", any: ["400"] },
        ],
        model:
          "It's divisible by 100 but not by 400, and centuries only count when 400 divides them.",
      },
      {
        question: "Which four years would you test, and why those?",
        points: [
          { label: "one for each branch", any: ["each", "branch*", "case*", "every"] },
          { label: "2000 and 1900", any: ["2000", "1900"] },
        ],
        model:
          "2024 (divisible by 4), 2023 (not), 1900 (by 100) and 2000 (by 400): one for each way through the condition.",
      },
    ],
  },
  {
    id: "factorial",
    title: "Factorial of a number with a loop and with recursion",
    subject: "C programming",
    language: "c",
    keys: ["factorial"],
    aim: "To calculate n! with a loop and with a function that calls itself.",
    theory:
      "n! is the product 1 x 2 x ... x n, and 0! is 1. A loop multiplies step by step. The recursive form uses n! = n x (n-1)! and needs a base case that stops it. Factorials grow quickly: 13! no longer fits into 32 bits, 21! not into 64.",
    steps: [
      "Start",
      "Read n",
      "Set result = 1",
      "For i from 2 to n, multiply result by i",
      "Print result",
      "In the function: if n is 0 or 1, give back 1",
      "Otherwise give back n times the factorial of n - 1",
      "Print it",
      "Stop",
    ],
    cost: "n steps; the recursion also needs n calls on the stack.",
    code: '#include <stdio.h>\n\nlong long fact(int n) {\n    if (n <= 1) return 1;\n    return n * fact(n - 1);\n}\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    long long result = 1;\n    for (int i = 2; i <= n; i++)\n        result = result * i;\n    printf("Loop: %lld\\n", result);\n    printf("Recursion: %lld\\n", fact(n));\n    return 0;\n}\n',
    tries: [
      { input: "5\n", output: "Loop: 120\nRecursion: 120\n" },
      { input: "0\n", output: "Loop: 1\nRecursion: 1\n" },
      { input: "12\n", output: "Loop: 479001600\nRecursion: 479001600\n" },
    ],
    learn: [
      "Write a loop that builds a product",
      "Write a recursive function with a base case",
      "Know when a type is too small",
    ],
    viva: [
      {
        question: "What is the base case in your function, and what happens without it?",
        points: [
          { label: "n is 0 or 1 gives 1", any: ["0", "1", "one", "zero"] },
          {
            label: "it never stops, the stack overflows",
            any: ["stack", "never", "overflow*", "forever", "crash*"],
          },
        ],
        model:
          "For n <= 1 it gives back 1. Without it the function would call itself forever until the stack is full and the program crashes.",
      },
      {
        question: "Why long long and not int?",
        points: [
          {
            label: "it grows quickly",
            any: ["six billion", "billion", "grow*", "large", "big", "quick*"],
          },
          { label: "13! doesn't fit into an int", any: ["13", "overflow", "fit*", "32"] },
        ],
        model: "13! is over six billion and doesn't fit into 32 bits. long long holds up to 20!.",
      },
    ],
  },
  {
    id: "fibonacci",
    title: "Print the Fibonacci series",
    subject: "C programming",
    language: "c",
    keys: ["fibonacci"],
    aim: "To print the first n numbers of the Fibonacci series.",
    theory:
      "Each number is the sum of the two before it: 0, 1, 1, 2, 3, 5, 8. Two variables are enough: after printing, the second becomes the first and their sum the second. The short recursive version works the same values out again and again and gets very slow after about n = 40.",
    steps: [
      "Start",
      "Read n",
      "Set a = 0 and b = 1",
      "Repeat n times: print a, set next = a + b, set a = b, set b = next",
      "Stop",
    ],
    cost: "n steps and three variables; the plain recursion needs about 1.6 to the power n calls.",
    code: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    int a = 0, b = 1;\n    for (int i = 0; i < n; i++) {\n        printf("%d ", a);\n        int next = a + b;\n        a = b;\n        b = next;\n    }\n    printf("\\n");\n    return 0;\n}\n',
    tries: [
      { input: "8\n", output: "0 1 1 2 3 5 8 13 \n" },
      { input: "1\n", output: "0 \n" },
      { input: "12\n", output: "0 1 1 2 3 5 8 13 21 34 55 89 \n" },
    ],
    learn: ["Move values along in a loop", "Compare a loop with recursion"],
    viva: [
      {
        question: "Why must next be worked out before a changes?",
        points: [
          { label: "it needs the old a", any: ["old", "before", "both", "needs"] },
          {
            label: "otherwise the sum is wrong",
            any: ["b + b", "would be", "wrong", "lost", "overwrit*"],
          },
        ],
        model: "The sum needs the old a and the old b. If a changed first, the sum would be b + b.",
      },
      {
        question: "Why is the recursive version slow?",
        points: [
          {
            label: "the same values again and again",
            any: ["twice", "three times", "again", "repeat*", "same", "many times"],
          },
          { label: "the calls nearly double", any: ["double*", "exponential", "2^n", "grow*"] },
        ],
        model:
          "fib(5) asks for fib(3) twice, fib(2) three times and so on. The number of calls nearly doubles with each n.",
      },
    ],
  },
  {
    id: "prime",
    title: "Check whether a number is prime",
    subject: "C programming",
    language: "c",
    keys: ["prime number", "prime or not", "check prime", "is prime", "primes"],
    aim: "To read a number and find out whether it is prime.",
    theory:
      "A prime has exactly two divisors, 1 and itself. If n = a x b, one of the two is at most the square root of n, so it's enough to try divisors up to there. 1 is not prime, 2 is the only even one.",
    steps: [
      "Start",
      "Read n",
      "If n is less than 2, it isn't prime",
      "For i from 2 while i * i <= n: if i divides n, it isn't prime, stop the loop",
      "If no divisor was found, it is prime",
      "Print the answer",
      "Stop",
    ],
    cost: "At most the square root of n divisions.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, prime = 1;\n    scanf("%d", &n);\n    if (n < 2) prime = 0;\n    for (int i = 2; i * i <= n; i++) {\n        if (n % i == 0) {\n            prime = 0;\n            break;\n        }\n    }\n    if (prime)\n        printf("%d is prime\\n", n);\n    else\n        printf("%d is not prime\\n", n);\n    return 0;\n}\n',
    tries: [
      { input: "29\n", output: "29 is prime\n" },
      { input: "1\n", output: "1 is not prime\n" },
      { input: "91\n", output: "91 is not prime\n" },
      { input: "2\n", output: "2 is prime\n" },
    ],
    learn: ["Stop a loop early with break", "Shorten a search with a little maths", "Use a flag"],
    viva: [
      {
        question: "Why can the loop stop at the square root?",
        points: [
          { label: "divisors come in pairs", any: ["pair*", "other", "partner", "a x b", "both"] },
          { label: "one of the pair is at most the root", any: ["root", "smaller", "at most"] },
        ],
        model:
          "Divisors come in pairs whose product is n, so one of them is never above the root. If none is found by then, there is none.",
      },
      {
        question: "What does break do, and what if you left it out?",
        points: [
          { label: "it leaves the loop", any: ["leaves", "stop*", "end*", "exit*"] },
          {
            label: "the answer stays right but it takes longer",
            any: ["for nothing", "the same", "slow*", "longer", "same answer", "right", "waste*"],
          },
        ],
        model:
          "It ends the loop at the first divisor. Without it the answer would be the same, but the loop would go on for nothing.",
      },
    ],
  },
  {
    id: "palindrome-number",
    title: "Check whether a number is a palindrome",
    subject: "C programming",
    language: "c",
    keys: [
      "palindrome number",
      "number is palindrome",
      "palindrome or not",
      "reverse of a number",
      "reverse a number",
      "sum of digits",
    ],
    aim: "To reverse the digits of a number, find their sum, and check whether the number reads the same backwards.",
    theory:
      "n % 10 is the last digit and n / 10 removes it. Building the reverse means shifting what's there one place to the left (times 10) and adding the new digit. The original must be kept in a second variable because the loop uses n up.",
    steps: [
      "Start",
      "Read n and keep a copy",
      "Set rev = 0 and sum = 0",
      "While n is not 0: take digit = n % 10, set rev = rev * 10 + digit, add digit to sum, set n = n / 10",
      "Print rev and sum",
      "If rev equals the copy, print Palindrome, otherwise Not a palindrome",
      "Stop",
    ],
    cost: "One round for each digit.",
    code: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    int copy = n, rev = 0, sum = 0;\n    while (n != 0) {\n        int digit = n % 10;\n        rev = rev * 10 + digit;\n        sum = sum + digit;\n        n = n / 10;\n    }\n    printf("Reverse: %d\\n", rev);\n    printf("Sum of digits: %d\\n", sum);\n    if (rev == copy)\n        printf("Palindrome\\n");\n    else\n        printf("Not a palindrome\\n");\n    return 0;\n}\n',
    tries: [
      { input: "1221\n", output: "Reverse: 1221\nSum of digits: 6\nPalindrome\n" },
      { input: "450\n", output: "Reverse: 54\nSum of digits: 9\nNot a palindrome\n" },
      { input: "7\n", output: "Reverse: 7\nSum of digits: 7\nPalindrome\n" },
    ],
    learn: [
      "Take a number apart with % and /",
      "Build a number digit by digit",
      "Keep a copy before you change a value",
    ],
    viva: [
      {
        question: "Why do you keep a copy of n?",
        points: [
          { label: "the loop makes n 0", any: ["0", "zero", "changes", "used up", "loop"] },
          { label: "the comparison needs the original", any: ["compar*", "original", "end"] },
        ],
        model: "At the end of the loop n is 0. The comparison needs the number as it was typed.",
      },
      {
        question: "What is the reverse of 450, and why does it print 54?",
        points: [
          { label: "a leading zero has no value", any: ["zero", "0", "leading"] },
          { label: "numbers don't keep it", any: ["number*", "int*", "054", "text", "string"] },
        ],
        model:
          "The digits backwards are 054, and as a number that's 54. To keep the zero you'd reverse it as text.",
      },
    ],
  },
  {
    id: "armstrong",
    title: "Check whether a number is an Armstrong number",
    subject: "C programming",
    language: "c",
    keys: ["armstrong"],
    aim: "To check whether a number equals the sum of its digits, each raised to the number of digits.",
    theory:
      "153 has three digits and 1 + 125 + 27 = 153, so it's an Armstrong number. The program needs two passes over the digits: one to count them, one to add the powers. The power is worked out with a loop, because pow() gives a double that may be off by a tiny bit.",
    steps: [
      "Start",
      "Read n",
      "Count its digits d",
      "Set sum = 0",
      "For each digit: raise it to the power d and add it to sum",
      "If sum equals n, print Armstrong, otherwise Not Armstrong",
      "Stop",
    ],
    cost: "d rounds, each with d multiplications.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, d = 0, sum = 0;\n    scanf("%d", &n);\n    for (int t = n; t > 0; t /= 10) d++;\n    for (int t = n; t > 0; t /= 10) {\n        int digit = t % 10, power = 1;\n        for (int i = 0; i < d; i++) power *= digit;\n        sum += power;\n    }\n    if (sum == n)\n        printf("%d is an Armstrong number\\n", n);\n    else\n        printf("%d is not an Armstrong number\\n", n);\n    return 0;\n}\n',
    tries: [
      { input: "153\n", output: "153 is an Armstrong number\n" },
      { input: "9474\n", output: "9474 is an Armstrong number\n" },
      { input: "123\n", output: "123 is not an Armstrong number\n" },
    ],
    learn: [
      "Put one loop inside another",
      "Work on a copy of the number",
      "Avoid pow for whole numbers",
    ],
    viva: [
      {
        question: "Why do you count the digits first?",
        points: [
          {
            label: "the power depends on their number",
            any: ["power", "depends", "how many", "exponent"],
          },
          { label: "4 digits need the 4th power", any: ["4", "four", "9474", "not always 3"] },
        ],
        model:
          "The power equals the number of digits: 3 for 153, 4 for 9474. So it must be known before the sum.",
      },
      {
        question: "Why not use pow() here?",
        points: [
          { label: "it works with decimals", any: ["double", "float*", "decimal*"] },
          {
            label: "the result may be slightly off",
            any: ["off", "wrong", "124", "round*", "exact"],
          },
        ],
        model:
          "pow() gives a double, and 5 to the power 3 may come out as 124.999, which becomes 124 as a whole number.",
      },
    ],
  },
  {
    id: "gcd-lcm",
    title: "Find the GCD and LCM of two numbers",
    subject: "C programming",
    language: "c",
    keys: ["gcd", "lcm", "hcf", "greatest common divisor", "euclid*"],
    aim: "To find the greatest common divisor and the least common multiple of two numbers.",
    theory:
      "Euclid's idea: whatever divides a and b also divides the remainder of a divided by b. So (a, b) can be replaced by (b, a % b) until the second is 0; the first is then the GCD. The LCM follows from a x b = GCD x LCM.",
    steps: [
      "Start",
      "Read a and b, keep copies",
      "While b is not 0: set r = a % b, set a = b, set b = r",
      "The GCD is a",
      "The LCM is copy of a divided by the GCD, times copy of b",
      "Print both",
      "Stop",
    ],
    cost: "About as many rounds as the number has digits, times five at most.",
    code: '#include <stdio.h>\n\nint main() {\n    int a, b;\n    scanf("%d %d", &a, &b);\n    int x = a, y = b;\n    while (b != 0) {\n        int r = a % b;\n        a = b;\n        b = r;\n    }\n    printf("GCD: %d\\n", a);\n    printf("LCM: %d\\n", x / a * y);\n    return 0;\n}\n',
    tries: [
      { input: "36 60\n", output: "GCD: 12\nLCM: 180\n" },
      { input: "17 5\n", output: "GCD: 1\nLCM: 85\n" },
      { input: "100 25\n", output: "GCD: 25\nLCM: 100\n" },
    ],
    learn: ["Turn a rule of maths into a loop", "Reuse one result for another"],
    viva: [
      {
        question: "What happens in the first round when a is smaller than b?",
        points: [
          { label: "they change places", any: ["swap*", "change places", "exchange*", "turn"] },
          { label: "because a % b is a", any: ["36 % 60", "60 is 36", "remainder", "a", "itself"] },
        ],
        model: "36 % 60 is 36, so the pair becomes (60, 36). The first round only swaps them.",
      },
      {
        question: "Why do you divide before multiplying in the LCM?",
        points: [
          {
            label: "the product may be too large",
            any: ["not fit", "may not", "overflow", "large", "big", "too"],
          },
          {
            label: "dividing first gives the same result",
            any: ["same", "exact*", "first", "small*"],
          },
        ],
        model:
          "x * y may not fit into an int. The GCD divides x exactly, so dividing first is safe and gives the same.",
      },
    ],
  },
  {
    id: "quadratic",
    title: "Roots of a quadratic equation",
    subject: "C programming",
    language: "c",
    keys: ["quadratic", "roots of"],
    aim: "To find the roots of ax² + bx + c = 0 for all three cases.",
    theory:
      "The discriminant d = b² - 4ac decides: above 0 there are two real roots, at 0 one, below 0 two complex ones. The roots are (-b ± √d) / 2a. a may not be 0, since then the equation isn't quadratic.",
    steps: [
      "Start",
      "Read a, b and c",
      "Work out d = b * b - 4 * a * c",
      "If d > 0, print both roots",
      "If d is 0, print the one root -b / 2a",
      "If d < 0, print the real part -b / 2a and the imaginary part √(-d) / 2a",
      "Stop",
    ],
    cost: "A fixed number of operations.",
    code: '#include <stdio.h>\n#include <math.h>\n\nint main() {\n    double a, b, c;\n    scanf("%lf %lf %lf", &a, &b, &c);\n    double d = b * b - 4 * a * c;\n    if (d > 0) {\n        printf("Two roots: %.2f and %.2f\\n", (-b + sqrt(d)) / (2 * a), (-b - sqrt(d)) / (2 * a));\n    } else if (d == 0) {\n        printf("One root: %.2f\\n", -b / (2 * a));\n    } else {\n        printf("Complex roots: %.2f +- %.2fi\\n", -b / (2 * a), sqrt(-d) / (2 * a));\n    }\n    return 0;\n}\n',
    tries: [
      { input: "1 -5 6\n", output: "Two roots: 3.00 and 2.00\n" },
      { input: "1 2 1\n", output: "One root: -1.00\n" },
      { input: "1 2 5\n", output: "Complex roots: -1.00 +- 2.00i\n" },
    ],
    learn: [
      "Cover all cases with else if",
      "Use the maths library",
      "Put brackets where they belong",
    ],
    viva: [
      {
        question: "What does the discriminant tell you?",
        points: [
          {
            label: "its sign gives the number of real roots",
            any: ["sign", "positive", "negative", "zero", "two", "number of"],
          },
          { label: "below 0 the roots are complex", any: ["complex", "imaginary", "no real"] },
        ],
        model: "Above 0 two real roots, at 0 one double root, below 0 a pair of complex roots.",
      },
      {
        question: "Why are there brackets around 2 * a?",
        points: [
          {
            label: "division and multiplication go from left to right",
            any: [
              "then multiplies",
              "divides by 2",
              "left to right",
              "order",
              "preceden*",
              "first",
            ],
          },
          { label: "without them you'd multiply by a", any: ["multipl*", "times a", "wrong"] },
        ],
        model:
          "x / 2 * a divides by 2 and then multiplies by a. The brackets make it divide by the whole of 2a.",
      },
    ],
  },
  {
    id: "calculator",
    title: "Simple calculator with switch",
    subject: "C programming",
    language: "c",
    keys: ["calculator", "switch case", "switch statement", "arithmetic operations"],
    aim: "To read two numbers and an operator and print the result, using switch.",
    theory:
      "switch compares one value with several constants and jumps to the case that fits. Without break it runs on into the next case. default catches everything else. Dividing by 0 must be refused before it happens.",
    steps: [
      "Start",
      "Read a number, an operator and a second number",
      "Depending on the operator: add, subtract, multiply or divide",
      "For a division by 0 print an error",
      "For another sign print Unknown operator",
      "Stop",
    ],
    cost: "A fixed number of operations.",
    code: '#include <stdio.h>\n\nint main() {\n    double a, b;\n    char op;\n    scanf("%lf %c %lf", &a, &op, &b);\n    switch (op) {\n        case \'+\': printf("%.2f\\n", a + b); break;\n        case \'-\': printf("%.2f\\n", a - b); break;\n        case \'*\': printf("%.2f\\n", a * b); break;\n        case \'/\':\n            if (b == 0) printf("Cannot divide by 0\\n");\n            else printf("%.2f\\n", a / b);\n            break;\n        default: printf("Unknown operator\\n");\n    }\n    return 0;\n}\n',
    tries: [
      { input: "12 + 5\n", output: "17.00\n" },
      { input: "9 / 0\n", output: "Cannot divide by 0\n" },
      { input: "7 * 6\n", output: "42.00\n" },
      { input: "4 ? 4\n", output: "Unknown operator\n" },
    ],
    learn: ["Choose between many cases", "Remember break", "Refuse a division by 0"],
    viva: [
      {
        question: "What happens if you forget a break?",
        points: [
          {
            label: "it runs into the next case",
            any: ["next", "falls", "fall through", "continues", "goes on"],
          },
          {
            label: "two results are printed",
            any: ["as well", "difference", "two", "both", "also", "more"],
          },
        ],
        model:
          "The program falls through: for + it would print the sum and then the difference as well.",
      },
      {
        question: "When is if better than switch?",
        points: [
          {
            label: "ranges or several conditions",
            any: ["range*", "between", "greater", "several", "condition*"],
          },
          {
            label: "switch compares with constants only",
            any: ["constant*", "equal*", "one value", "exact"],
          },
        ],
        model:
          "switch only compares one value with fixed constants. For ranges such as marks above 80, or conditions on two values, use if.",
      },
    ],
  },
  {
    id: "pattern",
    title: "Print a pyramid of stars",
    subject: "C programming",
    language: "c",
    keys: ["pattern", "pyramid", "triangle of stars", "star*"],
    aim: "To print a pyramid of n rows with nested loops.",
    theory:
      "The outer loop counts rows. Inside it one loop prints the spaces before the stars, another the stars. In row i there are n - i spaces and 2i - 1 stars. Writing both numbers for the first three rows on paper shows the rule.",
    steps: [
      "Start",
      "Read n",
      "For each row i from 1 to n: print n - i spaces, print 2i - 1 stars, start a new line",
      "Stop",
    ],
    cost: "About n² characters.",
    code: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    for (int i = 1; i <= n; i++) {\n        for (int s = 0; s < n - i; s++) printf(" ");\n        for (int j = 0; j < 2 * i - 1; j++) printf("*");\n        printf("\\n");\n    }\n    return 0;\n}\n',
    tries: [
      { input: "4\n", output: "   *\n  ***\n *****\n*******\n" },
      { input: "1\n", output: "*\n" },
    ],
    learn: [
      "Find the rule from the first rows",
      "Nest loops",
      "Count spaces as carefully as stars",
    ],
    viva: [
      {
        question: "How did you find 2i - 1?",
        points: [
          {
            label: "1, 3, 5 for the first rows",
            any: ["1, 3, 5", "1 3 5", "odd", "first rows", "3"],
          },
          { label: "two more in each row", any: ["two more", "adds 2", "by 2", "plus 2"] },
        ],
        model: "The rows have 1, 3, 5 stars: two more each time, starting at 1. That's 2i - 1.",
      },
      {
        question: "How many stars are printed in all for n rows?",
        points: [
          { label: "n squared", any: ["n^2", "n2", "n squared", "square", "n * n"] },
          { label: "the sum of odd numbers", any: ["odd", "sum", "1 + 3", "add*"] },
        ],
        model: "1 + 3 + 5 + ... for n rows is n². Four rows have 16 stars.",
      },
    ],
  },
  {
    id: "array-stats",
    title: "Sum, average, largest and smallest in an array",
    subject: "C programming",
    language: "c",
    keys: ["array", "largest and smallest", "maximum and minimum", "sum and average", "average of"],
    aim: "To read n numbers into an array and find their sum, average, largest and smallest.",
    theory:
      "An array is a row of values of one type, side by side in memory, numbered from 0. One pass is enough for all four answers. The average needs a division with a decimal type, or the part after the point is lost.",
    steps: [
      "Start",
      "Read n",
      "Read n numbers into the array",
      "Set max and min to the first number, sum to 0",
      "For each number: add it to sum, compare it with max and min",
      "Print sum, sum / n, max and min",
      "Stop",
    ],
    cost: "One pass: n steps.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, a[100], sum = 0;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d", &a[i]);\n    int max = a[0], min = a[0];\n    for (int i = 0; i < n; i++) {\n        sum += a[i];\n        if (a[i] > max) max = a[i];\n        if (a[i] < min) min = a[i];\n    }\n    printf("Sum: %d\\nAverage: %.2f\\n", sum, (double)sum / n);\n    printf("Largest: %d\\nSmallest: %d\\n", max, min);\n    return 0;\n}\n',
    tries: [
      { input: "5 4 9 1 7 3\n", output: "Sum: 24\nAverage: 4.80\nLargest: 9\nSmallest: 1\n" },
      { input: "1 -6\n", output: "Sum: -6\nAverage: -6.00\nLargest: -6\nSmallest: -6\n" },
      { input: "4 2 2 2 2\n", output: "Sum: 8\nAverage: 2.00\nLargest: 2\nSmallest: 2\n" },
    ],
    learn: [
      "Fill an array and walk through it",
      "Answer several questions in one pass",
      "Cast before dividing",
    ],
    viva: [
      {
        question: "Why (double)sum / n and not sum / n?",
        points: [
          { label: "two whole numbers give a whole number", any: ["whole", "integer*", "int*"] },
          {
            label: "the part after the point is lost",
            any: ["lost", "cut", "truncat*", "decimal*", "point"],
          },
        ],
        model:
          "Dividing two ints throws away everything after the point. Turning one into a double keeps it.",
      },
      {
        question: "What happens if n is 150?",
        points: [
          {
            label: "the array has 100 places",
            any: ["end of the array", "check n", "100", "places", "size", "bound*"],
          },
          {
            label: "writing past the end is undefined",
            any: ["past", "undefined", "crash*", "other memory", "overflow"],
          },
        ],
        model:
          "The program writes past the end of the array into memory that belongs to something else: a crash or silent nonsense. Check n first.",
      },
    ],
  },
  {
    id: "matrix-add",
    title: "Add two matrices",
    subject: "C programming",
    language: "c",
    keys: [
      "matrix addition",
      "addition of two matrices",
      "add two matrices",
      "sum of matrices",
      "transpose",
    ],
    aim: "To add two matrices of the same size and print the transpose of the result.",
    theory:
      "A matrix is an array of rows. Two can be added only when they have the same size, element by element. The transpose turns rows into columns: element (i, j) goes to (j, i).",
    steps: [
      "Start",
      "Read rows r and columns c",
      "Read the first matrix, then the second",
      "For each position add the two elements",
      "Print the sum",
      "Print the sum with rows and columns exchanged",
      "Stop",
    ],
    cost: "r times c additions.",
    code: '#include <stdio.h>\n\nint main() {\n    int r, c, a[10][10], b[10][10], s[10][10];\n    scanf("%d %d", &r, &c);\n    for (int i = 0; i < r; i++)\n        for (int j = 0; j < c; j++) scanf("%d", &a[i][j]);\n    for (int i = 0; i < r; i++)\n        for (int j = 0; j < c; j++) scanf("%d", &b[i][j]);\n    printf("Sum:\\n");\n    for (int i = 0; i < r; i++) {\n        for (int j = 0; j < c; j++) {\n            s[i][j] = a[i][j] + b[i][j];\n            printf("%d ", s[i][j]);\n        }\n        printf("\\n");\n    }\n    printf("Transpose:\\n");\n    for (int j = 0; j < c; j++) {\n        for (int i = 0; i < r; i++) printf("%d ", s[i][j]);\n        printf("\\n");\n    }\n    return 0;\n}\n',
    tries: [
      { input: "2 2 1 2 3 4 5 6 7 8\n", output: "Sum:\n6 8 \n10 12 \nTranspose:\n6 10 \n8 12 \n" },
      { input: "1 3 1 2 3 4 5 6\n", output: "Sum:\n5 7 9 \nTranspose:\n5 \n7 \n9 \n" },
    ],
    learn: [
      "Walk through rows and columns",
      "Know when two matrices can be added",
      "Exchange rows and columns",
    ],
    viva: [
      {
        question: "When can two matrices be added?",
        points: [
          {
            label: "the same number of rows and columns",
            any: ["same", "rows and columns", "size", "order", "equal"],
          },
          {
            label: "each element has a partner",
            any: ["only when", "same number", "partner", "each", "position", "element*"],
          },
        ],
        model: "Only when both have the same number of rows and the same number of columns.",
      },
      {
        question: "How does C keep a[2][3] in memory?",
        points: [
          { label: "row after row", any: ["row", "rows"] },
          { label: "one block", any: ["one", "block", "side by side", "contiguous", "together"] },
        ],
        model: "As one block, row after row: a[0][0], a[0][1], a[0][2], then a[1][0] and so on.",
      },
    ],
  },
  {
    id: "matrix-multiply",
    title: "Multiply two matrices",
    subject: "C programming",
    language: "c",
    keys: [
      "matrix multiplication",
      "multiplication of two matrices",
      "multiply two matrices",
      "product of two matrices",
      "product of matrices",
    ],
    aim: "To multiply two matrices after checking that they fit together.",
    theory:
      "Element (i, j) of the product is row i of the first times column j of the second, added up. So the first must have as many columns as the second has rows. An r x n matrix times an n x c matrix gives r x c. AB and BA are usually different.",
    steps: [
      "Start",
      "Read the size and the elements of the first matrix",
      "Read the size and the elements of the second",
      "If the columns of the first differ from the rows of the second, print Cannot multiply and stop",
      "For each row i and column j: set the sum to 0, then add a[i][k] * b[k][j] for all k",
      "Print the product",
      "Stop",
    ],
    cost: "r x c x n multiplications: n³ for square matrices.",
    code: '#include <stdio.h>\n\nint main() {\n    int r1, c1, r2, c2, a[10][10], b[10][10];\n    scanf("%d %d", &r1, &c1);\n    for (int i = 0; i < r1; i++)\n        for (int j = 0; j < c1; j++) scanf("%d", &a[i][j]);\n    scanf("%d %d", &r2, &c2);\n    for (int i = 0; i < r2; i++)\n        for (int j = 0; j < c2; j++) scanf("%d", &b[i][j]);\n    if (c1 != r2) {\n        printf("Cannot multiply\\n");\n        return 0;\n    }\n    for (int i = 0; i < r1; i++) {\n        for (int j = 0; j < c2; j++) {\n            int sum = 0;\n            for (int k = 0; k < c1; k++) sum += a[i][k] * b[k][j];\n            printf("%d ", sum);\n        }\n        printf("\\n");\n    }\n    return 0;\n}\n',
    tries: [
      { input: "2 2 1 2 3 4 2 2 5 6 7 8\n", output: "19 22 \n43 50 \n" },
      { input: "2 3 1 2 3 4 5 6 3 1 1 0 2\n", output: "7 \n16 \n" },
      { input: "2 2 1 2 3 4 3 1 1 2 3\n", output: "Cannot multiply\n" },
    ],
    learn: [
      "Use three nested loops",
      "Check the sizes first",
      "Know the cost of a cubic algorithm",
    ],
    viva: [
      {
        question: "Why three loops?",
        points: [
          {
            label: "rows and columns of the result",
            any: ["row*", "column*", "result", "position"],
          },
          { label: "the third adds the products", any: ["third", "k", "add*", "sum"] },
        ],
        model:
          "Two choose the position in the result; the third goes along the row and the column and adds the products.",
      },
      {
        question: "What must be true of the sizes?",
        points: [
          {
            label: "columns of the first equal rows of the second",
            any: ["as many", "columns of the first", "c1", "r2", "equal", "same"],
          },
          {
            label: "the result has the outer sizes",
            any: ["partner", "each number", "outer", "r1", "rows of the first", "result"],
          },
        ],
        model:
          "The first must have as many columns as the second has rows, so that each number has a partner.",
      },
    ],
  },
  {
    id: "string-palindrome",
    title: "Reverse a string and check for a palindrome",
    subject: "C programming",
    language: "c",
    keys: [
      "string palindrome",
      "palindrome string",
      "reverse a string",
      "reverse of a string",
      "string reverse",
      "string is palindrome",
      "length of a string",
    ],
    aim: "To find the length of a string without strlen, reverse it, and check whether it is a palindrome.",
    theory:
      "In C a string is an array of characters that ends with '\\0'. Counting up to that mark gives the length. To reverse it in place, swap the first and last characters and move inwards. A word is a palindrome if every such pair is already equal.",
    steps: [
      "Start",
      "Read a word",
      "Count characters until '\\0' to get the length n",
      "Compare character i with character n - 1 - i up to the middle",
      "Print whether all pairs are equal",
      "Swap the pairs to reverse the word",
      "Print it",
      "Stop",
    ],
    cost: "n steps to count, n / 2 to compare and to swap.",
    code: '#include <stdio.h>\n\nint main() {\n    char s[100];\n    scanf("%99s", s);\n    int n = 0, same = 1;\n    while (s[n] != \'\\0\') n++;\n    for (int i = 0; i < n / 2; i++)\n        if (s[i] != s[n - 1 - i]) same = 0;\n    for (int i = 0; i < n / 2; i++) {\n        char t = s[i];\n        s[i] = s[n - 1 - i];\n        s[n - 1 - i] = t;\n    }\n    printf("Length: %d\\nReverse: %s\\n", n, s);\n    if (same) printf("Palindrome\\n");\n    else printf("Not a palindrome\\n");\n    return 0;\n}\n',
    tries: [
      { input: "level\n", output: "Length: 5\nReverse: level\nPalindrome\n" },
      { input: "witness\n", output: "Length: 7\nReverse: ssentiw\nNot a palindrome\n" },
      { input: "a\n", output: "Length: 1\nReverse: a\nPalindrome\n" },
    ],
    learn: ["Know how C ends a string", "Work from both ends to the middle", "Limit what is read"],
    viva: [
      {
        question: "What is '\\0' for?",
        points: [
          { label: "it marks the end", any: ["end*", "mark*", "stop*", "terminat*"] },
          {
            label: "functions look for it",
            any: ["printf", "strlen", "function*", "loop", "until"],
          },
        ],
        model:
          "It marks where the string ends. printf and strlen go on until they meet it; without it they'd read on into other memory.",
      },
      {
        question: "Why %99s and not %s?",
        points: [
          {
            label: "a long word would run over the array",
            any: ["long", "overflow", "past", "bound*", "100"],
          },
          { label: "one place is for the mark", any: ["\\0", "end", "one place", "mark"] },
        ],
        model:
          "%s would write a longer word past the end of the array. 99 leaves one place for the mark at the end.",
      },
    ],
  },
  {
    id: "structure",
    title: "Student records with a structure",
    subject: "C programming",
    language: "c",
    keys: ["structure", "struct ", "student record*", "student detail*", "employee record*"],
    aim: "To keep records of students in an array of structures and find who has the highest marks.",
    theory:
      "A structure groups values of different types that belong together, such as a name, a roll number and marks. An array of structures is a table: each element is a row. The dot reaches a part: s[i].marks.",
    steps: [
      "Start",
      "Define a structure with name, roll and marks",
      "Read n and the n records",
      "Take the first as the best",
      "Compare the marks of each with the best",
      "Print all records and the best",
      "Stop",
    ],
    cost: "n steps.",
    code: '#include <stdio.h>\n\nstruct Student {\n    char name[30];\n    int roll;\n    float marks;\n};\n\nint main() {\n    struct Student s[50];\n    int n, best = 0;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++)\n        scanf("%29s %d %f", s[i].name, &s[i].roll, &s[i].marks);\n    for (int i = 0; i < n; i++) {\n        printf("%d %s %.1f\\n", s[i].roll, s[i].name, s[i].marks);\n        if (s[i].marks > s[best].marks) best = i;\n    }\n    printf("Highest: %s\\n", s[best].name);\n    return 0;\n}\n',
    tries: [
      {
        input: "3 Asha 1 88.5 Ravi 2 92 Meena 3 79\n",
        output: "1 Asha 88.5\n2 Ravi 92.0\n3 Meena 79.0\nHighest: Ravi\n",
      },
    ],
    learn: [
      "Group values that belong together",
      "Use an array of structures",
      "Remember an index instead of a copy",
    ],
    viva: [
      {
        question: "How is a structure different from an array?",
        points: [
          { label: "different types", any: ["different types", "types", "mixed", "same type"] },
          { label: "parts have names, not numbers", any: ["name*", "dot", "index", "number"] },
        ],
        model:
          "An array holds many values of one type, found by number. A structure holds values of different types, found by name.",
      },
      {
        question: "Why is there no & before s[i].name in scanf?",
        points: [
          {
            label: "the name of an array is already an address",
            any: ["address", "array", "pointer"],
          },
          { label: "roll and marks need it", any: ["roll", "marks", "need*", "int"] },
        ],
        model:
          "The name of an array already stands for its address. roll and marks are single values, so scanf needs their address with &.",
      },
    ],
  },
  {
    id: "pointer-swap",
    title: "Swap two numbers with pointers (call by reference)",
    subject: "C programming",
    language: "c",
    keys: ["pointer*", "call by reference", "call by value", "pass by reference"],
    aim: "To show the difference between passing a value and passing an address to a function.",
    theory:
      "C hands a function copies of its arguments. Changing a copy changes nothing outside. If the function gets the address instead, it can reach the original through *p. That's how scanf puts values into your variables.",
    steps: [
      "Start",
      "Read a and b",
      "Call a function that swaps copies, print a and b: unchanged",
      "Call a function that gets the addresses and swaps what's there",
      "Print a and b: swapped",
      "Stop",
    ],
    cost: "A fixed number of operations.",
    code: '#include <stdio.h>\n\nvoid swapCopies(int x, int y) {\n    int t = x;\n    x = y;\n    y = t;\n}\n\nvoid swapReal(int *x, int *y) {\n    int t = *x;\n    *x = *y;\n    *y = t;\n}\n\nint main() {\n    int a, b;\n    scanf("%d %d", &a, &b);\n    swapCopies(a, b);\n    printf("By value: %d %d\\n", a, b);\n    swapReal(&a, &b);\n    printf("By address: %d %d\\n", a, b);\n    return 0;\n}\n',
    tries: [
      { input: "3 8\n", output: "By value: 3 8\nBy address: 8 3\n" },
      { input: "-1 1\n", output: "By value: -1 1\nBy address: 1 -1\n" },
    ],
    learn: ["Tell a value from its address", "Change a variable from inside a function"],
    viva: [
      {
        question: "Why does swapCopies change nothing outside?",
        points: [
          { label: "it gets copies", any: ["copy", "copies", "value"] },
          {
            label: "they vanish at the end of the function",
            any: ["end*", "vanish*", "gone", "local", "disappear*"],
          },
        ],
        model:
          "It works on copies of a and b, which vanish when the function ends. The originals were never touched.",
      },
      {
        question: "What do & and * mean here?",
        points: [
          { label: "& gives the address", any: ["address", "where", "&"] },
          {
            label: "* goes to what lies there",
            any: ["thing", "lies at", "value at", "there", "content*", "points"],
          },
        ],
        model: "&a is the address of a. *x is the thing that lies at the address in x.",
      },
    ],
  },
  {
    id: "hanoi",
    title: "Tower of Hanoi with recursion",
    subject: "C programming",
    language: "c",
    keys: ["hanoi"],
    aim: "To move n discs from one rod to another with the help of a third, never placing a larger disc on a smaller one.",
    theory:
      "To move n discs from A to C: move the n - 1 upper ones to B, move the largest to C, then move the n - 1 from B to C. Each of the two smaller moves is the same problem again, so the function calls itself. The number of moves is 2ⁿ - 1.",
    steps: [
      "Start",
      "Read n",
      "If n is 0 there is nothing to do",
      "Move n - 1 discs from the source to the helper",
      "Move the largest disc to the target and print the move",
      "Move the n - 1 discs from the helper to the target",
      "Print the number of moves",
      "Stop",
    ],
    cost: "2ⁿ - 1 moves; the stack is n calls deep.",
    code: "#include <stdio.h>\n\nint moves = 0;\n\nvoid hanoi(int n, char from, char to, char help) {\n    if (n == 0) return;\n    hanoi(n - 1, from, help, to);\n    printf(\"Disc %d: %c to %c\\n\", n, from, to);\n    moves++;\n    hanoi(n - 1, help, to, from);\n}\n\nint main() {\n    int n;\n    scanf(\"%d\", &n);\n    hanoi(n, 'A', 'C', 'B');\n    printf(\"Moves: %d\\n\", moves);\n    return 0;\n}\n",
    tries: [
      { input: "2\n", output: "Disc 1: A to B\nDisc 2: A to C\nDisc 1: B to C\nMoves: 3\n" },
      {
        input: "3\n",
        output:
          "Disc 1: A to C\nDisc 2: A to B\nDisc 1: C to B\nDisc 3: A to C\nDisc 1: B to A\nDisc 2: B to C\nDisc 1: A to C\nMoves: 7\n",
      },
    ],
    learn: [
      "Split a problem into smaller ones of the same kind",
      "Trust the recursive call",
      "See a cost that doubles",
    ],
    viva: [
      {
        question: "How many moves do 10 discs need?",
        points: [
          { label: "1023", any: ["1023"] },
          {
            label: "2 to the power n less 1",
            any: ["2^n", "power", "minus 1", "less 1", "double*"],
          },
        ],
        model: "2 to the power 10 less 1: 1023. Each further disc doubles the moves and adds one.",
      },
      {
        question: "What is the smaller problem inside the larger one?",
        points: [
          { label: "moving n - 1 discs", any: ["n - 1", "n-1", "one less", "smaller"] },
          {
            label: "to the helper and then to the target",
            any: ["helper", "target", "twice", "two"],
          },
        ],
        model:
          "Moving n - 1 discs: once out of the way onto the helper, and once from there onto the largest.",
      },
    ],
  },
  {
    id: "linear-search",
    title: "Linear search in an array",
    subject: "Data structures",
    language: "c",
    keys: ["linear search", "sequential search"],
    aim: "To find the position of a value in an array by looking at each element in turn.",
    theory:
      "Linear search compares the wanted value with each element until it's found or the array ends. It needs no order in the data. In the best case the first element is the one, in the worst all n are looked at.",
    steps: [
      "Start",
      "Read n and the elements",
      "Read the value to find",
      "For each position i: if a[i] equals the value, print i + 1 and stop",
      "If the end was reached, print Not found",
      "Stop",
    ],
    cost: "O(n) time, O(1) extra memory.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, a[100], key, at = -1;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d", &a[i]);\n    scanf("%d", &key);\n    for (int i = 0; i < n; i++) {\n        if (a[i] == key) {\n            at = i;\n            break;\n        }\n    }\n    if (at >= 0) printf("Found at position %d\\n", at + 1);\n    else printf("Not found\\n");\n    return 0;\n}\n',
    tries: [
      { input: "5 4 8 15 16 23 15\n", output: "Found at position 3\n" },
      { input: "3 1 2 3 9\n", output: "Not found\n" },
    ],
    learn: ["Search without any order", "Stop as soon as the answer is known"],
    viva: [
      {
        question: "When is linear search the better choice?",
        points: [
          {
            label: "the data isn't sorted",
            any: ["isn't sorted", "is not", "not sorted", "unsorted", "order", "sorting"],
          },
          { label: "the list is short", any: ["short", "small", "few", "once"] },
        ],
        model: "When the data isn't sorted and is searched only once, or when the list is short.",
      },
      {
        question: "What are the best and the worst case?",
        points: [
          { label: "best, the first element", any: ["first", "1", "one"] },
          { label: "worst, all n", any: ["all", "n", "last", "not there"] },
        ],
        model:
          "Best: one comparison, when it's the first. Worst: n, when it's the last or missing.",
      },
    ],
  },
  {
    id: "binary-search",
    title: "Binary search in a sorted array",
    subject: "Data structures",
    language: "c",
    keys: ["binary search"],
    aim: "To find a value in a sorted array by halving the part still in question.",
    theory:
      "The middle element splits a sorted array. If the wanted value is smaller, it can only lie to the left, if larger to the right. Each comparison throws away half, so a million elements need about 20 comparisons.",
    steps: [
      "Start",
      "Read n and the sorted elements",
      "Read the value to find",
      "Set low = 0 and high = n - 1",
      "While low <= high: look at mid = (low + high) / 2; if it's the value, print the position and stop; if the value is larger, set low = mid + 1; otherwise high = mid - 1",
      "If nothing is left, print Not found",
      "Stop",
    ],
    cost: "O(log n) time, O(1) extra memory.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, a[100], key, at = -1;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d", &a[i]);\n    scanf("%d", &key);\n    int low = 0, high = n - 1;\n    while (low <= high) {\n        int mid = low + (high - low) / 2;\n        if (a[mid] == key) {\n            at = mid;\n            break;\n        }\n        if (a[mid] < key) low = mid + 1;\n        else high = mid - 1;\n    }\n    if (at >= 0) printf("Found at position %d\\n", at + 1);\n    else printf("Not found\\n");\n    return 0;\n}\n',
    tries: [
      { input: "6 2 5 9 14 21 30 21\n", output: "Found at position 5\n" },
      { input: "5 1 3 5 7 9 4\n", output: "Not found\n" },
    ],
    learn: [
      "Halve a problem at every step",
      "Move both limits correctly",
      "Know that order is the price",
    ],
    viva: [
      {
        question: "What happens if the array isn't sorted?",
        points: [
          {
            label: "the wrong half may be thrown away",
            any: ["throw away", "nothing about", "wrong half", "thrown", "miss*", "wrong"],
          },
          { label: "a value that's there may not be found", any: ["not found", "there", "miss*"] },
        ],
        model:
          "The comparison then says nothing about the halves, so it may throw away the half that holds the value and answer Not found.",
      },
      {
        question: "Why low + (high - low) / 2 instead of (low + high) / 2?",
        points: [
          { label: "the sum could be too large", any: ["overflow", "large", "sum", "big"] },
          { label: "the result is the same", any: ["same", "equal"] },
        ],
        model:
          "For very large positions low + high may not fit into an int. The other form gives the same middle without that sum.",
      },
    ],
  },
  {
    id: "bubble-sort",
    title: "Bubble sort",
    subject: "Data structures",
    language: "c",
    keys: ["bubble sort"],
    aim: "To sort an array by swapping neighbours that stand in the wrong order.",
    theory:
      "In each pass neighbours are compared and swapped if needed, so the largest remaining value moves to the end. After pass i the last i places are right. If a pass makes no swap, the array is sorted and the work can stop.",
    steps: [
      "Start",
      "Read n and the elements",
      "For each pass: go through the unsorted part, compare neighbours, swap them if the left one is larger",
      "If a pass made no swap, stop early",
      "Print the sorted array",
      "Stop",
    ],
    cost: "O(n²) in the worst case, O(n) if already sorted; O(1) extra memory.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, a[100];\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d", &a[i]);\n    for (int pass = 0; pass < n - 1; pass++) {\n        int swapped = 0;\n        for (int j = 0; j < n - 1 - pass; j++) {\n            if (a[j] > a[j + 1]) {\n                int t = a[j];\n                a[j] = a[j + 1];\n                a[j + 1] = t;\n                swapped = 1;\n            }\n        }\n        if (!swapped) break;\n    }\n    for (int i = 0; i < n; i++) printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}\n',
    tries: [
      { input: "5 5 1 4 2 8\n", output: "1 2 4 5 8 \n" },
      { input: "3 1 2 3\n", output: "1 2 3 \n" },
    ],
    learn: [
      "Sort by comparing neighbours",
      "Shorten a loop that's already done",
      "See why n² is slow",
    ],
    viva: [
      {
        question: "Why does the inner loop end at n - 1 - pass?",
        points: [
          {
            label: "the end is already sorted",
            any: ["end", "sorted", "last", "largest", "place*"],
          },
          {
            label: "no need to look there",
            any: ["nothing left", "compare there", "need", "again", "save*", "skip"],
          },
        ],
        model:
          "After each pass the largest value of the rest is in its place at the end, so there's nothing left to compare there.",
      },
      {
        question: "What is the flag swapped for?",
        points: [
          { label: "no swap means sorted", any: ["no swap*", "sorted", "done"] },
          {
            label: "it stops early, n steps for sorted data",
            any: ["early", "stop*", "n", "linear", "best"],
          },
        ],
        model:
          "A pass without a swap means everything is in order. The program stops, so sorted data takes only n steps.",
      },
    ],
  },
  {
    id: "selection-sort",
    title: "Selection sort",
    subject: "Data structures",
    language: "c",
    keys: ["selection sort"],
    aim: "To sort an array by choosing the smallest remaining element again and again.",
    theory:
      "The array has a sorted front and an unsorted rest. In each round the smallest element of the rest is found and swapped to the front of it. It always makes about n²/2 comparisons but never more than n swaps, which helps when moving data is expensive.",
    steps: [
      "Start",
      "Read n and the elements",
      "For i from 0 to n - 2: take min = i, look for a smaller element in the rest, swap it with position i",
      "Print the sorted array",
      "Stop",
    ],
    cost: "O(n²) comparisons in every case, at most n - 1 swaps.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, a[100];\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d", &a[i]);\n    for (int i = 0; i < n - 1; i++) {\n        int min = i;\n        for (int j = i + 1; j < n; j++)\n            if (a[j] < a[min]) min = j;\n        int t = a[i];\n        a[i] = a[min];\n        a[min] = t;\n    }\n    for (int i = 0; i < n; i++) printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}\n',
    tries: [
      { input: "5 64 25 12 22 11\n", output: "11 12 22 25 64 \n" },
      { input: "2 9 3\n", output: "3 9 \n" },
    ],
    learn: ["Keep a sorted front", "Remember a position instead of a value"],
    viva: [
      {
        question: "What does min hold: a value or a position?",
        points: [
          { label: "a position", any: ["position", "index", "place"] },
          { label: "the swap needs to know where", any: ["where", "swap", "needs"] },
        ],
        model: "A position. The swap has to know where the smallest element stands.",
      },
      {
        question: "Does it get faster for sorted data?",
        points: [
          { label: "no, all comparisons are made", any: ["no", "all", "same", "always", "every"] },
          { label: "bubble sort with a flag does", any: ["bubble", "flag", "insertion", "early"] },
        ],
        model:
          "No. It looks through the whole rest every time. Insertion sort, or bubble sort with a flag, would notice.",
      },
    ],
  },
  {
    id: "insertion-sort",
    title: "Insertion sort",
    subject: "Data structures",
    language: "c",
    keys: ["insertion sort"],
    aim: "To sort an array the way cards are sorted in the hand.",
    theory:
      "The front of the array is sorted. The next element is taken out, larger ones move one place to the right, and it's put into the gap. It's quick for short or nearly sorted data and keeps equal elements in their order (stable).",
    steps: [
      "Start",
      "Read n and the elements",
      "For i from 1 to n - 1: take key = a[i]; while the element before is larger, move it to the right; put key into the gap",
      "Print the sorted array",
      "Stop",
    ],
    cost: "O(n²) in the worst case, O(n) for sorted data; O(1) extra memory.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, a[100];\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d", &a[i]);\n    for (int i = 1; i < n; i++) {\n        int key = a[i], j = i - 1;\n        while (j >= 0 && a[j] > key) {\n            a[j + 1] = a[j];\n            j--;\n        }\n        a[j + 1] = key;\n    }\n    for (int i = 0; i < n; i++) printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}\n',
    tries: [
      { input: "5 12 11 13 5 6\n", output: "5 6 11 12 13 \n" },
      { input: "4 1 2 4 3\n", output: "1 2 3 4 \n" },
    ],
    learn: [
      "Insert into a sorted part",
      "Order the two halves of a condition",
      "Know the word stable",
    ],
    viva: [
      {
        question: "Why is j >= 0 written before a[j] > key?",
        points: [
          {
            label: "&& stops at the first false part",
            any: ["first", "stops", "false", "short", "left"],
          },
          {
            label: "a[-1] would lie outside",
            any: ["-1", "outside", "before the array", "bound*"],
          },
        ],
        model: "&& checks from the left and stops at the first false part, so a[-1] is never read.",
      },
      {
        question: "What does stable mean, and is this sort stable?",
        points: [
          { label: "equal elements keep their order", any: ["equal", "same", "keep*", "order"] },
          { label: "yes, only larger ones move", any: ["yes", "larger", "greater", "move*"] },
        ],
        model:
          "Equal elements stay in the order they came. Yes: only strictly larger elements move past the key.",
      },
    ],
  },
  {
    id: "merge-sort",
    title: "Merge sort",
    subject: "Data structures",
    language: "c",
    keys: ["merge sort"],
    aim: "To sort an array by splitting it into halves, sorting them, and merging.",
    theory:
      "Two sorted lists can be merged in one pass by always taking the smaller of the two front elements. Merge sort halves the array until single elements remain, which are sorted by nature, and merges on the way back. There are log n levels with n steps each.",
    steps: [
      "Start",
      "Read n and the elements",
      "To sort a part: if it has one element, it's done; otherwise sort the left half, sort the right half, merge the two",
      "To merge: copy the smaller front element each time, then what's left",
      "Print the sorted array",
      "Stop",
    ],
    cost: "O(n log n) in every case, O(n) extra memory.",
    code: '#include <stdio.h>\n\nint a[100], b[100];\n\nvoid sort(int l, int r) {\n    if (l >= r) return;\n    int m = (l + r) / 2;\n    sort(l, m);\n    sort(m + 1, r);\n    int i = l, j = m + 1, k = l;\n    while (i <= m && j <= r) {\n        if (a[i] <= a[j]) b[k++] = a[i++];\n        else b[k++] = a[j++];\n    }\n    while (i <= m) b[k++] = a[i++];\n    while (j <= r) b[k++] = a[j++];\n    for (k = l; k <= r; k++) a[k] = b[k];\n}\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d", &a[i]);\n    sort(0, n - 1);\n    for (int i = 0; i < n; i++) printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}\n',
    tries: [
      { input: "6 38 27 43 3 9 82\n", output: "3 9 27 38 43 82 \n" },
      { input: "1 5\n", output: "5 \n" },
    ],
    learn: ["Divide and conquer", "Merge two sorted lists", "Pay memory for speed"],
    viva: [
      {
        question: "Where does n log n come from?",
        points: [
          { label: "log n levels of halving", any: ["log", "level*", "halv*", "half"] },
          { label: "n steps to merge on each", any: ["n", "merge*", "each level", "every"] },
        ],
        model:
          "Halving n reaches single elements after log n levels, and merging takes n steps on each level.",
      },
      {
        question: "What is the disadvantage against quick sort?",
        points: [
          { label: "a second array", any: ["memory", "extra", "array", "space"] },
          { label: "more copying", any: ["copies", "everything", "copy*", "slower", "move*"] },
        ],
        model: "It needs a second array of the same size, and copies everything on each level.",
      },
    ],
  },
  {
    id: "quick-sort",
    title: "Quick sort",
    subject: "Data structures",
    language: "c",
    keys: ["quick sort", "quicksort"],
    aim: "To sort an array by partitioning it around a pivot.",
    theory:
      "One element, the pivot, is put into its final place: smaller ones go to its left, larger ones to its right. Both sides are then sorted the same way. With good pivots it's n log n and works in place; with the last element as pivot, sorted data is the worst case.",
    steps: [
      "Start",
      "Read n and the elements",
      "To sort a part: take the last element as the pivot",
      "Move every smaller element to the front of the part",
      "Put the pivot behind them",
      "Sort the left part and the right part the same way",
      "Print the sorted array",
      "Stop",
    ],
    cost: "O(n log n) on average, O(n²) in the worst case; O(log n) stack.",
    code: '#include <stdio.h>\n\nint a[100];\n\nvoid swap(int i, int j) {\n    int t = a[i];\n    a[i] = a[j];\n    a[j] = t;\n}\n\nvoid sort(int l, int r) {\n    if (l >= r) return;\n    int pivot = a[r], p = l;\n    for (int j = l; j < r; j++)\n        if (a[j] < pivot) swap(p++, j);\n    swap(p, r);\n    sort(l, p - 1);\n    sort(p + 1, r);\n}\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d", &a[i]);\n    sort(0, n - 1);\n    for (int i = 0; i < n; i++) printf("%d ", a[i]);\n    printf("\\n");\n    return 0;\n}\n',
    tries: [
      { input: "6 10 7 8 9 1 5\n", output: "1 5 7 8 9 10 \n" },
      { input: "4 4 4 2 4\n", output: "2 4 4 4 \n" },
    ],
    learn: ["Partition around a pivot", "Sort in place", "Name the worst case and how to avoid it"],
    viva: [
      {
        question: "When is quick sort slow, and what helps?",
        points: [
          {
            label: "sorted data with the last as pivot",
            any: ["sorted", "already", "last", "worst"],
          },
          { label: "a random or middle pivot", any: ["random", "middle", "median"] },
        ],
        model:
          "When the pivot is always the smallest or largest, as with sorted data and the last element: n² steps. A random pivot makes that very unlikely.",
      },
      {
        question: "What is true after one partition?",
        points: [
          {
            label: "the pivot is in its final place",
            any: ["pivot", "final", "place", "position"],
          },
          { label: "smaller left, larger right", any: ["smaller", "larger", "left", "right"] },
        ],
        model:
          "The pivot stands where it will stay; everything to its left is smaller, everything to its right isn't.",
      },
    ],
  },
  {
    id: "stack-array",
    title: "Stack with an array: push, pop and peek",
    subject: "Data structures",
    language: "c",
    keys: ["stack", "push and pop", "push pop"],
    aim: "To implement a stack in an array with push, pop and display.",
    theory:
      "A stack gives back the last thing put in first (LIFO), like a pile of plates. One variable, top, is enough: push raises it and writes, pop reads and lowers it. A full stack overflows, an empty one underflows; both must be checked. Stacks run function calls, undo, and bracket checks.",
    steps: [
      "Start",
      "Set top = -1",
      "Read a command until 0 comes",
      "For 1: if the stack isn't full, raise top and store the value",
      "For 2: if it isn't empty, print the top and lower it",
      "For 3: print all elements from the top",
      "Stop",
    ],
    cost: "O(1) for push and pop.",
    code: '#include <stdio.h>\n#define MAX 5\n\nint stack[MAX], top = -1;\n\nint main() {\n    int cmd, x;\n    while (scanf("%d", &cmd) == 1 && cmd != 0) {\n        if (cmd == 1) {\n            scanf("%d", &x);\n            if (top == MAX - 1) printf("Overflow\\n");\n            else stack[++top] = x;\n        } else if (cmd == 2) {\n            if (top == -1) printf("Underflow\\n");\n            else printf("Popped %d\\n", stack[top--]);\n        } else {\n            for (int i = top; i >= 0; i--) printf("%d ", stack[i]);\n            printf("\\n");\n        }\n    }\n    return 0;\n}\n',
    tries: [
      { input: "1 10 1 20 1 30 3 2 3 0\n", output: "30 20 10 \nPopped 30\n20 10 \n" },
      { input: "2 0\n", output: "Underflow\n" },
    ],
    learn: ["Last in, first out", "Check for full and empty", "Tell ++top from top++"],
    viva: [
      {
        question: "What is the difference between stack[++top] and stack[top++]?",
        points: [
          { label: "++top raises first", any: ["first", "before", "raises"] },
          { label: "top++ uses the old value", any: ["old", "after", "then"] },
        ],
        model:
          "++top raises top first and uses the new place. top++ would use the old place and overwrite the top element.",
      },
      {
        question: "Where does a computer use a stack?",
        points: [
          { label: "function calls", any: ["call*", "function*", "recurs*", "return"] },
          {
            label: "undo, brackets, going back",
            any: ["undo", "bracket*", "back", "expression*", "browser"],
          },
        ],
        model:
          "For function calls: the last one called returns first. Also undo, the back button and checking brackets.",
      },
    ],
  },
  {
    id: "queue-circular",
    title: "Circular queue in an array",
    subject: "Data structures",
    language: "c",
    keys: ["circular queue", "queue", "enqueue", "dequeue"],
    aim: "To implement a queue in an array whose end is joined to its beginning.",
    theory:
      "A queue gives back the first thing put in first (FIFO), like people in a line. In a plain array the front moves on and the places before it are lost. A circular queue uses them again: the next place is (i + 1) % MAX. A count tells full from empty, since front and rear look the same in both cases.",
    steps: [
      "Start",
      "Set front = 0 and count = 0",
      "Read a command until 0 comes",
      "For 1: if count is MAX, print Full; otherwise store the value at (front + count) % MAX and raise count",
      "For 2: if count is 0, print Empty; otherwise print the element at front, move front on by one, lower count",
      "For 3: print all from the front",
      "Stop",
    ],
    cost: "O(1) for both operations.",
    code: '#include <stdio.h>\n#define MAX 3\n\nint q[MAX], front = 0, count = 0;\n\nint main() {\n    int cmd, x;\n    while (scanf("%d", &cmd) == 1 && cmd != 0) {\n        if (cmd == 1) {\n            scanf("%d", &x);\n            if (count == MAX) printf("Full\\n");\n            else {\n                q[(front + count) % MAX] = x;\n                count++;\n            }\n        } else if (cmd == 2) {\n            if (count == 0) printf("Empty\\n");\n            else {\n                printf("Removed %d\\n", q[front]);\n                front = (front + 1) % MAX;\n                count--;\n            }\n        } else {\n            for (int i = 0; i < count; i++) printf("%d ", q[(front + i) % MAX]);\n            printf("\\n");\n        }\n    }\n    return 0;\n}\n',
    tries: [
      { input: "1 1 1 2 1 3 2 1 4 3 0\n", output: "Removed 1\n2 3 4 \n" },
      { input: "1 5 1 6 1 7 1 8 0\n", output: "Full\n" },
      { input: "2 0\n", output: "Empty\n" },
    ],
    learn: [
      "First in, first out",
      "Join an array's end to its start with %",
      "Tell full from empty",
    ],
    viva: [
      {
        question: "Why a circular queue and not a plain one?",
        points: [
          {
            label: "places at the front are used again",
            any: ["again", "reuse*", "waste*", "lost", "front"],
          },
          {
            label: "the plain one seems full too early",
            any: ["full", "early", "empty places", "free"],
          },
        ],
        model:
          'In a plain array the places before the front stay empty forever, so it\'s "full" with free places. The circle uses them again.',
      },
      {
        question: "How do you tell a full queue from an empty one?",
        points: [
          {
            label: "a count, or one place left free",
            any: ["count", "size", "one place", "free", "empty slot"],
          },
          { label: "front and rear are equal in both cases", any: ["same", "equal", "both"] },
        ],
        model:
          "With a count. Front and rear alone look the same in both cases, unless one place is always left free.",
      },
    ],
  },
  {
    id: "linked-list",
    title: "Singly linked list: insert, delete and display",
    subject: "Data structures",
    language: "c",
    keys: ["linked list", "singly linked"],
    aim: "To insert at the front and the end of a linked list, delete a value and display the list.",
    theory:
      "Each node holds a value and the address of the next node; the last one holds NULL. Nodes are made with malloc and may lie anywhere in memory. Inserting only changes links, nothing is moved, but reaching the k-th node means walking there.",
    steps: [
      "Start",
      "Set head = NULL",
      "Read a command until 0 comes",
      "For 1: make a node, let it point to head, make it the head",
      "For 2: make a node, walk to the last one and link it there",
      "For 3: find the value while keeping the node before it, link past it and free it",
      "For 4: walk from head to NULL and print each value",
      "Stop",
    ],
    cost: "O(1) at the front, O(n) at the end, for deleting and for printing.",
    code: '#include <stdio.h>\n#include <stdlib.h>\n\nstruct Node {\n    int data;\n    struct Node *next;\n};\n\nint main() {\n    struct Node *head = NULL;\n    int cmd, x;\n    while (scanf("%d", &cmd) == 1 && cmd != 0) {\n        if (cmd == 1 || cmd == 2) {\n            scanf("%d", &x);\n            struct Node *n = malloc(sizeof(struct Node));\n            n->data = x;\n            n->next = NULL;\n            if (cmd == 1 || head == NULL) {\n                n->next = head;\n                head = n;\n            } else {\n                struct Node *p = head;\n                while (p->next != NULL) p = p->next;\n                p->next = n;\n            }\n        } else if (cmd == 3) {\n            scanf("%d", &x);\n            struct Node *p = head, *before = NULL;\n            while (p != NULL && p->data != x) {\n                before = p;\n                p = p->next;\n            }\n            if (p == NULL) printf("%d is not there\\n", x);\n            else {\n                if (before == NULL) head = p->next;\n                else before->next = p->next;\n                free(p);\n            }\n        } else {\n            for (struct Node *p = head; p != NULL; p = p->next) printf("%d -> ", p->data);\n            printf("NULL\\n");\n        }\n    }\n    return 0;\n}\n',
    tries: [
      {
        input: "1 20 1 10 2 30 4 3 20 4 0\n",
        output: "10 -> 20 -> 30 -> NULL\n10 -> 30 -> NULL\n",
      },
      { input: "3 5 4 0\n", output: "5 is not there\nNULL\n" },
    ],
    learn: [
      "Link nodes with pointers",
      "Keep the node before when deleting",
      "Free what you've made",
    ],
    viva: [
      {
        question: "What goes wrong if you write head = n before n->next = head?",
        points: [
          {
            label: "the rest of the list is lost",
            any: ["out of reach", "reach", "lost", "rest", "gone", "unreachable"],
          },
          { label: "n points to itself", any: ["itself", "circle", "loop"] },
        ],
        model:
          "head would already be n, so n would point to itself, and the old list would be out of reach.",
      },
      {
        question: "What does an array do better than a linked list?",
        points: [
          {
            label: "reaching any element at once",
            any: ["index", "any", "directly", "random", "at once"],
          },
          {
            label: "less memory, close together",
            any: ["memory", "cache", "pointer*", "together", "side"],
          },
        ],
        model:
          "It reaches element 500 directly, needs no pointers, and its values lie side by side, which the processor likes.",
      },
    ],
  },
  {
    id: "infix-postfix",
    title: "Convert infix to postfix",
    subject: "Data structures",
    language: "c",
    keys: ["infix", "postfix", "reverse polish", "expression conversion"],
    aim: "To convert an expression such as a+b*c into postfix form with a stack.",
    theory:
      "In postfix the operator stands after its operands, so no brackets are needed and a machine can work it out from left to right. Operands go straight to the output. Operators wait on a stack; an operator pushes out those that bind at least as strongly. A closing bracket empties the stack down to its partner.",
    steps: [
      "Start",
      "Read the expression",
      "For each character: a letter or digit goes to the output",
      "An opening bracket is pushed",
      "A closing bracket: pop to the output until the opening one",
      "An operator: pop operators of the same or higher rank, then push it",
      "At the end pop everything that's left",
      "Print the output",
      "Stop",
    ],
    cost: "O(n): each character is pushed and popped at most once.",
    code: "#include <stdio.h>\n#include <ctype.h>\n\nint rank(char c) {\n    if (c == '*' || c == '/') return 2;\n    if (c == '+' || c == '-') return 1;\n    return 0;\n}\n\nint main() {\n    char in[100], stack[100];\n    int top = -1;\n    scanf(\"%99s\", in);\n    for (int i = 0; in[i] != '\\0'; i++) {\n        char c = in[i];\n        if (isalnum(c)) printf(\"%c\", c);\n        else if (c == '(') stack[++top] = c;\n        else if (c == ')') {\n            while (stack[top] != '(') printf(\"%c\", stack[top--]);\n            top--;\n        } else {\n            while (top >= 0 && rank(stack[top]) >= rank(c)) printf(\"%c\", stack[top--]);\n            stack[++top] = c;\n        }\n    }\n    while (top >= 0) printf(\"%c\", stack[top--]);\n    printf(\"\\n\");\n    return 0;\n}\n",
    tries: [
      { input: "a+b*c\n", output: "abc*+\n" },
      { input: "(a+b)*c\n", output: "ab+c*\n" },
      { input: "a-b-c\n", output: "ab-c-\n" },
    ],
    learn: [
      "Use a stack for what must wait",
      "Give operators a rank",
      "Work an expression out without brackets",
    ],
    viva: [
      {
        question: "What is a-b-c in postfix, and why not abc--?",
        points: [
          { label: "ab-c-", any: ["ab", "a-b comes", "ab-c-"] },
          { label: "minus goes from left to right", any: ["left", "first", "order"] },
        ],
        model: "ab-c-. Minus works from the left, so a-b comes first; abc-- would mean a-(b-c).",
      },
      {
        question: "Why does an opening bracket have rank 0?",
        points: [
          {
            label: "operators inside don't push it out",
            any: ["push*", "stay*", "inside", "pop*"],
          },
          {
            label: "only its partner removes it",
            any: ["partner", "closing", "removes", "matching"],
          },
        ],
        model:
          "So that no operator inside pushes it off the stack. Only the closing bracket takes it away.",
      },
    ],
  },
  {
    id: "bst",
    title: "Binary search tree: insert and traverse",
    subject: "Data structures",
    language: "c",
    keys: ["binary search tree", "bst", "tree traversal", "inorder", "preorder", "binary tree"],
    aim: "To build a binary search tree and print it in inorder, preorder and postorder.",
    theory:
      "In a binary search tree smaller values go left and larger ones right, at every node. So searching follows one path. Inorder (left, node, right) prints the values sorted. Preorder is used to copy a tree, postorder to delete one. Sorted input makes a tree that's only a line.",
    steps: [
      "Start",
      "Read n and insert each value: if the place is empty make a node there; if smaller go left, otherwise go right",
      "Inorder: left, print, right",
      "Preorder: print, left, right",
      "Postorder: left, right, print",
      "Stop",
    ],
    cost: "O(h) for an insertion, where h is the height: log n when balanced, n at worst.",
    code: '#include <stdio.h>\n#include <stdlib.h>\n\nstruct Node {\n    int data;\n    struct Node *left, *right;\n};\n\nstruct Node *insert(struct Node *t, int x) {\n    if (t == NULL) {\n        t = malloc(sizeof(struct Node));\n        t->data = x;\n        t->left = t->right = NULL;\n    } else if (x < t->data) t->left = insert(t->left, x);\n    else t->right = insert(t->right, x);\n    return t;\n}\n\nvoid show(struct Node *t, int order) {\n    if (t == NULL) return;\n    if (order == 0) printf("%d ", t->data);\n    show(t->left, order);\n    if (order == 1) printf("%d ", t->data);\n    show(t->right, order);\n    if (order == 2) printf("%d ", t->data);\n}\n\nint main() {\n    struct Node *root = NULL;\n    int n, x;\n    scanf("%d", &n);\n    while (n-- > 0) {\n        scanf("%d", &x);\n        root = insert(root, x);\n    }\n    printf("Inorder: ");\n    show(root, 1);\n    printf("\\nPreorder: ");\n    show(root, 0);\n    printf("\\nPostorder: ");\n    show(root, 2);\n    printf("\\n");\n    return 0;\n}\n',
    tries: [
      {
        input: "5 50 30 70 20 40\n",
        output: "Inorder: 20 30 40 50 70 \nPreorder: 50 30 20 40 70 \nPostorder: 20 40 30 70 50 \n",
      },
      { input: "3 1 2 3\n", output: "Inorder: 1 2 3 \nPreorder: 1 2 3 \nPostorder: 3 2 1 \n" },
    ],
    learn: [
      "Keep order while inserting",
      "Walk a tree in three ways",
      "See when a tree becomes a line",
    ],
    viva: [
      {
        question: "Why does inorder print sorted values?",
        points: [
          { label: "the left side is smaller", any: ["left", "smaller"] },
          {
            label: "then the node, then the larger ones",
            any: ["then", "right", "larger", "node"],
          },
        ],
        model:
          "Everything on the left is smaller and printed first, then the node, then everything on the right, which is larger. That's true at every node.",
      },
      {
        question: "What tree do you get from 1, 2, 3, 4, 5?",
        points: [
          { label: "a line to the right", any: ["line", "right", "chain", "list", "skew*"] },
          { label: "searching takes n steps", any: ["n", "linear", "slow", "all"] },
        ],
        model:
          "Each value goes to the right of the last: a line. Searching is then as slow as in a list; balanced trees avoid that.",
      },
    ],
  },
  {
    id: "bfs-dfs",
    title: "Breadth-first and depth-first search in a graph",
    subject: "Data structures",
    language: "c",
    keys: [
      "bfs",
      "dfs",
      "breadth first",
      "depth first",
      "breadth-first",
      "depth-first",
      "graph traversal",
    ],
    aim: "To visit all vertices of a graph breadth first and depth first.",
    theory:
      "BFS visits all neighbours before going further and uses a queue; in a graph without weights it finds shortest paths. DFS follows one path as deep as it goes and then steps back; recursion does the remembering. Both mark visited vertices so that circles don't trap them.",
    steps: [
      "Start",
      "Read the number of vertices and edges and fill the matrix",
      "BFS: put 0 into a queue and mark it; while the queue isn't empty take one out, print it, and add its unmarked neighbours",
      "DFS: mark a vertex, print it, and visit each unmarked neighbour the same way",
      "Stop",
    ],
    cost: "O(V²) with a matrix, O(V + E) with lists.",
    code: '#include <stdio.h>\n\nint n, g[20][20], seen[20];\n\nvoid dfs(int v) {\n    seen[v] = 1;\n    printf("%d ", v);\n    for (int w = 0; w < n; w++)\n        if (g[v][w] && !seen[w]) dfs(w);\n}\n\nint main() {\n    int e, a, b, q[20], front = 0, rear = 0;\n    scanf("%d %d", &n, &e);\n    while (e-- > 0) {\n        scanf("%d %d", &a, &b);\n        g[a][b] = g[b][a] = 1;\n    }\n    printf("BFS: ");\n    q[rear++] = 0;\n    seen[0] = 1;\n    while (front < rear) {\n        int v = q[front++];\n        printf("%d ", v);\n        for (int w = 0; w < n; w++) {\n            if (g[v][w] && !seen[w]) {\n                seen[w] = 1;\n                q[rear++] = w;\n            }\n        }\n    }\n    for (int i = 0; i < n; i++) seen[i] = 0;\n    printf("\\nDFS: ");\n    dfs(0);\n    printf("\\n");\n    return 0;\n}\n',
    tries: [
      { input: "5 5 0 1 0 2 1 3 2 4 3 4\n", output: "BFS: 0 1 2 3 4 \nDFS: 0 1 3 4 2 \n" },
      { input: "3 2 0 1 1 2\n", output: "BFS: 0 1 2 \nDFS: 0 1 2 \n" },
    ],
    learn: [
      "Queue for wide, recursion for deep",
      "Mark what was visited",
      "Choose the search that fits",
    ],
    viva: [
      {
        question: "Which one finds the shortest path, and why?",
        points: [
          { label: "BFS", any: ["bfs", "breadth"] },
          {
            label: "it goes out ring by ring",
            any: ["ring", "level", "distance", "nearest", "near"],
          },
        ],
        model:
          "BFS, when all edges count the same: it reaches everything at distance 1 before anything at distance 2.",
      },
      {
        question: "What happens without the array seen?",
        points: [
          {
            label: "a circle never ends",
            any: ["never", "forever", "circle", "cycle", "loop*", "infinite"],
          },
          {
            label: "vertices are visited again",
            any: ["walk around", "forever", "again", "twice", "many times", "repeat*"],
          },
        ],
        model: "In a graph with a circle the search would walk around forever.",
      },
    ],
  },
  {
    id: "dijkstra",
    title: "Shortest paths with Dijkstra's algorithm",
    subject: "Data structures",
    language: "c",
    keys: ["dijkstra*", "shortest path"],
    aim: "To find the shortest distance from one vertex to all others.",
    theory:
      'Every vertex has a distance, 0 for the start and infinity for the rest. The nearest vertex not yet settled is taken: its distance is final, because any detour would be longer. Then its neighbours are improved. Weights may not be negative, or "final" would be wrong.',
    steps: [
      "Start",
      "Read the matrix of weights, 0 for no edge",
      "Set all distances to infinity and the start to 0",
      "Repeat n times: choose the unsettled vertex with the smallest distance, settle it, and for each neighbour keep the smaller of its distance and the way through this vertex",
      "Print the distances",
      "Stop",
    ],
    cost: "O(V²) with an array, O((V + E) log V) with a heap.",
    code: '#include <stdio.h>\n#define INF 9999\n\nint main() {\n    int n, g[10][10], dist[10], done[10] = {0};\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++)\n        for (int j = 0; j < n; j++) scanf("%d", &g[i][j]);\n    for (int i = 0; i < n; i++) dist[i] = INF;\n    dist[0] = 0;\n    for (int round = 0; round < n; round++) {\n        int u = -1;\n        for (int i = 0; i < n; i++)\n            if (!done[i] && (u == -1 || dist[i] < dist[u])) u = i;\n        done[u] = 1;\n        for (int v = 0; v < n; v++)\n            if (g[u][v] && dist[u] + g[u][v] < dist[v]) dist[v] = dist[u] + g[u][v];\n    }\n    for (int i = 0; i < n; i++) printf("0 to %d: %d\\n", i, dist[i]);\n    return 0;\n}\n',
    tries: [
      {
        input: "4 0 1 4 0 1 0 2 6 4 2 0 3 0 6 3 0\n",
        output: "0 to 0: 0\n0 to 1: 1\n0 to 2: 3\n0 to 3: 6\n",
      },
    ],
    learn: [
      "Settle the nearest first",
      "Improve distances through a vertex",
      "Know why weights can't be negative",
    ],
    viva: [
      {
        question: "Why may no weight be negative?",
        points: [
          {
            label: "a settled distance would not be final",
            any: ["final", "settled", "shorter later", "later", "wrong"],
          },
          { label: "Bellman-Ford handles them", any: ["bellman*", "handles", "bellman"] },
        ],
        model:
          "A vertex is settled because every other way is longer. With a negative edge a later way could be shorter. Bellman-Ford handles that.",
      },
      {
        question: "Where is this used?",
        points: [
          { label: "maps and routes", any: ["map*", "route*", "road*", "navigation", "gps"] },
          { label: "networks, routers", any: ["network*", "router*", "ospf", "packet*"] },
        ],
        model:
          "In navigation, and inside networks: routers with OSPF work out their tables with it.",
      },
    ],
  },
  {
    id: "mst",
    title: "Minimum spanning tree with Prim's algorithm",
    subject: "Data structures",
    language: "c",
    keys: ["spanning tree", "prim*", "kruskal*", "mst"],
    aim: "To connect all vertices with the smallest total weight.",
    theory:
      "A spanning tree joins n vertices with n - 1 edges and no circle. Prim starts with one vertex and always adds the cheapest edge that leads from the tree to a new vertex. Kruskal instead sorts all edges and takes each that makes no circle. Both give the smallest total.",
    steps: [
      "Start",
      "Read the matrix of weights, 0 for no edge",
      "Put vertex 0 into the tree",
      "Repeat n - 1 times: among edges from the tree to a vertex outside, choose the cheapest; print it, add its weight, take the vertex in",
      "Print the total",
      "Stop",
    ],
    cost: "O(V³) as written here, O(V²) with a list of best edges.",
    code: '#include <stdio.h>\n#define INF 9999\n\nint main() {\n    int n, g[10][10], in[10] = {0}, total = 0;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++)\n        for (int j = 0; j < n; j++) scanf("%d", &g[i][j]);\n    in[0] = 1;\n    for (int k = 1; k < n; k++) {\n        int best = INF, from = 0, to = 0;\n        for (int i = 0; i < n; i++)\n            for (int j = 0; j < n; j++)\n                if (in[i] && !in[j] && g[i][j] && g[i][j] < best) {\n                    best = g[i][j];\n                    from = i;\n                    to = j;\n                }\n        in[to] = 1;\n        total += best;\n        printf("%d - %d: %d\\n", from, to, best);\n    }\n    printf("Total: %d\\n", total);\n    return 0;\n}\n',
    tries: [
      {
        input: "4 0 2 0 6 2 0 3 8 0 3 0 5 6 8 5 0\n",
        output: "0 - 1: 2\n1 - 2: 3\n2 - 3: 5\nTotal: 10\n",
      },
    ],
    learn: ["Choose greedily and be right", "Tell Prim from Kruskal", "Count the edges of a tree"],
    viva: [
      {
        question: "How is Kruskal different from Prim?",
        points: [
          { label: "Kruskal takes edges by weight", any: ["sort*", "edge*", "weight", "cheapest"] },
          { label: "Prim grows one tree", any: ["grow*", "one tree", "vertex", "from the tree"] },
        ],
        model:
          "Prim grows one tree vertex by vertex. Kruskal goes through all edges by weight and joins pieces, skipping those that make a circle.",
      },
      {
        question: "How many edges has the tree, and why?",
        points: [
          { label: "n - 1", any: ["n - 1", "n-1", "one less"] },
          { label: "one more makes a circle", any: ["circle", "cycle", "loop", "one more"] },
        ],
        model:
          "n - 1: each edge brings in one new vertex after the first. One more would make a circle.",
      },
    ],
  },
  {
    id: "knapsack",
    title: "0/1 knapsack with dynamic programming",
    subject: "Data structures",
    language: "c",
    keys: ["knapsack", "dynamic programming"],
    aim: "To choose items with the greatest total value that still fit into a bag.",
    theory:
      "For every item there are two choices: leave it or take it. best[w] is the greatest value for a bag of capacity w with the items seen so far. Going through w from the top down makes sure that each item is used at most once. Choosing by value per weight can be wrong here.",
    steps: [
      "Start",
      "Read n and the capacity",
      "Read weight and value of each item",
      "Set best[w] = 0 for every w",
      "For each item, for w from the capacity down to its weight: best[w] is the larger of best[w] and best[w - weight] + value",
      "Print best[capacity]",
      "Stop",
    ],
    cost: "O(n x W) time, O(W) memory.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, cap, best[1001] = {0};\n    scanf("%d %d", &n, &cap);\n    for (int i = 0; i < n; i++) {\n        int wt, val;\n        scanf("%d %d", &wt, &val);\n        for (int w = cap; w >= wt; w--) {\n            int with = best[w - wt] + val;\n            if (with > best[w]) best[w] = with;\n        }\n    }\n    printf("Best value: %d\\n", best[cap]);\n    return 0;\n}\n',
    tries: [
      { input: "3 50 10 60 20 100 30 120\n", output: "Best value: 220\n" },
      { input: "2 5 6 10 7 20\n", output: "Best value: 0\n" },
    ],
    learn: ["Build a table of smaller answers", "Take it or leave it", "See why greedy fails"],
    viva: [
      {
        question: "Why does w go downwards?",
        points: [
          {
            label: "so that an item isn't taken twice",
            any: ["twice", "once", "again", "same item"],
          },
          {
            label: "going up uses values that already hold it",
            any: ["up*", "already", "updated", "new"],
          },
        ],
        model:
          "best[w - weight] must still be the value without this item. Going upwards it could already hold it, and the item would be used twice.",
      },
      {
        question: "Why isn't value per weight good enough?",
        points: [
          { label: "items can't be cut", any: ["cut", "whole", "0/1", "fraction*", "part"] },
          {
            label: "the best ratio may waste space",
            any: ["worth more", "together", "waste*", "space", "room", "combination", "example"],
          },
        ],
        model:
          "Items can't be cut. With weights 10, 20, 30 and values 60, 100, 120 for 50, the best ratio is the first, but the second and third together are worth more.",
      },
    ],
  },
  {
    id: "hashing",
    title: "Hash table with linear probing",
    subject: "Data structures",
    language: "c",
    keys: ["hash table", "hashing", "linear probing", "collision*"],
    aim: "To store numbers in a hash table and solve collisions by linear probing.",
    theory:
      "A hash function turns a key into a place, here key % SIZE. Two keys may want the same place: a collision. With linear probing the next free place is taken. Searching goes the same way and stops at an empty place. The table should stay clearly under full, or long runs form.",
    steps: [
      "Start",
      "Set all places to empty",
      "Read n keys: start at key % SIZE and go on until a free place is found; store it",
      "Print the table",
      "Read a key to search: start at its place and go on until it's found or a place is empty",
      "Print the result",
      "Stop",
    ],
    cost: "O(1) on average, O(n) when the table is nearly full.",
    code: '#include <stdio.h>\n#define SIZE 10\n\nint main() {\n    int t[SIZE], n, x;\n    for (int i = 0; i < SIZE; i++) t[i] = -1;\n    scanf("%d", &n);\n    while (n-- > 0) {\n        scanf("%d", &x);\n        int at = x % SIZE;\n        while (t[at] != -1) at = (at + 1) % SIZE;\n        t[at] = x;\n    }\n    for (int i = 0; i < SIZE; i++)\n        if (t[i] != -1) printf("%d: %d\\n", i, t[i]);\n    scanf("%d", &x);\n    int at = x % SIZE, tries = 1;\n    while (t[at] != -1 && t[at] != x) {\n        at = (at + 1) % SIZE;\n        tries++;\n    }\n    if (t[at] == x) printf("%d found at %d after %d looks\\n", x, at, tries);\n    else printf("%d not found after %d looks\\n", x, tries);\n    return 0;\n}\n',
    tries: [
      {
        input: "4 15 25 35 7 35\n",
        output: "5: 15\n6: 25\n7: 35\n8: 7\n35 found at 7 after 3 looks\n",
      },
      { input: "3 1 2 3 11\n", output: "1: 1\n2: 2\n3: 3\n11 not found after 4 looks\n" },
    ],
    learn: ["Turn a key into a place", "Handle collisions", "Keep a table loosely filled"],
    viva: [
      {
        question: "What is a collision, and which other way is there to solve it?",
        points: [
          { label: "two keys want one place", any: ["two", "same place", "same index", "both"] },
          { label: "a list at each place", any: ["chain*", "list", "linked", "separate"] },
        ],
        model:
          "Two keys get the same place. Besides taking the next free place, each place can hold a list: separate chaining.",
      },
      {
        question: "Why can't you simply empty a place when you delete?",
        points: [
          { label: "the search stops at an empty place", any: ["stop*", "empty", "search"] },
          {
            label: "later keys are no longer found",
            any: ["further on", "be found", "later", "behind", "after", "not found", "lost"],
          },
        ],
        model:
          "A search stops at an empty place, so keys stored further on wouldn't be found. Deleted places get a special mark.",
      },
    ],
  },
  {
    id: "n-queens",
    title: "N-Queens with backtracking",
    subject: "Data structures",
    language: "c",
    keys: ["queens", "backtracking"],
    aim: "To place n queens on an n x n board so that none attacks another, and count the solutions.",
    theory:
      "Backtracking builds a solution step by step and goes back as soon as it can't succeed. One queen is placed in each row; a column is allowed if no earlier queen shares it or a diagonal. Two queens share a diagonal when the distance in rows equals the distance in columns.",
    steps: [
      "Start",
      "Read n",
      "For a row: if all rows are filled, count a solution and print the first",
      "Otherwise try each column: if it's safe, place the queen and go to the next row; afterwards try the next column",
      "Print the number of solutions",
      "Stop",
    ],
    cost: "At most n! tries; far fewer with the check.",
    code: '#include <stdio.h>\n#include <stdlib.h>\n\nint n, col[12], count = 0;\n\nint safe(int row, int c) {\n    for (int r = 0; r < row; r++)\n        if (col[r] == c || abs(col[r] - c) == row - r) return 0;\n    return 1;\n}\n\nvoid place(int row) {\n    if (row == n) {\n        count++;\n        if (count == 1) {\n            for (int r = 0; r < n; r++) printf("%d ", col[r] + 1);\n            printf("\\n");\n        }\n        return;\n    }\n    for (int c = 0; c < n; c++) {\n        if (safe(row, c)) {\n            col[row] = c;\n            place(row + 1);\n        }\n    }\n}\n\nint main() {\n    scanf("%d", &n);\n    place(0);\n    printf("Solutions: %d\\n", count);\n    return 0;\n}\n',
    tries: [
      { input: "4\n", output: "2 4 1 3 \nSolutions: 2\n" },
      { input: "6\n", output: "2 4 6 1 3 5 \nSolutions: 4\n" },
      { input: "3\n", output: "Solutions: 0\n" },
    ],
    learn: ["Try, check, go back", "Cut a search early", "Turn a rule into a test"],
    viva: [
      {
        question: "What does backtracking save compared with trying everything?",
        points: [
          {
            label: "it stops as soon as a rule is broken",
            any: ["at once", "goes back", "early", "as soon", "stop*", "broken", "cut*"],
          },
          {
            label: "all boards that begin like that are skipped",
            any: ["skip*", "begin", "rest", "branch*"],
          },
        ],
        model:
          "When two queens attack each other it goes back at once, so all boards that begin that way are never tried.",
      },
      {
        question: "How do you see that two queens share a diagonal?",
        points: [
          {
            label: "equal distance in rows and columns",
            any: ["distance", "difference", "equal", "rows", "columns"],
          },
          {
            label: "the absolute value",
            any: ["as many", "apart", "c1", "abs*", "both directions", "either"],
          },
        ],
        model: "If they are as many rows apart as columns: |r1 - r2| = |c1 - c2|.",
      },
    ],
  },
  {
    id: "java-class",
    title: "Class, object and constructor",
    subject: "Java and OOP",
    language: "java",
    keys: ["class and object", "constructor", "constructor overloading", "class with"],
    aim: "To write a class with private fields, two constructors and methods, and use its objects.",
    theory:
      "A class is a plan; an object is built from it with new. Fields hold its state, methods what it can do. A constructor has the class's name and runs when the object is made. Two constructors with different parameters are overloaded. Private fields can only be changed through methods, which can refuse nonsense.",
    steps: [
      "Start",
      "Define the class Account with a name and a balance",
      "Write a constructor for both values and one that starts with 0",
      "Write deposit and withdraw, which refuse impossible amounts",
      "In main read a name and an amount, make objects and call the methods",
      "Print the balances",
      "Stop",
    ],
    cost: "O(1) for each method.",
    code: 'import java.util.Scanner;\n\nclass Account {\n    private String name;\n    private double balance;\n\n    Account(String name, double balance) {\n        this.name = name;\n        this.balance = balance;\n    }\n\n    Account(String name) {\n        this(name, 0);\n    }\n\n    void deposit(double amount) {\n        if (amount > 0) balance += amount;\n    }\n\n    boolean withdraw(double amount) {\n        if (amount > balance) return false;\n        balance -= amount;\n        return true;\n    }\n\n    void show() {\n        System.out.println(name + ": " + balance);\n    }\n}\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        String name = in.next();\n        double amount = in.nextDouble();\n        Account first = new Account(name, amount);\n        Account second = new Account("New");\n        second.deposit(100);\n        System.out.println("Withdraw 200: " + first.withdraw(200));\n        first.show();\n        second.show();\n    }\n}\n',
    tries: [
      { input: "Asha 500\n", output: "Withdraw 200: true\nAsha: 300.0\nNew: 100.0\n" },
      { input: "Ravi 50\n", output: "Withdraw 200: false\nRavi: 50.0\nNew: 100.0\n" },
    ],
    learn: ["Tell a class from an object", "Overload a constructor", "Protect fields with private"],
    viva: [
      {
        question: "What does this.name = name mean?",
        points: [
          { label: "this.name is the object's field", any: ["field", "object", "this"] },
          { label: "name is the parameter", any: ["parameter", "given", "argument"] },
        ],
        model:
          "this.name is the field of the object being made; name alone is the parameter. Without this the parameter would be set to itself.",
      },
      {
        question: "Why is balance private?",
        points: [
          {
            label: "nobody can change it from outside",
            any: ["only change", "only through", "outside", "directly", "nobody", "other class*"],
          },
          {
            label: "the methods check the amount",
            any: ["check*", "valid*", "refuse*", "rule*", "method*"],
          },
        ],
        model: "So that it can only change through deposit and withdraw, which check the amount.",
      },
    ],
  },
  {
    id: "java-inheritance",
    title: "Inheritance and method overriding",
    subject: "Java and OOP",
    language: "java",
    keys: ["inheritance", "overriding", "polymorphism", "abstract class", "interface", "dynamic"],
    aim: "To derive classes from an abstract class and call their own versions of a method.",
    theory:
      "A child class gets everything its parent has and can replace methods (overriding). A variable of the parent's type can hold any child; which method runs is decided by the object, while the program runs. That's polymorphism. An abstract class has methods without code that every child must write.",
    steps: [
      "Start",
      "Define the abstract class Shape with area()",
      "Derive Circle and Rectangle, each with its own area()",
      "Read the sizes",
      "Put both into an array of Shape",
      "Go through the array and print each area",
      "Stop",
    ],
    cost: "O(n) for n shapes.",
    code: 'import java.util.Scanner;\n\nabstract class Shape {\n    abstract double area();\n\n    String name() {\n        return "Shape";\n    }\n}\n\nclass Circle extends Shape {\n    double r;\n\n    Circle(double r) {\n        this.r = r;\n    }\n\n    @Override\n    double area() {\n        return 3.14159 * r * r;\n    }\n\n    @Override\n    String name() {\n        return "Circle";\n    }\n}\n\nclass Rectangle extends Shape {\n    double w, h;\n\n    Rectangle(double w, double h) {\n        this.w = w;\n        this.h = h;\n    }\n\n    @Override\n    double area() {\n        return w * h;\n    }\n}\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        Shape[] shapes = {new Circle(in.nextDouble()), new Rectangle(in.nextDouble(), in.nextDouble())};\n        for (Shape s : shapes) {\n            System.out.printf("%s: %.2f%n", s.name(), s.area());\n        }\n    }\n}\n',
    tries: [
      { input: "2 3 4\n", output: "Circle: 12.57\nShape: 12.00\n" },
      { input: "1 1 1\n", output: "Circle: 3.14\nShape: 1.00\n" },
    ],
    learn: [
      "Reuse code by inheriting",
      "Replace a method in a child",
      "Let the object decide what runs",
    ],
    viva: [
      {
        question: "Why does the rectangle print Shape?",
        points: [
          {
            label: "it doesn't override name()",
            any: ["override*", "not written", "no name", "missing"],
          },
          { label: "so the parent's runs", any: ["parent", "inherit*", "shape's"] },
        ],
        model: "Rectangle has no name() of its own, so it uses the one it inherited from Shape.",
      },
      {
        question: "Can you write new Shape()?",
        points: [
          { label: "no, it's abstract", any: ["no", "abstract", "cannot"] },
          { label: "area() has no code", any: ["no code", "body", "incomplete", "area"] },
        ],
        model: "No. An abstract class can't be made into an object, because area() has no code.",
      },
    ],
  },
  {
    id: "java-exception",
    title: "Exception handling",
    subject: "Java and OOP",
    language: "java",
    keys: ["exception", "try catch", "try and catch", "user defined exception", "error handling"],
    aim: "To handle errors with try, catch and finally, and to throw an exception of your own.",
    theory:
      "An exception stops the normal flow and looks for a catch that fits. finally runs in every case. Checked exceptions must be caught or declared; unchecked ones, such as dividing by 0, come from mistakes in the program. An own exception class gives an error a name.",
    steps: [
      "Start",
      "Define the exception InvalidAge",
      "Read two numbers and divide inside a try; catch the division by 0",
      "In finally print that the division is over",
      "Read an age; throw InvalidAge if it's below 18, and catch it",
      "Stop",
    ],
    cost: "O(1).",
    code: 'import java.util.Scanner;\n\nclass InvalidAge extends Exception {\n    InvalidAge(String message) {\n        super(message);\n    }\n}\n\npublic class Main {\n    static void check(int age) throws InvalidAge {\n        if (age < 18) throw new InvalidAge("Age " + age + " is below 18");\n        System.out.println("Allowed to vote");\n    }\n\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        int a = in.nextInt(), b = in.nextInt(), age = in.nextInt();\n        try {\n            System.out.println("Result: " + a / b);\n        } catch (ArithmeticException e) {\n            System.out.println("Cannot divide by zero");\n        } finally {\n            System.out.println("Division done");\n        }\n        try {\n            check(age);\n        } catch (InvalidAge e) {\n            System.out.println("Refused: " + e.getMessage());\n        }\n    }\n}\n',
    tries: [
      { input: "10 2 21\n", output: "Result: 5\nDivision done\nAllowed to vote\n" },
      {
        input: "5 0 15\n",
        output: "Cannot divide by zero\nDivision done\nRefused: Age 15 is below 18\n",
      },
    ],
    learn: ["Separate the normal way from the error", "Tidy up in finally", "Name your own error"],
    viva: [
      {
        question: "When does finally run?",
        points: [
          {
            label: "always, with or without an error",
            any: ["always", "both", "every", "with or without"],
          },
          {
            label: "it's for closing and tidying",
            any: ["clos*", "tidy*", "release*", "clean*", "file*"],
          },
        ],
        model:
          "Always, whether an exception came or not. It's the place to close files and connections.",
      },
      {
        question: "What's the difference between throw and throws?",
        points: [
          { label: "throw raises one now", any: ["throw", "raises", "now", "inside"] },
          {
            label: "throws says that a method may",
            any: ["may", "declar*", "signature", "method", "warn*"],
          },
        ],
        model:
          "throw raises an exception at that line. throws, in the head of a method, warns callers that it may happen.",
      },
    ],
  },
  {
    id: "java-strings",
    title: "String handling in Java",
    subject: "Java and OOP",
    language: "java",
    keys: [
      "string handling",
      "string functions",
      "string methods",
      "string operations",
      "count vowels",
      "vowels",
    ],
    aim: "To count vowels and words in a sentence, reverse it and change its case with string methods.",
    theory:
      "A String in Java can't be changed; methods such as toUpperCase give back a new one. Building a text piece by piece should use StringBuilder, or each + copies everything so far. Strings are compared with equals; == asks whether they're the same object.",
    steps: [
      "Start",
      "Read a line",
      "Split it at spaces and count the words",
      "Go through its characters and count vowels, capitals too",
      "Reverse it with a StringBuilder",
      "Print all results",
      "Stop",
    ],
    cost: "O(n).",
    code: 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        String line = in.nextLine();\n        int vowels = 0;\n        for (char c : line.toLowerCase().toCharArray()) {\n            if ("aeiou".indexOf(c) >= 0) vowels++;\n        }\n        String back = new StringBuilder(line).reverse().toString();\n        System.out.println("Words: " + line.trim().split(" ").length);\n        System.out.println("Vowels: " + vowels);\n        System.out.println("Capitals: " + line.toUpperCase());\n        System.out.println("Reversed: " + back);\n    }\n}\n',
    tries: [
      {
        input: "Learn Java by doing\n",
        output:
          "Words: 4\nVowels: 6\nCapitals: LEARN JAVA BY DOING\nReversed: gniod yb avaJ nraeL\n",
      },
      { input: "Aeiou\n", output: "Words: 1\nVowels: 5\nCapitals: AEIOU\nReversed: uoieA\n" },
    ],
    learn: ["Use ready string methods", "Build text with StringBuilder", "Compare with equals"],
    viva: [
      {
        question: "Why equals and not ==?",
        points: [
          {
            label: "== compares the objects",
            any: ["object*", "reference*", "address*", "same place"],
          },
          {
            label: "equals compares the letters",
            any: ["letter*", "content*", "character*", "text"],
          },
        ],
        model:
          "== asks whether both are the same object. equals compares the characters, which is what you mean.",
      },
      {
        question: "Why use a StringBuilder?",
        points: [
          { label: "a String can't change", any: ["cannot change", "immutable", "new one"] },
          {
            label: "+ in a loop copies again and again",
            any: ["copy", "copies", "slow*", "again", "loop"],
          },
        ],
        model:
          "A String can't change, so every + makes a new one and copies all characters. In a loop that gets slow.",
      },
    ],
  },
  {
    id: "python-lists",
    title: "List operations in Python",
    subject: "Python",
    language: "python",
    keys: [
      "list operations",
      "lists in python",
      "python list",
      "list and tuple",
      "list comprehension",
    ],
    aim: "To add, remove, sort and filter the elements of a list.",
    theory:
      "A Python list grows and shrinks and may hold anything. append adds at the end, insert at a place, remove takes out the first equal value, pop the last. sort() changes the list itself, sorted() gives a new one. A list comprehension builds a list in one line.",
    steps: [
      "Start",
      "Read numbers into a list",
      "Print length, sum and largest",
      "Sort a copy",
      "Remove duplicates while keeping the order",
      "Make a list of the squares of the even numbers",
      "Print each",
      "Stop",
    ],
    cost: "O(n log n) for sorting, O(n) for the rest.",
    code: 'nums = list(map(int, input().split()))\nprint("Length:", len(nums), "Sum:", sum(nums), "Largest:", max(nums))\nprint("Sorted:", sorted(nums))\n\nunique = []\nfor x in nums:\n    if x not in unique:\n        unique.append(x)\nprint("Without repeats:", unique)\n\nsquares = [x * x for x in nums if x % 2 == 0]\nprint("Squares of even numbers:", squares)\n',
    tries: [
      {
        input: "4 7 2 7 9 4\n",
        output:
          "Length: 6 Sum: 33 Largest: 9\nSorted: [2, 4, 4, 7, 7, 9]\nWithout repeats: [4, 7, 2, 9]\nSquares of even numbers: [16, 4, 16]\n",
      },
      {
        input: "1\n",
        output:
          "Length: 1 Sum: 1 Largest: 1\nSorted: [1]\nWithout repeats: [1]\nSquares of even numbers: []\n",
      },
    ],
    learn: ["Use the methods of a list", "Tell sort from sorted", "Write a comprehension"],
    viva: [
      {
        question: "What's the difference between sort() and sorted()?",
        points: [
          {
            label: "sort changes the list and gives None",
            any: ["itself", "changes", "none", "in place"],
          },
          { label: "sorted gives a new list", any: ["new", "copy", "keeps"] },
        ],
        model:
          "nums.sort() changes the list itself and gives back None. sorted(nums) leaves it alone and gives a new list.",
      },
      {
        question: "How would you remove repeats faster?",
        points: [
          { label: "a set or dict of what was seen", any: ["set", "dict*", "seen"] },
          {
            label: "looking there takes one step",
            any: ["one step", "constant", "o(1)", "fast*", "at once"],
          },
        ],
        model:
          "Keep a set of seen values: asking a set takes one step, while x not in unique walks through the list.",
      },
    ],
  },
  {
    id: "python-dict",
    title: "Word count with a dictionary",
    subject: "Python",
    language: "python",
    keys: ["dictionary", "word count", "frequency", "count words", "count of each"],
    aim: "To count how often each word occurs in a text and print the most frequent first.",
    theory:
      'A dictionary maps keys to values and finds a key in one step on average. get(key, 0) gives 0 for a new word, so no check is needed. Sorting the pairs by count shows the most frequent words. Capitals and commas must be tidied first or "The" and "the," count apart.',
    steps: [
      "Start",
      "Read a line",
      "Make it lower case and remove commas and full stops",
      "Split it into words",
      "For each word add 1 to its count",
      "Sort by count, then by the word",
      "Print word and count",
      "Stop",
    ],
    cost: "O(n) to count, O(k log k) to sort k different words.",
    code: 'text = input().lower()\nfor mark in ",.!?":\n    text = text.replace(mark, "")\n\ncount = {}\nfor word in text.split():\n    count[word] = count.get(word, 0) + 1\n\nfor word, n in sorted(count.items(), key=lambda pair: (-pair[1], pair[0])):\n    print(word, n)\n',
    tries: [
      {
        input: "The cat and the dog and the bird.\n",
        output: "the 3\nand 2\nbird 1\ncat 1\ndog 1\n",
      },
      { input: "one\n", output: "one 1\n" },
    ],
    learn: ["Count with a dictionary", "Tidy text before counting", "Sort by a rule of your own"],
    viva: [
      {
        question: "What does count.get(word, 0) do?",
        points: [
          { label: "the count so far, or 0", any: ["0", "zero", "default", "so far"] },
          { label: "no error for a new word", any: ["error", "new", "keyerror", "missing"] },
        ],
        model:
          "It gives the count so far, and 0 if the word is new. count[word] would raise a KeyError.",
      },
      {
        question: "Why is there a minus before pair[1]?",
        points: [
          {
            label: "to put large counts first",
            any: ["large*", "descending", "first", "reverse*"],
          },
          {
            label: "while words stay in alphabetical order",
            any: ["alphabet*", "word", "tie*", "same"],
          },
        ],
        model:
          "Sorting goes upwards; the minus puts large counts first, while equal counts are still sorted by the word from a to z.",
      },
    ],
  },
  {
    id: "python-files",
    title: "Read and write a file",
    subject: "Python",
    language: "python",
    keys: [
      "file handling",
      "files in python",
      "read and write",
      "file operations",
      "text file",
      "csv",
    ],
    aim: "To write lines to a file, read them back, and count lines, words and characters.",
    theory:
      'open gives a file object; "w" starts a new file and erases the old one, "a" adds at the end, "r" reads. with closes the file even when an error happens. Reading line by line keeps only one line in memory.',
    steps: [
      "Start",
      "Read how many lines and the lines",
      "Open a file for writing and write them",
      "Open it for reading and count lines, words and characters",
      'Add one more line with "a"',
      "Print the last line of the file",
      "Stop",
    ],
    cost: "O(size of the file).",
    code: 'n = int(input())\nlines = [input() for _ in range(n)]\n\nwith open("notes.txt", "w") as f:\n    for line in lines:\n        f.write(line + "\\n")\n\nwords = chars = 0\nwith open("notes.txt") as f:\n    for line in f:\n        words += len(line.split())\n        chars += len(line.rstrip("\\n"))\nprint("Lines:", n, "Words:", words, "Characters:", chars)\n\nwith open("notes.txt", "a") as f:\n    f.write("The end\\n")\nwith open("notes.txt") as f:\n    print("Last line:", f.readlines()[-1].strip())\n',
    tries: [
      {
        input: "2\nLearn by doing\nRead your code aloud\n",
        output: "Lines: 2 Words: 7 Characters: 34\nLast line: The end\n",
      },
      { input: "1\nHello\n", output: "Lines: 1 Words: 1 Characters: 5\nLast line: The end\n" },
    ],
    learn: ["Open, use and close a file", 'Know what "w" destroys', "Read line by line"],
    viva: [
      {
        question: "Why use with and not only open?",
        points: [
          { label: "it closes the file", any: ["clos*"] },
          { label: "also after an error", any: ["error", "exception", "always", "even"] },
        ],
        model:
          "It closes the file at the end of the block, also when an error happens in between. An unclosed file may lose its last lines.",
      },
      {
        question: 'What happens to an old file with mode "w"?',
        points: [
          { label: "it's emptied", any: ["empt*", "erase*", "lost", "deleted", "overwrit*"] },
          { label: '"a" would keep it', any: ["a", "append", "keep*"] },
        ],
        model:
          'It\'s emptied at once, before anything is written. Mode "a" keeps it and adds at the end.',
      },
    ],
  },
  {
    id: "linear-regression",
    title: "Linear regression by hand",
    subject: "Machine learning",
    language: "python",
    keys: ["linear regression", "line of best fit", "least squares", "regression"],
    aim: "To find the straight line that fits a set of points best and predict a new value.",
    theory:
      "The best line makes the sum of the squared errors as small as possible. Its slope is the sum of (x - mean x)(y - mean y) divided by the sum of (x - mean x)², and it passes through the point of the two means. R² says how much of the spread the line explains: 1 is perfect, 0 no better than the mean.",
    steps: [
      "Start",
      "Read the x values, the y values and an x to predict",
      "Find both means",
      "Work out the slope and the intercept",
      "Print the line",
      "Work out R² from the errors",
      "Print the prediction",
      "Stop",
    ],
    cost: "O(n).",
    code: 'xs = list(map(float, input().split()))\nys = list(map(float, input().split()))\nnew = float(input())\n\nmx = sum(xs) / len(xs)\nmy = sum(ys) / len(ys)\ntop = sum((x - mx) * (y - my) for x, y in zip(xs, ys))\nbelow = sum((x - mx) ** 2 for x in xs)\nslope = top / below\nstart = my - slope * mx\n\nerrors = sum((y - (start + slope * x)) ** 2 for x, y in zip(xs, ys))\nspread = sum((y - my) ** 2 for y in ys)\nprint(f"y = {start:.2f} + {slope:.2f}x")\nprint(f"R squared: {1 - errors / spread:.2f}")\nprint(f"Prediction for {new:g}: {start + slope * new:.2f}")\n',
    tries: [
      {
        input: "1 2 3 4 5\n2 4 5 4 5\n6\n",
        output: "y = 2.20 + 0.60x\nR squared: 0.60\nPrediction for 6: 5.80\n",
      },
      {
        input: "1 2 3\n3 5 7\n10\n",
        output: "y = 1.00 + 2.00x\nR squared: 1.00\nPrediction for 10: 21.00\n",
      },
    ],
    learn: [
      "Turn a formula into code",
      "Read slope, intercept and R²",
      "Be careful outside the known range",
    ],
    viva: [
      {
        question: "Why are the errors squared?",
        points: [
          {
            label: "plus and minus don't cancel",
            any: ["cancel*", "negative", "positive", "sign*"],
          },
          { label: "large errors count more", any: ["large", "more", "bigger", "penal*"] },
        ],
        model:
          "So that errors above and below don't cancel, and large errors count more. It also gives an easy formula.",
      },
      {
        question: "Is a prediction for x = 100 to be trusted here?",
        points: [
          {
            label: "the data only goes to 5",
            any: ["only", "range", "outside", "far", "extrapolat*"],
          },
          {
            label: "the line may not go on",
            any: [
              "like that",
              "nothing says",
              "goes on",
              "not go on",
              "change*",
              "unknown",
              "curve",
            ],
          },
        ],
        model:
          "No. The data covers 1 to 5, and nothing says that the line goes on like that far outside.",
      },
    ],
  },
  {
    id: "knn",
    title: "k nearest neighbours",
    subject: "Machine learning",
    language: "python",
    keys: ["k nearest", "knn", "k-nn", "nearest neighbo*"],
    aim: "To classify a point by the classes of its k nearest neighbours.",
    theory:
      "k-NN keeps all training points and learns nothing beforehand. For a new point it measures the distance to each, takes the k nearest and lets them vote. A small k follows noise, a large one blurs the border. Features must be on a similar scale, or the largest one decides alone.",
    steps: [
      "Start",
      "Read the number of training points and each as x, y and class",
      "Read k and the new point",
      "Work out all distances",
      "Sort by distance and take the first k",
      "Count the classes among them",
      "Print the neighbours and the class with most votes",
      "Stop",
    ],
    cost: "O(n log n) for each new point.",
    code: 'n = int(input())\npoints = []\nfor _ in range(n):\n    x, y, label = input().split()\n    points.append((float(x), float(y), label))\nk = int(input())\npx, py = map(float, input().split())\n\nnear = sorted(points, key=lambda p: (p[0] - px) ** 2 + (p[1] - py) ** 2)[:k]\nvotes = {}\nfor x, y, label in near:\n    print(f"neighbour ({x:g}, {y:g}) is {label}")\n    votes[label] = votes.get(label, 0) + 1\nprint("Class:", max(votes, key=votes.get))\n',
    tries: [
      {
        input: "5\n1 1 A\n2 1 A\n4 4 B\n5 4 B\n5 5 B\n3\n2 2\n",
        output: "neighbour (2, 1) is A\nneighbour (1, 1) is A\nneighbour (4, 4) is B\nClass: A\n",
      },
      { input: "2\n0 0 X\n9 9 Y\n1\n8 8\n", output: "neighbour (9, 9) is Y\nClass: Y\n" },
    ],
    learn: ["Measure distances", "Let neighbours vote", "Choose k with validation data"],
    viva: [
      {
        question: "Why is k usually odd?",
        points: [
          { label: "no tie between two classes", any: ["tie", "equal", "two classes", "draw"] },
          {
            label: "a clear majority",
            any: ["odd", "end in", "majority", "more", "win*", "vote*"],
          },
        ],
        model: "With two classes an odd k can't end in a tie.",
      },
      {
        question: "Why must the features be scaled?",
        points: [
          {
            label: "a large scale decides the distance alone",
            any: ["decide*", "everything", "large", "dominat*", "decides", "scale", "bigger"],
          },
          {
            label: "an example such as salary and age",
            any: ["salary", "age", "income", "example", "height"],
          },
        ],
        model:
          "Salary in rupees and age in years: the difference in salary would decide everything. Scaling gives both the same weight.",
      },
    ],
  },
  {
    id: "kmeans",
    title: "k-means clustering",
    subject: "Machine learning",
    language: "python",
    keys: ["k-means", "k means", "kmeans", "clustering"],
    aim: "To divide numbers into k groups by moving their centres step by step.",
    theory:
      "k-means repeats two steps: each point joins its nearest centre, then each centre moves to the mean of its points. The total distance falls every round, so it stops, though maybe not at the best answer; that depends on the start. k is chosen beforehand, for example with the elbow of the error curve.",
    steps: [
      "Start",
      "Read the values and k",
      "Take the first k different values as centres",
      "Repeat: put each value into the group of its nearest centre; move each centre to its group's mean",
      "Stop when the centres no longer change",
      "Print groups and centres",
      "Stop",
    ],
    cost: "O(n x k) for each round.",
    code: 'values = list(map(float, input().split()))\nk = int(input())\ncentres = sorted(set(values))[:k]\n\nwhile True:\n    groups = [[] for _ in centres]\n    for v in values:\n        nearest = min(range(len(centres)), key=lambda i: abs(v - centres[i]))\n        groups[nearest].append(v)\n    new = [sum(g) / len(g) if g else c for g, c in zip(groups, centres)]\n    print("Centres:", [round(c, 2) for c in new])\n    if new == centres:\n        break\n    centres = new\n\nfor c, g in zip(centres, groups):\n    print(f"Around {c:.2f}: {g}")\n',
    tries: [
      {
        input: "1 2 3 10 11 12\n2\n",
        output:
          "Centres: [1.0, 7.6]\nCentres: [2.0, 11.0]\nCentres: [2.0, 11.0]\nAround 2.00: [1.0, 2.0, 3.0]\nAround 11.00: [10.0, 11.0, 12.0]\n",
      },
      {
        input: "5 6 20\n2\n",
        output:
          "Centres: [5.0, 13.0]\nCentres: [5.5, 20.0]\nCentres: [5.5, 20.0]\nAround 5.50: [5.0, 6.0]\nAround 20.00: [20.0]\n",
      },
    ],
    learn: [
      "Repeat until nothing changes",
      "Tell clustering from classification",
      "Know that the start matters",
    ],
    viva: [
      {
        question: "Why does k-means always stop?",
        points: [
          { label: "the error falls every round", any: ["fall*", "smaller", "decreas*", "lower"] },
          {
            label: "there are only so many groupings",
            any: ["finite", "only so many", "limited", "no change"],
          },
        ],
        model:
          "Both steps can only make the total distance smaller, and there's a limited number of groupings.",
      },
      {
        question: "How is this different from k-NN?",
        points: [
          { label: "no labels here", any: ["no label*", "unsupervised", "without"] },
          { label: "k-NN has known classes", any: ["known", "supervised", "class*", "label*"] },
        ],
        model:
          "k-means gets no labels and finds groups itself. k-NN knows the classes of its points and assigns a new one.",
      },
    ],
  },
  {
    id: "naive-bayes",
    title: "Naive Bayes classifier for text",
    subject: "Machine learning",
    language: "python",
    keys: ["naive bayes", "bayes classifier", "bayesian", "spam"],
    aim: "To classify a short message as spam or ham by the words in it.",
    theory:
      'Bayes\' rule turns "how often do these words occur in spam" into "how likely is this spam". The method is naive because it treats words as independent. One is added to every count (Laplace) so that an unseen word doesn\'t make everything 0, and logarithms are added instead of multiplying tiny numbers.',
    steps: [
      "Start",
      "Read the training messages, each with its class first",
      "Count messages and words in each class",
      "Read a new message",
      "For each class add log(share of the class) and log((count of the word + 1) / (words in the class + size of the vocabulary)) for each word",
      "Print the class with the larger sum",
      "Stop",
    ],
    cost: "O(words) to train and to classify.",
    code: 'from math import log\n\nn = int(input())\nwords, messages = {"spam": {}, "ham": {}}, {"spam": 0, "ham": 0}\nfor _ in range(n):\n    label, *text = input().split()\n    messages[label] += 1\n    for w in text:\n        words[label][w] = words[label].get(w, 0) + 1\n\nvocabulary = set(words["spam"]) | set(words["ham"])\nnew = input().split()\nscores = {}\nfor label in words:\n    total = sum(words[label].values()) + len(vocabulary)\n    scores[label] = log(messages[label] / n)\n    for w in new:\n        scores[label] += log((words[label].get(w, 0) + 1) / total)\n    print(label, round(scores[label], 3))\nprint("Class:", max(scores, key=scores.get))\n',
    tries: [
      {
        input:
          "4\nspam win money now\nspam free money\nham see you at lunch\nham lunch now\nfree lunch money\n",
        output: "spam -6.596\nham -7.512\nClass: spam\n",
      },
      {
        input: "2\nspam win\nham hello friend\nhello\n",
        output: "spam -2.079\nham -1.609\nClass: ham\n",
      },
    ],
    learn: ["Count to get chances", "Add one for unseen words", "Work with logarithms"],
    viva: [
      {
        question: "What would happen without adding one?",
        points: [
          { label: "an unseen word has chance 0", any: ["0", "zero", "unseen", "new word"] },
          {
            label: "the whole product becomes 0",
            any: ["product", "whole", "everything", "multipl*"],
          },
        ],
        model:
          "A word never seen in a class has chance 0, and the product with all others is 0 too, whatever they say.",
      },
      {
        question: "Why is it called naive?",
        points: [
          {
            label: "words are treated as independent",
            any: ["independently", "assumes", "independent", "separate*", "no relation"],
          },
          {
            label: "in real text they aren't",
            any: ["clearly", "don't", "real*", "not", "depend*", "together"],
          },
        ],
        model:
          'It assumes that words occur independently. "Free" and "money" clearly don\'t, but the ranking is often right anyway.',
      },
    ],
  },
  {
    id: "decision-tree",
    title: "Entropy and information gain (ID3)",
    subject: "Machine learning",
    language: "python",
    keys: ["decision tree", "id3", "entropy", "information gain"],
    aim: "To work out the entropy of a data set and find the best attribute for the first split.",
    theory:
      "Entropy measures how mixed a set is: 0 if all have the same class, 1 bit for half and half. A split is good if the groups are purer than the whole: the gain is the entropy before minus the weighted entropy after. ID3 takes the attribute with the largest gain, then does the same in each group.",
    steps: [
      "Start",
      "Read the names of the attributes, then the rows, the class last",
      "Work out the entropy of the classes",
      "For each attribute group the rows by its value and work out the weighted entropy",
      "Gain = before - after",
      "Print each gain and the best attribute",
      "Stop",
    ],
    cost: "O(rows x attributes).",
    code: 'from math import log2\n\n\ndef entropy(labels):\n    out = 0\n    for value in set(labels):\n        share = labels.count(value) / len(labels)\n        out -= share * log2(share)\n    return out\n\n\nnames = input().split()\nrows = [input().split() for _ in range(int(input()))]\nwhole = entropy([r[-1] for r in rows])\nprint(f"Entropy: {whole:.3f}")\n\ngains = {}\nfor i, name in enumerate(names):\n    after = 0\n    for value in sorted(set(r[i] for r in rows)):\n        group = [r[-1] for r in rows if r[i] == value]\n        after += len(group) / len(rows) * entropy(group)\n    gains[name] = whole - after\n    print(f"Gain of {name}: {gains[name]:.3f}")\nprint("Split first on", max(gains, key=gains.get))\n',
    tries: [
      {
        input:
          "outlook wind\n6\nsun weak no\nsun strong no\nrain weak yes\nrain strong no\ncloud weak yes\ncloud strong yes\n",
        output:
          "Entropy: 1.000\nGain of outlook: 0.667\nGain of wind: 0.082\nSplit first on outlook\n",
      },
    ],
    learn: [
      "Measure how mixed a set is",
      "Choose a split by its gain",
      "Know when to stop splitting",
    ],
    viva: [
      {
        question: 'What is the entropy of a set where all are "yes"?',
        points: [
          { label: "0", any: ["0", "zero"] },
          {
            label: "nothing is uncertain",
            any: [
              "nothing uncertain",
              "uncertain left",
              "certain",
              "sure",
              "pure",
              "same",
              "no surprise",
            ],
          },
        ],
        model:
          "0: there's nothing uncertain left. Half yes and half no gives 1 bit, the most for two classes.",
      },
      {
        question: "Which attribute gets a large gain without helping?",
        points: [
          {
            label: "one with a value for each row, like an id",
            any: ["id", "unique", "number", "roll", "date", "each row"],
          },
          { label: "gain ratio corrects it", any: ["ratio", "c4.5", "correct*", "not general*"] },
        ],
        model:
          "A roll number: each group has one row and is pure, but it says nothing about new rows. The gain ratio in C4.5 corrects for it.",
      },
    ],
  },
  {
    id: "perceptron",
    title: "Perceptron for logic gates",
    subject: "Machine learning",
    language: "python",
    keys: ["perceptron", "neural network", "logic gate*", "and gate", "or gate"],
    aim: "To train a single neuron to behave like an AND, OR or XOR gate.",
    theory:
      "A perceptron adds its weighted inputs and a bias and says 1 if the sum is above 0. After each mistake the weights move a little towards the right answer. It can only draw a straight line, so it learns AND and OR, but never XOR; that needs a hidden layer.",
    steps: [
      "Start",
      "Read the name of the gate",
      "Take the four pairs of inputs with their wanted outputs",
      "Set weights and bias to 0",
      "Repeat up to 20 rounds: for each pair work out the output; if it's wrong, change the weights by the error times the input",
      "Stop when a round has no mistake",
      "Print the weights, or that it can't be learnt",
      "Stop",
    ],
    cost: "4 steps for each round.",
    code: 'gate = input()\nwanted = {"AND": [0, 0, 0, 1], "OR": [0, 1, 1, 1], "XOR": [0, 1, 1, 0]}[gate]\ninputs = [(0, 0), (0, 1), (1, 0), (1, 1)]\n\nw1 = w2 = bias = 0\nfor round_number in range(1, 21):\n    mistakes = 0\n    for (a, b), want in zip(inputs, wanted):\n        got = 1 if a * w1 + b * w2 + bias > 0 else 0\n        error = want - got\n        if error:\n            mistakes += 1\n            w1 += error * a\n            w2 += error * b\n            bias += error\n    if mistakes == 0:\n        print(f"{gate} learnt after {round_number} rounds: w1={w1} w2={w2} bias={bias}")\n        break\nelse:\n    print(f"{gate} cannot be learnt by one neuron")\n',
    tries: [
      { input: "AND\n", output: "AND learnt after 6 rounds: w1=2 w2=1 bias=-2\n" },
      { input: "OR\n", output: "OR learnt after 4 rounds: w1=1 w2=1 bias=0\n" },
      { input: "XOR\n", output: "XOR cannot be learnt by one neuron\n" },
    ],
    learn: [
      "Learn from mistakes",
      "See what a straight line can't separate",
      "Know why layers are needed",
    ],
    viva: [
      {
        question: "Why can't it learn XOR?",
        points: [
          { label: "no straight line separates the classes", any: ["line", "separat*", "linear*"] },
          { label: "a hidden layer is needed", any: ["hidden", "layer*", "more neurons"] },
        ],
        model:
          "The two 1s lie on opposite corners, so no straight line separates them from the 0s. A hidden layer bends the border.",
      },
      {
        question: "What does the bias do?",
        points: [
          {
            label: "it moves the line away from the origin",
            any: ["move*", "shift*", "origin", "threshold"],
          },
          { label: "without it (0, 0) always gives 0", any: ["0", "zero", "always"] },
        ],
        model: "It shifts the border. Without it the line would always pass through (0, 0).",
      },
    ],
  },
  {
    id: "water-jug",
    title: "Water jug problem with breadth-first search",
    subject: "Artificial intelligence",
    language: "python",
    keys: ["water jug", "state space", "jug problem"],
    aim: "To measure an amount of water with two jugs by searching through all states.",
    theory:
      "A state is the amount in both jugs. From each state there are six moves: fill one, empty one, pour one into the other. Breadth-first search tries all states with one move, then two, and so on, so the first solution is the shortest. Visited states are remembered, or the search goes round in circles.",
    steps: [
      "Start",
      "Read the two sizes and the goal",
      "Put (0, 0) into a queue",
      "Take a state out; if one jug holds the goal, print the way and stop",
      "Add every new state that one move reaches, with the state it came from",
      "If the queue is empty, print No solution",
      "Stop",
    ],
    cost: "O(a x b) states.",
    code: 'from collections import deque\n\na, b, goal = map(int, input().split())\ncame_from = {(0, 0): None}\nqueue = deque([(0, 0)])\nend = None\nwhile queue:\n    x, y = queue.popleft()\n    if goal in (x, y):\n        end = (x, y)\n        break\n    to_b = min(x, b - y)\n    to_a = min(y, a - x)\n    moves = [(a, y), (x, b), (0, y), (x, 0), (x - to_b, y + to_b), (x + to_a, y - to_a)]\n    for state in moves:\n        if state not in came_from:\n            came_from[state] = (x, y)\n            queue.append(state)\n\nif end is None:\n    print("No solution")\nelse:\n    path = []\n    while end is not None:\n        path.append(end)\n        end = came_from[end]\n    print(" -> ".join(map(str, reversed(path))))\n    print("Moves:", len(path) - 1)\n',
    tries: [
      { input: "4 3 2\n", output: "(0, 0) -> (0, 3) -> (3, 0) -> (3, 3) -> (4, 2)\nMoves: 4\n" },
      { input: "2 6 5\n", output: "No solution\n" },
    ],
    learn: [
      "Describe a problem as states and moves",
      "Find the shortest way with BFS",
      "Rebuild the way backwards",
    ],
    viva: [
      {
        question: "Why does BFS give the fewest moves?",
        points: [
          {
            label: "it tries all states with one move, then two",
            any: ["one move", "then two", "level", "step by step"],
          },
          { label: "the first time is the shortest", any: ["first", "shortest", "earliest"] },
        ],
        model:
          "It reaches all states that need one move before any that needs two, so the first solution has the fewest.",
      },
      {
        question: "When is there no solution?",
        points: [
          {
            label: "the goal isn't a multiple of the common divisor",
            any: ["gcd", "divisor", "multiple", "divis*"],
          },
          { label: "or it's larger than both jugs", any: ["larger", "bigger", "both"] },
        ],
        model:
          "When the goal isn't a multiple of the greatest common divisor of the sizes, such as 5 with jugs of 2 and 6, or larger than both.",
      },
    ],
  },
  {
    id: "sql-ddl",
    title: "Create tables with constraints and insert rows",
    subject: "Database systems",
    language: "sql",
    keys: ["ddl", "dml", "create table", "constraint*", "insert", "alter table", "sql commands"],
    aim: "To create related tables with constraints, fill them, and change rows.",
    theory:
      "DDL commands (CREATE, ALTER, DROP) shape the tables; DML commands (INSERT, UPDATE, DELETE) change the rows. Constraints let the database refuse wrong data: PRIMARY KEY, NOT NULL, UNIQUE, CHECK, and FOREIGN KEY, which makes sure that a mark belongs to a student who exists.",
    steps: [
      "Create the table students with a primary key",
      "Create marks with a foreign key to students and a check from 0 to 100",
      "Insert students, then marks",
      "Change one mark with UPDATE and a WHERE",
      "Delete one row",
      "Show both tables",
    ],
    cost: "One step for each row changed.",
    code: "CREATE TABLE students (\n  roll INT PRIMARY KEY,\n  name VARCHAR(40) NOT NULL,\n  city VARCHAR(30)\n);\nCREATE TABLE marks (\n  roll INT REFERENCES students(roll),\n  subject VARCHAR(30),\n  marks INT CHECK (marks BETWEEN 0 AND 100),\n  PRIMARY KEY (roll, subject)\n);\nINSERT INTO students VALUES (1, 'Asha', 'Pune'), (2, 'Ravi', 'Delhi'), (3, 'Meena', 'Pune');\nINSERT INTO marks VALUES (1, 'DBMS', 81), (1, 'OS', 67), (2, 'DBMS', 45);\nUPDATE marks SET marks = 50 WHERE roll = 2 AND subject = 'DBMS';\nSELECT * FROM marks ORDER BY roll, subject;\n",
    tries: [],
    learn: [
      "Create tables that refuse wrong data",
      "Connect tables with a key",
      "Never forget WHERE in an UPDATE",
    ],
    viva: [
      {
        question: "What happens if you insert a mark for roll 9?",
        points: [
          { label: "the foreign key refuses it", any: ["foreign", "refuse*", "error", "reject*"] },
          {
            label: "student 9 doesn't exist",
            any: ["there is none", "none", "not exist", "no student", "missing"],
          },
        ],
        model:
          "The database refuses it: the foreign key asks for a student with roll 9, and there is none.",
      },
      {
        question: "What's the difference between DELETE, TRUNCATE and DROP?",
        points: [
          { label: "DELETE removes rows, with a WHERE", any: ["row*", "where", "some"] },
          { label: "TRUNCATE empties the table", any: ["empt*", "all rows", "fast"] },
          { label: "DROP removes the table itself", any: ["table itself", "structure", "gone"] },
        ],
        model:
          "DELETE removes the rows you name, TRUNCATE empties the whole table quickly, DROP removes the table itself.",
      },
    ],
  },
  {
    id: "sql-joins",
    title: "Joins, inner and outer",
    subject: "Database systems",
    language: "sql",
    keys: ["join*", "inner join", "outer join"],
    aim: "To combine rows of two tables, with and without those that have no partner.",
    theory:
      "An inner join keeps only pairs that match. A left join keeps every row of the left table and fills the missing part with NULL. That finds what's missing: students without marks are the rows where the mark is NULL. If the right table has several matches, the left row appears several times.",
    steps: [
      "Create and fill students and marks",
      "Join them on roll and show name, subject and marks",
      "Use a left join to show all students",
      "Add WHERE marks.roll IS NULL to find those without marks",
    ],
    cost: "Close to the number of rows, with an index on the key.",
    code: "CREATE TABLE students (roll INT PRIMARY KEY, name VARCHAR(40));\nCREATE TABLE marks (roll INT REFERENCES students(roll), subject VARCHAR(30), marks INT);\nINSERT INTO students VALUES (1, 'Asha'), (2, 'Ravi'), (3, 'Meena');\nINSERT INTO marks VALUES (1, 'DBMS', 81), (1, 'OS', 67), (2, 'DBMS', 45);\nSELECT s.name, m.subject, m.marks\nFROM students s\nLEFT JOIN marks m ON m.roll = s.roll\nORDER BY s.name, m.subject;\n",
    tries: [],
    learn: [
      "Choose the join that fits the question",
      "Find what has no partner",
      "Expect repeated rows",
    ],
    viva: [
      {
        question: "Why does Asha appear twice?",
        points: [
          { label: "she has two marks", any: ["two", "2", "several", "both"] },
          { label: "each match gives a row", any: ["each", "every", "match*", "row"] },
        ],
        model: "She has two marks, and a join gives one row for every match.",
      },
      {
        question: "How do you find students without marks?",
        points: [
          { label: "a left join", any: ["left"] },
          { label: "where the mark is NULL", any: ["null", "not exists"] },
        ],
        model: "Left join marks and keep the rows where the mark is NULL, or use NOT EXISTS.",
      },
    ],
  },
  {
    id: "sql-aggregate",
    title: "Aggregate functions with GROUP BY and HAVING",
    subject: "Database systems",
    language: "sql",
    keys: ["aggregate", "group by", "having", "count, sum"],
    aim: "To count, add and average for each group and keep only some groups.",
    theory:
      "GROUP BY makes one row for each value of a column; COUNT, SUM, AVG, MIN and MAX work within each group. WHERE filters rows before grouping, HAVING filters groups afterwards. Aggregates leave out NULL, except COUNT(*).",
    steps: [
      "Create and fill the table orders",
      "Count orders and add amounts for each city",
      "Keep cities with a total above 500 using HAVING",
      "Sort by the total, largest first",
    ],
    cost: "One pass over the rows and a sort.",
    code: "CREATE TABLE orders (id INT PRIMARY KEY, city VARCHAR(30), amount INT);\nINSERT INTO orders VALUES (1, 'Pune', 250), (2, 'Delhi', 400), (3, 'Pune', 300), (4, 'Kochi', 120), (5, 'Delhi', 350);\nSELECT city, COUNT(*) AS orders, SUM(amount) AS total, ROUND(AVG(amount), 1) AS average\nFROM orders\nGROUP BY city\nHAVING SUM(amount) > 500\nORDER BY total DESC;\n",
    tries: [],
    learn: ["Turn many rows into one per group", "Put each filter in its place"],
    viva: [
      {
        question: "Why can't SUM(amount) > 500 stand in WHERE?",
        points: [
          { label: "WHERE runs before the groups exist", any: ["before", "exist*", "not yet"] },
          { label: "HAVING runs after", any: ["after", "having"] },
        ],
        model:
          "WHERE looks at single rows before grouping, when there is no sum yet. HAVING comes after the groups are made.",
      },
      {
        question: "In which order does the database work a SELECT out?",
        points: [
          { label: "FROM, WHERE, GROUP BY", any: ["from", "where", "group"] },
          { label: "HAVING, SELECT, ORDER BY", any: ["having", "select", "order"] },
        ],
        model:
          "FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY. That's why a name given in SELECT isn't known in WHERE.",
      },
    ],
  },
  {
    id: "sql-subquery",
    title: "Nested queries",
    subject: "Database systems",
    language: "sql",
    keys: ["subquer*", "nested quer*", "sub quer*", "correlated"],
    aim: "To use the result of one query inside another.",
    theory:
      "A subquery that gives one value can be compared with. One that gives a list goes with IN or EXISTS. A correlated subquery uses a column of the outer row, so it's worked out for each row anew: here the average of the employee's own department.",
    steps: [
      "Create and fill employees",
      "Find those who earn more than the average of all",
      "Change it so that each is compared with the own department",
      "Find the second highest salary",
    ],
    cost: "Up to rows x rows for the correlated one without an index.",
    code: "CREATE TABLE employees (id INT PRIMARY KEY, name VARCHAR(30), dept VARCHAR(20), salary INT);\nINSERT INTO employees VALUES (1, 'Asha', 'IT', 60), (2, 'Ravi', 'IT', 40), (3, 'Meena', 'HR', 35), (4, 'John', 'HR', 45), (5, 'Sara', 'IT', 80);\nSELECT name, dept, salary\nFROM employees e\nWHERE salary > (SELECT AVG(salary) FROM employees WHERE dept = e.dept)\nORDER BY salary DESC;\n",
    tries: [],
    learn: ["Use a query as a value", "Tell a simple from a correlated subquery"],
    viva: [
      {
        question: "What makes this subquery correlated?",
        points: [
          { label: "it uses e.dept of the outer row", any: ["outer", "e.dept", "each row", "row"] },
          { label: "it's worked out again for each row", any: ["again", "each", "every", "anew"] },
        ],
        model:
          "It uses e.dept from the outer query, so it has to be worked out for each employee's department.",
      },
      {
        question: "How do you find the second highest salary?",
        points: [
          {
            label: "the largest below the largest",
            any: ["below", "less than", "smaller than", "max"],
          },
          { label: "or a rank", any: ["rank", "dense_rank", "limit", "offset"] },
        ],
        model:
          "SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees). DENSE_RANK works too.",
      },
    ],
  },
  {
    id: "sql-view-trigger",
    title: "Views and triggers",
    subject: "Database systems",
    language: "sql",
    keys: ["view", "views", "trigger*", "pl/sql", "plsql", "stored procedure", "cursor*"],
    aim: "To save a query as a view and let the database react to a change with a trigger.",
    theory:
      "A view is a saved query that's used like a table; it holds no data of its own and can hide columns. A trigger runs by itself when a row is inserted, changed or deleted, here to keep a log. Triggers are handy for logs and rules, but invisible to whoever reads the program.",
    steps: [
      "Create accounts and a log table",
      "Create a view that shows only id and balance",
      "Write a function that adds old and new balance to the log",
      "Attach it as a trigger after each UPDATE",
      "Change a balance and look at the log",
    ],
    cost: "The trigger adds one insert to each update.",
    code: "CREATE TABLE accounts (id INT PRIMARY KEY, name VARCHAR(30), balance INT);\nCREATE TABLE log (account INT, was INT, now INT);\nINSERT INTO accounts VALUES (1, 'Asha', 500), (2, 'Ravi', 900);\nCREATE VIEW balances AS SELECT id, balance FROM accounts;\nCREATE FUNCTION note_change() RETURNS trigger AS $$\nBEGIN\n  INSERT INTO log VALUES (OLD.id, OLD.balance, NEW.balance);\n  RETURN NEW;\nEND;\n$$ LANGUAGE plpgsql;\nCREATE TRIGGER on_change AFTER UPDATE ON accounts\nFOR EACH ROW EXECUTE FUNCTION note_change();\nUPDATE accounts SET balance = balance - 200 WHERE id = 1;\nSELECT * FROM log;\n",
    tries: [],
    learn: ["Hide details behind a view", "React to a change", "Know what triggers hide"],
    viva: [
      {
        question: "Does a view store data?",
        points: [
          { label: "no, only the query", any: ["no", "only", "query", "not"] },
          { label: "it's worked out when used", any: ["when", "each time", "used", "fresh"] },
        ],
        model:
          "No. It stores the query and works it out each time it's used, so it's always up to date. A materialized view stores the rows.",
      },
      {
        question: "What are OLD and NEW?",
        points: [
          { label: "the row before and after the change", any: ["before", "after"] },
          { label: "in the trigger's function", any: ["trigger", "function", "insert", "delete"] },
        ],
        model:
          "The row as it was before the change and as it is afterwards. An INSERT has only NEW, a DELETE only OLD.",
      },
    ],
  },
  {
    id: "fcfs",
    title: "CPU scheduling: first come, first served",
    subject: "Operating systems",
    language: "c",
    keys: ["fcfs", "first come first serve*", "first-come"],
    aim: "To work out waiting time and turnaround time of processes served in the order they arrive.",
    theory:
      "The processor is given to the first in the line until it's finished. It's simple and fair in order, but one long job makes all others wait: the convoy effect. Turnaround time is completion minus arrival; waiting time is turnaround minus burst.",
    steps: [
      "Start",
      "Read n and the burst time of each process (all arrive at 0)",
      "The first waits 0",
      "Each further process waits as long as all before it take",
      "Turnaround = waiting + burst",
      "Print both for each process and the averages",
      "Stop",
    ],
    cost: "O(n).",
    code: '#include <stdio.h>\n\nint main() {\n    int n, burst, wait = 0, totalWait = 0, totalTurn = 0;\n    scanf("%d", &n);\n    for (int i = 1; i <= n; i++) {\n        scanf("%d", &burst);\n        int turn = wait + burst;\n        printf("P%d: waits %d, turnaround %d\\n", i, wait, turn);\n        totalWait += wait;\n        totalTurn += turn;\n        wait = turn;\n    }\n    printf("Average waiting: %.2f\\n", (float)totalWait / n);\n    printf("Average turnaround: %.2f\\n", (float)totalTurn / n);\n    return 0;\n}\n',
    tries: [
      {
        input: "3 5 3 8\n",
        output:
          "P1: waits 0, turnaround 5\nP2: waits 5, turnaround 8\nP3: waits 8, turnaround 16\nAverage waiting: 4.33\nAverage turnaround: 9.67\n",
      },
      {
        input: "2 24 3\n",
        output:
          "P1: waits 0, turnaround 24\nP2: waits 24, turnaround 27\nAverage waiting: 12.00\nAverage turnaround: 25.50\n",
      },
    ],
    learn: [
      "Work out waiting and turnaround time",
      "See the convoy effect",
      "Compare averages, not single jobs",
    ],
    viva: [
      {
        question: "What is the convoy effect?",
        points: [
          { label: "short jobs wait behind a long one", any: ["short", "long", "behind", "wait*"] },
          { label: "the average waiting time grows", any: ["average", "grow*", "high", "bad"] },
        ],
        model:
          "Short jobs stand behind a long one, as cars behind a tractor. The average waiting time gets large.",
      },
      {
        question: "Is FCFS preemptive?",
        points: [
          { label: "no", any: ["no", "non"] },
          {
            label: "a process keeps the processor until it's done",
            any: ["until", "finish*", "keeps", "done", "waits"],
          },
        ],
        model: "No. A process keeps the processor until it ends or waits for a device.",
      },
    ],
  },
  {
    id: "sjf",
    title: "CPU scheduling: shortest job first",
    subject: "Operating systems",
    language: "c",
    keys: ["sjf", "shortest job"],
    aim: "To schedule processes by burst time and compare the average waiting time with FCFS.",
    theory:
      "Running the shortest job first gives the smallest average waiting time of all orders, because a short job adds little to the waiting of those behind it. The real burst isn't known beforehand, so systems guess it from the past. Long jobs may starve if short ones keep coming.",
    steps: [
      "Start",
      "Read n and the burst times, remember the process numbers",
      "Sort by burst time",
      "Work out waiting and turnaround as for FCFS",
      "Print them and the averages",
      "Stop",
    ],
    cost: "O(n²) with this sort, O(n log n) with a better one.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, b[20], p[20];\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &b[i]);\n        p[i] = i + 1;\n    }\n    for (int i = 0; i < n; i++)\n        for (int j = i + 1; j < n; j++)\n            if (b[j] < b[i]) {\n                int t = b[i]; b[i] = b[j]; b[j] = t;\n                t = p[i]; p[i] = p[j]; p[j] = t;\n            }\n    int wait = 0, total = 0;\n    for (int i = 0; i < n; i++) {\n        printf("P%d: waits %d, turnaround %d\\n", p[i], wait, wait + b[i]);\n        total += wait;\n        wait += b[i];\n    }\n    printf("Average waiting: %.2f\\n", (float)total / n);\n    return 0;\n}\n',
    tries: [
      {
        input: "4 6 8 7 3\n",
        output:
          "P4: waits 0, turnaround 3\nP1: waits 3, turnaround 9\nP3: waits 9, turnaround 16\nP2: waits 16, turnaround 24\nAverage waiting: 7.00\n",
      },
      {
        input: "2 24 3\n",
        output: "P2: waits 0, turnaround 3\nP1: waits 3, turnaround 27\nAverage waiting: 1.50\n",
      },
    ],
    learn: [
      "Sort two arrays together",
      "See why short jobs first is best on average",
      "Name starvation",
    ],
    viva: [
      {
        question: "Why is the average waiting time smallest?",
        points: [
          {
            label: "a short job delays the others little",
            any: ["short", "little", "less", "delay*", "behind"],
          },
          {
            label: "a long one at the front delays all",
            any: ["long", "all", "everybody", "front"],
          },
        ],
        model:
          "Whoever runs first delays everybody behind. A short job in front costs them little, a long one a lot.",
      },
      {
        question: "What is starvation, and what helps?",
        points: [
          {
            label: "a long job never gets its turn",
            any: ["never", "long", "wait* forever", "turn"],
          },
          {
            label: "ageing, its rank rises while it waits",
            any: ["age*", "aging", "ageing", "priority", "rises"],
          },
        ],
        model:
          "New short jobs keep overtaking a long one, so it never runs. Ageing helps: its priority rises the longer it waits.",
      },
    ],
  },
  {
    id: "round-robin",
    title: "CPU scheduling: round robin",
    subject: "Operating systems",
    language: "c",
    keys: ["round robin", "time quantum", "time slice"],
    aim: "To give each process a time slice in turn and work out when each finishes.",
    theory:
      "Every process gets the processor for at most one quantum, then goes to the end of the line. Nobody waits long for the first answer, which suits people at a screen. A very small quantum wastes time in switching; a very large one turns it into FCFS.",
    steps: [
      "Start",
      "Read n, the quantum and the burst times",
      "Go round the processes while any has work left: run it for the smaller of the quantum and what it still needs, add that to the time",
      "When one has nothing left, its turnaround is the time now",
      "Waiting = turnaround - burst",
      "Print them",
      "Stop",
    ],
    cost: "One step for each time slice given.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, q, b[20], left[20], time = 0, done = 0, total = 0;\n    scanf("%d %d", &n, &q);\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &b[i]);\n        left[i] = b[i];\n    }\n    while (done < n) {\n        for (int i = 0; i < n; i++) {\n            if (left[i] == 0) continue;\n            int run = left[i] < q ? left[i] : q;\n            time += run;\n            left[i] -= run;\n            if (left[i] == 0) {\n                done++;\n                printf("P%d ends at %d, waited %d\\n", i + 1, time, time - b[i]);\n                total += time - b[i];\n            }\n        }\n    }\n    printf("Average waiting: %.2f\\n", (float)total / n);\n    return 0;\n}\n',
    tries: [
      {
        input: "3 4 24 3 3\n",
        output:
          "P2 ends at 7, waited 4\nP3 ends at 10, waited 7\nP1 ends at 30, waited 6\nAverage waiting: 5.67\n",
      },
      {
        input: "2 2 5 3\n",
        output: "P2 ends at 7, waited 4\nP1 ends at 8, waited 3\nAverage waiting: 3.50\n",
      },
    ],
    learn: ["Share time in slices", "Choose a sensible quantum", "Keep track of what's left"],
    viva: [
      {
        question: "What happens with a very small and a very large quantum?",
        points: [
          {
            label: "small: time is lost in switching",
            any: ["switch*", "overhead", "small", "lost"],
          },
          { label: "large: it becomes FCFS", any: ["fcfs", "first come", "large"] },
        ],
        model:
          "Very small: the processor is busy switching. Very large: every job finishes in one turn, which is FCFS.",
      },
      {
        question: "Why is round robin good for people at a screen?",
        points: [
          { label: "everybody gets an answer soon", any: ["soon", "quick*", "response", "answer"] },
          { label: "no job holds the processor", any: ["hold*", "block*", "turn*", "share*"] },
        ],
        model:
          "Each program gets a turn within a short time, so all answer quickly, even when one has a lot to do.",
      },
    ],
  },
  {
    id: "priority-scheduling",
    title: "CPU scheduling by priority",
    subject: "Operating systems",
    language: "c",
    keys: ["priority scheduling", "priority algorithm", "priority"],
    aim: "To run processes in the order of their priority and work out the waiting times.",
    theory:
      "Each process has a number that says how important it is; here a smaller number is more important. The most important one runs first. A less important one can starve; ageing raises its priority the longer it waits.",
    steps: [
      "Start",
      "Read n and for each process its burst and priority",
      "Sort by priority, smaller numbers first",
      "Work out waiting and turnaround",
      "Print them and the average",
      "Stop",
    ],
    cost: "O(n²) with this sort.",
    code: '#include <stdio.h>\n\nstruct Process { int id, burst, prio; };\n\nint main() {\n    int n, wait = 0, total = 0;\n    struct Process p[20];\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) {\n        p[i].id = i + 1;\n        scanf("%d %d", &p[i].burst, &p[i].prio);\n    }\n    for (int i = 0; i < n; i++)\n        for (int j = i + 1; j < n; j++)\n            if (p[j].prio < p[i].prio) {\n                struct Process t = p[i];\n                p[i] = p[j];\n                p[j] = t;\n            }\n    for (int i = 0; i < n; i++) {\n        printf("P%d (priority %d): waits %d\\n", p[i].id, p[i].prio, wait);\n        total += wait;\n        wait += p[i].burst;\n    }\n    printf("Average waiting: %.2f\\n", (float)total / n);\n    return 0;\n}\n',
    tries: [
      {
        input: "3 10 3 5 1 8 2\n",
        output:
          "P2 (priority 1): waits 0\nP3 (priority 2): waits 5\nP1 (priority 3): waits 13\nAverage waiting: 6.00\n",
      },
    ],
    learn: ["Sort records by one part", "Know starvation and ageing"],
    viva: [
      {
        question: "How does ageing prevent starvation?",
        points: [
          {
            label: "the priority rises with waiting time",
            any: ["longer", "gets", "higher", "rise*", "increase*", "raise*", "waiting"],
          },
          {
            label: "so it runs some day",
            any: ["front", "in the end", "some day", "finally", "eventually", "turn", "top"],
          },
        ],
        model:
          "The longer a process waits, the higher its priority gets, so it reaches the front in the end.",
      },
      {
        question: "Preemptive or not: what's the difference here?",
        points: [
          {
            label: "preemptive: a more important arrival takes over",
            any: ["takes over", "interrupt*", "arriv*", "stop*"],
          },
          {
            label: "otherwise it waits until the running one ends",
            any: ["until", "end*", "finish*", "wait*"],
          },
        ],
        model:
          "If preemptive, a more important process that arrives takes the processor at once. If not, it waits for the running one to end.",
      },
    ],
  },
  {
    id: "bankers",
    title: "Banker's algorithm for deadlock avoidance",
    subject: "Operating systems",
    language: "c",
    keys: ["banker*", "deadlock avoid*", "deadlock", "safe state", "safe sequence"],
    aim: "To find out whether a system is in a safe state and print a safe order.",
    theory:
      "Every process states the most it will ever need. need = max - allocated. The state is safe if there is an order in which each process can get its need from what's free, finish, and give everything back. The banker only grants a request if the state stays safe.",
    steps: [
      "Start",
      "Read the number of processes and resources, what each holds, its maximum, and what's free",
      "need = max - held",
      "Repeat: find an unfinished process whose need fits into what's free; let it finish and add what it held to the free ones; note it",
      "If none fits and some are left, the state is unsafe",
      "Otherwise print the safe order",
      "Stop",
    ],
    cost: "O(n² x m).",
    code: '#include <stdio.h>\n\nint main() {\n    int n, m, held[10][10], max[10][10], avail[10], done[10] = {0}, order[10], k = 0;\n    scanf("%d %d", &n, &m);\n    for (int i = 0; i < n; i++)\n        for (int j = 0; j < m; j++) scanf("%d", &held[i][j]);\n    for (int i = 0; i < n; i++)\n        for (int j = 0; j < m; j++) scanf("%d", &max[i][j]);\n    for (int j = 0; j < m; j++) scanf("%d", &avail[j]);\n    int found = 1;\n    while (found) {\n        found = 0;\n        for (int i = 0; i < n; i++) {\n            if (done[i]) continue;\n            int fits = 1;\n            for (int j = 0; j < m; j++)\n                if (max[i][j] - held[i][j] > avail[j]) fits = 0;\n            if (fits) {\n                for (int j = 0; j < m; j++) avail[j] += held[i][j];\n                done[i] = 1;\n                order[k++] = i;\n                found = 1;\n            }\n        }\n    }\n    if (k == n) {\n        printf("Safe:");\n        for (int i = 0; i < n; i++) printf(" P%d", order[i]);\n        printf("\\n");\n    } else printf("Not safe\\n");\n    return 0;\n}\n',
    tries: [
      { input: "3 2 0 1 2 0 3 0 4 3 3 2 6 1 3 2\n", output: "Safe: P1 P2 P0\n" },
      { input: "2 1 3 4 8 9 1\n", output: "Not safe\n" },
    ],
    learn: [
      "Work out what's still needed",
      "Look for an order in which all can finish",
      "Tell unsafe from deadlocked",
    ],
    viva: [
      {
        question: "Is an unsafe state a deadlock?",
        points: [
          { label: "not yet, it can become one", any: ["not", "can", "may", "might", "could"] },
          {
            label: "it depends on what they ask for",
            any: ["ask*", "request*", "need*", "depends"],
          },
        ],
        model:
          "Not yet. If all ask for their maximum it will become one, but they may ask for less.",
      },
      {
        question: "Name the four conditions of a deadlock.",
        points: [
          { label: "mutual exclusion", any: ["mutual", "exclusive", "one at a time"] },
          { label: "hold and wait", any: ["hold and wait", "hold*"] },
          { label: "no preemption", any: ["preempt*", "taken away", "cannot be taken"] },
          { label: "circular wait", any: ["circular", "circle", "cycle"] },
        ],
        model:
          "Mutual exclusion, hold and wait, no preemption, and circular wait. Break one of them and there's no deadlock.",
      },
    ],
  },
  {
    id: "page-replacement",
    title: "Page replacement: FIFO and LRU",
    subject: "Operating systems",
    language: "c",
    keys: ["page replacement", "page fault*", "fifo", "lru", "least recently"],
    aim: "To count page faults for the same requests with FIFO and with LRU.",
    theory:
      "When a page isn't in memory there's a page fault and a frame must be freed. FIFO throws out the page that came first, even if it's used all the time. LRU throws out the one not used for the longest time, because what was used lately will probably be used again.",
    steps: [
      "Start",
      "Read the number of frames, the number of requests and the pages",
      "For each page: if it's in a frame it's a hit",
      "Otherwise count a fault and replace the page with the oldest mark",
      "FIFO sets the mark when a page comes in; LRU sets it anew at every use",
      "Print the faults of both",
      "Stop",
    ],
    cost: "O(requests x frames).",
    code: '#include <stdio.h>\n\nint faults(int frames, int n, int page[], int lru) {\n    int f[10], mark[10], count = 0;\n    for (int i = 0; i < frames; i++) { f[i] = -1; mark[i] = -1; }\n    for (int t = 0; t < n; t++) {\n        int at = -1;\n        for (int i = 0; i < frames; i++)\n            if (f[i] == page[t]) at = i;\n        if (at >= 0) {\n            if (lru) mark[at] = t;\n            continue;\n        }\n        count++;\n        at = 0;\n        for (int i = 1; i < frames; i++)\n            if (mark[i] < mark[at]) at = i;\n        f[at] = page[t];\n        mark[at] = t;\n    }\n    return count;\n}\n\nint main() {\n    int frames, n, page[50];\n    scanf("%d %d", &frames, &n);\n    for (int i = 0; i < n; i++) scanf("%d", &page[i]);\n    printf("FIFO faults: %d\\n", faults(frames, n, page, 0));\n    printf("LRU faults: %d\\n", faults(frames, n, page, 1));\n    return 0;\n}\n',
    tries: [
      { input: "3 12 1 2 3 4 1 2 5 1 2 3 4 5\n", output: "FIFO faults: 9\nLRU faults: 10\n" },
      { input: "3 7 7 0 1 2 0 3 0\n", output: "FIFO faults: 6\nLRU faults: 5\n" },
    ],
    learn: [
      "Count faults step by step",
      "Change one line to change the rule",
      "Know Belady's anomaly",
    ],
    viva: [
      {
        question: "What is Belady's anomaly?",
        points: [
          {
            label: "more frames, yet more faults",
            any: ["more frames", "more faults", "increase*"],
          },
          { label: "it happens with FIFO", any: ["fifo"] },
        ],
        model:
          "With FIFO, more frames can cause more faults, as with the requests 1 2 3 4 1 2 5 1 2 3 4 5. LRU never does that.",
      },
      {
        question: "Why is LRU hard to do exactly in a real system?",
        points: [
          {
            label: "every use would have to be noted",
            any: ["every", "each", "note*", "record*", "mark*"],
          },
          {
            label: "systems use a bit instead",
            any: ["bit", "clock", "approximat*", "hardware", "second chance"],
          },
        ],
        model:
          "Each access to memory would have to update a time. Real systems use a bit that the hardware sets, and the clock algorithm.",
      },
    ],
  },
  {
    id: "memory-allocation",
    title: "Memory allocation: first fit, best fit and worst fit",
    subject: "Operating systems",
    language: "c",
    keys: ["first fit", "best fit", "worst fit", "memory allocation", "contiguous"],
    aim: "To place processes into free blocks with three rules and compare them.",
    theory:
      "First fit takes the first block that's large enough and is quick. Best fit takes the smallest that's large enough and leaves tiny leftovers. Worst fit takes the largest so that the leftover stays useful. In all three, free space gets scattered: external fragmentation.",
    steps: [
      "Start",
      "Read the blocks and the processes",
      "For each rule, with a fresh copy of the blocks: for each process choose a block by the rule, take the size off, or note that it doesn't fit",
      "Print the block of each process",
      "Stop",
    ],
    cost: "O(processes x blocks).",
    code: '#include <stdio.h>\n\nint main() {\n    int m, n, block[20], size[20];\n    char *name[] = {"First fit", "Best fit", "Worst fit"};\n    scanf("%d", &m);\n    for (int i = 0; i < m; i++) scanf("%d", &block[i]);\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) scanf("%d", &size[i]);\n    for (int rule = 0; rule < 3; rule++) {\n        int left[20];\n        for (int i = 0; i < m; i++) left[i] = block[i];\n        printf("%s:", name[rule]);\n        for (int p = 0; p < n; p++) {\n            int at = -1;\n            for (int i = 0; i < m; i++) {\n                if (left[i] < size[p]) continue;\n                if (at == -1 || (rule == 1 && left[i] < left[at]) || (rule == 2 && left[i] > left[at])) at = i;\n            }\n            if (at == -1) printf(" none");\n            else {\n                printf(" %d", at + 1);\n                left[at] -= size[p];\n            }\n        }\n        printf("\\n");\n    }\n    return 0;\n}\n',
    tries: [
      {
        input: "5 100 500 200 300 600 4 212 417 112 426\n",
        output: "First fit: 2 5 2 none\nBest fit: 4 2 3 5\nWorst fit: 5 2 5 none\n",
      },
    ],
    learn: ["Turn three rules into one loop", "Tell inner from outer fragmentation"],
    viva: [
      {
        question: "What is external fragmentation, and what removes it?",
        points: [
          {
            label: "enough free space, but in pieces",
            any: ["pieces", "scattered", "enough", "not together"],
          },
          { label: "compaction or paging", any: ["compact*", "paging", "pages", "together"] },
        ],
        model:
          "There's enough free memory in all, but in pieces too small for the process. Moving everything together, or paging, removes it.",
      },
      {
        question: "Why isn't best fit always the best?",
        points: [
          {
            label: "it leaves tiny pieces",
            any: ["tiny", "small", "useless", "piece*", "leftover*"],
          },
          {
            label: "it looks through all blocks",
            any: ["every block", "look at", "all", "slow*", "search*"],
          },
        ],
        model:
          "The pieces that are left are too small to use, and it must look at every block. First fit is often as good and quicker.",
      },
    ],
  },
  {
    id: "disk-scheduling",
    title: "Disk scheduling: FCFS and SSTF",
    subject: "Operating systems",
    language: "c",
    keys: ["disk scheduling", "sstf", "scan", "elevator"],
    aim: "To work out how far the head of a disk moves with two rules.",
    theory:
      "Moving the head takes the most time, so the order of the requests matters. FCFS serves them as they come and jumps about. SSTF always takes the nearest one and moves far less, but may leave distant requests waiting. SCAN sweeps like a lift and treats all fairly.",
    steps: [
      "Start",
      "Read the start position, the number of requests and the tracks",
      "FCFS: go to each in turn and add up the distances",
      "SSTF: from where the head is, choose the nearest request not yet served; add the distance",
      "Print both sums",
      "Stop",
    ],
    cost: "O(n) for FCFS, O(n²) for SSTF.",
    code: '#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int start, n, track[50], done[50] = {0};\n    scanf("%d %d", &start, &n);\n    for (int i = 0; i < n; i++) scanf("%d", &track[i]);\n    int at = start, moved = 0;\n    for (int i = 0; i < n; i++) {\n        moved += abs(track[i] - at);\n        at = track[i];\n    }\n    printf("FCFS: %d\\n", moved);\n    at = start;\n    moved = 0;\n    printf("SSTF order:");\n    for (int k = 0; k < n; k++) {\n        int near = -1;\n        for (int i = 0; i < n; i++)\n            if (!done[i] && (near == -1 || abs(track[i] - at) < abs(track[near] - at))) near = i;\n        done[near] = 1;\n        moved += abs(track[near] - at);\n        at = track[near];\n        printf(" %d", at);\n    }\n    printf("\\nSSTF: %d\\n", moved);\n    return 0;\n}\n',
    tries: [
      {
        input: "53 8 98 183 37 122 14 124 65 67\n",
        output: "FCFS: 640\nSSTF order: 65 67 37 14 98 122 124 183\nSSTF: 236\n",
      },
    ],
    learn: ["Measure head movement", "Choose the nearest", "Weigh speed against fairness"],
    viva: [
      {
        question: "What is wrong with always taking the nearest?",
        points: [
          {
            label: "a distant request may wait forever",
            any: ["distant", "far", "starv*", "forever", "never"],
          },
          { label: "SCAN is fairer", any: ["scan", "lift", "elevator", "sweep*"] },
        ],
        model:
          "New requests nearby keep being served and a distant one starves. SCAN sweeps over the disk and reaches everybody.",
      },
      {
        question: "Does this matter for an SSD?",
        points: [
          { label: "an SSD has no head", any: ["no head", "no moving", "electronic"] },
          {
            label: "any place takes the same time",
            any: ["same time", "equal", "anywhere", "random"],
          },
        ],
        model: "Hardly: it has no moving head, and every place takes about the same time.",
      },
    ],
  },
  {
    id: "producer-consumer",
    title: "Producer and consumer with a bounded buffer",
    subject: "Operating systems",
    language: "c",
    keys: ["producer", "semaphore*", "bounded buffer", "process synchroni*"],
    aim: "To simulate a producer and a consumer that share a buffer, with the counts of two semaphores.",
    theory:
      "The producer may not add to a full buffer, the consumer may not take from an empty one. Two semaphores count: empty = free places, full = items. wait() lowers a count or makes the process wait; signal() raises it. A third, mutex, lets only one of them touch the buffer at a time.",
    steps: [
      "Start",
      "Set empty = size, full = 0",
      "Read commands: 1 produce, 2 consume, 0 end",
      "Produce: if empty is 0 the producer waits; otherwise lower empty, put the item in, raise full",
      "Consume: if full is 0 the consumer waits; otherwise lower full, take the item out, raise empty",
      "Stop",
    ],
    cost: "O(1) for each action.",
    code: '#include <stdio.h>\n#define SIZE 3\n\nint main() {\n    int buffer[SIZE], in = 0, out = 0, empty = SIZE, full = 0, item = 1, cmd;\n    while (scanf("%d", &cmd) == 1 && cmd != 0) {\n        if (cmd == 1) {\n            if (empty == 0) {\n                printf("Buffer full: the producer waits\\n");\n                continue;\n            }\n            empty--;\n            buffer[in] = item;\n            printf("Produced item %d\\n", item++);\n            in = (in + 1) % SIZE;\n            full++;\n        } else {\n            if (full == 0) {\n                printf("Buffer empty: the consumer waits\\n");\n                continue;\n            }\n            full--;\n            printf("Consumed item %d\\n", buffer[out]);\n            out = (out + 1) % SIZE;\n            empty++;\n        }\n    }\n    return 0;\n}\n',
    tries: [
      {
        input: "1 1 2 1 1 1 2 2 2 2 0\n",
        output:
          "Produced item 1\nProduced item 2\nConsumed item 1\nProduced item 3\nProduced item 4\nBuffer full: the producer waits\nConsumed item 2\nConsumed item 3\nConsumed item 4\nBuffer empty: the consumer waits\n",
      },
      {
        input: "2 1 2 0\n",
        output: "Buffer empty: the consumer waits\nProduced item 1\nConsumed item 1\n",
      },
    ],
    learn: ["Count free places and items", "Know what wait and signal do", "Protect shared data"],
    viva: [
      {
        question: "What goes wrong if the producer waits for mutex before empty?",
        points: [
          { label: "it holds the lock while it waits", any: ["hold*", "lock", "while"] },
          { label: "the consumer can't get in", any: ["deadlock", "consumer", "cannot", "never"] },
        ],
        model:
          "With a full buffer it would hold the lock and wait for a free place, which the consumer can't make because it needs the lock: a deadlock.",
      },
      {
        question: "What does a semaphore do that a normal variable doesn't?",
        points: [
          {
            label: "changing it is one step that can't be interrupted",
            any: ["atomic", "one step", "interrupt*"],
          },
          { label: "a process can sleep on it", any: ["sleep*", "wait*", "block*", "wake*"] },
        ],
        model:
          "Testing and changing it is one step that nobody can interrupt, and a process can sleep on it until another wakes it.",
      },
    ],
  },
  {
    id: "crc",
    title: "Error detection with CRC",
    subject: "Computer networks",
    language: "c",
    keys: ["crc", "cyclic redundancy"],
    aim: "To add a CRC remainder to a message and check it at the receiver.",
    theory:
      "Sender and receiver agree on a generator. The sender adds zeros to the message, one less than the generator has bits, divides without carrying (XOR), and sends the remainder in their place. The receiver divides what arrives: remainder 0 means no error was found. CRC catches all short bursts of errors.",
    steps: [
      "Start",
      "Read the message and the generator",
      "Add as many zeros as the generator has bits, less one",
      "Divide with XOR: wherever the leading bit is 1, XOR the generator there",
      "The last bits are the remainder; print message and remainder together",
      "Read the received bits, divide the same way",
      "If all bits are 0 print No error, otherwise Error",
      "Stop",
    ],
    cost: "O(message x generator).",
    code: "#include <stdio.h>\n#include <string.h>\n\nvoid divide(char s[], char g[]) {\n    int n = strlen(s), k = strlen(g);\n    for (int i = 0; i <= n - k; i++)\n        if (s[i] == '1')\n            for (int j = 0; j < k; j++) s[i + j] = s[i + j] == g[j] ? '0' : '1';\n}\n\nint main() {\n    char data[100], gen[20], work[120], got[120];\n    scanf(\"%s %s\", data, gen);\n    int n = strlen(data), k = strlen(gen);\n    strcpy(work, data);\n    for (int i = 0; i < k - 1; i++) work[n + i] = '0';\n    work[n + k - 1] = '\\0';\n    divide(work, gen);\n    printf(\"CRC: %s\\n\", work + n);\n    printf(\"Sent: %s%s\\n\", data, work + n);\n    scanf(\"%s\", got);\n    divide(got, gen);\n    if (strchr(got, '1') == NULL) printf(\"Received: no error\\n\");\n    else printf(\"Received: error\\n\");\n    return 0;\n}\n",
    tries: [
      {
        input: "1101011011 10011 11010110111110\n",
        output: "CRC: 1110\nSent: 11010110111110\nReceived: no error\n",
      },
      { input: "1101 1011 1101011\n", output: "CRC: 001\nSent: 1101001\nReceived: error\n" },
    ],
    learn: [
      "Divide with XOR",
      "Add a check at the sender and test it at the receiver",
      "Know what a check can't find",
    ],
    viva: [
      {
        question: "Why does the receiver get remainder 0?",
        points: [
          {
            label: "the sender put the remainder in place of the zeros",
            any: ["remainder", "added", "zeros", "place"],
          },
          {
            label: "so the whole is divisible",
            any: ["divisible", "divid*", "multiple", "exactly"],
          },
        ],
        model:
          "The remainder was added to the message, which makes the whole exactly divisible by the generator.",
      },
      {
        question: "Can CRC correct an error?",
        points: [
          { label: "no, it only finds it", any: ["no", "only", "detect*", "finds"] },
          { label: "the frame is sent again", any: ["again", "resen*", "retransmi*"] },
        ],
        model:
          "No. It says that something is wrong, not where. The frame is dropped and sent again.",
      },
    ],
  },
  {
    id: "checksum",
    title: "Internet checksum",
    subject: "Computer networks",
    language: "c",
    keys: ["checksum"],
    aim: "To add 8-bit words with their carries and use the complement to detect errors.",
    theory:
      "All words are added; a carry out of the top is added at the bottom (one's complement sum). The sender sends the complement of the sum. The receiver adds everything, the checksum included: only ones means no error was found. Two errors that cancel each other aren't noticed.",
    steps: [
      "Start",
      "Read n and the words (0 to 255)",
      "Add them; whenever the sum passes 255, subtract 256 and add 1",
      "The checksum is 255 minus the sum",
      "Print it",
      "Read the words as received and add them with the checksum",
      "If the result is 255 print Accepted, otherwise Rejected",
      "Stop",
    ],
    cost: "O(n).",
    code: '#include <stdio.h>\n\nint add(int sum, int x) {\n    sum += x;\n    if (sum > 255) sum = sum - 256 + 1;\n    return sum;\n}\n\nint main() {\n    int n, x, sum = 0;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &x);\n        sum = add(sum, x);\n    }\n    int check = 255 - sum;\n    printf("Checksum: %d\\n", check);\n    sum = check;\n    for (int i = 0; i < n; i++) {\n        scanf("%d", &x);\n        sum = add(sum, x);\n    }\n    if (sum == 255) printf("Accepted\\n");\n    else printf("Rejected\\n");\n    return 0;\n}\n',
    tries: [
      { input: "3 180 200 75 180 200 75\n", output: "Checksum: 55\nAccepted\n" },
      { input: "3 180 200 75 180 201 75\n", output: "Checksum: 55\nRejected\n" },
    ],
    learn: ["Add with an end-around carry", "Know why the result must be all ones"],
    viva: [
      {
        question: "Which error does a checksum miss?",
        points: [
          {
            label: "two changes that cancel",
            any: ["stays the same", "shrinks", "cancel*", "two", "one up", "opposite"],
          },
          { label: "words in another order", any: ["order", "swapped", "exchanged"] },
        ],
        model:
          "If one word grows by 1 and another shrinks by 1, the sum stays the same. It doesn't notice swapped words either.",
      },
      {
        question: "Where is a checksum used?",
        points: [
          { label: "in IP, TCP and UDP headers", any: ["ip", "tcp", "udp", "header"] },
          {
            label: "because it's cheap",
            any: ["stronger", "below", "cheap", "quick", "fast", "simple", "software"],
          },
        ],
        model: "In the headers of IP, TCP and UDP. Ethernet uses the stronger CRC below them.",
      },
    ],
  },
  {
    id: "hamming",
    title: "Hamming code (7,4): find and correct an error",
    subject: "Computer networks",
    language: "c",
    keys: ["hamming", "error correct*"],
    aim: "To protect four data bits with three parity bits and correct one wrong bit.",
    theory:
      "Parity bits stand at positions 1, 2 and 4; each checks the positions whose number contains that power of 2. At the receiver the three checks together give a number: 0 for no error, otherwise the position of the wrong bit. One error can be corrected, two are only noticed with an extra bit.",
    steps: [
      "Start",
      "Read four data bits into positions 3, 5, 6 and 7",
      "p1 checks 1, 3, 5, 7; p2 checks 2, 3, 6, 7; p4 checks 4, 5, 6, 7",
      "Print the code",
      "Read the received code",
      "Work out the three checks; error position = c1 + 2 * c2 + 4 * c4",
      "If it's 0 print No error, otherwise flip that bit and print the code",
      "Stop",
    ],
    cost: "A fixed number of XORs.",
    code: '#include <stdio.h>\n\nint main() {\n    int h[8], r[8];\n    scanf("%d %d %d %d", &h[3], &h[5], &h[6], &h[7]);\n    h[1] = h[3] ^ h[5] ^ h[7];\n    h[2] = h[3] ^ h[6] ^ h[7];\n    h[4] = h[5] ^ h[6] ^ h[7];\n    printf("Code: ");\n    for (int i = 1; i <= 7; i++) printf("%d", h[i]);\n    printf("\\n");\n    for (int i = 1; i <= 7; i++) scanf("%d", &r[i]);\n    int c1 = r[1] ^ r[3] ^ r[5] ^ r[7];\n    int c2 = r[2] ^ r[3] ^ r[6] ^ r[7];\n    int c4 = r[4] ^ r[5] ^ r[6] ^ r[7];\n    int at = c1 + 2 * c2 + 4 * c4;\n    if (at == 0) printf("No error\\n");\n    else {\n        r[at] = r[at] ^ 1;\n        printf("Error at position %d, corrected: ", at);\n        for (int i = 1; i <= 7; i++) printf("%d", r[i]);\n        printf("\\n");\n    }\n    return 0;\n}\n',
    tries: [
      { input: "1 0 1 1 0 1 1 0 0 1 1\n", output: "Code: 0110011\nNo error\n" },
      {
        input: "1 0 1 1 0 1 1 0 1 1 1\n",
        output: "Code: 0110011\nError at position 5, corrected: 0110011\n",
      },
    ],
    learn: [
      "Place parity bits at powers of 2",
      "Read the error's position from the checks",
      "Tell detection from correction",
    ],
    viva: [
      {
        question: "Why do the parity bits stand at 1, 2 and 4?",
        points: [
          { label: "powers of 2", any: ["power*", "2"] },
          {
            label: "each position is a sum of them",
            any: ["sum", "binary", "add*", "combination"],
          },
        ],
        model:
          "Every position is a sum of powers of 2, so each has its own set of checks, and the failing checks spell the position.",
      },
      {
        question: "What does the code do with two wrong bits?",
        points: [
          { label: "it corrects a wrong place", any: ["wrong", "another", "third"] },
          {
            label: "an extra parity bit notices it",
            any: ["extra", "eighth", "overall", "secded", "parity"],
          },
        ],
        model:
          "The checks point to a third position, so it makes things worse. One more parity bit over everything shows that there were two.",
      },
    ],
  },
  {
    id: "bit-stuffing",
    title: "Bit stuffing",
    subject: "Computer networks",
    language: "c",
    keys: ["bit stuffing", "framing", "character stuffing", "byte stuffing"],
    aim: "To insert a 0 after five ones so that the data never looks like the flag, and take it out again.",
    theory:
      "A frame begins and ends with the flag 01111110. If the data held six ones in a row, the receiver would think the frame had ended. So the sender puts a 0 after every five ones, and the receiver removes the bit that follows five ones.",
    steps: [
      "Start",
      "Read the data bits",
      "Copy each bit and count ones in a row; after five, add a 0 and start counting anew",
      "Print the frame with its flags",
      "At the receiver copy the bits and leave out the one after five ones",
      "Print the data",
      "Stop",
    ],
    cost: "O(n).",
    code: "#include <stdio.h>\n\nint main() {\n    char in[100], out[200], back[100];\n    int n = 0, ones = 0, m = 0;\n    scanf(\"%99s\", in);\n    for (int i = 0; in[i] != '\\0'; i++) {\n        out[n++] = in[i];\n        ones = in[i] == '1' ? ones + 1 : 0;\n        if (ones == 5) {\n            out[n++] = '0';\n            ones = 0;\n        }\n    }\n    out[n] = '\\0';\n    printf(\"Frame: 01111110 %s 01111110\\n\", out);\n    ones = 0;\n    for (int i = 0; i < n; i++) {\n        back[m++] = out[i];\n        ones = out[i] == '1' ? ones + 1 : 0;\n        if (ones == 5) {\n            i++;\n            ones = 0;\n        }\n    }\n    back[m] = '\\0';\n    printf(\"Data again: %s\\n\", back);\n    return 0;\n}\n",
    tries: [
      {
        input: "011111101111110\n",
        output: "Frame: 01111110 01111101011111010 01111110\nData again: 011111101111110\n",
      },
      { input: "10101\n", output: "Frame: 01111110 10101 01111110\nData again: 10101\n" },
    ],
    learn: ["Mark where a frame begins and ends", "Make data that can't be mistaken for a flag"],
    viva: [
      {
        question: "Why after five ones and not after six?",
        points: [
          { label: "the flag has six", any: ["six", "flag"] },
          {
            label: "so six never appear in the data",
            any: ["can only", "makes sure", "never", "appear", "before"],
          },
        ],
        model:
          "The flag has six ones. A 0 after five makes sure that six in a row can only be the flag.",
      },
      {
        question: "How does the receiver know that the 0 isn't data?",
        points: [
          {
            label: "after five ones it's always stuffed",
            any: ["always", "five", "rule", "every"],
          },
          {
            label: "both follow the same rule",
            any: ["never belongs", "sender always", "both", "same", "agree*", "protocol"],
          },
        ],
        model:
          "The sender always adds one after five ones, so the bit there never belongs to the data.",
      },
    ],
  },
  {
    id: "leaky-bucket",
    title: "Leaky bucket and token bucket",
    subject: "Computer networks",
    language: "c",
    keys: ["leaky bucket", "token bucket", "congestion", "traffic shaping"],
    aim: "To simulate a leaky bucket that turns bursts of packets into a steady flow.",
    theory:
      "Packets fall into a bucket of fixed size and leave at a constant rate. What doesn't fit is dropped. So bursts are smoothed, but unused time can't be saved up. A token bucket allows short bursts: tokens gather while it's quiet, and each packet uses one.",
    steps: [
      "Start",
      "Read the bucket's size, the rate and the number of seconds",
      "For each second read how many packets arrive",
      "If they don't fit, drop the extra ones",
      "Let at most rate packets leave",
      "Print arrived, sent, waiting and dropped",
      "Go on until the bucket is empty",
      "Stop",
    ],
    cost: "One step for each second.",
    code: '#include <stdio.h>\n\nint main() {\n    int size, rate, secs, inside = 0;\n    scanf("%d %d %d", &size, &rate, &secs);\n    for (int t = 1; t <= secs || inside > 0; t++) {\n        int come = 0, drop = 0;\n        if (t <= secs) scanf("%d", &come);\n        inside += come;\n        if (inside > size) {\n            drop = inside - size;\n            inside = size;\n        }\n        int sent = inside < rate ? inside : rate;\n        inside -= sent;\n        printf("Second %d: came %d, sent %d, waiting %d, dropped %d\\n", t, come, sent, inside, drop);\n    }\n    return 0;\n}\n',
    tries: [
      {
        input: "10 3 4 5 8 0 2\n",
        output:
          "Second 1: came 5, sent 3, waiting 2, dropped 0\nSecond 2: came 8, sent 3, waiting 7, dropped 0\nSecond 3: came 0, sent 3, waiting 4, dropped 0\nSecond 4: came 2, sent 3, waiting 3, dropped 0\nSecond 5: came 0, sent 3, waiting 0, dropped 0\n",
      },
      {
        input: "5 2 2 9 0\n",
        output:
          "Second 1: came 9, sent 2, waiting 3, dropped 4\nSecond 2: came 0, sent 2, waiting 1, dropped 0\nSecond 3: came 0, sent 1, waiting 0, dropped 0\n",
      },
    ],
    learn: ["Smooth a burst", "Tell leaky from token bucket"],
    viva: [
      {
        question: "How is a token bucket different?",
        points: [
          { label: "it allows bursts", any: ["burst*", "allow*"] },
          {
            label: "unused time is saved as tokens",
            any: ["token*", "saved", "collect*", "gather*"],
          },
        ],
        model:
          "While it's quiet, tokens gather, and a burst may use them at once. The leaky bucket always sends at the same rate.",
      },
      {
        question: "Where would you use such a limit today?",
        points: [
          {
            label: "in an API or a network link",
            any: ["api", "server", "rate limit*", "link", "provider"],
          },
          {
            label: "so that one user can't take everything",
            any: ["one user", "protect*", "fair*", "overload*"],
          },
        ],
        model:
          "In rate limits of an API, so that one user can't overload it, and at the edge of a network.",
      },
    ],
  },
  {
    id: "distance-vector",
    title: "Distance vector routing",
    subject: "Computer networks",
    language: "c",
    keys: ["distance vector", "routing algorithm", "bellman", "routing table"],
    aim: "To work out the routing tables of all nodes by exchanging distances with neighbours.",
    theory:
      "Every node knows only its neighbours and tells them its table. A node takes the way over a neighbour if that's shorter: d(x, y) = min over v of c(x, v) + d(v, y). After some rounds nothing changes. Bad news travels slowly: the count-to-infinity problem.",
    steps: [
      "Start",
      "Read n and the matrix of costs, 999 for no link",
      "Copy it as the first table",
      "Repeat until nothing changes: for all x, y and v, if cost(x, v) + d(v, y) is smaller, take it and note v as the next hop",
      "Print the table of each node",
      "Stop",
    ],
    cost: "O(n³) for each round.",
    code: '#include <stdio.h>\n\nint main() {\n    int n, c[10][10], d[10][10], via[10][10], change = 1;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++)\n        for (int j = 0; j < n; j++) {\n            scanf("%d", &c[i][j]);\n            d[i][j] = c[i][j];\n            via[i][j] = j;\n        }\n    while (change) {\n        change = 0;\n        for (int x = 0; x < n; x++)\n            for (int y = 0; y < n; y++)\n                for (int v = 0; v < n; v++)\n                    if (c[x][v] + d[v][y] < d[x][y]) {\n                        d[x][y] = c[x][v] + d[v][y];\n                        via[x][y] = v;\n                        change = 1;\n                    }\n    }\n    for (int x = 0; x < n; x++) {\n        printf("Node %d:", x + 1);\n        for (int y = 0; y < n; y++)\n            if (x != y) printf(" to %d costs %d via %d;", y + 1, d[x][y], via[x][y] + 1);\n        printf("\\n");\n    }\n    return 0;\n}\n',
    tries: [
      {
        input: "3 0 2 7 2 0 1 7 1 0\n",
        output:
          "Node 1: to 2 costs 2 via 2; to 3 costs 3 via 2;\nNode 2: to 1 costs 2 via 1; to 3 costs 1 via 3;\nNode 3: to 1 costs 3 via 2; to 2 costs 1 via 2;\n",
      },
    ],
    learn: [
      "Improve step by step from neighbours",
      "Read a routing table",
      "Name count to infinity",
    ],
    viva: [
      {
        question: "What is the count-to-infinity problem?",
        points: [
          {
            label: "after a link fails the distances rise slowly",
            any: ["fail*", "breaks", "rise*", "slowly", "increase*"],
          },
          {
            label: "two nodes rely on each other's old table",
            any: ["each other", "old", "loop", "believe"],
          },
        ],
        model:
          "When a link breaks, two neighbours keep trusting each other's old distance and raise it by one each round. RIP calls 16 infinite to stop that.",
      },
      {
        question: "How does link state routing differ?",
        points: [
          {
            label: "every node knows the whole map",
            any: ["whole", "map", "all", "topology", "everyone"],
          },
          { label: "it uses Dijkstra", any: ["dijkstra", "ospf", "flood*"] },
        ],
        model:
          "Each node floods the state of its links, so all know the whole map and work out paths themselves with Dijkstra. OSPF does that.",
      },
    ],
  },
  {
    id: "ip-class",
    title: "Class, network and host part of an IP address",
    subject: "Computer networks",
    language: "c",
    keys: ["ip address", "subnet*", "class of ip", "classes of ip", "network address"],
    aim: "To find the class of an IPv4 address and, for a given prefix, its network and broadcast address.",
    theory:
      "An IPv4 address has 32 bits, written as four numbers. The first number tells the old class: A up to 127, B up to 191, C up to 223, D for groups, E reserved. Today a prefix such as /26 says how many bits name the network; the rest name hosts. All host bits 0 is the network, all 1 the broadcast address.",
    steps: [
      "Start",
      "Read the four numbers and the prefix length",
      "Find the class from the first number",
      "Put the four numbers into one 32-bit value",
      "The mask has as many leading ones as the prefix says",
      "network = address AND mask; broadcast = network OR NOT mask",
      "Usable hosts = 2 to the power (32 - prefix) - 2",
      "Print them",
      "Stop",
    ],
    cost: "A fixed number of operations.",
    code: '#include <stdio.h>\n\nvoid show(char *name, unsigned int x) {\n    printf("%s: %u.%u.%u.%u\\n", name, x >> 24, (x >> 16) & 255, (x >> 8) & 255, x & 255);\n}\n\nint main() {\n    unsigned int a, b, c, d;\n    int prefix;\n    scanf("%u %u %u %u %d", &a, &b, &c, &d, &prefix);\n    char cls = a < 128 ? \'A\' : a < 192 ? \'B\' : a < 224 ? \'C\' : a < 240 ? \'D\' : \'E\';\n    printf("Class: %c\\n", cls);\n    unsigned int ip = (a << 24) | (b << 16) | (c << 8) | d;\n    unsigned int mask = 0xFFFFFFFFu << (32 - prefix);\n    show("Mask", mask);\n    show("Network", ip & mask);\n    show("Broadcast", (ip & mask) | ~mask);\n    printf("Usable hosts: %u\\n", (1u << (32 - prefix)) - 2);\n    return 0;\n}\n',
    tries: [
      {
        input: "192 168 10 77 26\n",
        output:
          "Class: C\nMask: 255.255.255.192\nNetwork: 192.168.10.64\nBroadcast: 192.168.10.127\nUsable hosts: 62\n",
      },
      {
        input: "10 1 2 3 8\n",
        output:
          "Class: A\nMask: 255.0.0.0\nNetwork: 10.0.0.0\nBroadcast: 10.255.255.255\nUsable hosts: 16777214\n",
      },
    ],
    learn: ["Work with bits", "Split an address into network and host", "Count usable hosts"],
    viva: [
      {
        question: "Why are two addresses subtracted?",
        points: [
          { label: "the network itself", any: ["network"] },
          { label: "the broadcast address", any: ["broadcast"] },
        ],
        model:
          "All host bits 0 names the network and all 1 is the broadcast address; neither can be given to a computer.",
      },
      {
        question: "How many /26 networks fit into a /24?",
        points: [
          { label: "4", any: ["4", "four"] },
          { label: "two more bits", any: ["two", "2", "bits"] },
        ],
        model: "Two more bits for the network: 2 to the power 2, four networks with 62 hosts each.",
      },
    ],
  },
];
