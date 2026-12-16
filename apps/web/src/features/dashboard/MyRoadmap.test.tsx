import { COURSES, outlineOf } from "@witness/content";
import type { CustomRoadmap } from "@witness/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { DashboardData } from "./DashboardPage";
import { MyRoadmapCard, MyRoadmapPage, RoadmapBuilder } from "./MyRoadmap";
import { MINE } from "./own-routes";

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

const SYLLABUS = `Web Lab
Unit 1: HTML5 forms and tables, CSS flexbox
Unit 2: JavaScript loops, DOM manipulation
Experiment 3: Kubernetes basics`;

describe("own roadmap", () => {
  it("offers both ways to make one on the Roadmaps tab", async () => {
    const onNavigate = vi.fn();
    render(<MyRoadmapCard data={data()} onNavigate={onNavigate} />);
    await userEvent.click(screen.getByRole("button", { name: /From my syllabus/ }));
    expect(onNavigate).toHaveBeenLastCalledWith(
      expect.objectContaining({ tab: "roadmaps", roadmap: "build-syllabus" }),
    );
    await userEvent.click(screen.getByRole("button", { name: /Pick topics myself/ }));
    expect(onNavigate).toHaveBeenLastCalledWith(
      expect.objectContaining({ roadmap: "build-manual" }),
    );
  });

  it("reads a pasted syllabus, lets the student adjust it, and saves it", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(() => Promise.resolve());
    const onNavigate = vi.fn();
    render(
      <RoadmapBuilder data={data()} mode="syllabus" onNavigate={onNavigate} onSave={onSave} />,
    );

    await user.click(screen.getByRole("button", { name: "Read my syllabus" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Add your syllabus first");

    await user.type(screen.getByLabelText("Roadmap name"), "Web lab");
    await user.click(screen.getByLabelText("Or paste the syllabus"));
    await user.paste(SYLLABUS);
    await user.click(screen.getByRole("button", { name: "Read my syllabus" }));

    const [unit1, , unit3, extra] = screen.getAllByRole("article");
    expect(extra).toBeUndefined();
    if (!unit1 || !unit3) throw new Error("Expected three steps");
    expect(within(unit1).getByText(/CSS: Flexbox/)).toBeInTheDocument();
    expect(within(unit3).getByText(/Kubernetes basics/)).toBeInTheDocument();

    // Remove a module, then save.
    await user.click(within(unit1).getByRole("button", { name: "Remove Flexbox" }));
    await user.click(screen.getByRole("button", { name: "Save my roadmap" }));
    const saved = (onSave.mock.calls[0] as unknown as [CustomRoadmap])[0];
    expect(saved.title).toBe("Web lab");
    expect(saved.source).toBe("syllabus");
    expect(saved.steps[0]?.moduleIds).not.toContain("css-5");
    expect(saved.steps[2]?.missing).toContain("Kubernetes basics");
    expect(onNavigate).toHaveBeenLastCalledWith(expect.objectContaining({ roadmap: MINE }));
  });

  it("builds a roadmap by hand: steps, modules, order", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(() => Promise.resolve());
    render(<RoadmapBuilder data={data()} mode="manual" onNavigate={vi.fn()} onSave={onSave} />);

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
    render(
      <MyRoadmapPage
        data={data(roadmap, ["html-1-1", "html-1-2"])}
        onNavigate={vi.fn()}
        onEnrol={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Web lab" })).toBeInTheDocument();
    expect(screen.getByText("Kubernetes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });
});
