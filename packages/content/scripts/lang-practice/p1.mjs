import { N, r } from "./kit.mjs";

// Section 1: first programs (15) and loops and numbers (15)
export const P1 = [
  {
    s: "add-two",
    t: "Add two numbers",
    d: "easy",
    g: ["basics", "input"],
    x: ["The first line holds two integers separated by a space.", "Print their sum."],
    ex: ["2 3", "10 -4"],
    hid: ["0 0", "-7 -8", "100000 250000"],
    h: [
      "`ints(lines[0])` turns the first line into a list of numbers.",
      "Take the two numbers out of that list and add them.",
      "Return the sum as text, because `solve` returns a string.",
    ],
    m: ["Returning the numbers glued together as text, so `2 3` gives `23` instead of `5`."],
    py: r`a, b = ints(lines[0])
return str(a + b)`,
    go: r`v := ints(lines[0])
return strconv.Itoa(v[0] + v[1])`,
    java: r`int[] v = ints(lines.get(0));
return String.valueOf(v[0] + v[1]);`,
    cs: r`var v = Ints(lines[0]);
return (v[0] + v[1]).ToString();`,
  },
  {
    s: "even-or-odd",
    t: "Even or odd",
    d: "easy",
    g: ["basics", "conditions"],
    x: ["The input is one integer, which may be negative.", "Print `even` or `odd`."],
    ex: ["4", "7"],
    hid: ["0", "-3", "-10", "99999"],
    h: [
      "A number is even when dividing it by 2 leaves nothing over.",
      "The remainder operator is `%`.",
      "Compare the remainder with 0, not with 1: in some languages `-3 % 2` is `-1`.",
    ],
    m: ["Testing `n % 2 == 1` for odd, which misses negative numbers in Go, Java and C#."],
    py: r`return "even" if int(lines[0]) % 2 == 0 else "odd"`,
    go: r`n := ints(lines[0])[0]
if n%2 == 0 {
  return "even"
}
return "odd"`,
    java: r`int n = ints(lines.get(0))[0];
return n % 2 == 0 ? "even" : "odd";`,
    cs: r`int n = Ints(lines[0])[0];
return n % 2 == 0 ? "even" : "odd";`,
  },
  {
    s: "largest-of-three",
    t: "Largest of three",
    d: "easy",
    g: ["basics", "conditions"],
    x: ["The input is three integers on one line.", "Print the largest."],
    ex: ["3 9 4", "-5 -2 -8"],
    hid: ["1 1 1", "0 -1 0", "100 99 101", "-1 -1 -2"],
    h: [
      "Keep the biggest number seen so far and compare each new one with it.",
      "Start with the first number as the biggest.",
      "Most languages also have a ready-made maximum for a list.",
    ],
    m: ["Starting the biggest at 0, so a list of only negative numbers prints 0."],
    py: r`return str(max(ints(lines[0])))`,
    go: r`best := 0
for i, x := range ints(lines[0]) {
  if i == 0 || x > best {
    best = x
  }
}
return strconv.Itoa(best)`,
    java: r`return String.valueOf(Arrays.stream(ints(lines.get(0))).max().getAsInt());`,
    cs: r`return Ints(lines[0]).Max().ToString();`,
  },
  {
    s: "sign-of-number",
    t: "Positive, negative or zero",
    d: "easy",
    g: ["basics", "conditions"],
    x: ["The input is one integer.", "Print `positive`, `negative` or `zero`."],
    ex: ["15", "-2"],
    hid: ["0", "-1", "1", "-100000"],
    h: [
      "There are three cases, so one `if` is not enough.",
      "Check greater than zero, then less than zero, and let the rest be zero.",
      "Return the word from each branch.",
    ],
    m: ["Treating zero as positive because the first test is `n >= 0`."],
    py: r`n = int(lines[0])
if n > 0:
  return "positive"
if n < 0:
  return "negative"
return "zero"`,
    go: r`n := ints(lines[0])[0]
if n > 0 {
  return "positive"
}
if n < 0 {
  return "negative"
}
return "zero"`,
    java: r`int n = ints(lines.get(0))[0];
if (n > 0) return "positive";
if (n < 0) return "negative";
return "zero";`,
    cs: r`int n = Ints(lines[0])[0];
if (n > 0) return "positive";
if (n < 0) return "negative";
return "zero";`,
  },
  {
    s: "marks-to-grade",
    t: "Marks to grade",
    d: "easy",
    g: ["basics", "conditions"],
    x: [
      "The input is marks from 0 to 100.",
      "Print `A` for 90 or more, `B` for 75 to 89, `C` for 60 to 74, `D` for 40 to 59 and `F` below 40.",
    ],
    ex: ["92", "61"],
    hid: ["90", "89", "75", "74", "60", "59", "40", "39", "0", "100"],
    h: [
      "Test from the highest band downwards so each test only needs one comparison.",
      "If marks are at least 90 it is an `A`, otherwise ask about 75, and so on.",
      "The edges (90, 75, 60, 40) belong to the higher grade.",
    ],
    m: ["Using `>` instead of `>=`, so exactly 90 marks becomes a `B`."],
    py: r`m = int(lines[0])
for floor, grade in ((90, "A"), (75, "B"), (60, "C"), (40, "D")):
  if m >= floor:
    return grade
return "F"`,
    go: r`m := ints(lines[0])[0]
switch {
case m >= 90:
  return "A"
case m >= 75:
  return "B"
case m >= 60:
  return "C"
case m >= 40:
  return "D"
}
return "F"`,
    java: r`int m = ints(lines.get(0))[0];
if (m >= 90) return "A";
if (m >= 75) return "B";
if (m >= 60) return "C";
if (m >= 40) return "D";
return "F";`,
    cs: r`int m = Ints(lines[0])[0];
if (m >= 90) return "A";
if (m >= 75) return "B";
if (m >= 60) return "C";
if (m >= 40) return "D";
return "F";`,
  },
  {
    s: "leap-year",
    t: "Leap year",
    d: "easy",
    g: ["basics", "conditions"],
    x: [
      "The input is a year.",
      "A year is a leap year when it divides by 4, except years that divide by 100 are not, unless they also divide by 400.",
      "Print `leap` or `not leap`.",
    ],
    ex: ["2024", "1900"],
    hid: ["2000", "2023", "2100", "1600", "4"],
    h: [
      "Write the rule as one condition with `and`, `or` and brackets.",
      "Leap when (divisible by 4 and not by 100) or divisible by 400.",
      "1900 and 2100 are not leap; 2000 and 1600 are.",
    ],
    m: ["Only checking divisibility by 4, so 1900 and 2100 are called leap years."],
    py: r`y = int(lines[0])
return "leap" if (y % 4 == 0 and y % 100 != 0) or y % 400 == 0 else "not leap"`,
    go: r`y := ints(lines[0])[0]
if (y%4 == 0 && y%100 != 0) || y%400 == 0 {
  return "leap"
}
return "not leap"`,
    java: r`int y = ints(lines.get(0))[0];
return (y % 4 == 0 && y % 100 != 0) || y % 400 == 0 ? "leap" : "not leap";`,
    cs: r`int y = Ints(lines[0])[0];
return (y % 4 == 0 && y % 100 != 0) || y % 400 == 0 ? "leap" : "not leap";`,
  },
  {
    s: "rectangle",
    t: "Area and perimeter",
    d: "easy",
    g: ["basics", "arithmetic"],
    x: [
      "The input is the width and height of a rectangle, as two integers on one line.",
      "Print the area and then the perimeter, separated by a space.",
    ],
    ex: ["3 4", "10 1"],
    hid: ["1 1", "100 200", "7 7"],
    h: [
      "Area is width times height.",
      "Perimeter is twice the sum of width and height.",
      "Join the two numbers with a space when you build the answer.",
    ],
    m: ["Printing the two answers on separate lines when the output should be one line."],
    py: r`w, h = ints(lines[0])
return f"{w * h} {2 * (w + h)}"`,
    go: r`v := ints(lines[0])
return fmt.Sprintf("%d %d", v[0]*v[1], 2*(v[0]+v[1]))`,
    java: r`int[] v = ints(lines.get(0));
return (v[0] * v[1]) + " " + (2 * (v[0] + v[1]));`,
    cs: r`var v = Ints(lines[0]);
return $"{v[0] * v[1]} {2 * (v[0] + v[1])}";`,
  },
  {
    s: "celsius-to-fahrenheit",
    t: "Celsius to Fahrenheit",
    d: "easy",
    g: ["basics", "arithmetic"],
    x: [
      "The input is a temperature in Celsius, always a multiple of 5 so the answer is a whole number.",
      "Print it in Fahrenheit: `c * 9 / 5 + 32`.",
    ],
    ex: ["100", "-40"],
    hid: ["0", "35", "-15", "5"],
    h: [
      "Apply the formula directly.",
      "Because the input is a multiple of 5, `c * 9 / 5` is exact even with whole-number division.",
      "Multiply before you divide.",
    ],
    m: ["Writing `c / 5 * 9`: it works for multiples of 5, but `9 / 5 * c` becomes `1 * c`."],
    py: r`c = int(lines[0])
return str(c * 9 // 5 + 32)`,
    go: r`c := ints(lines[0])[0]
return strconv.Itoa(c*9/5 + 32)`,
    java: r`int c = ints(lines.get(0))[0];
return String.valueOf(c * 9 / 5 + 32);`,
    cs: r`int c = Ints(lines[0])[0];
return (c * 9 / 5 + 32).ToString();`,
  },
  {
    s: "swap-two",
    t: "Swap two words",
    d: "easy",
    g: ["basics", "strings"],
    x: ["The input is two words separated by a space.", "Print them in the opposite order."],
    ex: ["hello world", "left right"],
    hid: ["a b", "same same", "Zebra apple"],
    h: [
      "Split the line on the space to get two pieces.",
      "Take the second piece, then the first.",
      "Put one space between them.",
    ],
    m: ["Forgetting the space, so `hello world` becomes `worldhello`."],
    py: r`a, b = lines[0].split()
return b + " " + a`,
    go: r`f := strings.Fields(lines[0])
return f[1] + " " + f[0]`,
    java: r`String[] f = lines.get(0).split(" ");
return f[1] + " " + f[0];`,
    cs: r`var f = lines[0].Split(' ');
return f[1] + " " + f[0];`,
  },
  {
    s: "middle-of-three",
    t: "Middle of three",
    d: "easy",
    g: ["basics", "sorting"],
    x: [
      "The input is three integers on one line.",
      "Print the one that is neither the smallest nor the largest.",
    ],
    ex: ["3 9 4", "5 1 3"],
    hid: ["1 2 3", "7 7 2", "-4 0 -9", "10 10 10"],
    h: [
      "Put the three numbers in order.",
      "The middle one is at position 1 when counting from 0.",
      "Sorting a list of three is cheap and keeps the code short.",
    ],
    m: ["Returning the average instead of the middle value."],
    py: r`return str(sorted(ints(lines[0]))[1])`,
    go: r`v := ints(lines[0])
sort.Ints(v)
return strconv.Itoa(v[1])`,
    java: r`int[] v = ints(lines.get(0));
Arrays.sort(v);
return String.valueOf(v[1]);`,
    cs: r`return Ints(lines[0]).OrderBy(x => x).ElementAt(1).ToString();`,
    imports: ["sort"],
  },
  {
    s: "fizzbuzz-one",
    t: "Fizz, Buzz or the number",
    d: "easy",
    g: ["basics", "conditions"],
    x: [
      "The input is one positive integer.",
      "Print `FizzBuzz` if it divides by both 3 and 5, `Fizz` if only by 3, `Buzz` if only by 5, otherwise the number itself.",
    ],
    ex: ["15", "7"],
    hid: ["3", "5", "30", "1", "98"],
    h: [
      "Test the combined case (divisible by 15) first.",
      "Then test 3, then 5.",
      "Fall back to the number written as text.",
    ],
    m: ["Testing 3 before 15, so `15` prints `Fizz` instead of `FizzBuzz`."],
    py: r`n = int(lines[0])
if n % 15 == 0:
  return "FizzBuzz"
if n % 3 == 0:
  return "Fizz"
if n % 5 == 0:
  return "Buzz"
return str(n)`,
    go: r`n := ints(lines[0])[0]
switch {
case n%15 == 0:
  return "FizzBuzz"
case n%3 == 0:
  return "Fizz"
case n%5 == 0:
  return "Buzz"
}
return strconv.Itoa(n)`,
    java: r`int n = ints(lines.get(0))[0];
if (n % 15 == 0) return "FizzBuzz";
if (n % 3 == 0) return "Fizz";
if (n % 5 == 0) return "Buzz";
return String.valueOf(n);`,
    cs: r`int n = Ints(lines[0])[0];
if (n % 15 == 0) return "FizzBuzz";
if (n % 3 == 0) return "Fizz";
if (n % 5 == 0) return "Buzz";
return n.ToString();`,
  },
  {
    s: "price-after-discount",
    t: "Price after discount",
    d: "easy",
    g: ["basics", "arithmetic"],
    x: [
      "The input is a price in rupees and a discount percentage, as two integers.",
      "Print the price after the discount, dropping any paise: use whole-number division.",
    ],
    ex: ["1000 10", "999 15"],
    hid: ["500 0", "500 100", "1 50", "12345 33"],
    h: [
      "The customer pays `100 - percent` percent of the price.",
      "Multiply first, then divide by 100.",
      "Whole-number division drops the fraction for you.",
    ],
    m: ["Dividing `percent / 100` first, which is 0 in whole-number arithmetic."],
    py: r`price, pct = ints(lines[0])
return str(price * (100 - pct) // 100)`,
    go: r`v := ints(lines[0])
return strconv.Itoa(v[0] * (100 - v[1]) / 100)`,
    java: r`int[] v = ints(lines.get(0));
return String.valueOf(v[0] * (100 - v[1]) / 100);`,
    cs: r`var v = Ints(lines[0]);
return (v[0] * (100 - v[1]) / 100).ToString();`,
  },
  {
    s: "split-the-bill",
    t: "Split the bill",
    d: "easy",
    g: ["basics", "arithmetic"],
    x: [
      "The input is a total bill and the number of friends, as two integers.",
      "Each friend pays the same whole amount, rounded up. Print that amount.",
    ],
    ex: ["100 3", "90 3"],
    hid: ["1 5", "7 7", "1000 1", "999 100"],
    h: [
      "Plain whole-number division rounds down.",
      "To round up, add `people - 1` to the total before dividing.",
      "Check it: 100 and 3 gives (100 + 2) / 3 = 34.",
    ],
    m: ["Using plain division, which rounds down and leaves the bill unpaid."],
    py: r`total, people = ints(lines[0])
return str((total + people - 1) // people)`,
    go: r`v := ints(lines[0])
return strconv.Itoa((v[0] + v[1] - 1) / v[1])`,
    java: r`int[] v = ints(lines.get(0));
return String.valueOf((v[0] + v[1] - 1) / v[1]);`,
    cs: r`var v = Ints(lines[0]);
return ((v[0] + v[1] - 1) / v[1]).ToString();`,
  },
  {
    s: "seconds-to-clock",
    t: "Seconds to hours, minutes, seconds",
    d: "easy",
    g: ["basics", "arithmetic"],
    x: [
      "The input is a number of seconds.",
      "Print it as `Xh Ym Zs`, for example `3725` seconds is `1h 2m 5s`.",
    ],
    ex: ["3725", "59"],
    hid: ["0", "3600", "86399", "60", "100000"],
    h: [
      "There are 3600 seconds in an hour.",
      "Hours are `s / 3600`; minutes come from the remainder divided by 60.",
      "Seconds are what is left after taking out the minutes.",
    ],
    m: ["Leaving out a part when it is zero. Always print all three."],
    py: r`s = int(lines[0])
return f"{s // 3600}h {s % 3600 // 60}m {s % 60}s"`,
    go: r`s := ints(lines[0])[0]
return fmt.Sprintf("%dh %dm %ds", s/3600, s%3600/60, s%60)`,
    java: r`int s = ints(lines.get(0))[0];
return (s / 3600) + "h " + (s % 3600 / 60) + "m " + (s % 60) + "s";`,
    cs: r`int s = Ints(lines[0])[0];
return $"{s / 3600}h {s % 3600 / 60}m {s % 60}s";`,
  },
  {
    s: "triangle-type",
    t: "Triangle type",
    d: "medium",
    g: ["basics", "conditions"],
    x: [
      "The input is three side lengths on one line.",
      "Print `not a triangle` if the two shorter sides together are not longer than the longest. Otherwise print `equilateral` (all equal), `isosceles` (exactly two equal) or `scalene` (all different).",
    ],
    ex: ["3 3 3", "3 4 5"],
    hid: ["1 2 3", "5 5 8", "2 2 4", "10 1 1", "7 10 5"],
    h: [
      "Sort the sides so the longest is last.",
      "It is a triangle only when the two smaller sides add up to more than the biggest.",
      "Then count how many sides are equal.",
    ],
    m: [
      "Accepting sides that only just touch, such as 1 2 3, because the test uses `>=` instead of `>`.",
    ],
    py: r`a, b, c = sorted(ints(lines[0]))
if a + b <= c:
  return "not a triangle"
if a == c:
  return "equilateral"
if a == b or b == c:
  return "isosceles"
return "scalene"`,
    go: r`v := ints(lines[0])
sort.Ints(v)
a, b, c := v[0], v[1], v[2]
if a+b <= c {
  return "not a triangle"
}
if a == c {
  return "equilateral"
}
if a == b || b == c {
  return "isosceles"
}
return "scalene"`,
    java: r`int[] v = ints(lines.get(0));
Arrays.sort(v);
int a = v[0], b = v[1], c = v[2];
if (a + b <= c) return "not a triangle";
if (a == c) return "equilateral";
if (a == b || b == c) return "isosceles";
return "scalene";`,
    cs: r`var v = Ints(lines[0]).OrderBy(x => x).ToArray();
int a = v[0], b = v[1], c = v[2];
if (a + b <= c) return "not a triangle";
if (a == c) return "equilateral";
if (a == b || b == c) return "isosceles";
return "scalene";`,
    imports: ["sort"],
  },
  {
    s: "sum-to-n",
    t: "Sum from 1 to n",
    d: "easy",
    g: ["loops", "arithmetic"],
    x: ["The input is a positive integer n (at most 10000).", "Print 1 + 2 + ... + n."],
    ex: ["5", "100"],
    hid: ["1", "10000", "37"],
    h: [
      "Keep a running total and add each number from 1 to n.",
      "A `for` loop does the counting.",
      "There is also a formula, `n * (n + 1) / 2`, if you prefer.",
    ],
    m: ["Looping to `n - 1` and leaving out n itself."],
    py: r`n = int(lines[0])
total = 0
for i in range(1, n + 1):
  total += i
return str(total)`,
    go: r`n := ints(lines[0])[0]
total := 0
for i := 1; i <= n; i++ {
  total += i
}
return strconv.Itoa(total)`,
    java: r`int n = ints(lines.get(0))[0];
int total = 0;
for (int i = 1; i <= n; i++) total += i;
return String.valueOf(total);`,
    cs: r`int n = Ints(lines[0])[0];
int total = 0;
for (int i = 1; i <= n; i++) total += i;
return total.ToString();`,
  },
  {
    s: "factorial",
    t: "Factorial",
    d: "easy",
    g: ["loops", "arithmetic"],
    x: [
      "The input is n from 0 to 12.",
      "Print n factorial: the product 1 × 2 × ... × n. By convention 0! is 1.",
    ],
    ex: ["5", "0"],
    hid: ["1", "10", "12", "7"],
    h: [
      "Start the product at 1, not 0.",
      "Multiply it by each number from 2 up to n.",
      "For n = 0 the loop never runs and the answer stays 1.",
    ],
    m: ["Starting the product at 0, so every answer is 0."],
    py: r`n = int(lines[0])
out = 1
for i in range(2, n + 1):
  out *= i
return str(out)`,
    go: r`n := ints(lines[0])[0]
out := 1
for i := 2; i <= n; i++ {
  out *= i
}
return strconv.Itoa(out)`,
    java: r`int n = ints(lines.get(0))[0];
int out = 1;
for (int i = 2; i <= n; i++) out *= i;
return String.valueOf(out);`,
    cs: r`int n = Ints(lines[0])[0];
int res = 1;
for (int i = 2; i <= n; i++) res *= i;
return res.ToString();`,
  },
  {
    s: "sum-of-digits",
    t: "Sum of digits",
    d: "easy",
    g: ["loops", "digits"],
    x: ["The input is a non-negative integer.", "Print the sum of its digits."],
    ex: ["1234", "9"],
    hid: ["0", "100000", "99999", "407"],
    h: [
      "`n % 10` is the last digit.",
      "`n / 10` (whole-number division) drops the last digit.",
      "Repeat until n becomes 0, adding each last digit.",
    ],
    m: ["Looping `while n > 1`, which skips a final digit of 1."],
    py: r`n = int(lines[0])
total = 0
while n > 0:
  total += n % 10
  n //= 10
return str(total)`,
    go: r`n := ints(lines[0])[0]
total := 0
for n > 0 {
  total += n % 10
  n /= 10
}
return strconv.Itoa(total)`,
    java: r`int n = ints(lines.get(0))[0];
int total = 0;
while (n > 0) {
  total += n % 10;
  n /= 10;
}
return String.valueOf(total);`,
    cs: r`int n = Ints(lines[0])[0];
int total = 0;
while (n > 0)
{
  total += n % 10;
  n /= 10;
}
return total.ToString();`,
  },
  {
    s: "reverse-number",
    t: "Reverse a number",
    d: "easy",
    g: ["loops", "digits"],
    x: [
      "The input is a non-negative integer (at most 999999999).",
      "Print its digits in reverse order. Leading zeros disappear: `120` becomes `21`.",
    ],
    ex: ["1234", "120"],
    hid: ["0", "5", "1000", "908070", "123456789"],
    h: [
      "Build the answer one digit at a time.",
      "Multiply the answer so far by 10 and add the last digit of n.",
      "Then drop the last digit from n and repeat.",
    ],
    m: ["Reversing it as text and keeping the leading zeros of the result."],
    py: r`n = int(lines[0])
out = 0
while n > 0:
  out = out * 10 + n % 10
  n //= 10
return str(out)`,
    go: r`n := ints(lines[0])[0]
out := 0
for n > 0 {
  out = out*10 + n%10
  n /= 10
}
return strconv.Itoa(out)`,
    java: r`int n = ints(lines.get(0))[0];
long out = 0;
while (n > 0) {
  out = out * 10 + n % 10;
  n /= 10;
}
return String.valueOf(out);`,
    cs: r`int n = Ints(lines[0])[0];
long res = 0;
while (n > 0)
{
  res = res * 10 + n % 10;
  n /= 10;
}
return res.ToString();`,
  },
  {
    s: "palindrome-number",
    t: "Palindrome number",
    d: "easy",
    g: ["loops", "digits"],
    x: [
      "The input is a non-negative integer.",
      "Print `yes` if it reads the same forwards and backwards, otherwise `no`.",
    ],
    ex: ["12321", "123"],
    hid: ["0", "7", "10", "1221", "100001"],
    h: [
      "Compare the number with its reverse.",
      "Reverse it digit by digit, as in the reverse-a-number problem.",
      "Or compare the text of the number with the text read backwards.",
    ],
    m: ["Stopping after comparing only the first and last digit."],
    py: r`s = lines[0].strip()
return "yes" if s == s[::-1] else "no"`,
    go: r`n := ints(lines[0])[0]
original, rev := n, 0
for n > 0 {
  rev = rev*10 + n%10
  n /= 10
}
if rev == original {
  return "yes"
}
return "no"`,
    java: r`int n = ints(lines.get(0))[0];
int original = n, rev = 0;
while (n > 0) {
  rev = rev * 10 + n % 10;
  n /= 10;
}
return rev == original ? "yes" : "no";`,
    cs: r`int n = Ints(lines[0])[0];
int original = n, rev = 0;
while (n > 0)
{
  rev = rev * 10 + n % 10;
  n /= 10;
}
return rev == original ? "yes" : "no";`,
  },
  {
    s: "count-digits",
    t: "How many digits",
    d: "easy",
    g: ["loops", "digits"],
    x: [
      "The input is a non-negative integer.",
      "Print how many digits it has. Zero has one digit.",
    ],
    ex: ["12345", "0"],
    hid: ["9", "10", "99999", "1000000"],
    h: [
      "Count how many times you can divide by 10 before reaching 0.",
      "Zero is the special case: it has one digit, but the loop would not run.",
      "Or take the length of the number written as text.",
    ],
    m: ["Printing 0 for the input `0`."],
    py: r`return str(len(lines[0].strip()))`,
    go: r`n := ints(lines[0])[0]
count := 1
for n >= 10 {
  n /= 10
  count++
}
return strconv.Itoa(count)`,
    java: r`int n = ints(lines.get(0))[0];
int count = 1;
while (n >= 10) {
  n /= 10;
  count++;
}
return String.valueOf(count);`,
    cs: r`int n = Ints(lines[0])[0];
int count = 1;
while (n >= 10)
{
  n /= 10;
  count++;
}
return count.ToString();`,
  },
  {
    s: "power",
    t: "Power",
    d: "easy",
    g: ["loops", "arithmetic"],
    x: [
      "The input is a base and an exponent (zero or more), as two integers. The answer is at most 1000000000.",
      "Print base raised to the exponent, using a loop rather than a ready-made power function.",
    ],
    ex: ["2 10", "5 0"],
    hid: ["3 4", "1 1000", "10 9", "-2 5", "0 3"],
    h: [
      "Start the answer at 1.",
      "Multiply it by the base, exponent times.",
      "An exponent of 0 never enters the loop, so the answer stays 1.",
    ],
    m: ["Starting the answer at the base, so `5 0` prints 5."],
    py: r`b, e = ints(lines[0])
out = 1
for _ in range(e):
  out *= b
return str(out)`,
    go: r`v := ints(lines[0])
out := 1
for i := 0; i < v[1]; i++ {
  out *= v[0]
}
return strconv.Itoa(out)`,
    java: r`int[] v = ints(lines.get(0));
long out = 1;
for (int i = 0; i < v[1]; i++) out *= v[0];
return String.valueOf(out);`,
    cs: r`var v = Ints(lines[0]);
long result = 1;
for (int i = 0; i < v[1]; i++) result *= v[0];
return result.ToString();`,
  },
  {
    s: "fibonacci-number",
    t: "Fibonacci number",
    d: "easy",
    g: ["loops", "sequences"],
    x: [
      "The input is n from 0 to 40.",
      "Print the n-th Fibonacci number, where the sequence starts 0, 1, 1, 2, 3, 5, 8 (the 0th is 0 and the 1st is 1).",
    ],
    ex: ["10", "1"],
    hid: ["0", "2", "20", "40", "7"],
    h: [
      "Each number is the sum of the two before it.",
      "Keep two variables, the previous and the current.",
      "Move them along n times: `previous, current = current, previous + current`.",
    ],
    m: ["Starting from 1 and 1, which shifts every answer by one position."],
    py: r`n = int(lines[0])
a, b = 0, 1
for _ in range(n):
  a, b = b, a + b
return str(a)`,
    go: r`n := ints(lines[0])[0]
a, b := 0, 1
for i := 0; i < n; i++ {
  a, b = b, a+b
}
return strconv.Itoa(a)`,
    java: r`int n = ints(lines.get(0))[0];
int a = 0, b = 1;
for (int i = 0; i < n; i++) {
  int next = a + b;
  a = b;
  b = next;
}
return String.valueOf(a);`,
    cs: r`int n = Ints(lines[0])[0];
int a = 0, b = 1;
for (int i = 0; i < n; i++)
{
  int next = a + b;
  a = b;
  b = next;
}
return a.ToString();`,
  },
  {
    s: "multiplication-table",
    t: "Multiplication table",
    d: "easy",
    g: ["loops", "output"],
    x: [
      "The input is an integer n.",
      "Print its table from 1 to 10, one line each, in the form `n x 1 = n`.",
    ],
    ex: ["3", "12"],
    hid: ["1", "10", "0", "-2"],
    h: [
      "Loop with `i` from 1 to 10.",
      "Each line is `n x i = ` followed by the product.",
      "Join the lines with a newline; do not add one after the last line.",
    ],
    m: ["Writing the lines with `*` instead of the letter `x`."],
    py: r`n = int(lines[0])
return "\n".join(f"{n} x {i} = {n * i}" for i in range(1, 11))`,
    go: r`n := ints(lines[0])[0]
var out []string
for i := 1; i <= 10; i++ {
  out = append(out, fmt.Sprintf("%d x %d = %d", n, i, n*i))
}
return strings.Join(out, "\n")`,
    java: r`int n = ints(lines.get(0))[0];
List<String> out = new ArrayList<>();
for (int i = 1; i <= 10; i++) out.add(n + " x " + i + " = " + (n * i));
return String.join("\n", out);`,
    cs: r`int n = Ints(lines[0])[0];
var res = new List<string>();
for (int i = 1; i <= 10; i++) res.Add($"{n} x {i} = {n * i}");
return string.Join("\n", res);`,
  },
  {
    s: "count-divisors",
    t: "Count the divisors",
    d: "easy",
    g: ["loops", "number-theory"],
    x: [
      "The input is a positive integer (at most 10000).",
      "Print how many numbers divide it exactly, including 1 and itself.",
    ],
    ex: ["12", "7"],
    hid: ["1", "36", "10000", "97", "100"],
    h: [
      "Try every number from 1 to n.",
      "A number d is a divisor when `n % d == 0`.",
      "Count them; 36 has nine because 6 is only counted once.",
    ],
    m: ["Counting only up to n / 2, which misses n itself."],
    py: r`n = int(lines[0])
return str(sum(1 for d in range(1, n + 1) if n % d == 0))`,
    go: r`n := ints(lines[0])[0]
count := 0
for d := 1; d <= n; d++ {
  if n%d == 0 {
    count++
  }
}
return strconv.Itoa(count)`,
    java: r`int n = ints(lines.get(0))[0];
int count = 0;
for (int d = 1; d <= n; d++) if (n % d == 0) count++;
return String.valueOf(count);`,
    cs: r`int n = Ints(lines[0])[0];
int count = 0;
for (int d = 1; d <= n; d++) if (n % d == 0) count++;
return count.ToString();`,
  },
  {
    s: "is-prime",
    t: "Prime or not",
    d: "easy",
    g: ["loops", "number-theory"],
    x: [
      "The input is a positive integer (at most 1000000).",
      "Print `prime` or `not prime`. Remember that 1 is not prime.",
    ],
    ex: ["13", "15"],
    hid: ["1", "2", "97", "100", "999983", "1000000"],
    h: [
      "A prime has exactly two divisors: 1 and itself.",
      "Try divisors from 2 while `d * d <= n`; you do not need to go further.",
      "Handle 1 (and 0) before the loop.",
    ],
    m: ["Calling 1 prime because no divisor from 2 upwards divides it."],
    py: r`n = int(lines[0])
if n < 2:
  return "not prime"
d = 2
while d * d <= n:
  if n % d == 0:
    return "not prime"
  d += 1
return "prime"`,
    go: r`n := ints(lines[0])[0]
if n < 2 {
  return "not prime"
}
for d := 2; d*d <= n; d++ {
  if n%d == 0 {
    return "not prime"
  }
}
return "prime"`,
    java: r`int n = ints(lines.get(0))[0];
if (n < 2) return "not prime";
for (long d = 2; d * d <= n; d++) if (n % d == 0) return "not prime";
return "prime";`,
    cs: r`int n = Ints(lines[0])[0];
if (n < 2) return "not prime";
for (long d = 2; d * d <= n; d++) if (n % d == 0) return "not prime";
return "prime";`,
  },
  {
    s: "primes-up-to",
    t: "Primes up to n",
    d: "medium",
    g: ["loops", "number-theory"],
    x: [
      "The input is n, at least 2 and at most 2000.",
      "Print all primes from 2 to n, in order, separated by spaces.",
    ],
    ex: ["10", "2"],
    hid: ["30", "100", "3", "2000"],
    h: [
      "Check each number from 2 to n with a trial-division test.",
      "A number is prime when no `d` with `d * d <= x` divides it.",
      "Collect the primes in a list and join them with spaces.",
    ],
    m: ["Including 1 in the list of primes."],
    py: r`n = int(lines[0])
out = []
for x in range(2, n + 1):
  if all(x % d for d in range(2, int(x ** 0.5) + 1)):
    out.append(str(x))
return " ".join(out)`,
    go: r`n := ints(lines[0])[0]
var out []string
for x := 2; x <= n; x++ {
  prime := true
  for d := 2; d*d <= x; d++ {
    if x%d == 0 {
      prime = false
      break
    }
  }
  if prime {
    out = append(out, strconv.Itoa(x))
  }
}
return strings.Join(out, " ")`,
    java: r`int n = ints(lines.get(0))[0];
List<String> out = new ArrayList<>();
for (int x = 2; x <= n; x++) {
  boolean prime = true;
  for (int d = 2; d * d <= x; d++) {
    if (x % d == 0) { prime = false; break; }
  }
  if (prime) out.add(String.valueOf(x));
}
return String.join(" ", out);`,
    cs: r`int n = Ints(lines[0])[0];
var res = new List<string>();
for (int x = 2; x <= n; x++)
{
  bool prime = true;
  for (int d = 2; d * d <= x; d++)
  {
    if (x % d == 0) { prime = false; break; }
  }
  if (prime) res.Add(x.ToString());
}
return string.Join(" ", res);`,
  },
  {
    s: "gcd-and-lcm",
    t: "GCD and LCM",
    d: "medium",
    g: ["loops", "number-theory"],
    x: [
      "The input is two positive integers (each at most 1000).",
      "Print their greatest common divisor and their least common multiple, separated by a space.",
    ],
    ex: ["12 18", "7 5"],
    hid: ["1 1", "100 75", "1000 999", "36 36", "8 32"],
    h: [
      "Euclid's method: while `b` is not 0, replace `(a, b)` with `(b, a % b)`.",
      "When it stops, `a` is the GCD.",
      "The LCM is `a * b / gcd`.",
    ],
    m: ["Printing the LCM as `a * b`, which is only right when the numbers share nothing."],
    py: r`a, b = ints(lines[0])
x, y = a, b
while y:
  x, y = y, x % y
return f"{x} {a * b // x}"`,
    go: r`v := ints(lines[0])
a, b := v[0], v[1]
x, y := a, b
for y != 0 {
  x, y = y, x%y
}
return fmt.Sprintf("%d %d", x, a*b/x)`,
    java: r`int[] v = ints(lines.get(0));
int a = v[0], b = v[1], x = a, y = b;
while (y != 0) {
  int t = x % y;
  x = y;
  y = t;
}
return x + " " + (a * b / x);`,
    cs: r`var v = Ints(lines[0]);
int a = v[0], b = v[1], x = a, y = b;
while (y != 0)
{
  int t = x % y;
  x = y;
  y = t;
}
return $"{x} {a * b / x}";`,
  },
  {
    s: "armstrong-number",
    t: "Armstrong number",
    d: "medium",
    g: ["loops", "digits"],
    x: [
      "The input is a positive integer (at most 99999).",
      "An Armstrong number equals the sum of its digits, each raised to the power of the number of digits. For example 153 = 1³ + 5³ + 3³.",
      "Print `yes` or `no`.",
    ],
    ex: ["153", "154"],
    hid: ["1", "9", "10", "370", "9474", "9475", "54748"],
    h: [
      "First count the digits; that is the power.",
      "Take each digit with `% 10` and add its power to a total.",
      "Compare the total with the original number.",
    ],
    m: ["Always cubing the digits, which only suits three-digit numbers."],
    py: r`s = lines[0].strip()
return "yes" if sum(int(c) ** len(s) for c in s) == int(s) else "no"`,
    go: r`n := ints(lines[0])[0]
k := len(strconv.Itoa(n))
total := 0
for m := n; m > 0; m /= 10 {
  p := 1
  for i := 0; i < k; i++ {
    p *= m % 10
  }
  total += p
}
if total == n {
  return "yes"
}
return "no"`,
    java: r`int n = ints(lines.get(0))[0];
int k = String.valueOf(n).length();
int total = 0;
for (int m = n; m > 0; m /= 10) {
  int p = 1;
  for (int i = 0; i < k; i++) p *= m % 10;
  total += p;
}
return total == n ? "yes" : "no";`,
    cs: r`int n = Ints(lines[0])[0];
int k = n.ToString().Length;
int total = 0;
for (int m = n; m > 0; m /= 10)
{
  int p = 1;
  for (int i = 0; i < k; i++) p *= m % 10;
  total += p;
}
return total == n ? "yes" : "no";`,
  },
  {
    s: "collatz-steps",
    t: "Collatz steps",
    d: "medium",
    g: ["loops", "sequences"],
    x: [
      "The input is a positive integer n (at most 10000).",
      "Repeat: if n is even, halve it; if odd, multiply by 3 and add 1. Print how many steps it takes to reach 1.",
    ],
    ex: ["6", "1"],
    hid: ["27", "7", "9999", "16", "3"],
    h: [
      "Use a `while n != 1` loop and a step counter.",
      "Inside, branch on whether n is even.",
      "Use a larger number type in Java and C#: the sequence can climb past 2 billion for other inputs.",
    ],
    m: ["Counting the starting number as a step, so every answer is one too big."],
    py: r`n = int(lines[0])
steps = 0
while n != 1:
  n = n // 2 if n % 2 == 0 else 3 * n + 1
  steps += 1
return str(steps)`,
    go: r`n := ints(lines[0])[0]
steps := 0
for n != 1 {
  if n%2 == 0 {
    n /= 2
  } else {
    n = 3*n + 1
  }
  steps++
}
return strconv.Itoa(steps)`,
    java: r`long n = ints(lines.get(0))[0];
int steps = 0;
while (n != 1) {
  n = n % 2 == 0 ? n / 2 : 3 * n + 1;
  steps++;
}
return String.valueOf(steps);`,
    cs: r`long n = Ints(lines[0])[0];
int steps = 0;
while (n != 1)
{
  n = n % 2 == 0 ? n / 2 : 3 * n + 1;
  steps++;
}
return steps.ToString();`,
  },
];
