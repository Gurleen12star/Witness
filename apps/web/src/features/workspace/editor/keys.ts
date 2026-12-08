/** The key that goes with shortcuts on this computer: ⌘ on Apple devices, Ctrl elsewhere. */
const MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
export const MOD = MAC ? "⌘" : "Ctrl";
