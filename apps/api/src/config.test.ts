import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";

const base = {
  DATABASE_URL: "postgres://u:p@localhost:5432/db",
  APP_ORIGIN: "http://localhost:5173/",
  API_ORIGIN: "http://localhost:8787",
};

describe("loadConfig", () => {
  it("reads settings, applies defaults and keeps only origins", () => {
    const config = loadConfig(base);
    expect(config).toMatchObject({
      NODE_ENV: "development",
      PORT: 8787,
      APP_ORIGIN: "http://localhost:5173",
    });
  });

  it("names every problem at once", () => {
    expect(() => loadConfig({ APP_ORIGIN: "nope" })).toThrow(
      /DATABASE_URL[\s\S]*APP_ORIGIN[\s\S]*API_ORIGIN/,
    );
  });

  it("requires https origins in production", () => {
    expect(() => loadConfig({ ...base, NODE_ENV: "production" })).toThrow(
      /APP_ORIGIN: must be https/,
    );
    expect(
      loadConfig({
        ...base,
        NODE_ENV: "production",
        APP_ORIGIN: "https://witness.app",
        API_ORIGIN: "https://api.witness.app",
        RUNNER_URL: "http://runner.internal",
        RUNNER_TOKEN: "a-token-of-the-runner",
      }).NODE_ENV,
    ).toBe("production");
  });

  it("runs students' programs in a container of their own in production, or says it's meant", () => {
    const live = {
      ...base,
      NODE_ENV: "production",
      APP_ORIGIN: "https://witness.app",
      API_ORIGIN: "https://api.witness.app",
    };
    expect(() => loadConfig(live)).toThrow(/RUNNER_URL: students' programs/);
    expect(() => loadConfig({ ...live, RUNNER_URL: "http://runner" })).toThrow(/RUNNER_TOKEN/);
    expect(loadConfig({ ...live, RUN_PROGRAMS_HERE: "true" }).RUNNER_URL).toBeUndefined();
  });
});
