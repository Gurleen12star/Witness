import type { AddressInfo } from "node:net";
import type { Check } from "@witness/shared";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, expect, it } from "vitest";
import { runMysql } from "./modules/grading/native/mysql.js";
import { askRunner } from "./modules/grading/native/remote.js";
import { runNative } from "./modules/grading/native/run.js";
import { buildRunner } from "./runner-app.js";

const TOKEN = "a-token-of-the-runner";
let runner: FastifyInstance;
let at: string;
beforeAll(async () => {
  runner = buildRunner(TOKEN);
  await runner.listen({ host: "127.0.0.1", port: 0 });
  at = `http://127.0.0.1:${String((runner.server.address() as AddressInfo).port)}`;
});
afterAll(() => runner.close());

const checks: Check[] = [{ kind: "output", label: "greets", expected: ["Hello Asha"] }];
const files = { "main.py": "print('Hello', 'Asha')" };

it("runs a program for whoever has the token, and nobody else", async () => {
  process.env["RUNNER_TOKEN"] = TOKEN;
  try {
    const job = { kind: "native", files, checks, language: "python" } as const;
    const far = await askRunner(at, job);
    expect(far).toEqual(await runNative(files, checks, "python"));
    expect(far).toMatchObject({ results: [{ passed: true }] });
    process.env["RUNNER_TOKEN"] = "something else";
    await expect(askRunner(at, job)).rejects.toThrow("401");
  } finally {
    delete process.env["RUNNER_TOKEN"];
  }
  const wrong = await runner.inject({
    method: "POST",
    url: "/run",
    headers: { authorization: `Bearer ${TOKEN}` },
    payload: { kind: "native", files: {}, checks: [], language: "bash" },
  });
  expect(wrong.statusCode).toBe(400);
  expect(() => buildRunner("short")).toThrow("16 characters");
});

it("is where the API sends programs once it knows where the runner is", async () => {
  const seen: string[] = [];
  const stand = buildRunner(TOKEN);
  stand.addHook("onRequest", (request, _reply, done) => {
    seen.push(request.url);
    done();
  });
  await stand.listen({ host: "127.0.0.1", port: 0 });
  process.env["RUNNER_TOKEN"] = TOKEN;
  // A slash at the end is easily written by hand.
  process.env["RUNNER_URL"] =
    `http://127.0.0.1:${String((stand.server.address() as AddressInfo).port)}/`;
  const answer = runNative(files, checks, "python");
  const none = await runMysql({}, []);
  // The stand-in runs in this process too, so it must not send the program on to itself.
  delete process.env["RUNNER_URL"];
  expect((await answer).results[0]?.passed).toBe(true);
  expect(none).toEqual([]);
  expect(seen).toEqual(["/run"]);
  delete process.env["RUNNER_TOKEN"];
  await stand.close();
});
