import { describe, expect, it } from "vitest";
import { pageHref } from "./site";

describe("pageHref", () => {
  it("links between pages relative to the folder each page sits in", () => {
    expect(pageHref("home")).toBe("./");
    expect(pageHref("auth")).toBe("auth/");
    expect(pageHref("home", { from: "auth" })).toBe("../");
    expect(pageHref("home", { from: "continue" })).toBe("../../");
    expect(pageHref("legal", { from: "continue", hash: "#privacy" })).toBe("../../legal/#privacy");
    expect(pageHref("continue", { from: "legal", query: "?step=forgot" })).toBe(
      "../auth/continue/?step=forgot",
    );
  });
});
