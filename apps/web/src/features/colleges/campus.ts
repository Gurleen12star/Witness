/**
 * The college mockup's content: one lab, seen by the faculty who sets it up, the student who
 * practises it, and the class insights that come back. All names and numbers are examples.
 */

export type HelpLevel = "off" | "hints" | "full";

/** What the faculty can choose, and what the student then sees beside their code. */
export const helpLevels: readonly {
  id: HelpLevel;
  label: string;
  student: { title: string; body: string };
}[] = [
  {
    id: "off",
    label: "Off",
    student: {
      title: "No AI help in this lab",
      body: "Your teacher wants this one solo. Run it, read what happened, and try again.",
    },
  },
  {
    id: "hints",
    label: "Hints",
    student: {
      title: "Hint",
      body: "Once curr moves on, what should it point back to?",
    },
  },
  {
    id: "full",
    label: "Full help",
    student: {
      title: "Ghost writing on",
      body: "Witness suggests the line in grey. Press Tab, then explain it in your own words.",
    },
  },
];

/** The lab exercise, line by line. The missing line is the one the student writes. */
export const exercise = {
  file: "reverse.py",
  lines: [
    "def reverse(head):",
    "    prev, curr = None, head",
    "    while curr:",
    "        nxt = curr.next",
    "        curr.next = prev",
    "        prev, curr = curr, nxt",
    "    return prev",
  ],
  /** Index of the line the student writes. */
  missing: 4,
} as const;

/** How far the class has got with the lab this week. */
export const progress = { started: 41, finished: 27, students: 48 } as const;

/** Patterns from a class's runs: how many students tripped on each, never who. */
export const insights = {
  course: "CSE, 2nd year",
  students: 48,
  patterns: [
    { name: "Lost the rest of the list", count: 14 },
    { name: "Forgot to move prev", count: 9 },
    { name: "Loop never ends", count: 5 },
  ],
  placement: { track: "DSA rounds", ready: 31 },
} as const;

/** What travels along each connection in the loop the three cards make. */
export const flows = {
  practice: "Lab manual becomes practice",
  patterns: "Runs become patterns",
  teaching: "Teachers adjust the lab",
} as const;
