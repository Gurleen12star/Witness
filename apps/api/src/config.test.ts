import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";

const base = {
  DATABASE_URL: "postgres://u:p@localhost:5432/db",
  APP_ORIGIN: "http://localhost:5173/",
  API_ORIGIN: "http://localhost:8787",
  NOTICE_VERSION: "2026-12-01",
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
      /DATABASE_URL[\s\S]*APP_ORIGIN[\s\S]*API_ORIGIN[\s\S]*NOTICE_VERSION/,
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
      }).NODE_ENV,
    ).toBe("production");
  });
});
