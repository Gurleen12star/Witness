import { parseDeep } from "../notes/parse.js";

/** The studios in the order of studios.txt. */
export const STUDIO_ORDER = [
  "regression",
  "descent",
  "classify",
  "network",
  "clusters",
  "pca",
  "filters",
  "flowcharts",
  "linux",
  "os",
  "netlab",
] as const;

/** The text of studio-notes.ts: each studio's theory on three levels, from studios.txt. */
export function renderStudioNotes(text: string): string {
  const rows = STUDIO_ORDER.map((id, i) => {
    const lessons = parseDeep(text, "studio").filter((entry) => entry.module === i + 1);
    if (lessons.length !== 3) throw new Error(`studios.txt: ${id} needs three levels`);
    const levels = lessons.map(({ depth, lesson }) => ({
      depth,
      title: lesson.title,
      minutes: lesson.minutes,
      blocks: lesson.blocks,
    }));
    return `  ${id}: ${JSON.stringify(levels)},`;
  });
  return `import type { Block, LessonDepth } from "@witness/shared";

/** Written by \`pnpm gen:desk\` from packages/content/studios.txt: don't edit. */
export type StudioLevel = {
  depth: LessonDepth;
  title: string;
  minutes: number;
  blocks: Block[];
};
// prettier-ignore
export const STUDIO_NOTES: Record<string, StudioLevel[]> = {
${rows.join("\n")}
};
`;
}
