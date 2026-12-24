import { LAB_IDS } from "@witness/shared";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { learnMerges } from "./bpe";
import { Lab } from "./Lab";
import { fmt, mse, normalCdf, plot, polyAt, polyFit, seeded, solve } from "./math";
import { LABS } from "./registry";

describe("lab maths", () => {
  it("solves a small linear system", () => {
    const x = solve(
      [
        [2, 1],
        [1, 3],
      ],
      [5, 10],
    );
    expect(x[0]).toBeCloseTo(1);
    expect(x[1]).toBeCloseTo(3);
  });

  it("needs a pivot swap when the first pivot is zero", () => {
    const x = solve(
      [
        [0, 1],
        [1, 0],
      ],
      [2, 3],
    );
    expect(x).toEqual([3, 2]);
  });

  it("fits a polynomial exactly when the data is one", () => {
    const xs = [-1, -0.5, 0, 0.5, 1];
    const ys = xs.map((x) => 1 - 2 * x + 3 * x * x);
    const w = polyFit(xs, ys, 2, 0);
    expect(w[0]).toBeCloseTo(1);
    expect(w[1]).toBeCloseTo(-2);
    expect(w[2]).toBeCloseTo(3);
    expect(mse(xs, ys, (x) => polyAt(w, x))).toBeLessThan(1e-12);
  });

  it("shrinks weights as the ridge penalty grows", () => {
    const xs = [-1, -0.6, -0.2, 0.2, 0.6, 1];
    const ys = [0.3, -0.8, 0.9, -0.4, 0.7, -0.2];
    const norm = (w: number[]) => Math.hypot(...w.slice(1));
    expect(norm(polyFit(xs, ys, 5, 1))).toBeLessThan(norm(polyFit(xs, ys, 5, 1e-6)));
  });

  it("knows the 68–95–99.7 rule", () => {
    expect(normalCdf(1) - normalCdf(-1)).toBeCloseTo(0.6827, 3);
    expect(normalCdf(2) - normalCdf(-2)).toBeCloseTo(0.9545, 3);
  });

  it("formats numbers for people", () => {
    expect(fmt(-0.001)).toBe("0.00");
    expect(fmt(-1.5, 1)).toBe("−1.5");
    expect(fmt(Infinity)).toBe("∞");
    expect(fmt(NaN)).toBe("—");
  });

  it("draws the same random data every time", () => {
    const a = seeded(3);
    const b = seeded(3);
    expect([a.next(), a.next(), a.normal()]).toEqual([b.next(), b.next(), b.normal()]);
  });

  it("maps the data range onto the plot area", () => {
    const p = plot([0, 10], [0, 1], { w: 100, h: 100, pad: 10 });
    expect(p.sx(0)).toBe(10);
    expect(p.sx(10)).toBe(90);
    expect(p.sy(0)).toBe(90);
    expect(p.sy(1)).toBe(10);
  });
});

describe("a point of a drawing", () => {
  it("says its values and their meaning, and keeps saying them while a slider moves", async () => {
    render(<Lab lab="linear-fit" goal="Move the sliders." caption="What it shows." />);
    const [first, second] = await screen.findAllByRole("button", { name: /^Point \d+\./ });
    if (!first || !second) throw new Error("no points");
    expect(screen.getByText("Point at or tap any point to read it.")).toBeInTheDocument();
    fireEvent.click(first);
    const before = screen.getByText(/^Residual /).textContent;
    fireEvent.change(screen.getAllByRole("slider")[0] as HTMLElement, { target: { value: "1" } });
    expect(screen.getByText(/^Residual /).textContent).not.toBe(before);
  });

  it("is reached with one Tab, then the arrow keys", async () => {
    render(<Lab lab="linear-fit" goal="Move the sliders." caption="What it shows." />);
    const points = await screen.findAllByRole("button", { name: /^Point \d+\./ });
    expect(points.filter((point) => point.getAttribute("tabindex") === "0")).toHaveLength(1);
    act(() => points[0]?.focus());
    fireEvent.keyDown(points[0] as HTMLElement, { key: "ArrowRight" });
    expect(points[1]).toHaveFocus();
  });
});

/** Drawn: a drawing whose points can be read is a group of them, any other is a picture. */
const drawn = () =>
  waitFor(() =>
    expect(
      screen.queryAllByRole("img").length + screen.queryAllByRole("group").length,
    ).toBeGreaterThan(0),
  );

describe("labs", () => {
  it("has a view for every lab content can name", () => {
    expect(Object.keys(LABS).sort()).toEqual([...LAB_IDS].sort());
  });

  it.each(LAB_IDS)(
    "%s draws, labels its sliders and survives every slider's extremes",
    async (id) => {
      render(<Lab lab={id} goal="Move the sliders." caption="What it shows." />);
      expect(screen.getByRole("figure")).toBeInTheDocument();
      await drawn();
      for (const slider of screen.queryAllByRole("slider")) {
        expect(slider).toHaveAccessibleName();
        const input = slider as HTMLInputElement;
        fireEvent.change(input, { target: { value: input.min } });
        fireEvent.change(input, { target: { value: input.max } });
      }
      for (const radio of screen.queryAllByRole("radio")) fireEvent.click(radio);
      // No NaN reaches the drawing.
      expect(document.body.innerHTML).not.toMatch(/NaN|Infinity|undefined/);
    },
  );

  it.each(LAB_IDS)("%s can be stepped from start to end and back", async (id) => {
    render(<Lab lab={id} goal="Step it." caption="What it shows." />);
    await drawn();
    const forward = screen.queryByRole("button", { name: /^Forward one/ });
    if (!forward) return; // The older labs answer their sliders instead of playing.
    for (let i = 0; i < 12 && !(forward as HTMLButtonElement).disabled; i++)
      fireEvent.click(forward);
    const slider = screen.getByRole("slider", { name: /^Go to a/ }) as HTMLInputElement;
    for (let v = 0; v <= Number(slider.max); v += Math.max(1, Math.floor(Number(slider.max) / 25)))
      fireEvent.change(slider, { target: { value: String(v) } });
    fireEvent.change(slider, { target: { value: slider.max } });
    expect(document.body.innerHTML).not.toMatch(/NaN|Infinity|undefined/);
    fireEvent.click(screen.getByRole("button", { name: /^Back one/ }));
    expect(slider.value).toBe(String(Number(slider.max) - 1));
  });

  it("plays by itself only once asked, and stops at the end", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      render(<Lab lab="agent-loop" goal="g" caption="c" />);
      await drawn();
      const slider = screen.getByRole("slider", { name: /^Go to a/ }) as HTMLInputElement;
      act(() => void vi.advanceTimersByTime(5000));
      expect(slider.value).toBe("0");
      fireEvent.click(screen.getByRole("button", { name: "Play" }));
      act(() => void vi.advanceTimersByTime(60_000));
      expect(slider.value).toBe(slider.max);
      expect(screen.getByRole("button", { name: "Play again" })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("starts over when Reset is pressed", async () => {
    render(<Lab lab="softmax" goal="g" caption="c" />);
    const temp = (await screen.findByRole("slider", { name: "Temperature T" })) as HTMLInputElement;
    fireEvent.change(temp, { target: { value: "4" } });
    expect(temp.value).toBe("4");
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect((screen.getByRole("slider", { name: "Temperature T" }) as HTMLInputElement).value).toBe(
      "1",
    );
  });
});

describe("byte-pair encoding", () => {
  it("joins the commonest neighbours first, and never changes the text", () => {
    const text = "low low lower lowest";
    const frames = learnMerges(text, 10);
    expect(frames[1]?.merge?.count).toBe(4);
    for (const frame of frames)
      expect(frame.words.map((w) => w.join("").replace("\u00b7", "")).join(" ")).toBe(text);
    const sizes = frames.map((f) => f.words.flat().length);
    expect([...sizes].sort((a, b) => b - a)).toEqual(sizes);
  });

  it("handles empty and one-letter text", () => {
    expect(learnMerges("", 5)).toHaveLength(1);
    expect(learnMerges("a", 5)).toHaveLength(1);
  });
});
