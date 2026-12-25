import {
  DESIGN_SECTIONS,
  DESIGN_SECTION_IDS,
  type Design,
  type DesignSection,
} from "@witness/content/designs";
import {
  markWritten,
  reviewBoard,
  type Board,
  type BoardReview,
  type WrittenMark,
} from "@witness/shared";
import type { DesignWork } from "./design-store";

/** How much each part of a design round counts. */
export const DESIGN_WEIGHTS = { board: 0.35, sheet: 0.4, whys: 0.25 } as const;
export type DesignPart = keyof typeof DESIGN_WEIGHTS;

export type DesignScore = {
  share: number;
  parts: Record<DesignPart, number>;
  board: BoardReview;
  sheet: Record<DesignSection, WrittenMark>;
  whys: WrittenMark[];
  verdict: string;
  /** What went well, and what to do next: at most three lines each. */
  strengths: string[];
  next: string[];
};

const mean = (values: readonly number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
const shareOf = (mark: WrittenMark) => (mark.max ? mark.score / mark.max : 0);

export function verdictOf(share: number): string {
  if (share >= 0.8) return "A strong round. Most interviewers would go on to the next one.";
  if (share >= 0.6) return "A pass, with gaps an interviewer would ask about.";
  if (share >= 0.35) return "A good start. The idea is there, the details aren't yet.";
  return "Read the good answer once, close it, and draw it again tomorrow.";
}

/** Marks a drawing, a sheet and the answers at the end. The same work always gets the same marks. */
export function scoreDesign(design: Design, board: Board, work: DesignWork): DesignScore {
  const review = reviewBoard(board, design.needs);
  const sheet = Object.fromEntries(
    DESIGN_SECTION_IDS.map((id) => [
      id,
      markWritten(work.sheet[id] ?? "", design.sheet[id].points),
    ]),
  ) as Record<DesignSection, WrittenMark>;
  const whys = design.whys.map((why, i) => markWritten(work.whys[i] ?? "", why.points));
  const parts = {
    board: review.share,
    sheet: mean(DESIGN_SECTION_IDS.map((id) => shareOf(sheet[id]))),
    whys: mean(whys.map(shareOf)),
  };
  const share = (Object.keys(DESIGN_WEIGHTS) as DesignPart[]).reduce(
    (sum, part) => sum + DESIGN_WEIGHTS[part] * parts[part],
    0,
  );

  const strengths: string[] = [];
  const next: string[] = [];
  const missing = review.needs.filter((need) => !need.found);
  if (board.nodes.length > 1 && !missing.length && !review.loose.length)
    strengths.push("Your drawing has every part it needs, and all of them are joined.");
  else if (missing[0]) next.push(`Add to the drawing: ${missing[0].label}. ${missing[0].why}.`);
  else if (review.loose.length)
    next.push(`Join these with an arrow: ${review.loose.slice(0, 3).join(", ")}.`);
  const byShare = [...DESIGN_SECTION_IDS].sort((a, b) => shareOf(sheet[b]) - shareOf(sheet[a]));
  const best = byShare[0];
  const worst = byShare.at(-1);
  if (best && shareOf(sheet[best]) === 1)
    strengths.push(`“${DESIGN_SECTIONS[best].title}” covers every idea.`);
  if (worst && shareOf(sheet[worst]) < 1) {
    const lost = sheet[worst].points.find((point) => !point.found);
    next.push(
      sheet[worst].tooShort
        ? `Write a few full sentences for “${DESIGN_SECTIONS[worst].title}”.`
        : `“${DESIGN_SECTIONS[worst].title}” is your weakest section. Missing: ${lost?.label ?? ""}.`,
    );
  }
  const defended = whys.filter((mark) => shareOf(mark) >= 0.5).length;
  if (whys.length && defended === whys.length)
    strengths.push("You could give a reason for each decision.");
  else next.push("Practise the questions at the end aloud: what, why, and what it costs.");
  return {
    share,
    parts,
    board: review,
    sheet,
    whys,
    verdict: verdictOf(share),
    strengths,
    next: next.slice(0, 3),
  };
}
