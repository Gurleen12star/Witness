import {
  DESK_COURSES_INFO,
  isDeskCourseId,
  isDeskTrack,
  TRACKS,
  type DeskTrackId,
} from "@witness/shared";
import { pageHref, type PageId } from "@/config/site";

/** The page of each track's desk. Kept apart from the desks' words, so any page can link there. */
export const DESK_PAGE: Record<DeskTrackId, PageId> = {
  ai_ml: "ai",
  data_science: "data",
  fundamentals: "fundamentals",
  dsa: "dsa",
  hft: "hft",
};

const TRACK_KEY = "witness-ai-view";

/** The track whose desk was open last, in this browser. */
export function storedTrack(): DeskTrackId | null {
  try {
    const value = window.localStorage.getItem(TRACK_KEY);
    return isDeskTrack(value) ? value : null;
  } catch {
    return null;
  }
}
export function storeTrack(track: DeskTrackId) {
  try {
    window.localStorage.setItem(TRACK_KEY, track);
  } catch {
    // Private windows can refuse storage; the switch still works for this visit.
  }
}

/**
 * The track to go back to from a course's work: the one the student came from when the course is on
 * it, or the first that has the course. Python, for example, is on four tracks.
 */
export function trackOfCourse(course: string | undefined): DeskTrackId {
  const last = storedTrack();
  const on = isDeskCourseId(course) ? DESK_COURSES_INFO[course].tracks : [];
  if (last && (on.length === 0 || on.includes(last))) return last;
  return on[0] ?? "ai_ml";
}

export const deskHref = (track: DeskTrackId, from: PageId, query = "") =>
  pageHref(DESK_PAGE[track], { from, query });

export const deskName = (track: DeskTrackId) => TRACKS[track].label;
