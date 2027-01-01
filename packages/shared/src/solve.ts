import type { Check, Files, JsonValue, RunLanguage, Task, TaskPrivate } from "./curriculum.js";

/**
 * Problems a student may solve in the language they choose. A problem says its function's name and
 * types once; this file writes the starting code in each language, and the part around a student's
 * code that hands it each test and reads the answer back. Lists and trees travel as arrays, as
 * they're written in a statement.
 */
export const SOLVE_IN = ["python", "java", "cpp", "javascript"] as const;
export type SolveIn = (typeof SOLVE_IN)[number];
export const isSolveIn = (value: unknown): value is SolveIn =>
  typeof value === "string" && (SOLVE_IN as readonly string[]).includes(value);

export type SolveType =
  | "int"
  | "long"
  | "double"
  | "bool"
  | "string"
  | "int[]"
  | "string[]"
  | "int[][]"
  /** A chain of ListNode, written as an array. */
  | "list"
  /** A binary tree of TreeNode, level by level, with null for a missing child. */
  | "tree";

export type SolveFn = {
  name: string;
  params: [name: string, type: SolveType][];
  returns: SolveType;
  /** The answer's order doesn't matter: of its items, or inside each item as well. */
  any?: "order" | "sets";
};
export type SolveCase = { args: JsonValue[]; expected: JsonValue; label?: string };

/* ------------------------------------------------------------------------ Starting code */

const PYTHON: Record<SolveType, string> = {
  int: "int",
  long: "int",
  double: "float",
  bool: "bool",
  string: "str",
  "int[]": "list[int]",
  "string[]": "list[str]",
  "int[][]": "list[list[int]]",
  list: "ListNode | None",
  tree: "TreeNode | None",
};
const JAVA: Record<SolveType, string> = {
  int: "int",
  long: "long",
  double: "double",
  bool: "boolean",
  string: "String",
  "int[]": "int[]",
  "string[]": "String[]",
  "int[][]": "int[][]",
  list: "ListNode",
  tree: "TreeNode",
};
const CPP: Record<SolveType, string> = {
  int: "int",
  long: "long long",
  double: "double",
  bool: "bool",
  string: "string",
  "int[]": "vector<int>",
  "string[]": "vector<string>",
  "int[][]": "vector<vector<int>>",
  list: "ListNode*",
  tree: "TreeNode*",
};
const EMPTY: Record<SolveIn, (type: SolveType) => string> = {
  python: () => "None",
  javascript: () => "null",
  java: (type) =>
    type === "int" || type === "long" || type === "double"
      ? "0"
      : type === "bool"
        ? "false"
        : type === "string"
          ? '""'
          : type === "int[]"
            ? "new int[0]"
            : type === "string[]"
              ? "new String[0]"
              : type === "int[][]"
                ? "new int[0][]"
                : "null",
  cpp: (type) =>
    type === "int" || type === "long" || type === "double"
      ? "0"
      : type === "bool"
        ? "false"
        : type === "string"
          ? '""'
          : type === "list" || type === "tree"
            ? "nullptr"
            : "{}",
};
const uses = (fn: SolveFn, type: SolveType) =>
  fn.returns === type || fn.params.some(([, t]) => t === type);
/** `max_sum` in Python is `maxSum` everywhere else. */
export const camel = (name: string) =>
  name.replace(/_([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());

/** The file a student writes in, for each language. */
export const SOLVE_FILE: Record<SolveIn, string> = {
  python: "main.py",
  java: "Main.java",
  cpp: "main.cpp",
  javascript: "script.js",
};

export function solveStarter(fn: SolveFn, language: SolveIn): Files {
  const params = fn.params;
  const node = uses(fn, "list");
  const tree = uses(fn, "tree");
  let text: string;
  if (language === "python") {
    const given = [
      ...(node ? ["# Given: class ListNode, with .val and .next"] : []),
      ...(tree ? ["# Given: class TreeNode, with .val, .left and .right"] : []),
    ];
    text = `${given.length ? `${given.join("\n")}\n\n\n` : ""}def ${fn.name}(${params.map(([name, type]) => `${name}: ${node || tree ? `"${PYTHON[type]}"` : PYTHON[type]}`).join(", ")}):\n    # Your code here.\n    return None\n`;
  } else if (language === "javascript") {
    const given = [
      ...(node ? ["// Given: nodes with val and next"] : []),
      ...(tree ? ["// Given: nodes with val, left and right"] : []),
    ];
    text = `${given.length ? `${given.join("\n")}\n` : ""}function ${camel(fn.name)}(${params.map(([name]) => camel(name)).join(", ")}) {\n  // Your code here.\n  return null;\n}\n`;
  } else if (language === "java") {
    const given = [
      ...(node ? ["// Given: class ListNode { int val; ListNode next; ListNode(int val) }"] : []),
      ...(tree
        ? ["// Given: class TreeNode { int val; TreeNode left, right; TreeNode(int val) }"]
        : []),
    ];
    text = `import java.util.*;\n\n${given.length ? `${given.join("\n")}\n` : ""}class Solution {\n    ${JAVA[fn.returns]} ${camel(fn.name)}(${params.map(([name, type]) => `${JAVA[type]} ${camel(name)}`).join(", ")}) {\n        // Your code here.\n        return ${EMPTY.java(fn.returns)};\n    }\n}\n`;
  } else {
    const given = [
      ...(node
        ? ["// Given: struct ListNode { int val; ListNode* next; ListNode(int val); };"]
        : []),
      ...(tree
        ? ["// Given: struct TreeNode { int val; TreeNode *left, *right; TreeNode(int val); };"]
        : []),
    ];
    const by = (type: SolveType) => (/\[\]|string/.test(type) ? `${CPP[type]}& ` : `${CPP[type]} `);
    text = `#include <bits/stdc++.h>\nusing namespace std;\n\n${given.length ? `${given.join("\n")}\n` : ""}class Solution {\npublic:\n    ${CPP[fn.returns]} ${camel(fn.name)}(${params.map(([name, type]) => `${by(type)}${camel(name)}`).join(", ")}) {\n        // Your code here.\n        return ${EMPTY.cpp(fn.returns)};\n    }\n};\n`;
  }
  return { [SOLVE_FILE[language]]: text };
}

/* ------------------------------------------------------------------ Around the student's code */

const SET = { order: "sorted(out)", sets: "sorted(sorted(row) for row in out)" };
function pythonAround(fn: SolveFn): string {
  const take = fn.params
    .map(([, type], i) =>
      type === "list"
        ? `_to_list(args[${i}])`
        : type === "tree"
          ? `_to_tree(args[${i}])`
          : `args[${i}]`,
    )
    .join(", ");
  return `

class ListNode:
    def __init__(self, val=0, next=None):
        self.val, self.next = val, next


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right


def _to_list(values):
    head = None
    for value in reversed(values):
        head = ListNode(value, head)
    return head


def _to_tree(values):
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    row, at = [root], 1
    while row and at < len(values):
        node = row.pop(0)
        for side in ("left", "right"):
            if at < len(values) and values[at] is not None:
                child = TreeNode(values[at])
                setattr(node, side, child)
                row.append(child)
            at += 1
    return root


def _from_list(node):
    out = []
    while node is not None:
        out.append(node.val)
        node = node.next
        if len(out) > 20000:
            raise ValueError("This list never ends: a next points back")
    return out


def _from_tree(root):
    out, row = [], [root]
    while any(node is not None for node in row):
        after = []
        for node in row:
            out.append(None if node is None else node.val)
            if node is not None:
                after += [node.left, node.right]
        row = after
    while out and out[-1] is None:
        out.pop()
    return out


def _solve(*args):
    import copy
    args = copy.deepcopy(args)
    out = ${fn.name}(${take})
${fn.returns === "list" ? "    out = _from_list(out)\n" : fn.returns === "tree" ? "    out = _from_tree(out)\n" : fn.returns === "double" ? "    out = round(out, 5) if isinstance(out, (int, float)) else out\n" : ""}${fn.any ? `    out = ${SET[fn.any]} if isinstance(out, (list, tuple, set)) else out\n` : ""}    return list(out) if isinstance(out, tuple) else out
`;
}

function scriptAround(fn: SolveFn): string {
  const take = fn.params
    .map(([, type], i) =>
      type === "list"
        ? `toList(args[${i}])`
        : type === "tree"
          ? `toTree(args[${i}])`
          : `args[${i}]`,
    )
    .join(", ");
  const give =
    fn.returns === "list"
      ? "fromList(out)"
      : fn.returns === "tree"
        ? "fromTree(out)"
        : fn.returns === "double"
          ? "Math.round(out * 1e5) / 1e5"
          : fn.any === "order"
            ? "tidy(out)"
            : fn.any === "sets"
              ? "tidy(out.map(tidy))"
              : "out";
  return `
;function ListNode(val, next) { this.val = val === undefined ? 0 : val; this.next = next === undefined ? null : next; }
function TreeNode(val, left, right) { this.val = val === undefined ? 0 : val; this.left = left === undefined ? null : left; this.right = right === undefined ? null : right; }
function __solve() {
  var args = JSON.parse(JSON.stringify(Array.prototype.slice.call(arguments)));
  function order(a, b) { var x = Array.isArray(a) ? a : [a], y = Array.isArray(b) ? b : [b]; for (var i = 0; i < Math.min(x.length, y.length); i++) { if (x[i] < y[i]) return -1; if (x[i] > y[i]) return 1; } return x.length - y.length; }
  function tidy(list) { return Array.isArray(list) ? list.slice().sort(order) : list; }
  function toList(values) { var head = null; for (var i = values.length - 1; i >= 0; i--) head = new ListNode(values[i], head); return head; }
  function toTree(values) { if (!values.length || values[0] === null) return null; var root = new TreeNode(values[0]), row = [root], at = 1; while (row.length && at < values.length) { var node = row.shift(); ["left", "right"].forEach(function (side) { if (at < values.length && values[at] !== null) { node[side] = new TreeNode(values[at]); row.push(node[side]); } at++; }); } return root; }
  function fromList(node) { var out = []; while (node) { out.push(node.val); node = node.next; if (out.length > 20000) throw new Error("This list never ends: a next points back"); } return out; }
  function fromTree(root) { var out = [], row = [root]; while (row.some(Boolean)) { var after = []; row.forEach(function (node) { out.push(node ? node.val : null); if (node) after.push(node.left, node.right); }); row = after; } while (out.length && out[out.length - 1] === null) out.pop(); return out; }
  var out = ${camel(fn.name)}(${take});
  return ${give};
}
`;
}

const READ: Record<SolveType, string> = {
  int: "Int",
  long: "Long",
  double: "Double",
  bool: "Bool",
  string: "Text",
  "int[]": "Ints",
  "string[]": "Texts",
  "int[][]": "Rows",
  list: "List",
  tree: "Tree",
};

/** How an answer that is a list or a tree is printed: only the one a problem needs. */
const JAVA_SHOW = {
  list: `    static String showNodes(ListNode v) {
        StringJoiner j = new StringJoiner(",", "[", "]");
        int n = 0;
        for (; v != null; v = v.next) { j.add(show(v.val)); if (++n > 20000) throw new IllegalStateException("This list never ends: a next points back"); }
        return j.toString();
    }
`,
  tree: `    static String showNodes(TreeNode root) {
        List<String> out = new ArrayList<>();
        List<TreeNode> row = new ArrayList<>();
        row.add(root);
        while (row.stream().anyMatch(Objects::nonNull)) {
            List<TreeNode> after = new ArrayList<>();
            for (TreeNode node : row) { out.add(node == null ? "null" : show(node.val)); if (node != null) { after.add(node.left); after.add(node.right); } }
            row = after;
        }
        while (!out.isEmpty() && out.get(out.size() - 1).equals("null")) out.remove(out.size() - 1);
        return "[" + String.join(",", out) + "]";
    }
`,
};
const CPP_SHOW = {
  list: `static void showNodes(ListNode* v) { cout << '['; int n = 0; for (; v; v = v->next) { if (n) cout << ','; show(v->val); if (++n > 20000) { cerr << "This list never ends: a next points back"; exit(1); } } cout << ']'; }
`,
  tree: `static void showNodes(TreeNode* root) {
    vector<string> out;
    vector<TreeNode*> row{root};
    while (any_of(row.begin(), row.end(), [](TreeNode* n) { return n != nullptr; })) {
        vector<TreeNode*> after;
        for (auto* node : row) { out.push_back(node ? to_string(node->val) : "null"); if (node) { after.push_back(node->left); after.push_back(node->right); } }
        row = after;
    }
    while (!out.empty() && out.back() == "null") out.pop_back();
    cout << '[';
    for (size_t i = 0; i < out.size(); i++) cout << (i ? "," : "") << out[i];
    cout << ']';
}
`,
};

const printer = (fn: SolveFn) =>
  fn.returns === "list" || fn.returns === "tree" ? "showNodes" : "show";

function javaAround(fn: SolveFn): string {
  const args = fn.params
    .map(([, type], i) => `        ${JAVA[type]} a${i} = read${READ[type]}();`)
    .join("\n");
  const names = fn.params.map((_, i) => `a${i}`).join(", ");
  const tidy = fn.any
    ? fn.returns === "int[]"
      ? "        java.util.Arrays.sort(out);\n"
      : fn.returns === "string[]"
        ? "        java.util.Arrays.sort(out);\n"
        : `${fn.any === "sets" ? "        for (int[] row : out) java.util.Arrays.sort(row);\n" : ""}        java.util.Arrays.sort(out, java.util.Arrays::compare);\n`
    : "";
  return `import java.util.*;

class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}

class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; }
}

public class Runner {
    static String in;
    static int at = 0;

    static String word() {
        while (at < in.length() && Character.isWhitespace(in.charAt(at))) at++;
        int from = at;
        while (at < in.length() && !Character.isWhitespace(in.charAt(at))) at++;
        return in.substring(from, at);
    }
    static int readInt() { return Integer.parseInt(word()); }
    static long readLong() { return Long.parseLong(word()); }
    static double readDouble() { return Double.parseDouble(word()); }
    static boolean readBool() { return word().equals("1"); }
    static String readText() { int n = readInt(); at++; String s = in.substring(at, at + n); at += n; return s; }
    static int[] readInts() { int n = readInt(); int[] a = new int[n]; for (int i = 0; i < n; i++) a[i] = readInt(); return a; }
    static String[] readTexts() { int n = readInt(); String[] a = new String[n]; for (int i = 0; i < n; i++) a[i] = readText(); return a; }
    static int[][] readRows() { int n = readInt(); int[][] a = new int[n][]; for (int i = 0; i < n; i++) a[i] = readInts(); return a; }
    static ListNode readList() { int[] a = readInts(); ListNode head = null; for (int i = a.length - 1; i >= 0; i--) head = new ListNode(a[i], head); return head; }
    static TreeNode readTree() {
        int n = readInt();
        Integer[] a = new Integer[n];
        for (int i = 0; i < n; i++) { String w = word(); a[i] = w.equals("null") ? null : Integer.valueOf(w); }
        if (n == 0 || a[0] == null) return null;
        TreeNode root = new TreeNode(a[0]);
        ArrayDeque<TreeNode> row = new ArrayDeque<>();
        row.add(root);
        int i = 1;
        while (!row.isEmpty() && i < n) {
            TreeNode node = row.poll();
            if (i < n && a[i] != null) { node.left = new TreeNode(a[i]); row.add(node.left); }
            i++;
            if (i < n && a[i] != null) { node.right = new TreeNode(a[i]); row.add(node.right); }
            i++;
        }
        return root;
    }
    static String show(int v) { return String.valueOf(v); }
    static String show(long v) { return String.valueOf(v); }
    static String show(boolean v) { return String.valueOf(v); }
    static String show(double v) { String s = String.format(Locale.ROOT, "%.5f", v).replaceAll("0+$", "").replaceAll("\\\\.$", ""); return s.equals("-0") ? "0" : s; }
    static String show(String v) { return v == null ? "null" : "\\"" + v.replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"") + "\\""; }
    static String show(int[] v) { if (v == null) return "null"; StringJoiner j = new StringJoiner(",", "[", "]"); for (int x : v) j.add(show(x)); return j.toString(); }
    static String show(String[] v) { if (v == null) return "null"; StringJoiner j = new StringJoiner(",", "[", "]"); for (String x : v) j.add(show(x)); return j.toString(); }
    static String show(int[][] v) { if (v == null) return "null"; StringJoiner j = new StringJoiner(",", "[", "]"); for (int[] x : v) j.add(show(x)); return j.toString(); }
${fn.returns === "list" ? JAVA_SHOW.list : fn.returns === "tree" ? JAVA_SHOW.tree : ""}
    public static void main(String[] argv) throws Exception {
        in = new String(System.in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
${args}
        ${JAVA[fn.returns]} out = new Solution().${camel(fn.name)}(${names});
${tidy}        System.out.println(${printer(fn)}(out));
    }
}
`;
}

function cppAround(fn: SolveFn): string {
  const args = fn.params.map(([, type], i) => `    auto a${i} = read${READ[type]}();`).join("\n");
  const names = fn.params.map((_, i) => `a${i}`).join(", ");
  const tidy = fn.any
    ? `${fn.any === "sets" ? "    for (auto& row : out) sort(row.begin(), row.end());\n" : ""}    sort(out.begin(), out.end());\n`
    : "";
  return `#include <bits/stdc++.h>
using namespace std;
struct ListNode { int val; ListNode* next; ListNode() : val(0), next(nullptr) {} ListNode(int v) : val(v), next(nullptr) {} ListNode(int v, ListNode* n) : val(v), next(n) {} };
struct TreeNode { int val; TreeNode *left, *right; TreeNode() : val(0), left(nullptr), right(nullptr) {} TreeNode(int v) : val(v), left(nullptr), right(nullptr) {} TreeNode(int v, TreeNode* l, TreeNode* r) : val(v), left(l), right(r) {} };
#include "main.cpp"

static int readInt() { int v = 0; cin >> v; return v; }
static long long readLong() { long long v = 0; cin >> v; return v; }
static double readDouble() { double v = 0; cin >> v; return v; }
static bool readBool() { int v = 0; cin >> v; return v == 1; }
static string readText() { int n = readInt(); cin.get(); string s; while (n-- > 0) s += (char)cin.get(); return s; }
static vector<int> readInts() { int n = readInt(); vector<int> a(n); for (auto& x : a) x = readInt(); return a; }
static vector<string> readTexts() { int n = readInt(); vector<string> a(n); for (auto& x : a) x = readText(); return a; }
static vector<vector<int>> readRows() { int n = readInt(); vector<vector<int>> a(n); for (auto& x : a) x = readInts(); return a; }
static ListNode* readList() { auto a = readInts(); ListNode* head = nullptr; for (int i = (int)a.size() - 1; i >= 0; i--) head = new ListNode(a[i], head); return head; }
static TreeNode* readTree() {
    int n = readInt();
    vector<string> a(n);
    for (auto& x : a) cin >> x;
    if (!n || a[0] == "null") return nullptr;
    TreeNode* root = new TreeNode(stoi(a[0]));
    queue<TreeNode*> row;
    row.push(root);
    for (int i = 1; !row.empty() && i < n;) {
        TreeNode* node = row.front();
        row.pop();
        if (i < n && a[i] != "null") { node->left = new TreeNode(stoi(a[i])); row.push(node->left); }
        i++;
        if (i < n && a[i] != "null") { node->right = new TreeNode(stoi(a[i])); row.push(node->right); }
        i++;
    }
    return root;
}
static void show(int v) { cout << v; }
static void show(long long v) { cout << v; }
static void show(bool v) { cout << (v ? "true" : "false"); }
static void show(double v) { char b[64]; snprintf(b, sizeof b, "%.5f", v); string s(b); while (s.back() == '0') s.pop_back(); if (s.back() == '.') s.pop_back(); cout << (s == "-0" ? "0" : s); }
static void show(const string& v) { cout << '"'; for (char c : v) { if (c == '"' || c == '\\\\') cout << '\\\\'; cout << c; } cout << '"'; }
template <class T> static void show(const vector<T>& v) { cout << '['; bool first = true; for (const auto& x : v) { if (!first) cout << ','; first = false; show(x); } cout << ']'; }
${fn.returns === "list" ? CPP_SHOW.list : fn.returns === "tree" ? CPP_SHOW.tree : ""}
int main() {
${args}
    auto out = Solution().${camel(fn.name)}(${names});
${tidy}    ${printer(fn)}(out);
    cout << endl;
}
`;
}

/** The student's files, with what's around them, ready to run. */
export function solveFiles(files: Files, fn: SolveFn, language: SolveIn): Files {
  const own = files[SOLVE_FILE[language]] ?? "";
  if (language === "python") return { "main.py": own.replace(/\n*$/, "\n") + pythonAround(fn) };
  if (language === "javascript")
    return { "script.js": own.replace(/\n*$/, "\n") + scriptAround(fn) };
  if (language === "java") return { "Main.java": own, "Runner.java": javaAround(fn) };
  return { "main.cpp": own, "runner.cpp": cppAround(fn) };
}

/* -------------------------------------------------------------------------------- Checks */

/** A test's input as a compiled program reads it: numbers apart by spaces, texts by length. */
export function solveInput(fn: SolveFn, args: readonly JsonValue[]): string {
  const write = (value: JsonValue, type: SolveType): string => {
    if (type === "string") return `${String(value).length} ${String(value)}`;
    if (type === "bool") return value ? "1" : "0";
    if (type === "tree" || type === "list" || type === "int[]")
      return [(value as JsonValue[]).length, ...(value as JsonValue[]).map(String)].join(" ");
    if (type === "string[]")
      return [
        (value as JsonValue[]).length,
        ...(value as JsonValue[]).map((v) => write(v, "string")),
      ].join(" ");
    if (type === "int[][]")
      return [
        (value as JsonValue[]).length,
        ...(value as JsonValue[]).map((v) => write(v, "int[]")),
      ].join(" ");
    return String(value);
  };
  return `${fn.params.map(([, type], i) => write(args[i] ?? null, type)).join("\n")}\n`;
}

/** A value as Python writes it. */
export function pythonLiteral(value: JsonValue): string {
  if (value === null) return "None";
  if (typeof value === "boolean") return value ? "True" : "False";
  if (Array.isArray(value)) return `[${value.map(pythonLiteral).join(", ")}]`;
  return typeof value === "object" ? JSON.stringify(value) : JSON.stringify(value);
}
/** A test as a person reads it: `max_sum([1, 2], 3)`. */
export const solveCall = (fn: SolveFn, args: readonly JsonValue[]) =>
  `${fn.name}(${args.map(pythonLiteral).join(", ")})`;

export function solveChecks(fn: SolveFn, cases: readonly SolveCase[], language: SolveIn): Check[] {
  return cases.map(({ args, expected, label }): Check => {
    const name = label ?? solveCall(fn, args);
    if (language === "python")
      return {
        kind: "py",
        label: name,
        test: `expect_equal(_solve(${args.map(pythonLiteral).join(", ")}), ${pythonLiteral(expected)})`,
        want: pythonLiteral(expected),
      };
    if (language === "javascript")
      return { kind: "call", label: name, fn: "__solve", args: [...args], expected };
    return {
      kind: "call",
      label: name,
      fn: "__run",
      args: [solveInput(fn, args)],
      expected: JSON.stringify(expected),
    };
  });
}

/** The language of a student's files, when they're an answer to such a problem. */
export const solveLanguage = (files: Files): SolveIn =>
  SOLVE_IN.find((language) => files[SOLVE_FILE[language]] !== undefined) ?? "python";

/** A task and a student's files, as they're run: the language they chose, and its tests. */
export function readyToRun(
  task: Pick<Task, "language" | "visibleChecks" | "solve">,
  files: Files,
  secret?: Pick<TaskPrivate, "hiddenChecks" | "hiddenCases">,
): { files: Files; language: RunLanguage; shown: Check[]; hidden: Check[] } {
  if (!task.solve)
    return {
      files,
      language: task.language,
      shown: task.visibleChecks,
      hidden: secret?.hiddenChecks ?? [],
    };
  const { fn, cases } = task.solve;
  const language = solveLanguage(files);
  return {
    files: solveFiles(files, fn, language),
    language,
    shown: solveChecks(fn, cases, language),
    hidden: solveChecks(fn, secret?.hiddenCases ?? [], language),
  };
}
