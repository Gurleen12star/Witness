import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DESK_COURSES, deskOutlineOf, COURSES, outlineOf, stackOutlineOf } from "./index.js";
import { PRACTICE } from "./practice/index.js";
import { PRACTICE_LIST } from "./practice/list.js";
import { renderPracticeList, renderTitles } from "./render-titles.js";

describe("the outlines that load without the courses' text", () => {
  it("have today's titles: run `pnpm gen:titles` after changing a full stack course", () => {
    expect(readFileSync(new URL("./stack-titles.ts", import.meta.url), "utf8")).toBe(
      renderTitles(),
    );
    expect(readFileSync(new URL("./practice/list.ts", import.meta.url), "utf8")).toBe(
      renderPracticeList(),
    );
    expect(PRACTICE_LIST).toEqual(PRACTICE);
  });
  it("say the same as the outlines made from the full courses", () => {
    for (const course of COURSES) expect(stackOutlineOf(course)).toEqual(outlineOf(course));
    for (const course of DESK_COURSES) expect(deskOutlineOf(course)).toEqual(outlineOf(course));
  });
});
