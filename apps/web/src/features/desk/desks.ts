import { LAB_CARDS, LAB_SHELVES, type LabShelfId } from "@witness/content";
import type { DeskTrackId } from "@witness/shared";
import type { DeskTab } from "./model";

/** What makes one track's desk different from another's: its tabs and its words. */
export type Desk = {
  /** Tabs left out: a track without repo rounds or visualizations doesn't show an empty one. */
  without: readonly DeskTab[];
  /** The shelves of visualizations that fit; all of them when it isn't said. */
  shelves?: readonly LabShelfId[];
  /** What its Visualization tab is called, when it holds labs instead. */
  labs?: { name: string; lead: string };
  /** The line under the track's name in the switch. */
  line: string;
  learn: { title: string; lead: string };
  practice: string;
  hiring: { title: string; lead: string; example: string };
};

export const DESKS: Record<DeskTrackId, Desk> = {
  ai_ml: {
    without: [],
    line: "Machine learning, deep learning, LLMs and agents",
    learn: {
      title: "Learn AI and Machine Learning",
      lead: "From your first day to research papers. Open a course to see its modules: lessons to read, labs in the code editor, a quiz, and three tasks.",
    },
    practice:
      "Each set has problems to solve in real Python, graded on hidden tests, and questions on the ideas behind them.",
    hiring: {
      title: "Hiring journeys",
      lead: "Pick a company and go through its process for an AI or data role: the skills it wants, a timed assessment, a repo round, interviews with Witty, and your project questioned in depth.",
      example: "Google, ML engineer",
    },
  },
  data_science: {
    without: ["simulation"],
    shelves: ["maths", "learning", "classic"],
    line: "Excel, SQL, Power BI, Python and prediction",
    learn: {
      title: "Learn Data Science and Analytics",
      lead: "From your first formula to a forecast. Every module has lessons to read, a lab in a real sheet, query or notebook, a quiz, and three tasks.",
    },
    practice:
      "Solve in the tool the job uses: a sheet, SQL, DAX or Python. Practise at your own pace, or take any set as a timed test.",
    hiring: {
      title: "Hiring journeys",
      lead: "Pick a company and go through its process for a data role: the online assessment, SQL and case rounds, interviews with Witty, and the talk with HR.",
      example: "Flipkart, data analyst",
    },
  },
  fundamentals: {
    without: ["simulation"],
    shelves: [],
    labs: {
      name: "Labs",
      lead: "Do it, don't only read it. A Linux machine, a network to build, the algorithms of an operating system, and a whiteboard for systems, each with guided steps.",
    },
    line: "OS, OOP, networks, databases and system design",
    learn: {
      title: "Learn the Fundamentals",
      lead: "The five subjects behind every software interview. Lessons to read, labs in a Linux terminal, a network and a database, a quiz, and three tasks in each module.",
    },
    practice:
      "Questions for theory, terminals and queries for practice, and a whiteboard for system design. Practise, or take it as a timed test.",
    hiring: {
      title: "Hiring by role",
      lead: "Interviews change with the role, not only with the company. Pick the level you're aiming for and go through its rounds at the depth asked there.",
      example: "SDE 1, system design",
    },
  },
  dsa: {
    without: ["simulation"],
    shelves: [],
    labs: {
      name: "Visualization",
      lead: "Move the picture and watch the algorithm answer: search, pointers, hashing, stacks and recursion, each beside its code.",
    },
    line: "Every structure and pattern coding rounds ask",
    learn: {
      title: "Learn Data Structures and Algorithms",
      lead: "One structure at a time, from counting steps to dynamic programming. Lessons with pictures, a lab, a quiz, and three problems in each module.",
    },
    practice:
      "Solve in Python, Java, C++ or JavaScript. Pick a sheet for your role or your company, or work through one structure at a time.",
    hiring: {
      title: "Hiring journeys",
      lead: "Pick a company and go through its software engineer process: the online assessment, coding rounds, design, and the talk with the hiring manager.",
      example: "Amazon, SDE 1",
    },
  },
  hft: {
    without: ["simulation"],
    shelves: [],
    labs: {
      name: "Visualization",
      lead: "An order book to walk through, options to price and bets to weigh. Move the numbers and see what happens to the money.",
    },
    line: "Markets, probability, C++ and low latency",
    learn: {
      title: "Learn High-Frequency Trading",
      lead: "Two roads, one desk: probability and research for traders, C++ and low latency for engineers. Every module has lessons, a lab, a quiz, and three tasks.",
    },
    practice:
      "Speed maths, probability, market games, quant research and C++. Practise at your own pace, or against the clock as the firms do.",
    hiring: {
      title: "Hiring journeys",
      lead: "Pick a trading firm and go through its process for a trader, researcher or engineer: the maths test, probability, C++, a design round, and the final talk.",
      example: "Tower Research, C++ developer",
    },
  },
};

/** The visualizations of a track, in the order of their shelves, and the shelves themselves. */
export const shelvesFor = (track: DeskTrackId) => {
  const fit = DESKS[track].shelves;
  return LAB_SHELVES.filter((shelf) => !fit || fit.includes(shelf.id));
};
export const labsFor = (track: DeskTrackId) => {
  const fit = DESKS[track].shelves;
  return LAB_CARDS.filter((card) => !fit || fit.includes(card.shelf));
};
