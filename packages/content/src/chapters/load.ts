import type { StackChapter } from "./render.js";

/** Written by `pnpm gen:chapters` from packages/content/chapters: don't edit. */
export const STACK_CHAPTER_FILES: Record<
  string,
  (() => Promise<{ CHAPTERS: StackChapter[] }>) | undefined
> = {
  css: () => import("./text/css.js"),
  front: () => import("./text/front.js"),
  git: () => import("./text/git.js"),
  html: () => import("./text/html.js"),
  javascript: () => import("./text/javascript.js"),
  mongo: () => import("./text/mongo.js"),
  nextjs: () => import("./text/nextjs.js"),
  server: () => import("./text/server.js"),
  sql: () => import("./text/sql.js"),
};
