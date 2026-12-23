import type { SimRoleId, SimRound, Task } from "@witness/shared";
import { SIM_CARDS } from "./generated/cards.js";
import { SIM_ROLE_FILES } from "./generated/roles.js";

export { SIM_CARDS };
export { SIM_MODULE } from "./kit.js";

export type PublicSim = { round: SimRound; task: Task | null };

/** One simulation, downloading only its role's file. */
export async function loadSim(id: string): Promise<PublicSim | undefined> {
  const card = SIM_CARDS.find((entry) => entry.id === id);
  if (!card) return undefined;
  const role: SimRoleId = card.role;
  const rounds = await SIM_ROLE_FILES[role]();
  return rounds.find((entry) => entry.round.id === id);
}
