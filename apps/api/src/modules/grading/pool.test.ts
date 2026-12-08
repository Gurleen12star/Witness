import type { Check } from "@witness/shared";
import { afterAll, describe, expect, it } from "vitest";
import { createWorkerGrader } from "./pool.js";

const call = (fn: string, expected: number): Check => ({
  kind: "call",
  fn,
  args: [2, 3],
  expected,
  label: fn,
});

describe("grading on worker threads", () => {
  const grader = createWorkerGrader({ size: 2, timeoutMs: 6_000 });
  afterAll(() => grader.close());

  it("grades off the main thread, several at once", async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        grader.grade({ "script.js": `function add(a, b) { return a + b + ${index}; }` }, [
          call("add", 5),
        ]),
      ),
    );
    expect(results.map((result) => result[0]?.passed)).toEqual([true, false, false, false, false]);
  }, 60_000);

  it("keeps answering while a submission runs too long, and replaces the worker", async () => {
    const slow = grader.grade(
      { "script.js": "const a = []; while (true) a.push(new Array(1e6).fill(1));" },
      [call("x", 1)],
    );
    // The server's own thread stays free meanwhile.
    const started = Date.now();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(Date.now() - started).toBeLessThan(500);
    expect((await slow)[0]?.passed).toBe(false);
    const after = await grader.grade({ "script.js": "function add(a, b) { return a + b; }" }, [
      call("add", 5),
    ]);
    expect(after[0]?.passed).toBe(true);
  }, 60_000);
});
