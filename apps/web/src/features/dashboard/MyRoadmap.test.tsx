import { analyseSyllabus, COURSES, outlineOf } from "@witness/content";
import { customizeRoadmap, type CustomRoadmap } from "@witness/shared";
import type { CustomizeRequest } from "@/features/workspace/source";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { DashboardData } from "./DashboardPage";
import { fullStackDesk, type OwnDesk } from "./own-desk";
import { MyRoadmapCard, MyRoadmapPage, RoadmapBuilder } from "./MyRoadmap";
import type { Route } from "./model";
import { MINE } from "./own-routes";
import { RoadmapWizard } from "./RoadmapWizard";

function data(myRoadmap: CustomRoadmap | null = null, lessons: string[] = []): DashboardData {
  return {
    catalog: { courses: COURSES.map(outlineOf), path: ["html"], enrolled: [], bundles: [] },
    workspace: {
      stack: { frontend: "react", backend: "node_express", database: "mongodb" },
      progress: { lessons, tasks: {}, skipped: [] },
    },
    myRoadmap,
  } as unknown as DashboardData;
}

/** The pages' desk on the full stack track, with the actions a test wants to watch. */
function desk(
  from: DashboardData,
  onNavigate: (route: Route) => void = vi.fn(),
  actions: Partial<Pick<OwnDesk, "save" | "customize" | "remove">> = {},
): OwnDesk {
  return fullStackDesk(from, onNavigate, {
    enrol: () => Promise.resolve(),
    save: () => Promise.resolve(),
    customize: () => Promise.reject(new Error("Not in this test.")),
    remove: () => Promise.resolve(),
    ...actions,
  });
}

const SYLLABUS = `Web Lab
Unit 1: HTML5 forms and tables, CSS flexbox
Unit 2: JavaScript loops, DOM manipulation
Experiment 3: Kubernetes basics`;

describe("own roadmap", () => {
  it("offers both ways to make one on the Roadmaps tab", async () => {
    const onNavigate = vi.fn();
    render(<MyRoadmapCard desk={desk(data(), onNavigate)} />);
    await userEvent.click(screen.getByRole("button", { name: /Create your roadmap/ }));
    expect(onNavigate).toHaveBeenLastCalledWith(
      expect.objectContaining({ tab: "roadmaps", roadmap: "build-syllabus" }),
    );
    await userEvent.click(screen.getByRole("button", { name: /Pick topics myself/ }));
    expect(onNavigate).toHaveBeenLastCalledWith(
      expect.objectContaining({ roadmap: "build-manual" }),
    );
  });

  it("reads a pasted syllabus, asks Witty's questions, and customises it for real", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const onNavigate = vi.fn();
      const onCustomize = vi.fn(async (request: CustomizeRequest) => ({
        roadmap: customizeRoadmap(
          analyseSyllabus(request.text).roadmap,
          request.prefs,
          new Date("2026-12-22T00:00:00Z"),
        ),
        polished: false,
      }));
      render(<RoadmapWizard desk={desk(data(), onNavigate, { customize: onCustomize })} />);

      await user.click(screen.getByRole("button", { name: /Next: a few questions/ }));
      expect(screen.getByRole("alert")).toHaveTextContent("Add your syllabus first");

      await user.click(screen.getByLabelText(/Your syllabus/));
      await user.paste(SYLLABUS);
      await user.click(screen.getByRole("button", { name: /Next: a few questions/ }));

      expect(screen.getByText(/I found 3 units/)).toBeInTheDocument();
      // No date picked yet: Witty asks for one.
      await user.click(screen.getByRole("button", { name: /Customize my roadmap/ }));
      expect(screen.getByRole("alert")).toHaveTextContent("Pick your exam date");

      await user.click(screen.getByLabelText("No fixed date"));
      await user.click(screen.getByRole("radio", { name: /Be placement-ready/ }));
      const hard = screen.getByRole("list", { name: "Hard units" });
      const second = within(hard).getAllByRole("button")[1];
      if (!second) throw new Error("Expected a second unit");
      await user.click(second);
      await user.click(screen.getByRole("button", { name: /Customize my roadmap/ }));

      expect(screen.getByRole("region", { name: /customising your roadmap/ })).toBeInTheDocument();
      expect(onCustomize).toHaveBeenCalledTimes(1);
      expect(onCustomize.mock.calls[0]?.[0].prefs).toMatchObject({
        examDate: null,
        goal: "placement",
        focus: [1],
      });
      expect(onNavigate).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(7000);
      expect(onNavigate).toHaveBeenLastCalledWith(expect.objectContaining({ roadmap: MINE }));
    } finally {
      vi.useRealTimers();
    }
  });

  it("goes back to the questions with the reason when customising fails", async () => {
    const user = userEvent.setup();
    const onCustomize = vi.fn(() => Promise.reject(new Error("Too many tries. Wait an hour.")));
    render(<RoadmapWizard desk={desk(data(), vi.fn(), { customize: onCustomize })} />);
    await user.click(screen.getByLabelText(/Your syllabus/));
    await user.paste(SYLLABUS);
    await user.click(screen.getByRole("button", { name: /Next: a few questions/ }));
    await user.click(screen.getByLabelText("No fixed date"));
    await user.click(screen.getByRole("button", { name: /Customize my roadmap/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Too many tries");
    expect(screen.getByRole("button", { name: /Customize my roadmap/ })).toBeInTheDocument();
  });

  it("builds a roadmap by hand: steps, modules, order", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(() => Promise.resolve());
    render(<RoadmapBuilder desk={desk(data(), vi.fn(), { save: onSave })} mode="manual" />);

    await user.click(screen.getByRole("button", { name: "Save my roadmap" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Add at least one step");

    for (const name of ["Week 1", "Week 2"]) {
      await user.type(screen.getByLabelText("New step"), name);
      await user.click(screen.getByRole("button", { name: "Add step" }));
    }
    const [first, second] = screen.getAllByRole("article");
    if (!first || !second) throw new Error("Expected two steps");
    await user.click(within(first).getByRole("button", { name: "Add module" }));
    await user.selectOptions(within(second).getByLabelText("Course"), "css");
    await user.click(within(second).getByRole("button", { name: "Add module" }));
    await user.click(within(second).getByRole("button", { name: "Move step up" }));
    await user.click(screen.getByRole("button", { name: "Save my roadmap" }));

    const saved = (onSave.mock.calls[0] as unknown as [CustomRoadmap])[0];
    expect(saved.source).toBe("manual");
    expect(saved.steps.map((step) => step.title)).toEqual(["Week 2", "Week 1"]);
    expect(saved.steps.map((step) => step.moduleIds)).toEqual([["css-1"], ["html-1"]]);
  });

  it("shows the roadmap with progress and what to study elsewhere", () => {
    const roadmap: CustomRoadmap = {
      version: 1,
      source: "syllabus",
      title: "Web lab",
      steps: [
        { title: "Unit 1", moduleIds: ["html-1"], covered: ["HTML"], missing: [] },
        { title: "Unit 2", moduleIds: [], covered: [], missing: ["Kubernetes"] },
      ],
    };
    render(<MyRoadmapPage desk={desk(data(roadmap, ["html-1-1", "html-1-2"]))} />);
    expect(screen.getByRole("heading", { level: 1, name: "Web lab" })).toBeInTheDocument();
    expect(screen.getByText("Kubernetes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });

  it("shows Witty's plan, weeks, badges and tips on a customised roadmap", () => {
    const base = analyseSyllabus(SYLLABUS).roadmap;
    const mine = customizeRoadmap(
      base,
      { examDate: "2027-03-01", hoursPerWeek: 4, goal: "top", focus: [0], done: [1], notes: "" },
      new Date("2026-12-22T00:00:00Z"),
    );
    render(<MyRoadmapPage desk={desk(data(mine))} />);
    expect(screen.getByRole("heading", { name: "Witty's plan for you" })).toBeInTheDocument();
    expect(screen.getByText(mine.summary?.text ?? "missing")).toBeInTheDocument();
    expect(screen.getByText("Hard for you: extra time")).toBeInTheDocument();
    expect(screen.getByText("Done in class: revise")).toBeInTheDocument();
    expect(screen.getByText(mine.steps[0]?.plan?.tip ?? "missing")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Customise again" })).toBeInTheDocument();
  });
});
