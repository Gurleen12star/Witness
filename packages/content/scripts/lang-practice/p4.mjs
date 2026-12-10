import { r } from "./kit.mjs";

// Section 4: math and grids (15) and classic problems (15)
export const P4 = [
  {
    s: "count-primes",
    t: "Count the primes",
    d: "medium",
    g: ["math", "number-theory"],
    x: [
      "The input is n, at most 100000.",
      "Print how many prime numbers are at most n. Use the sieve of Eratosthenes so it stays fast.",
    ],
    ex: ["10", "2"],
    hid: ["1", "100", "1000", "100000", "30"],
    h: [
      "Make a list of flags, one per number up to n, all starting as 'prime'.",
      "For each number still marked prime, mark its multiples (starting at its square) as not prime.",
      "Count the flags that are still set, skipping 0 and 1.",
    ],
    m: [
      "Testing every number by trial division up to n, which is far too slow for 100000 in some languages.",
    ],
    py: r`n = int(lines[0])
if n < 2:
  return "0"
sieve = [True] * (n + 1)
sieve[0] = sieve[1] = False
i = 2
while i * i <= n:
  if sieve[i]:
    for j in range(i * i, n + 1, i):
      sieve[j] = False
  i += 1
return str(sum(sieve))`,
    go: r`n := ints(lines[0])[0]
sieve := make([]bool, n+2)
for i := 2; i <= n; i++ {
  sieve[i] = true
}
for i := 2; i*i <= n; i++ {
  if sieve[i] {
    for j := i * i; j <= n; j += i {
      sieve[j] = false
    }
  }
}
count := 0
for _, p := range sieve {
  if p {
    count++
  }
}
return strconv.Itoa(count)`,
    java: r`int n = ints(lines.get(0))[0];
boolean[] sieve = new boolean[n + 2];
for (int i = 2; i <= n; i++) sieve[i] = true;
for (int i = 2; (long) i * i <= n; i++)
  if (sieve[i]) for (int j = i * i; j <= n; j += i) sieve[j] = false;
int count = 0;
for (boolean p : sieve) if (p) count++;
return String.valueOf(count);`,
    cs: r`int n = Ints(lines[0])[0];
var sieve = new bool[n + 2];
for (int i = 2; i <= n; i++) sieve[i] = true;
for (int i = 2; (long)i * i <= n; i++)
  if (sieve[i]) for (int j = i * i; j <= n; j += i) sieve[j] = false;
return sieve.Count(p => p).ToString();`,
  },
  {
    s: "prime-factors",
    t: "Prime factors",
    d: "medium",
    g: ["math", "number-theory"],
    x: [
      "The input is an integer n, at least 2 and at most 1000000.",
      "Print its prime factors in increasing order, with repeats, separated by spaces: `12` gives `2 2 3`.",
    ],
    ex: ["12", "97"],
    hid: ["2", "100", "999983", "1000000", "360", "65536"],
    h: [
      "Try dividing by 2, then 3, then 4, and so on.",
      "While the current number divides n, record it and divide n by it.",
      "Stop when the divisor squared exceeds n; whatever is left above 1 is itself a prime factor.",
    ],
    m: ["Printing each prime factor only once, so `12` gives `2 3` instead of `2 2 3`."],
    py: r`n = int(lines[0])
out = []
d = 2
while d * d <= n:
  while n % d == 0:
    out.append(str(d))
    n //= d
  d += 1
if n > 1:
  out.append(str(n))
return " ".join(out)`,
    go: r`n := ints(lines[0])[0]
var parts []string
for d := 2; d*d <= n; d++ {
  for n%d == 0 {
    parts = append(parts, strconv.Itoa(d))
    n /= d
  }
}
if n > 1 {
  parts = append(parts, strconv.Itoa(n))
}
return strings.Join(parts, " ")`,
    java: r`int n = ints(lines.get(0))[0];
List<String> parts = new ArrayList<>();
for (int d = 2; (long) d * d <= n; d++) {
  while (n % d == 0) {
    parts.add(String.valueOf(d));
    n /= d;
  }
}
if (n > 1) parts.add(String.valueOf(n));
return String.join(" ", parts);`,
    cs: r`int n = Ints(lines[0])[0];
var parts = new List<string>();
for (int d = 2; (long)d * d <= n; d++)
{
  while (n % d == 0)
  {
    parts.Add(d.ToString());
    n /= d;
  }
}
if (n > 1) parts.Add(n.ToString());
return string.Join(" ", parts);`,
  },
  {
    s: "to-binary",
    t: "Write in binary",
    d: "easy",
    g: ["math", "bits"],
    x: [
      "The input is a non-negative integer.",
      "Print it in binary, using only 0 and 1 and no leading zeros.",
    ],
    ex: ["10", "0"],
    hid: ["1", "255", "256", "1000000", "7"],
    h: [
      "Divide by 2 again and again; each remainder is a binary digit.",
      "The remainders come out from the lowest digit to the highest, so reverse them at the end.",
      "Zero is a special case: its binary form is `0`.",
    ],
    m: ["Printing the remainders in the order they come out, which gives the number backwards."],
    py: r`n = int(lines[0])
if n == 0:
  return "0"
bits = []
while n > 0:
  bits.append(str(n % 2))
  n //= 2
return "".join(reversed(bits))`,
    go: r`n := ints(lines[0])[0]
if n == 0 {
  return "0"
}
bits := ""
for n > 0 {
  bits = strconv.Itoa(n%2) + bits
  n /= 2
}
return bits`,
    java: r`int n = ints(lines.get(0))[0];
if (n == 0) return "0";
StringBuilder bits = new StringBuilder();
while (n > 0) {
  bits.append(n % 2);
  n /= 2;
}
return bits.reverse().toString();`,
    cs: r`int n = Ints(lines[0])[0];
if (n == 0) return "0";
var bits = new StringBuilder();
while (n > 0)
{
  bits.Insert(0, n % 2);
  n /= 2;
}
return bits.ToString();`,
  },
  {
    s: "from-binary",
    t: "Read a binary number",
    d: "easy",
    g: ["math", "bits"],
    x: [
      "The input is a string of 0s and 1s, at most 30 characters.",
      "Print the number it stands for in ordinary decimal.",
    ],
    ex: ["1010", "1"],
    hid: ["0", "11111111", "100000000", "101", "111111111111111111111111111111"],
    h: [
      "Read the digits from left to right, keeping a running value.",
      "For each digit, double the value and add the digit.",
      "Do the doubling before adding, so the first digit ends up the biggest.",
    ],
    m: ["Adding the digits up, which counts the ones instead of reading place values."],
    py: r`value = 0
for c in lines[0].strip():
  value = value * 2 + int(c)
return str(value)`,
    go: r`value := 0
for _, c := range lines[0] {
  value = value*2 + int(c-'0')
}
return strconv.Itoa(value)`,
    java: r`int value = 0;
for (char c : lines.get(0).trim().toCharArray()) value = value * 2 + (c - '0');
return String.valueOf(value);`,
    cs: r`int value = 0;
foreach (var c in lines[0].Trim()) value = value * 2 + (c - '0');
return value.ToString();`,
  },
  {
    s: "count-set-bits",
    t: "Count the 1 bits",
    d: "easy",
    g: ["math", "bits"],
    x: [
      "The input is a non-negative integer.",
      "Print how many 1s there are when it is written in binary.",
    ],
    ex: ["13", "0"],
    hid: ["1", "255", "1023", "1000000", "7"],
    h: [
      "The last bit of a number is `n % 2`.",
      "Add it to a counter, then halve the number.",
      "Repeat until the number reaches 0.",
    ],
    m: ["Counting the digits of the binary text, 1s and 0s together."],
    py: r`n = int(lines[0])
count = 0
while n > 0:
  count += n % 2
  n //= 2
return str(count)`,
    go: r`n := ints(lines[0])[0]
count := 0
for n > 0 {
  count += n % 2
  n /= 2
}
return strconv.Itoa(count)`,
    java: r`int n = ints(lines.get(0))[0];
int count = 0;
while (n > 0) {
  count += n % 2;
  n /= 2;
}
return String.valueOf(count);`,
    cs: r`int n = Ints(lines[0])[0];
int count = 0;
while (n > 0)
{
  count += n % 2;
  n /= 2;
}
return count.ToString();`,
  },
  {
    s: "power-of-two",
    t: "Is it a power of two",
    d: "easy",
    g: ["math", "bits"],
    x: [
      "The input is a positive integer.",
      "Print `yes` if it is a power of two (1, 2, 4, 8, ...), otherwise `no`.",
    ],
    ex: ["64", "12"],
    hid: ["1", "2", "3", "1024", "1000000", "1073741824"],
    h: [
      "Keep halving while the number is even.",
      "A power of two ends at exactly 1.",
      "Any other number gets stuck at an odd number bigger than 1.",
    ],
    m: ["Accepting 0 or treating 1 as not a power of two (1 is 2 to the power 0)."],
    py: r`n = int(lines[0])
while n % 2 == 0:
  n //= 2
return "yes" if n == 1 else "no"`,
    go: r`n := ints(lines[0])[0]
for n%2 == 0 {
  n /= 2
}
if n == 1 {
  return "yes"
}
return "no"`,
    java: r`int n = ints(lines.get(0))[0];
while (n % 2 == 0) n /= 2;
return n == 1 ? "yes" : "no";`,
    cs: r`int n = Ints(lines[0])[0];
while (n % 2 == 0) n /= 2;
return n == 1 ? "yes" : "no";`,
  },
  {
    s: "sum-of-multiples",
    t: "Multiples of 3 or 5",
    d: "easy",
    g: ["math", "loops"],
    x: [
      "The input is n, at most 20000.",
      "Print the sum of all numbers below n that divide by 3 or by 5 (a number that divides by both is counted once).",
    ],
    ex: ["10", "1"],
    hid: ["4", "16", "1000", "20000"],
    h: [
      "Loop over every number from 1 up to n - 1.",
      "Add it when `x % 3 == 0` or `x % 5 == 0`.",
      "Using `or` means 15 is added once, not twice.",
    ],
    m: ["Adding the multiples of 3 and of 5 separately, which counts multiples of 15 twice."],
    py: r`n = int(lines[0])
return str(sum(x for x in range(1, n) if x % 3 == 0 or x % 5 == 0))`,
    go: r`n := ints(lines[0])[0]
total := 0
for x := 1; x < n; x++ {
  if x%3 == 0 || x%5 == 0 {
    total += x
  }
}
return strconv.Itoa(total)`,
    java: r`int n = ints(lines.get(0))[0];
int total = 0;
for (int x = 1; x < n; x++) if (x % 3 == 0 || x % 5 == 0) total += x;
return String.valueOf(total);`,
    cs: r`int n = Ints(lines[0])[0];
int total = 0;
for (int x = 1; x < n; x++) if (x % 3 == 0 || x % 5 == 0) total += x;
return total.ToString();`,
  },
  {
    s: "pascal-row",
    t: "Pascal's triangle row",
    d: "medium",
    g: ["math", "sequences"],
    x: [
      "The input is a row number r from 0 to 20.",
      "Print row r of Pascal's triangle, separated by spaces. Row 0 is `1`, row 1 is `1 1`, row 2 is `1 2 1`. Each number is the sum of the two above it.",
    ],
    ex: ["4", "0"],
    hid: ["1", "2", "10", "20", "5"],
    h: [
      "Start from row 0, which is just `[1]`.",
      "Build the next row: it begins and ends with 1.",
      "Each middle entry is the sum of two neighbouring entries of the previous row.",
    ],
    m: ["Starting the count from row 1, so every answer is one row too early."],
    py: r`row = [1]
for _ in range(int(lines[0])):
  row = [1] + [row[i] + row[i + 1] for i in range(len(row) - 1)] + [1]
return " ".join(map(str, row))`,
    go: r`r := ints(lines[0])[0]
row := []int{1}
for step := 0; step < r; step++ {
  next := []int{1}
  for i := 0; i+1 < len(row); i++ {
    next = append(next, row[i]+row[i+1])
  }
  row = append(next, 1)
}
var parts []string
for _, x := range row {
  parts = append(parts, strconv.Itoa(x))
}
return strings.Join(parts, " ")`,
    java: r`int r = ints(lines.get(0))[0];
int[] row = {1};
for (int step = 0; step < r; step++) {
  int[] next = new int[row.length + 1];
  next[0] = 1;
  next[row.length] = 1;
  for (int i = 0; i + 1 < row.length; i++) next[i + 1] = row[i] + row[i + 1];
  row = next;
}
return Arrays.stream(row).mapToObj(String::valueOf).collect(Collectors.joining(" "));`,
    cs: r`int r = Ints(lines[0])[0];
var row = new int[] { 1 };
for (int step = 0; step < r; step++)
{
  var next = new int[row.Length + 1];
  next[0] = 1;
  next[row.Length] = 1;
  for (int i = 0; i + 1 < row.Length; i++) next[i + 1] = row[i] + row[i + 1];
  row = next;
}
return string.Join(" ", row);`,
  },
  {
    s: "diagonal-sums",
    t: "Diagonal sums",
    d: "easy",
    g: ["math", "grids"],
    x: [
      "The first line is n. The next n lines each hold n integers: a square grid.",
      "Print the sum of the main diagonal (top left to bottom right) and the sum of the other diagonal (top right to bottom left), separated by a space.",
    ],
    ex: ["3\n1 2 3\n4 5 6\n7 8 9", "1\n5"],
    hid: [
      "2\n1 2\n3 4",
      "3\n1 1 1\n1 1 1\n1 1 1",
      "4\n1 0 0 2\n0 3 4 0\n0 5 6 0\n7 0 0 8",
      "2\n-1 -2\n-3 -4",
    ],
    h: [
      "Read the rows into a list of lists.",
      "The main diagonal is the cells `grid[i][i]`.",
      "The other diagonal is the cells `grid[i][n - 1 - i]`.",
    ],
    m: ["Using the same cell formula for both diagonals."],
    py: r`n = int(lines[0])
grid = [ints(line) for line in lines[1:n + 1]]
main = sum(grid[i][i] for i in range(n))
other = sum(grid[i][n - 1 - i] for i in range(n))
return f"{main} {other}"`,
    go: r`n := ints(lines[0])[0]
main, other := 0, 0
for i := 0; i < n; i++ {
  row := ints(lines[1+i])
  main += row[i]
  other += row[n-1-i]
}
return fmt.Sprintf("%d %d", main, other)`,
    java: r`int n = ints(lines.get(0))[0];
int main = 0, other = 0;
for (int i = 0; i < n; i++) {
  int[] row = ints(lines.get(1 + i));
  main += row[i];
  other += row[n - 1 - i];
}
return main + " " + other;`,
    cs: r`int n = Ints(lines[0])[0];
int main = 0, other = 0;
for (int i = 0; i < n; i++)
{
  var row = Ints(lines[1 + i]);
  main += row[i];
  other += row[n - 1 - i];
}
return $"{main} {other}";`,
  },
  {
    s: "transpose-grid",
    t: "Transpose a grid",
    d: "easy",
    g: ["math", "grids"],
    x: [
      "The first line holds n and m. The next n lines each hold m integers.",
      "Print the transposed grid: m lines of n integers, where the first line is the first column, and so on.",
    ],
    ex: ["2 3\n1 2 3\n4 5 6", "1 1\n7"],
    hid: ["3 1\n1\n2\n3", "1 4\n1 2 3 4", "3 3\n1 2 3\n4 5 6\n7 8 9", "2 2\n0 -1\n-2 0"],
    h: [
      "Read the grid into rows.",
      "For each column index `j` from 0 to m - 1, collect `grid[i][j]` for every row `i`.",
      "Print each collected column as a line.",
    ],
    m: ["Printing the rows again, in a different order, instead of swapping rows and columns."],
    py: r`n, m = ints(lines[0])
grid = [ints(line) for line in lines[1:n + 1]]
return "\n".join(" ".join(str(grid[i][j]) for i in range(n)) for j in range(m))`,
    go: r`h := ints(lines[0])
n, m := h[0], h[1]
grid := make([][]int, n)
for i := 0; i < n; i++ {
  grid[i] = ints(lines[1+i])
}
var out []string
for j := 0; j < m; j++ {
  var parts []string
  for i := 0; i < n; i++ {
    parts = append(parts, strconv.Itoa(grid[i][j]))
  }
  out = append(out, strings.Join(parts, " "))
}
return strings.Join(out, "\n")`,
    java: r`int[] h = ints(lines.get(0));
int n = h[0], m = h[1];
int[][] grid = new int[n][];
for (int i = 0; i < n; i++) grid[i] = ints(lines.get(1 + i));
List<String> out = new ArrayList<>();
for (int j = 0; j < m; j++) {
  List<String> parts = new ArrayList<>();
  for (int i = 0; i < n; i++) parts.add(String.valueOf(grid[i][j]));
  out.add(String.join(" ", parts));
}
return String.join("\n", out);`,
    cs: r`var h = Ints(lines[0]);
int n = h[0], m = h[1];
var grid = Enumerable.Range(0, n).Select(i => Ints(lines[1 + i])).ToArray();
var rows = new List<string>();
for (int j = 0; j < m; j++) rows.Add(string.Join(" ", Enumerable.Range(0, n).Select(i => grid[i][j])));
return string.Join("\n", rows);`,
  },
  {
    s: "spiral-order",
    t: "Spiral order",
    d: "hard",
    g: ["math", "grids"],
    x: [
      "The first line holds n and m. The next n lines each hold m integers.",
      "Print the numbers in clockwise spiral order, starting at the top left and winding inwards, on one line separated by spaces.",
    ],
    ex: ["3 3\n1 2 3\n4 5 6\n7 8 9", "1 3\n1 2 3"],
    hid: [
      "1 1\n5",
      "2 2\n1 2\n3 4",
      "3 4\n1 2 3 4\n5 6 7 8\n9 10 11 12",
      "4 1\n1\n2\n3\n4",
      "4 3\n1 2 3\n4 5 6\n7 8 9\n10 11 12",
    ],
    h: [
      "Keep four borders: top, bottom, left and right.",
      "Walk along the top row, down the right column, back along the bottom row and up the left column, shrinking the matching border after each.",
      "Check that rows and columns remain before the bottom and left walks, so a single row or column is not read twice.",
    ],
    m: ["Reading a single remaining row or column twice at the centre."],
    py: r`n, m = ints(lines[0])
grid = [ints(line) for line in lines[1:n + 1]]
top, bottom, left, right = 0, n - 1, 0, m - 1
out = []
while top <= bottom and left <= right:
  for j in range(left, right + 1):
    out.append(grid[top][j])
  top += 1
  for i in range(top, bottom + 1):
    out.append(grid[i][right])
  right -= 1
  if top <= bottom:
    for j in range(right, left - 1, -1):
      out.append(grid[bottom][j])
    bottom -= 1
  if left <= right:
    for i in range(bottom, top - 1, -1):
      out.append(grid[i][left])
    left += 1
return " ".join(map(str, out))`,
    go: r`h := ints(lines[0])
n, m := h[0], h[1]
grid := make([][]int, n)
for i := 0; i < n; i++ {
  grid[i] = ints(lines[1+i])
}
top, bottom, left, right := 0, n-1, 0, m-1
var out []string
add := func(x int) { out = append(out, strconv.Itoa(x)) }
for top <= bottom && left <= right {
  for j := left; j <= right; j++ {
    add(grid[top][j])
  }
  top++
  for i := top; i <= bottom; i++ {
    add(grid[i][right])
  }
  right--
  if top <= bottom {
    for j := right; j >= left; j-- {
      add(grid[bottom][j])
    }
    bottom--
  }
  if left <= right {
    for i := bottom; i >= top; i-- {
      add(grid[i][left])
    }
    left++
  }
}
return strings.Join(out, " ")`,
    java: r`int[] h = ints(lines.get(0));
int n = h[0], m = h[1];
int[][] grid = new int[n][];
for (int i = 0; i < n; i++) grid[i] = ints(lines.get(1 + i));
int top = 0, bottom = n - 1, left = 0, right = m - 1;
List<String> out = new ArrayList<>();
while (top <= bottom && left <= right) {
  for (int j = left; j <= right; j++) out.add(String.valueOf(grid[top][j]));
  top++;
  for (int i = top; i <= bottom; i++) out.add(String.valueOf(grid[i][right]));
  right--;
  if (top <= bottom) {
    for (int j = right; j >= left; j--) out.add(String.valueOf(grid[bottom][j]));
    bottom--;
  }
  if (left <= right) {
    for (int i = bottom; i >= top; i--) out.add(String.valueOf(grid[i][left]));
    left++;
  }
}
return String.join(" ", out);`,
    cs: r`var h = Ints(lines[0]);
int n = h[0], m = h[1];
var grid = Enumerable.Range(0, n).Select(i => Ints(lines[1 + i])).ToArray();
int top = 0, bottom = n - 1, left = 0, right = m - 1;
var res = new List<int>();
while (top <= bottom && left <= right)
{
  for (int j = left; j <= right; j++) res.Add(grid[top][j]);
  top++;
  for (int i = top; i <= bottom; i++) res.Add(grid[i][right]);
  right--;
  if (top <= bottom)
  {
    for (int j = right; j >= left; j--) res.Add(grid[bottom][j]);
    bottom--;
  }
  if (left <= right)
  {
    for (int i = bottom; i >= top; i--) res.Add(grid[i][left]);
    left++;
  }
}
return string.Join(" ", res);`,
  },
  {
    s: "rotate-grid",
    t: "Rotate a square grid",
    d: "medium",
    g: ["math", "grids"],
    x: [
      "The first line is n. The next n lines each hold n integers.",
      "Rotate the grid a quarter turn clockwise and print it in the same layout.",
    ],
    ex: ["3\n1 2 3\n4 5 6\n7 8 9", "1\n4"],
    hid: ["2\n1 2\n3 4", "2\n0 0\n0 1", "4\n1 2 3 4\n5 6 7 8\n9 10 11 12\n13 14 15 16"],
    h: [
      "After the turn, the first row is the old first column read from bottom to top.",
      "In general, `new[i][j] = old[n - 1 - j][i]`.",
      "Build each new row with that formula.",
    ],
    m: ["Rotating anticlockwise, which gives the mirror-image answer."],
    py: r`n = int(lines[0])
grid = [ints(line) for line in lines[1:n + 1]]
return "\n".join(" ".join(str(grid[n - 1 - j][i]) for j in range(n)) for i in range(n))`,
    go: r`n := ints(lines[0])[0]
grid := make([][]int, n)
for i := 0; i < n; i++ {
  grid[i] = ints(lines[1+i])
}
var out []string
for i := 0; i < n; i++ {
  var parts []string
  for j := 0; j < n; j++ {
    parts = append(parts, strconv.Itoa(grid[n-1-j][i]))
  }
  out = append(out, strings.Join(parts, " "))
}
return strings.Join(out, "\n")`,
    java: r`int n = ints(lines.get(0))[0];
int[][] grid = new int[n][];
for (int i = 0; i < n; i++) grid[i] = ints(lines.get(1 + i));
List<String> out = new ArrayList<>();
for (int i = 0; i < n; i++) {
  List<String> parts = new ArrayList<>();
  for (int j = 0; j < n; j++) parts.add(String.valueOf(grid[n - 1 - j][i]));
  out.add(String.join(" ", parts));
}
return String.join("\n", out);`,
    cs: r`int n = Ints(lines[0])[0];
var grid = Enumerable.Range(0, n).Select(i => Ints(lines[1 + i])).ToArray();
var rows = new List<string>();
for (int i = 0; i < n; i++) rows.Add(string.Join(" ", Enumerable.Range(0, n).Select(j => grid[n - 1 - j][i])));
return string.Join("\n", rows);`,
  },
  {
    s: "digital-root",
    t: "Digital root",
    d: "easy",
    g: ["math", "digits"],
    x: [
      "The input is a non-negative integer.",
      "Add up its digits. If the result has more than one digit, add up its digits again, and repeat until a single digit is left. Print that digit.",
    ],
    ex: ["9875", "5"],
    hid: ["0", "99", "999999999", "1000000", "38"],
    h: [
      "Write a loop that keeps going while the number is 10 or more.",
      "Inside it, replace the number by the sum of its digits.",
      "When the loop ends, the number is one digit.",
    ],
    m: ["Adding the digits only once."],
    py: r`n = int(lines[0])
while n >= 10:
  total = 0
  while n > 0:
    total += n % 10
    n //= 10
  n = total
return str(n)`,
    go: r`n := ints(lines[0])[0]
for n >= 10 {
  total := 0
  for n > 0 {
    total += n % 10
    n /= 10
  }
  n = total
}
return strconv.Itoa(n)`,
    java: r`int n = ints(lines.get(0))[0];
while (n >= 10) {
  int total = 0;
  while (n > 0) {
    total += n % 10;
    n /= 10;
  }
  n = total;
}
return String.valueOf(n);`,
    cs: r`int n = Ints(lines[0])[0];
while (n >= 10)
{
  int total = 0;
  while (n > 0)
  {
    total += n % 10;
    n /= 10;
  }
  n = total;
}
return n.ToString();`,
  },
  {
    s: "nth-prime",
    t: "The n-th prime",
    d: "medium",
    g: ["math", "number-theory"],
    x: [
      "The input is n, at most 1000.",
      "Print the n-th prime number: the 1st is 2, the 2nd is 3, the 3rd is 5.",
    ],
    ex: ["1", "10"],
    hid: ["2", "25", "100", "500", "1000"],
    h: [
      "Test numbers one at a time starting from 2.",
      "Each time you meet a prime, count it.",
      "When the count reaches n, that number is the answer.",
    ],
    m: ["Counting from 0, so the answer is one prime too early."],
    py: r`n = int(lines[0])
count = 0
x = 1
while count < n:
  x += 1
  if all(x % d for d in range(2, int(x ** 0.5) + 1)):
    count += 1
return str(x)`,
    go: r`n := ints(lines[0])[0]
count, x := 0, 1
for count < n {
  x++
  prime := true
  for d := 2; d*d <= x; d++ {
    if x%d == 0 {
      prime = false
      break
    }
  }
  if prime {
    count++
  }
}
return strconv.Itoa(x)`,
    java: r`int n = ints(lines.get(0))[0];
int count = 0, x = 1;
while (count < n) {
  x++;
  boolean prime = true;
  for (int d = 2; d * d <= x; d++) {
    if (x % d == 0) { prime = false; break; }
  }
  if (prime) count++;
}
return String.valueOf(x);`,
    cs: r`int n = Ints(lines[0])[0];
int count = 0, x = 1;
while (count < n)
{
  x++;
  bool prime = true;
  for (int d = 2; d * d <= x; d++)
  {
    if (x % d == 0) { prime = false; break; }
  }
  if (prime) count++;
}
return x.ToString();`,
  },
  {
    s: "fewest-coins",
    t: "Fewest coins",
    d: "hard",
    g: ["math", "dynamic"],
    x: [
      "The first line is an amount (at most 1000). The second line holds the coin values, which can each be used any number of times.",
      "Print the smallest number of coins that add up to the amount, or `-1` if it cannot be done.",
    ],
    ex: ["11\n1 2 5", "3\n2"],
    hid: ["0\n1 2", "6\n1 3 4", "30\n25 10 1", "7\n5 3", "999\n7 11 13", "1\n2 3"],
    h: [
      "Let `best[a]` be the fewest coins for amount `a`. `best[0]` is 0.",
      "For each amount, try every coin: `best[a] = min(best[a - coin] + 1)`.",
      "Amounts that cannot be made stay at 'infinity'; print -1 for them.",
    ],
    m: [
      "Always taking the biggest coin first, which fails for amounts like 6 with coins 1, 3 and 4.",
    ],
    py: r`amount = int(lines[0])
coins = ints(lines[1])
INF = 10 ** 9
best = [0] + [INF] * amount
for a in range(1, amount + 1):
  for c in coins:
    if c <= a and best[a - c] + 1 < best[a]:
      best[a] = best[a - c] + 1
return str(best[amount] if best[amount] < INF else -1)`,
    go: r`amount := ints(lines[0])[0]
coins := ints(lines[1])
const inf = 1 << 30
best := make([]int, amount+1)
for a := 1; a <= amount; a++ {
  best[a] = inf
  for _, c := range coins {
    if c <= a && best[a-c]+1 < best[a] {
      best[a] = best[a-c] + 1
    }
  }
}
if best[amount] >= inf {
  return "-1"
}
return strconv.Itoa(best[amount])`,
    java: r`int amount = ints(lines.get(0))[0];
int[] coins = ints(lines.get(1));
int inf = 1 << 30;
int[] best = new int[amount + 1];
for (int a = 1; a <= amount; a++) {
  best[a] = inf;
  for (int c : coins) if (c <= a && best[a - c] + 1 < best[a]) best[a] = best[a - c] + 1;
}
return String.valueOf(best[amount] >= inf ? -1 : best[amount]);`,
    cs: r`int amount = Ints(lines[0])[0];
var coins = Ints(lines[1]);
int inf = 1 << 30;
var best = new int[amount + 1];
for (int a = 1; a <= amount; a++)
{
  best[a] = inf;
  foreach (var c in coins) if (c <= a && best[a - c] + 1 < best[a]) best[a] = best[a - c] + 1;
}
return (best[amount] >= inf ? -1 : best[amount]).ToString();`,
  },
  {
    s: "fizzbuzz-range",
    t: "FizzBuzz up to n",
    d: "easy",
    g: ["classic", "loops"],
    x: [
      "The input is n.",
      "Print the numbers from 1 to n, one per line, but print `Fizz` for numbers that divide by 3, `Buzz` for numbers that divide by 5, and `FizzBuzz` for numbers that divide by both.",
    ],
    ex: ["5", "15"],
    hid: ["1", "3", "20", "30"],
    h: [
      "Loop from 1 to n.",
      "Test the divisible-by-15 case first.",
      "Collect the lines and join them with newlines.",
    ],
    m: ["Printing `Fizz` and `Buzz` on separate lines for multiples of 15."],
    py: r`n = int(lines[0])
rows = []
for i in range(1, n + 1):
  if i % 15 == 0:
    rows.append("FizzBuzz")
  elif i % 3 == 0:
    rows.append("Fizz")
  elif i % 5 == 0:
    rows.append("Buzz")
  else:
    rows.append(str(i))
return "\n".join(rows)`,
    go: r`n := ints(lines[0])[0]
var rows []string
for i := 1; i <= n; i++ {
  switch {
  case i%15 == 0:
    rows = append(rows, "FizzBuzz")
  case i%3 == 0:
    rows = append(rows, "Fizz")
  case i%5 == 0:
    rows = append(rows, "Buzz")
  default:
    rows = append(rows, strconv.Itoa(i))
  }
}
return strings.Join(rows, "\n")`,
    java: r`int n = ints(lines.get(0))[0];
List<String> rows = new ArrayList<>();
for (int i = 1; i <= n; i++) {
  if (i % 15 == 0) rows.add("FizzBuzz");
  else if (i % 3 == 0) rows.add("Fizz");
  else if (i % 5 == 0) rows.add("Buzz");
  else rows.add(String.valueOf(i));
}
return String.join("\n", rows);`,
    cs: r`int n = Ints(lines[0])[0];
var rows = new List<string>();
for (int i = 1; i <= n; i++)
{
  if (i % 15 == 0) rows.Add("FizzBuzz");
  else if (i % 3 == 0) rows.Add("Fizz");
  else if (i % 5 == 0) rows.Add("Buzz");
  else rows.Add(i.ToString());
}
return string.Join("\n", rows);`,
  },
  {
    s: "star-triangle",
    t: "Star triangle",
    d: "easy",
    g: ["classic", "patterns"],
    x: [
      "The input is n.",
      "Print n lines: the first has one `*`, the second two, and so on up to n.",
    ],
    ex: ["3", "1"],
    hid: ["5", "2", "8"],
    h: [
      "Line `i` (counting from 1) has `i` stars.",
      "Build each line by repeating `*` that many times.",
      "Join the lines with newlines.",
    ],
    m: ["Starting at zero stars, so the first line is empty."],
    py: r`n = int(lines[0])
return "\n".join("*" * i for i in range(1, n + 1))`,
    go: r`n := ints(lines[0])[0]
var rows []string
for i := 1; i <= n; i++ {
  rows = append(rows, strings.Repeat("*", i))
}
return strings.Join(rows, "\n")`,
    java: r`int n = ints(lines.get(0))[0];
List<String> rows = new ArrayList<>();
for (int i = 1; i <= n; i++) rows.add("*".repeat(i));
return String.join("\n", rows);`,
    cs: r`int n = Ints(lines[0])[0];
return string.Join("\n", Enumerable.Range(1, n).Select(i => new string('*', i)));`,
  },
  {
    s: "pyramid",
    t: "Pyramid",
    d: "easy",
    g: ["classic", "patterns"],
    x: [
      "The input is n.",
      "Print a centred pyramid of n lines. Line `i` has `n - i` spaces in front, then `2i - 1` stars, and nothing after.",
    ],
    ex: ["3", "1"],
    hid: ["2", "5", "4"],
    h: [
      "For line `i` from 1 to n, work out the spaces and the stars separately.",
      "Spaces: `n - i`. Stars: `2 * i - 1`.",
      "Do not add spaces after the stars.",
    ],
    m: [
      "Adding trailing spaces after the stars (they are ignored by the check, but spaces in front are not).",
    ],
    py: r`n = int(lines[0])
return "\n".join(" " * (n - i) + "*" * (2 * i - 1) for i in range(1, n + 1))`,
    go: r`n := ints(lines[0])[0]
var rows []string
for i := 1; i <= n; i++ {
  rows = append(rows, strings.Repeat(" ", n-i)+strings.Repeat("*", 2*i-1))
}
return strings.Join(rows, "\n")`,
    java: r`int n = ints(lines.get(0))[0];
List<String> rows = new ArrayList<>();
for (int i = 1; i <= n; i++) rows.add(" ".repeat(n - i) + "*".repeat(2 * i - 1));
return String.join("\n", rows);`,
    cs: r`int n = Ints(lines[0])[0];
return string.Join("\n", Enumerable.Range(1, n).Select(i => new string(' ', n - i) + new string('*', 2 * i - 1)));`,
  },
  {
    s: "bank-account",
    t: "Bank account",
    d: "medium",
    g: ["classic", "simulation"],
    x: [
      "The first line is n. Each of the next n lines is either `deposit amount` or `withdraw amount`. The balance starts at 0.",
      "A withdrawal that is bigger than the balance is rejected and changes nothing. Print the final balance and the number of rejected withdrawals, separated by a space.",
    ],
    ex: ["3\ndeposit 100\nwithdraw 30\nwithdraw 100", "1\ndeposit 5"],
    hid: [
      "2\nwithdraw 1\nwithdraw 2",
      "4\ndeposit 10\nwithdraw 10\nwithdraw 1\ndeposit 7",
      "1\nwithdraw 0",
      "5\ndeposit 50\ndeposit 50\nwithdraw 100\nwithdraw 1\nwithdraw 1",
    ],
    h: [
      "Keep a balance and a counter of rejected withdrawals.",
      "Read each line into the action and the amount.",
      "A withdrawal only goes through when the amount is at most the balance.",
    ],
    m: ["Letting the balance go negative, instead of rejecting the withdrawal."],
    py: r`balance = rejected = 0
for line in lines[1:]:
  action, amount = line.split()
  amount = int(amount)
  if action == "deposit":
    balance += amount
  elif amount <= balance:
    balance -= amount
  else:
    rejected += 1
return f"{balance} {rejected}"`,
    go: r`balance, rejected := 0, 0
for _, line := range lines[1:] {
  f := strings.Fields(line)
  amount, _ := strconv.Atoi(f[1])
  if f[0] == "deposit" {
    balance += amount
  } else if amount <= balance {
    balance -= amount
  } else {
    rejected++
  }
}
return fmt.Sprintf("%d %d", balance, rejected)`,
    java: r`int balance = 0, rejected = 0;
for (int i = 1; i < lines.size(); i++) {
  String[] f = lines.get(i).split(" ");
  int amount = Integer.parseInt(f[1]);
  if (f[0].equals("deposit")) balance += amount;
  else if (amount <= balance) balance -= amount;
  else rejected++;
}
return balance + " " + rejected;`,
    cs: r`int balance = 0, rejected = 0;
foreach (var line in lines.Skip(1))
{
  var f = line.Split(' ');
  int amount = int.Parse(f[1]);
  if (f[0] == "deposit") balance += amount;
  else if (amount <= balance) balance -= amount;
  else rejected++;
}
return $"{balance} {rejected}";`,
  },
  {
    s: "rpn-calculator",
    t: "Postfix calculator",
    d: "hard",
    g: ["classic", "stack"],
    x: [
      "The input is one line in postfix form: numbers and the operators `+`, `-`, `*` and `/`, separated by spaces. `3 4 + 2 *` means (3 + 4) × 2.",
      "Print the result. Division is whole-number division, and every intermediate result is non-negative.",
    ],
    ex: ["3 4 + 2 *", "10 2 /"],
    hid: ["5", "1 2 3 * +", "9 3 / 2 -", "100 5 5 + /", "2 3 4 * 5 + *"],
    h: [
      "Use a stack. A number is pushed.",
      "An operator pops two numbers: the first one popped is the right-hand side.",
      "Push the result back. At the end the stack holds the answer.",
    ],
    m: ["Subtracting or dividing in the wrong order, so `9 3 /` gives 0."],
    py: r`stack = []
for token in lines[0].split():
  if token in "+-*/" and len(token) == 1:
    b = stack.pop()
    a = stack.pop()
    stack.append(a + b if token == "+" else a - b if token == "-" else a * b if token == "*" else a // b)
  else:
    stack.append(int(token))
return str(stack[0])`,
    go: r`var stack []int
for _, token := range strings.Fields(lines[0]) {
  switch token {
  case "+", "-", "*", "/":
    b, a := stack[len(stack)-1], stack[len(stack)-2]
    stack = stack[:len(stack)-2]
    switch token {
    case "+":
      stack = append(stack, a+b)
    case "-":
      stack = append(stack, a-b)
    case "*":
      stack = append(stack, a*b)
    default:
      stack = append(stack, a/b)
    }
  default:
    v, _ := strconv.Atoi(token)
    stack = append(stack, v)
  }
}
return strconv.Itoa(stack[0])`,
    java: r`Deque<Integer> stack = new ArrayDeque<>();
for (String token : lines.get(0).split(" ")) {
  if (token.equals("+") || token.equals("-") || token.equals("*") || token.equals("/")) {
    int b = stack.pop(), a = stack.pop();
    switch (token) {
      case "+": stack.push(a + b); break;
      case "-": stack.push(a - b); break;
      case "*": stack.push(a * b); break;
      default: stack.push(a / b);
    }
  } else {
    stack.push(Integer.parseInt(token));
  }
}
return String.valueOf(stack.pop());`,
    cs: r`var stack = new Stack<int>();
foreach (var token in lines[0].Split(' '))
{
  if (token == "+" || token == "-" || token == "*" || token == "/")
  {
    int b = stack.Pop(), a = stack.Pop();
    stack.Push(token == "+" ? a + b : token == "-" ? a - b : token == "*" ? a * b : a / b);
  }
  else
  {
    stack.Push(int.Parse(token));
  }
}
return stack.Pop().ToString();`,
  },
  {
    s: "last-survivor",
    t: "Last survivor",
    d: "hard",
    g: ["classic", "simulation"],
    x: [
      "The input is n and k. n people stand in a circle, numbered 1 to n. Starting from person 1, count k people and send the k-th one out; keep counting from the next person around the circle.",
      "Print the number of the person who is left at the end. n is at most 1000.",
    ],
    ex: ["5 2", "7 3"],
    hid: ["1 5", "2 1", "10 1", "6 6", "41 3", "1000 7"],
    h: [
      "Keep the people in a list and a position for the next count.",
      "The person to remove is at index `(position + k - 1) % size`.",
      "Remove them and carry on from the same index, until one person is left.",
    ],
    m: ["Starting the count at the removed person, so the very first person is chosen twice."],
    py: r`n, k = ints(lines[0])
people = list(range(1, n + 1))
pos = 0
while len(people) > 1:
  pos = (pos + k - 1) % len(people)
  people.pop(pos)
return str(people[0])`,
    go: r`h := ints(lines[0])
n, k := h[0], h[1]
var people []int
for i := 1; i <= n; i++ {
  people = append(people, i)
}
pos := 0
for len(people) > 1 {
  pos = (pos + k - 1) % len(people)
  people = append(people[:pos], people[pos+1:]...)
}
return strconv.Itoa(people[0])`,
    java: r`int[] h = ints(lines.get(0));
int n = h[0], k = h[1];
List<Integer> people = new ArrayList<>();
for (int i = 1; i <= n; i++) people.add(i);
int pos = 0;
while (people.size() > 1) {
  pos = (pos + k - 1) % people.size();
  people.remove(pos);
}
return String.valueOf(people.get(0));`,
    cs: r`var h = Ints(lines[0]);
int n = h[0], k = h[1];
var people = Enumerable.Range(1, n).ToList();
int pos = 0;
while (people.Count > 1)
{
  pos = (pos + k - 1) % people.Count;
  people.RemoveAt(pos);
}
return people[0].ToString();`,
  },
  {
    s: "roman-to-number",
    t: "Roman numerals to a number",
    d: "medium",
    g: ["classic", "strings"],
    x: [
      "The input is a Roman numeral using `I V X L C D M` (values 1, 5, 10, 50, 100, 500, 1000), between 1 and 3999.",
      "Print its value. A smaller symbol written before a bigger one is subtracted: `IV` is 4 and `XC` is 90.",
    ],
    ex: ["XIV", "MCMXCIV"],
    hid: ["I", "III", "IX", "LVIII", "MMMCMXCIX", "CDXLIV"],
    h: [
      "Give every symbol its value.",
      "Go through the symbols from left to right.",
      "If a symbol is smaller than the next one, subtract it; otherwise add it.",
    ],
    m: ["Adding every symbol, so `IV` becomes 6."],
    py: r`values = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}
s = lines[0].strip()
total = 0
for i, c in enumerate(s):
  if i + 1 < len(s) and values[c] < values[s[i + 1]]:
    total -= values[c]
  else:
    total += values[c]
return str(total)`,
    go: r`values := map[byte]int{'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}
s := lines[0]
total := 0
for i := 0; i < len(s); i++ {
  if i+1 < len(s) && values[s[i]] < values[s[i+1]] {
    total -= values[s[i]]
  } else {
    total += values[s[i]]
  }
}
return strconv.Itoa(total)`,
    java: r`Map<Character, Integer> values = Map.of('I', 1, 'V', 5, 'X', 10, 'L', 50, 'C', 100, 'D', 500, 'M', 1000);
String s = lines.get(0).trim();
int total = 0;
for (int i = 0; i < s.length(); i++) {
  if (i + 1 < s.length() && values.get(s.charAt(i)) < values.get(s.charAt(i + 1))) total -= values.get(s.charAt(i));
  else total += values.get(s.charAt(i));
}
return String.valueOf(total);`,
    cs: r`var values = new Dictionary<char, int> { ['I'] = 1, ['V'] = 5, ['X'] = 10, ['L'] = 50, ['C'] = 100, ['D'] = 500, ['M'] = 1000 };
string s = lines[0].Trim();
int total = 0;
for (int i = 0; i < s.Length; i++)
{
  if (i + 1 < s.Length && values[s[i]] < values[s[i + 1]]) total -= values[s[i]];
  else total += values[s[i]];
}
return total.ToString();`,
  },
  {
    s: "number-to-roman",
    t: "Number to Roman numerals",
    d: "medium",
    g: ["classic", "strings"],
    x: [
      "The input is a number from 1 to 3999.",
      "Print it as a Roman numeral, using the subtractive forms `IV`, `IX`, `XL`, `XC`, `CD` and `CM`.",
    ],
    ex: ["14", "1994"],
    hid: ["1", "4", "9", "58", "3999", "400", "2024"],
    h: [
      "List the values from largest to smallest: 1000 M, 900 CM, 500 D, 400 CD, and so on down to 1 I.",
      "For each value, while the number is at least that big, add its symbol and subtract the value.",
      "The subtractive pairs are in the list, so no special cases are needed.",
    ],
    m: ["Leaving out the 900, 400, 90, 40, 9 and 4 entries, so 4 becomes `IIII`."],
    py: r`n = int(lines[0])
table = [(1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"), (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]
out = ""
for value, symbol in table:
  while n >= value:
    out += symbol
    n -= value
return out`,
    go: r`n := ints(lines[0])[0]
values := []int{1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1}
symbols := []string{"M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"}
var out strings.Builder
for i, v := range values {
  for n >= v {
    out.WriteString(symbols[i])
    n -= v
  }
}
return out.String()`,
    java: r`int n = ints(lines.get(0))[0];
int[] values = {1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1};
String[] symbols = {"M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"};
StringBuilder result = new StringBuilder();
for (int i = 0; i < values.length; i++) {
  while (n >= values[i]) {
    result.append(symbols[i]);
    n -= values[i];
  }
}
return result.toString();`,
    cs: r`int n = Ints(lines[0])[0];
int[] values = { 1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1 };
string[] symbols = { "M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I" };
var res = new StringBuilder();
for (int i = 0; i < values.Length; i++)
{
  while (n >= values[i])
  {
    res.Append(symbols[i]);
    n -= values[i];
  }
}
return res.ToString();`,
  },
  {
    s: "noughts-and-crosses",
    t: "Noughts and crosses",
    d: "medium",
    g: ["classic", "grids"],
    x: [
      "The input is three lines of three characters each: `X`, `O` or `.` for an empty square.",
      "Print `X wins` or `O wins` if that player has three in a row, column or diagonal. Otherwise print `no winner`. At most one player has won.",
    ],
    ex: ["XXX\nO.O\n...", "XO.\nOX.\nO.."],
    hid: ["X.O\nXO.\nX.O", "OOO\nXX.\nX..", "XOX\nOXO\nOXO", "..X\n.X.\nX..", "O..\n.O.\n..O"],
    h: [
      "There are 8 lines to check: 3 rows, 3 columns and 2 diagonals.",
      "A line wins when its three squares are equal and not `.`.",
      "Check every line; if none wins, print `no winner`.",
    ],
    m: ["Treating three empty squares in a row as a win for `.`."],
    py: r`g = lines[:3]
rows = [list(r) for r in g]
cells = rows + [[g[i][j] for i in range(3)] for j in range(3)] + [[g[i][i] for i in range(3)], [g[i][2 - i] for i in range(3)]]
for line in cells:
  if line[0] != "." and line[0] == line[1] == line[2]:
    return f"{line[0]} wins"
return "no winner"`,
    go: r`g := lines[:3]
var cells []string
for i := 0; i < 3; i++ {
  cells = append(cells, g[i])
  cells = append(cells, string([]byte{g[0][i], g[1][i], g[2][i]}))
}
cells = append(cells, string([]byte{g[0][0], g[1][1], g[2][2]}), string([]byte{g[0][2], g[1][1], g[2][0]}))
for _, c := range cells {
  if c[0] != '.' && c[0] == c[1] && c[1] == c[2] {
    return string(c[0]) + " wins"
  }
}
return "no winner"`,
    java: r`List<String> cells = new ArrayList<>();
for (int i = 0; i < 3; i++) {
  cells.add(lines.get(i));
  cells.add("" + lines.get(0).charAt(i) + lines.get(1).charAt(i) + lines.get(2).charAt(i));
}
cells.add("" + lines.get(0).charAt(0) + lines.get(1).charAt(1) + lines.get(2).charAt(2));
cells.add("" + lines.get(0).charAt(2) + lines.get(1).charAt(1) + lines.get(2).charAt(0));
for (String c : cells) {
  if (c.charAt(0) != '.' && c.charAt(0) == c.charAt(1) && c.charAt(1) == c.charAt(2)) return c.charAt(0) + " wins";
}
return "no winner";`,
    cs: r`var cells = new List<string>();
for (int i = 0; i < 3; i++)
{
  cells.Add(lines[i]);
  cells.Add("" + lines[0][i] + lines[1][i] + lines[2][i]);
}
cells.Add("" + lines[0][0] + lines[1][1] + lines[2][2]);
cells.Add("" + lines[0][2] + lines[1][1] + lines[2][0]);
foreach (var c in cells)
{
  if (c[0] != '.' && c[0] == c[1] && c[1] == c[2]) return c[0] + " wins";
}
return "no winner";`,
  },
  {
    s: "run-length-decode",
    t: "Expand compressed letters",
    d: "medium",
    g: ["classic", "strings"],
    x: [
      "The input is compressed text: lowercase letters, each followed by a count (which can have several digits), such as `a2b1c3`.",
      "Print the original text: `aabccc`.",
    ],
    ex: ["a2b1c3", "z1"],
    hid: ["a10", "x3y2z1", "q12r1", "a1b1c1d1", "m5"],
    h: [
      "Read a letter, then read digits until the next letter.",
      "Turn the digits into a number.",
      "Repeat the letter that many times.",
    ],
    m: ["Reading only one digit for the count, so `a10` becomes `a`."],
    py: r`s = lines[0].strip()
out = []
i = 0
while i < len(s):
  letter = s[i]
  i += 1
  j = i
  while j < len(s) and s[j].isdigit():
    j += 1
  out.append(letter * int(s[i:j]))
  i = j
return "".join(out)`,
    go: r`s := lines[0]
var out strings.Builder
for i := 0; i < len(s); {
  letter := s[i]
  i++
  j := i
  for j < len(s) && s[j] >= '0' && s[j] <= '9' {
    j++
  }
  count, _ := strconv.Atoi(s[i:j])
  out.WriteString(strings.Repeat(string(letter), count))
  i = j
}
return out.String()`,
    java: r`String s = lines.get(0).trim();
StringBuilder result = new StringBuilder();
int i = 0;
while (i < s.length()) {
  char letter = s.charAt(i++);
  int j = i;
  while (j < s.length() && Character.isDigit(s.charAt(j))) j++;
  result.append(String.valueOf(letter).repeat(Integer.parseInt(s.substring(i, j))));
  i = j;
}
return result.toString();`,
    cs: r`string s = lines[0].Trim();
var res = new StringBuilder();
int i = 0;
while (i < s.Length)
{
  char letter = s[i++];
  int j = i;
  while (j < s.Length && char.IsDigit(s[j])) j++;
  res.Append(new string(letter, int.Parse(s.Substring(i, j - i))));
  i = j;
}
return res.ToString();`,
  },
  {
    s: "robot-walk",
    t: "Robot walk",
    d: "easy",
    g: ["classic", "simulation"],
    x: [
      "A robot starts at position `0 0`. The input is a line of moves: `U` goes up (y + 1), `D` down (y - 1), `R` right (x + 1) and `L` left (x - 1).",
      "Print where the robot ends, as `x y`.",
    ],
    ex: ["UURDL", "RRR"],
    hid: ["U", "UDUDUD", "LLLDDD", "RURURU", "LDRU"],
    h: [
      "Keep two numbers, `x` and `y`, both starting at 0.",
      "For each letter, change one of them by 1.",
      "Print `x` then `y` at the end.",
    ],
    m: ["Printing `y x` in the wrong order."],
    py: r`x = y = 0
for c in lines[0].strip():
  if c == "U":
    y += 1
  elif c == "D":
    y -= 1
  elif c == "R":
    x += 1
  elif c == "L":
    x -= 1
return f"{x} {y}"`,
    go: r`x, y := 0, 0
for _, c := range lines[0] {
  switch c {
  case 'U':
    y++
  case 'D':
    y--
  case 'R':
    x++
  case 'L':
    x--
  }
}
return fmt.Sprintf("%d %d", x, y)`,
    java: r`int x = 0, y = 0;
for (char c : lines.get(0).trim().toCharArray()) {
  if (c == 'U') y++;
  else if (c == 'D') y--;
  else if (c == 'R') x++;
  else if (c == 'L') x--;
}
return x + " " + y;`,
    cs: r`int x = 0, y = 0;
foreach (var c in lines[0].Trim())
{
  if (c == 'U') y++;
  else if (c == 'D') y--;
  else if (c == 'R') x++;
  else if (c == 'L') x--;
}
return $"{x} {y}";`,
  },
  {
    s: "happy-number",
    t: "Happy number",
    d: "medium",
    g: ["classic", "digits"],
    x: [
      "The input is a positive integer.",
      "Replace the number by the sum of the squares of its digits, again and again. If you reach 1 it is a happy number. If you start going round in a loop, it is not. Print `happy` or `unhappy`.",
    ],
    ex: ["19", "2"],
    hid: ["1", "7", "4", "100", "145", "1000"],
    h: [
      "Write a helper that sums the squares of the digits.",
      "Remember every number you have visited.",
      "Stop when you reach 1 (happy) or a number you have already visited (unhappy).",
    ],
    m: ["Looping forever for an unhappy number because nothing detects the cycle."],
    py: r`n = int(lines[0])
seen = set()
while n != 1 and n not in seen:
  seen.add(n)
  n = sum(int(c) ** 2 for c in str(n))
return "happy" if n == 1 else "unhappy"`,
    go: r`n := ints(lines[0])[0]
seen := map[int]bool{}
for n != 1 && !seen[n] {
  seen[n] = true
  total := 0
  for m := n; m > 0; m /= 10 {
    total += (m % 10) * (m % 10)
  }
  n = total
}
if n == 1 {
  return "happy"
}
return "unhappy"`,
    java: r`int n = ints(lines.get(0))[0];
Set<Integer> seen = new HashSet<>();
while (n != 1 && seen.add(n)) {
  int total = 0;
  for (int m = n; m > 0; m /= 10) total += (m % 10) * (m % 10);
  n = total;
}
return n == 1 ? "happy" : "unhappy";`,
    cs: r`int n = Ints(lines[0])[0];
var seen = new HashSet<int>();
while (n != 1 && seen.Add(n))
{
  int total = 0;
  for (int m = n; m > 0; m /= 10) total += (m % 10) * (m % 10);
  n = total;
}
return n == 1 ? "happy" : "unhappy";`,
  },
  {
    s: "trailing-zeros",
    t: "Zeros at the end of a factorial",
    d: "hard",
    g: ["classic", "math"],
    x: [
      "The input is n, at most 1000000000.",
      "Print how many zeros the number n! (1 × 2 × ... × n) ends with. It is far too big to compute, so think about where the zeros come from.",
    ],
    ex: ["5", "100"],
    hid: ["0", "4", "10", "25", "125", "1000000000"],
    h: [
      "Each trailing zero comes from a factor 10, which is a 2 and a 5.",
      "There are always more 2s than 5s, so count the 5s.",
      "Count `n / 5 + n / 25 + n / 125 + ...` using whole-number division.",
    ],
    m: ["Counting only `n / 5`, which misses the extra 5 in 25, 125 and so on."],
    py: r`n = int(lines[0])
count = 0
while n > 0:
  n //= 5
  count += n
return str(count)`,
    go: r`n := ints(lines[0])[0]
count := 0
for n > 0 {
  n /= 5
  count += n
}
return strconv.Itoa(count)`,
    java: r`int n = ints(lines.get(0))[0];
int count = 0;
while (n > 0) {
  n /= 5;
  count += n;
}
return String.valueOf(count);`,
    cs: r`int n = Ints(lines[0])[0];
int count = 0;
while (n > 0)
{
  n /= 5;
  count += n;
}
return count.ToString();`,
  },
  {
    s: "number-in-words",
    t: "Number in words",
    d: "hard",
    g: ["classic", "strings"],
    x: [
      "The input is a number from 0 to 999.",
      "Print it in English words in lowercase, with spaces and no hyphens or `and`: `123` is `one hundred twenty three`, `40` is `forty`, `0` is `zero`.",
    ],
    ex: ["123", "40"],
    hid: ["0", "7", "10", "19", "20", "21", "100", "115", "999", "500"],
    h: [
      "Keep word lists for 0 to 19 and for the tens (twenty, thirty, ...).",
      "Handle the hundreds first, then what is left below 100.",
      "Below 20 use the list directly; from 20 up use the tens word, then the ones word if it is not zero.",
    ],
    m: [
      "Writing `one hundred and five`, or adding a hyphen in `twenty-one`: the check wants plain spaces.",
    ],
    py: r`n = int(lines[0])
ones = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
tens = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
if n == 0:
  return "zero"
words = []
if n >= 100:
  words += [ones[n // 100], "hundred"]
  n %= 100
if n >= 20:
  words.append(tens[n // 10])
  n %= 10
  if n:
    words.append(ones[n])
elif n > 0:
  words.append(ones[n])
return " ".join(words)`,
    go: r`n := ints(lines[0])[0]
ones := strings.Fields("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen")
tens := strings.Fields("_ _ twenty thirty forty fifty sixty seventy eighty ninety")
if n == 0 {
  return "zero"
}
var words []string
if n >= 100 {
  words = append(words, ones[n/100], "hundred")
  n %= 100
}
if n >= 20 {
  words = append(words, tens[n/10])
  n %= 10
  if n > 0 {
    words = append(words, ones[n])
  }
} else if n > 0 {
  words = append(words, ones[n])
}
return strings.Join(words, " ")`,
    java: r`int n = ints(lines.get(0))[0];
String[] ones = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
String[] tens = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
if (n == 0) return "zero";
List<String> words = new ArrayList<>();
if (n >= 100) {
  words.add(ones[n / 100]);
  words.add("hundred");
  n %= 100;
}
if (n >= 20) {
  words.add(tens[n / 10]);
  n %= 10;
  if (n > 0) words.add(ones[n]);
} else if (n > 0) {
  words.add(ones[n]);
}
return String.join(" ", words);`,
    cs: r`int n = Ints(lines[0])[0];
var ones = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".Split(' ');
var tens = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".Split(' ');
if (n == 0) return "zero";
var words = new List<string>();
if (n >= 100)
{
  words.Add(ones[n / 100]);
  words.Add("hundred");
  n %= 100;
}
if (n >= 20)
{
  words.Add(tens[n / 10]);
  n %= 10;
  if (n > 0) words.Add(ones[n]);
}
else if (n > 0)
{
  words.Add(ones[n]);
}
return string.Join(" ", words);`,
  },
  {
    s: "life-next-step",
    t: "Game of Life: one step",
    d: "hard",
    g: ["classic", "grids"],
    x: [
      "The first line holds n and m. The next n lines each hold m characters: `#` for a live cell and `.` for a dead one.",
      "Print the next generation. A live cell with 2 or 3 live neighbours stays alive; a dead cell with exactly 3 live neighbours comes alive; every other cell is dead. Neighbours are the 8 cells around a cell, and cells outside the grid count as dead.",
    ],
    ex: ["3 3\n...\n###\n...", "2 2\n##\n##"],
    hid: [
      "1 1\n#",
      "3 3\n.#.\n.#.\n.#.",
      "4 4\n....\n.##.\n.##.\n....",
      "3 4\n#...\n.#..\n..#.",
      "3 3\n###\n###\n###",
    ],
    h: [
      "Make a new grid; do not change the old one while you are still reading it.",
      "For each cell, count live cells among the 8 neighbours, skipping positions outside the grid.",
      "Apply the two rules to decide whether the cell is alive in the new grid.",
    ],
    m: ["Changing the grid in place, so later cells see already-updated neighbours."],
    py: r`n, m = ints(lines[0])
grid = lines[1:n + 1]
out = []
for i in range(n):
  row = ""
  for j in range(m):
    live = 0
    for di in (-1, 0, 1):
      for dj in (-1, 0, 1):
        if (di or dj) and 0 <= i + di < n and 0 <= j + dj < m and grid[i + di][j + dj] == "#":
          live += 1
    alive = grid[i][j] == "#"
    row += "#" if (alive and live in (2, 3)) or (not alive and live == 3) else "."
  out.append(row)
return "\n".join(out)`,
    go: r`h := ints(lines[0])
n, m := h[0], h[1]
grid := lines[1 : n+1]
var out []string
for i := 0; i < n; i++ {
  row := make([]byte, m)
  for j := 0; j < m; j++ {
    live := 0
    for di := -1; di <= 1; di++ {
      for dj := -1; dj <= 1; dj++ {
        if (di != 0 || dj != 0) && i+di >= 0 && i+di < n && j+dj >= 0 && j+dj < m && grid[i+di][j+dj] == '#' {
          live++
        }
      }
    }
    alive := grid[i][j] == '#'
    if (alive && (live == 2 || live == 3)) || (!alive && live == 3) {
      row[j] = '#'
    } else {
      row[j] = '.'
    }
  }
  out = append(out, string(row))
}
return strings.Join(out, "\n")`,
    java: r`int[] h = ints(lines.get(0));
int n = h[0], m = h[1];
List<String> out = new ArrayList<>();
for (int i = 0; i < n; i++) {
  StringBuilder row = new StringBuilder();
  for (int j = 0; j < m; j++) {
    int live = 0;
    for (int di = -1; di <= 1; di++)
      for (int dj = -1; dj <= 1; dj++)
        if ((di != 0 || dj != 0) && i + di >= 0 && i + di < n && j + dj >= 0 && j + dj < m && lines.get(1 + i + di).charAt(j + dj) == '#') live++;
    boolean alive = lines.get(1 + i).charAt(j) == '#';
    row.append((alive && (live == 2 || live == 3)) || (!alive && live == 3) ? '#' : '.');
  }
  out.add(row.toString());
}
return String.join("\n", out);`,
    cs: r`var h = Ints(lines[0]);
int n = h[0], m = h[1];
var rows = new List<string>();
for (int i = 0; i < n; i++)
{
  var row = new StringBuilder();
  for (int j = 0; j < m; j++)
  {
    int live = 0;
    for (int di = -1; di <= 1; di++)
      for (int dj = -1; dj <= 1; dj++)
        if ((di != 0 || dj != 0) && i + di >= 0 && i + di < n && j + dj >= 0 && j + dj < m && lines[1 + i + di][j + dj] == '#') live++;
    bool alive = lines[1 + i][j] == '#';
    row.Append((alive && (live == 2 || live == 3)) || (!alive && live == 3) ? '#' : '.');
  }
  rows.Add(row.ToString());
}
return string.Join("\n", rows);`,
  },
];
