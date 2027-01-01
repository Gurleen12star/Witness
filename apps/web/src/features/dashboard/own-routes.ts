/** The routes of the student's own roadmap, under the Roadmaps tab (its `map` parameter). */
export const MINE = "mine";
export const BUILD_SYLLABUS = "build-syllabus";
export const BUILD_MANUAL = "build-manual";
export const EDIT_MINE = "edit-mine";

/** The daily revision lives there, too. */
export const REVISION_ROUTE = {
  tab: "practice",
  course: null,
  practiceCourse: "revision",
} as const;

/** Sheets live under the Practice tab, as `topic=sheet_<id>`. */
export const SHEET_PREFIX = "sheet_";
