import { runShell, startShell } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { LINUX_LABS, type LinuxWorld } from "./linux-labs";

describe("the guided Linux labs", () => {
  it.each(LINUX_LABS.map((lab) => [lab.title, lab] as const))(
    "%s: every step waits for its turn, and its own lines finish it",
    (_title, lab) => {
      let world: LinuxWorld = { state: startShell(lab.setup), last: null, log: [] };
      lab.steps.forEach((step, i) => {
        expect(step.done(world), `step ${String(i + 1)} too early`).toBe(false);
        for (const line of step.how) {
          const { output } = runShell(world.state, line);
          world = { state: world.state, last: { line, out: output }, log: [...world.log, line] };
        }
        expect(step.done(world), `step ${String(i + 1)}: ${world.last?.out ?? ""}`).toBe(true);
      });
    },
  );
});
