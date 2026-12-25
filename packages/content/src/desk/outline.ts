import { outlinesFrom, type Named } from "../outline.js";
import { BANK_CARDS } from "./bank/cards.js";
import { DESK_LESSONS, DESK_TASK_CARDS } from "./generated/cards.js";

const named = new Map<string, Named>(
  [...DESK_LESSONS, ...DESK_TASK_CARDS, ...BANK_CARDS].map((item) => [item.id, item]),
);

/** A course of the data and AI tracks as the drawer shows it. */
export const deskOutlineOf = outlinesFrom((id) => named.get(id));
