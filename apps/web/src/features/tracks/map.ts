/**
 * The tracks map: you, then Witness, then the five tracks it connects you to, and the languages
 * each track uses. Positions are in a 1000 × 620 drawing space so the curves and the cards line
 * up at every width. Pure data and helpers, no DOM.
 */

export type TrackId = "web" | "ai-ml" | "system-design" | "hft" | "data";
export type LanguageId =
  "html-css" | "javascript" | "typescript" | "python" | "sql" | "java" | "go" | "cpp" | "c";

export type MapTrack = {
  id: TrackId;
  name: string;
  about: string;
  topics: readonly string[];
  languages: readonly LanguageId[];
  /** Card centre in the drawing space. */
  x: number;
  y: number;
};

export const VIEW = { width: 1000, height: 620 } as const;
export const YOU = { x: 500, y: 62 } as const;
export const HUB = { x: 500, y: 262 } as const;

export const languages: readonly { id: LanguageId; name: string }[] = [
  { id: "python", name: "Python" },
  { id: "javascript", name: "JavaScript" },
  { id: "html-css", name: "HTML and CSS" },
  { id: "typescript", name: "TypeScript" },
  { id: "sql", name: "SQL" },
  { id: "java", name: "Java" },
  { id: "cpp", name: "C++" },
  { id: "c", name: "C" },
  { id: "go", name: "Go" },
];

export const tracks: readonly MapTrack[] = [
  {
    id: "web",
    name: "Web development",
    about: "Websites and apps people use every day",
    topics: ["HTML and CSS", "React", "Node.js", "APIs"],
    languages: ["html-css", "javascript", "typescript", "sql"],
    x: 150,
    y: 190,
  },
  {
    id: "ai-ml",
    name: "AI/ML",
    about: "Models, chatbots and GenAI apps",
    topics: ["NumPy", "PyTorch", "RAG", "Agents"],
    languages: ["python", "sql"],
    x: 850,
    y: 190,
  },
  {
    id: "data",
    name: "Data analyst",
    about: "Answers hidden in data",
    topics: ["Excel", "SQL", "pandas", "Power BI"],
    languages: ["sql", "python"],
    x: 150,
    y: 470,
  },
  {
    id: "hft",
    name: "HFT and low-level",
    about: "Fast code close to the machine",
    topics: ["Memory", "Latency", "Assembly", "Linux"],
    languages: ["cpp", "c"],
    x: 850,
    y: 470,
  },
  {
    id: "system-design",
    name: "System design",
    about: "How apps serve millions at once",
    topics: ["HLD", "LLD", "Caching", "Queues"],
    languages: ["java", "go", "python"],
    x: 500,
    y: 530,
  },
];

/** A smooth curve from Witness out to a track, leaving and arriving horizontally or vertically. */
export function curveTo(track: Pick<MapTrack, "x" | "y">): string {
  const { x, y } = HUB;
  if (track.x === x) return `M${x} ${y} C${x} ${y + 110} ${x} ${track.y - 110} ${x} ${track.y}`;
  const direction = Math.sign(track.x - x);
  const reach = Math.abs(track.x - x) * 0.55;
  return `M${x} ${y} C${x + direction * reach} ${y} ${track.x - direction * reach} ${track.y} ${track.x} ${track.y}`;
}

export const youToHub = `M${YOU.x} ${YOU.y} C${YOU.x} ${YOU.y + 90} ${HUB.x} ${HUB.y - 90} ${HUB.x} ${HUB.y}`;

export type Selection = { kind: "track"; id: TrackId } | { kind: "language"; id: LanguageId };

/** Which tracks and languages light up for the current selection. */
export function highlighted(selection: Selection) {
  if (selection.kind === "track") {
    const track = tracks.find((item) => item.id === selection.id);
    return {
      tracks: new Set<TrackId>(track ? [track.id] : []),
      languages: new Set<LanguageId>(track?.languages ?? []),
    };
  }
  return {
    tracks: new Set<TrackId>(
      tracks.filter((track) => track.languages.includes(selection.id)).map((track) => track.id),
    ),
    languages: new Set<LanguageId>([selection.id]),
  };
}
