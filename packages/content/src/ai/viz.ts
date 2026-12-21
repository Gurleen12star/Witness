import { cell, lesson, list, p, quiz, steps, tip, warn } from "./kit.js";
import { OUTLINES, type Outline } from "./outlines.js";

/** Data visualisation, Foundation: choosing the chart, building it with matplotlib, and reading
 * distributions and relationships. Every chart a cell draws shows under it. */

export const vizLessons = [
  lesson("ai-viz-1-l1", "One question, one chart", 12, [
    p("**Goal:** pick a chart from the question you're answering, not from habit."),
    list([
      "**Compare** categories: a bar chart, sorted, starting at zero.",
      "**Trend** over time: a line chart; time runs left to right.",
      "**Distribution** of one variable: a histogram or a box plot.",
      "**Relationship** between two numbers: a scatter plot.",
      "**Part of a whole**: a stacked bar; avoid pies with more than three slices.",
    ]),
    quiz(
      "ai-viz-1-l1-q1",
      "Monthly active users for two years: which chart?",
      ["Line", "Pie", "Histogram"],
      0,
      "A trend over time is a line: the eye reads slope as change.",
    ),
  ]),
  lesson("ai-viz-1-l2", "Charts that don't mislead", 12, [
    p("**Goal:** spot and avoid the three most common distortions."),
    steps(
      ["Truncated axes", "A bar chart's axis must start at zero, or small gaps look huge."],
      ["Unsorted bars", "Sort categories by value unless they have a natural order, like months."],
      ["Too many colours", "Colour one thing you want noticed; keep the rest grey."],
    ),
    cell(
      `
import matplotlib.pyplot as plt

cities = ["Pune", "Delhi", "Chennai", "Jaipur"]
sales = [3450, 3165, 150, 0]
fig, (a, b) = plt.subplots(1, 2, figsize=(8, 3))
a.bar(cities, sales); a.set_ylim(3000, 3500); a.set_title("Misleading")
b.bar(cities, sales); b.set_title("Honest")
plt.tight_layout()
`,
      "Sort the bars smallest to largest. Does it read faster?",
    ),
  ]),
  lesson("ai-viz-2-l1", "Figures and axes", 13, [
    p("**Goal:** know the two objects behind every matplotlib chart."),
    p(
      "A **Figure** is the canvas; an **Axes** is one plot on it, with its own title, labels and ticks. `fig, ax = plt.subplots()` gives you both. Call methods on `ax`, and your code stays clear when there are many plots.",
    ),
    cell(
      `
import matplotlib.pyplot as plt

months = ["Jan", "Feb", "Mar", "Apr"]
fig, ax = plt.subplots(figsize=(5, 3))
ax.plot(months, [120, 180, 150, 240], marker="o", label="Orders")
ax.set_title("Orders by month")
ax.set_xlabel("Month")
ax.set_ylabel("Orders")
ax.legend()
`,
      "Add a second line for returns, [10, 14, 9, 20], and see the legend update.",
    ),
    tip(
      "Every chart you hand in needs a title and labelled axes with units. Graders and managers both check.",
    ),
  ]),
  lesson("ai-viz-2-l2", "Annotations and small multiples", 13, [
    p("**Goal:** point at what matters, and compare many series without a spaghetti chart."),
    p(
      "`ax.annotate(text, xy=point)` labels one point. When five lines overlap, draw five small plots sharing an axis instead: **small multiples**.",
    ),
    cell(
      `
import matplotlib.pyplot as plt

data = {"Pune": [3, 5, 4, 6], "Delhi": [6, 5, 7, 8], "Goa": [1, 2, 6, 2]}
fig, axes = plt.subplots(1, 3, figsize=(8, 2.5), sharey=True)
for ax, (city, values) in zip(axes, data.items()):
    ax.plot(values)
    ax.set_title(city)
`,
      "Annotate Goa's spike with ax.annotate('festival', xy=(2, 6)).",
    ),
  ]),
  lesson("ai-viz-3-l1", "Seeing a distribution", 13, [
    p("**Goal:** read shape, centre, spread and outliers from a histogram and a box plot."),
    cell(
      `
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(0)
delivery = np.concatenate([rng.normal(30, 6, 500), rng.normal(70, 5, 40)])
fig, (a, b) = plt.subplots(1, 2, figsize=(8, 3))
a.hist(delivery, bins=30); a.set_title("Delivery minutes")
b.boxplot(delivery, vert=False); b.set_title("Same data")
`,
      "Change bins to 5. Which feature of the data disappears?",
    ),
    warn("A mean of 33 minutes hides the late cluster near 70. Always look before you summarise."),
  ]),
  lesson("ai-viz-3-l2", "Relationships and trend lines", 13, [
    p("**Goal:** plot two variables against each other and draw an honest trend line."),
    p(
      "A scatter plot shows each row as a point. A fitted line summarises the trend, but correlation is not causation: a third variable may drive both.",
    ),
    cell(
      `
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)
hours = rng.uniform(0, 10, 60)
score = 40 + 5 * hours + rng.normal(0, 6, 60)
slope, intercept = np.polyfit(hours, score, 1)
fig, ax = plt.subplots(figsize=(5, 3))
ax.scatter(hours, score, alpha=0.7)
xs = np.array([0, 10])
ax.plot(xs, slope * xs + intercept, color="C1")
ax.set_xlabel("Hours studied"); ax.set_ylabel("Score")
print(round(slope, 2), round(intercept, 1))
`,
      "Add an outlier at (9, 10). How far does the line move?",
    ),
  ]),
];

export const VIZ_OUTLINE: Outline = {
  foundation: [
    [
      "Choosing the right chart",
      "Comparison, trend, distribution or relationship: one chart each.",
      ["ai-viz-1-l1", "ai-viz-1-l2"],
    ],
    [
      "Matplotlib from the ground up",
      "Figures, axes, labels and the anatomy of a clear chart.",
      ["ai-viz-2-l1", "ai-viz-2-l2"],
    ],
    [
      "Distributions and relationships",
      "Histograms, box plots and scatter plots that reveal structure.",
      ["ai-viz-3-l1", "ai-viz-3-l2"],
    ],
  ],
  intermediate: OUTLINES.data_viz.intermediate,
  advanced: OUTLINES.data_viz.advanced,
};
