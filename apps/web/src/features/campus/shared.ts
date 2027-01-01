import type { MouseEvent } from "react";
import { LearnError } from "@/features/workspace/call";

export const problemText = (error: unknown) =>
  error instanceof LearnError ? error.message : "Something went wrong. Try again.";
export const field =
  "mt-1.5 block h-11 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3.5 text-[0.9375rem]";

/** A link that changes the view without loading the page; with a modifier key it's a plain link. */
export type Go = (query: string) => {
  href: string;
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
};
