/** Colours and initials for company monograms. */

const PALETTE = [
  "#1d4ed8",
  "#b45309",
  "#047857",
  "#7c3aed",
  "#be123c",
  "#0e7490",
  "#4d7c0f",
  "#c2410c",
  "#334155",
  "#a21caf",
];

/** The same name always gets the same colour. */
export function markColour(name: string): string {
  let hash = 0;
  for (const char of name.toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length] ?? "#334155";
}

/** "TCS" stays "TCS"; "Goldman Sachs" becomes "GS"; "Flipkart" becomes "F". */
export function initialsOf(name: string): string {
  const clean = name.replace(/[^\p{L}\p{N}\s&]/gu, " ").trim();
  if (/^[A-Z0-9&]{2,4}$/.test(clean)) return clean;
  const words = clean.split(/\s+/).filter((word) => word && word !== "&");
  const letters = words.slice(0, 2).map((word) => word.charAt(0).toUpperCase());
  return letters.join("") || "?";
}
