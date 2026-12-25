// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { homeHref, lastTrack, storeTrack, trackOfCourse } from "@/features/desk/desk-home";
import { isDeskId, onDesk } from "./desk-id";

describe("which track the editor is on", () => {
  beforeEach(() => window.localStorage.clear());

  it("knows every kind of desk work by its id", () => {
    for (const id of [
      "ai-os-1-start",
      "pf-two-sum-1",
      "pb-x",
      "sim-queue",
      "dsa-a",
      "oa-1",
      "set-3",
      "aip-1",
    ])
      expect(isDeskId(id), id).toBe(true);
    for (const id of ["html-1", "react-2", "", null, undefined]) expect(isDeskId(id)).toBe(false);
  });

  it("goes back to the track the student was on, not always to full stack", () => {
    expect(homeHref("learn")).toContain("dashboard");
    storeTrack("hft");
    expect(lastTrack()).toBe("hft");
    expect(homeHref("learn")).toContain("hft");
    expect(trackOfCourse(undefined)).toBe("hft");
    expect(onDesk(null)).toBe(true);
    storeTrack("full_stack");
    expect(homeHref("learn")).toContain("dashboard");
    expect(onDesk(null)).toBe(false);
  });
});
