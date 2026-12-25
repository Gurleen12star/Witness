/**
 * The tracks map: you, then Witness, then the six tracks it connects you to, and the languages
 * each track uses. Positions are in a 1000 × 640 drawing space so the curves and the cards line
 * up at every width. Pure data and helpers, no DOM.
 */

export type TrackId = "web" | "ai-ml" | "data" | "dsa" | "fundamentals" | "hft";
export type LanguageId =
  "html-css" | "javascript" | "typescript" | "python" | "sql" | "java" | "go" | "cpp" | "shell";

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

export const VIEW = { width: 1000, height: 640 } as const;
export const YOU = { x: 500, y: 62 } as const;
export const HUB = { x: 500, y: 330 } as const;

export const languages: readonly { id: LanguageId; name: string }[] = [
  { id: "python", name: "Python" },
  { id: "javascript", name: "JavaScript" },
  { id: "html-css", name: "HTML and CSS" },
  { id: "typescript", name: "TypeScript" },
  { id: "sql", name: "SQL" },
  { id: "java", name: "Java" },
  { id: "cpp", name: "C++" },
  { id: "go", name: "Go" },
  { id: "shell", name: "Linux shell" },
];

export const tracks: readonly MapTrack[] = [
  {
    id: "web",
    name: "Web development",
    about: "Websites and apps people use every day",
    topics: ["HTML and CSS", "React", "Node.js", "Databases"],
    languages: ["html-css", "javascript", "typescript", "sql", "java", "go"],
    x: 150,
    y: 140,
  },
  {
    id: "ai-ml",
    name: "AI/ML",
    about: "Models, chatbots and GenAI apps",
    topics: ["NumPy", "Deep learning", "RAG", "Agents"],
    languages: ["python", "sql"],
    x: 850,
    y: 140,
  },
  {
    id: "dsa",
    name: "DSA",
    about: "The problems every coding round asks",
    topics: ["Arrays", "Trees", "Graphs", "DP"],
    languages: ["python", "java", "cpp", "javascript"],
    x: 850,
    y: 330,
  },
  {
    id: "hft",
    name: "HFT and low-level",
    about: "Markets, probability and fast code",
    topics: ["Probability", "Options", "C++", "Latency"],
    languages: ["cpp", "python"],
    x: 850,
    y: 520,
  },
  {
    id: "fundamentals",
    name: "Fundamentals",
    about: "The subjects behind every interview",
    topics: ["OS", "OOP", "Networks", "DBMS", "System design"],
    languages: ["shell", "sql", "java"],
    x: 150,
    y: 520,
  },
  {
    id: "data",
    name: "Data analyst",
    about: "Answers hidden in data",
    topics: ["Excel", "SQL", "Power BI", "Python"],
    languages: ["sql", "python"],
    x: 150,
    y: 330,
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
