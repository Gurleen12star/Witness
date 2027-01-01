import { beforeEach, expect, it, vi } from "vitest";
import { lessonsWaiting } from "@/lib/outbox";
import { remoteSource } from "./source";

beforeEach(() => localStorage.clear());

it("keeps a finished lesson while there's no internet, shows it as read, and sends it after", async () => {
  const calls: string[] = [];
  let online = false;
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    calls.push(`${init?.method ?? "GET"} ${new URL(url, "https://x.test").pathname}`);
    if (!online && init?.method === "POST") return Promise.reject(new TypeError("offline"));
    return Promise.resolve(
      Response.json({ workspace: { progress: { lessons: ["a"], tasks: {}, skipped: [] } } }),
    );
  });
  const source = remoteSource({ authEndpoint: "https://x.test/auth" } as never);
  await source.completeLesson("b");
  expect(lessonsWaiting()).toEqual(["b"]);
  expect((await source.workspace()).progress.lessons).toEqual(["a", "b"]);
  online = true;
  calls.length = 0;
  await source.workspace();
  expect(calls).toEqual(["POST /learn/lessons/b/complete", "GET /learn/workspace"]);
  expect(lessonsWaiting()).toEqual([]);
  vi.unstubAllGlobals();
});
