import type { Board, BoardNeed, WrittenPoint } from "@witness/shared";

/** The sections of the sheet, in the order an interviewer expects them. */
export const DESIGN_SECTIONS = {
  must: {
    title: "What It Must Do",
    ask: "Two or three things it does, how fast and how reliable it is, and what you leave out.",
  },
  numbers: {
    title: "The Numbers",
    ask: "Requests a second, data a year, memory. Round hard, and say what follows from it.",
  },
  api: {
    title: "Calls and Data",
    ask: "The calls, the tables with their keys, and where each kind of data lies.",
  },
  grow: {
    title: "Flow and Growth",
    ask: "How a request travels, what's done later, and what you split or copy as it grows.",
  },
  breaks: {
    title: "What Breaks",
    ask: "What fails first, what the users notice, and how it repairs itself.",
  },
} as const;
export type DesignSection = keyof typeof DESIGN_SECTIONS;
export const DESIGN_SECTION_IDS = Object.keys(DESIGN_SECTIONS) as DesignSection[];

export type DesignLevel = "easy" | "medium" | "hard";
export type DesignCard = { id: string; title: string; level: DesignLevel; tags: string[] };
export type DesignAnswer = { points: WrittenPoint[]; model: string };
export type Design = DesignCard & {
  text: string;
  facts: string[];
  needs: BoardNeed[];
  model: Board;
  sheet: Record<DesignSection, DesignAnswer>;
  whys: (DesignAnswer & { question: string })[];
};
