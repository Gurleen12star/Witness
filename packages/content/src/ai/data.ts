import { cell, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import type { Outline } from "./outlines.js";

/**
 * Data analysis with NumPy and pandas, Foundation: arrays, DataFrames, and loading and
 * inspecting real data. Every example is a dataset an Indian student would recognise.
 */

export const dataLessons = [
  lesson("ai-da-1-l1", "NumPy arrays: shape is everything", 15, [
    p(
      "**Goal:** create arrays, read their shape, and pick out rows, columns and conditions without a loop.",
    ),
    p(
      "A NumPy array is a grid of numbers of one type. Its **shape** says how many along each axis: a table of 1,000 students with 4 marks each has shape (1000, 4). Axis 0 runs down the rows, axis 1 across the columns. Almost every bug in data code is a shape you didn't expect, so print shapes early and often.",
    ),
    py(`
import numpy as np

marks = np.array([[82, 74, 91, 65],
                  [45, 58, 62, 70],
                  [91, 88, 95, 84]])
print(marks.shape)          # (3, 4): 3 students, 4 subjects
print(marks[0])             # the first student's row
print(marks[:, 2])          # the third subject's column
print(marks.mean(axis=0))   # the average of each subject (down the rows)
print(marks.mean(axis=1))   # the average of each student (across)
`),
    p(
      "A comparison gives an array of True and False, a **mask**, and indexing with a mask keeps only the True rows. This replaces most `if` statements inside loops.",
    ),
    cell(
      `
import numpy as np

marks = np.array([[82, 74, 91, 65], [45, 58, 62, 70], [91, 88, 95, 84]])
averages = marks.mean(axis=1)
toppers = marks[averages > 80]
print("averages:", averages.round(1))
print("rows with an average over 80:\\n", toppers)
`,
      "Change the threshold to 60. How many rows come back?",
    ),
    tip(
      "`axis=0` collapses the rows (one answer per column); `axis=1` collapses the columns (one answer per row). Say it aloud until it's automatic.",
    ),
  ]),
  lesson("ai-da-1-l2", "Broadcasting: arithmetic between different shapes", 14, [
    p(
      "**Goal:** combine arrays of different shapes without loops, and predict the shape of the result.",
    ),
    p(
      "Subtract each column's mean from every row: the means have shape (4,), the table (3, 4). NumPy **broadcasts**: it lines the shapes up from the right, and stretches any axis of size 1 (or a missing one) to match. No copies are made, so it's fast.",
    ),
    steps(
      ["Line up from the right", "(3, 4) and (4,) become (3, 4) and (1, 4)."],
      ["Stretch the 1s", "The (1, 4) row repeats down all 3 rows."],
      [
        "Check every axis",
        "Each pair must be equal, or one of them must be 1. Otherwise NumPy refuses.",
      ],
    ),
    py(`
import numpy as np

X = np.array([[1.0, 200.0], [2.0, 400.0], [3.0, 600.0]])
centred = X - X.mean(axis=0)              # (3, 2) minus (2,)
scaled = centred / X.std(axis=0)          # every column now has mean 0, std 1
print(scaled.round(3))

points = np.array([[0.0, 0.0], [3.0, 4.0]])
diff = points[:, None, :] - points[None, :, :]   # (2, 1, 2) minus (1, 2, 2) -> (2, 2, 2)
print(np.sqrt((diff ** 2).sum(axis=2)))          # every pairwise distance
`),
    quiz(
      "ai-da-1-l2-q1",
      "What shape does (100, 1) minus (1, 5) broadcast to?",
      ["An error", "(100, 5)", "(100, 1)", "(1, 5)"],
      1,
      "Each axis has a 1 on one side, so both stretch: (100, 5).",
    ),
  ]),
  lesson("ai-da-2-l1", "pandas: tables with names", 15, [
    p("**Goal:** select, filter and sort a DataFrame, and summarise it by group."),
    p(
      "A **DataFrame** is a NumPy table with names for its columns and labels for its rows, plus the tools to read files and handle missing values. Each column is a **Series**.",
    ),
    py(`
import pandas as pd

orders = pd.DataFrame({
    "city": ["Pune", "Delhi", "Pune", "Chennai", "Delhi"],
    "amount": [450, 1200, 300, 800, 650],
    "items": [3, 5, 2, 4, 3],
})
print(orders["amount"].mean())                  # one column
print(orders[orders["amount"] > 500])           # rows that pass a test
print(orders.sort_values("amount", ascending=False).head(3))
print(orders.groupby("city")["amount"].sum())   # total per city
`),
    list([
      '`df["col"]` is a Series; `df[["a", "b"]]` is a smaller DataFrame.',
      "`df[mask]` keeps rows where the mask is True, exactly like NumPy.",
      '`df.groupby("key")["col"].sum()` is SQL\'s GROUP BY in one line.',
    ]),
    cell(
      `
import pandas as pd

orders = pd.DataFrame({
    "city": ["Pune", "Delhi", "Pune", "Chennai", "Delhi"],
    "amount": [450, 1200, 300, 800, 650],
})
summary = orders.groupby("city")["amount"].agg(["count", "sum", "mean"])
print(summary.sort_values("sum", ascending=False))
`,
      "A one-line report. Add a Mumbai order of 2000 and watch it take the top.",
    ),
  ]),
  lesson("ai-da-2-l2", "Missing values and new columns", 14, [
    p(
      "**Goal:** find missing values, choose how to fill them, and add columns computed from others.",
    ),
    p(
      "pandas marks a missing value as `NaN`. Before filling anything, ask why it's missing: a blank rating may mean \"not rated\", which is information. For numbers, the median is a safe fill because outliers don't move it; for categories, the most common value.",
    ),
    py(`
import numpy as np
import pandas as pd

df = pd.DataFrame({"age": [21, np.nan, 25, 23], "city": ["Pune", None, "Pune", "Goa"]})
print(df.isna().sum())                            # missing per column
df["age"] = df["age"].fillna(df["age"].median())
df["city"] = df["city"].fillna(df["city"].mode()[0])
df["age_group"] = np.where(df["age"] >= 23, "23+", "under 23")
print(df)
`),
    warn(
      "Compute fill values from the training data only, then apply them to test data. Filling with statistics from all the data leaks the test set into training: you'll meet this again in the ML course.",
    ),
  ]),
  lesson("ai-da-3-l1", "Loading and inspecting a new dataset", 14, [
    p(
      "**Goal:** load a CSV and, in five commands, know its size, its types and what's wrong with it.",
    ),
    steps(
      [
        "Load",
        "`pd.read_csv(path)` reads a file; `pd.read_csv(io.StringIO(text))` reads text you already have.",
      ],
      [
        "Size and types",
        "`df.shape` and `df.dtypes`: a number column read as text (`object`) means something odd is in it.",
      ],
      ["Missing", "`df.isna().mean()` gives the fraction missing in each column."],
      ["Duplicates", "`df.duplicated().sum()` counts repeated rows."],
      [
        "Summary",
        "`df.describe()` shows the range of every number column: impossible values jump out.",
      ],
    ),
    cell(
      `
import io
import pandas as pd

text = """id,city,price,date
1,Pune,450,2026-01-03
2,Delhi,1200,2026-01-04
3,Pune,,2026-01-04
3,Pune,,2026-01-04
4,Goa,not known,2026-01-05
"""
df = pd.read_csv(io.StringIO(text))
print(df.shape)
print(df.dtypes)
print(df.isna().mean().round(2))
print("duplicate rows:", df.duplicated().sum())
`,
      "price came in as text because of \"not known\". Fix it with pd.to_numeric(df['price'], errors='coerce') and look again.",
    ),
  ]),
  lesson("ai-da-3-l2", "Fixing types, dates and duplicates", 14, [
    p(
      "**Goal:** turn text into the numbers and dates it should be, and keep exactly one row per real thing.",
    ),
    list([
      "`pd.to_numeric(col, errors=\"coerce\")` turns anything that isn't a number into NaN, so it can't hide as text.",
      '`pd.to_datetime(col, errors="coerce")` does the same for dates, and gives you `.dt.month`, `.dt.dayofweek` and more.',
      '`df.drop_duplicates()` drops exact copies; `df.sort_values("updated").drop_duplicates("id", keep="last")` keeps the latest version of each record.',
    ]),
    py(`
import pandas as pd

df = pd.DataFrame({
    "id": [1, 1, 2],
    "status": ["placed", "delivered", "placed"],
    "updated": ["2026-01-03 10:00", "2026-01-03 18:30", "2026-01-04 09:15"],
})
df["updated"] = pd.to_datetime(df["updated"])
latest = df.sort_values("updated").drop_duplicates("id", keep="last")
print(latest)
`),
    tip(
      "Real pipelines spend more time here than on modelling. A model trained on duplicated rows looks better in testing than it will ever be in production.",
    ),
  ]),
];

export const DATA_OUTLINE: Outline = {
  foundation: [
    [
      "NumPy arrays",
      "Shapes, indexing, masks and broadcasting: vectorised beats loops.",
      ["ai-da-1-l1", "ai-da-1-l2"],
    ],
    [
      "pandas Series and DataFrames",
      "Select, filter, group and fill missing values.",
      ["ai-da-2-l1", "ai-da-2-l2"],
    ],
    [
      "Loading and inspecting data",
      "Read a CSV, find what's wrong, fix types, dates and duplicates.",
      ["ai-da-3-l1", "ai-da-3-l2"],
    ],
  ],
  intermediate: [
    ["Cleaning messy data", "Missing values, duplicates, outliers and inconsistent labels."],
    ["Group, merge and reshape", "groupby, joins, pivots and melt."],
    ["Exploratory data analysis", "Ask, plot, check, repeat: a full EDA on a new dataset."],
  ],
  advanced: [
    ["Feature engineering", "Dates, text, categories and ratios that models can use."],
    ["Working with time", "Time indexes, resampling and rolling windows."],
    ["Performance and scale", "Vectorise, choose dtypes and work in chunks."],
  ],
};
