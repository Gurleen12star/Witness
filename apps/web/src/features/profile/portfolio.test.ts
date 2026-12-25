import type { ProfileView } from "@witness/content";
import { describe, expect, it } from "vitest";
import { EMPTY, linkOf, readPortfolio, stepsLeft } from "./portfolio";

describe("a student's portfolio", () => {
  it("reads what was kept, and nothing that isn't right", () => {
    expect(readPortfolio(null)).toEqual(EMPTY);
    expect(readPortfolio("{oops")).toEqual(EMPTY);
    const read = readPortfolio(
      JSON.stringify({
        headline: "x".repeat(200),
        photo: "https://example.com/a.png",
        cover: "gold",
        skills: ["C++", "", 5],
        projects: [{ title: "Notes app", text: "It keeps notes" }, { place: "no title" }, null],
      }),
    );
    expect(read.headline).toHaveLength(90);
    expect(read.photo).toBe("");
    expect(read.cover).toBe("ember");
    expect(read.skills).toEqual(["C++"]);
    expect(read.projects).toEqual([
      { id: "e0", title: "Notes app", place: "", when: "", link: "", text: "It keeps notes" },
    ]);
  });
  it("links to web pages only", () => {
    expect(linkOf("asha.dev/work")).toBe("https://asha.dev/work");
    expect(linkOf("javascript:alert(1)")).toBeNull();
    expect(linkOf("nothing")).toBeNull();
    expect(linkOf(" ")).toBeNull();
  });
  it("counts what's still open", () => {
    const profile = {
      details: { about: "Hi", college: null, city: null, github: null },
    } as ProfileView;
    expect(stepsLeft(profile, EMPTY).share).toBeCloseTo(1 / 7);
    expect(stepsLeft(profile, { ...EMPTY, skills: ["a", "b", "c"] }).share).toBeCloseTo(2 / 7);
  });
});
