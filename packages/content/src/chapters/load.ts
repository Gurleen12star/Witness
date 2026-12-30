import type { StackChapter } from "./render.js";

/** Written by `pnpm gen:chapters` from packages/content/chapters: don't edit. */
export const STACK_CHAPTER_FILES: Record<
  string,
  (() => Promise<{ CHAPTERS: StackChapter[] }>) | undefined
> = {
  server: () => import("./text/server.js"),
};
