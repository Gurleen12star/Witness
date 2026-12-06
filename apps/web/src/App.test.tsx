import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App", () => {
  it("renders one page heading and every landing section", () => {
    render(<App />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    for (const name of [
      "AI writes the code. You still have to explain it.",
      "One loop in every track",
      "Built on what really ran",
      "Five tracks, one way of working",
      "Learn, prepare or build",
      "Built for colleges, not against students",
      "Your code stays yours",
      "Get early access",
    ]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
  });

  it("links every in-page navigation target to a section", () => {
    const { container } = render(<App />);
    const hashes = [...container.querySelectorAll('a[href^="#"]')].map((a) =>
      a.getAttribute("href"),
    );
    for (const hash of new Set(hashes)) {
      if (hash) expect(container.querySelector(hash)).not.toBeNull();
    }
  });
});
