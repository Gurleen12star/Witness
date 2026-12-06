import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders one page heading and every landing section", async () => {
    render(<App />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    // The sections below the first screen load lazily.
    await screen.findByRole("heading", {
      level: 2,
      name: "Learn with AI, without losing the skill",
    });
    for (const name of [
      "AI writes the code. The viva asks you.",
      "Never written code? Start here.",
      "Five tracks. One place to learn them.",
      "From first year to placements",
      "Built on what really ran",
      "Built for colleges, not against students",
      "Your code stays yours",
      "Questions students ask",
      "Get early access",
    ]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
  });

  it("links every in-page navigation target to a section", async () => {
    const { container } = render(<App />);
    await screen.findByRole("heading", { level: 2, name: "Never written code? Start here." });
    const hashes = [...container.querySelectorAll('a[href^="#"]')].map((a) =>
      a.getAttribute("href"),
    );
    for (const hash of new Set(hashes)) {
      if (hash) expect(container.querySelector(hash)).not.toBeNull();
    }
  });
});
