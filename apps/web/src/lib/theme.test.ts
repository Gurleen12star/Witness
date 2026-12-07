import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyTheme, getPreferredTheme, saveTheme, THEME_STORAGE_KEY } from "./theme";
import { themeBootScript } from "./theme-boot";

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

  it("uses the system preference when there's no matchMedia at all", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(getPreferredTheme()).toBe("light");
  });

  describe("the script that runs before first paint", () => {
    const runBootScript = () => new Function(themeBootScript)();
    const isDark = () => document.documentElement.classList.contains("dark");

    it("uses the stored theme over the system's", () => {
      mockSystemDark(true);
      localStorage.setItem(THEME_STORAGE_KEY, "light");
      runBootScript();
      expect(isDark()).toBe(false);
    });

    it("still follows the system's dark mode when storage is blocked", () => {
      mockSystemDark(true);
      const blocked = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("SecurityError");
      });
      runBootScript();
      expect(isDark()).toBe(true);
      blocked.mockRestore();
    });

    it("never throws, even with neither storage nor matchMedia", () => {
      vi.stubGlobal("matchMedia", undefined);
      const blocked = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("SecurityError");
      });
      expect(runBootScript).not.toThrow();
      expect(isDark()).toBe(false);
      blocked.mockRestore();
    });
  });
});
