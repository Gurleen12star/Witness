import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { integrations } from "@/content/landing";
import { nodes } from "./diagram";
import { Integrations } from "./Integrations";

describe("integrations diagram", () => {
  it("connects every node named in the workflow", () => {
    const ids = new Set(nodes.map((node) => node.id));
    for (const step of integrations.workflow) {
      for (const id of step.nodes) expect(ids.has(id)).toBe(true);
    }
  });

  it("starts every connection with a move command", () => {
    for (const node of nodes) expect(node.edge.startsWith("M")).toBe(true);
  });
});

describe("Integrations", () => {
  it("shows the workflow and lets a visitor choose a step", async () => {
    const user = userEvent.setup();
    render(<Integrations />);
    const first = screen.getByRole("button", { name: /Code in VS Code/ });
    expect(first).toHaveAttribute("aria-pressed", "true");

    const ship = screen.getByRole("button", { name: /Push to GitHub, with proof/ });
    await user.click(ship);
    expect(ship).toHaveAttribute("aria-pressed", "true");
    expect(first).toHaveAttribute("aria-pressed", "false");
  });

  it("describes the diagram for screen readers", () => {
    render(<Integrations />);
    expect(screen.getByRole("img", { name: /connected to VS Code, Jupyter/ })).toBeInTheDocument();
  });
});
