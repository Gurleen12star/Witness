import { describe, expect, it } from "vitest";
import {
  followUpFor,
  hintsFor,
  judgeAnswer,
  probeFor,
  projectQuestions,
  scoreInterview,
} from "./interviewer.js";

describe("followUpFor", () => {
  it("asks for more when the answer is short", () => {
    expect(followUpFor("technical", "Find two numbers", "use a loop")).toMatch(/say more/);
  });
  it("asks for complexity, then edge cases, in a technical round", () => {
    const question = "Talk me through how you'd find two numbers that add up to the target";
    expect(
      followUpFor(
        question ? "technical" : "technical",
        question,
        "I would loop over every pair of numbers and check whether they add up to the target value given",
      ),
    ).toMatch(/complexity/);
    expect(
      followUpFor(
        "technical",
        question,
        "I loop over every pair, which is O(n^2), then use a hash map to make it linear time instead",
      ),
    ).toMatch(/edge case/);
  });
  it("asks for the student's own action and the result in a behavioural round", () => {
    expect(
      followUpFor(
        "behavioural",
        "A conflict",
        "During our hackathon project my team disagreed about which database to use for the app",
      ),
    ).toMatch(/yourself/);
    expect(
      followUpFor(
        "behavioural",
        "A conflict",
        "During our hackathon project I decided to compare both databases with a quick test and showed the team the numbers",
      ),
    ).toMatch(/result/);
  });
  it("moves on when the answer is complete", () => {
    expect(
      followUpFor(
        "behavioural",
        "A conflict",
        "During our hackathon project I decided to benchmark both options. In the end we shipped on time and I learned to settle arguments with data.",
      ),
    ).toBeNull();
  });
});

describe("scoreInterview", () => {
  it("scores a thoughtful interview above a thin one", () => {
    const strong = scoreInterview("technical", [
      {
        question: "q1",
        answer:
          "First I'd use a hash map because lookups are O(1), so the whole pass is linear. Then I'd handle empty arrays and duplicates. The trade-off is extra memory, but 10,000 items fit easily.",
      },
      {
        question: "q2",
        answer:
          "Then I'd test with an empty array, one item, negatives and a large input, since those break naive loops.",
      },
    ]);
    const thin = scoreInterview("technical", [
      { question: "q1", answer: "loop" },
      { question: "q2", answer: "" },
    ]);
    expect(strong.overall).toBeGreaterThan(thin.overall);
    expect(strong.rubric.map((line) => line.name)).toEqual([
      "Problem solving",
      "Communication",
      "Depth",
      "Judgment",
    ]);
    expect(strong.rubric.find((line) => line.name === "Judgment")?.evidence).toMatch(/trade-off/);
    expect(thin.verdict).toBe("Keep practising");
    for (const line of [...strong.rubric, ...thin.rubric]) {
      expect(line.score).toBeGreaterThanOrEqual(1);
      expect(line.score).toBeLessThanOrEqual(5);
    }
  });
});

describe("projectQuestions", () => {
  it("asks about what the project actually uses", () => {
    const questions = projectQuestions({
      "package.json": JSON.stringify({
        dependencies: { express: "4", mongoose: "8", jsonwebtoken: "9" },
      }),
      "routes/users.js": "router.post('/login')",
      "README.md": "# Notes app",
    });
    const all = questions.join(" ");
    expect(all).toMatch(/express/);
    expect(all).toMatch(/routes\/users\.js/);
    expect(all).toMatch(/mongoose/);
    expect(all).toMatch(/log in/);
    expect(all).toMatch(/no tests/);
    expect(questions.length).toBeLessThanOrEqual(8);
  });
  it("still asks good questions of a bare project", () => {
    expect(projectQuestions({ "index.html": "<h1>Hi</h1>" }).length).toBeGreaterThanOrEqual(3);
  });
});

describe("judgeAnswer", () => {
  const points = [
    { label: "the cost", any: ["quadratic", "n2"] },
    { label: "the map", any: ["hash*", "map"] },
    { label: "an edge case", any: ["empty"] },
  ];
  it("names what is there and what isn't", () => {
    const some = judgeAnswer("Trying every pair is quadratic, so I would use a hash map.", points);
    expect(some.verdict).toBe("partly");
    expect(some.missing).toEqual(["an edge case"]);
    expect(probeFor(some, 0)).toContain("an edge case");
    const all = judgeAnswer("Every pair is quadratic; a map is faster; empty gives none.", points);
    expect(all.verdict).toBe("right");
    expect(probeFor(all, 0)).toBeNull();
    expect(judgeAnswer("I really do not know this one at all", points).verdict).toBe("wrong");
  });
  it("gives hints that say a little more each time", () => {
    const hints = hintsFor(points, "Every pair is n². Then a map.");
    expect(hints).toHaveLength(3);
    expect(hints[2]).toContain("Every pair is n².");
  });
  it("counts right answers in the score", () => {
    const turn = { question: "Q", answer: "First I sort, then I scan because it is linear O(n)." };
    const right = scoreInterview("technical", [{ ...turn, verdict: "right" }]);
    const wrong = scoreInterview("technical", [{ ...turn, verdict: "wrong" }]);
    expect(right.overall).toBeGreaterThan(wrong.overall + 40);
  });
});
