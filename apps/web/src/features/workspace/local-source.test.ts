import { COURSES } from "@witness/content";
import { beforeEach, describe, expect, it } from "vitest";
import { localSource } from "./local-source";

describe("the preview's lessons", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it("opens the first lesson of every written course, whatever stack the student chose", async () => {
    const source = localSource();
    for (const course of COURSES) {
      const first = course.levels.flatMap((level) => level.modules).find((module) => module.ready);
      const id = first?.lessonIds[0];
      if (!id) continue;
      await expect(source.lesson(id), course.id).resolves.toMatchObject({ id });
    }
  });

  it("says a lesson that does not exist is not found", async () => {
    await expect(localSource().lesson("nope-1-1")).rejects.toMatchObject({ kind: "not-found" });
  });
});
