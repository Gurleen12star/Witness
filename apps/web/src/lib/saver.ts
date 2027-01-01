import { useSyncExternalStore } from "react";

const KEY = "witness-data-saver";
const EVENT = "witness-data-saver-change";

/** "on", "off", or "auto": on when the phone asks sites to save data, or its network is 2G. */
export type SaverChoice = "auto" | "on" | "off";
export function saverChoice(): SaverChoice {
  try {
    const value = localStorage.getItem(KEY);
    return value === "on" || value === "off" ? value : "auto";
  } catch {
    return "auto";
  }
}
export function setSaverChoice(choice: SaverChoice) {
  try {
    if (choice === "auto") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    // Without storage it stays automatic.
  }
  window.dispatchEvent(new Event(EVENT));
}

type Connection = { saveData?: boolean; effectiveType?: string };
/** Whether to download less: no moving background, no full editor until it's asked for. */
export function savesData(): boolean {
  const choice = saverChoice();
  if (choice !== "auto") return choice === "on";
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  return connection?.saveData === true || /2g$/.test(connection?.effectiveType ?? "");
}
const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
};
export const useSaver = () => useSyncExternalStore(subscribe, savesData, () => false);
export const useSaverChoice = () => useSyncExternalStore(subscribe, saverChoice, () => "auto");
