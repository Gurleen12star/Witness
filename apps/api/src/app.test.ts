import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { APP_ORIGIN, createHarness, type Harness } from "./test/harness.js";

let h: Harness;
beforeAll(async () => {
  h = await createHarness({}, (app) => {
    app.post("/test/echo", (request) => ({ body: request.body }));
    app.get("/test/crash", () => {
      throw new Error("secret internal detail");
    });
  });
});
afterAll(() => h.close());

describe("health", () => {
  it("reports live and ready", async () => {
    expect((await h.app.inject("/healthz")).json()).toEqual({ status: "ok" });
    expect((await h.app.inject("/readyz")).json()).toEqual({ status: "ok" });
  });
});

describe("security", () => {
  it("sends strict headers on every response", async () => {
    const response = await h.app.inject("/healthz");
    expect(response.headers["content-security-policy"]).toContain("default-src 'none'");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["strict-transport-security"]).toContain("max-age=63072000");
    expect(response.headers["x-powered-by"]).toBeUndefined();
  });

  it("lets only the website call with credentials", async () => {
    const allowed = await h.app.inject({
      method: "OPTIONS",
      url: "/test/echo",
      headers: { origin: APP_ORIGIN, "access-control-request-method": "POST" },
    });
    expect(allowed.headers["access-control-allow-origin"]).toBe(APP_ORIGIN);
    expect(allowed.headers["access-control-allow-credentials"]).toBe("true");

    const other = await h.app.inject({
      method: "OPTIONS",
      url: "/test/echo",
      headers: { origin: "https://evil.example", "access-control-request-method": "POST" },
    });
    expect(other.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("refuses changes sent from another site", async () => {
    const response = await h.app.inject({
      method: "POST",
      url: "/test/echo",
      headers: { origin: "https://evil.example", cookie: "session=x" },
      payload: { a: 1 },
    });
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("bad_origin");
  });

  it("refuses a cookie-carrying change with no origin at all", async () => {
    const response = await h.app.inject({
      method: "POST",
      url: "/test/echo",
      headers: { cookie: "session=x" },
      payload: { a: 1 },
    });
    expect(response.statusCode).toBe(403);
  });

  it("accepts changes from the website", async () => {
    const response = await h.app.inject({
      method: "POST",
      url: "/test/echo",
      headers: { origin: APP_ORIGIN },
      payload: { a: 1 },
    });
    expect(response.json()).toEqual({ body: { a: 1 } });
  });

  it("rejects oversized bodies", async () => {
    const response = await h.app.inject({
      method: "POST",
      url: "/test/echo",
      headers: { origin: APP_ORIGIN, "content-type": "application/json" },
      payload: JSON.stringify({ big: "x".repeat(20_000) }),
    });
    expect(response.statusCode).toBe(413);
  });
});

describe("errors", () => {
  it("never leaks internal details", async () => {
    const response = await h.app.inject("/test/crash");
    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain("secret internal detail");
    expect(response.json().error.code).toBe("internal");
  });

  it("answers unknown routes with JSON", async () => {
    const response = await h.app.inject("/nope");
    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: { code: "not_found", message: "Not found." } });
  });
});
