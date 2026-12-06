import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { TrackExplorer } from "./TrackExplorer";

afterEach(() => window.history.replaceState(null, "", "/"));

describe("TrackExplorer", () => {
  it("starts on web development, prepare", () => {
    render(<TrackExplorer />);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Web development, prepare");
    expect(screen.getByRole("tab", { name: "Web dev" })).toHaveAttribute("aria-selected", "true");
  });

  it("switches track and mode and records them in the URL", async () => {
    const user = userEvent.setup();
    render(<TrackExplorer />);
    await user.click(screen.getByRole("tab", { name: "AI/ML" }));
    await user.click(screen.getByRole("tab", { name: "Learn" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("AI/ML, learn");
    expect(window.location.search).toBe("?track=ai-ml&mode=learn");
  });

  it("keeps the default view out of the URL", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/?track=hft");
    render(<TrackExplorer />);
    await user.click(screen.getByRole("tab", { name: "Web dev" }));
    expect(window.location.search).toBe("");
  });

  it("ignores unknown values in the URL", () => {
    window.history.replaceState(null, "", "/?track=dsa&mode=cheat");
    render(<TrackExplorer />);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Web development, prepare");
  });

  it("moves between tabs with arrow keys, Home and End", async () => {
    const user = userEvent.setup();
    render(<TrackExplorer />);
    screen.getByRole("tab", { name: "Web dev" }).focus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Data" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Web dev" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Data analyst, prepare");
  });
});

describe("TrackExplorer in a view that blocks history changes", () => {
  it("still switches tracks, keeping the choice in memory", async () => {
    const user = userEvent.setup();
    const original = window.history.replaceState.bind(window.history);
    window.history.replaceState = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
    try {
      render(<TrackExplorer />);
      await user.click(screen.getByRole("tab", { name: "System design" }));
      expect(screen.getByRole("tabpanel")).toHaveTextContent("System design, prepare");
    } finally {
      window.history.replaceState = original;
    }
  });
});
