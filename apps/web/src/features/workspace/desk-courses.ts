import { DESK_COURSES } from "@witness/content";

/** What the preview needs to know about the AI courses, imported when the AI track opens. */
export { analyseDeskSyllabus, isDeskModuleId } from "@witness/content";

const modules = DESK_COURSES.flatMap((course) => course.levels.flatMap((level) => level.modules));
export const DESK_LESSON_IDS = new Set(modules.flatMap((module) => module.lessonIds));
export const DESK_TASK_IDS = new Set(modules.flatMap((module) => module.taskIds));
