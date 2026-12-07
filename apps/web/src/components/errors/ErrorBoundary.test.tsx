import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "./ErrorBoundary";
import { SectionFallback } from "./SectionFallback";

function Broken(): never {
  throw new Error("broken");
}

describe("ErrorBoundary", () => {
  it("shows its children when nothing fails", () => {
    render(
      <ErrorBoundary where="test" fallback={<p>fallback</p>}>
        <p>fine</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText("fine")).toBeInTheDocument();
  });

  it("keeps a failure to the part that failed", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <>
        <ErrorBoundary where="test" fallback={<SectionFallback id="paths" title="Tracks" />}>
          <Broken />
        </ErrorBoundary>
        <p>rest of the page</p>
      </>,
    );
    expect(screen.getByRole("heading", { name: "Tracks" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Load the page again" })).toBeInTheDocument();
    expect(screen.getByText("rest of the page")).toBeInTheDocument();
    expect(document.getElementById("paths")).not.toBeNull();
    spy.mockRestore();
  });
});
