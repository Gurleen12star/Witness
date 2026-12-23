import { drillById, paper } from "@witness/content/drills";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BugCard, ChoiceCard } from "./DrillParts";
import { loadDrills, noteDrill, notePaper, readDrills } from "./drills-store";
import { DrillsView } from "./DrillsView";
import { PapersView } from "./PapersView";

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("what drills keep", () => {
  it("survives anything in storage", () => {
    for (const raw of [null, "", "{", "5", "null", '{"drills":[1],"papers":"x"}'])
      expect(readDrills(raw)).toEqual({ drills: {}, papers: {} });
    expect(readDrills('{"drills":{"a":{"right":3,"tries":1},"b":{"right":1,"tries":2}}}')).toEqual({
      drills: { b: { right: 1, tries: 2 } },
      papers: {},
    });
  });
  it("counts tries, and keeps the best paper", () => {
    noteDrill("x", true);
    noteDrill("x", false);
    notePaper("placement-1", 12, 20);
    notePaper("placement-1", 9, 20);
    expect(loadDrills()).toEqual({
      drills: { x: { right: 1, tries: 2 } },
      papers: { "placement-1": { best: 12, of: 20, tries: 2 } },
    });
  });
});

describe("fix the model", () => {
  const drill = drillById("bug-zero-grad");
  if (drill?.kind !== "bug") throw new Error("the drill is gone");
  const right = drill.options[drill.answer]?.replaceAll("`", "") ?? "";

  it("asks for the line first, then for the repair", () => {
    const onMark = vi.fn();
    render(<BugCard drill={drill} onMark={onMark} />);
    expect(screen.queryByRole("group", { name: "What repairs it?" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Line\s*5(?!\d)/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Yes, line 5. Now the repair.");
    fireEvent.click(screen.getByRole("button", { name: right }));
    expect(onMark).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.getByText(drill.why.replaceAll("`", ""))).toBeInTheDocument();
  });
  it("doesn't count a line that was found at the second try", () => {
    const onMark = vi.fn();
    render(<BugCard drill={drill} onMark={onMark} />);
    fireEvent.click(screen.getByRole("button", { name: /^Line\s*2(?!\d)/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Not line 2.");
    expect(onMark).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^Line\s*5(?!\d)/ }));
    fireEvent.click(screen.getByRole("button", { name: right }));
    expect(onMark).toHaveBeenCalledExactlyOnceWith(false);
  });
});

describe("a drill", () => {
  it("marks a choice once and says why", () => {
    const drill = drillById("graph-roc");
    if (drill?.kind !== "graph") throw new Error("no such drill");
    const onMark = vi.fn();
    render(<ChoiceCard drill={drill} onMark={onMark} />);
    expect(screen.getByRole("img", { name: drill.chart.alt })).toBeInTheDocument();
    const wrong = drill.options.findIndex((_, i) => i !== drill.answer);
    fireEvent.click(screen.getByRole("button", { name: drill.options[wrong] ?? "" }));
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(drill.options[drill.answer] ?? "") }),
    );
    expect(onMark).toHaveBeenCalledTimes(1);
    expect(onMark).toHaveBeenCalledWith(false);
    expect(screen.getByRole("status")).toHaveTextContent("Not quite");
  });
  it("asks for a number before it marks, and offers new numbers after", () => {
    render(<DrillsView drill="hand-precision" onNavigate={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Write a number");
    fireEvent.change(screen.getByLabelText(/^Your answer/), { target: { value: "7" } });
    fireEvent.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("status")).toHaveTextContent("Not quite");
    expect(loadDrills().drills["hand-precision"]).toEqual({ right: 0, tries: 1 });
    fireEvent.click(screen.getByRole("button", { name: "New numbers" }));
    expect(screen.getByLabelText(/^Your answer/)).toHaveValue("");
  });
});

describe("a paper", () => {
  const start = () => {
    render(<PapersView open="internship-3" onNavigate={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Start the clock" }));
  };
  it("gives full marks for the right answers", () => {
    const sheet = paper("internship", 3);
    if (!sheet) throw new Error("no paper");
    start();
    const rows = screen
      .getAllByRole("listitem")
      .filter((row) => within(row).queryByText(/^Question/));
    sheet.items.forEach((item, i) => {
      const row = within(rows[i] as HTMLElement);
      if (item.kind === "hand")
        fireEvent.change(row.getByLabelText(/^Your answer/), {
          target: { value: String(item.question.answer) },
        });
      if (item.kind === "choice")
        fireEvent.click(
          row.getByRole("button", { name: item.drill.options[item.drill.answer] ?? "" }),
        );
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Hand in" })[0] as HTMLElement);
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("13 of 13 Right");
    expect(loadDrills().papers["internship-3"]).toEqual({ best: 13, of: 13, tries: 1 });
  });
  it("hands itself in when the time is up, also after the tab slept", () => {
    vi.useFakeTimers();
    start();
    act(() => {
      vi.setSystemTime(Date.now() + 26 * 60 * 1000);
      vi.advanceTimersByTime(600);
    });
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("0 of 13 Right");
    expect(loadDrills().papers["internship-3"]?.tries).toBe(1);
  });
  it("shows the shelf for a paper that doesn't exist", () => {
    render(<PapersView open="placement-999" onNavigate={() => undefined} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("Papers");
  });
});
