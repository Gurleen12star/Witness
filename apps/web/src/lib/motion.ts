import { useSyncExternalStore } from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";
const KEY = "witness-motion";
const EVENT = "witness-motion-change";

/** The student's own choice: "on" or "off", or "auto" to follow the operating system. */
export type MotionChoice = "auto" | "on" | "off";

export function motionChoice(): MotionChoice {
  try {
    const value = localStorage.getItem(KEY);
    return value === "on" || value === "off" ? value : "auto";
  } catch {
    return "auto";
  }
}

/** Saves the choice and tells the page: CSS reads `data-motion` on <html>, scripts subscribe. */
export function setMotionChoice(choice: MotionChoice) {
  try {
    if (choice === "auto") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    // Without storage the choice lasts for this page only.
  }
  applyMotionChoice(choice);
  window.dispatchEvent(new Event(EVENT));
}

export function applyMotionChoice(choice: MotionChoice = motionChoice()) {
  if (choice === "auto") delete document.documentElement.dataset.motion;
  else document.documentElement.dataset.motion = choice;
}

/** True when motion should be reduced: the student turned it off, or the system asks and they didn't turn it on. */
export function prefersReducedMotion(): boolean {
  const choice = motionChoice();
  if (choice !== "auto") return choice === "off";
  return typeof window.matchMedia === "function" && window.matchMedia(REDUCED).matches;
}

/** Calls back when either the system setting or the student's choice changes. */
export function subscribeToMotion(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  const query = typeof window.matchMedia === "function" ? window.matchMedia(REDUCED) : null;
  query?.addEventListener("change", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    query?.removeEventListener("change", onChange);
  };
}

/**
 * The reduced-motion setting, kept up to date. Prerendered HTML assumes reduced motion, so
 * nothing moves before the page knows it may.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeToMotion, prefersReducedMotion, () => true);
}
