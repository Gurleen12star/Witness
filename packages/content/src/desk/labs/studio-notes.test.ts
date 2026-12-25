import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STUDIO_NOTES } from "./studio-notes.js";
import { renderStudioNotes } from "./studio-render.js";

const text = readFileSync(new URL("../../../studios.txt", import.meta.url), "utf8");

describe("the studios' theory", () => {
  it("matches its text file: run `pnpm gen:desk` after changing it", () => {
    expect(readFileSync(new URL("./studio-notes.ts", import.meta.url), "utf8")).toBe(
      renderStudioNotes(text),
    );
  });

  const cells = Object.entries(STUDIO_NOTES).flatMap(([id, levels]) =>
    levels.flatMap((level) =>
      level.blocks.flatMap((block) =>
        block.type === "tryit" ? [[`${id}, ${level.depth}`, block.code] as const] : [],
      ),
    ),
  );
  it.each(cells)(
    "has a cell in %s that runs and prints something",
    (_, code) => {
      const done = spawnSync("python3", ["-I", "-c", code], { encoding: "utf8" });
      expect(done.stderr).toBe("");
      expect(done.stdout.trim()).not.toBe("");
    },
    60_000,
  );
});
