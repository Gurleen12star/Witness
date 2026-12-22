import { describe, expect, it } from "vitest";
import { followUpFor, projectQuestions, scoreInterview } from "./interviewer";
import { readZip, ZipError } from "./zip";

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

/** A tiny zip with one stored and one deflated file, inside a top folder. */
async function deflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const stream = new ReadableStream<BufferSource>({
    start(controller) {
      controller.enqueue(data as BufferSource);
      controller.close();
    },
  }).pipeThrough(new CompressionStream("deflate-raw"));
  const reader = stream.getReader();
  const parts: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
  }
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

async function makeZip(
  entries: { name: string; text: string; deflate: boolean }[],
): Promise<ArrayBuffer> {
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const raw = encoder.encode(entry.text);
    const data = entry.deflate ? await deflateRaw(raw) : raw;
    const local = new Uint8Array(30 + name.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(8, entry.deflate ? 8 : 0, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, raw.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(10, entry.deflate ? 8 : 0, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, raw.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  const all = new Uint8Array(offset + centralSize + 22);
  let at = 0;
  for (const part of [...locals, ...centrals, end]) {
    all.set(part, at);
    at += part.length;
  }
  return all.buffer;
}

describe("readZip", () => {
  it("reads stored and deflated text files and drops the top folder", async () => {
    const files = await readZip(
      await makeZip([
        { name: "app/README.md", text: "# App", deflate: false },
        { name: "app/src/index.js", text: "console.log('hi');".repeat(20), deflate: true },
        { name: "app/node_modules/x/index.js", text: "skip", deflate: false },
        { name: "app/logo.png", text: "binary", deflate: false },
      ]),
    );
    expect(Object.keys(files).sort()).toEqual(["README.md", "src/index.js"]);
    expect(files["src/index.js"]).toContain("console.log('hi');");
  });
  it("refuses a file that isn't a zip", async () => {
    await expect(readZip(new TextEncoder().encode("hello").buffer)).rejects.toBeInstanceOf(
      ZipError,
    );
  });
});
