import type { OnboardingAnswers } from "@witness/shared";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { secretBox } from "../../lib/secretbox.js";
import { client, COOKIE, signUpAndVerify } from "../../test/client.js";
import { createHarness, type Harness } from "../../test/harness.js";
import { GitHubError, type GitHubApi, type GitHubRepo } from "./client.js";

/** GitHub, in memory: accounts by token, repositories, and every commit made. */
function fakeGitHub() {
  const commits: { repo: string; files: Record<string, string>; message: string }[] = [];
  const repos = new Map<string, GitHubRepo>();
  const revoked: string[] = [];
  let denied = false;
  const api: GitHubApi = {
    authorizationUrl: (state) => {
      const url = new URL("https://github.com/login/oauth/authorize");
      url.searchParams.set("state", state);
      url.searchParams.set("scope", "public_repo");
      return url;
    },
    token: (code) =>
      code === "bad"
        ? Promise.reject(new GitHubError(401, "bad code"))
        : Promise.resolve(`token-for-${code}`),
    login: (token) => Promise.resolve(token.replace("token-for-", "")),
    repository: (token, owner, name) => {
      if (denied) return Promise.reject(new GitHubError(401, "revoked"));
      const key = `${owner}/${name}`;
      const repo = repos.get(key) ?? {
        fullName: key,
        url: `https://github.com/${key}`,
        branch: "main",
      };
      repos.set(key, repo);
      expect(token).toBe(`token-for-${owner}`);
      return Promise.resolve(repo);
    },
    commit: (_token, repo, files, message) => {
      if (denied) return Promise.reject(new GitHubError(401, "revoked"));
      commits.push({ repo: repo.fullName, files, message });
      const sha = randomBytes(20).toString("hex");
      return Promise.resolve({ sha, url: `${repo.url}/commit/${sha}` });
    },
    revoke: (token) => {
      revoked.push(token);
      return Promise.resolve();
    },
  };
  return {
    api,
    commits,
    revoked,
    deny() {
      denied = true;
    },
    allow() {
      denied = false;
    },
  };
}

const answers: OnboardingAnswers = {
  intent: "learn",
  track: "full_stack",
  experience: "copied",
  webLevel: "html_css",
  goals: ["placement"],
  target: "product",
  style: "code",
  daily: "min_60",
  deadline: "months_6",
  stackMode: "decide",
};

let h: Harness;
let github: ReturnType<typeof fakeGitHub>;
const key = randomBytes(32).toString("base64");

beforeAll(async () => {
  github = fakeGitHub();
  h = await createHarness({ github: { api: github.api, box: secretBox(key) } });
});
afterAll(() => h.close());
beforeEach(async () => {
  await h.db.deleteFrom("users").execute();
  await h.db.deleteFrom("rate_limits").execute();
  github.commits.length = 0;
  github.allow();
});

let students = 0;
async function student() {
  const c = client(h);
  students += 1;
  await signUpAndVerify(h, c, { email: `coder${students}@college.edu` });
  expect((await c.post("/me/onboarding/complete", { answers })).statusCode).toBe(200);
  return c;
}

/** Goes through GitHub's consent and back, the way a browser would. */
async function connect(c: Awaited<ReturnType<typeof student>>, login: string) {
  const start = await c.get("/github/connect");
  expect(start.statusCode).toBe(303);
  const to = new URL(String(start.headers.location));
  expect(to.origin).toBe("https://github.com");
  expect(to.searchParams.get("scope")).toBe("public_repo");
  const state = to.searchParams.get("state") ?? "";
  return callback(c, start, `code=${login}&state=${state}`);
}

/** GitHub's redirect back, carrying the session and the state cookie from the start. */
function callback(
  c: Awaited<ReturnType<typeof student>>,
  start: Awaited<ReturnType<Awaited<ReturnType<typeof student>>["get"]>>,
  query: string,
) {
  const state = start.cookies.find((cookie) => cookie.name.endsWith("witness_github"));
  return h.app.inject({
    method: "GET",
    url: `/auth/oauth/github/callback/repo?${query}`,
    headers: {
      cookie: [
        `${COOKIE}=${c.cookie ?? ""}`,
        ...(state ? [`${state.name}=${state.value}`] : []),
      ].join("; "),
    },
  });
}

describe("connecting GitHub", () => {
  it("connects with public repositories only, and keeps the token sealed", async () => {
    const c = await student();
    expect((await c.get("/github/status")).json().github).toEqual({
      available: true,
      connected: false,
      login: null,
      repo: null,
    });
    const back = await connect(c, "asha-codes");
    expect(back.statusCode).toBe(303);
    expect(String(back.headers.location)).toMatch(/\/learn\/\?github=connected$/);
    expect((await c.get("/github/status")).json().github).toMatchObject({
      connected: true,
      login: "asha-codes",
    });
    const row = await h.db.selectFrom("github_links").select("token").executeTakeFirstOrThrow();
    expect(row.token.toString("utf8")).not.toContain("token-for-asha-codes");
    expect(secretBox(key).open(row.token)).toBe("token-for-asha-codes");
  });

  it("refuses a callback without the state it sent, or for another student", async () => {
    const c = await student();
    const start = await c.get("/github/connect");
    const forged = await callback(c, start, "code=mallory&state=guess");
    expect(String(forged.headers.location)).toMatch(/github=failed$/);
    // Another student can't finish this student's connection.
    const state = new URL(String(start.headers.location)).searchParams.get("state") ?? "";
    const other = await student();
    const stolen = await callback(other, start, `code=mallory&state=${state}`);
    expect(String(stolen.headers.location)).toMatch(/github=failed$/);
    expect((await c.get("/github/status")).json().github.connected).toBe(false);
    expect((await other.get("/github/status")).json().github.connected).toBe(false);
    const cancelled = await c.get("/auth/oauth/github/callback/repo?error=access_denied");
    expect(String(cancelled.headers.location)).toMatch(/github=cancelled$/);
    expect(String((await client(h).get("/github/connect")).headers.location)).toMatch(
      /github=signed_out$/,
    );
  });

  it("makes the student's repository, and checks its name", async () => {
    const c = await student();
    expect((await c.post("/github/repo", { name: "witness-work" })).statusCode).toBe(409);
    await connect(c, "asha-codes");
    expect((await c.post("/github/repo", { name: "../etc" })).statusCode).toBe(400);
    const made = await c.post("/github/repo", { name: "witness-work" });
    expect(made.json().repo).toEqual({
      fullName: "asha-codes/witness-work",
      url: "https://github.com/asha-codes/witness-work",
    });
    expect((await c.get("/github/status")).json().github.repo.fullName).toBe(
      "asha-codes/witness-work",
    );
  });

  it("disconnects, removing access on GitHub too", async () => {
    const c = await student();
    await connect(c, "ravi");
    expect((await c.delete("/github")).statusCode).toBe(204);
    expect(github.revoked).toContain("token-for-ravi");
    expect((await c.get("/github/status")).json().github.connected).toBe(false);
  });
});

describe("saving tests to GitHub", () => {
  async function submittedPlacement(c: Awaited<ReturnType<typeof student>>) {
    const session = (await c.post("/learn/tests/html-placement/start")).json().session;
    await c.put(`/learn/test-sessions/${session.id}/answers`, {
      taskId: session.questions[0].id,
      files: { "index.html": "<!DOCTYPE html><title>About me</title><p>One</p><p>Two</p>" },
    });
    return session.id as string;
  }

  it("commits each submitted test to the student's repository, once", async () => {
    const c = await student();
    await connect(c, "asha-codes");
    await c.post("/github/repo", { name: "witness-work" });
    const id = await submittedPlacement(c);
    const result = (await c.post(`/learn/test-sessions/${id}/submit`)).json().result;
    expect(result.github).toMatchObject({ repo: "asha-codes/witness-work" });
    expect(result.github.url).toMatch(/^https:\/\/github\.com\/asha-codes\/witness-work\/commit\//);
    expect(github.commits).toHaveLength(1);
    const [commit] = github.commits;
    const paths = Object.keys(commit?.files ?? {});
    expect(
      paths.some((path) =>
        /^tests\/html-placement\/\d{8}-\d{4}\/html-1-medium\/index\.html$/.test(path),
      ),
    ).toBe(true);
    expect(paths.some((path) => path.endsWith("/RESULT.md"))).toBe(true);
    expect(commit?.message).toMatch(/^HTML HTML placement test: \d+%$/);
    // Asking again gives the same commit; the result remembers it.
    const again = await c.post("/github/pushes", { sessionId: id });
    expect(again.json().push.sha).toBe(result.github.sha);
    expect(github.commits).toHaveLength(1);
    expect((await c.get(`/learn/test-sessions/${id}/result`)).json().result.github.sha).toBe(
      result.github.sha,
    );
  });

  it("submits normally without a repository, and says when GitHub stopped accepting access", async () => {
    const c = await student();
    const id = await submittedPlacement(c);
    const result = (await c.post(`/learn/test-sessions/${id}/submit`)).json().result;
    expect(result.github ?? null).toBeNull();
    expect((await c.post("/github/pushes", { sessionId: id })).json().error.code).toBe(
      "github_not_connected",
    );
    await connect(c, "asha-codes");
    await c.post("/github/repo", { name: "witness-work" });
    github.deny();
    expect((await c.post("/github/pushes", { sessionId: id })).json().error.code).toBe(
      "github_reconnect",
    );
  });

  it("only ever saves the student's own tests", async () => {
    const owner = await student();
    const id = await submittedPlacement(owner);
    await owner.post(`/learn/test-sessions/${id}/submit`);
    const other = await student();
    await connect(other, "mallory");
    await other.post("/github/repo", { name: "loot" });
    expect((await other.post("/github/pushes", { sessionId: id })).statusCode).toBe(404);
  });
});
