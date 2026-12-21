import { describe, expect, it } from "vitest";
import type { Check } from "@witness/shared";
import { runNative } from "./run.js";

const softmax = `import numpy as np

def softmax(z):
    z = np.asarray(z, dtype=float)
    e = np.exp(z - z.max())
    return e / e.sum()

print("ready")
`;

const checks: Check[] = [
  { kind: "py", label: "Sums to one", test: "expect_close(softmax([1, 2, 3]).sum(), 1.0)" },
  {
    kind: "py",
    label: "Stays finite for big scores",
    test: "expect_close(softmax([1000, 1000]), [0.5, 0.5])",
  },
  {
    kind: "py",
    label: "Written by hand",
    test: 'check("scipy" not in imports, "Write it with numpy only.")',
  },
];

describe("python data checks on the server", () => {
  it("runs main.py, then each check in its namespace", async () => {
    const run = await runNative({ "main.py": softmax }, checks, "python");
    expect(run.results.map((r) => r.passed)).toEqual([true, true, true]);
    expect(run.printed).toEqual(["ready"]);
  });

  it("says what was expected and what came back", async () => {
    const naive = softmax.replace("z - z.max()", "z");
    const run = await runNative({ "main.py": naive }, checks, "python");
    expect(run.results[0]?.passed).toBe(true);
    expect(run.results[1]?.passed).toBe(false);
    expect(run.results[1]?.expected).toBe("[0.5, 0.5]");
  });

  it("reports the student's error on every check, with their line", async () => {
    const broken = "import numpy as np\n\ndef softmax(z):\n    return np.exp(z) / missing\n";
    const run = await runNative({ "main.py": broken }, checks.slice(0, 1), "python");
    expect(run.results[0]?.passed).toBe(false);
    expect(run.results[0]?.got).toMatch(/NameError: name 'missing' is not defined/);
  });

  it("stops a run that never ends", async () => {
    const run = await runNative(
      { "main.py": "while True:\n    pass\n" },
      checks.slice(0, 1),
      "python",
    );
    expect(run.results[0]?.got).toMatch(/seconds, so it was stopped/);
  }, 30_000);

  it("keeps checks apart: one check's changes never reach the next", async () => {
    const run = await runNative(
      { "main.py": "box = [1]\n" },
      [
        { kind: "py", label: "a", test: "box = [9]\ncheck(box == [9])" },
        { kind: "py", label: "b", test: "check(box == [1], got=shown(box))" },
      ],
      "python",
    );
    expect(run.results.map((r) => r.passed)).toEqual([true, true]);
  });

  it("hands back a chart the code drew", async () => {
    const plot = "import matplotlib.pyplot as plt\nplt.plot([1, 2, 3])\nplt.xlabel('epoch')\n";
    const run = await runNative(
      { "main.py": plot },
      [
        {
          kind: "py",
          label: "x label",
          test: "import matplotlib.pyplot as plt\ncheck(plt.gca().get_xlabel() == 'epoch')",
        },
      ],
      "python",
    );
    expect(run.results[0]?.passed).toBe(true);
    expect(run.figures?.[0]).toMatch(/^data:image\/png;base64,/);
  });
});
