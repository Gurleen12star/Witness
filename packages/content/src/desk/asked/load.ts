import type { DeskCourseId } from "@witness/shared";
import type { AskedRow } from "./parse.js";

/** Written by `pnpm gen:desk`: don't edit. */
export const ASKED_FILES: Partial<Record<DeskCourseId, () => Promise<{ ASKED: AskedRow[] }>>> = {};
