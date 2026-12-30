import { useCallback, useState } from "react";

/**
 * The workspace's panels, like an editor's: which are open, and how wide the side ones are. On wide
 * screens the student opens, closes and drags them; the choice is kept in this browser.
 */
export type Layout = {
  /** The lesson or problem on the left. */
  problem: boolean;
  /** Witty, the coach, on the right: closed until asked for, so the problem has the room. */
  coach: boolean;
  /** The flowchart beside the code. */
  flow: boolean;
  /** The output under the code. */
  output: boolean;
  /** The left panel's width, as a share of the window: 0.2 to 0.7. */
  problemShare: number;
  /** Witty's width, in pixels: 260 to 520. */
  coachWidth: number;
};

export const DEFAULT_LAYOUT: Layout = {
  problem: true,
  coach: false,
  flow: true,
  output: true,
  problemShare: 0.42,
  coachWidth: 320,
};

export const LIMITS = {
  problemShare: [0.2, 0.7],
  coachWidth: [260, 520],
} as const;

const KEY = "witness-workspace-layout-2";

const clamp = (value: number, [low, high]: readonly [number, number]) =>
  Math.min(high, Math.max(low, value));

/** A saved layout, checked field by field: anything missing or odd falls back to the default. */
function parse(raw: string | null): unknown {
  try {
    return JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
}

export function readLayout(raw: string | null): Layout {
  const value = parse(raw);
  if (!value || typeof value !== "object") return DEFAULT_LAYOUT;
  const saved = value as Record<string, unknown>;
  const flag = (key: keyof Layout) =>
    typeof saved[key] === "boolean" ? (saved[key] as boolean) : (DEFAULT_LAYOUT[key] as boolean);
  const number = (key: "problemShare" | "coachWidth") =>
    typeof saved[key] === "number" && Number.isFinite(saved[key])
      ? clamp(saved[key] as number, LIMITS[key])
      : DEFAULT_LAYOUT[key];
  return {
    problem: flag("problem"),
    coach: flag("coach"),
    flow: flag("flow"),
    output: flag("output"),
    problemShare: number("problemShare"),
    coachWidth: number("coachWidth"),
  };
}

function load(): Layout {
  try {
    return readLayout(localStorage.getItem(KEY));
  } catch {
    return DEFAULT_LAYOUT;
  }
}

/** The layout, and a way to change part of it; changes are saved as they happen. */
export function useLayout() {
  // The workspace's panels render only in the browser, after its data loads, so the saved
  // layout can be read straight away.
  const [layout, setLayout] = useState<Layout>(() =>
    typeof window === "undefined" ? DEFAULT_LAYOUT : load(),
  );

  const change = useCallback((patch: Partial<Layout>) => {
    setLayout((current) => {
      const next = readLayout(JSON.stringify({ ...current, ...patch }));
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // Kept for this visit only.
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => change(DEFAULT_LAYOUT), [change]);
  return { layout, change, reset };
}
