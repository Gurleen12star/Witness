import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { client, signUpAndVerify } from "../../test/client.js";
import { createHarness, type Harness } from "../../test/harness.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());
beforeEach(async () => {
  await h.db.deleteFrom("users").execute();
  await h.db.deleteFrom("rate_limits").execute();
});
const url = "/learn/notebook";

describe("the notebook", () => {
  it("needs a signed-in student", async () => {
    expect((await client(h).get(url)).statusCode).toBe(401);
    expect((await client(h).put(`${url}/a`, { value: "", base: 0 })).statusCode).toBe(401);
  });

  it("keeps notes and gives back only what changed since", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "notes@college.edu" });
    const empty = (await c.get(url)).json();
    expect(empty).toEqual({ owner: expect.any(String), notes: [] });
    const first = (await c.put(`${url}/questions`, { value: '{"os":1}', base: 0 })).json();
    expect(first).toEqual({ saved: true, rev: expect.any(Number) });
    const second = (await c.put(`${url}/quizzes`, { value: "[]", base: 0 })).json();
    expect((await c.get(url)).json().notes.map((n: { key: string }) => n.key)).toEqual([
      "questions",
      "quizzes",
    ]);
    expect((await c.get(`${url}?since=${first.rev}`)).json().notes).toEqual([
      { key: "quizzes", value: "[]", rev: second.rev },
    ]);
  });

  it("never saves over what another device wrote", async () => {
    const c = client(h);
    await signUpAndVerify(h, c, { email: "two@college.edu" });
    const { rev } = (await c.put(`${url}/questions`, { value: "phone", base: 0 })).json();
    const late = (await c.put(`${url}/questions`, { value: "laptop", base: 0 })).json();
    expect(late).toEqual({ saved: false, note: { key: "questions", value: "phone", rev } });
    const joined = (await c.put(`${url}/questions`, { value: "both", base: rev })).json();
    expect(joined.saved).toBe(true);
    expect(joined.rev).toBeGreaterThan(rev);
  });

  it("keeps each student's notes to themselves, and refuses what doesn't fit", async () => {
    const a = client(h);
    await signUpAndVerify(h, a, { email: "a@college.edu" });
    await a.put(`${url}/designs`, { value: "mine", base: 0 });
    const b = client(h);
    await signUpAndVerify(h, b, { email: "b@college.edu" });
    expect((await b.get(url)).json().notes).toEqual([]);
    expect((await b.put(`${url}/designs`, { value: "x", base: 0 })).json().saved).toBe(true);
    expect((await b.put(`${url}/Bad%20key`, { value: "x", base: 0 })).statusCode).toBe(400);
    const long = "x".repeat(300_001);
    expect((await b.put(`${url}/designs`, { value: long, base: 0 })).statusCode).toBe(400);
    for (let i = 0; i < 16; i++)
      await b.put(`${url}/board-${i}`, { value: long.slice(1), base: 0 });
    expect((await b.put(`${url}/more`, { value: long.slice(1), base: 0 })).statusCode).toBe(413);
  });
});
