import { describe, expect, it } from "vitest";
import {
  ageOn,
  DEGREES,
  describeProfile,
  isRealDate,
  isStrongEnough,
  JOB_ROLES,
  readProfile,
  ROLES,
  SCHOOL_CLASSES,
  todayInIndia,
  WORK_TRACKS,
} from "./index.js";

describe("option lists", () => {
  it("never repeat an id within a list", () => {
    for (const list of [
      ROLES,
      SCHOOL_CLASSES,
      DEGREES,
      WORK_TRACKS,
      JOB_ROLES.tech,
      JOB_ROLES.non_tech,
    ]) {
      const ids = list.map((option) => option.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("use ids safe to store and short enough for the database", () => {
    const all = [
      ROLES,
      SCHOOL_CLASSES,
      DEGREES,
      WORK_TRACKS,
      JOB_ROLES.tech,
      JOB_ROLES.non_tech,
    ].flat();
    for (const option of all) expect(option.id).toMatch(/^[a-z][a-z0-9_]{1,31}$/);
  });

  it("keep tech and non-tech roles apart", () => {
    const tech = new Set<string>(JOB_ROLES.tech.map((r) => r.id));
    expect(JOB_ROLES.non_tech.some((r) => tech.has(r.id))).toBe(false);
  });
});

describe("readProfile", () => {
  it("accepts each complete answer", () => {
    expect(readProfile({ role: "college_student", degree: "bca" })).toEqual({
      ok: true,
      profile: { role: "college_student", degree: "bca" },
    });
    expect(readProfile({ role: "school_student", schoolClass: "class_11" })).toEqual({
      ok: true,
      profile: { role: "school_student", schoolClass: "class_11" },
    });
    expect(readProfile({ role: "professional", track: "tech", jobRole: "data_ai" })).toMatchObject({
      ok: true,
    });
    expect(
      readProfile({ role: "professional", track: "non_tech", jobRole: "design" }),
    ).toMatchObject({ ok: true });
  });

  it("names the first missing question", () => {
    expect(readProfile({})).toMatchObject({ ok: false, field: "role" });
    expect(readProfile({ role: "school_student" })).toMatchObject({
      ok: false,
      field: "schoolClass",
    });
    expect(readProfile({ role: "college_student" })).toMatchObject({ ok: false, field: "degree" });
    expect(readProfile({ role: "professional" })).toMatchObject({ ok: false, field: "track" });
    expect(readProfile({ role: "professional", track: "tech" })).toMatchObject({
      ok: false,
      field: "jobRole",
    });
  });

  it("refuses made-up answers, retired roles and a role from the other track", () => {
    expect(readProfile({ role: "admin" })).toMatchObject({ ok: false, field: "role" });
    expect(readProfile({ role: "faculty" })).toMatchObject({ ok: false, field: "role" });
    expect(readProfile({ role: "college_student", degree: "hacker" })).toMatchObject({
      ok: false,
      field: "degree",
    });
    expect(readProfile({ role: "professional", track: "tech", jobRole: "design" })).toMatchObject({
      ok: false,
      field: "jobRole",
    });
  });

  it("keeps only the answers for the chosen role", () => {
    expect(
      readProfile({ role: "school_student", schoolClass: "class_9", degree: "bca", jobRole: "hr" }),
    ).toEqual({
      ok: true,
      profile: { role: "school_student", schoolClass: "class_9" },
    });
  });

  it("describes a profile in words", () => {
    expect(describeProfile({ role: "college_student", degree: "be_btech" })).toBe(
      "College student, B.E. or B.Tech",
    );
    expect(describeProfile({ role: "school_student", schoolClass: "class_10" })).toBe(
      "School student, Class 10",
    );
    expect(describeProfile({ role: "professional", track: "non_tech", jobRole: "hr" })).toBe(
      "Professional, HR or recruiting",
    );
  });
});

describe("rules", () => {
  it("checks passwords like the form shows", () => {
    expect(isStrongEnough("loops2026")).toBe(true);
    expect(isStrongEnough("loops")).toBe(false);
    expect(isStrongEnough("12345678")).toBe(false);
    expect(isStrongEnough(`a1${"x".repeat(127)}`)).toBe(false);
  });

  it("knows real dates", () => {
    expect(isRealDate("2004-02-29")).toBe(true);
    expect(isRealDate("2005-02-29")).toBe(false);
    expect(isRealDate("2004-13-01")).toBe(false);
    expect(isRealDate("4/5/2004")).toBe(false);
  });

  it("counts age in India's calendar", () => {
    expect(todayInIndia(new Date("2026-12-07T20:00:00Z"))).toBe("2026-12-08");
    expect(ageOn("2008-12-08", "2026-12-07")).toBe(17);
    expect(ageOn("2008-12-08", "2026-12-08")).toBe(18);
    expect(ageOn("2008-02-29", "2026-02-28")).toBe(17);
    expect(ageOn("2008-02-29", "2026-03-01")).toBe(18);
  });
});

describe("integrity report", () => {
  it("is clean with no events, noted with a few, and for review with many", async () => {
    const { summariseIntegrity, integrityReport, formatDuration, readIntegrity } =
      await import("./integrity.js");
    expect(integrityReport(summariseIntegrity([])).level).toBe("clean");
    const few = integrityReport(summariseIntegrity(["tab_hidden", "window_blur"]));
    expect(few.level).toBe("noted");
    expect(few.lines[0]?.kind).toBe("tab_hidden");
    const many = integrityReport(summariseIntegrity(["burst", "burst", "paste_blocked", "bogus"]));
    expect(many.level).toBe("review");
    expect(many.score).toBe(8);
    expect(readIntegrity({ burst: 3, tab_hidden: -2, junk: 9 }).burst).toBe(3);
    expect(readIntegrity("x").burst).toBe(0);
    expect(formatDuration(0)).toBe("0s");
    expect(formatDuration(42)).toBe("42s");
    expect(formatDuration(252)).toBe("4m 12s");
    expect(formatDuration(3780)).toBe("1h 03m");
  });
});
