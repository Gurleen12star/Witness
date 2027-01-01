import type { Block } from "@witness/shared";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import type { Language } from "../../azure/language.js";
import { client, signUpAndVerify } from "../../test/client.js";
import { createHarness, type Harness } from "../../test/harness.js";

let h: Harness;
const language: Language = {};
const asked: string[] = [];
beforeAll(async () => {
  h = await createHarness({ language });
});
afterAll(() => h.close());
beforeEach(async () => {
  for (const table of ["users", "rate_limits", "hindi_lessons", "hindi_speech"] as const)
    await h.db.deleteFrom(table).execute();
  asked.length = 0;
  language.translate = (texts) => {
    asked.push("translate");
    return Promise.resolve(texts.map((text) => `हि ${text}`));
  };
  language.speak = (text) => {
    asked.push("speak");
    return Promise.resolve(Buffer.from(`mp3:${text.slice(0, 5)}`));
  };
});
const student = async () => {
  const c = client(h);
  await signUpAndVerify(h, c, { email: "a@college.edu", name: "Asha Rao" });
  return c;
};

it("is for signed-in students, and says what there is", async () => {
  const guest = client(h);
  for (const path of ["/hindi/", "/hindi/lessons/html-1-1", "/hindi/speech/html-1"])
    expect((await guest.get(path)).statusCode).toBe(401);
  const c = await student();
  expect((await c.get("/hindi/")).json()).toEqual({ lessons: true, speech: true });
  delete language.translate;
  expect((await c.get("/hindi/")).json()).toEqual({ lessons: false, speech: true });
  expect((await c.get("/hindi/lessons/html-1-1")).statusCode).toBe(503);
  expect((await c.get("/hindi/lessons/nothing")).statusCode).toBe(404);
});

it("translates a lesson once, and gives the kept one to everybody after", async () => {
  const c = await student();
  const first = await c.get("/hindi/lessons/html-1-1");
  const { blocks } = first.json<{ blocks: Block[] }>();
  expect(JSON.stringify(blocks.find((block) => block.type === "p"))).toContain("हि ");
  expect((await c.get("/hindi/lessons/html-1-1")).json()).toEqual({ blocks });
  expect(asked).toEqual(["translate"]);
  // The lesson changed since: it's made anew.
  await h.db.updateTable("hindi_lessons").set({ source: "old" }).execute();
  await c.get("/hindi/lessons/html-1-1");
  expect(asked).toEqual(["translate", "translate"]);
});

it("reads a module's note aloud once, and keeps it", async () => {
  const c = await student();
  const first = await c.get("/hindi/speech/ai-os-5");
  expect(first.headers["content-type"]).toBe("audio/mpeg");
  expect(first.body).toBe((await c.get("/hindi/speech/ai-os-5")).body);
  expect(asked).toEqual(["speak"]);
  expect((await c.get("/hindi/speech/nothing")).statusCode).toBe(404);
});

it("answers plainly when Azure fails, and limits how much one student can have made", async () => {
  const c = await student();
  language.translate = () => Promise.reject(new Error("down"));
  const failed = await c.get("/hindi/lessons/html-1-1");
  expect(failed.statusCode).toBe(503);
  expect(failed.json().error.code).toBe("hindi_unavailable");
  const answers: number[] = [];
  for (let i = 0; i < 31; i++) answers.push((await c.get("/hindi/lessons/html-1-1")).statusCode);
  expect(answers.at(-1)).toBe(429);
});
