import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AuthPage } from "./AuthPage";

describe("AuthPage", () => {
  it("has one page heading, the story, and ways back to the landing page", async () => {
    window.history.replaceState(null, "", "/auth/");
    render(<AuthPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      await screen.findByRole("heading", { level: 2, name: "Same student. One semester apart." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "../");
    expect(screen.getByRole("link", { name: "Try the demo without an account" })).toHaveAttribute(
      "href",
      "../#tracks",
    );
  });
});
