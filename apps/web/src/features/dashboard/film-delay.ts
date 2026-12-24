import type { CSSProperties } from "react";

/** When a part of a scene comes in, for the film's styles. */
export const delay = (ms: number) => ({ "--how-delay": `${ms}ms` }) as CSSProperties;
