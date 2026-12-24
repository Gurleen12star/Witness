import { AI_COURSES } from "@witness/content";

/** What the preview needs to know about the AI courses, imported when the AI track opens. */
export { analyseAiSyllabus, isAiModuleId } from "@witness/content";

const modules = AI_COURSES.flatMap((course) => course.levels.flatMap((level) => level.modules));
export const AI_LESSON_IDS = new Set(modules.flatMap((module) => module.lessonIds));
export const AI_TASK_IDS = new Set(modules.flatMap((module) => module.taskIds));
