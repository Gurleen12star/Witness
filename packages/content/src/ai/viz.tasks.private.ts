import { p, pyTask, type Built } from "./kit.js";

/** Server only: the data visualisation tasks. Checks read the matplotlib objects the code returns. */

const m = (n: number) => `ai-viz-${n}`;
const MPL = "import matplotlib\nmatplotlib.use('Agg')\nimport matplotlib.pyplot as plt";

export const vizBuilt: Built[] = [
  pyTask({
    id: "ai-viz-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "Pick the chart",
    statement: [
      p(
        'Write `pick_chart(goal)` mapping `"compare"` → `"bar"`, `"trend"` → `"line"`, `"distribution"` → `"histogram"`, `"relationship"` → `"scatter"` and `"part_of_whole"` → `"stacked_bar"`. Any other goal raises `ValueError`.',
      ),
    ],
    starter: `
def pick_chart(goal):
    pass
`,
    visible: [
      ["Trend is a line", 'expect_equal(pick_chart("trend"), "line")'],
      ["Compare is a bar", 'expect_equal(pick_chart("compare"), "bar")'],
    ],
    hidden: [
      [
        "All five",
        'expect_equal([pick_chart(g) for g in ["distribution", "relationship", "part_of_whole"]], ["histogram", "scatter", "stacked_bar"])',
      ],
      [
        "Unknown goal",
        `
try:
    pick_chart("pie")
except ValueError:
    pass
else:
    check(False, "an unknown goal should raise ValueError")
`,
      ],
    ],
    hints: [
      "A dict maps goals to charts.",
      "Look the goal up in the dict.",
      "Raise ValueError when it's missing.",
    ],
    solution: `
CHARTS = {
    "compare": "bar",
    "trend": "line",
    "distribution": "histogram",
    "relationship": "scatter",
    "part_of_whole": "stacked_bar",
}


def pick_chart(goal):
    if goal not in CHARTS:
        raise ValueError(f"no chart for {goal!r}")
    return CHARTS[goal]
`,
    mistakes: ["Returning None for unknown goals"],
    tags: ["charts"],
  }),
  pyTask({
    id: "ai-viz-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "Sorted horizontal bars",
    statement: [
      p(
        "Write `ranked_bars(labels, values, title)` that draws a horizontal bar chart with the largest value at the top, sets the title, and returns `(fig, ax)`. The x-axis starts at zero.",
      ),
    ],
    starter: `
${MPL}


def ranked_bars(labels, values, title):
    pass
`,
    visible: [
      [
        "Largest at the top",
        "fig, ax = ranked_bars(['a', 'b', 'c'], [2, 9, 5], 'T'); widths = [p.get_width() for p in ax.patches]; ys = [p.get_y() for p in ax.patches]; expect_equal([w for _, w in sorted(zip(ys, widths), reverse=True)], [9, 5, 2])",
      ],
    ],
    hidden: [
      [
        "Has the title",
        "fig, ax = ranked_bars(['a'], [1], 'Sales by city'); expect_equal(ax.get_title(), 'Sales by city')",
      ],
      [
        "Starts at zero",
        "fig, ax = ranked_bars(['a', 'b'], [50, 60], 'T'); expect_close(ax.get_xlim()[0], 0.0)",
      ],
      [
        "Labels follow their values",
        "fig, ax = ranked_bars(['x', 'y'], [1, 3], 'T'); labels = [t.get_text() for t in ax.get_yticklabels()]; ys = list(ax.get_yticks()); expect_equal(labels[ys.index(max(ys))], 'y')",
      ],
    ],
    hints: [
      "Sort the pairs by value, smallest first: barh draws the first bar at the bottom.",
      "ax.barh(labels, values) after sorting.",
      "ax.set_xlim(left=0) and ax.set_title(title).",
    ],
    solution: `
${MPL}


def ranked_bars(labels, values, title):
    pairs = sorted(zip(values, labels))
    fig, ax = plt.subplots()
    ax.barh([label for _, label in pairs], [value for value, _ in pairs])
    ax.set_xlim(left=0)
    ax.set_title(title)
    return fig, ax
`,
    mistakes: ["Sorting descending, which puts the largest bar at the bottom"],
    tags: ["matplotlib", "bar chart"],
  }),
  pyTask({
    id: "ai-viz-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "Small multiples",
    statement: [
      p(
        "Write `small_multiples(series)` for a dict of name → list of numbers. Draw one line plot per name in a single row, sharing the y-axis, each titled with its name in dict order. Return the figure.",
      ),
    ],
    starter: `
${MPL}


def small_multiples(series):
    pass
`,
    visible: [
      [
        "One plot each",
        "fig = small_multiples({'Pune': [1, 2], 'Goa': [3, 1]}); expect_equal([a.get_title() for a in fig.axes], ['Pune', 'Goa'])",
      ],
    ],
    hidden: [
      [
        "Shared y-axis",
        "fig = small_multiples({'a': [1, 100], 'b': [1, 2]}); expect_equal(fig.axes[0].get_ylim(), fig.axes[1].get_ylim())",
      ],
      [
        "One line in each",
        "fig = small_multiples({'a': [1], 'b': [2], 'c': [3]}); expect_equal([len(a.lines) for a in fig.axes], [1, 1, 1])",
      ],
      [
        "A single series works",
        "fig = small_multiples({'only': [1, 2, 3]}); expect_equal(len(fig.axes), 1)",
      ],
    ],
    hints: [
      "plt.subplots(1, n, sharey=True, squeeze=False) always gives a 2-D array of axes.",
      "Loop over zip(axes[0], series.items()).",
      "ax.plot(values) and ax.set_title(name).",
    ],
    solution: `
${MPL}


def small_multiples(series):
    fig, axes = plt.subplots(1, len(series), sharey=True, squeeze=False)
    for ax, (name, values) in zip(axes[0], series.items()):
        ax.plot(values)
        ax.set_title(name)
    return fig
`,
    mistakes: ["With one series, plt.subplots returns a single Axes, not a list"],
    tags: ["matplotlib", "subplots"],
  }),
  pyTask({
    id: "ai-viz-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "A fully labelled line chart",
    statement: [
      p(
        "Write `labelled_line(x, y, title, xlabel, ylabel)` that plots one line with markers, sets the title and both axis labels, and returns `(fig, ax)`.",
      ),
    ],
    starter: `
${MPL}


def labelled_line(x, y, title, xlabel, ylabel):
    pass
`,
    visible: [
      [
        "Labels set",
        "fig, ax = labelled_line([1, 2], [3, 4], 'T', 'X', 'Y'); expect_equal((ax.get_title(), ax.get_xlabel(), ax.get_ylabel()), ('T', 'X', 'Y'))",
      ],
    ],
    hidden: [
      [
        "Plots the data",
        "fig, ax = labelled_line([1, 2, 3], [5, 6, 7], 'T', 'X', 'Y'); expect_close(list(ax.lines[0].get_ydata()), [5, 6, 7])",
      ],
      [
        "Has markers",
        "fig, ax = labelled_line([1], [1], 'T', 'X', 'Y'); check(ax.lines[0].get_marker() not in (None, 'None', ''), 'add markers, for example marker=\"o\"')",
      ],
    ],
    hints: [
      "fig, ax = plt.subplots().",
      "ax.plot(x, y, marker='o').",
      "ax.set_title, ax.set_xlabel, ax.set_ylabel.",
    ],
    solution: `
${MPL}


def labelled_line(x, y, title, xlabel, ylabel):
    fig, ax = plt.subplots()
    ax.plot(x, y, marker="o")
    ax.set_title(title)
    ax.set_xlabel(xlabel)
    ax.set_ylabel(ylabel)
    return fig, ax
`,
    mistakes: ["Using plt.title, which may label a different axes"],
    tags: ["matplotlib"],
  }),
  pyTask({
    id: "ai-viz-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "Lines with a legend",
    statement: [
      p(
        "Write `compare_lines(x, series)` for a dict of name → y values. Plot one line per name, labelled with the name, add a legend, and return `(fig, ax)`.",
      ),
    ],
    starter: `
${MPL}


def compare_lines(x, series):
    pass
`,
    visible: [
      [
        "Legend names",
        "fig, ax = compare_lines([1, 2], {'orders': [1, 2], 'returns': [0, 1]}); expect_equal([t.get_text() for t in ax.get_legend().get_texts()], ['orders', 'returns'])",
      ],
    ],
    hidden: [
      [
        "One line each",
        "fig, ax = compare_lines([1], {'a': [1], 'b': [2], 'c': [3]}); expect_equal(len(ax.lines), 3)",
      ],
      [
        "Right data on each line",
        "fig, ax = compare_lines([0, 1], {'a': [5, 6]}); expect_close(list(ax.lines[0].get_ydata()), [5, 6])",
      ],
    ],
    hints: [
      "Loop over series.items().",
      "ax.plot(x, values, label=name).",
      "ax.legend() at the end.",
    ],
    solution: `
${MPL}


def compare_lines(x, series):
    fig, ax = plt.subplots()
    for name, values in series.items():
        ax.plot(x, values, label=name)
    ax.legend()
    return fig, ax
`,
    mistakes: ["Calling legend() before plotting"],
    tags: ["matplotlib", "legend"],
  }),
  pyTask({
    id: "ai-viz-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "Point out the peak",
    statement: [
      p(
        'Write `mark_peak(x, y)` that plots the line, then annotates the highest point with the text `"peak: <y>"` (the y value as given) pointing at it, and returns `(fig, ax)`. If several points tie, mark the first.',
      ),
    ],
    starter: `
${MPL}


def mark_peak(x, y):
    pass
`,
    visible: [
      [
        "Annotates the peak",
        "fig, ax = mark_peak([1, 2, 3], [4, 9, 2]); expect_equal([t.get_text() for t in ax.texts], ['peak: 9'])",
      ],
    ],
    hidden: [
      [
        "Points at the peak",
        "fig, ax = mark_peak([10, 20, 30], [1, 5, 3]); expect_close(list(ax.texts[0].xy), [20, 5])",
      ],
      [
        "First of a tie",
        "fig, ax = mark_peak([0, 1, 2], [7, 7, 1]); expect_close(list(ax.texts[0].xy), [0, 7])",
      ],
    ],
    hints: [
      "y.index(max(y)) finds the first peak.",
      "ax.annotate(text, xy=(x[i], y[i]), xytext=...) points at it.",
      "Format the text with an f-string.",
    ],
    solution: `
${MPL}


def mark_peak(x, y):
    fig, ax = plt.subplots()
    ax.plot(x, y)
    i = list(y).index(max(y))
    ax.annotate(f"peak: {y[i]}", xy=(x[i], y[i]), xytext=(5, 10), textcoords="offset points",
                arrowprops={"arrowstyle": "->"})
    return fig, ax
`,
    mistakes: ["Using argmax on a reversed list, which picks the last tie"],
    tags: ["matplotlib", "annotation"],
  }),
  pyTask({
    id: "ai-viz-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "A histogram with chosen bins",
    statement: [
      p(
        "Write `histogram(values, bins, title)` drawing a histogram with exactly `bins` bars, titled, and returning `(fig, ax)`.",
      ),
    ],
    starter: `
${MPL}


def histogram(values, bins, title):
    pass
`,
    visible: [
      [
        "Ten bins",
        "fig, ax = histogram(list(range(100)), 10, 'T'); expect_equal(len(ax.patches), 10)",
      ],
    ],
    hidden: [
      [
        "Counts add up",
        "fig, ax = histogram([1, 1, 2, 3, 3, 3], 3, 'T'); expect_equal(sum(p.get_height() for p in ax.patches), 6)",
      ],
      [
        "Title",
        "fig, ax = histogram([1, 2], 2, 'Delivery minutes'); expect_equal(ax.get_title(), 'Delivery minutes')",
      ],
    ],
    hints: ["ax.hist(values, bins=bins).", "Each bar is a patch.", "Set the title on ax."],
    solution: `
${MPL}


def histogram(values, bins, title):
    fig, ax = plt.subplots()
    ax.hist(values, bins=bins)
    ax.set_title(title)
    return fig, ax
`,
    mistakes: ["Passing bins positionally to plt.hist after creating another axes"],
    tags: ["histogram"],
  }),
  pyTask({
    id: "ai-viz-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "Box plots by group",
    statement: [
      p(
        "Write `box_by_group(groups)` for a dict of group name → values. Draw one box per group, in dict order, with the group names as tick labels, and return `(fig, ax)`.",
      ),
    ],
    starter: `
${MPL}


def box_by_group(groups):
    pass
`,
    visible: [
      [
        "Named boxes",
        "fig, ax = box_by_group({'Pune': [1, 2, 3], 'Goa': [4, 5, 9]}); expect_equal([t.get_text() for t in ax.get_xticklabels()], ['Pune', 'Goa'])",
      ],
    ],
    hidden: [
      [
        "One box per group",
        "fig, ax = box_by_group({'a': [1, 2, 9], 'b': [5, 6, 7]}); expect_equal(len([l for l in ax.lines if len(l.get_xdata()) == 5]), 2)",
      ],
      [
        "Three groups",
        "fig, ax = box_by_group({'a': [1], 'b': [2], 'c': [3]}); expect_equal(len(ax.get_xticklabels()), 3)",
      ],
    ],
    hints: [
      "ax.boxplot takes a list of lists.",
      "list(groups.values()) and list(groups.keys()).",
      "Set the tick labels with ax.set_xticks and ax.set_xticklabels, or the labels argument.",
    ],
    solution: `
${MPL}


def box_by_group(groups):
    fig, ax = plt.subplots()
    names = list(groups.keys())
    ax.boxplot([list(v) for v in groups.values()])
    ax.set_xticks(range(1, len(names) + 1))
    ax.set_xticklabels(names)
    return fig, ax
`,
    mistakes: ["Tick labels in a different order from the boxes"],
    tags: ["box plot"],
  }),
  pyTask({
    id: "ai-viz-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "Scatter with a fitted line",
    statement: [
      p(
        "Write `scatter_fit(x, y)` that draws a scatter plot, fits a least squares line, draws it across the range of x, and returns `(slope, intercept, ax)`.",
      ),
    ],
    starter: `
${MPL}
import numpy as np


def scatter_fit(x, y):
    pass
`,
    visible: [
      [
        "Exact line",
        "slope, intercept, ax = scatter_fit([0, 1, 2], [1, 3, 5]); expect_close([slope, intercept], [2.0, 1.0])",
      ],
    ],
    hidden: [
      [
        "One scatter and one line",
        "s, i, ax = scatter_fit([0, 1, 2, 3], [0, 1, 1, 3]); expect_equal((len(ax.collections), len(ax.lines)), (1, 1))",
      ],
      [
        "Line spans the data",
        "s, i, ax = scatter_fit([2, 5, 9], [1, 2, 3]); xs = list(ax.lines[0].get_xdata()); expect_close([min(xs), max(xs)], [2, 9])",
      ],
      [
        "Noisy data",
        "s, i, ax = scatter_fit([0, 1, 2, 3], [0, 1, 1, 3]); expect_close([s, i], [0.9, -0.1])",
      ],
    ],
    hints: [
      "np.polyfit(x, y, 1) returns slope then intercept.",
      "ax.scatter(x, y) draws the points.",
      "Plot the line at min(x) and max(x).",
    ],
    solution: `
${MPL}
import numpy as np


def scatter_fit(x, y):
    slope, intercept = np.polyfit(x, y, 1)
    fig, ax = plt.subplots()
    ax.scatter(x, y)
    xs = np.array([min(x), max(x)])
    ax.plot(xs, slope * xs + intercept)
    return float(slope), float(intercept), ax
`,
    mistakes: ["Swapping slope and intercept from polyfit"],
    tags: ["scatter", "regression"],
  }),
];
