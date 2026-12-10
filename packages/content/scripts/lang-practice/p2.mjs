import { r } from "./kit.mjs";

// Section 2: strings (15) and lists (15)
export const P2 = [
  {
    s: "reverse-text",
    t: "Reverse a line of text",
    d: "easy",
    g: ["strings", "loops"],
    x: [
      "The input is one line of text (letters, digits and spaces).",
      "Print the same line backwards.",
    ],
    ex: ["hello", "Witness learns"],
    hid: ["a", "racecar", "one two  three", "12345"],
    h: [
      "Walk the characters from the last to the first.",
      "Many languages can reverse a string in one call; otherwise build the answer with a loop.",
      "Spaces are characters too, so they get reversed with everything else.",
    ],
    m: ["Reversing the order of the words instead of the characters."],
    py: r`return lines[0][::-1]`,
    go: r`s := lines[0]
out := make([]byte, len(s))
for i := 0; i < len(s); i++ {
  out[len(s)-1-i] = s[i]
}
return string(out)`,
    java: r`return new StringBuilder(lines.get(0)).reverse().toString();`,
    cs: r`var chars = lines[0].ToCharArray();
Array.Reverse(chars);
return new string(chars);`,
  },
  {
    s: "count-vowels",
    t: "Count the vowels",
    d: "easy",
    g: ["strings", "loops"],
    x: [
      "The input is one line of text.",
      "Print how many vowels it has: `a`, `e`, `i`, `o` and `u`, in capitals or lowercase.",
    ],
    ex: ["Hello World", "rhythm"],
    hid: ["AEIOU", "aeiou bcd", "Programming is fun", "xyz"],
    h: [
      "Look at each character in turn.",
      "Change it to lowercase before you test it.",
      "Test whether it is one of the five vowels and add one to the count if it is.",
    ],
    m: ["Counting only lowercase vowels, so `AEIOU` gives 0."],
    py: r`return str(sum(1 for c in lines[0].lower() if c in "aeiou"))`,
    go: r`count := 0
for _, c := range strings.ToLower(lines[0]) {
  if strings.ContainsRune("aeiou", c) {
    count++
  }
}
return strconv.Itoa(count)`,
    java: r`int count = 0;
for (char c : lines.get(0).toLowerCase().toCharArray()) if ("aeiou".indexOf(c) >= 0) count++;
return String.valueOf(count);`,
    cs: r`return lines[0].ToLower().Count(c => "aeiou".Contains(c)).ToString();`,
  },
  {
    s: "palindrome-text",
    t: "Palindrome sentence",
    d: "medium",
    g: ["strings", "loops"],
    x: [
      "The input is one line of text.",
      "Ignore everything that is not a letter, and ignore capitals. Print `yes` if the letters read the same forwards and backwards, otherwise `no`.",
    ],
    ex: ["A man, a plan, a canal: Panama", "Hello"],
    hid: ["Was it a car or a cat I saw?", "No lemon, no melon", "ab", "x", "Madam"],
    h: [
      "First build a clean version: keep only letters, all lowercase.",
      "Then compare the clean text with itself reversed.",
      "Test a character with the language's own `is letter` function.",
    ],
    m: ["Comparing the original text, so spaces and commas make a true palindrome fail."],
    py: r`clean = [c.lower() for c in lines[0] if c.isalpha()]
return "yes" if clean == clean[::-1] else "no"`,
    go: r`var clean []rune
for _, c := range strings.ToLower(lines[0]) {
  if c >= 'a' && c <= 'z' {
    clean = append(clean, c)
  }
}
for i, j := 0, len(clean)-1; i < j; i, j = i+1, j-1 {
  if clean[i] != clean[j] {
    return "no"
  }
}
return "yes"`,
    java: r`StringBuilder clean = new StringBuilder();
for (char c : lines.get(0).toCharArray()) if (Character.isLetter(c)) clean.append(Character.toLowerCase(c));
return clean.toString().equals(clean.reverse().toString()) ? "yes" : "no";`,
    cs: r`var clean = new string(lines[0].Where(char.IsLetter).Select(char.ToLower).ToArray());
return clean == new string(clean.Reverse().ToArray()) ? "yes" : "no";`,
  },
  {
    s: "count-words",
    t: "Count the words",
    d: "easy",
    g: ["strings", "splitting"],
    x: [
      "The input is one line of words separated by one or more spaces.",
      "Print how many words there are.",
    ],
    ex: ["the quick brown fox", "one"],
    hid: ["a  b   c", "  spaced   out  ", "many many many many many"],
    h: [
      "Split the line into words.",
      "Use the splitting that skips empty pieces, so double spaces do not make extra words.",
      "Count the pieces.",
    ],
    m: ["Counting the spaces and adding one, which goes wrong with double spaces."],
    py: r`return str(len(lines[0].split()))`,
    go: r`return strconv.Itoa(len(strings.Fields(lines[0])))`,
    java: r`return String.valueOf(lines.get(0).trim().split("\\s+").length);`,
    cs: r`return lines[0].Split(' ', StringSplitOptions.RemoveEmptyEntries).Length.ToString();`,
  },
  {
    s: "capitalize-words",
    t: "Capitalize each word",
    d: "easy",
    g: ["strings", "splitting"],
    x: [
      "The input is one line of words separated by single spaces.",
      "Print it with the first letter of each word in capitals and the rest in lowercase.",
    ],
    ex: ["hello wORLD", "the quick brown fox"],
    hid: ["a", "ALL CAPS HERE", "mIxEd CaSe wOrDs", "x y z"],
    h: [
      "Split the line into words, fix each word, and join them back with spaces.",
      "Fix a word by taking its first letter in capitals and the rest in lowercase.",
      "Words of one letter have no 'rest': take care with the slice.",
    ],
    m: ["Only capitalizing the first word of the line."],
    py: r`return " ".join(w[:1].upper() + w[1:].lower() for w in lines[0].split(" "))`,
    go: r`words := strings.Split(lines[0], " ")
for i, w := range words {
  words[i] = strings.ToUpper(w[:1]) + strings.ToLower(w[1:])
}
return strings.Join(words, " ")`,
    java: r`String[] words = lines.get(0).split(" ");
for (int i = 0; i < words.length; i++)
  words[i] = words[i].substring(0, 1).toUpperCase() + words[i].substring(1).toLowerCase();
return String.join(" ", words);`,
    cs: r`var words = lines[0].Split(' ').Select(w => char.ToUpper(w[0]) + w.Substring(1).ToLower());
return string.Join(" ", words);`,
  },
  {
    s: "longest-word",
    t: "Longest word",
    d: "easy",
    g: ["strings", "splitting"],
    x: [
      "The input is one line of words separated by single spaces.",
      "Print the longest word. If several share the longest length, print the first.",
    ],
    ex: ["I love programming in Go", "cat dog bat"],
    hid: ["a", "alpha beta gamma delta", "tiny enormous huge", "xx yy zz"],
    h: [
      "Remember the best word so far.",
      "Replace it only when a word is strictly longer.",
      "Strictly longer, not longer-or-equal, keeps the first of a tie.",
    ],
    m: ["Using `>=` when comparing lengths, which returns the last of a tie."],
    py: r`best = ""
for w in lines[0].split():
  if len(w) > len(best):
    best = w
return best`,
    go: r`best := ""
for _, w := range strings.Fields(lines[0]) {
  if len(w) > len(best) {
    best = w
  }
}
return best`,
    java: r`String best = "";
for (String w : lines.get(0).split(" ")) if (w.length() > best.length()) best = w;
return best;`,
    cs: r`string best = "";
foreach (var w in lines[0].Split(' ')) if (w.Length > best.Length) best = w;
return best;`,
  },
  {
    s: "most-common-letter",
    t: "Most common letter",
    d: "medium",
    g: ["strings", "counting"],
    x: [
      "The input is one line of text.",
      "Count only the letters `a` to `z`, ignoring capitals. Print the letter that appears most; if several tie, print the one that comes first in the alphabet.",
    ],
    ex: ["hello world", "abcabc"],
    hid: ["Mississippi", "zzz aaa", "a", "The Quick Brown Fox Jumps"],
    h: [
      "Keep 26 counters, one for each letter.",
      "Go through the text and add one to the letter's counter.",
      "Scan the counters from `a` to `z` and keep the first letter with the highest count.",
    ],
    m: [
      "Counting with a map and returning whichever letter it lists first, so ties come out random.",
    ],
    py: r`counts = [0] * 26
for c in lines[0].lower():
  if "a" <= c <= "z":
    counts[ord(c) - 97] += 1
return chr(97 + counts.index(max(counts)))`,
    go: r`counts := make([]int, 26)
for _, c := range strings.ToLower(lines[0]) {
  if c >= 'a' && c <= 'z' {
    counts[c-'a']++
  }
}
best := 0
for i, n := range counts {
  if n > counts[best] {
    best = i
  }
}
return string(rune('a' + best))`,
    java: r`int[] counts = new int[26];
for (char c : lines.get(0).toLowerCase().toCharArray()) if (c >= 'a' && c <= 'z') counts[c - 'a']++;
int best = 0;
for (int i = 1; i < 26; i++) if (counts[i] > counts[best]) best = i;
return String.valueOf((char) ('a' + best));`,
    cs: r`var counts = new int[26];
foreach (var c in lines[0].ToLower()) if (c >= 'a' && c <= 'z') counts[c - 'a']++;
int best = 0;
for (int i = 1; i < 26; i++) if (counts[i] > counts[best]) best = i;
return ((char)('a' + best)).ToString();`,
  },
  {
    s: "remove-spaces",
    t: "Remove the spaces",
    d: "easy",
    g: ["strings", "loops"],
    x: ["The input is one line of text.", "Print it with every space removed."],
    ex: ["a b c", "hello world"],
    hid: ["nospaces", "  lead and trail  ", "a  b   c    d"],
    h: [
      "Build a new string and add every character that is not a space.",
      "Or use the language's replace function.",
      "Remember that leading and trailing spaces go too.",
    ],
    m: ["Trimming the ends only, which leaves the spaces in the middle."],
    py: r`return lines[0].replace(" ", "")`,
    go: r`return strings.ReplaceAll(lines[0], " ", "")`,
    java: r`return lines.get(0).replace(" ", "");`,
    cs: r`return lines[0].Replace(" ", "");`,
  },
  {
    s: "anagram-check",
    t: "Anagram check",
    d: "medium",
    g: ["strings", "counting"],
    x: [
      "The input is two lines of text.",
      "Two lines are anagrams when they use the same letters the same number of times. Ignore spaces and capitals. Print `yes` or `no`.",
    ],
    ex: ["listen\nsilent", "apple\npale"],
    hid: ["Dormitory\ndirty room", "aab\nabb", "a\na", "Astronomer\nMoon starer", "abc\nabcd"],
    h: [
      "Clean both lines: lowercase and without spaces.",
      "Sort the letters of each; anagrams give identical results.",
      "Compare the two sorted strings.",
    ],
    m: ["Only comparing the lengths of the two lines."],
    py: r`clean = lambda s: sorted(s.lower().replace(" ", ""))
return "yes" if clean(lines[0]) == clean(lines[1]) else "no"`,
    go: r`clean := func(s string) string {
  letters := strings.Split(strings.ToLower(strings.ReplaceAll(s, " ", "")), "")
  sort.Strings(letters)
  return strings.Join(letters, "")
}
if clean(lines[0]) == clean(lines[1]) {
  return "yes"
}
return "no"`,
    java: r`java.util.function.Function<String, String> clean = s -> {
  char[] chars = s.toLowerCase().replace(" ", "").toCharArray();
  Arrays.sort(chars);
  return new String(chars);
};
return clean.apply(lines.get(0)).equals(clean.apply(lines.get(1))) ? "yes" : "no";`,
    cs: r`Func<string, string> clean = s => new string(s.ToLower().Replace(" ", "").OrderBy(c => c).ToArray());
return clean(lines[0]) == clean(lines[1]) ? "yes" : "no";`,
    imports: ["sort"],
  },
  {
    s: "caesar-shift",
    t: "Caesar shift",
    d: "medium",
    g: ["strings", "loops"],
    x: [
      "The first line is a shift k from 0 to 25. The second line is some text.",
      "Move every letter forward by k places in the alphabet, wrapping from `z` to `a`. Keep capitals as capitals. Leave every other character as it is.",
    ],
    ex: ["3\nabc xyz", "1\nHello, World!"],
    hid: ["0\nsame", "25\nabc", "13\nHello", "5\nZebra 123", "7\nA-b-C"],
    h: [
      "Handle lowercase and uppercase separately, each with its own starting letter.",
      "The new position is `(c - 'a' + k) % 26`, added back to `'a'`.",
      "Anything that is not a letter is copied unchanged.",
    ],
    m: ["Forgetting to wrap around, so `xyz` shifted by 3 runs past `z`."],
    py: r`k = int(lines[0])
out = []
for c in lines[1]:
  if "a" <= c <= "z":
    out.append(chr((ord(c) - 97 + k) % 26 + 97))
  elif "A" <= c <= "Z":
    out.append(chr((ord(c) - 65 + k) % 26 + 65))
  else:
    out.append(c)
return "".join(out)`,
    go: r`k := ints(lines[0])[0]
var out []byte
for _, c := range []byte(lines[1]) {
  switch {
  case c >= 'a' && c <= 'z':
    out = append(out, byte((int(c-'a')+k)%26)+'a')
  case c >= 'A' && c <= 'Z':
    out = append(out, byte((int(c-'A')+k)%26)+'A')
  default:
    out = append(out, c)
  }
}
return string(out)`,
    java: r`int k = ints(lines.get(0))[0];
StringBuilder out = new StringBuilder();
for (char c : lines.get(1).toCharArray()) {
  if (c >= 'a' && c <= 'z') out.append((char) ((c - 'a' + k) % 26 + 'a'));
  else if (c >= 'A' && c <= 'Z') out.append((char) ((c - 'A' + k) % 26 + 'A'));
  else out.append(c);
}
return out.toString();`,
    cs: r`int k = Ints(lines[0])[0];
var res = new StringBuilder();
foreach (var c in lines[1])
{
  if (c >= 'a' && c <= 'z') res.Append((char)((c - 'a' + k) % 26 + 'a'));
  else if (c >= 'A' && c <= 'Z') res.Append((char)((c - 'A' + k) % 26 + 'A'));
  else res.Append(c);
}
return res.ToString();`,
  },
  {
    s: "count-substring",
    t: "Count a pattern",
    d: "medium",
    g: ["strings", "searching"],
    x: [
      "The first line is some text and the second line is a pattern.",
      "Print how many times the pattern appears in the text. Occurrences may overlap: `aa` appears 3 times in `aaaa`.",
    ],
    ex: ["banana\nana", "aaaa\naa"],
    hid: ["abc\nd", "abcabcabc\nabc", "aaaaa\naaa", "hello\nhello", "mississippi\nss"],
    h: [
      "Try every starting position in the text.",
      "At each position, check whether the pattern matches there.",
      "Move forward by one each time, not by the pattern's length, so overlaps are counted.",
    ],
    m: ["Jumping ahead by the pattern's length after a match, which skips overlapping matches."],
    py: r`text, pat = lines[0], lines[1]
count = 0
for i in range(len(text) - len(pat) + 1):
  if text[i:i + len(pat)] == pat:
    count += 1
return str(count)`,
    go: r`text, pat := lines[0], lines[1]
count := 0
for i := 0; i+len(pat) <= len(text); i++ {
  if text[i:i+len(pat)] == pat {
    count++
  }
}
return strconv.Itoa(count)`,
    java: r`String text = lines.get(0), pat = lines.get(1);
int count = 0;
for (int i = 0; i + pat.length() <= text.length(); i++)
  if (text.startsWith(pat, i)) count++;
return String.valueOf(count);`,
    cs: r`string text = lines[0], pat = lines[1];
int count = 0;
for (int i = 0; i + pat.Length <= text.Length; i++)
  if (string.CompareOrdinal(text, i, pat, 0, pat.Length) == 0) count++;
return count.ToString();`,
  },
  {
    s: "run-length-encode",
    t: "Compress repeated letters",
    d: "medium",
    g: ["strings", "loops"],
    x: [
      "The input is a line of lowercase letters.",
      "Write each run of the same letter as the letter and its length: `aabccc` becomes `a2b1c3`.",
    ],
    ex: ["aabccc", "abc"],
    hid: ["a", "aaaaaaaaaaaa", "abababab", "zzzyyx", "aabbaa"],
    h: [
      "Walk along the text and count how long the current run is.",
      "When the letter changes (or the text ends), add the letter and the count to the answer.",
      "The count is written even when it is 1.",
    ],
    m: ["Forgetting the last run, because nothing triggers it after the final letter."],
    py: r`s = lines[0]
out = []
i = 0
while i < len(s):
  j = i
  while j < len(s) and s[j] == s[i]:
    j += 1
  out.append(s[i] + str(j - i))
  i = j
return "".join(out)`,
    go: r`s := lines[0]
var out strings.Builder
for i := 0; i < len(s); {
  j := i
  for j < len(s) && s[j] == s[i] {
    j++
  }
  out.WriteByte(s[i])
  out.WriteString(strconv.Itoa(j - i))
  i = j
}
return out.String()`,
    java: r`String s = lines.get(0);
StringBuilder out = new StringBuilder();
int i = 0;
while (i < s.length()) {
  int j = i;
  while (j < s.length() && s.charAt(j) == s.charAt(i)) j++;
  out.append(s.charAt(i)).append(j - i);
  i = j;
}
return out.toString();`,
    cs: r`string s = lines[0];
var res = new StringBuilder();
int i = 0;
while (i < s.Length)
{
  int j = i;
  while (j < s.Length && s[j] == s[i]) j++;
  res.Append(s[i]).Append(j - i);
  i = j;
}
return res.ToString();`,
  },
  {
    s: "first-unique-letter",
    t: "First letter that appears once",
    d: "medium",
    g: ["strings", "counting"],
    x: [
      "The input is a line of lowercase letters.",
      "Print the first letter that appears only once in the whole line, or `none` if every letter repeats.",
    ],
    ex: ["swiss", "aabb"],
    hid: ["a", "abcabcd", "loveleetcode", "zzzz", "abbac"],
    h: [
      "Count how many times each letter appears.",
      "Then walk the text again from the start.",
      "The first letter whose count is exactly 1 is the answer.",
    ],
    m: [
      "Returning the letter with the lowest count in the alphabet instead of the first in the text.",
    ],
    py: r`s = lines[0]
for c in s:
  if s.count(c) == 1:
    return c
return "none"`,
    go: r`s := lines[0]
for _, c := range s {
  if strings.Count(s, string(c)) == 1 {
    return string(c)
  }
}
return "none"`,
    java: r`String s = lines.get(0);
for (char c : s.toCharArray()) if (s.indexOf(c) == s.lastIndexOf(c)) return String.valueOf(c);
return "none";`,
    cs: r`string s = lines[0];
foreach (var c in s) if (s.IndexOf(c) == s.LastIndexOf(c)) return c.ToString();
return "none";`,
  },
  {
    s: "swap-case",
    t: "Swap the case",
    d: "easy",
    g: ["strings", "loops"],
    x: [
      "The input is one line of text.",
      "Turn every capital letter into lowercase and every lowercase letter into a capital. Leave the rest alone.",
    ],
    ex: ["Hello World", "ABC def 123"],
    hid: ["a", "ALLCAPS", "lowercase", "MiXeD-CaSe!", "123"],
    h: [
      "Look at one character at a time.",
      "If it is uppercase, convert it down; if it is lowercase, convert it up.",
      "Other characters pass through unchanged.",
    ],
    m: ["Turning everything into capitals instead of swapping."],
    py: r`return lines[0].swapcase()`,
    go: r`out := []rune(lines[0])
for i, c := range out {
  if c >= 'a' && c <= 'z' {
    out[i] = c - 32
  } else if c >= 'A' && c <= 'Z' {
    out[i] = c + 32
  }
}
return string(out)`,
    java: r`StringBuilder out = new StringBuilder();
for (char c : lines.get(0).toCharArray()) {
  if (Character.isUpperCase(c)) out.append(Character.toLowerCase(c));
  else if (Character.isLowerCase(c)) out.append(Character.toUpperCase(c));
  else out.append(c);
}
return out.toString();`,
    cs: r`return new string(lines[0].Select(c => char.IsUpper(c) ? char.ToLower(c) : char.IsLower(c) ? char.ToUpper(c) : c).ToArray());`,
  },
  {
    s: "valid-brackets",
    t: "Balanced brackets",
    d: "medium",
    g: ["strings", "stack"],
    x: [
      "The input is a line made only of the characters `()[]{}`.",
      "Print `valid` if every bracket closes in the right order, otherwise `invalid`. An empty input does not occur.",
    ],
    ex: ["([]{})", "(]"],
    hid: ["()", "((", "))", "{[()]}", "([)]", "()[]{}", "{{{{}}}}"],
    h: [
      "Use a stack: push every opening bracket.",
      "On a closing bracket, the top of the stack must be its partner; pop it.",
      "At the end the stack must be empty.",
    ],
    m: ["Only counting opening and closing brackets, so `)(` looks valid."],
    py: r`pairs = {")": "(", "]": "[", "}": "{"}
stack = []
for c in lines[0].strip():
  if c in "([{":
    stack.append(c)
  elif not stack or stack.pop() != pairs[c]:
    return "invalid"
return "valid" if not stack else "invalid"`,
    go: r`pairs := map[rune]rune{')': '(', ']': '[', '}': '{'}
var stack []rune
for _, c := range lines[0] {
  if c == '(' || c == '[' || c == '{' {
    stack = append(stack, c)
  } else {
    if len(stack) == 0 || stack[len(stack)-1] != pairs[c] {
      return "invalid"
    }
    stack = stack[:len(stack)-1]
  }
}
if len(stack) == 0 {
  return "valid"
}
return "invalid"`,
    java: r`Deque<Character> stack = new ArrayDeque<>();
for (char c : lines.get(0).toCharArray()) {
  if (c == '(' || c == '[' || c == '{') {
    stack.push(c);
  } else {
    if (stack.isEmpty()) return "invalid";
    char open = stack.pop();
    if ((c == ')' && open != '(') || (c == ']' && open != '[') || (c == '}' && open != '{')) return "invalid";
  }
}
return stack.isEmpty() ? "valid" : "invalid";`,
    cs: r`var stack = new Stack<char>();
foreach (var c in lines[0])
{
  if (c == '(' || c == '[' || c == '{')
  {
    stack.Push(c);
  }
  else
  {
    if (stack.Count == 0) return "invalid";
    char open = stack.Pop();
    if ((c == ')' && open != '(') || (c == ']' && open != '[') || (c == '}' && open != '{')) return "invalid";
  }
}
return stack.Count == 0 ? "valid" : "invalid";`,
  },
  {
    s: "sum-of-list",
    t: "Sum of a list",
    d: "easy",
    g: ["lists", "loops"],
    x: [
      "The first line is n, how many numbers follow. The second line holds the n numbers.",
      "Print their sum.",
    ],
    ex: ["3\n1 2 3", "5\n10 20 30 40 50"],
    hid: ["1\n7", "4\n-1 -2 -3 -4", "6\n0 0 0 0 0 0", "3\n1000 2000 3000"],
    h: [
      "The numbers are on the second line: `ints(lines[1])`.",
      "Add them up in a loop.",
      "You can ignore n itself; the list already knows its length.",
    ],
    m: ["Reading the numbers from the first line, which only holds the count."],
    py: r`return str(sum(ints(lines[1])))`,
    go: r`total := 0
for _, x := range ints(lines[1]) {
  total += x
}
return strconv.Itoa(total)`,
    java: r`return String.valueOf(Arrays.stream(ints(lines.get(1))).sum());`,
    cs: r`return Ints(lines[1]).Sum().ToString();`,
  },
  {
    s: "largest-and-smallest",
    t: "Largest and smallest",
    d: "easy",
    g: ["lists", "loops"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print the largest, then the smallest, separated by a space.",
    ],
    ex: ["5\n3 9 1 7 4", "1\n8"],
    hid: ["3\n-5 -2 -9", "4\n2 2 2 2", "6\n100 -100 50 0 7 -7"],
    h: [
      "Start both answers with the first number.",
      "For each later number, update the largest or the smallest if it beats the current one.",
      "Print the largest first.",
    ],
    m: [
      "Starting both at 0, which breaks for lists with only negative numbers or only positive numbers.",
    ],
    py: r`v = ints(lines[1])
return f"{max(v)} {min(v)}"`,
    go: r`v := ints(lines[1])
hi, lo := v[0], v[0]
for _, x := range v {
  if x > hi {
    hi = x
  }
  if x < lo {
    lo = x
  }
}
return fmt.Sprintf("%d %d", hi, lo)`,
    java: r`int[] v = ints(lines.get(1));
return Arrays.stream(v).max().getAsInt() + " " + Arrays.stream(v).min().getAsInt();`,
    cs: r`var v = Ints(lines[1]);
return $"{v.Max()} {v.Min()}";`,
  },
  {
    s: "average-rounded-down",
    t: "Average, rounded down",
    d: "easy",
    g: ["lists", "arithmetic"],
    x: [
      "The first line is n; the second holds n non-negative integers.",
      "Print their average, rounded down to a whole number.",
    ],
    ex: ["4\n10 20 30 40", "3\n1 2 2"],
    hid: ["1\n9", "5\n0 0 0 0 1", "3\n99 100 100", "2\n7 8"],
    h: [
      "Add the numbers up, then divide by how many there are.",
      "Whole-number division already rounds down for non-negative numbers.",
      "Use the length of the list as the divisor.",
    ],
    m: ["Dividing by 2 or by a constant instead of the number of items."],
    py: r`v = ints(lines[1])
return str(sum(v) // len(v))`,
    go: r`v := ints(lines[1])
total := 0
for _, x := range v {
  total += x
}
return strconv.Itoa(total / len(v))`,
    java: r`int[] v = ints(lines.get(1));
return String.valueOf(Arrays.stream(v).sum() / v.length);`,
    cs: r`var v = Ints(lines[1]);
return (v.Sum() / v.Length).ToString();`,
  },
  {
    s: "second-largest",
    t: "Second largest",
    d: "medium",
    g: ["lists", "loops"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print the second largest distinct value. If there are fewer than two distinct values, print `none`.",
    ],
    ex: ["5\n4 9 1 9 6", "3\n5 5 5"],
    hid: ["2\n1 2", "4\n-1 -2 -3 -4", "1\n10", "6\n8 8 7 7 6 6"],
    h: [
      "Remove duplicates first, so equal values count once.",
      "Sort what is left from the largest down.",
      "If at least two values remain, the second one is the answer.",
    ],
    m: [
      "Returning the second item of the sorted list without removing duplicates, so `9 9 4` gives 9.",
    ],
    py: r`v = sorted(set(ints(lines[1])), reverse=True)
return str(v[1]) if len(v) > 1 else "none"`,
    go: r`seen := map[int]bool{}
var v []int
for _, x := range ints(lines[1]) {
  if !seen[x] {
    seen[x] = true
    v = append(v, x)
  }
}
sort.Sort(sort.Reverse(sort.IntSlice(v)))
if len(v) < 2 {
  return "none"
}
return strconv.Itoa(v[1])`,
    java: r`int[] v = Arrays.stream(ints(lines.get(1))).distinct().boxed().sorted(Comparator.reverseOrder()).mapToInt(Integer::intValue).toArray();
return v.length > 1 ? String.valueOf(v[1]) : "none";`,
    cs: r`var v = Ints(lines[1]).Distinct().OrderByDescending(x => x).ToArray();
return v.Length > 1 ? v[1].ToString() : "none";`,
    imports: ["sort"],
  },
  {
    s: "count-even-numbers",
    t: "Count the even numbers",
    d: "easy",
    g: ["lists", "loops"],
    x: [
      "The first line is n; the second holds n integers (they may be negative).",
      "Print how many of them are even.",
    ],
    ex: ["5\n1 2 3 4 5", "3\n7 9 11"],
    hid: ["4\n-2 -4 -3 0", "1\n0", "6\n2 4 6 8 10 12"],
    h: [
      "Go through the list with a counter.",
      "A number is even when `x % 2 == 0`.",
      "This works for negative numbers and zero too.",
    ],
    m: ["Testing `x % 2 == 1` for odd and counting the rest, which miscounts negative numbers."],
    py: r`return str(sum(1 for x in ints(lines[1]) if x % 2 == 0))`,
    go: r`count := 0
for _, x := range ints(lines[1]) {
  if x%2 == 0 {
    count++
  }
}
return strconv.Itoa(count)`,
    java: r`return String.valueOf(Arrays.stream(ints(lines.get(1))).filter(x -> x % 2 == 0).count());`,
    cs: r`return Ints(lines[1]).Count(x => x % 2 == 0).ToString();`,
  },
  {
    s: "reverse-the-list",
    t: "Reverse a list",
    d: "easy",
    g: ["lists", "loops"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print the numbers in reverse order, separated by spaces.",
    ],
    ex: ["4\n1 2 3 4", "1\n5"],
    hid: ["3\n3 3 1", "5\n-1 0 1 -2 2", "2\n10 20"],
    h: [
      "Build the answer from the last number back to the first.",
      "A loop counting down from `n - 1` to 0 does that.",
      "Join the numbers with single spaces.",
    ],
    m: ["Reversing each number's digits instead of the order of the list."],
    py: r`return " ".join(str(x) for x in reversed(ints(lines[1])))`,
    go: r`v := ints(lines[1])
var out []string
for i := len(v) - 1; i >= 0; i-- {
  out = append(out, strconv.Itoa(v[i]))
}
return strings.Join(out, " ")`,
    java: r`int[] v = ints(lines.get(1));
List<String> out = new ArrayList<>();
for (int i = v.length - 1; i >= 0; i--) out.add(String.valueOf(v[i]));
return String.join(" ", out);`,
    cs: r`return string.Join(" ", Ints(lines[1]).Reverse());`,
  },
  {
    s: "rotate-left",
    t: "Rotate a list left",
    d: "medium",
    g: ["lists", "loops"],
    x: [
      "The first line holds n and k. The second line holds n integers.",
      "Move the numbers k places to the left, wrapping the front ones to the back, and print the result. k can be larger than n.",
    ],
    ex: ["5 2\n1 2 3 4 5", "3 3\n7 8 9"],
    hid: ["4 0\n1 2 3 4", "4 5\n1 2 3 4", "1 10\n5", "6 100\n1 2 3 4 5 6"],
    h: [
      "Rotating by n places gives the same list, so only `k % n` matters.",
      "The new list starts at position `k % n` and wraps round.",
      "Element `i` of the answer is element `(i + k) % n` of the input.",
    ],
    m: ["Using k directly, which runs off the end of the list when k is bigger than n."],
    py: r`n, k = ints(lines[0])
v = ints(lines[1])
k %= n
return " ".join(str(x) for x in v[k:] + v[:k])`,
    go: r`h := ints(lines[0])
n, k := h[0], h[1]
v := ints(lines[1])
var out []string
for i := 0; i < n; i++ {
  out = append(out, strconv.Itoa(v[(i+k)%n]))
}
return strings.Join(out, " ")`,
    java: r`int[] h = ints(lines.get(0));
int n = h[0], k = h[1];
int[] v = ints(lines.get(1));
List<String> out = new ArrayList<>();
for (int i = 0; i < n; i++) out.add(String.valueOf(v[(i + k) % n]));
return String.join(" ", out);`,
    cs: r`var h = Ints(lines[0]);
int n = h[0], k = h[1];
var v = Ints(lines[1]);
return string.Join(" ", Enumerable.Range(0, n).Select(i => v[(i + k) % n]));`,
  },
  {
    s: "remove-duplicates",
    t: "Remove duplicates",
    d: "easy",
    g: ["lists", "sets"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print the list with repeated values removed, keeping the first time each value appears and the original order.",
    ],
    ex: ["6\n1 2 2 3 1 4", "3\n5 5 5"],
    hid: ["1\n9", "5\n1 2 3 4 5", "8\n4 3 4 3 2 1 2 1"],
    h: [
      "Remember which values you have already seen.",
      "A set (or map) answers 'have I seen this?' quickly.",
      "Add a number to the answer only the first time you see it.",
    ],
    m: ["Sorting the list first, which loses the original order."],
    py: r`seen = set()
out = []
for x in ints(lines[1]):
  if x not in seen:
    seen.add(x)
    out.append(str(x))
return " ".join(out)`,
    go: r`seen := map[int]bool{}
var out []string
for _, x := range ints(lines[1]) {
  if !seen[x] {
    seen[x] = true
    out = append(out, strconv.Itoa(x))
  }
}
return strings.Join(out, " ")`,
    java: r`Set<Integer> seen = new LinkedHashSet<>();
for (int x : ints(lines.get(1))) seen.add(x);
return seen.stream().map(String::valueOf).collect(Collectors.joining(" "));`,
    cs: r`return string.Join(" ", Ints(lines[1]).Distinct());`,
  },
  {
    s: "is-sorted",
    t: "Is it sorted",
    d: "easy",
    g: ["lists", "loops"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print `yes` if the numbers never decrease from left to right (equal neighbours are fine), otherwise `no`.",
    ],
    ex: ["4\n1 2 2 5", "3\n3 1 2"],
    hid: ["1\n4", "2\n5 4", "5\n-3 -2 -2 0 9", "4\n1 1 1 1"],
    h: [
      "Compare each number with the one before it.",
      "If any number is smaller than its predecessor, the answer is `no`.",
      "Only if you get to the end without finding one, say `yes`.",
    ],
    m: ["Using `<=` to catch a problem, so equal neighbours are wrongly rejected."],
    py: r`v = ints(lines[1])
return "yes" if all(v[i] <= v[i + 1] for i in range(len(v) - 1)) else "no"`,
    go: r`v := ints(lines[1])
for i := 1; i < len(v); i++ {
  if v[i] < v[i-1] {
    return "no"
  }
}
return "yes"`,
    java: r`int[] v = ints(lines.get(1));
for (int i = 1; i < v.length; i++) if (v[i] < v[i - 1]) return "no";
return "yes";`,
    cs: r`var v = Ints(lines[1]);
for (int i = 1; i < v.Length; i++) if (v[i] < v[i - 1]) return "no";
return "yes";`,
  },
  {
    s: "prefix-sums",
    t: "Running totals",
    d: "easy",
    g: ["lists", "loops"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print the running total after each number: the first answer is the first number, the second is the sum of the first two, and so on.",
    ],
    ex: ["4\n1 2 3 4", "3\n5 -5 5"],
    hid: ["1\n8", "5\n0 0 0 0 0", "6\n1 1 1 1 1 1", "4\n100 200 300 400"],
    h: [
      "Keep a total that grows as you go.",
      "After adding each number, record the total.",
      "Print the recorded totals separated by spaces.",
    ],
    m: ["Printing the final total n times instead of the total so far."],
    py: r`total = 0
out = []
for x in ints(lines[1]):
  total += x
  out.append(str(total))
return " ".join(out)`,
    go: r`total := 0
var out []string
for _, x := range ints(lines[1]) {
  total += x
  out = append(out, strconv.Itoa(total))
}
return strings.Join(out, " ")`,
    java: r`int total = 0;
List<String> out = new ArrayList<>();
for (int x : ints(lines.get(1))) {
  total += x;
  out.add(String.valueOf(total));
}
return String.join(" ", out);`,
    cs: r`int total = 0;
var res = new List<string>();
foreach (var x in Ints(lines[1]))
{
  total += x;
  res.Add(total.ToString());
}
return string.Join(" ", res);`,
  },
  {
    s: "best-subarray-sum",
    t: "Best run of numbers",
    d: "hard",
    g: ["lists", "dynamic"],
    x: [
      "The first line is n; the second holds n integers, which may be negative.",
      "Find the run of one or more neighbouring numbers with the largest sum, and print that sum.",
    ],
    ex: ["9\n-2 1 -3 4 -1 2 1 -5 4", "3\n-3 -1 -2"],
    hid: ["1\n5", "5\n1 2 3 4 5", "4\n-8 -3 -6 -2", "6\n5 -9 6 -2 3 -1", "7\n2 -1 2 -1 2 -1 2"],
    h: [
      "Track the best sum of a run that ends at the current number.",
      "That is either the number alone, or the number added to the best run ending just before it.",
      "Keep the largest of those values seen anywhere.",
    ],
    m: [
      "Starting the best sum at 0, so a list of only negative numbers prints 0 instead of its largest number.",
    ],
    py: r`v = ints(lines[1])
cur = best = v[0]
for x in v[1:]:
  cur = max(x, cur + x)
  best = max(best, cur)
return str(best)`,
    go: r`v := ints(lines[1])
cur, best := v[0], v[0]
for _, x := range v[1:] {
  if cur+x > x {
    cur = cur + x
  } else {
    cur = x
  }
  if cur > best {
    best = cur
  }
}
return strconv.Itoa(best)`,
    java: r`int[] v = ints(lines.get(1));
int cur = v[0], best = v[0];
for (int i = 1; i < v.length; i++) {
  cur = Math.max(v[i], cur + v[i]);
  best = Math.max(best, cur);
}
return String.valueOf(best);`,
    cs: r`var v = Ints(lines[1]);
int cur = v[0], best = v[0];
for (int i = 1; i < v.Length; i++)
{
  cur = Math.Max(v[i], cur + v[i]);
  best = Math.Max(best, cur);
}
return best.ToString();`,
  },
  {
    s: "pair-with-sum",
    t: "Two numbers that add up",
    d: "medium",
    g: ["lists", "loops"],
    x: [
      "The first line holds n and a target. The second line holds n integers.",
      "Print `yes` if two numbers at different positions add up to the target, otherwise `no`.",
    ],
    ex: ["5 9\n2 7 11 15 1", "3 10\n5 1 2"],
    hid: ["2 4\n2 2", "1 4\n2", "4 0\n-3 3 1 5", "5 100\n1 2 3 4 5"],
    h: [
      "Try every pair of positions `i < j`.",
      "Check whether `v[i] + v[j]` equals the target.",
      "The same number may be used twice only if it appears twice in the list.",
    ],
    m: ["Using the same position twice, so a target of 4 with a single `2` says `yes`."],
    py: r`n, target = ints(lines[0])
v = ints(lines[1])
for i in range(n):
  for j in range(i + 1, n):
    if v[i] + v[j] == target:
      return "yes"
return "no"`,
    go: r`h := ints(lines[0])
n, target := h[0], h[1]
v := ints(lines[1])
for i := 0; i < n; i++ {
  for j := i + 1; j < n; j++ {
    if v[i]+v[j] == target {
      return "yes"
    }
  }
}
return "no"`,
    java: r`int[] h = ints(lines.get(0));
int n = h[0], target = h[1];
int[] v = ints(lines.get(1));
for (int i = 0; i < n; i++)
  for (int j = i + 1; j < n; j++)
    if (v[i] + v[j] == target) return "yes";
return "no";`,
    cs: r`var h = Ints(lines[0]);
int n = h[0], target = h[1];
var v = Ints(lines[1]);
for (int i = 0; i < n; i++)
  for (int j = i + 1; j < n; j++)
    if (v[i] + v[j] == target) return "yes";
return "no";`,
  },
  {
    s: "missing-number",
    t: "The missing number",
    d: "medium",
    g: ["lists", "arithmetic"],
    x: [
      "The first line is n. The second line holds n - 1 different numbers taken from 1 to n.",
      "Print the one number from 1 to n that is missing.",
    ],
    ex: ["5\n1 2 4 5", "2\n2"],
    hid: ["3\n1 3", "6\n6 5 4 3 1", "10\n1 2 3 4 5 6 7 8 9", "4\n2 3 4"],
    h: [
      "The numbers 1 to n add up to `n * (n + 1) / 2`.",
      "Add up the numbers you were given.",
      "The difference is the missing number.",
    ],
    m: ["Looking for the largest number in the list, which is wrong when n itself is missing."],
    py: r`n = int(lines[0])
return str(n * (n + 1) // 2 - sum(ints(lines[1])))`,
    go: r`n := ints(lines[0])[0]
total := n * (n + 1) / 2
for _, x := range ints(lines[1]) {
  total -= x
}
return strconv.Itoa(total)`,
    java: r`int n = ints(lines.get(0))[0];
return String.valueOf(n * (n + 1) / 2 - Arrays.stream(ints(lines.get(1))).sum());`,
    cs: r`int n = Ints(lines[0])[0];
return (n * (n + 1) / 2 - Ints(lines[1]).Sum()).ToString();`,
  },
  {
    s: "merge-sorted-lists",
    t: "Merge two sorted lists",
    d: "medium",
    g: ["lists", "sorting"],
    x: [
      "The first line holds n and m. The second line holds n integers in increasing order; the third holds m integers in increasing order.",
      "Print all n + m numbers in increasing order, without sorting the whole thing again.",
    ],
    ex: ["3 3\n1 4 7\n2 3 9", "1 2\n5\n1 10"],
    hid: ["2 2\n1 2\n3 4", "2 2\n3 4\n1 2", "3 1\n-5 0 5\n0", "4 4\n1 1 1 1\n1 1 1 1"],
    h: [
      "Keep a position in each list, starting at the front.",
      "Take the smaller of the two numbers under the positions and move that list forward.",
      "When one list runs out, add what remains of the other.",
    ],
    m: ["Joining the two lists and not sorting, so the output is only sorted inside each half."],
    py: r`a, b = ints(lines[1]), ints(lines[2])
i = j = 0
out = []
while i < len(a) or j < len(b):
  if j >= len(b) or (i < len(a) and a[i] <= b[j]):
    out.append(a[i])
    i += 1
  else:
    out.append(b[j])
    j += 1
return " ".join(map(str, out))`,
    go: r`a, b := ints(lines[1]), ints(lines[2])
i, j := 0, 0
var out []string
for i < len(a) || j < len(b) {
  if j >= len(b) || (i < len(a) && a[i] <= b[j]) {
    out = append(out, strconv.Itoa(a[i]))
    i++
  } else {
    out = append(out, strconv.Itoa(b[j]))
    j++
  }
}
return strings.Join(out, " ")`,
    java: r`int[] a = ints(lines.get(1)), b = ints(lines.get(2));
int i = 0, j = 0;
List<String> out = new ArrayList<>();
while (i < a.length || j < b.length) {
  if (j >= b.length || (i < a.length && a[i] <= b[j])) out.add(String.valueOf(a[i++]));
  else out.add(String.valueOf(b[j++]));
}
return String.join(" ", out);`,
    cs: r`var a = Ints(lines[1]);
var b = Ints(lines[2]);
int i = 0, j = 0;
var res = new List<string>();
while (i < a.Length || j < b.Length)
{
  if (j >= b.Length || (i < a.Length && a[i] <= b[j])) res.Add(a[i++].ToString());
  else res.Add(b[j++].ToString());
}
return string.Join(" ", res);`,
  },
  {
    s: "move-zeros",
    t: "Move zeros to the end",
    d: "easy",
    g: ["lists", "loops"],
    x: [
      "The first line is n; the second holds n integers.",
      "Print the list with every `0` moved to the end. The other numbers keep their order.",
    ],
    ex: ["6\n0 1 0 3 12 0", "3\n1 2 3"],
    hid: ["1\n0", "4\n0 0 0 5", "5\n5 0 4 0 3", "2\n7 0"],
    h: [
      "Collect the non-zero numbers in order first.",
      "Count how many zeros there were.",
      "Print the non-zero numbers, then that many zeros.",
    ],
    m: ["Sorting the list, which also reorders the non-zero numbers."],
    py: r`v = ints(lines[1])
kept = [x for x in v if x != 0]
return " ".join(map(str, kept + [0] * (len(v) - len(kept))))`,
    go: r`v := ints(lines[1])
var out []string
zeros := 0
for _, x := range v {
  if x == 0 {
    zeros++
  } else {
    out = append(out, strconv.Itoa(x))
  }
}
for i := 0; i < zeros; i++ {
  out = append(out, "0")
}
return strings.Join(out, " ")`,
    java: r`int[] v = ints(lines.get(1));
List<String> out = new ArrayList<>();
int zeros = 0;
for (int x : v) {
  if (x == 0) zeros++;
  else out.add(String.valueOf(x));
}
for (int i = 0; i < zeros; i++) out.add("0");
return String.join(" ", out);`,
    cs: r`var v = Ints(lines[1]);
var kept = v.Where(x => x != 0).ToList();
kept.AddRange(Enumerable.Repeat(0, v.Length - kept.Count));
return string.Join(" ", kept);`,
  },
];
