import { describe, expect, it } from "vitest";
import { initialsOf, markColour } from "./company-mark";

describe("company monograms", () => {
  it("keeps short capitals and takes the first letters of words", () => {
    expect(initialsOf("TCS")).toBe("TCS");
    expect(initialsOf("Goldman Sachs")).toBe("GS");
    expect(initialsOf("Flipkart")).toBe("F");
    expect(initialsOf("Larsen & Toubro")).toBe("LT");
    expect(initialsOf("")).toBe("?");
  });
  it("gives a name the same colour every time", () => {
    expect(markColour("Amazon")).toBe(markColour("amazon"));
    expect(markColour("Amazon")).toMatch(/^#[0-9a-f]{6}$/);
  });
});
