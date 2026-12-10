import { r } from "./kit.mjs";

// Section 3: counting with maps (15) and sorting and searching (15)
export const P3 = [
  {
    s: "word-frequency",
    t: "Word frequency",
    d: "medium",
    g: ["maps", "counting"],
    x: [
      "The input is one line of lowercase words separated by single spaces.",
      "Print each different word and how many times it appears, as `word count`, one per line, in alphabetical order.",
    ],
    ex: ["the cat and the hat", "go go go"],
    hid: ["a", "b a c b a b", "zeta alpha mid alpha zeta zeta", "one two three"],
    h: [
      "Use a map from word to count.",
      "Add one to the word's count for each word you read.",
      "Sort the keys before printing; maps do not keep an order.",
    ],
    m: ["Printing the words in the order the map holds them, which can change from run to run."],
    py: r`counts = {}
for w in lines[0].split():
  counts[w] = counts.get(w, 0) + 1
return "\n".join(f"{w} {counts[w]}" for w in sorted(counts))`,
    go: r`counts := map[string]int{}
for _, w := range strings.Fields(lines[0]) {
  counts[w]++
}
var keys []string
for w := range counts {
  keys = append(keys, w)
}
sort.Strings(keys)
var out []string
for _, w := range keys {
  out = append(out, fmt.Sprintf("%s %d", w, counts[w]))
}
return strings.Join(out, "\n")`,
    java: r`Map<String, Integer> counts = new TreeMap<>();
for (String w : lines.get(0).split(" ")) counts.merge(w, 1, Integer::sum);
List<String> out = new ArrayList<>();
for (Map.Entry<String, Integer> e : counts.entrySet()) out.add(e.getKey() + " " + e.getValue());
return String.join("\n", out);`,
    cs: r`var counts = new SortedDictionary<string, int>(StringComparer.Ordinal);
foreach (var w in lines[0].Split(' ')) counts[w] = counts.GetValueOrDefault(w) + 1;
return string.Join("\n", counts.Select(e => $"{e.Key} {e.Value}"));`,
    imports: ["sort"],
  },
  {
    s: "most-common-number",
    t: "Most common number",
    d: "medium",
    g: ["maps", "counting"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print the number that appears most often. If several tie, print the smallest of them.",
    ],
    ex: ["6\n1 3 3 2 2 5", "4\n7 7 7 1"],
    hid: ["1\n4", "5\n-1 -1 2 2 3", "8\n5 4 5 4 3 3 3 4", "3\n9 8 7"],
    h: [
      "Count each number in a map.",
      "Then scan the counts for the highest.",
      "When two numbers have the same count, keep the smaller number.",
    ],
    m: [
      "Printing the first number in the map with the top count, which is not always the smallest.",
    ],
    py: r`counts = {}
for x in ints(lines[1]):
  counts[x] = counts.get(x, 0) + 1
best = max(counts.values())
return str(min(x for x, c in counts.items() if c == best))`,
    go: r`counts := map[int]int{}
for _, x := range ints(lines[1]) {
  counts[x]++
}
bestValue, bestCount := 0, 0
for x, c := range counts {
  if c > bestCount || (c == bestCount && x < bestValue) {
    bestValue, bestCount = x, c
  }
}
return strconv.Itoa(bestValue)`,
    java: r`Map<Integer, Integer> counts = new HashMap<>();
for (int x : ints(lines.get(1))) counts.merge(x, 1, Integer::sum);
int bestValue = 0, bestCount = 0;
for (Map.Entry<Integer, Integer> e : counts.entrySet()) {
  int x = e.getKey(), c = e.getValue();
  if (c > bestCount || (c == bestCount && x < bestValue)) { bestValue = x; bestCount = c; }
}
return String.valueOf(bestValue);`,
    cs: r`var counts = new Dictionary<int, int>();
foreach (var x in Ints(lines[1])) counts[x] = counts.GetValueOrDefault(x) + 1;
int bestValue = 0, bestCount = 0;
foreach (var (x, c) in counts)
{
  if (c > bestCount || (c == bestCount && x < bestValue)) { bestValue = x; bestCount = c; }
}
return bestValue.ToString();`,
  },
  {
    s: "count-distinct",
    t: "How many different numbers",
    d: "easy",
    g: ["maps", "sets"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print how many different values appear.",
    ],
    ex: ["6\n1 2 2 3 3 3", "3\n4 4 4"],
    hid: ["1\n0", "5\n1 2 3 4 5", "7\n-1 1 -1 1 0 0 2"],
    h: [
      "A set keeps each value only once.",
      "Add every number to a set.",
      "The size of the set is the answer.",
    ],
    m: [
      "Counting the numbers that are not the same as the one before, which fails for unsorted input.",
    ],
    py: r`return str(len(set(ints(lines[1]))))`,
    go: r`seen := map[int]bool{}
for _, x := range ints(lines[1]) {
  seen[x] = true
}
return strconv.Itoa(len(seen))`,
    java: r`return String.valueOf(Arrays.stream(ints(lines.get(1))).distinct().count());`,
    cs: r`return Ints(lines[1]).Distinct().Count().ToString();`,
  },
  {
    s: "first-repeated",
    t: "First repeated number",
    d: "easy",
    g: ["maps", "sets"],
    x: [
      "The first line is n; the second holds n integers.",
      "Read the numbers from left to right. Print the first number that you have already seen earlier in the list, or `none` if there is no repeat.",
    ],
    ex: ["6\n2 5 1 5 2 7", "3\n1 2 3"],
    hid: ["1\n4", "4\n3 3 3 3", "6\n9 8 7 8 9 7", "5\n-1 0 -1 0 -1"],
    h: [
      "Keep a set of numbers you have seen so far.",
      "If the next number is already in the set, that is the answer.",
      "Otherwise add it to the set and carry on.",
    ],
    m: [
      "Returning the first number that appears twice anywhere, rather than the first whose repeat comes soonest.",
    ],
    py: r`seen = set()
for x in ints(lines[1]):
  if x in seen:
    return str(x)
  seen.add(x)
return "none"`,
    go: r`seen := map[int]bool{}
for _, x := range ints(lines[1]) {
  if seen[x] {
    return strconv.Itoa(x)
  }
  seen[x] = true
}
return "none"`,
    java: r`Set<Integer> seen = new HashSet<>();
for (int x : ints(lines.get(1))) {
  if (!seen.add(x)) return String.valueOf(x);
}
return "none";`,
    cs: r`var seen = new HashSet<int>();
foreach (var x in Ints(lines[1])) if (!seen.Add(x)) return x.ToString();
return "none";`,
  },
  {
    s: "group-words-by-length",
    t: "Group words by length",
    d: "medium",
    g: ["maps", "grouping"],
    x: [
      "The input is one line of words separated by single spaces.",
      "Print one line for each word length that occurs, from the shortest to the longest, in the form `length: word word`. Words appear in the order they were given.",
    ],
    ex: ["a bb cc d eee", "one two three four"],
    hid: ["x", "hello hi world yo", "cat dog bird fish ant", "ab cd ef"],
    h: [
      "Use a map from length to a list of words.",
      "Add each word to the list for its length.",
      "Go through the lengths in increasing order when you print.",
    ],
    m: ["Sorting the words inside each group, when they should stay in input order."],
    py: r`groups = {}
for w in lines[0].split():
  groups.setdefault(len(w), []).append(w)
return "\n".join(f"{n}: {' '.join(groups[n])}" for n in sorted(groups))`,
    go: r`groups := map[int][]string{}
var sizes []int
for _, w := range strings.Fields(lines[0]) {
  if _, ok := groups[len(w)]; !ok {
    sizes = append(sizes, len(w))
  }
  groups[len(w)] = append(groups[len(w)], w)
}
sort.Ints(sizes)
var out []string
for _, n := range sizes {
  out = append(out, fmt.Sprintf("%d: %s", n, strings.Join(groups[n], " ")))
}
return strings.Join(out, "\n")`,
    java: r`Map<Integer, List<String>> groups = new TreeMap<>();
for (String w : lines.get(0).split(" ")) groups.computeIfAbsent(w.length(), k -> new ArrayList<>()).add(w);
List<String> out = new ArrayList<>();
for (Map.Entry<Integer, List<String>> e : groups.entrySet()) out.add(e.getKey() + ": " + String.join(" ", e.getValue()));
return String.join("\n", out);`,
    cs: r`var groups = new SortedDictionary<int, List<string>>();
foreach (var w in lines[0].Split(' '))
{
  if (!groups.ContainsKey(w.Length)) groups[w.Length] = new List<string>();
  groups[w.Length].Add(w);
}
return string.Join("\n", groups.Select(e => $"{e.Key}: {string.Join(" ", e.Value)}"));`,
    imports: ["sort"],
  },
  {
    s: "top-k-frequent",
    t: "Top k most frequent",
    d: "hard",
    g: ["maps", "sorting"],
    x: [
      "The first line holds n and k. The second line holds n integers.",
      "Print the k numbers that appear most often, most frequent first, separated by spaces. When two numbers appear equally often, the smaller number comes first.",
      "There are always at least k different numbers.",
    ],
    ex: ["6 2\n1 1 1 2 2 3", "5 3\n4 4 3 3 5"],
    hid: ["1 1\n8", "6 3\n1 2 3 4 5 6", "7 2\n-1 -1 -2 -2 -3 -3 -3", "8 2\n9 9 8 8 8 7 7 7"],
    h: [
      "Count every number in a map.",
      "Turn the map into a list of pairs and sort it by count (largest first), then by value (smallest first).",
      "Print the first k values of the sorted list.",
    ],
    m: ["Sorting by count only, so ties come out in an arbitrary order."],
    py: r`n, k = ints(lines[0])
counts = {}
for x in ints(lines[1]):
  counts[x] = counts.get(x, 0) + 1
ordered = sorted(counts, key=lambda x: (-counts[x], x))
return " ".join(map(str, ordered[:k]))`,
    go: r`k := ints(lines[0])[1]
counts := map[int]int{}
for _, x := range ints(lines[1]) {
  counts[x]++
}
var keys []int
for x := range counts {
  keys = append(keys, x)
}
sort.Slice(keys, func(i, j int) bool {
  if counts[keys[i]] != counts[keys[j]] {
    return counts[keys[i]] > counts[keys[j]]
  }
  return keys[i] < keys[j]
})
var out []string
for _, x := range keys[:k] {
  out = append(out, strconv.Itoa(x))
}
return strings.Join(out, " ")`,
    java: r`int k = ints(lines.get(0))[1];
Map<Integer, Integer> counts = new HashMap<>();
for (int x : ints(lines.get(1))) counts.merge(x, 1, Integer::sum);
List<Integer> keys = new ArrayList<>(counts.keySet());
keys.sort((a, b) -> counts.get(a).equals(counts.get(b)) ? Integer.compare(a, b) : Integer.compare(counts.get(b), counts.get(a)));
return keys.stream().limit(k).map(String::valueOf).collect(Collectors.joining(" "));`,
    cs: r`int k = Ints(lines[0])[1];
var counts = new Dictionary<int, int>();
foreach (var x in Ints(lines[1])) counts[x] = counts.GetValueOrDefault(x) + 1;
var ordered = counts.Keys.OrderByDescending(x => counts[x]).ThenBy(x => x).Take(k);
return string.Join(" ", ordered);`,
    imports: ["sort"],
  },
  {
    s: "two-sum-positions",
    t: "Two sum: positions",
    d: "medium",
    g: ["maps", "lookup"],
    x: [
      "The first line holds n and a target. The second line holds n different integers.",
      "Exactly one pair of numbers adds up to the target. Print their positions, counting from 0, smaller position first, separated by a space.",
    ],
    ex: ["4 9\n2 7 11 15", "3 6\n3 2 4"],
    hid: ["2 3\n1 2", "5 0\n-4 9 4 1 6", "6 100\n10 20 30 40 50 60", "4 -3\n-1 5 -2 8"],
    h: [
      "Go through the numbers once, remembering each one's position in a map.",
      "For each number, the partner you need is `target - number`.",
      "If the partner is already in the map, you have both positions.",
    ],
    m: ["Printing the numbers themselves instead of their positions."],
    py: r`target = ints(lines[0])[1]
seen = {}
for i, x in enumerate(ints(lines[1])):
  if target - x in seen:
    return f"{seen[target - x]} {i}"
  seen[x] = i
return "none"`,
    go: r`target := ints(lines[0])[1]
seen := map[int]int{}
for i, x := range ints(lines[1]) {
  if j, ok := seen[target-x]; ok {
    return fmt.Sprintf("%d %d", j, i)
  }
  seen[x] = i
}
return "none"`,
    java: r`int target = ints(lines.get(0))[1];
Map<Integer, Integer> seen = new HashMap<>();
int[] v = ints(lines.get(1));
for (int i = 0; i < v.length; i++) {
  if (seen.containsKey(target - v[i])) return seen.get(target - v[i]) + " " + i;
  seen.put(v[i], i);
}
return "none";`,
    cs: r`int target = Ints(lines[0])[1];
var seen = new Dictionary<int, int>();
var v = Ints(lines[1]);
for (int i = 0; i < v.Length; i++)
{
  if (seen.TryGetValue(target - v[i], out int j)) return $"{j} {i}";
  seen[v[i]] = i;
}
return "none";`,
  },
  {
    s: "subarrays-with-sum",
    t: "Runs that add up to k",
    d: "hard",
    g: ["maps", "counting"],
    x: [
      "The first line holds n and k. The second line holds n integers, which may be negative.",
      "Count the runs of one or more neighbouring numbers whose sum is exactly k.",
    ],
    ex: ["5 3\n1 2 1 2 1", "3 0\n1 -1 0"],
    hid: ["1 5\n5", "4 0\n0 0 0 0", "6 7\n3 4 -2 5 2 -3", "3 100\n1 2 3"],
    h: [
      "Keep a running total and a map of how often each running total has appeared.",
      "A run ending here sums to k when an earlier running total equals `total - k`.",
      "Start the map with the total 0 seen once.",
    ],
    m: [
      "Forgetting that the empty prefix has total 0, which misses runs that start at the first number.",
    ],
    py: r`n, k = ints(lines[0])
seen = {0: 1}
total = count = 0
for x in ints(lines[1]):
  total += x
  count += seen.get(total - k, 0)
  seen[total] = seen.get(total, 0) + 1
return str(count)`,
    go: r`k := ints(lines[0])[1]
seen := map[int]int{0: 1}
total, count := 0, 0
for _, x := range ints(lines[1]) {
  total += x
  count += seen[total-k]
  seen[total]++
}
return strconv.Itoa(count)`,
    java: r`int k = ints(lines.get(0))[1];
Map<Integer, Integer> seen = new HashMap<>();
seen.put(0, 1);
int total = 0, count = 0;
for (int x : ints(lines.get(1))) {
  total += x;
  count += seen.getOrDefault(total - k, 0);
  seen.merge(total, 1, Integer::sum);
}
return String.valueOf(count);`,
    cs: r`int k = Ints(lines[0])[1];
var seen = new Dictionary<int, int> { [0] = 1 };
int total = 0, count = 0;
foreach (var x in Ints(lines[1]))
{
  total += x;
  count += seen.GetValueOrDefault(total - k);
  seen[total] = seen.GetValueOrDefault(total) + 1;
}
return count.ToString();`,
  },
  {
    s: "longest-unique-run",
    t: "Longest run without repeats",
    d: "hard",
    g: ["maps", "strings"],
    x: [
      "The input is a line of lowercase letters.",
      "Find the longest stretch of neighbouring letters in which no letter repeats, and print its length.",
    ],
    ex: ["abcabcbb", "bbbbb"],
    hid: ["a", "pwwkew", "abcdef", "dvdf", "abba", "tmmzuxt"],
    h: [
      "Keep a window of letters with no repeats, defined by its start position.",
      "Remember where each letter was last seen.",
      "When the next letter was seen inside the window, move the start to just after it.",
    ],
    m: [
      "Resetting the window to empty on every repeat, which loses letters that are still valid (`dvdf` gives 2 instead of 3).",
    ],
    py: r`s = lines[0]
last = {}
start = best = 0
for i, c in enumerate(s):
  if c in last and last[c] >= start:
    start = last[c] + 1
  last[c] = i
  best = max(best, i - start + 1)
return str(best)`,
    go: r`s := lines[0]
last := map[byte]int{}
start, best := 0, 0
for i := 0; i < len(s); i++ {
  if j, ok := last[s[i]]; ok && j >= start {
    start = j + 1
  }
  last[s[i]] = i
  if i-start+1 > best {
    best = i - start + 1
  }
}
return strconv.Itoa(best)`,
    java: r`String s = lines.get(0);
Map<Character, Integer> last = new HashMap<>();
int start = 0, best = 0;
for (int i = 0; i < s.length(); i++) {
  char c = s.charAt(i);
  if (last.containsKey(c) && last.get(c) >= start) start = last.get(c) + 1;
  last.put(c, i);
  best = Math.max(best, i - start + 1);
}
return String.valueOf(best);`,
    cs: r`string s = lines[0];
var last = new Dictionary<char, int>();
int start = 0, best = 0;
for (int i = 0; i < s.Length; i++)
{
  if (last.TryGetValue(s[i], out int j) && j >= start) start = j + 1;
  last[s[i]] = i;
  best = Math.Max(best, i - start + 1);
}
return best.ToString();`,
  },
  {
    s: "majority-element",
    t: "Majority element",
    d: "medium",
    g: ["maps", "counting"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print the number that appears more than n / 2 times. If there is none, print `none`.",
    ],
    ex: ["5\n3 3 4 3 1", "4\n1 2 1 2"],
    hid: ["1\n6", "3\n2 2 1", "6\n5 5 5 1 1 1", "7\n-1 -1 -1 -1 2 3 4"],
    h: [
      "Count each number with a map.",
      "Check whether any count is bigger than half of n.",
      "Compare using whole numbers: a count `c` is a majority when `c * 2 > n`.",
    ],
    m: ["Accepting a count of exactly n / 2, which is not more than half."],
    py: r`n = int(lines[0])
counts = {}
for x in ints(lines[1]):
  counts[x] = counts.get(x, 0) + 1
for x, c in counts.items():
  if c * 2 > n:
    return str(x)
return "none"`,
    go: r`n := ints(lines[0])[0]
counts := map[int]int{}
for _, x := range ints(lines[1]) {
  counts[x]++
}
for x, c := range counts {
  if c*2 > n {
    return strconv.Itoa(x)
  }
}
return "none"`,
    java: r`int n = ints(lines.get(0))[0];
Map<Integer, Integer> counts = new HashMap<>();
for (int x : ints(lines.get(1))) counts.merge(x, 1, Integer::sum);
for (Map.Entry<Integer, Integer> e : counts.entrySet()) if (e.getValue() * 2 > n) return String.valueOf(e.getKey());
return "none";`,
    cs: r`int n = Ints(lines[0])[0];
var counts = new Dictionary<int, int>();
foreach (var x in Ints(lines[1])) counts[x] = counts.GetValueOrDefault(x) + 1;
foreach (var (x, c) in counts) if (c * 2 > n) return x.ToString();
return "none";`,
  },
  {
    s: "isomorphic-strings",
    t: "Same pattern",
    d: "medium",
    g: ["maps", "strings"],
    x: [
      "The input is two lines of the same length.",
      "They have the same pattern when you can replace each letter of the first line by one letter to get the second, always the same replacement for the same letter, and never two letters sharing a replacement. Print `yes` or `no`.",
    ],
    ex: ["egg\nadd", "foo\nbar"],
    hid: ["paper\ntitle", "ab\naa", "aa\nab", "a\nz", "abcd\nwxyz", "badc\nbaba"],
    h: [
      "Keep one map from the first line's letters to the second's.",
      "Keep a second map back the other way.",
      "If either map disagrees with the pair you are looking at, the answer is `no`.",
    ],
    m: ["Only checking one direction, so `ab` and `aa` look the same."],
    py: r`a, b = lines[0], lines[1]
forward, back = {}, {}
for x, y in zip(a, b):
  if forward.setdefault(x, y) != y or back.setdefault(y, x) != x:
    return "no"
return "yes"`,
    go: r`a, b := lines[0], lines[1]
forward, back := map[byte]byte{}, map[byte]byte{}
for i := 0; i < len(a); i++ {
  if y, ok := forward[a[i]]; ok && y != b[i] {
    return "no"
  }
  if x, ok := back[b[i]]; ok && x != a[i] {
    return "no"
  }
  forward[a[i]] = b[i]
  back[b[i]] = a[i]
}
return "yes"`,
    java: r`String a = lines.get(0), b = lines.get(1);
Map<Character, Character> forward = new HashMap<>(), back = new HashMap<>();
for (int i = 0; i < a.length(); i++) {
  char x = a.charAt(i), y = b.charAt(i);
  if (forward.containsKey(x) && forward.get(x) != y) return "no";
  if (back.containsKey(y) && back.get(y) != x) return "no";
  forward.put(x, y);
  back.put(y, x);
}
return "yes";`,
    cs: r`string a = lines[0], b = lines[1];
var forward = new Dictionary<char, char>();
var back = new Dictionary<char, char>();
for (int i = 0; i < a.Length; i++)
{
  char x = a[i], y = b[i];
  if (forward.TryGetValue(x, out char fy) && fy != y) return "no";
  if (back.TryGetValue(y, out char bx) && bx != x) return "no";
  forward[x] = y;
  back[y] = x;
}
return "yes";`,
  },
  {
    s: "common-numbers",
    t: "Numbers in both lists",
    d: "medium",
    g: ["maps", "sets"],
    x: [
      "The first line holds n and m. The second line holds n integers and the third holds m integers.",
      "Print the numbers that appear in both lists, each once, in increasing order, separated by spaces. If there are none, print `none`.",
    ],
    ex: ["4 4\n1 2 2 3\n2 3 3 4", "2 2\n1 2\n3 4"],
    hid: ["1 1\n5\n5", "3 5\n-1 0 1\n1 1 0 -2 7", "4 4\n1 1 1 1\n1 1 1 1", "5 3\n9 8 7 6 5\n5 7 9"],
    h: [
      "Put one list's numbers in a set.",
      "Keep each number of the other list that is in that set, once.",
      "Sort the result, or print `none` when it is empty.",
    ],
    m: ["Printing a number once for every time it appears, rather than once."],
    py: r`common = sorted(set(ints(lines[1])) & set(ints(lines[2])))
return " ".join(map(str, common)) if common else "none"`,
    go: r`first := map[int]bool{}
for _, x := range ints(lines[1]) {
  first[x] = true
}
seen := map[int]bool{}
var common []int
for _, x := range ints(lines[2]) {
  if first[x] && !seen[x] {
    seen[x] = true
    common = append(common, x)
  }
}
if len(common) == 0 {
  return "none"
}
sort.Ints(common)
var out []string
for _, x := range common {
  out = append(out, strconv.Itoa(x))
}
return strings.Join(out, " ")`,
    java: r`Set<Integer> first = Arrays.stream(ints(lines.get(1))).boxed().collect(Collectors.toSet());
List<Integer> common = Arrays.stream(ints(lines.get(2))).boxed().filter(first::contains).distinct().sorted().collect(Collectors.toList());
if (common.isEmpty()) return "none";
return common.stream().map(String::valueOf).collect(Collectors.joining(" "));`,
    cs: r`var common = Ints(lines[1]).Intersect(Ints(lines[2])).OrderBy(x => x).ToList();
return common.Count == 0 ? "none" : string.Join(" ", common);`,
    imports: ["sort"],
  },
  {
    s: "digit-frequency",
    t: "Digit frequency",
    d: "easy",
    g: ["maps", "counting"],
    x: [
      "The input is a non-negative integer, up to 18 digits long.",
      "Print each digit that appears and how many times, as `digit:count`, in increasing digit order, separated by spaces.",
    ],
    ex: ["112233", "9"],
    hid: ["0", "1000", "9876543210", "5555555555", "101010"],
    h: [
      "The number is easiest to handle as text, one character per digit.",
      "Keep ten counters, one for each digit 0 to 9.",
      "Print only the digits whose counter is above zero.",
    ],
    m: ["Printing all ten digits, including the ones that do not appear."],
    py: r`counts = [0] * 10
for c in lines[0].strip():
  counts[int(c)] += 1
return " ".join(f"{d}:{counts[d]}" for d in range(10) if counts[d])`,
    go: r`counts := make([]int, 10)
for _, c := range lines[0] {
  counts[c-'0']++
}
var out []string
for d, n := range counts {
  if n > 0 {
    out = append(out, fmt.Sprintf("%d:%d", d, n))
  }
}
return strings.Join(out, " ")`,
    java: r`int[] counts = new int[10];
for (char c : lines.get(0).trim().toCharArray()) counts[c - '0']++;
List<String> out = new ArrayList<>();
for (int d = 0; d < 10; d++) if (counts[d] > 0) out.add(d + ":" + counts[d]);
return String.join(" ", out);`,
    cs: r`var counts = new int[10];
foreach (var c in lines[0].Trim()) counts[c - '0']++;
var res = new List<string>();
for (int d = 0; d < 10; d++) if (counts[d] > 0) res.Add($"{d}:{counts[d]}");
return string.Join(" ", res);`,
  },
  {
    s: "anagram-groups",
    t: "Groups of anagrams",
    d: "medium",
    g: ["maps", "grouping"],
    x: [
      "The input is one line of lowercase words separated by single spaces.",
      "Words are in the same group when they are anagrams of each other. Print how many different groups there are.",
    ],
    ex: ["eat tea tan ate nat bat", "abc"],
    hid: ["a a a", "listen silent enlist google gogole banana", "ab ba abc cba bca", "x y z"],
    h: [
      "Two anagrams give the same string when their letters are sorted.",
      "Use that sorted string as a key.",
      "The number of different keys is the number of groups.",
    ],
    m: ["Comparing words by length only."],
    py: r`return str(len({"".join(sorted(w)) for w in lines[0].split()}))`,
    go: r`keys := map[string]bool{}
for _, w := range strings.Fields(lines[0]) {
  letters := strings.Split(w, "")
  sort.Strings(letters)
  keys[strings.Join(letters, "")] = true
}
return strconv.Itoa(len(keys))`,
    java: r`Set<String> keys = new HashSet<>();
for (String w : lines.get(0).split(" ")) {
  char[] chars = w.toCharArray();
  Arrays.sort(chars);
  keys.add(new String(chars));
}
return String.valueOf(keys.size());`,
    cs: r`var keys = lines[0].Split(' ').Select(w => new string(w.OrderBy(c => c).ToArray())).Distinct();
return keys.Count().ToString();`,
    imports: ["sort"],
  },
  {
    s: "pairs-with-difference",
    t: "Pairs with a given difference",
    d: "medium",
    g: ["maps", "sets"],
    x: [
      "The first line holds n and k (k is at least 1). The second line holds n different integers.",
      "Count the pairs of numbers whose difference is exactly k.",
    ],
    ex: ["5 2\n1 5 3 4 2", "3 10\n1 2 3"],
    hid: ["1 1\n7", "4 1\n1 2 3 4", "6 3\n10 7 4 1 -2 13", "5 4\n-4 0 4 8 12"],
    h: [
      "Put all the numbers in a set.",
      "For each number `x`, check whether `x + k` is also in the set.",
      "Each pair is counted once because you only look upwards.",
    ],
    m: ["Checking both `x + k` and `x - k`, which counts every pair twice."],
    py: r`k = ints(lines[0])[1]
v = set(ints(lines[1]))
return str(sum(1 for x in v if x + k in v))`,
    go: r`k := ints(lines[0])[1]
v := map[int]bool{}
for _, x := range ints(lines[1]) {
  v[x] = true
}
count := 0
for x := range v {
  if v[x+k] {
    count++
  }
}
return strconv.Itoa(count)`,
    java: r`int k = ints(lines.get(0))[1];
Set<Integer> v = Arrays.stream(ints(lines.get(1))).boxed().collect(Collectors.toSet());
return String.valueOf(v.stream().filter(x -> v.contains(x + k)).count());`,
    cs: r`int k = Ints(lines[0])[1];
var v = new HashSet<int>(Ints(lines[1]));
return v.Count(x => v.Contains(x + k)).ToString();`,
  },
  {
    s: "sort-ascending",
    t: "Sort the numbers",
    d: "easy",
    g: ["sorting", "lists"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print them in increasing order, separated by spaces.",
    ],
    ex: ["5\n5 2 9 1 5", "3\n-1 -3 -2"],
    hid: ["1\n4", "4\n3 3 3 3", "6\n10 9 8 7 6 5", "5\n0 -5 5 -10 10"],
    h: [
      "Use the language's own sort.",
      "Sort numbers as numbers: sorting the text of the numbers puts 10 before 9.",
      "Join the sorted numbers with spaces.",
    ],
    m: ["Sorting the numbers as text, so `10` comes before `9`."],
    py: r`return " ".join(map(str, sorted(ints(lines[1]))))`,
    go: r`v := ints(lines[1])
sort.Ints(v)
var out []string
for _, x := range v {
  out = append(out, strconv.Itoa(x))
}
return strings.Join(out, " ")`,
    java: r`return Arrays.stream(ints(lines.get(1))).sorted().mapToObj(String::valueOf).collect(Collectors.joining(" "));`,
    cs: r`return string.Join(" ", Ints(lines[1]).OrderBy(x => x));`,
    imports: ["sort"],
  },
  {
    s: "sort-words-by-length",
    t: "Sort words by length",
    d: "easy",
    g: ["sorting", "strings"],
    x: [
      "The input is one line of words separated by single spaces.",
      "Print the words from shortest to longest. Words of the same length keep the order they had.",
    ],
    ex: ["banana fig apple kiwi", "b a"],
    hid: ["one", "ccc bb a dd e fff", "same size here", "zebra ox ant"],
    h: [
      "Sort with the length as the key.",
      "Use a stable sort, which keeps equal items in their original order.",
      "Join the sorted words with spaces.",
    ],
    m: ["Using an unstable sort, so words of equal length can swap places."],
    py: r`return " ".join(sorted(lines[0].split(), key=len))`,
    go: r`words := strings.Fields(lines[0])
sort.SliceStable(words, func(i, j int) bool { return len(words[i]) < len(words[j]) })
return strings.Join(words, " ")`,
    java: r`List<String> words = new ArrayList<>(Arrays.asList(lines.get(0).split(" ")));
words.sort(Comparator.comparingInt(String::length));
return String.join(" ", words);`,
    cs: r`return string.Join(" ", lines[0].Split(' ').OrderBy(w => w.Length));`,
    imports: ["sort"],
  },
  {
    s: "binary-search",
    t: "Binary search",
    d: "medium",
    g: ["sorting", "searching"],
    x: [
      "The first line holds n and a value x. The second line holds n different integers in increasing order.",
      "Print the position of x in the list, counting from 0, or `-1` if it is not there. Use binary search: look at the middle and discard half each time.",
    ],
    ex: ["5 7\n1 3 7 9 11", "4 5\n1 2 3 4"],
    hid: ["1 4\n4", "1 3\n4", "6 1\n1 2 3 4 5 6", "6 6\n1 2 3 4 5 6", "7 -3\n-9 -5 -3 0 2 8 20"],
    h: [
      "Keep a `low` and a `high` end of the part still to search.",
      "Look at the middle element: if it is too small move `low` up, if too big move `high` down.",
      "Stop with -1 when `low` passes `high`.",
    ],
    m: ["Setting `low = mid` instead of `mid + 1`, which can loop forever."],
    py: r`n, x = ints(lines[0])
v = ints(lines[1])
low, high = 0, n - 1
while low <= high:
  mid = (low + high) // 2
  if v[mid] == x:
    return str(mid)
  if v[mid] < x:
    low = mid + 1
  else:
    high = mid - 1
return "-1"`,
    go: r`h := ints(lines[0])
n, x := h[0], h[1]
v := ints(lines[1])
low, high := 0, n-1
for low <= high {
  mid := (low + high) / 2
  if v[mid] == x {
    return strconv.Itoa(mid)
  }
  if v[mid] < x {
    low = mid + 1
  } else {
    high = mid - 1
  }
}
return "-1"`,
    java: r`int[] h = ints(lines.get(0));
int n = h[0], x = h[1];
int[] v = ints(lines.get(1));
int low = 0, high = n - 1;
while (low <= high) {
  int mid = (low + high) / 2;
  if (v[mid] == x) return String.valueOf(mid);
  if (v[mid] < x) low = mid + 1;
  else high = mid - 1;
}
return "-1";`,
    cs: r`var h = Ints(lines[0]);
int n = h[0], x = h[1];
var v = Ints(lines[1]);
int low = 0, high = n - 1;
while (low <= high)
{
  int mid = (low + high) / 2;
  if (v[mid] == x) return mid.ToString();
  if (v[mid] < x) low = mid + 1;
  else high = mid - 1;
}
return "-1";`,
  },
  {
    s: "insert-position",
    t: "Where would it go",
    d: "medium",
    g: ["sorting", "searching"],
    x: [
      "The first line holds n and a value x. The second line holds n integers in increasing order (repeats allowed).",
      "Print the position of the first number that is at least x, counting from 0. If every number is smaller, print n.",
    ],
    ex: ["5 4\n1 3 5 6 8", "3 10\n1 2 3"],
    hid: ["1 1\n1", "4 2\n2 2 2 2", "4 0\n1 2 3 4", "6 5\n1 2 5 5 5 9", "5 7\n1 3 5 6 8"],
    h: [
      "Binary search still works: you want the first position where `v[i] >= x`.",
      "If `v[mid] < x`, the answer is to the right of mid; otherwise mid could be the answer.",
      "Search the half-open range `[0, n)` and stop when `low == high`.",
    ],
    m: ["Returning any matching position rather than the first one when numbers repeat."],
    py: r`n, x = ints(lines[0])
v = ints(lines[1])
low, high = 0, n
while low < high:
  mid = (low + high) // 2
  if v[mid] < x:
    low = mid + 1
  else:
    high = mid
return str(low)`,
    go: r`h := ints(lines[0])
n, x := h[0], h[1]
v := ints(lines[1])
low, high := 0, n
for low < high {
  mid := (low + high) / 2
  if v[mid] < x {
    low = mid + 1
  } else {
    high = mid
  }
}
return strconv.Itoa(low)`,
    java: r`int[] h = ints(lines.get(0));
int n = h[0], x = h[1];
int[] v = ints(lines.get(1));
int low = 0, high = n;
while (low < high) {
  int mid = (low + high) / 2;
  if (v[mid] < x) low = mid + 1;
  else high = mid;
}
return String.valueOf(low);`,
    cs: r`var h = Ints(lines[0]);
int n = h[0], x = h[1];
var v = Ints(lines[1]);
int low = 0, high = n;
while (low < high)
{
  int mid = (low + high) / 2;
  if (v[mid] < x) low = mid + 1;
  else high = mid;
}
return low.ToString();`,
  },
  {
    s: "kth-smallest",
    t: "k-th smallest",
    d: "easy",
    g: ["sorting", "lists"],
    x: [
      "The first line holds n and k. The second line holds n integers.",
      "Print the k-th smallest number, where k = 1 is the smallest. Repeated numbers count each time.",
    ],
    ex: ["5 2\n7 3 9 1 5", "3 3\n4 4 4"],
    hid: ["1 1\n8", "4 4\n10 -10 20 -20", "6 1\n6 5 4 3 2 1", "5 3\n2 2 3 3 1"],
    h: [
      "Sort the numbers in increasing order.",
      "Positions count from 0, so the k-th smallest is at position `k - 1`.",
      "Equal numbers take up separate places in the sorted list.",
    ],
    m: ["Using position k instead of `k - 1`."],
    py: r`n, k = ints(lines[0])
return str(sorted(ints(lines[1]))[k - 1])`,
    go: r`k := ints(lines[0])[1]
v := ints(lines[1])
sort.Ints(v)
return strconv.Itoa(v[k-1])`,
    java: r`int k = ints(lines.get(0))[1];
int[] v = ints(lines.get(1));
Arrays.sort(v);
return String.valueOf(v[k - 1]);`,
    cs: r`int k = Ints(lines[0])[1];
return Ints(lines[1]).OrderBy(x => x).ElementAt(k - 1).ToString();`,
    imports: ["sort"],
  },
  {
    s: "sort-names-alphabetically",
    t: "Sort names alphabetically",
    d: "easy",
    g: ["sorting", "strings"],
    x: [
      "The input is one line of lowercase words separated by single spaces.",
      "Print them in alphabetical order, separated by spaces.",
    ],
    ex: ["pear apple fig", "b a"],
    hid: ["solo", "cab ca c", "dog cat dog ant", "zz zy zx"],
    h: [
      "Split the line into words.",
      "Sort them as text.",
      "Words that share a start compare by their next letter; a shorter word comes first.",
    ],
    m: ["Sorting by length instead of alphabetically."],
    py: r`return " ".join(sorted(lines[0].split()))`,
    go: r`words := strings.Fields(lines[0])
sort.Strings(words)
return strings.Join(words, " ")`,
    java: r`String[] words = lines.get(0).split(" ");
Arrays.sort(words);
return String.join(" ", words);`,
    cs: r`return string.Join(" ", lines[0].Split(' ').OrderBy(w => w, StringComparer.Ordinal));`,
    imports: ["sort"],
  },
  {
    s: "leaderboard",
    t: "Leaderboard",
    d: "medium",
    g: ["sorting", "records"],
    x: [
      "The first line is n. Each of the next n lines is a name and a score, separated by a space.",
      "Print the leaderboard: highest score first, and names in alphabetical order when scores tie. Each line is `name score`.",
    ],
    ex: ["3\nasha 80\nravi 95\nmeena 80", "1\nzed 5"],
    hid: ["2\nb 1\na 1", "4\ndev 10\neli 20\nfay 20\nabe 10", "3\nx 0\ny 100\nz 50"],
    h: [
      "Read each line into a name and a score.",
      "Sort with two keys: the score from high to low, then the name from A to Z.",
      "Print each record as `name score`.",
    ],
    m: ["Comparing the scores as text, so `100` sorts below `95`."],
    py: r`rows = [(parts[0], int(parts[1])) for parts in (line.split() for line in lines[1:])]
rows.sort(key=lambda r: (-r[1], r[0]))
return "\n".join(f"{name} {score}" for name, score in rows)`,
    go: r`type row struct {
  name  string
  score int
}
var rows []row
for _, line := range lines[1:] {
  f := strings.Fields(line)
  score, _ := strconv.Atoi(f[1])
  rows = append(rows, row{f[0], score})
}
sort.Slice(rows, func(i, j int) bool {
  if rows[i].score != rows[j].score {
    return rows[i].score > rows[j].score
  }
  return rows[i].name < rows[j].name
})
var out []string
for _, r := range rows {
  out = append(out, fmt.Sprintf("%s %d", r.name, r.score))
}
return strings.Join(out, "\n")`,
    java: r`List<String[]> rows = new ArrayList<>();
for (int i = 1; i < lines.size(); i++) rows.add(lines.get(i).split(" "));
rows.sort((a, b) -> {
  int sa = Integer.parseInt(a[1]), sb = Integer.parseInt(b[1]);
  return sa != sb ? Integer.compare(sb, sa) : a[0].compareTo(b[0]);
});
List<String> out = new ArrayList<>();
for (String[] r : rows) out.add(r[0] + " " + r[1]);
return String.join("\n", out);`,
    cs: r`var rows = lines.Skip(1).Select(l => l.Split(' ')).Select(f => (name: f[0], score: int.Parse(f[1])));
return string.Join("\n", rows.OrderByDescending(r => r.score).ThenBy(r => r.name, StringComparer.Ordinal).Select(r => $"{r.name} {r.score}"));`,
    imports: ["sort"],
  },
  {
    s: "median",
    t: "Median",
    d: "medium",
    g: ["sorting", "lists"],
    x: [
      "The first line is n; the second holds n non-negative integers.",
      "Print the median: the middle number once sorted. When n is even, it is the average of the two middle numbers, written as a whole number or with `.5` (for example `2.5`).",
    ],
    ex: ["5\n9 1 5 3 7", "4\n1 2 3 4"],
    hid: ["1\n6", "2\n4 6", "2\n0 1", "6\n10 20 30 40 50 60", "3\n5 5 5"],
    h: [
      "Sort the numbers first.",
      "For an odd n, take the middle item.",
      "For an even n, add the two middle items; if the sum is even print half of it, otherwise print half rounded down followed by `.5`.",
    ],
    m: ["Taking only the lower of the two middle numbers when n is even."],
    py: r`v = sorted(ints(lines[1]))
n = len(v)
if n % 2:
  return str(v[n // 2])
s = v[n // 2 - 1] + v[n // 2]
return str(s // 2) if s % 2 == 0 else f"{s // 2}.5"`,
    go: r`v := ints(lines[1])
sort.Ints(v)
n := len(v)
if n%2 == 1 {
  return strconv.Itoa(v[n/2])
}
s := v[n/2-1] + v[n/2]
if s%2 == 0 {
  return strconv.Itoa(s / 2)
}
return strconv.Itoa(s/2) + ".5"`,
    java: r`int[] v = ints(lines.get(1));
Arrays.sort(v);
int n = v.length;
if (n % 2 == 1) return String.valueOf(v[n / 2]);
int s = v[n / 2 - 1] + v[n / 2];
return s % 2 == 0 ? String.valueOf(s / 2) : (s / 2) + ".5";`,
    cs: r`var v = Ints(lines[1]).OrderBy(x => x).ToArray();
int n = v.Length;
if (n % 2 == 1) return v[n / 2].ToString();
int s = v[n / 2 - 1] + v[n / 2];
return s % 2 == 0 ? (s / 2).ToString() : (s / 2) + ".5";`,
    imports: ["sort"],
  },
  {
    s: "count-inversions",
    t: "Count the inversions",
    d: "medium",
    g: ["sorting", "lists"],
    x: [
      "The first line is n (at most 2000); the second holds n integers.",
      "An inversion is a pair of positions `i < j` where the number at `i` is bigger than the number at `j`. Print how many inversions there are.",
    ],
    ex: ["5\n2 4 1 3 5", "3\n1 2 3"],
    hid: ["1\n9", "4\n4 3 2 1", "5\n1 1 1 1 1", "6\n3 1 2 3 1 2"],
    h: [
      "Check every pair of positions, with `i` before `j`.",
      "Count the pairs where `v[i] > v[j]`.",
      "Equal numbers are not an inversion.",
    ],
    m: ["Counting pairs where `v[i] >= v[j]`, which includes equal numbers."],
    py: r`v = ints(lines[1])
count = 0
for i in range(len(v)):
  for j in range(i + 1, len(v)):
    if v[i] > v[j]:
      count += 1
return str(count)`,
    go: r`v := ints(lines[1])
count := 0
for i := 0; i < len(v); i++ {
  for j := i + 1; j < len(v); j++ {
    if v[i] > v[j] {
      count++
    }
  }
}
return strconv.Itoa(count)`,
    java: r`int[] v = ints(lines.get(1));
int count = 0;
for (int i = 0; i < v.length; i++)
  for (int j = i + 1; j < v.length; j++)
    if (v[i] > v[j]) count++;
return String.valueOf(count);`,
    cs: r`var v = Ints(lines[1]);
int count = 0;
for (int i = 0; i < v.Length; i++)
  for (int j = i + 1; j < v.Length; j++)
    if (v[i] > v[j]) count++;
return count.ToString();`,
  },
  {
    s: "merge-intervals",
    t: "Merge overlapping ranges",
    d: "hard",
    g: ["sorting", "records"],
    x: [
      "The first line is n. Each of the next n lines holds the start and end of a range, as two integers.",
      "Merge ranges that overlap or touch (the next one starts at or before the end of the current one). Print the merged ranges in order of start, one per line, as `start end`.",
    ],
    ex: ["3\n1 3\n2 6\n8 10", "2\n1 4\n4 5"],
    hid: [
      "1\n5 7",
      "3\n8 10\n1 2\n3 4",
      "4\n1 10\n2 3\n4 5\n6 7",
      "3\n1 2\n3 4\n5 6",
      "2\n5 6\n1 9",
    ],
    h: [
      "Sort the ranges by their start.",
      "Keep a current range; look at each next range.",
      "If it starts at or before the current end, extend the end to the larger end; otherwise print the current range and start a new one.",
    ],
    m: ["Not sorting first, so out-of-order ranges are never merged."],
    py: r`ranges = sorted(tuple(ints(line)) for line in lines[1:])
merged = [list(ranges[0])]
for a, b in ranges[1:]:
  if a <= merged[-1][1]:
    merged[-1][1] = max(merged[-1][1], b)
  else:
    merged.append([a, b])
return "\n".join(f"{a} {b}" for a, b in merged)`,
    go: r`var ranges [][2]int
for _, line := range lines[1:] {
  v := ints(line)
  ranges = append(ranges, [2]int{v[0], v[1]})
}
sort.Slice(ranges, func(i, j int) bool { return ranges[i][0] < ranges[j][0] })
merged := [][2]int{ranges[0]}
for _, r := range ranges[1:] {
  last := &merged[len(merged)-1]
  if r[0] <= last[1] {
    if r[1] > last[1] {
      last[1] = r[1]
    }
  } else {
    merged = append(merged, r)
  }
}
var out []string
for _, r := range merged {
  out = append(out, fmt.Sprintf("%d %d", r[0], r[1]))
}
return strings.Join(out, "\n")`,
    java: r`List<int[]> ranges = new ArrayList<>();
for (int i = 1; i < lines.size(); i++) ranges.add(ints(lines.get(i)));
ranges.sort((a, b) -> Integer.compare(a[0], b[0]));
List<int[]> merged = new ArrayList<>();
merged.add(ranges.get(0).clone());
for (int i = 1; i < ranges.size(); i++) {
  int[] last = merged.get(merged.size() - 1);
  int[] r = ranges.get(i);
  if (r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
  else merged.add(r.clone());
}
List<String> out = new ArrayList<>();
for (int[] r : merged) out.add(r[0] + " " + r[1]);
return String.join("\n", out);`,
    cs: r`var ranges = lines.Skip(1).Select(l => Ints(l)).OrderBy(r => r[0]).ToList();
var merged = new List<int[]> { (int[])ranges[0].Clone() };
foreach (var r in ranges.Skip(1))
{
  var last = merged[^1];
  if (r[0] <= last[1]) last[1] = Math.Max(last[1], r[1]);
  else merged.Add((int[])r.Clone());
}
return string.Join("\n", merged.Select(r => $"{r[0]} {r[1]}"));`,
    imports: ["sort"],
  },
  {
    s: "top-three-scores",
    t: "Top three scores",
    d: "easy",
    g: ["sorting", "lists"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print the three largest different values, biggest first, separated by spaces. If there are fewer than three different values, print all of them.",
    ],
    ex: ["6\n50 90 70 90 80 60", "2\n5 5"],
    hid: ["1\n3", "5\n1 2 3 4 5", "4\n-1 -1 -2 -3", "7\n10 10 9 9 8 8 7"],
    h: [
      "Remove repeated values first.",
      "Sort what is left from the biggest down.",
      "Take at most the first three.",
    ],
    m: ["Printing repeated values, so `90 90 80` instead of `90 80 70`."],
    py: r`v = sorted(set(ints(lines[1])), reverse=True)[:3]
return " ".join(map(str, v))`,
    go: r`seen := map[int]bool{}
var v []int
for _, x := range ints(lines[1]) {
  if !seen[x] {
    seen[x] = true
    v = append(v, x)
  }
}
sort.Sort(sort.Reverse(sort.IntSlice(v)))
if len(v) > 3 {
  v = v[:3]
}
var out []string
for _, x := range v {
  out = append(out, strconv.Itoa(x))
}
return strings.Join(out, " ")`,
    java: r`return Arrays.stream(ints(lines.get(1))).boxed().distinct().sorted(Comparator.reverseOrder()).limit(3).map(String::valueOf).collect(Collectors.joining(" "));`,
    cs: r`return string.Join(" ", Ints(lines[1]).Distinct().OrderByDescending(x => x).Take(3));`,
    imports: ["sort"],
  },
  {
    s: "closest-to-target",
    t: "Closest to the target",
    d: "medium",
    g: ["sorting", "searching"],
    x: [
      "The first line holds n and a target. The second line holds n integers.",
      "Print the number closest to the target. If two numbers are equally close, print the smaller.",
    ],
    ex: ["4 10\n3 8 12 20", "3 5\n4 6 100"],
    hid: ["1 0\n9", "4 0\n-3 3 7 -7", "5 50\n10 20 30 40 45", "3 7\n7 8 6"],
    h: [
      "Measure each number's distance to the target: the absolute difference.",
      "Keep the number with the smallest distance so far.",
      "On a tie in distance, prefer the smaller number.",
    ],
    m: ["Keeping the first closest number, which is not always the smaller one on a tie."],
    py: r`n, target = ints(lines[0])
return str(min(ints(lines[1]), key=lambda x: (abs(x - target), x)))`,
    go: r`target := ints(lines[0])[1]
v := ints(lines[1])
abs := func(x int) int {
  if x < 0 {
    return -x
  }
  return x
}
best := v[0]
for _, x := range v[1:] {
  if abs(x-target) < abs(best-target) || (abs(x-target) == abs(best-target) && x < best) {
    best = x
  }
}
return strconv.Itoa(best)`,
    java: r`int target = ints(lines.get(0))[1];
int best = Integer.MAX_VALUE;
for (int x : ints(lines.get(1))) {
  if (best == Integer.MAX_VALUE || Math.abs(x - target) < Math.abs(best - target)
      || (Math.abs(x - target) == Math.abs(best - target) && x < best)) best = x;
}
return String.valueOf(best);`,
    cs: r`int target = Ints(lines[0])[1];
return Ints(lines[1]).OrderBy(x => Math.Abs(x - target)).ThenBy(x => x).First().ToString();`,
  },
  {
    s: "largest-gap",
    t: "Largest gap",
    d: "medium",
    g: ["sorting", "lists"],
    x: [
      "The first line is n (at least 2); the second holds n integers.",
      "Put the numbers in increasing order and print the largest difference between two neighbours.",
    ],
    ex: ["4\n1 9 3 4", "2\n5 5"],
    hid: ["2\n0 100", "5\n10 20 30 40 50", "6\n-5 5 -10 10 0 1", "3\n7 7 8"],
    h: [
      "Sort the numbers first; then the biggest gap is always between neighbours.",
      "Compare each number with the one before it.",
      "Keep the largest difference you see.",
    ],
    m: ["Taking the difference between the largest and smallest instead of between neighbours."],
    py: r`v = sorted(ints(lines[1]))
return str(max(v[i + 1] - v[i] for i in range(len(v) - 1)))`,
    go: r`v := ints(lines[1])
sort.Ints(v)
best := 0
for i := 1; i < len(v); i++ {
  if v[i]-v[i-1] > best {
    best = v[i] - v[i-1]
  }
}
return strconv.Itoa(best)`,
    java: r`int[] v = ints(lines.get(1));
Arrays.sort(v);
int best = 0;
for (int i = 1; i < v.length; i++) best = Math.max(best, v[i] - v[i - 1]);
return String.valueOf(best);`,
    cs: r`var v = Ints(lines[1]).OrderBy(x => x).ToArray();
int best = 0;
for (int i = 1; i < v.Length; i++) best = Math.Max(best, v[i] - v[i - 1]);
return best.ToString();`,
    imports: ["sort"],
  },
  {
    s: "sort-by-frequency",
    t: "Sort by frequency",
    d: "hard",
    g: ["sorting", "counting"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print the numbers so that the most frequent come first, each repeated as many times as it appears. Numbers with the same frequency are ordered from smallest to largest.",
    ],
    ex: ["6\n4 5 6 5 4 4", "4\n3 1 2 2"],
    hid: ["1\n9", "5\n1 2 3 4 5", "7\n8 8 7 7 9 9 9", "6\n-1 -1 2 2 -3 -3"],
    h: [
      "Count how often each number appears.",
      "Sort the numbers by count (largest first), then by value (smallest first).",
      "Because equal numbers have equal counts, they end up together.",
    ],
    m: ["Sorting by count only, so numbers with equal counts get mixed together."],
    py: r`v = ints(lines[1])
counts = {}
for x in v:
  counts[x] = counts.get(x, 0) + 1
return " ".join(map(str, sorted(v, key=lambda x: (-counts[x], x))))`,
    go: r`v := ints(lines[1])
counts := map[int]int{}
for _, x := range v {
  counts[x]++
}
sort.Slice(v, func(i, j int) bool {
  if counts[v[i]] != counts[v[j]] {
    return counts[v[i]] > counts[v[j]]
  }
  return v[i] < v[j]
})
var out []string
for _, x := range v {
  out = append(out, strconv.Itoa(x))
}
return strings.Join(out, " ")`,
    java: r`int[] v = ints(lines.get(1));
Map<Integer, Integer> counts = new HashMap<>();
for (int x : v) counts.merge(x, 1, Integer::sum);
return Arrays.stream(v).boxed()
    .sorted((a, b) -> counts.get(a).equals(counts.get(b)) ? Integer.compare(a, b) : Integer.compare(counts.get(b), counts.get(a)))
    .map(String::valueOf).collect(Collectors.joining(" "));`,
    cs: r`var v = Ints(lines[1]);
var counts = v.GroupBy(x => x).ToDictionary(g => g.Key, g => g.Count());
return string.Join(" ", v.OrderByDescending(x => counts[x]).ThenBy(x => x));`,
    imports: ["sort"],
  },
  {
    s: "evens-before-odds",
    t: "Evens before odds",
    d: "easy",
    g: ["sorting", "lists"],
    x: [
      "The first line is n; the second holds n non-negative integers.",
      "Print the even numbers first in increasing order, then the odd numbers in increasing order.",
    ],
    ex: ["6\n5 2 8 1 4 3", "3\n7 9 11"],
    hid: ["1\n0", "4\n2 4 6 8", "5\n9 8 7 6 5", "6\n10 3 10 3 0 1"],
    h: [
      "Split the numbers into two lists: even and odd.",
      "Sort each list.",
      "Print the even list followed by the odd list.",
    ],
    m: ["Sorting everything together, which mixes evens and odds."],
    py: r`v = ints(lines[1])
evens = sorted(x for x in v if x % 2 == 0)
odds = sorted(x for x in v if x % 2 == 1)
return " ".join(map(str, evens + odds))`,
    go: r`var evens, odds []int
for _, x := range ints(lines[1]) {
  if x%2 == 0 {
    evens = append(evens, x)
  } else {
    odds = append(odds, x)
  }
}
sort.Ints(evens)
sort.Ints(odds)
var out []string
for _, x := range append(evens, odds...) {
  out = append(out, strconv.Itoa(x))
}
return strings.Join(out, " ")`,
    java: r`int[] v = ints(lines.get(1));
List<Integer> all = new ArrayList<>();
Arrays.stream(v).filter(x -> x % 2 == 0).sorted().forEach(all::add);
Arrays.stream(v).filter(x -> x % 2 == 1).sorted().forEach(all::add);
return all.stream().map(String::valueOf).collect(Collectors.joining(" "));`,
    cs: r`var v = Ints(lines[1]);
var all = v.Where(x => x % 2 == 0).OrderBy(x => x).Concat(v.Where(x => x % 2 == 1).OrderBy(x => x));
return string.Join(" ", all);`,
    imports: ["sort"],
  },
];
