/**
 * Layout of the "works where you already code" diagram, in a 1000 × 540 drawing space. Pure
 * data: where each tool sits, and the path from it to Witness, drawn with rounded corners.
 */

export type NodeId = "vscode" | "jupyter" | "terminal" | "ai" | "labs" | "github" | "proof";
export type Group = "code" | "ai" | "labs" | "ship";
export type Icon = "editor" | "notebook" | "terminal" | "spark" | "cap" | "branch" | "page";

export type DiagramNode = {
  id: NodeId;
  label: string;
  sub: string;
  x: number;
  y: number;
  width: number;
  group: Group;
  icon: Icon;
  /**
   * The connection, drawn in the direction work flows: from a tool into Witness, or from Witness
   * out to where work goes. Pulses travel along it from start to end.
   */
  edge: string;
};

export const VIEW = { width: 1000, height: 540 } as const;
export const CENTRE = { x: 500, y: 270, width: 180, height: 72 } as const;
export const NODE_HEIGHT = 56;

export const nodes: readonly DiagramNode[] = [
  {
    id: "vscode",
    label: "VS Code",
    sub: "Extension",
    x: 165,
    y: 170,
    width: 200,
    group: "code",
    icon: "editor",
    edge: "M265 170 H340 Q360 170 360 190 V250 Q360 270 380 270 H410",
  },
  {
    id: "jupyter",
    label: "Jupyter",
    sub: "Notebooks and Colab",
    x: 165,
    y: 270,
    width: 200,
    group: "code",
    icon: "notebook",
    edge: "M265 270 H410",
  },
  {
    id: "terminal",
    label: "Terminal",
    sub: "Any language",
    x: 165,
    y: 370,
    width: 200,
    group: "code",
    icon: "terminal",
    edge: "M265 370 H340 Q360 370 360 350 V290 Q360 270 380 270 H410",
  },
  {
    id: "ai",
    label: "Your AI assistant",
    sub: "Copilot, ChatGPT, Claude",
    x: 500,
    y: 78,
    width: 270,
    group: "ai",
    icon: "spark",
    edge: "M500 106 V234",
  },
  {
    id: "labs",
    label: "College labs",
    sub: "Lab manuals and practicals",
    x: 500,
    y: 462,
    width: 270,
    group: "labs",
    icon: "cap",
    edge: "M500 434 V306",
  },
  {
    id: "github",
    label: "GitHub",
    sub: "Repos and pull requests",
    x: 835,
    y: 200,
    width: 220,
    group: "ship",
    icon: "branch",
    edge: "M590 270 H640 Q660 270 660 250 V220 Q660 200 680 200 H725",
  },
  {
    id: "proof",
    label: "Proof page",
    sub: "How it was built",
    x: 835,
    y: 340,
    width: 220,
    group: "ship",
    icon: "page",
    edge: "M590 270 H640 Q660 270 660 290 V320 Q660 340 680 340 H725",
  },
];

/** Small icons drawn in a 24 × 24 box, as stroked paths. */
export const ICONS: Record<Icon, string> = {
  editor: "M8 7 3 12l5 5M16 7l5 5-5 5M14 4l-4 16",
  notebook: "M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM6 3v18M10 8h5M10 12h5",
  terminal: "M4 5h16v14H4zM7 10l3 2-3 2M12 15h5",
  spark: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z",
  cap: "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5",
  branch:
    "M7 4v10M7 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM17 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM17 10c0 4-10 2-10 6",
  page: "M6 3h8l4 4v14H6zM14 3v4h4M9 13l2 2 4-4",
};
