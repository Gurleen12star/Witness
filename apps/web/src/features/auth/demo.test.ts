import { beforeEach, describe, expect, it } from "vitest";
import type { TrackId } from "@witness/shared";
import { storeTrack } from "@/features/desk/desk-home";
import {
  demoLogIn,
  demoLogOut,
  demoNeedsWebPlan,
  demoSignedInHome,
  demoSignUp,
  demoWebOpened,
  readDemoStudent,
} from "./demo";

const asha = { name: "Asha", role: "college_student" };
/** What a track's questionnaire saves: a draft on the way, and the day it was finished. */
const answered = (track: TrackId, completedAt: string | null) =>
  localStorage.setItem(
    `witness-desk-${track}`,
    JSON.stringify({ answers: { track }, completedAt }),
  );

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe("where the preview's student goes", () => {
  it("asks the questions after a sign-up, and never after a log-in", () => {
    expect(demoSignUp(asha)).toBe("../start/");
    expect(demoLogIn()).toBe("../dashboard/");
  });

  it("logs in to the dashboard that was open last", () => {
    demoWebOpened();
    answered("dsa", "2026-12-26T06:00:00.000Z");
    storeTrack("dsa");
    expect(demoLogIn()).toBe("../dsa/");
    storeTrack("full_stack");
    expect(demoLogIn()).toBe("../dashboard/");
  });

  it("never logs in to a track whose questions aren't finished", () => {
    demoWebOpened();
    answered("hft", null);
    // Saved by a preview that kept the track as soon as it opened.
    localStorage.setItem("witness-ai-view", "hft");
    expect(demoLogIn()).toBe("../dashboard/");
  });

  it("opens the only track a student set up when that isn't full stack", () => {
    demoSignUp(asha);
    answered("fundamentals", "2026-12-25T06:00:00.000Z");
    answered("dsa", "2026-12-26T06:00:00.000Z");
    expect(demoLogIn()).toBe("../dsa/");
  });

  it("takes a signed-in student past the log-in page until they log out", () => {
    demoSignUp(asha);
    expect(demoSignedInHome()).toBeNull();
    answered("dsa", "2026-12-26T06:00:00.000Z");
    expect(demoSignedInHome()).toBe("../dsa/");
    demoLogOut();
    expect(demoSignedInHome()).toBeNull();
    expect(demoLogIn()).toBe("../dsa/");
    expect(readDemoStudent()).toEqual(asha);
  });

  it("asks full stack's questions when it's the new track, once", () => {
    demoSignUp(asha);
    expect(demoNeedsWebPlan()).toBe(false);
    answered("dsa", "2026-12-26T06:00:00.000Z");
    expect(demoNeedsWebPlan()).toBe(true);
    demoWebOpened();
    expect(demoNeedsWebPlan()).toBe(false);
  });

  it("starts a new student with nothing of the last one's", () => {
    demoWebOpened();
    answered("dsa", "2026-12-26T06:00:00.000Z");
    localStorage.setItem("witness-theme", "dark");
    demoSignUp({ ...asha, name: "Ravi" });
    expect(localStorage.getItem("witness-desk-dsa")).toBeNull();
    expect(localStorage.getItem("witness-theme")).toBe("dark");
    expect(readDemoStudent()?.name).toBe("Ravi");
  });
});
