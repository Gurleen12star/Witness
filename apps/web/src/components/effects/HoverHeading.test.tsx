import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HoverHeading } from "./HoverHeading";

/** Pretends the visitor has a mouse, so the orange layer is added. */
function withMouse() {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("hover: hover"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("HoverHeading", () => {
  it("adds an orange copy for mice that stays out of the outline and the accessibility tree", () => {
    withMouse();
    const { container } = render(
      <HoverHeading id="x-title" className="text-ink">
        Five tracks.
      </HoverHeading>,
    );
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2, name: "Five tracks." })).toHaveAttribute(
      "id",
      "x-title",
    );
    const copy = container.querySelector(".spotlight-copy");
    expect(copy).toHaveAttribute("aria-hidden", "true");
    expect(copy).toHaveClass("spotlight-instant");
    expect(copy).toHaveTextContent("Five tracks.");
  });

  it("is a plain heading on touch screens", () => {
    const { container } = render(
      <HoverHeading as="h1" className="text-ink">
        Welcome back
      </HoverHeading>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Welcome back" })).toBeInTheDocument();
    expect(container.querySelector(".spotlight-copy")).toBeNull();
  });
});
