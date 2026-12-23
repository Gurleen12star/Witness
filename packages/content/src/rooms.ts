import type { FsRoleId, SimCard } from "@witness/shared";
import type { PublicSim } from "./sim/index.js";

/**
 * The full-stack rounds as interview rooms: the repo rounds, and the stack rounds in React and
 * across both sides. Loaded only when a room opens.
 */
export type RoomCard = Omit<SimCard, "role"> & { role: FsRoleId };

/** One round's room, by its task's id. */
export async function loadRoom(id: string): Promise<PublicSim | undefined> {
  if (id.startsWith("fs-")) return (await import("./stack/index.js")).stackRoom(id);
  if (id.startsWith("r-")) return (await import("./repo/room.js")).repoRoom(id);
  return undefined;
}
