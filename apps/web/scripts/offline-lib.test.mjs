import { describe, expect, it } from "vitest";
import { offlineList } from "./offline-lib.mjs";

describe("what's kept for reading without internet", () => {
  it("is the pages, what they load, and the parts a lesson opens, but no editor or rounds", () => {
    const list = offlineList({
      "dashboard/index.html": {
        file: "assets/dashboard.js",
        css: ["assets/boot.css"],
        imports: ["_boot.js"],
        dynamicImports: [
          "src/features/dashboard/LearnTab.tsx",
          "src/features/pair/PairRoom.tsx",
          "src/features/workspace/editor/monaco-setup.ts",
        ],
      },
      "_main-desk-x.js": { file: "assets/desk.js" },
      "_boot.js": { file: "assets/boot.js", imports: ["_boot.js"] },
      "src/features/dashboard/LearnTab.tsx": { file: "assets/LearnTab.js", imports: ["_boot.js"] },
      "src/features/pair/PairRoom.tsx": { file: "assets/PairRoom.js" },
      "src/features/workspace/editor/monaco-setup.ts": { file: "assets/monaco.js" },
    });
    expect(list.pages).toContain("/ai/");
    expect(list.files).toEqual([
      "/assets/LearnTab.js",
      "/assets/boot.css",
      "/assets/boot.js",
      "/assets/dashboard.js",
      "/assets/desk.js",
    ]);
  });
});
