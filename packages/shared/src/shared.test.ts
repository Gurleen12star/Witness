import { describe, expect, it } from "vitest";
import {
  ageOn,
  DEGREES,
  DEPARTMENTS,
  describeProfile,
  isRealDate,
  isStrongEnough,
  JOB_ROLES,
  readProfile,
  ROLES,
  todayInIndia,
  TRACKS,
} from "./index.js";

describe("option lists", () => {
  it("never repeat an id within a list", () => {
    for (const list of [ROLES, DEGREES, TRACKS, DEPARTMENTS, JOB_ROLES.tech, JOB_ROLES.non_tech]) {
      const ids = list.map((option) => option.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("use ids safe to store and short enough for the database", () => {
    const all = [ROLES, DEGREES, TRACKS, DEPARTMENTS, JOB_ROLES.tech, JOB_ROLES.non_tech].flat();
    for (const option of all) expect(option.id).toMatch(/^[a-z][a-z_]{1,31}$/);
  });

  it("keep tech and non-tech roles apart", () => {
    const tech = new Set<string>(JOB_ROLES.tech.map((r) => r.id));
    expect(JOB_ROLES.non_tech.some((r) => tech.has(r.id))).toBe(false);
  });
});

describe("readProfile", () => {
  it("accepts each complete answer", () => {
    expect(readProfile({ role: "student", degree: "bca" })).toEqual({
      ok: true,
      profile: { role: "student", degree: "bca" },
    });
    expect(readProfile({ role: "professional", track: "tech", jobRole: "data_ai" })).toMatchObject({
      ok: true,
    });
    expect(
      readProfile({ role: "professional", track: "non_tech", jobRole: "design" }),
    ).toMatchObject({ ok: true });
    expect(readProfile({ role: "faculty", department: "cse_it" })).toMatchObject({ ok: true });
  });

  it("names the first missing question", () => {
    expect(readProfile({})).toMatchObject({ ok: false, field: "role" });
    expect(readProfile({ role: "student" })).toMatchObject({ ok: false, field: "degree" });
    expect(readProfile({ role: "professional" })).toMatchObject({ ok: false, field: "track" });
    expect(readProfile({ role: "professional", track: "tech" })).toMatchObject({
      ok: false,
      field: "jobRole",
    });
    expect(readProfile({ role: "faculty" })).toMatchObject({ ok: false, field: "department" });
  });

  it("refuses made-up answers and a role from the other track", () => {
    expect(readProfile({ role: "admin" })).toMatchObject({ ok: false, field: "role" });
    expect(readProfile({ role: "student", degree: "hacker" })).toMatchObject({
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
      readProfile({ role: "faculty", department: "civil", degree: "bca", jobRole: "hr" }),
    ).toEqual({
      ok: true,
      profile: { role: "faculty", department: "civil" },
    });
  });

  it("describes a profile in words", () => {
    expect(describeProfile({ role: "student", degree: "be_btech" })).toBe(
      "Student, B.E. or B.Tech",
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
