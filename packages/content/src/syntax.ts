import type { RunLanguage } from "@witness/shared";

/**
 * Syntax first: for students who say "how can I write code if I don't know the syntax?". Each
 * language has a short set of cards, the forms almost every task needs, each with a tiny example
 * and one line on what it does. They sit beside the task, so syntax is looked up, not guessed.
 */

export type SyntaxCard = { title: string; code: string; note: string };
export type SyntaxSheet = { language: string; cards: SyntaxCard[] };

const JS: SyntaxSheet = {
  language: "JavaScript",
  cards: [
    {
      title: "Variables",
      code: 'const name = "Asha";\nlet count = 0;\ncount = count + 1;',
      note: "const never changes; let can.",
    },
    {
      title: "If and else",
      code: 'if (marks >= 40) {\n  result = "pass";\n} else {\n  result = "fail";\n}',
      note: "=== compares value and type; use it, not ==.",
    },
    {
      title: "Loops",
      code: "for (let i = 0; i < 5; i++) {\n  console.log(i);\n}\nfor (const item of list) { /* … */ }",
      note: "for…of walks the items of an array.",
    },
    {
      title: "Functions",
      code: "function add(a, b) {\n  return a + b;\n}\nconst double = (n) => n * 2;",
      note: "return sends the answer back to the caller.",
    },
    {
      title: "Arrays",
      code: "const nums = [3, 1, 2];\nnums.push(4);\nnums.length;         // 4\nnums.map((n) => n * 2);\nnums.filter((n) => n > 1);",
      note: "map changes each item; filter keeps some.",
    },
    {
      title: "Objects",
      code: 'const student = { name: "Ravi", marks: 78 };\nstudent.marks;        // 78\nObject.keys(student); // ["name", "marks"]',
      note: "Keys name the values.",
    },
    {
      title: "Strings",
      code: 'const s = "hello";\ns.length;            // 5\ns.toUpperCase();\ns.split("");         // ["h","e","l","l","o"]\n`Hi ${name}`;',
      note: "Backticks let you put values inside text.",
    },
    {
      title: "Maps for counting",
      code: "const count = new Map();\nfor (const w of words) {\n  count.set(w, (count.get(w) ?? 0) + 1);\n}",
      note: "?? gives 0 the first time a word is seen.",
    },
    {
      title: "Async",
      code: 'const res = await fetch("/api/items");\nconst data = await res.json();',
      note: "await waits for a promise; use it inside async functions.",
    },
  ],
};

const NODE: SyntaxSheet = {
  language: "Node.js and Express",
  cards: [
    {
      title: "An app",
      code: 'const express = require("express");\nconst app = express();\napp.use(express.json());\napp.listen(3000);',
      note: "express.json() reads JSON bodies into req.body.",
    },
    {
      title: "A route",
      code: 'app.get("/hello", (req, res) => {\n  res.json({ message: "Hi" });\n});',
      note: "Method, path, then the handler.",
    },
    {
      title: "Path and query",
      code: 'app.get("/users/:id", (req, res) => {\n  req.params.id;   // from the path, as text\n  req.query.page;  // ?page=2, as text\n});',
      note: "Both arrive as text: Number() them.",
    },
    {
      title: "Body and status",
      code: 'app.post("/items", (req, res) => {\n  if (!req.body.name) {\n    return res.status(400).json({ error: "name is required" });\n  }\n  res.status(201).json(item);\n});',
      note: "return stops the handler after an error.",
    },
    {
      title: "A router",
      code: 'const router = express.Router();\nrouter.get("/", handler);\nmodule.exports = router;\n// in server.js\napp.use("/items", require("./routes/items"));',
      note: "Routers keep each resource's routes in its own file.",
    },
    {
      title: "Modules",
      code: 'module.exports = { priceOrder };\n// elsewhere\nconst { priceOrder } = require("../services/pricing");',
      note: "require paths are relative to the file.",
    },
    ...JS.cards.slice(0, 4),
  ],
};

const REACT: SyntaxSheet = {
  language: "React",
  cards: [
    {
      title: "A component",
      code: "function Greeting({ name }) {\n  return <h1>Hello, {name}</h1>;\n}",
      note: "A function that returns JSX; props come in as one object.",
    },
    {
      title: "State",
      code: "const [count, setCount] = useState(0);\n<button onClick={() => setCount(count + 1)}>+</button>",
      note: "Change state with its setter, never directly.",
    },
    {
      title: "Lists",
      code: "<ul>\n  {items.map((item) => (\n    <li key={item.id}>{item.name}</li>\n  ))}\n</ul>",
      note: "Every item in a list needs a stable key.",
    },
    {
      title: "Conditions",
      code: "{loggedIn ? <Logout /> : <Login />}\n{error && <p>{error}</p>}",
      note: "&& shows the right side only when the left is true.",
    },
    {
      title: "Forms",
      code: "<input value={text} onChange={(e) => setText(e.target.value)} />",
      note: "A controlled input: state holds the value.",
    },
    {
      title: "Effects",
      code: "useEffect(() => {\n  fetch(url).then((r) => r.json()).then(setData);\n}, [url]);",
      note: "Runs after render, again when url changes.",
    },
  ],
};

const PYTHON: SyntaxSheet = {
  language: "Python",
  cards: [
    {
      title: "Input and output",
      code: "n = int(input())\nnums = list(map(int, input().split()))\nprint(n, sum(nums))",
      note: "input() is always text; convert it.",
    },
    {
      title: "If and else",
      code: 'if marks >= 40:\n    result = "pass"\nelif marks >= 35:\n    result = "grace"\nelse:\n    result = "fail"',
      note: "Indentation is the block: four spaces.",
    },
    {
      title: "Loops",
      code: "for i in range(5):      # 0 to 4\n    print(i)\nfor item in items:\n    print(item)\nwhile n > 0:\n    n //= 10",
      note: "range(a, b) stops before b.",
    },
    {
      title: "Functions",
      code: "def add(a, b):\n    return a + b",
      note: "def, a name, the parameters and a colon.",
    },
    {
      title: "Lists",
      code: "nums = [3, 1, 2]\nnums.append(4)\nlen(nums)\nsorted(nums)\n[n * 2 for n in nums]",
      note: "A list comprehension builds a new list in one line.",
    },
    {
      title: "Dictionaries",
      code: "count = {}\nfor w in words:\n    count[w] = count.get(w, 0) + 1",
      note: "get gives a default when the key is missing.",
    },
    {
      title: "Strings",
      code: 's = "hello"\ns[0], s[-1], s[1:3]\ns.upper(), s.split()\nf"Hi {name}"',
      note: "Slices: start included, end not.",
    },
    {
      title: "Classes",
      code: "class Student:\n    def __init__(self, name):\n        self.name = name",
      note: "self is the object itself.",
    },
  ],
};

const JAVA: SyntaxSheet = {
  language: "Java",
  cards: [
    {
      title: "A program",
      code: "import java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner in = new Scanner(System.in);\n    int n = in.nextInt();\n    System.out.println(n * 2);\n  }\n}",
      note: "The class must match the file name.",
    },
    {
      title: "Variables",
      code: 'int count = 0;\nlong big = 10_000_000_000L;\ndouble avg = 7.5;\nString name = "Asha";\nboolean ok = true;',
      note: "Every variable has a type.",
    },
    {
      title: "If and loops",
      code: "if (n % 2 == 0) { … } else { … }\nfor (int i = 0; i < n; i++) { … }\nfor (int x : arr) { … }\nwhile (n > 0) { n /= 10; }",
      note: "Integer division drops the remainder.",
    },
    {
      title: "Methods",
      code: "static int add(int a, int b) {\n  return a + b;\n}",
      note: "static methods can be called from main.",
    },
    {
      title: "Arrays and lists",
      code: "int[] arr = new int[5];\nList<Integer> list = new ArrayList<>();\nlist.add(3);\nlist.get(0);\nCollections.sort(list);",
      note: "Lists grow; arrays don't.",
    },
    {
      title: "Maps",
      code: "Map<String, Integer> count = new HashMap<>();\ncount.put(w, count.getOrDefault(w, 0) + 1);",
      note: "getOrDefault avoids a null for a new key.",
    },
    {
      title: "Strings",
      code: 's.length()\ns.charAt(0)\ns.substring(1, 3)\ns.equals(t)          // not ==\nString.join(",", list)',
      note: "Compare strings with equals, never ==.",
    },
    {
      title: "Spring Boot route",
      code: '@RestController\nclass HelloController {\n  @GetMapping("/hello")\n  Map<String, String> hello() {\n    return Map.of("message", "Hi");\n  }\n}',
      note: "Annotations map methods to paths.",
    },
  ],
};

const GO: SyntaxSheet = {
  language: "Go",
  cards: [
    {
      title: "A program",
      code: 'package main\n\nimport "fmt"\n\nfunc main() {\n  var n int\n  fmt.Scan(&n)\n  fmt.Println(n * 2)\n}',
      note: "Scan needs the address: &n.",
    },
    {
      title: "Variables",
      code: 'count := 0\nvar name string = "Asha"',
      note: ":= declares and sets in one go.",
    },
    {
      title: "If and loops",
      code: "if n%2 == 0 { … } else { … }\nfor i := 0; i < n; i++ { … }\nfor i, x := range nums { … }\nfor n > 0 { n /= 10 }",
      note: "Go has only for; it does the job of while too.",
    },
    {
      title: "Functions",
      code: "func add(a, b int) int {\n  return a + b\n}",
      note: "Types come after names.",
    },
    {
      title: "Slices and maps",
      code: "nums := []int{3, 1, 2}\nnums = append(nums, 4)\nsort.Ints(nums)\ncount := map[string]int{}\ncount[w]++",
      note: "A missing map key reads as zero.",
    },
    {
      title: "Errors",
      code: "value, err := strconv.Atoi(text)\nif err != nil {\n  return err\n}",
      note: "Functions return an error; check it straight away.",
    },
  ],
};

const CSHARP: SyntaxSheet = {
  language: "C#",
  cards: [
    {
      title: "A program",
      code: "int n = int.Parse(Console.ReadLine()!);\nConsole.WriteLine(n * 2);",
      note: "Top-level statements: no class needed.",
    },
    {
      title: "Variables",
      code: 'var count = 0;\nstring name = "Asha";\ndouble avg = 7.5;',
      note: "var lets the compiler work out the type.",
    },
    {
      title: "If and loops",
      code: "if (n % 2 == 0) { … } else { … }\nfor (int i = 0; i < n; i++) { … }\nforeach (var x in nums) { … }",
      note: "foreach walks any collection.",
    },
    {
      title: "Lists and dictionaries",
      code: "var list = new List<int> { 3, 1, 2 };\nlist.Sort();\nvar count = new Dictionary<string, int>();\ncount[w] = count.GetValueOrDefault(w) + 1;",
      note: "GetValueOrDefault avoids a missing-key error.",
    },
    {
      title: "LINQ",
      code: "nums.Where(n => n > 1).Select(n => n * 2).ToList();",
      note: "Filter, change, collect, like map and filter.",
    },
    {
      title: "A minimal API",
      code: 'var app = WebApplication.Create();\napp.MapGet("/hello", () => new { message = "Hi" });\napp.Run();',
      note: "MapGet joins a path to a handler.",
    },
  ],
};

const SQL: SyntaxSheet = {
  language: "SQL",
  cards: [
    {
      title: "Read rows",
      code: "SELECT name, marks\nFROM students\nWHERE marks >= 40\nORDER BY marks DESC\nLIMIT 5;",
      note: "The order of clauses is fixed.",
    },
    {
      title: "Group and count",
      code: "SELECT city, COUNT(*) AS students\nFROM students\nGROUP BY city\nHAVING COUNT(*) > 2;",
      note: "WHERE filters rows; HAVING filters groups.",
    },
    {
      title: "Join",
      code: "SELECT s.name, c.title\nFROM students s\nJOIN courses c ON c.id = s.course_id;",
      note: "LEFT JOIN keeps rows with no match.",
    },
    {
      title: "Change data",
      code: "INSERT INTO students (name, marks) VALUES ('Asha', 78);\nUPDATE students SET marks = 80 WHERE id = 1;\nDELETE FROM students WHERE id = 1;",
      note: "Always give UPDATE and DELETE a WHERE.",
    },
    {
      title: "Subquery",
      code: "SELECT name FROM students\nWHERE marks > (SELECT AVG(marks) FROM students);",
      note: "The inner query runs first.",
    },
    {
      title: "Window function",
      code: "SELECT name, marks,\n  RANK() OVER (ORDER BY marks DESC) AS position\nFROM students;",
      note: "Ranks rows without grouping them away.",
    },
  ],
};

const MONGO: SyntaxSheet = {
  language: "MongoDB",
  cards: [
    {
      title: "Find",
      code: 'db.students.find({ city: "Pune", marks: { $gte: 40 } })',
      note: "$gte, $lt, $in… are the comparisons.",
    },
    {
      title: "Shape and sort",
      code: "db.students.find({}, { name: 1, _id: 0 }).sort({ marks: -1 }).limit(5)",
      note: "1 shows a field, 0 hides it; -1 sorts high to low.",
    },
    {
      title: "Insert and update",
      code: 'db.students.insertOne({ name: "Asha", marks: 78 })\ndb.students.updateOne({ name: "Asha" }, { $set: { marks: 80 } })',
      note: "$set changes only the fields given.",
    },
    {
      title: "Aggregate",
      code: 'db.students.aggregate([\n  { $match: { marks: { $gte: 40 } } },\n  { $group: { _id: "$city", n: { $sum: 1 } } },\n  { $sort: { n: -1 } }\n])',
      note: "Stages run in order, like a pipeline.",
    },
  ],
};

const HTML: SyntaxSheet = {
  language: "HTML",
  cards: [
    {
      title: "A page",
      code: '<!doctype html>\n<html lang="en">\n  <head><title>My page</title></head>\n  <body>\n    <h1>Hello</h1>\n  </body>\n</html>',
      note: "The doctype goes first, always.",
    },
    {
      title: "Text",
      code: "<h1>Title</h1>\n<p>A paragraph with <strong>bold</strong> and <em>stress</em>.</p>",
      note: "One h1 per page; headings in order.",
    },
    {
      title: "Links and images",
      code: '<a href="about.html">About us</a>\n<img src="logo.png" alt="Witness logo" />',
      note: "alt describes the image for people who can't see it.",
    },
    {
      title: "Lists and tables",
      code: "<ul><li>Tea</li><li>Coffee</li></ul>\n<table>\n  <tr><th>Name</th><th>Marks</th></tr>\n  <tr><td>Asha</td><td>78</td></tr>\n</table>",
      note: "th for headings, td for data.",
    },
    {
      title: "Forms",
      code: '<form>\n  <label for="email">Email</label>\n  <input id="email" type="email" required />\n  <button>Send</button>\n</form>',
      note: "Every input needs a label joined by for and id.",
    },
  ],
};

const CSS: SyntaxSheet = {
  language: "CSS",
  cards: [
    {
      title: "A rule",
      code: "h1 {\n  color: #e8590c;\n  font-size: 2rem;\n}",
      note: "A selector, then property: value pairs.",
    },
    {
      title: "Selectors",
      code: ".card { }      /* class */\n#main { }      /* id */\nnav a { }      /* a inside nav */\na:hover { }    /* state */",
      note: "Classes are for styling; ids are for one thing.",
    },
    {
      title: "Box model",
      code: ".box {\n  padding: 16px;\n  border: 1px solid #ccc;\n  margin: 8px auto;\n  box-sizing: border-box;\n}",
      note: "border-box keeps width including padding.",
    },
    {
      title: "Flexbox",
      code: ".row {\n  display: flex;\n  gap: 12px;\n  justify-content: space-between;\n  align-items: center;\n}",
      note: "One direction: a row or a column.",
    },
    {
      title: "Grid",
      code: ".grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}",
      note: "Two directions: rows and columns.",
    },
    {
      title: "Responsive",
      code: "@media (max-width: 600px) {\n  .grid { grid-template-columns: 1fr; }\n}",
      note: "Rules inside apply only on small screens.",
    },
  ],
};

const SHEETS: Partial<Record<RunLanguage, SyntaxSheet>> = {
  javascript: JS,
  node: NODE,
  react: REACT,
  nextjs: REACT,
  vue: {
    language: "Vue",
    cards: [
      {
        title: "A component",
        code: '<script setup>\nimport { ref } from "vue";\nconst count = ref(0);\n</script>\n<template>\n  <button @click="count++">{{ count }}</button>\n</template>',
        note: "ref holds state; use .value in script.",
      },
      {
        title: "Lists and conditions",
        code: '<li v-for="item in items" :key="item.id">{{ item.name }}</li>\n<p v-if="error">{{ error }}</p>',
        note: "v-for needs a key, like React.",
      },
      {
        title: "Forms",
        code: '<input v-model="text" />',
        note: "v-model keeps the input and state in step.",
      },
      ...JS.cards.slice(0, 4),
    ],
  },
  angular: {
    language: "Angular",
    cards: [
      {
        title: "A component",
        code: "@Component({\n  selector: 'app-counter',\n  template: `<button (click)=\"inc()\">{{ count() }}</button>`,\n})\nexport class Counter {\n  count = signal(0);\n  inc() { this.count.update((n) => n + 1); }\n}",
        note: "Signals hold state; call them to read.",
      },
      {
        title: "Control flow",
        code: "@for (item of items; track item.id) {\n  <li>{{ item.name }}</li>\n}\n@if (error) { <p>{{ error }}</p> }",
        note: "track is Angular's key.",
      },
      ...JS.cards.slice(0, 4),
    ],
  },
  python: PYTHON,
  java: JAVA,
  go: GO,
  csharp: CSHARP,
  sql: SQL,
  mysql: SQL,
  mongo: MONGO,
  html: HTML,
};

/** The syntax cards for a task's language; HTML tasks with styles get CSS cards too. */
export function syntaxFor(language: RunLanguage, files: string[] = []): SyntaxSheet[] {
  const sheets: SyntaxSheet[] = [];
  const main = SHEETS[language];
  if (main) sheets.push(main);
  if (language === "html" && files.some((file) => file.endsWith(".css"))) sheets.push(CSS);
  return sheets;
}

/* ------------------------------------------------------------------- Logic first */

/** How to build logic before code: the same five steps for every problem. */
export const LOGIC_STEPS: { title: string; text: string }[] = [
  {
    title: "Understand",
    text: "Say the problem in your own words. What goes in, and what must come out?",
  },
  {
    title: "Work examples by hand",
    text: "Solve the examples on paper, slowly, noting every step you take without thinking.",
  },
  {
    title: "Find the pattern",
    text: "Which steps repeat? What do you remember as you go? Where could it go wrong (empty, zero, missing)?",
  },
  {
    title: "Write the steps",
    text: "Write the steps in plain words, one action each, as if telling a friend.",
  },
  {
    title: "Dry run, then code",
    text: "Follow your steps on a new example. Only then turn each step into a line or two of code.",
  },
];

export type LogicCheck = { label: string; ok: boolean };

/**
 * A checklist for a student's own steps: not a grade, a nudge. It looks for what good steps
 * usually have, given what the task is about.
 */
export function checkLogic(steps: string[], taskText: string): LogicCheck[] {
  const text = steps.join(" \n ").toLowerCase();
  const task = taskText.toLowerCase();
  const has = (...words: string[]) => words.some((word) => new RegExp(`\\b${word}`).test(text));
  const checks: LogicCheck[] = [
    {
      label: "At least three steps",
      ok: steps.filter((step) => step.trim().length > 3).length >= 3,
    },
    {
      label: "Says what goes in",
      ok: has(
        "read",
        "take",
        "get",
        "input",
        "given",
        "receive",
        "accept",
        "start with",
        "request",
      ),
    },
    {
      label: "Says what comes out",
      ok: has(
        "return",
        "print",
        "output",
        "show",
        "answer",
        "send",
        "respond",
        "display",
        "result",
      ),
    },
    {
      label: "Thinks about edge cases",
      ok: has(
        "empty",
        "zero",
        "none",
        "no ",
        "missing",
        "invalid",
        "negative",
        "if not",
        "otherwise",
        "else",
        "edge",
      ),
    },
  ];
  if (
    /\b(list|array|each|every|all|count|sum|total|string|characters?|rows?|items?)\b/.test(task)
  ) {
    checks.push({
      label: "Repeats over the items",
      ok: has("each", "every", "loop", "repeat", "go through", "for ", "while", "until", "all "),
    });
  }
  return checks;
}
