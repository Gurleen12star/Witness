import type { CheckResult, Difficulty } from "@witness/shared";

/** What kind of mistake one failed test most likely shows, read from what it expected and got. */
export type Diagnosis = {
  kind:
    | "no-return"
    | "crashed"
    | "wrong-type"
    | "off-by-one"
    | "order"
    | "spacing"
    | "case"
    | "partial"
    | "hidden"
    | "value";
  title: string;
  tip: string;
};

const NOTHING = new Set(["", "undefined", "none", "null", "nothing"]);

const unquote = (text: string) => text.trim().replace(/^(["'`])([\s\S]*)\1$/, "$2");

const asNumber = (text: string): number | null => {
  const value = unquote(text);
  return /^-?\d+(\.\d+)?$/.test(value) ? Number(value) : null;
};

const asList = (text: string): string[] | null => {
  const value = text.trim();
  if (!/^\[[\s\S]*\]$/.test(value)) return null;
  const inner = value.slice(1, -1).trim();
  return inner ? inner.split(",").map((item) => item.trim()) : [];
};

const kindOf = (text: string): string => {
  const value = text.trim();
  if (/^(["'`])[\s\S]*\1$/.test(value)) return "text";
  if (asNumber(value) !== null) return "number";
  if (/^\[[\s\S]*\]$/.test(value)) return "list";
  if (/^\{[\s\S]*\}$/.test(value)) return "object";
  if (/^(true|false)$/i.test(value)) return "boolean";
  return "text";
};

/**
 * Reads one test that failed and names the likely mistake, with one thing to try. It never
 * writes code: it points at where to look, the way a mentor at the next desk would.
 */
export function diagnose(result: CheckResult): Diagnosis {
  if (result.hidden && result.label === "A corner case")
    return {
      kind: "hidden",
      title: "A corner case failed",
      tip: "It's the smallest input or one at the edge: nothing in it, a single item, all the same. Walk through your code with each of them.",
    };
  if (result.hidden && result.label === "A long input")
    return {
      kind: "hidden",
      title: "A long input failed",
      tip: "Either the answer is wrong once the numbers get large, or the code is too slow. Count your loops: one inside another is the usual reason.",
    };
  if (result.hidden) {
    return {
      kind: "hidden",
      title: "A hidden test failed",
      tip: "Hidden tests try the edges: an empty input, one item, zero, negatives, repeats and the largest sizes. Try each by hand before you submit again.",
    };
  }
  const expected = result.expected;
  const got = result.got;
  if (got === undefined && expected === undefined) {
    return {
      kind: "value",
      title: "This check didn't hold",
      tip: "Read the check's name closely: it says what the code must do. Run it again and watch the output panel.",
    };
  }
  const gotText = (got ?? "").trim();
  if (/error|exception|traceback|is not defined|cannot read/i.test(gotText)) {
    return {
      kind: "crashed",
      title: "Your code stopped with an error",
      tip: "The first line of the error names what went wrong and the line it happened on. Fix that line first: every other test may pass once it runs.",
    };
  }
  if (NOTHING.has(unquote(gotText).toLowerCase())) {
    return {
      kind: "no-return",
      title: "Nothing came back",
      tip: "The function ran but returned nothing. Check that every path ends in a return, and that you return the value rather than print it.",
    };
  }
  if (expected === undefined) {
    return {
      kind: "value",
      title: "Not the value expected",
      tip: "Compare your output with the example in the question.",
    };
  }
  if (kindOf(expected) !== kindOf(gotText)) {
    return {
      kind: "wrong-type",
      title: `Expected a ${kindOf(expected)}, got a ${kindOf(gotText)}`,
      tip: "The answer has the right idea but the wrong shape. Look at the last step: are you turning it into text, or wrapping it in a list, when you shouldn't?",
    };
  }
  const wantNumber = asNumber(expected);
  const gotNumber = asNumber(gotText);
  if (wantNumber !== null && gotNumber !== null && Math.abs(wantNumber - gotNumber) === 1) {
    return {
      kind: "off-by-one",
      title: "Off by one",
      tip: "One more or one fewer than expected usually means a loop's start or end, or < where <= was meant. Walk the smallest example by hand.",
    };
  }
  const wantList = asList(expected);
  const gotList = asList(gotText);
  if (wantList && gotList) {
    const sorted = (items: string[]) => [...items].sort().join(",");
    if (wantList.length === gotList.length && sorted(wantList) === sorted(gotList)) {
      return {
        kind: "order",
        title: "Right items, wrong order",
        tip: "Every item is there, but not in the order asked for. Re-read how the question wants them ordered.",
      };
    }
    if (gotList.length > 0 && gotList.length < wantList.length) {
      return {
        kind: "partial",
        title: `Only ${gotList.length} of ${wantList.length} items`,
        tip: "Some items are missing. A loop may stop early, or a condition may skip ones it should keep.",
      };
    }
  }
  const plainWant = unquote(expected);
  const plainGot = unquote(gotText);
  if (plainWant.replace(/\s+/g, "") === plainGot.replace(/\s+/g, "")) {
    return {
      kind: "spacing",
      title: "Only the spacing differs",
      tip: "The words match but the spaces or line breaks don't. Look for an extra space, a missing one, or a trailing newline.",
    };
  }
  if (plainWant.toLowerCase() === plainGot.toLowerCase()) {
    return {
      kind: "case",
      title: "Only capital letters differ",
      tip: "Same letters, different case. Check where the text is built and whether it should be upper or lower case.",
    };
  }
  return {
    kind: "value",
    title: "A different value came back",
    tip: "Run the example from the question in your head, step by step, and note the value after each line. The first step where it differs from what you expect is the bug.",
  };
}

/** Minutes a student at the right level would usually spend, by difficulty. */
export const TARGET_MINUTES: Record<Difficulty, number> = { easy: 15, medium: 30, hard: 45 };

export type Pace = { label: string; tone: "quick" | "steady" | "long" };

/** How the time spent compares with the usual time for this difficulty. */
export function paceOf(seconds: number, difficulty: Difficulty): Pace {
  const target = TARGET_MINUTES[difficulty] * 60;
  if (seconds <= target * 0.6) return { label: "Quicker than usual", tone: "quick" };
  if (seconds <= target * 1.25) return { label: "About the usual time", tone: "steady" };
  return { label: "Longer than usual, which is fine while learning", tone: "long" };
}

export type TimelinePoint = {
  id: string;
  /** Minutes since the first submission. */
  minute: number;
  points: number;
  passed: boolean;
  attempt: number;
};

/** Submissions as points on a time line, oldest first, for the progress chart. */
export function timeline(
  submits: { id: string; createdAt: string; points: number | null; passed: boolean | null }[],
): TimelinePoint[] {
  const ordered = [...submits].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  const start = ordered[0] ? Date.parse(ordered[0].createdAt) : 0;
  return ordered.map((entry, index) => ({
    id: entry.id,
    minute: Math.max(0, (Date.parse(entry.createdAt) - start) / 60000),
    points: Math.max(0, entry.points ?? 0),
    passed: Boolean(entry.passed),
    attempt: index + 1,
  }));
}

/** Round tick values for an axis from 0 to `max`, about `count` of them. */
export function ticks(max: number, count = 4): number[] {
  if (max <= 0) return [0];
  const raw = max / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  const values: number[] = [];
  for (let value = 0; value <= max + 1e-9; value += step) values.push(Number(value.toFixed(6)));
  return values;
}
