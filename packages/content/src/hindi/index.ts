import type { CourseId } from "@witness/shared";
import { isDeskCourseId } from "@witness/shared";

/**
 * A short explanation of every module in Hindi: the one idea to carry away, an everyday picture
 * of it, and the mistake to avoid. Written by hand, with the technical words left in English,
 * because that's how they're asked in class and in interviews. Each part loads when it's needed.
 */
const PARTS = {
  web: async () => (await import("./web.js")).WEB_HINDI,
  ai: async () => (await import("./ai.js")).AI_HINDI,
  more: async () => (await import("./ai-more.js")).AI_MORE_HINDI,
  core: async () => (await import("./core.js")).CORE_HINDI,
};
/** The start of a module's id, such as `dl` of `ai-dl-3`, for the parts that aren't the first. */
const FIRST = new Set(["bas", "zero", "tools", "py", "mth", "st", "sql", "da", "viz", "ml"]);
const CORE =
  /^ai-(?:xl|desc|pbi|prod|pred|os|oop|cn|db|sys|bigo|arr|hash|str|ptr|srch|list|stk|recur|tree|heap|grdy|grph|dp|trie|bits|mkt|ment|prob|qst|opt|cpp|lat|tsys)-/;

export async function hindiFor(course: CourseId, module: string): Promise<string | null> {
  const part = !isDeskCourseId(course)
    ? "web"
    : CORE.test(module)
      ? "core"
      : FIRST.has(module.split("-")[1] ?? "")
        ? "ai"
        : "more";
  return (await PARTS[part]())[module] ?? null;
}
