import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyTheme, getPreferredTheme, saveTheme, THEME_STORAGE_KEY } from "./theme";

function mockSystemDark(dark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi
      .fn()
      .mockReturnValue({ matches: dark, addEventListener: vi.fn(), removeEventListener: vi.fn() }),
  );
}

describe("theme", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the stored theme when there is one", () => {
    mockSystemDark(true);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    expect(getPreferredTheme()).toBe("light");
  });

  it("falls back to the system preference", () => {
    mockSystemDark(true);
    expect(getPreferredTheme()).toBe("dark");
    mockSystemDark(false);
    expect(getPreferredTheme()).toBe("light");
  });

  it("applies and saves the theme", () => {
    applyTheme("dark");
    saveTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    applyTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
