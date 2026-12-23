import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { loadSim } from "@witness/content/sims";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LearnSource } from "../workspace/source";
import { keepResult, simReadiness, simResults } from "./scores";
import { newSession, savedSession, saveSession } from "./session";
import { SimRoom } from "./SimRoom";

const ROUND = "sim-should-this-be-ai";
const source = {
  local: true,
  integrity: () => Promise.resolve(),
  submit: () => Promise.reject(new Error("a written round is never submitted")),
} as unknown as LearnSource;

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
  // jsdom doesn't scroll elements; browsers do.
  Element.prototype.scrollTo = () => undefined;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = () => undefined;
      unobserve = () => undefined;
      disconnect = () => undefined;
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function room() {
  render(
    <SimRoom
      id={ROUND}
      mode={undefined}
      source={source}
      student="Asha"
      onNavigate={() => undefined}
      onFinished={() => undefined}
    />,
  );
  await screen.findByRole("button", { name: "Start timed" }, { timeout: 10_000 });
}
const go = (name: string) =>
  fireEvent.click(
    within(screen.getAllByRole("navigation", { name: "Screens" })[0] as HTMLElement).getByRole(
      "button",
      { name: new RegExp(name) },
    ),
  );

describe("results that are kept", () => {
  const score = (total: number) => ({ total, parts: [], decision: "hire" as const });
  it("counts timed rounds only, and keeps the best", () => {
    keepResult("a", "practice", score(99));
    expect(simReadiness(["a"])).toEqual({ taken: 0, share: 0 });
    keepResult("a", "timed", score(60));
    keepResult("a", "timed", score(40));
    keepResult("b", "timed", score(80));
    expect(simResults()["a"]).toMatchObject({ best: 60, attempts: 2, practised: 1 });
    expect(simReadiness(["a", "b", "c"])).toEqual({ taken: 2, share: 0.7 });
  });
  it("survives anything in storage", () => {
    for (const raw of ["{", "5", '{"a":{"best":"x"}}', '{"a":{"best":5,"decision":"king"}}']) {
      localStorage.setItem("witness-sim-results", raw);
      expect(simResults()).toEqual({});
    }
  });
  it("restores a session only when it's whole and belongs to the round", () => {
    saveSession(newSession("a", "timed", { "main.py": "x" }, 60));
    expect(savedSession("a", "timed")?.files).toEqual({ "main.py": "x" });
    expect(savedSession("a", "practice")).toBeNull();
    localStorage.setItem("witness-sim-timed-a", '{"v":1,"id":"b"}');
    expect(savedSession("a", "timed")).toBeNull();
  });
});

describe("a written round, from the lobby to the report", () => {
  it("marks model answers highly and keeps the result", async () => {
    const sim = await loadSim(ROUND);
    if (!sim) throw new Error("no round");
    await room();
    fireEvent.click(screen.getByRole("button", { name: "Start timed" }));
    const ask = await screen.findByLabelText("Your question to the client");
    for (const fact of sim.round.question.client) {
      fireEvent.change(ask, { target: { value: `Tell me about the ${fact.any[0] ?? ""}?` } });
      fireEvent.submit(ask.closest("form") as HTMLFormElement);
      await screen.findByText(fact.answer.slice(0, 24), { exact: false }, { timeout: 5000 });
    }
    go("Proposal");
    const boxes = screen.getAllByRole("textbox");
    sim.round.proposal?.forEach((section, i) =>
      fireEvent.change(boxes[i] as HTMLElement, { target: { value: section.model } }),
    );
    go("Defend");
    const steps = within(screen.getByRole("list", { name: "Questions" }));
    sim.round.defend.forEach((entry, i) => {
      fireEvent.click(steps.getAllByRole("button")[i] as HTMLElement);
      fireEvent.change(screen.getByRole("textbox"), { target: { value: entry.model } });
    });
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    fireEvent.click(await screen.findByRole("button", { name: "Hand it in" }));
    await screen.findByRole("heading", { name: "Part by part" });
    // Everything but the whiteboard, which is worth 15.
    expect(simResults()[ROUND]?.best).toBeGreaterThanOrEqual(75);
    expect(simResults()[ROUND]?.best).toBeLessThanOrEqual(85);
  }, 30_000);

  it("hands itself in when the time is up", async () => {
    await room();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.click(screen.getByRole("button", { name: "Start timed" }));
    await act(async () => {
      vi.setSystemTime(Date.now() + 46 * 60_000);
      await vi.advanceTimersByTimeAsync(2_000);
    });
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Part by part" })).toBeInTheDocument(),
    );
    expect(simResults()[ROUND]?.attempts).toBe(1);
  }, 30_000);
});
