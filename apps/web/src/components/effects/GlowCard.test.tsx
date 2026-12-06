import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { GlowCard, GlowTitle } from "./GlowCard";

function Cards() {
  return (
    <div>
      <GlowCard data-testid="one">
        <GlowTitle text="Exam season" />
      </GlowCard>
      <GlowCard data-testid="two">
        <GlowTitle text="The viva" />
      </GlowCard>
    </div>
  );
}

describe("GlowCard", () => {
  it("lights up while the mouse is over it", async () => {
    const user = userEvent.setup();
    render(<Cards />);
    const one = screen.getByTestId("one");
    expect(one).not.toHaveAttribute("data-active");
    await user.hover(one);
    expect(one).toHaveAttribute("data-active", "true");
    await user.unhover(one);
    expect(one).not.toHaveAttribute("data-active");
  });

  it("on touch, keeps the tapped card lit until another is tapped", () => {
    render(<Cards />);
    const [one, two] = [screen.getByTestId("one"), screen.getByTestId("two")];
    fireEvent.pointerDown(one, { pointerType: "touch" });
    expect(one).toHaveAttribute("data-active", "true");
    fireEvent.pointerDown(two, { pointerType: "touch" });
    expect(two).toHaveAttribute("data-active", "true");
    expect(one).not.toHaveAttribute("data-active");
  });

  it("stays lit when it is the chosen card, and reads its title as plain text", () => {
    render(
      <GlowCard active data-testid="chosen">
        <GlowTitle text="Final year" />
      </GlowCard>,
    );
    expect(screen.getByTestId("chosen")).toHaveAttribute("data-active", "true");
    expect(screen.getByTestId("chosen")).toHaveTextContent("Final year");
  });
});
