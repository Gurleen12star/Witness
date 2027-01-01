import { afterAll, expect, it } from "vitest";
import { loadConfig } from "./config.js";
import { createProviders } from "./modules/oauth/providers.js";
import { client } from "./test/client.js";
import { createHarness, type Harness } from "./test/harness.js";

const config = (path: string) =>
  loadConfig({
    NODE_ENV: "test",
    DATABASE_URL: "postgres://x/y",
    APP_ORIGIN: "https://witness.test",
    API_ORIGIN: "https://witness.test",
    API_PATH: path,
    GITHUB_CLIENT_ID: "id",
    GITHUB_CLIENT_SECRET: "secret",
  });
let h: Harness | undefined;
afterAll(() => h?.close());

it("answers under the website's own address when its host passes a path on", async () => {
  h = await createHarness({ config: config("/api") });
  const c = client(h);
  expect((await c.get("/api/healthz")).json()).toEqual({ status: "ok" });
  expect((await c.get("/healthz")).statusCode).toBe(200);
  expect((await c.get("/api/learn/workspace")).statusCode).toBe(401);
  expect((await c.get("/apiary")).statusCode).toBe(404);
  const { github } = createProviders(config("/api"), { now: () => new Date() });
  const url = github?.authorizationUrl("state-of-the-student", "v".repeat(43)).toString() ?? "";
  expect(decodeURIComponent(url)).toContain("https://witness.test/api/auth/oauth/github/callback");
  expect(() => config("api/")).toThrow(/API_PATH/);
});
