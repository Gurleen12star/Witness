/// <reference types="node" />
import { spawnSync } from "node:child_process";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StudioNotes } from "./StudioNotes";
import { STUDIOS } from "./registry";
import { ShareCode } from "./share";

/** The studio with the page around it, which keeps the program it hands over. */
async function open(id: string) {
  const studio = STUDIOS.find((entry) => entry.id === id);
  if (!studio) throw new Error("no such studio");
  const share = vi.fn<(code: string) => void>();
  const View = studio.view;
  await act(async () => {
    render(
      <ShareCode.Provider value={share}>
        <View />
      </ShareCode.Provider>,
    );
    await studio.view;
  });
  return share;
}

describe("a studio's program", () => {
  it.each(["regression", "descent", "classify", "network", "clusters", "pca", "filters"])(
    "of %s runs as it stands and prints something",
    async (id) => {
      const share = await open(id);
      await waitFor(() => expect(share).toHaveBeenCalled(), { timeout: 5000 });
      const code = share.mock.lastCall?.[0] ?? "";
      const done = spawnSync("python3", ["-I", "-c", code], {
        encoding: "utf8",
        env: { ...process.env, MPLBACKEND: "Agg" },
      });
      expect(done.stderr.replace(/^.*Warning.*\n?.*\n?/gm, "")).toBe("");
      expect(done.stdout.trim()).not.toBe("");
    },
    60_000,
  );
});

describe("a studio's points", () => {
  it("say what they are when they're reached", async () => {
    await open("regression");
    const point = await screen.findByRole("button", { name: /^Point 1 at/ });
    fireEvent.focus(point);
    expect(screen.getByText(/^Residual .*: the line is too (low|high) here/)).toBeInTheDocument();
  });
});

describe("a studio's theory", () => {
  it.each(STUDIOS.map((studio) => studio.id))("of %s comes on three levels", async (id) => {
    render(<StudioNotes id={id} serverRun={undefined} />);
    const tabs = await screen.findAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent?.split(/\d/)[0])).toEqual([
      "Easy start",
      "At work",
      "Deep dive",
    ]);
    const first = screen.getByRole("tabpanel").textContent;
    fireEvent.click(tabs[2] as HTMLElement);
    expect(screen.getByRole("tabpanel").textContent).not.toBe(first);
  });
});
