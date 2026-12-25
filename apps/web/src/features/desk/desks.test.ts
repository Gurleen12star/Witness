import { describe, expect, it } from "vitest";
import { trackAt } from "./Desks";

describe("trackAt", () => {
  it("knows each desk by its folder, wherever the site lies", () => {
    expect(trackAt("/dsa/")).toBe("dsa");
    expect(trackAt("/some/folder/data/index.html")).toBe("data_science");
    expect(trackAt("/ai/")).toBe("ai_ml");
    expect(trackAt("/dashboard/")).toBeNull();
    expect(trackAt("/")).toBeNull();
  });
});
