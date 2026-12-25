import { p, pyTask, type Built } from "./kit.js";

/** Server only: the tasks of this course, with their hidden checks and solutions. */

const m = (n: number) => `ai-da-${n}`;

export const dataBuilt: Built[] = [
  pyTask({
    id: "ai-da-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "Standardise every column",
    statement: [
      p(
        "Write `standardise(X)` for a 2-D array: subtract each column's mean and divide by its standard deviation (population, `ddof=0`), with no Python loop. A column whose values are all equal becomes zeros.",
      ),
    ],
    examples: [
      {
        input: "standardise([[1, 200], [2, 400], [3, 600]])",
        output: "[[-1.2247, -1.2247], [0, 0], [1.2247, 1.2247]]",
      },
    ],
    starter: `
import numpy as np


def standardise(X):
    pass
`,
    visible: [
      [
        "Each column gets mean 0 and std 1",
        "Z = np.asarray(standardise([[1, 200], [2, 400], [3, 600]])); expect_close(Z.mean(axis=0), [0, 0]); expect_close(Z.std(axis=0), [1, 1])",
      ],
    ],
    hidden: [
      [
        "A constant column becomes zeros",
        "expect_close(standardise([[1, 5], [2, 5], [3, 5]])[:, 1], [0, 0, 0])",
      ],
      ["Keeps the shape", "expect_equal(shape_of(standardise(np.ones((7, 3)))), (7, 3))"],
      [
        "Doesn't change the input",
        "X = np.array([[1.0, 2.0], [3.0, 5.0]]); standardise(X); expect_close(X, [[1, 2], [3, 5]])",
      ],
      ["No loop over columns", "check('for ' not in source, 'Use axis=0 instead of a loop')"],
      [
        "Matches by hand",
        "X = np.array([[2.0], [4.0], [6.0]]); expect_close(standardise(X)[:, 0], [-1.224744871, 0.0, 1.224744871])",
      ],
    ],
    hints: [
      "X.mean(axis=0) and X.std(axis=0) give one number per column.",
      "Broadcasting subtracts the (d,) means from the (n, d) table row by row.",
      "To avoid dividing by 0, divide by np.where(std == 0, 1, std): the centred constant column is already all zeros.",
    ],
    solution: `
import numpy as np


def standardise(X):
    X = np.asarray(X, dtype=float)
    mean = X.mean(axis=0)
    std = X.std(axis=0)
    return (X - mean) / np.where(std == 0, 1.0, std)
`,
    mistakes: [
      "Using axis=1, which standardises each row instead of each column.",
      "Dividing by zero for a constant column.",
      "Modifying X in place with -=.",
    ],
    tags: ["numpy", "broadcasting", "feature scaling"],
  }),
  pyTask({
    id: "ai-da-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "One-hot encoding",
    statement: [
      p(
        "Models need numbers, not words. Write `one_hot(labels, classes)`: return an (n × k) array of 0s and 1s where row i has a 1 in the column of `labels[i]`'s position in `classes`. A label not in `classes` raises `ValueError`.",
      ),
    ],
    examples: [
      {
        input: 'one_hot(["cat", "dog", "cat"], ["cat", "dog", "bird"])',
        output: "[[1, 0, 0], [0, 1, 0], [1, 0, 0]]",
      },
    ],
    starter: `
import numpy as np


def one_hot(labels, classes):
    pass
`,
    visible: [
      [
        "Cats and dogs",
        'expect_close(one_hot(["cat", "dog", "cat"], ["cat", "dog", "bird"]), [[1, 0, 0], [0, 1, 0], [1, 0, 0]])',
      ],
    ],
    hidden: [
      [
        "An unknown label raises ValueError",
        `
try:
    one_hot(["fish"], ["cat"])
except ValueError:
    pass
else:
    check(False, 'an unknown label should raise ValueError', expected='ValueError', got='no error')
`,
      ],
      [
        "Each row sums to 1",
        "R = np.asarray(one_hot(list('abcabca'), ['a', 'b', 'c'])); expect_close(R.sum(axis=1), [1] * 7)",
      ],
      ["Shape is (n, k)", "expect_equal(shape_of(one_hot(['x'] * 4, ['x', 'y'])), (4, 2))"],
      [
        "No labels gives an empty (0, k) array",
        "expect_equal(shape_of(one_hot([], ['a', 'b'])), (0, 2))",
      ],
      ["Works for numbers too", "expect_close(one_hot([3, 1], [1, 2, 3]), [[0, 0, 1], [1, 0, 0]])"],
    ],
    hints: [
      "Make a dict from each class to its column position.",
      "Start with np.zeros((len(labels), len(classes))).",
      "Set row i, column index[label] to 1; raise ValueError if a label isn't in the dict.",
    ],
    solution: `
import numpy as np


def one_hot(labels, classes):
    index = {c: i for i, c in enumerate(classes)}
    out = np.zeros((len(labels), len(classes)))
    for row, label in enumerate(labels):
        if label not in index:
            raise ValueError(f"unknown label: {label}")
        out[row, index[label]] = 1.0
    return out
`,
    mistakes: [
      "Calling classes.index(label) inside the loop, which is slow for many classes.",
      "Silently skipping unknown labels.",
    ],
    tags: ["numpy", "encoding"],
  }),
  pyTask({
    id: "ai-da-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "Every pairwise distance, at once",
    statement: [
      p(
        "Write `pairwise(X)` for an (n × d) array: return the (n × n) matrix of Euclidean distances between every pair of rows, with broadcasting and no Python loop. The diagonal must be exactly 0.",
      ),
    ],
    examples: [{ input: "pairwise([[0, 0], [3, 4]])", output: "[[0, 5], [5, 0]]" }],
    starter: `
import numpy as np


def pairwise(X):
    pass
`,
    visible: [["Two points 5 apart", "expect_close(pairwise([[0, 0], [3, 4]]), [[0, 5], [5, 0]])"]],
    hidden: [
      [
        "Symmetric with a zero diagonal",
        "D = np.asarray(pairwise(np.random.default_rng(1).normal(size=(30, 4)))); expect_close(D, D.T); check(np.all(np.diag(D) == 0), 'The diagonal must be exactly 0')",
      ],
      [
        "Matches a slow loop",
        `
X = np.random.default_rng(2).normal(size=(12, 3))
slow = np.array([[np.sqrt(((a - b) ** 2).sum()) for b in X] for a in X])
expect_close(pairwise(X), slow)
`,
      ],
      [
        "Fast for 1,500 points",
        "import time; X = np.random.default_rng(3).normal(size=(1500, 16)); t = time.perf_counter(); pairwise(X); check(time.perf_counter() - t < 2.0, 'Use broadcasting, not loops')",
      ],
      [
        "No negative zero-ish values under the square root",
        "X = np.ones((3, 2)) * 1e8; check(np.all(np.isfinite(pairwise(X))), 'Clip tiny negatives to 0 before the square root')",
      ],
    ],
    hints: [
      "X[:, None, :] - X[None, :, :] has shape (n, n, d): every pair's difference.",
      "Square and sum over the last axis, then take the square root.",
      "Floating point can leave tiny negatives with the faster formula; np.maximum(..., 0) before np.sqrt, and set the diagonal to 0 with np.fill_diagonal.",
    ],
    solution: `
import numpy as np


def pairwise(X):
    X = np.asarray(X, dtype=float)
    sq = (X ** 2).sum(axis=1)
    d2 = sq[:, None] + sq[None, :] - 2 * X @ X.T
    D = np.sqrt(np.maximum(d2, 0.0))
    np.fill_diagonal(D, 0.0)
    return D
`,
    mistakes: [
      "A double loop in Python: correct but far too slow.",
      "NaNs from tiny negative numbers under the square root.",
      "Summing over the wrong axis.",
    ],
    tags: ["numpy", "broadcasting", "distance"],
  }),
  pyTask({
    id: "ai-da-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "Top cities by revenue",
    statement: [
      p(
        "`orders` is a DataFrame with columns `city` and `amount`. Write `top_cities(orders, n)` returning a list of the `n` city names with the highest total amount, highest first (ties alphabetically).",
      ),
    ],
    examples: [{ input: "top_cities(orders, 2)", output: "['Delhi', 'Pune']" }],
    starter: `
import pandas as pd


def top_cities(orders, n):
    pass
`,
    visible: [
      [
        "Delhi then Pune",
        `
orders = pd.DataFrame({"city": ["Pune", "Delhi", "Pune", "Chennai", "Delhi"], "amount": [450, 1200, 500, 800, 650]})
expect_equal(top_cities(orders, 2), ["Delhi", "Pune"])
`,
      ],
    ],
    hidden: [
      [
        "Ties go alphabetically",
        'orders = pd.DataFrame({"city": ["B", "A"], "amount": [5, 5]}); expect_equal(top_cities(orders, 2), ["A", "B"])',
      ],
      [
        "n larger than the number of cities",
        'orders = pd.DataFrame({"city": ["X"], "amount": [1]}); expect_equal(top_cities(orders, 5), ["X"])',
      ],
      [
        "Returns a plain list of strings",
        'orders = pd.DataFrame({"city": ["Goa", "Goa"], "amount": [1, 2]}); r = top_cities(orders, 1); check(isinstance(r, list) and r == ["Goa"], got=shown(r))',
      ],
      [
        "Doesn't change the DataFrame",
        'orders = pd.DataFrame({"city": ["Pune"], "amount": [1]}); top_cities(orders, 1); expect_equal(list(orders.columns), ["city", "amount"])',
      ],
    ],
    hints: [
      "groupby('city')['amount'].sum() gives a total per city.",
      "Turn it into a DataFrame with reset_index() so you can sort by two columns.",
      "sort_values(['amount', 'city'], ascending=[False, True]).head(n)['city'].tolist().",
    ],
    solution: `
import pandas as pd


def top_cities(orders, n):
    totals = orders.groupby("city", as_index=False)["amount"].sum()
    ranked = totals.sort_values(["amount", "city"], ascending=[False, True])
    return ranked.head(n)["city"].tolist()
`,
    mistakes: [
      "Sorting by single order amounts instead of totals.",
      "Returning a Series instead of a list.",
      "Ignoring ties.",
    ],
    tags: ["pandas", "groupby"],
  }),
  pyTask({
    id: "ai-da-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "Fill missing values sensibly",
    statement: [
      p(
        "Write `fill_missing(df)` returning a **new** DataFrame where missing values in number columns are filled with that column's median, and missing values in text columns with the column's most common value (ties: the first alphabetically). The input must not change.",
      ),
    ],
    examples: [
      { input: "fill_missing(df)", output: "age NaN → median age; city None → most common city" },
    ],
    starter: `
import pandas as pd


def fill_missing(df):
    pass
`,
    visible: [
      [
        "Numbers get the median, text the most common value",
        `
import numpy as np
df = pd.DataFrame({"age": [21, np.nan, 25, 23], "city": ["Pune", None, "Pune", "Goa"]})
out = fill_missing(df)
expect_equal(out["age"].tolist(), [21.0, 23.0, 25.0, 23.0])
expect_equal(out["city"].tolist(), ["Pune", "Pune", "Pune", "Goa"])
`,
      ],
    ],
    hidden: [
      [
        "The input is unchanged",
        `
import numpy as np
df = pd.DataFrame({"a": [1.0, np.nan]})
fill_missing(df)
check(df["a"].isna().sum() == 1, 'fill_missing changed its input')
`,
      ],
      [
        "No missing values left",
        `
import numpy as np
df = pd.DataFrame({"x": [np.nan, 2.0, 4.0, np.nan], "y": ["a", None, "b", "a"], "z": [1, 2, 3, 4]})
check(fill_missing(df).isna().sum().sum() == 0, 'Something is still missing')
`,
      ],
      [
        "Mode ties go alphabetically",
        'df = pd.DataFrame({"c": ["b", "a", None]}); expect_equal(fill_missing(df)["c"].tolist(), ["b", "a", "a"])',
      ],
      [
        "Complete columns are untouched",
        'df = pd.DataFrame({"z": [3, 1, 2]}); expect_equal(fill_missing(df)["z"].tolist(), [3, 1, 2])',
      ],
    ],
    hints: [
      "Start from df.copy() so the original stays as it was.",
      "pd.api.types.is_numeric_dtype(column) tells number columns from text ones.",
      "Number: fillna(col.median()). Text: col.mode() is sorted, so col.mode()[0] is the alphabetically first most common value.",
    ],
    solution: `
import pandas as pd


def fill_missing(df):
    out = df.copy()
    for name in out.columns:
        column = out[name]
        if not column.isna().any():
            continue
        if pd.api.types.is_numeric_dtype(column):
            out[name] = column.fillna(column.median())
        else:
            out[name] = column.fillna(column.mode()[0])
    return out
`,
    mistakes: [
      "Filling with the mean, which outliers drag.",
      "Calling fillna(..., inplace=True) on the input.",
      "Filling text columns with a number.",
    ],
    tags: ["pandas", "missing values", "cleaning"],
  }),
  pyTask({
    id: "ai-da-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "Monthly revenue with growth",
    statement: [
      p(
        '`orders` has columns `date` (text like `2026-01-15`) and `amount`. Write `monthly(orders)` returning a DataFrame indexed by month as text (`"2026-01"`) with two columns: `revenue` (that month\'s total) and `growth` (the percentage change from the previous month, rounded to 1 decimal, NaN for the first month). Months are in order; months with no orders are left out.',
      ),
    ],
    examples: [
      {
        input: "monthly(orders)",
        output: "2026-01: revenue 1000, growth NaN; 2026-02: revenue 1500, growth 50.0",
      },
    ],
    starter: `
import pandas as pd


def monthly(orders):
    pass
`,
    visible: [
      [
        "Totals per month and growth",
        `
orders = pd.DataFrame({"date": ["2026-01-05", "2026-01-20", "2026-02-11"], "amount": [400, 600, 1500]})
out = monthly(orders)
expect_equal(list(out.index), ["2026-01", "2026-02"])
expect_close(out["revenue"].tolist(), [1000, 1500])
expect_close(out["growth"].tolist()[1], 50.0)
check(pd.isna(out["growth"].iloc[0]), 'The first month has no growth: NaN')
`,
      ],
    ],
    hints: [
      "pd.to_datetime(orders['date']).dt.strftime('%Y-%m') gives each order's month as text.",
      "Group by that month and sum the amounts; groupby sorts the months for you.",
      "pct_change() gives the change from the row before; multiply by 100 and round(1).",
    ],
    hidden: [
      [
        "Falls in revenue are negative growth",
        `
orders = pd.DataFrame({"date": ["2026-03-01", "2026-04-01"], "amount": [200, 150]})
expect_close(monthly(orders)["growth"].tolist()[1], -25.0)
`,
      ],
      [
        "Months come back in order even if orders don't",
        `
orders = pd.DataFrame({"date": ["2026-05-02", "2026-03-09", "2026-04-30"], "amount": [1, 1, 1]})
expect_equal(list(monthly(orders).index), ["2026-03", "2026-04", "2026-05"])
`,
      ],
      [
        "Has exactly the two columns",
        `
orders = pd.DataFrame({"date": ["2026-01-01"], "amount": [5]})
expect_equal(list(monthly(orders).columns), ["revenue", "growth"])
`,
      ],
      [
        "Doesn't change the input",
        `
orders = pd.DataFrame({"date": ["2026-01-01"], "amount": [5]})
monthly(orders)
expect_equal(list(orders.columns), ["date", "amount"])
`,
      ],
    ],
    solution: `
import pandas as pd


def monthly(orders):
    month = pd.to_datetime(orders["date"]).dt.strftime("%Y-%m")
    revenue = orders["amount"].groupby(month).sum()
    out = pd.DataFrame({"revenue": revenue})
    out["growth"] = (out["revenue"].pct_change() * 100).round(1)
    out.index.name = "month"
    return out
`,
    mistakes: [
      "Grouping by the full date, so every day is its own group.",
      "Computing growth before sorting the months.",
      "Adding a month column to the caller's DataFrame.",
    ],
    tags: ["pandas", "dates", "time series"],
  }),
  pyTask({
    id: "ai-da-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "A missing-value report",
    statement: [
      p(
        "Write `missing_report(df)` returning a dict from each column name to the fraction of its values that are missing, rounded to 3 decimals, for columns with **any** missing values only, most missing first.",
      ),
    ],
    examples: [{ input: "missing_report(df)", output: "{'price': 0.4, 'city': 0.2}" }],
    starter: `
import pandas as pd


def missing_report(df):
    pass
`,
    visible: [
      [
        "Fractions per column, most missing first",
        `
import numpy as np
df = pd.DataFrame({"id": [1, 2, 3, 4, 5], "city": ["a", None, "b", "c", "d"], "price": [1, np.nan, np.nan, 4, 5]})
r = missing_report(df)
expect_equal(list(r.keys()), ["price", "city"])
expect_close(list(r.values()), [0.4, 0.2])
`,
      ],
    ],
    hidden: [
      [
        "A complete DataFrame gives an empty report",
        'expect_equal(missing_report(pd.DataFrame({"a": [1, 2]})), {})',
      ],
      [
        "Rounds to 3 decimals",
        'import numpy as np; r = missing_report(pd.DataFrame({"a": [np.nan, 1, 2]})); expect_equal(r, {"a": 0.333})',
      ],
      [
        "Returns plain floats",
        'import numpy as np; r = missing_report(pd.DataFrame({"a": [np.nan, 1]})); check(type(r["a"]) is float, got=type(r["a"]).__name__, expected="float")',
      ],
    ],
    hints: [
      "df.isna().mean() gives the fraction missing in every column.",
      "Keep only fractions above 0, and sort them biggest first.",
      "Build the dict with {name: round(float(value), 3) for name, value in series.items()}.",
    ],
    solution: `
import pandas as pd


def missing_report(df):
    share = df.isna().mean()
    share = share[share > 0].sort_values(ascending=False, kind="stable")
    return {name: round(float(value), 3) for name, value in share.items()}
`,
    mistakes: [
      "Counting missing values instead of the fraction.",
      "Including columns with nothing missing.",
      "Returning NumPy floats.",
    ],
    tags: ["pandas", "data quality"],
  }),
  pyTask({
    id: "ai-da-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "Fix the types",
    statement: [
      p(
        "Write `fix_types(df, numbers, dates)` returning a new DataFrame where each column named in `numbers` is converted to numbers and each in `dates` to datetimes, with anything unreadable becoming missing (NaN / NaT). Other columns are left alone.",
      ),
    ],
    examples: [
      {
        input: 'fix_types(df, ["price"], ["date"])',
        output: 'price "not known" → NaN; date "2026-13-01" → NaT',
      },
    ],
    starter: `
import pandas as pd


def fix_types(df, numbers, dates):
    pass
`,
    visible: [
      [
        "Text becomes numbers and dates",
        `
df = pd.DataFrame({"price": ["450", "not known", "300"], "date": ["2026-01-03", "2026-13-01", "2026-01-05"], "city": ["a", "b", "c"]})
out = fix_types(df, ["price"], ["date"])
check(pd.api.types.is_numeric_dtype(out["price"]), 'price should be numeric', got=str(out["price"].dtype))
check(pd.api.types.is_datetime64_any_dtype(out["date"]), 'date should be a datetime', got=str(out["date"].dtype))
expect_equal(int(out["price"].isna().sum()), 1)
expect_equal(int(out["date"].isna().sum()), 1)
`,
      ],
    ],
    hidden: [
      [
        "Other columns are untouched",
        'df = pd.DataFrame({"a": ["1"], "b": ["x"]}); out = fix_types(df, ["a"], []); expect_equal(out["b"].tolist(), ["x"])',
      ],
      [
        "The input is unchanged",
        'df = pd.DataFrame({"a": ["1"]}); fix_types(df, ["a"], []); expect_equal(df["a"].tolist(), ["1"])',
      ],
      [
        "Works on empty lists of columns",
        'df = pd.DataFrame({"a": [1]}); expect_equal(fix_types(df, [], []).to_dict(), df.to_dict())',
      ],
      [
        "Reads decimals",
        'df = pd.DataFrame({"a": ["1.5", "2"]}); expect_close(fix_types(df, ["a"], [])["a"].tolist(), [1.5, 2.0])',
      ],
    ],
    hints: [
      "Copy first: out = df.copy().",
      "pd.to_numeric(column, errors='coerce') turns unreadable values into NaN.",
      "pd.to_datetime(column, errors='coerce') does the same for dates (NaT).",
    ],
    solution: `
import pandas as pd


def fix_types(df, numbers, dates):
    out = df.copy()
    for name in numbers:
        out[name] = pd.to_numeric(out[name], errors="coerce")
    for name in dates:
        out[name] = pd.to_datetime(out[name], errors="coerce")
    return out
`,
    mistakes: [
      "Using astype(float), which crashes on 'not known'.",
      "Converting every column, not just the named ones.",
    ],
    tags: ["pandas", "types", "cleaning"],
  }),
  pyTask({
    id: "ai-da-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "Keep the latest version of each record",
    statement: [
      p(
        "An orders table logs every status change. Write `latest(df, key, when)` returning one row per `key`, the row with the latest `when` (text timestamps), sorted by `key`, with a fresh 0..n−1 index. If two rows of the same key share the latest time, keep the one that appears later in the table.",
      ),
    ],
    examples: [
      { input: 'latest(log, "id", "updated")', output: "order 1 → delivered, order 2 → placed" },
    ],
    starter: `
import pandas as pd


def latest(df, key, when):
    pass
`,
    visible: [
      [
        "The latest status of each order",
        `
log = pd.DataFrame({"id": [1, 1, 2], "status": ["placed", "delivered", "placed"], "updated": ["2026-01-03 10:00", "2026-01-03 18:30", "2026-01-04 09:15"]})
out = latest(log, "id", "updated")
expect_equal(out["status"].tolist(), ["delivered", "placed"])
expect_equal(list(out.index), [0, 1])
`,
      ],
    ],
    hidden: [
      [
        "Order in the table doesn't matter",
        `
log = pd.DataFrame({"id": [5, 5, 5], "s": ["c", "a", "b"], "t": ["2026-01-03", "2026-01-01", "2026-01-02"]})
expect_equal(latest(log, "id", "t")["s"].tolist(), ["c"])
`,
      ],
      [
        "A tie keeps the later row",
        `
log = pd.DataFrame({"id": [1, 1], "s": ["first", "second"], "t": ["2026-01-01", "2026-01-01"]})
expect_equal(latest(log, "id", "t")["s"].tolist(), ["second"])
`,
      ],
      [
        "Sorted by key",
        `
log = pd.DataFrame({"id": [3, 1, 2], "s": ["x", "y", "z"], "t": ["2026-01-01"] * 3})
expect_equal(latest(log, "id", "t")["id"].tolist(), [1, 2, 3])
`,
      ],
      [
        "Compares as times, not text",
        `
log = pd.DataFrame({"id": [1, 1], "s": ["morning", "evening"], "t": ["2026-01-01 9:00", "2026-01-01 18:00"]})
expect_equal(latest(log, "id", "t")["s"].tolist(), ["evening"])
`,
      ],
      [
        "The input is unchanged",
        `
log = pd.DataFrame({"id": [1], "t": ["2026-01-01"]})
latest(log, "id", "t")
expect_equal(log["t"].tolist(), ["2026-01-01"])
`,
      ],
    ],
    hints: [
      "Text timestamps sort wrongly ('9:00' after '18:00'), so convert them with pd.to_datetime first, in a copy.",
      "Sort by the time with a stable sort so ties keep table order, then drop_duplicates(key, keep='last').",
      "Finish with sort_values(key) and reset_index(drop=True). Keep the original text column in the result.",
    ],
    solution: `
import pandas as pd


def latest(df, key, when):
    order = pd.to_datetime(df[when])
    ranked = df.assign(_t=order).sort_values("_t", kind="stable")
    kept = ranked.drop_duplicates(key, keep="last").drop(columns="_t")
    return kept.sort_values(key, kind="stable").reset_index(drop=True)
`,
    mistakes: [
      "Sorting the text timestamps, so '9:00' comes after '18:00'.",
      "An unstable sort that breaks the tie rule.",
      "Keeping the old index.",
    ],
    tags: ["pandas", "deduplication", "cleaning"],
  }),
];
