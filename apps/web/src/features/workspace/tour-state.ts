/** Whether this browser has seen the workspace tour. */
export const TOUR_KEY = "witness-tour-done";

export function tourDone(): boolean {
  try {
    return localStorage.getItem(TOUR_KEY) === "1";
  } catch {
    return true;
  }
}
