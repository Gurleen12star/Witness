import type { Block, Lesson, Task, TaskPrivate } from "@witness/shared";
import { vueTask, lesson as baseLesson, type Quiz, type VueSpec } from "../vue/kit.js";

export type { Quiz };
export type NgSpec = VueSpec;

/** A code block in an Angular lesson: TypeScript, coloured like JavaScript. */
export const ts = (code: string, caption?: string): Block =>
  caption
    ? { type: "code", language: "javascript", code, caption }
    : { type: "code", language: "javascript", code };

/** A code block that shows a file's path above its code, as a comment. */
export const file = (path: string, code: string, caption?: string): Block =>
  ts(`// ${path}\n${code}`, caption);

/** A code block of a template: coloured as HTML. */
export const tpl = (code: string, caption?: string): Block =>
  caption
    ? { type: "code", language: "html", code, caption }
    : { type: "code", language: "html", code };

/** One lesson: the teaching blocks, a component to run, and two questions. */
export function lesson(
  id: string,
  title: string,
  minutes: number,
  blocks: Block[],
  tryit: { code: string; prompt: string },
  quiz: [Quiz, Quiz],
): Lesson {
  return baseLesson(id, title, minutes, blocks, tryit, quiz, "angular");
}

export const ngTask = (spec: NgSpec): { task: Task; secret: TaskPrivate } =>
  vueTask(spec, "angular");

/**
 * A component file as a whole, so the specs read like the files students edit. `core` is what is
 * imported from `@angular/core`; `lines` are other import lines; `imports` is the component's own
 * `imports` list. The template is written as it is shown, indented by two.
 */
export function cmp(o: {
  name?: string;
  selector?: string;
  core?: string[];
  lines?: string[];
  imports?: string[];
  template: string;
  body?: string;
  before?: string;
}): string {
  const name = o.name ?? "AppComponent";
  const selector = o.selector ?? "app-root";
  const core = ["Component", ...(o.core ?? [])];
  const head = [`import { ${core.join(", ")} } from "@angular/core";`, ...(o.lines ?? [])].join(
    "\n",
  );
  const imports = o.imports && o.imports.length ? `  imports: [${o.imports.join(", ")}],\n` : "";
  const body = o.body ? `${o.body}\n` : "";
  const before = o.before ? `\n${o.before}\n` : "";
  return `${head}\n${before}\n@Component({\n  selector: "${selector}",\n${imports}  template: \`\n${o.template}\n  \`,\n})\nexport class ${name} {\n${body}}\n`;
}
