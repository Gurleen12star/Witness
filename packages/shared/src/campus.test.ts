import { describe, expect, it } from "vitest";
import {
  campusCsv,
  campusStanding,
  readCampusCode,
  showCampusCode,
  type CampusReport,
  type CampusStudent,
} from "./campus.js";

const student = (over: Partial<CampusStudent> = {}): CampusStudent => ({
  id: "1",
  name: "Asha Rao",
  roll: "21BCS1",
  joinedAt: "2026-12-01T00:00:00Z",
  lastDay: "2026-12-30",
  days: 9,
  lessons: 4,
  solved: 3,
  points: 30,
  tests: { taken: 1, average: 72 },
  tracks: {},
  ...over,
});

describe("a placement batch", () => {
  it("reads a code however it's typed, and no other text", () => {
    expect(readCampusCode(" abcd-efgh ")).toBe("ABCDEFGH");
    expect(showCampusCode("ABCDEFGH")).toBe("ABCD-EFGH");
    for (const wrong of ["", "ABCD", "ABCD-EFG0", "ABCDEFGHJ"])
      expect(readCampusCode(wrong)).toBeNull();
  });
  it("says who's active from the last day they learned on", () => {
    const on = (lastDay: string | null) => campusStanding(student({ lastDay }), "2027-01-01");
    expect([
      on("2027-01-01"),
      on("2026-12-26"),
      on("2026-12-25"),
      on("2026-12-12"),
      on("2026-12-11"),
      on(null),
    ]).toEqual(["active", "active", "quiet", "quiet", "away", "new"]);
  });
  it("writes a file a spreadsheet opens, and never a formula in it", () => {
    const report = {
      today: "2027-01-01",
      students: [
        student({ name: '=HYPERLINK("x")', roll: "A,1" }),
        student({ tests: { taken: 0, average: null } }),
      ],
    } as CampusReport;
    const [head, first, second] = campusCsv(report).split("\r\n");
    expect(head?.startsWith("Roll number,Name")).toBe(true);
    expect(first).toBe('"A,1","\'=HYPERLINK(""x"")",Learned this week,2026-12-30,9,4,3,30,1,72');
    expect(second?.endsWith(",0,")).toBe(true);
  });
});
