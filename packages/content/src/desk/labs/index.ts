import { labCard, type LabShelfId } from "./cards.js";
import type { LabModule } from "./kit.js";

export * from "./cards.js";
export type { LabModule } from "./kit.js";
export type { StudioLevel } from "./studio-notes.js";

/** Each shelf's modules, downloaded when one of them opens. */
const SHELF_FILES: Record<LabShelfId, () => Promise<LabModule[]>> = {
  maths: () => import("./maths.js").then((file) => file.mathsLabs),
  learning: () => import("./learning.js").then((file) => file.learningLabs),
  classic: () => import("./classic.js").then((file) => file.classicLabs),
  networks: () => import("./networks.js").then((file) => file.networkLabs),
  language: () => import("./language.js").then((file) => file.languageLabs),
  training: () => import("./training.js").then((file) => file.trainingLabs),
  images: () => import("./images.js").then((file) => file.imageLabs),
  rewards: () => import("./rewards.js").then((file) => file.rewardLabs),
  agents: () => import("./agents.js").then((file) => file.agentLabs),
  production: () => import("./production.js").then((file) => file.productionLabs),
};

export async function loadLab(id: string): Promise<LabModule | undefined> {
  const card = labCard(id);
  if (!card) return undefined;
  const own = (await SHELF_FILES[card.shelf]()).find((entry) => entry.id === id);
  return own ?? (await import("./curves.js")).curveLabs.find((entry) => entry.id === id);
}

/** A studio's theory: an easy start, how it's used at work, and the research level. */
export const loadStudioNotes = async (id: string) =>
  (await import("./studio-notes.js")).STUDIO_NOTES[id] ?? [];
