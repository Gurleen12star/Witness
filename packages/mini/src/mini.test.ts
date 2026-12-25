import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { narrate, run, runSolve } from "./index.js";

/**
 * The programs in `fixtures/` were compiled with g++ and javac; the `.out` beside each is what they
 * printed. The engine must print the same, character for character.
 */
const FOLDER = new URL("../fixtures/", import.meta.url);
const programs = readdirSync(FOLDER).filter((name) => /\.(cpp|java)$/.test(name));

describe("the C, C++ and Java engine", () => {
  it.each(programs)("prints what the real compiler's program prints: %s", (name) => {
    const code = readFileSync(new URL(name, FOLDER), "utf8");
    const got = run(code, name.endsWith(".java") ? "java" : "cpp");
    expect(got.error).toBeNull();
    expect(got.out).toBe(readFileSync(new URL(`${name}.out`, FOLDER), "utf8"));
  });

  it("tells mistakes with their line", () => {
    const cpp = (body: string) =>
      run(`#include <iostream>\nusing namespace std;\nint main() {\n${body}\n}`, "cpp").error;
    expect(cpp("int x = 5\ncout << x;")).toMatchObject({ kind: "syntax", line: 4 });
    expect(cpp("cout << y;")).toMatchObject({ kind: "syntax", line: 4 });
    expect(cpp("int a[2] = {1, 2};\ncout << a[2];")).toMatchObject({ kind: "runtime", line: 5 });
    expect(cpp("int z = 0;\ncout << 1 / z;")).toMatchObject({ kind: "runtime", line: 5 });
    expect(cpp("int* p = nullptr;\n*p = 3;")).toMatchObject({ kind: "runtime", line: 5 });
    expect(cpp("while (true) {}")).toMatchObject({ kind: "timeout" });
    const java = run(
      "class Main { public static void main(String[] a) {\nString s = null;\nSystem.out.println(s.length());\n} }",
      "java",
    );
    expect(java.error).toMatchObject({ kind: "runtime", line: 3 });
    expect(java.error?.message).toContain("NullPointerException");
  });

  it("hands a problem's input to Solution and reads the answer", () => {
    const list = { name: "reverseList", params: ["list"], returns: "list" } as const;
    const code =
      "class Solution { public: ListNode* reverseList(ListNode* head) { ListNode* p = nullptr; while (head) { auto n = head->next; head->next = p; p = head; head = n; } return p; } };";
    expect(runSolve(code, "cpp", list, [[1, 2, 3]]).value).toEqual([3, 2, 1]);
    const java =
      "import java.util.*;\nclass Solution { int depth(TreeNode t) { return t == null ? 0 : 1 + Math.max(depth(t.left), depth(t.right)); } }";
    expect(
      runSolve(java, "java", { name: "depth", params: ["tree"], returns: "int" }, [
        [1, 2, 3, null, 4],
      ]).value,
    ).toBe(3);
    const sums =
      "class Solution { public: vector<vector<int>> pairs(vector<int>& a) { vector<vector<int>> r; for (size_t i = 1; i < a.size(); i++) r.push_back({a[i-1], a[i]}); return r; } };";
    expect(
      runSolve(sums, "cpp", { name: "pairs", params: ["int[]"], returns: "int[][]" }, [[4, 5, 6]])
        .value,
    ).toEqual([
      [4, 5],
      [5, 6],
    ]);
  });

  it("records each step with the variables after it", () => {
    const code =
      "#include <iostream>\nusing namespace std;\nint main() {\n  int sum = 0;\n  for (int i = 1; i <= 2; i++) {\n    sum += i;\n  }\n  cout << sum;\n}";
    const steps = narrate(run(code, "cpp", { record: true }).steps, code);
    expect(steps.map((s) => s.l)).toEqual([4, 5, 6, 5, 6, 5, 8]);
    expect(steps[2]?.v).toEqual([
      ["sum", 1],
      ["i", 1],
    ]);
    expect(steps[1]?.n).toContain("`i <= 2`, that is `1 <= 2`, is true");
    expect(steps[5]?.t).toBe(false);
  });
});
