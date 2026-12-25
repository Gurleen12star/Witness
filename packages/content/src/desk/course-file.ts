import type { DeskCourseId } from "@witness/shared";

/**
 * A whole course in one file, `packages/content/courses/<course>.txt`: what a new course is written
 * in. Under each module's `# 1 | Title | Summary` come its parts, in any of the marks of the older
 * folders: `== start | Title`, `== deep | Title`, `== Lab: Title`, `== Questions` and `@` problems.
 * This cuts it into the three texts those folders would hold, so there is one reader for both.
 */
export type CourseTexts = { notes: string; deep: string; workbook: string };

export function cutCourse(course: DeskCourseId, text: string): CourseTexts {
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
        if (line.split("|").length !== 3)
          throw new Error(
            `courses/${course}.txt, line ${i + 1}: a module is “# 1 | Title | Summary”`,
          );
        out.notes.push(line);
        out.deep.push(`# ${module[1]}`);
        out.workbook.push(`# ${module[1]}`);
        to = "notes";
        return;
      }
      if (!fenced && /^== (?:start|core|deep) \| /.test(line)) to = "deep";
      else if (!fenced && /^(?:== (?:Lab: |Questions$)|@ (?:easy|medium|hard) )/.test(line))
        to = "workbook";
      out[to].push(line);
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
