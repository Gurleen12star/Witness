import {
  DESK_COURSES_INFO,
  isDeskCourseId,
  isDeskTrack,
  isTrackId,
  TRACKS,
  type DeskTrackId,
  type TrackId,
} from "@witness/shared";
import { pageHref, type PageId } from "@/config/site";
import { writeNote } from "@/lib/notebook";

/** The page of each track's desk. Kept apart from the desks' words, so any page can link there. */
export const DESK_PAGE: Record<DeskTrackId, PageId> = {
  ai_ml: "ai",
  data_science: "data",
  fundamentals: "fundamentals",
  dsa: "dsa",
  hft: "hft",
};

const TRACK_KEY = "witness-ai-view";

/**
 * The track whose dashboard was open last: full stack or a desk's. It follows the account, so the
 * next log-in opens it on any device.
 */
export function lastTrack(): TrackId | null {
  try {
    const value = window.localStorage.getItem(TRACK_KEY);
    return isTrackId(value) ? value : null;
  } catch {
    return null;
  }
}
/** The same, when it was a desk. */
export function storedTrack(): DeskTrackId | null {
  const last = lastTrack();
  return isDeskTrack(last) ? last : null;
}
/** Only for a dashboard that opened: a track whose questions aren't answered is nobody's home. */
export function storeTrack(track: TrackId) {
  if (lastTrack() !== track) writeNote(TRACK_KEY, track);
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

/** The dashboard of the track a student was on, from any page. */
export const homeHref = (from: PageId, track: TrackId | null = lastTrack(), query = "") =>
  isDeskTrack(track) ? deskHref(track, from, query) : pageHref("dashboard", { from, query });

export const deskName = (track: DeskTrackId) => TRACKS[track].label;
