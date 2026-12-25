import { solveChecks, solveFiles, type SolveCase, type SolveFn } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { bundle } from "./bundle";
import { execMini } from "./exec-mini";

/** One problem for each kind of value a problem can take or give, right in both languages. */
const PROBLEMS: { fn: SolveFn; cases: SolveCase[]; cpp: string; java: string }[] = [
  {
    fn: {
      name: "two_sum",
      params: [
        ["nums", "int[]"],
        ["target", "int"],
      ],
      returns: "int[]",
      any: "order",
    },
    cases: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[], 1], expected: [] },
    ],
    cpp: "class Solution {\npublic:\n  vector<int> twoSum(vector<int>& a, int t) {\n    unordered_map<int,int> at;\n    for (int i = 0; i < (int)a.size(); i++) {\n      if (at.count(t - a[i])) return {i, at[t - a[i]]};\n      at[a[i]] = i;\n    }\n    return {};\n  }\n};",
    java: "import java.util.*;\nclass Solution {\n  int[] twoSum(int[] a, int t) {\n    Map<Integer,Integer> at = new HashMap<>();\n    for (int i = 0; i < a.length; i++) {\n      if (at.containsKey(t - a[i])) return new int[]{i, at.get(t - a[i])};\n      at.put(a[i], i);\n    }\n    return new int[0];\n  }\n}",
  },
  {
    fn: {
      name: "merge",
      params: [
        ["a", "list"],
        ["k", "long"],
      ],
      returns: "list",
    },
    cases: [
      { args: [[1, 2, 3], 2], expected: [3, 2, 1] },
      { args: [[], 0], expected: [] },
    ],
    cpp: "class Solution {\npublic:\n  ListNode* merge(ListNode* h, long long k) { ListNode* p = nullptr; while (h) { ListNode* n = h->next; h->next = p; p = h; h = n; } return p; }\n};",
    java: "class Solution {\n  ListNode merge(ListNode h, long k) { ListNode p = null; while (h != null) { ListNode n = h.next; h.next = p; p = h; h = n; } return p; }\n}",
  },
  {
    fn: {
      name: "mirror",
      params: [
        ["root", "tree"],
        ["on", "bool"],
      ],
      returns: "tree",
    },
    cases: [
      { args: [[1, 2, 3, null, 4], true], expected: [1, 3, 2, null, null, 4] },
      { args: [[], true], expected: [] },
    ],
    cpp: "class Solution {\npublic:\n  TreeNode* mirror(TreeNode* r, bool on) { if (!r || !on) return r; swap(r->left, r->right); mirror(r->left, on); mirror(r->right, on); return r; }\n};",
    java: "class Solution {\n  TreeNode mirror(TreeNode r, boolean on) { if (r == null || !on) return r; TreeNode t = r.left; r.left = r.right; r.right = t; mirror(r.left, on); mirror(r.right, on); return r; }\n}",
  },
  {
    fn: {
      name: "join",
      params: [
        ["words", "string[]"],
        ["by", "string"],
      ],
      returns: "string",
    },
    cases: [{ args: [["a b", "", 'c"d'], "-"], expected: 'a b--c"d' }],
    cpp: "class Solution {\npublic:\n  string join(vector<string>& w, string by) { string s; for (size_t i = 0; i < w.size(); i++) { if (i) s += by; s += w[i]; } return s; }\n};",
    java: "class Solution {\n  String join(String[] w, String by) { return String.join(by, w); }\n}",
  },
  {
    fn: {
      name: "average",
      params: [
        ["rows", "int[][]"],
        ["w", "double"],
      ],
      returns: "double",
    },
    cases: [
      { args: [[[1, 2], [3]], 0.5], expected: 1 },
      { args: [[[1], [1], [2]], 1], expected: 1.33333 },
    ],
    cpp: "class Solution {\npublic:\n  double average(vector<vector<int>>& r, double w) { double s = 0; int n = 0; for (auto& x : r) for (int v : x) { s += v; n++; } return s * w / n; }\n};",
    java: "class Solution {\n  double average(int[][] r, double w) { double s = 0; int n = 0; for (int[] x : r) for (int v : x) { s += v; n++; } return s * w / n; }\n}",
  },
  {
    fn: { name: "groups", params: [["n", "int"]], returns: "int[][]", any: "sets" },
    cases: [
      {
        args: [2],
        expected: [
          [1, 1],
          [1, 2],
        ],
      },
    ],
    cpp: "class Solution {\npublic:\n  vector<vector<int>> groups(int n) { return {{2, 1}, {1, 1}}; }\n};",
    java: "class Solution {\n  int[][] groups(int n) { return new int[][]{{2, 1}, {1, 1}}; }\n}",
  },
  {
    fn: { name: "shout", params: [["s", "string"]], returns: "string[]" },
    cases: [{ args: ["ab c"], expected: ["AB", "C"] }],
    cpp: "class Solution {\npublic:\n  vector<string> shout(string s) { for (char& c : s) c = toupper(c); stringstream in(s); vector<string> out; string w; while (in >> w) out.push_back(w); return out; }\n};",
    java: 'class Solution {\n  String[] shout(String s) { return s.toUpperCase().split(" "); }\n}',
  },
];

describe("C++ and Java in the browser", () => {
  it.each(
    PROBLEMS.flatMap((p) => (["cpp", "java"] as const).map((l) => [p.fn.name, l, p] as const)),
  )("%s passes its tests in %s", async (_, language, { fn, cases, ...code }) => {
    const file = language === "cpp" ? "main.cpp" : "Main.java";
    const got = await execMini(
      solveFiles({ [file]: code[language] }, fn, language),
      solveChecks(fn, cases, language),
      language,
    );
    expect(got.problems).toEqual([]);
    expect(got.results.filter((r) => !r.passed)).toEqual([]);
  });

  it("turns down a wrong answer, and names the student's own file and line for a mistake", async () => {
    const { fn, cases } = PROBLEMS[0] as (typeof PROBLEMS)[number];
    const run = (text: string) =>
      execMini(solveFiles({ "main.cpp": text }, fn, "cpp"), solveChecks(fn, cases, "cpp"), "cpp");
    const wrong = await run(
      "class Solution {\npublic:\n  vector<int> twoSum(vector<int>& a, int t) { return {5}; }\n};",
    );
    expect(wrong.results.some((r) => r.passed)).toBe(false);
    const typo = await run(
      "class Solution {\npublic:\n  vector<int> twoSum(vector<int>& a, int t) {\n    return x;\n  }\n};",
    );
    expect(typo.problems[0]).toMatch(/^main\.cpp, line 4: /);
  });

  it("joins headers and sources into one program", () => {
    const { code, place } = bundle(
      {
        "src/main.cpp": '#include "shape.h"\nint main() {}',
        "src/shape.h": "#pragma once\nint area();",
        "src/shape.cpp": '#include "shape.h"\nint area() { return 1; }',
      },
      "cpp",
    );
    expect(code).toBe("int area();\nint main() {}\nint area() { return 1; }");
    expect(place(3)).toEqual({ file: "src/shape.cpp", line: 2 });
  });
});
