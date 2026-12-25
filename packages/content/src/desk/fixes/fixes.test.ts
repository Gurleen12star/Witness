import { DESK_COURSE_IDS, type DeskTrackId } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { FIX_COUNTS, lineOf, loadFixes, type FixCourse } from "./index.js";
import { loadSeries } from "../series/index.js";
import { DESK_TASK_CARDS } from "../generated/cards.js";
import { BANK_CARDS } from "../bank/cards.js";

const COURSES = Object.keys(FIX_COUNTS) as FixCourse[];

describe("the quick fixes", () => {
  it("each have one right answer, and wrong ones that print something else", async () => {
    const ids = new Set<string>();
    for (const course of COURSES) {
      const list = await loadFixes(course as never);
      expect(list.length, course).toBe(FIX_COUNTS[course]);
      for (const fix of list) {
        expect(ids.has(fix.id), fix.id).toBe(false);
        ids.add(fix.id);
        for (const version of fix.versions) {
          const line = lineOf(version).trim();
          expect(line, fix.id).not.toBe("");
          if (fix.kind === "repair") {
            expect(version.wrong?.text, fix.id).not.toBe(line);
            expect(version.wrong?.out.trim(), fix.id).not.toBe(version.out.trim());
          }
          if (version.options) {
            const texts = version.options.map((option) => option.text);
            expect(new Set(texts).size, fix.id).toBe(4);
            expect(texts[version.answer ?? -1], fix.id).toBe(
              fix.kind === "predict" ? version.out : line,
            );
          }
        }
      }
    }
    expect(ids.size).toBeGreaterThan(2000);
  });
});

describe("the placement and interview sheets", () => {
  it("hold a hundred or more each, and nothing twice in a track", async () => {
    const tracks: DeskTrackId[] = ["ai_ml", "data_science", "fundamentals", "dsa", "hft"];
    const own = new Set([...DESK_TASK_CARDS, ...BANK_CARDS].map((card) => card.id));
    for (const track of tracks) {
      const sheets = await loadSeries(track);
      expect(sheets.map((sheet) => sheet.kind)).toEqual([
        "placement",
        "placement",
        "interview",
        "interview",
      ]);
      const ids = sheets.flatMap((sheet) => sheet.items.map((item) => item.id));
      expect(new Set(ids).size, track).toBe(ids.length);
      for (const sheet of sheets) {
        expect(sheet.items.length, `${track} ${sheet.id}`).toBeGreaterThanOrEqual(100);
        for (const item of sheet.items) {
          expect(DESK_COURSE_IDS as readonly string[], item.id).toContain(item.course);
          if (item.kind === "problem" && !item.id.startsWith("pf-"))
            expect(own.has(item.id), item.id).toBe(true);
          if (item.kind === "fix") {
            const fixes = await loadFixes(item.course as never);
            expect(
              fixes.some((fix) => fix.id === item.id),
              item.id,
            ).toBe(true);
          }
        }
      }
    }
  });
});
