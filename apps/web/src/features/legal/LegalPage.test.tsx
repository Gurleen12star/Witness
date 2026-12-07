import { render, screen } from "@testing-library/react";
import { LEGAL_VERSIONS } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { formatVersion } from "./format";
import { LegalPage } from "./LegalPage";

describe("LegalPage", () => {
  it("shows both documents with the versions sign-ups record", () => {
    render(<LegalPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Terms and privacy" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Terms of Use" })).toHaveTextContent(
      `Last updated ${formatVersion(LEGAL_VERSIONS.terms)}`,
    );
    expect(screen.getByRole("article", { name: "Privacy Notice" })).toHaveTextContent(
      `Last updated ${formatVersion(LEGAL_VERSIONS.privacy)}`,
    );
  });

  it("covers what India's DPDP Rules ask a privacy notice to say", () => {
    render(<LegalPage />);
    const notice = screen.getByRole("article", { name: "Privacy Notice" });
    for (const heading of [
      "What we collect, and why",
      "Your consent",
      "Your rights",
      "How long we keep it",
      "Children",
    ]) {
      expect(notice).toContainElement(screen.getByRole("heading", { name: heading }));
    }
    expect(notice).toHaveTextContent(/Data Protection Board of India/);
    expect(notice).toHaveTextContent(/withdraw it at any time, as easily as you gave it/);
  });

  it("writes dates the same way everywhere", () => {
    expect(formatVersion("2026-12-08")).toBe("8 December 2026");
    expect(formatVersion("2027-01-31")).toBe("31 January 2027");
  });
});
