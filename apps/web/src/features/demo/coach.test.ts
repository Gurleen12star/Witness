import { describe, expect, it } from "vitest";
import { coach, nextChunk, remainder, score } from "./coach";
import { exercises, type TrackId } from "./exercises";
import { tokenize } from "./highlight";

const exercise = (track: TrackId) => {
  const found = exercises.find((item) => item.track === track);
  if (!found) throw new Error(track);
  return found;
};

describe("ghost writing", () => {
  it("follows the solution whatever the spacing", () => {
    const web = exercise("web");
    expect(remainder("tot", web)).toBe("al += price;");
    expect(remainder("total+=", web)).toBe(" price;");
    expect(remainder("total  +=  pr", web)).toBe("ice;");
    expect(remainder("totals", web)).toBeNull();
  });

  it("predicts the rest of the current word, or the next symbols", () => {
    expect(nextChunk("al += price;")).toBe("al");
    expect(nextChunk(" += price;")).toBe(" +=");
    expect(nextChunk("")).toBe("");
  });

  it("ignores case for SQL", () => {
    expect(remainder("group by", exercise("data"))).toBe(" city");
  });
});

describe("coach", () => {
  it("starts with the first idea's tip and no progress", () => {
    const state = coach(exercise("web"), "");
    expect(state.reached).toBe(0);
    expect(state.comment).toMatch(/variable that keeps the sum/);
    expect(state.ghost).toBe("total");
  });

  it("draws one idea at a time as the line grows", () => {
    const web = exercise("web");
    expect(coach(web, "total").reached).toBe(1);
    expect(coach(web, "total +=").reached).toBe(2);
    const done = coach(web, "total += price");
    expect(done.reached).toBe(3);
    expect(done.ghost).toBe("");
    expect(done.comment).toMatch(/Press Run/);
  });

  it("stops predicting when the line leaves the solution", () => {
    const state = coach(exercise("web"), "total = pri");
    expect(state.onTrack).toBe(false);
    expect(state.ghost).toBe("");
    expect(state.comment).toMatch(/doesn't look right/);
  });

  it("has flow stages that a correct answer completes, for every track", () => {
    for (const item of exercises) {
      const state = coach(item, item.hints[2]);
      expect(state.reached, item.track).toBe(state.total);
    }
  });
});

describe("score", () => {
  it("rewards fewer hints", () => {
    expect(score("correct", 0, 0)?.points).toBe(100);
    expect(score("correct", 1, 0)?.points).toBe(80);
    expect(score("correct", 2, 0)?.points).toBe(60);
    expect(score("correct", 3, 0)?.points).toBe(30);
  });

  it("costs a little for accepted ghost writing and for almost-right lines", () => {
    expect(score("correct", 0, 2)?.points).toBe(90);
    expect(score("almost", 0, 0)?.points).toBe(90);
    expect(score("correct", 3, 10)?.points).toBe(10);
  });

  it("gives no score until the line works", () => {
    expect(score("wrong", 0, 0)).toBeNull();
    expect(score("empty", 0, 0)).toBeNull();
  });
});

describe("highlight", () => {
  it("colours each kind of token", () => {
    const tokens = tokenize("const prices = [199]; // cart", "JavaScript");
    expect(tokens.find((t) => t.text === "const")?.kind).toBe("keyword");
    expect(tokens.find((t) => t.text === "199")?.kind).toBe("number");
    expect(tokens.find((t) => t.text === "// cart")?.kind).toBe("comment");
  });

  it("knows functions, types and SQL keywords in any case", () => {
    expect(tokenize("sum(marks)", "Python")[0]?.kind).toBe("function");
    expect(tokenize("const OrderBook& book", "C++").find((t) => t.text === "OrderBook")?.kind).toBe(
      "type",
    );
    expect(tokenize("group by city", "SQL")[0]?.kind).toBe("keyword");
  });

  it("keeps every character", () => {
    const code = 'console.log("Total: ₹" + total);';
    expect(
      tokenize(code, "JavaScript")
        .map((t) => t.text)
        .join(""),
    ).toBe(code);
  });
});
