import { describe, expect, it } from "vitest";
import type { Attendance, PracticeList } from "@witness/content";
import {
  filterPractice,
  greeting,
  heatmap,
  initials,
  levelOf,
  monthLabels,
  nextProblem,
  NO_FILTER,
  practiceTally,
  reportOf,
  routeFromSearch,
  searchFor,
} from "./model";

const list: PracticeList = {
  problems: [
    {
      id: "p-js-a",
      courseId: "javascript",
      number: 1,
      title: "Two sum",
      difficulty: "medium",
      tags: ["arrays"],
      section: "Arrays",
    },
    {
      id: "p-js-b",
      courseId: "javascript",
      number: 2,
      title: "FizzBuzz",
      difficulty: "easy",
      tags: ["loops"],
      section: "Arrays",
    },
    {
      id: "p-pg-a",
      courseId: "postgresql",
      number: 1,
      title: "Toppers",
      difficulty: "easy",
      tags: ["where"],
      section: "Reading rows",
    },
  ],
  status: { "p-js-a": { solved: true, points: 150 }, "p-pg-a": { solved: false, points: 0 } },
};

describe("dashboard routes", () => {
  it("reads and writes tabs, courses and topics, refusing anything odd", () => {
    expect(routeFromSearch("")).toEqual({
      tab: "home",
      course: null,
      practiceCourse: null,
      roadmap: null,
      interview: null,
      round: null,
      view: null,
    });
    expect(routeFromSearch("?tab=college&view=viva")).toMatchObject({
      tab: "college",
      view: "viva",
    });
    expect(routeFromSearch("?tab=learn&course=react")).toMatchObject({
      tab: "learn",
      course: "react",
    });
    expect(routeFromSearch("?tab=nope&course=<script>")).toEqual({
      tab: "home",
      course: null,
      practiceCourse: null,
      roadmap: null,
      interview: null,
      round: null,
      view: null,
    });
    expect(searchFor({ tab: "practice", course: null, practiceCourse: "javascript" })).toBe(
      "?tab=practice&topic=javascript",
    );
    expect(searchFor({ tab: "home", course: "react", practiceCourse: null })).toBe("?");
    expect(routeFromSearch("?tab=repo&round=shopkart-coupons")).toMatchObject({
      tab: "repo",
      round: "shopkart-coupons",
    });
    expect(
      searchFor({ tab: "repo", course: null, practiceCourse: null, round: "libraryhub-fines" }),
    ).toBe("?tab=repo&round=libraryhub-fines");
    expect(routeFromSearch("?tab=repo&round=<x>").round).toBeNull();
  });

  it("opens an interview list from the address and keeps it out of other tabs", () => {
    expect(routeFromSearch("?tab=learn&interview=product")).toMatchObject({
      tab: "learn",
      interview: "product",
    });
    expect(routeFromSearch("?tab=learn&interview=<b>")).toMatchObject({ interview: null });
    expect(
      searchFor({ tab: "learn", course: null, practiceCourse: null, interview: "service" }),
    ).toBe("?tab=learn&interview=service");
    expect(
      searchFor({ tab: "practice", course: null, practiceCourse: null, interview: "service" }),
    ).toBe("?tab=practice");
  });
});

describe("practice", () => {
  it("filters by course, difficulty, status and search", () => {
    expect(filterPractice(list, { ...NO_FILTER, course: "javascript" })).toHaveLength(2);
    expect(filterPractice(list, { ...NO_FILTER, difficulty: "easy" }).map((p) => p.id)).toEqual([
      "p-js-b",
      "p-pg-a",
    ]);
    expect(filterPractice(list, { ...NO_FILTER, status: "solved" }).map((p) => p.id)).toEqual([
      "p-js-a",
    ]);
    expect(filterPractice(list, { ...NO_FILTER, status: "tried" }).map((p) => p.id)).toEqual([
      "p-pg-a",
    ]);
    expect(filterPractice(list, { ...NO_FILTER, query: "LOOP" }).map((p) => p.id)).toEqual([
      "p-js-b",
    ]);
  });

  it("tallies by difficulty and finds the next problem in the same course", () => {
    const tally = practiceTally(list);
    expect(tally).toMatchObject({
      solved: 1,
      total: 3,
      medium: { solved: 1, total: 1 },
      easy: { solved: 0, total: 2 },
    });
    expect(nextProblem(list.problems, "p-js-a")?.id).toBe("p-js-b");
    expect(nextProblem(list.problems, "p-js-b")).toBeUndefined();
  });

  it("reports course tasks and practice apart", () => {
    expect(
      reportOf({
        lessons: ["a", "b"],
        tasks: {
          "html-1-easy": { solved: true, points: 100 },
          "p-js-a": { solved: true, points: 50 },
          x: { solved: false, points: 10 },
        },
        skipped: [],
      }),
    ).toEqual({ lessons: 2, tasks: 1, practice: 1, points: 160 });
  });
});

describe("attendance calendar", () => {
  const attendance: Attendance = {
    days: [{ date: "2026-12-07", count: 3 }],
    today: "2026-12-10",
    current: 0,
    longest: 1,
    present: 1,
    lastThirty: 1,
  };

  it("lays out weeks Monday first, ending with today's week, with later days blank", () => {
    const columns = heatmap(attendance, 2);
    expect(columns).toHaveLength(2);
    const last = columns[1] ?? [];
    expect(last[0]?.date).toBe("2026-12-07");
    expect(last[0]?.level).toBe(2);
    expect(last[3]?.date).toBe("2026-12-10");
    expect(last[4]?.future).toBe(true);
    expect(monthLabels(heatmap(attendance))[0]?.label).toBeTruthy();
  });

  it("steps up the shade with the work done", () => {
    expect([0, 1, 3, 7, 20].map(levelOf)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe("greetings", () => {
  it("says hello by the hour and makes initials", () => {
    expect(greeting(3)).toBe("Up late");
    expect(greeting(9)).toBe("Good morning");
    expect(greeting(15)).toBe("Good afternoon");
    expect(greeting(20)).toBe("Good evening");
    expect(initials("asha rao kumar")).toBe("AK");
    expect(initials("  ")).toBe("W");
  });
});

describe("roadmap routes", () => {
  it("opens a roadmap from the address, and refuses odd names", () => {
    expect(routeFromSearch("?tab=roadmaps&map=mern").roadmap).toBe("mern");
    expect(routeFromSearch("?tab=roadmaps&map=../x").roadmap).toBeNull();
    expect(
      searchFor({ tab: "roadmaps", course: null, practiceCourse: null, roadmap: "mern" }),
    ).toBe("?tab=roadmaps&map=mern");
  });
});
