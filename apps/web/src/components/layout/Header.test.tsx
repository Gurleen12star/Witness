import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "./Header";

describe("Header menu", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });

  it("controls a menu that is always in the page, hidden until opened", async () => {
    const user = userEvent.setup();
    const { container } = render(<Header />);
    const button = screen.getByRole("button", { name: "Menu" });
    const menu = container.querySelector(`#${button.getAttribute("aria-controls")}`);
    expect(menu).not.toBeNull();
    expect(menu).not.toBeVisible();
    expect(button).toHaveAttribute("aria-expanded", "false");

    await user.click(button);
    expect(menu).toBeVisible();
    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("closes on Escape and puts focus back on the menu button", async () => {
    const user = userEvent.setup();
    const { container } = render(<Header />);
    const button = screen.getByRole("button", { name: "Menu" });
    await user.click(button);
    const firstLink = container.querySelector<HTMLAnchorElement>("#mobile-menu a");
    firstLink?.focus();
    await user.keyboard("{Escape}");
    expect(container.querySelector("#mobile-menu")).not.toBeVisible();
    expect(button).toHaveFocus();
  });
});
