import { describe, expect, it } from "vitest";
import { connect } from "./connections";

const boxes = {
  faculty: { left: 0, top: 0, width: 300, height: 200 },
  hub: { left: 450, top: 70, width: 100, height: 60 },
  student: { left: 700, top: 0, width: 300, height: 240 },
  insights: { left: 350, top: 320, width: 300, height: 180 },
};

describe("connect", () => {
  it("runs a straight line from the faculty through Witness to the student", () => {
    expect(connect(boxes).practice).toEqual({ d: "M300.0 100.0 H700.0", label: { x: 500, y: 52 } });
  });

  it("curves from the bottom of the student card into the side of the insights", () => {
    const { d } = connect(boxes).patterns;
    expect(d.startsWith("M850.0 240.0 C")).toBe(true);
    expect(d.endsWith("650.0 410.0")).toBe(true);
  });

  it("curves from the insights back up into the bottom of the faculty card", () => {
    const { d, label } = connect(boxes).teaching;
    expect(d.startsWith("M350.0 410.0 C")).toBe(true);
    expect(d.endsWith("150.0 200.0")).toBe(true);
    // The label sits on the curve, between its ends.
    expect(label.x).toBeGreaterThan(150);
    expect(label.x).toBeLessThan(350);
  });
});
