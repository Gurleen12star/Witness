import { describe, expect, it } from "vitest";
import { addDays, attendanceFrom, bundlesFor, dayOf, isCourseId, TRACK_COURSES } from "./index.js";

describe("attendance", () => {
  it("counts the streak up to today, or up to yesterday before today's first run", () => {
    const days = ["2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09"].map((date) => ({
      date,
      count: 2,
    }));
    expect(attendanceFrom(days, "2026-12-10").current).toBe(4);
    expect(attendanceFrom(days, "2026-12-09").current).toBe(4);
    expect(attendanceFrom(days, "2026-12-11").current).toBe(0);
  });

  it("finds the longest run, merges repeated days and ignores days outside the window", () => {
    const result = attendanceFrom(
      [
        { date: "2026-01-01", count: 1 },
        { date: "2026-01-02", count: 1 },
        { date: "2026-01-03", count: 1 },
        { date: "2026-01-02", count: 4 },
        { date: "2026-06-10", count: 1 },
        { date: "2027-01-01", count: 9 },
        { date: "2026-06-11", count: 0 },
      ],
      "2026-12-10",
    );
    expect(result.longest).toBe(3);
    expect(result.present).toBe(4);
    expect(result.days.find((day) => day.date === "2026-01-02")?.count).toBe(5);
    expect(result.days.some((day) => day.date === "2027-01-01")).toBe(false);
    expect(result.lastThirty).toBe(0);
  });

  it("works across months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(
      attendanceFrom(
        [
          { date: "2026-12-31", count: 1 },
          { date: "2027-01-01", count: 1 },
        ],
        "2027-01-01",
      ).current,
    ).toBe(2);
  });

  it("dates a moment by India's calendar", () => {
    // 20:00 UTC on 9 December is 01:30 on 10 December in India.
    expect(dayOf(new Date("2026-12-09T20:00:00Z"))).toBe("2026-12-10");
    expect(dayOf(new Date("2026-12-09T18:00:00Z"))).toBe("2026-12-09");
  });
});

describe("the catalog", () => {
  it("knows every course of the track", () => {
    expect(TRACK_COURSES).toContain("spring_boot");
    expect(isCourseId("react")).toBe(true);
    expect(isCourseId("cobol")).toBe(false);
  });

  it("builds front end, back end and full stack paths from the stack", () => {
    const [full, front, back] = bundlesFor({
      frontend: "angular",
      backend: "spring_boot",
      database: "mysql",
    });
    expect(full?.courseIds).toEqual([
      "html",
      "git",
      "css",
      "javascript",
      "angular",
      "spring_boot",
      "mysql",
    ]);
    expect(front?.courseIds).toEqual(["html", "css", "javascript", "git", "angular"]);
    expect(back?.courseIds).toEqual(["git", "spring_boot", "mysql"]);
    const node = bundlesFor({ frontend: "react", backend: "node_express", database: "postgresql" });
    expect(node[2]?.courseIds).toEqual(["javascript", "git", "node_express", "postgresql"]);
  });
});
