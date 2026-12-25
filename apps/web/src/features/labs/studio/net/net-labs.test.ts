import { describe, expect, it } from "vitest";
import { NET_LABS, type LabWorld } from "./net-labs";
import { playLine, startOf } from "./world";

const step = (world: LabWorld, line: string): LabWorld => {
  const reply = playLine(world, line);
  if (/^Unknown step|isn't known|There's no/.test(reply.output))
    throw new Error(`${line}: ${reply.output}`);
  return reply.world;
};

describe("the guided network labs", () => {
  it("have names of their own", () => {
    expect(new Set(NET_LABS.map((lab) => lab.id)).size).toBe(NET_LABS.length);
    expect(NET_LABS.length).toBeGreaterThanOrEqual(11);
  });
  it.each(NET_LABS.map((lab) => [lab.title, lab] as const))(
    "%s: no step is done before its turn, and each is done by its own lines",
    (_title, lab) => {
      let world = startOf(lab.start);
      lab.steps.forEach((entry, i) => {
        expect(entry.done(world), `step ${String(i + 1)} is done too early`).toBe(false);
        for (const line of entry.how) world = step(world, line);
        expect(entry.done(world), `step ${String(i + 1)} isn't done by its lines`).toBe(true);
      });
    },
  );
});
