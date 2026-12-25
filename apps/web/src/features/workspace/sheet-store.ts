/** The practice sheet a student is working through, so the workspace's arrows follow it. */
const KEY = "witness-sheet";

export function openSheet(id: string | null): void {
  try {
    if (id) sessionStorage.setItem(KEY, id);
    else sessionStorage.removeItem(KEY);
  } catch {
    // Without storage the arrows follow the course.
  }
}
export function currentSheet(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
