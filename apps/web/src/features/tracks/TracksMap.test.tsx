import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { curveTo, highlighted, languages, tracks } from "./map";
import { TracksMap } from "./TracksMap";

describe("tracks map data", () => {
  it("gives every track languages that exist", () => {
    const ids = new Set(languages.map((language) => language.id));
    for (const track of tracks) {
      expect(track.languages.length).toBeGreaterThan(0);
      for (const id of track.languages) expect(ids.has(id)).toBe(true);
    }
  });

  it("uses every language in at least one track", () => {
    for (const language of languages) {
      expect(tracks.some((track) => track.languages.includes(language.id))).toBe(true);
    }
  });

  it("lights a track's languages, and every track that uses a language", () => {
    expect([...highlighted({ kind: "track", id: "hft" }).languages]).toEqual(["cpp", "python"]);
    const sql = highlighted({ kind: "language", id: "sql" });
    expect([...sql.tracks].sort()).toEqual(["ai-ml", "data", "fundamentals", "web"]);
  });

  it("draws a curve that ends at each track", () => {
    for (const track of tracks) expect(curveTo(track).endsWith(`${track.x} ${track.y}`)).toBe(true);
  });
});

describe("TracksMap", () => {
  it("lets a visitor pick a track and see its languages", async () => {
    const user = userEvent.setup();
    render(<TracksMap />);
    const list = screen.getAllByRole("button", { name: /HFT and low-level/ })[0];
    if (!list) throw new Error("no HFT button");
    await user.click(list);
    expect(screen.getByRole("button", { name: "C++" })).toHaveClass("bg-signal");
    expect(screen.getByRole("button", { name: "Java" })).not.toHaveClass("bg-signal");
  });

  it("lets a visitor pick a language and see the tracks that use it", async () => {
    const user = userEvent.setup();
    render(<TracksMap />);
    await user.click(screen.getByRole("button", { name: "Python" }));
    expect(screen.getByRole("button", { name: "Python" })).toHaveAttribute("aria-pressed", "true");
    const card = (name: RegExp) => screen.getAllByRole("button", { name })[0];
    expect(card(/^Data analyst/)).toHaveClass("border-signal");
    expect(card(/^AI\/ML/)).toHaveClass("border-signal");
    expect(card(/^Fundamentals/)).not.toHaveClass("border-signal");
  });
});
