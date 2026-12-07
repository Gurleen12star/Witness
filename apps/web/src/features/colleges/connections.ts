/** A box measured inside the mockup, in pixels from its top left. */
export type Box = { left: number; top: number; width: number; height: number };

export type Connection = { d: string; label: { x: number; y: number } };

const right = (box: Box) => box.left + box.width;
const bottom = (box: Box) => box.top + box.height;
const centreX = (box: Box) => box.left + box.width / 2;
const centreY = (box: Box) => box.top + box.height / 2;

/** The point halfway along a cubic curve. */
function middle(points: readonly [number, number][]): { x: number; y: number } {
  const [p0, p1, p2, p3] = points as [
    [number, number],
    [number, number],
    [number, number],
    [number, number],
  ];
  const at = (i: 0 | 1) => 0.125 * p0[i] + 0.375 * p1[i] + 0.375 * p2[i] + 0.125 * p3[i];
  return { x: at(0), y: at(1) };
}

function curve(points: readonly [number, number][]): Connection {
  const [p0, p1, p2, p3] = points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`);
  return { d: `M${p0} C${p1}, ${p2}, ${p3}`, label: middle(points) };
}

/**
 * The loop between the cards, drawn from where they actually are: faculty to student through
 * Witness, student down to the class insights, and the insights back up to the faculty.
 */
export function connect({
  faculty,
  hub,
  student,
  insights,
}: Record<"faculty" | "hub" | "student" | "insights", Box>): Record<
  "practice" | "patterns" | "teaching",
  Connection
> {
  const lineY = centreY(hub);
  const insightsY = centreY(insights);
  const studentX = centreX(student);
  const facultyX = centreX(faculty);
  return {
    practice: {
      d: `M${right(faculty).toFixed(1)} ${lineY.toFixed(1)} H${student.left.toFixed(1)}`,
      label: { x: centreX(hub), y: hub.top - 18 },
    },
    patterns: curve([
      [studentX, bottom(student)],
      [studentX, insightsY],
      [studentX, insightsY],
      [right(insights), insightsY],
    ]),
    teaching: curve([
      [insights.left, insightsY],
      [facultyX, insightsY],
      [facultyX, insightsY],
      [facultyX, bottom(faculty)],
    ]),
  };
}
