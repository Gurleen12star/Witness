import type { DeskTrackId, LabId } from "@witness/shared";
import { lazy, type ComponentType, type LazyExoticComponent } from "react";

/** The studios: larger pages where the student brings the data. Each is its own download. */
export type StudioId =
  | "regression"
  | "descent"
  | "classify"
  | "network"
  | "clusters"
  | "pca"
  | "filters"
  | "flowcharts"
  | "linux"
  | "os"
  | "netlab";

export type Studio = {
  id: StudioId;
  title: string;
  /** One line for the card. */
  hook: string;
  /** What to do first, on the studio's own page. */
  first: string;
  /** Three things worth trying. */
  dares: string[];
  /** The module that teaches it, with theory, code and a check. */
  module?: LabId;
  /** The tracks that show it: AI and data when nothing is said. */
  tracks?: readonly DeskTrackId[];
  /** Its picture, when it isn't named after the studio. */
  cover?: string;
  view: LazyExoticComponent<ComponentType>;
};

export const STUDIOS: Studio[] = [
  {
    id: "regression",
    title: "Draw the Points, Get the Line",
    hook: "Place points anywhere. The best line, residuals, MSE and coefficients follow your hand.",
    first: "Click the board to put a point down, and drag any point to move it.",
    dares: [
      "Drag one point far away from the rest. How much does the whole line move for it?",
      "Tick “Draw my own line instead” and try to reach the lowest error by hand.",
      "Choose the curve, then allow 2 bends, then 9. Which one would you trust with a new point?",
    ],
    module: "linear-fit",
    view: lazy(() => import("./RegressionStudio").then((m) => ({ default: m.RegressionStudio }))),
  },
  {
    id: "descent",
    title: "Gradient Descent in 3D",
    hook: "Turn a coloured landscape with your hand and drop a ball anywhere on it.",
    first: "Click the map to drop the ball, then press Play. Drag the landscape to turn it.",
    dares: [
      "Find a place where the ball stops in the shallow dip and misses the deep one.",
      "Raise the learning rate until the ball flies off. What was the last value that worked?",
      "In the long valley, compare plain gradient descent with momentum.",
    ],
    module: "descent-3d",
    view: lazy(() => import("./DescentStudio").then((m) => ({ default: m.DescentStudio }))),
  },
  {
    id: "classify",
    title: "Four Models, One Board",
    hook: "Put down two colours of points and see how each model divides the board.",
    first: "Add blue and orange points, then switch between the models.",
    dares: [
      "Draw a ring that logistic regression can't separate, then let its edge bend.",
      "Set k to 1, add one orange point inside the blue ones, and look at what happens around it.",
      "Grow the tree to 8 questions deep. Which boxes are only there for one point?",
    ],
    module: "knn",
    view: lazy(() => import("./ClassifyStudio").then((m) => ({ default: m.ClassifyStudio }))),
  },
  {
    id: "network",
    title: "Train a Neural Network",
    hook: "A real network learns your points while you watch, with a picture of every neuron.",
    first: "Press Train, and watch the colours bend around your points.",
    dares: [
      "Solve the ring with as few neurons as you can.",
      "Move points while it trains. How long does it need to change its mind?",
      "Put the learning rate at the top. What does the loss do?",
    ],
    module: "forward-pass",
    view: lazy(() => import("./NetworkStudio").then((m) => ({ default: m.NetworkStudio }))),
  },
  {
    id: "clusters",
    title: "Find the Groups",
    hook: "Watch centres chase their points, then try the shapes that fool them.",
    first: "Press Play to see each step of k-means, or place your own points.",
    dares: [
      "Start from other centres a few times. Does it always end the same way?",
      "Use the bars to pick k for one round cloud. Is there a right answer?",
      "Give k-means the ring, then switch to DBSCAN.",
    ],
    module: "kmeans",
    view: lazy(() => import("./ClusterStudio").then((m) => ({ default: m.ClusterStudio }))),
  },
  {
    id: "pca",
    title: "PCA in 3D",
    hook: "Turn a cloud of people measured three ways, then press it flat and see what's lost.",
    first: "Drag the cloud to turn it. The orange line is the direction it varies most.",
    dares: [
      "Press it flat onto two directions. How much variation is left?",
      "Make the three measures move together less. When does one component stop being enough?",
      "Turn the cloud until it looks like a thin line. Which direction are you looking along?",
    ],
    module: "pca",
    view: lazy(() => import("./PcaStudio").then((m) => ({ default: m.PcaStudio }))),
  },
  {
    id: "filters",
    title: "See Like a CNN",
    hook: "Draw a picture, slide a filter over it, and see which edges light up.",
    first: "Draw on the first picture. The second shows what the filter found in it.",
    dares: [
      "Draw one upright line and one level line. Which filter sees only one of them?",
      "Change a number in the filter and watch the whole map change.",
      "Turn ReLU off. What were the blue places?",
    ],
    module: "convolution",
    view: lazy(() => import("./FilterStudio").then((m) => ({ default: m.FilterStudio }))),
  },
  {
    id: "flowcharts",
    title: "Algorithms as Flowcharts",
    hook: "Nine algorithms you can run box by box, from k-means to RAG and agents.",
    first: "Choose an algorithm and press Play, or click any box to jump there.",
    dares: [
      "Find the loop in each one. What makes it stop?",
      "Follow gradient descent and check one update with a calculator.",
      "In the agent, which question keeps a person in charge?",
    ],
    view: lazy(() => import("./FlowStudio").then((m) => ({ default: m.FlowStudio }))),
  },
  {
    id: "linux",
    title: "Linux Lab",
    hook: "A real shell in the page: files, rights, pipes, processes and scripts, in nine guided labs.",
    first:
      "Follow the steps on the left, or type whatever you like. Every line is explained as it runs.",
    dares: [
      "Which address made the most errors in access.log? One line is enough.",
      "Make a file that you can write but not read. Can you still delete it?",
      "Write a script that prints a times table for the number you give it.",
    ],
    tracks: ["fundamentals"],
    cover: "lab-linux",
    view: lazy(() => import("./LinuxStudio").then((m) => ({ default: m.LinuxStudio }))),
  },
  {
    id: "os",
    title: "Operating Systems Lab",
    hook: "Scheduling, pages, semaphores, deadlock and disks, step by step with the numbers from your exam paper.",
    first: "Choose a topic, put in your numbers, and walk through it. It stops to ask you why.",
    dares: [
      "Find three jobs for which round robin is worse than first come, first served.",
      "Show Belady's anomaly with a page order of your own.",
      "Change one number so that the banker says “unsafe”.",
    ],
    tracks: ["fundamentals"],
    cover: "lab-os",
    view: lazy(() => import("./OsStudio").then((m) => ({ default: m.OsStudio }))),
  },
  {
    id: "netlab",
    title: "Network Lab",
    hook: "Build networks with switches, routers and servers, and watch every packet travel.",
    first:
      "Twelve guided labs, from two computers to a network with four faults. Or build your own.",
    dares: [
      "Join three offices with three routers, using six static routes.",
      "Build one switch with four VLANs and a router that joins only two of them.",
      "Let a laptop get its address by DHCP, look up a name and open a page, all in your own network.",
    ],
    tracks: ["fundamentals"],
    cover: "lab-net",
    view: lazy(() => import("./NetLabStudio").then((m) => ({ default: m.NetLabStudio }))),
  },
];

export const studiosFor = (track: DeskTrackId) =>
  STUDIOS.filter((studio) => (studio.tracks ?? ["ai_ml", "data_science"]).includes(track));
export const coverOf = (studio: Studio) => studio.cover ?? `studio-${studio.id}`;
export const studioById = (id: string | undefined) => STUDIOS.find((studio) => studio.id === id);
/** The studio that goes with a lab module, when there is one. */
export const studioFor = (lab: LabId) => STUDIOS.find((studio) => studio.module === lab);
