import { beforeEach, describe, expect, it } from "vitest";
import { lessonsWaiting, sendLater, sendWaiting, waiting } from "./outbox";

const lesson = (id: string) => ({
  path: `learn/lessons/${id}/complete`,
  method: "POST",
  body: "{}",
});
beforeEach(() => localStorage.clear());

describe("work done without internet", () => {
  it("waits in order, the newest of each, and survives anything odd in storage", () => {
    sendLater(lesson("a"));
    sendLater({ path: "learn/tasks/t/draft", method: "PUT", body: "1" });
    sendLater({ path: "learn/tasks/t/draft", method: "PUT", body: "2" });
    sendLater(lesson("a"));
    expect(waiting().map((entry) => entry.body)).toEqual(["2", "{}"]);
    expect(lessonsWaiting()).toEqual(["a"]);
    localStorage.setItem("witness-outbox", '[{"path":1}, null, 4');
    expect(waiting()).toEqual([]);
    localStorage.setItem("witness-outbox", '[{"path":1}, null, 4]');
    expect(waiting()).toEqual([]);
  });
  it("is sent once, and stops at the first that finds no connection", async () => {
    for (const id of ["a", "b", "c"]) sendLater(lesson(id));
    const tried: string[] = [];
    const first = await sendWaiting(async (entry) => {
      tried.push(entry.path);
      if (tried.length === 2) throw new Error("offline");
      return true;
    });
    expect(first).toBe(1);
    expect(lessonsWaiting()).toEqual(["b", "c"]);
    // A refused one is dropped, so it can't hold up the rest for ever.
    expect(await sendWaiting(async (entry) => !entry.path.includes("/b/"))).toBe(1);
    expect(waiting()).toEqual([]);
  });
});
