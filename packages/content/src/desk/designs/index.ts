import type { Design } from "./types.js";

/** The design problems. The list is small; a problem with its answers is loaded when it's opened. */
export { DESIGN_CARDS } from "../generated/design-cards.js";
export {
  DESIGN_SECTIONS,
  DESIGN_SECTION_IDS,
  type Design,
  type DesignAnswer,
  type DesignCard,
  type DesignLevel,
  type DesignSection,
} from "./types.js";

export async function loadDesign(id: string): Promise<Design | null> {
  const { DESIGNS } = await import("../generated/designs.js");
  return DESIGNS.find((design) => design.id === id) ?? null;
}
