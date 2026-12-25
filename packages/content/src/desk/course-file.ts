import type { DeskCourseId } from "@witness/shared";
import { foundryId } from "../foundry/public.js";

/**
 * A whole course in one file, `packages/content/courses/<course>.txt`: what a new course is written
 * in. Under each module's `# 1 | Title | Summary` come its parts, in any of the marks of the older
 * folders: `== start | Title`, `== deep | Title`, `== Lab: Title`, `== Questions` and `@` problems.
 * A module's problems may also come from the foundry: `tasks: ~slug ~slug ~slug` under its title.
 * This cuts it into the three texts those folders would hold, so there is one reader for both.
 */
export type CourseTexts = { notes: string; deep: string; workbook: string };

/** `bare` allows `# 3` alone, for a textbook that adds to a module the course already has. */
export function cutCourse(course: DeskCourseId, text: string, bare = false): CourseTexts {
  const out = { notes: [] as string[], deep: [] as string[], workbook: [] as string[] };
  let to: keyof CourseTexts = "notes";
  let fenced = false;
  text
    .replace(/\r/g, "")
    .split("\n")
    .forEach((line, i) => {
      if (line.startsWith("```")) fenced = !fenced;
      const module = fenced ? null : /^# (\d+)(?: \| .+)?$/.exec(line);
      if (module) {
        if (line.split("|").length !== 3 && !(bare && !line.includes("|")))
          throw new Error(
            `courses/${course}.txt, line ${i + 1}: a module is “# 1 | Title | Summary”`,
          );
        out.notes.push(line);
        out.deep.push(`# ${module[1]}`);
        out.workbook.push(`# ${module[1]}`);
        to = "notes";
        return;
      }
      if (!fenced && /^## \d+ \| /.test(line)) to = "notes";
      else if (!fenced && /^== (?:start|core|deep) \| /.test(line)) to = "deep";
      else if (!fenced && /^(?:== (?:Lab: |Questions$)|@ (?:easy|medium|hard) )/.test(line))
        to = "workbook";
      // `tasks: ~arr-prefix-sum` names a problem of the foundry by its short name.
      out[to].push(
        /^tasks: /.test(line)
          ? line.replace(/~([a-z0-9-]+)/g, (_, slug: string) => foundryId(course, slug))
          : line,
      );
    });
  return {
    notes: out.notes.join("\n"),
    deep: out.deep.join("\n"),
    workbook: out.workbook.join("\n"),
  };
}

/** The folder a text belongs to, read from the course's own file when it has one. */
export function courseReader(read: (folder: string, course: DeskCourseId) => string | null) {
  const cut = new Map<DeskCourseId, CourseTexts | null>();
  return (folder: keyof CourseTexts) => (course: DeskCourseId) => {
    if (!cut.has(course)) {
      const whole = read("courses", course);
      cut.set(course, whole === null ? null : cutCourse(course, whole));
    }
    return cut.get(course)?.[folder] ?? read(folder, course);
  };
}
