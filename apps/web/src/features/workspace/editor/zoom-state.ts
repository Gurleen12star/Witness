import { useCallback, useState } from "react";

const KEY = "witness-editor-size-2";
export const SIZES = { min: 11, max: 24, default: 15 };

const clamp = (size: number) => Math.min(SIZES.max, Math.max(SIZES.min, Math.round(size)));

function stored(): number {
  try {
    const value = Number(localStorage.getItem(KEY));
    return Number.isFinite(value) && value > 0 ? clamp(value) : SIZES.default;
  } catch {
    return SIZES.default;
  }
}

/** The editor's text size, remembered in this browser. */
export function useEditorSize(): [number, (next: number | ((size: number) => number)) => void] {
  const [size, setSize] = useState(stored);
  const update = useCallback((next: number | ((size: number) => number)) => {
    setSize((current) => {
      const value = clamp(typeof next === "function" ? next(current) : next);
      try {
        localStorage.setItem(KEY, String(value));
      } catch {
        // Remembered for this visit only.
      }
      return value;
    });
  }, []);
  return [size, update];
}
