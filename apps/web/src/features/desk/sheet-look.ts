import type { SheetGroup, SheetPlan } from "@witness/content/foundry";
import type { Look } from "./look";

/** A colour for each kind of sheet, so that a shelf is told apart at a glance. */
const TONE: Record<SheetGroup, string> = {
  level: "#c2410c",
  product: "#2563eb",
  bank: "#0f766e",
  service: "#7c3aed",
  extra: "#be123c",
};

/** A level's short name, or a company's initials: names stay text, never a logo. */
const letters = (title: string) =>
  (title.split(":")[0] ?? title)
    .split(/[\s.]+/)
    .filter((word) => /^[A-Z0-9]/.test(word))
    .map((word) => (/^\d/.test(word) || word === word.toUpperCase() ? word : word.charAt(0)))
    .join("")
    .slice(0, 4);

export const sheetLook = (plan: SheetPlan): Look => ({
  colour: TONE[plan.group],
  ink: "light",
  monogram: letters(plan.title),
});
