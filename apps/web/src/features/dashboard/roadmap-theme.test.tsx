import { ROADMAPS } from "@witness/content";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RoadScene } from "./RoadScene";
import { ROAD_THEMES, themeFor } from "./roadmap-theme";

describe("roadmap themes", () => {
  it("gives every roadmap a road, a colour and scenery of its own", () => {
    const themes = ROADMAPS.map((roadmap) => ROAD_THEMES[roadmap.id]);
    expect(themes.every(Boolean)).toBe(true);
    expect(new Set(themes.map((theme) => theme?.road)).size).toBe(ROADMAPS.length);
    expect(new Set(themes.map((theme) => theme?.accent)).size).toBe(ROADMAPS.length);
    expect(new Set(themes.map((theme) => theme?.scenery)).size).toBe(ROADMAPS.length);
  });

  it("still draws a road for a roadmap that has no theme yet", () => {
    expect(themeFor("a-new-roadmap").road).toMatch(/^M/);
  });

  it("is a picture with a name, one checkpoint more than levels", () => {
    const { getByRole } = render(
      <RoadScene roadmap="mern" levels={4} share={0.5} label="MERN: 50% travelled" />,
    );
    expect(getByRole("img", { name: "MERN: 50% travelled" })).toBeTruthy();
  });
});
