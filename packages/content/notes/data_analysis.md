# 4

tasks: pb-clip-outliers pb-fill-gaps

## 12 | Find the mess before it finds you

Real tables hold “Pune”, “pune ” and “PUNE”, ages of 0 and 199, and dates in three styles. Look for it on purpose, column by column.

```run Count the cities again after .str.strip().str.title().
import pandas as pd

df = pd.DataFrame({"city": ["Pune", "pune ", "Delhi", None], "age": [21, 199, 0, 34], "fee": ["1,200", "900", "n/a", "750"]})
print(df["city"].value_counts(dropna=False))
print(df["age"].describe()[["min", "max"]])
df["fee"] = pd.to_numeric(df["fee"].str.replace(",", ""), errors="coerce")
print(df["fee"].tolist())
```

- **Texts**: `value_counts` shows spellings that mean the same.
- **Numbers**: look at the smallest and the largest. An age of 0 is often a missing one in disguise, and so are −1 and 999.
- **Types**: a column of numbers that's `object` holds a text somewhere.
- **Whole rows**: `df.duplicated().sum()`.

`errors="coerce"` turns what can't be read into a missing value. Count how many: three are a detail, 30% mean that you've misunderstood the format.

> Keep the raw file untouched, and clean in a script. When a question comes in three months, you can run it all again.

? 4% of customers were born on 1 January 1900. What is it?

- A default for “unknown”: treat it as missing

* Very old customers
* Rounding
* A mistake in pandas
  = Forms and old databases fill gaps with a default. A sudden pile-up at one value is the sign.

## 12 | What to do with a gap

Before you fill a gap, ask why it's there.

- **By chance**: a sensor lost a second. Filling or dropping does little harm.
- **It depends on something you know**: older people skip the e-mail field. Fill within the age group.
- **It depends on the value itself**: people with high incomes don't tell. Whatever you fill in is wrong in one direction.

```run Fill with the mean instead of the median. Which one does the 200 pull up?
import pandas as pd

df = pd.DataFrame({"kind": ["a", "a", "a", "b", "b"], "price": [10, 12, None, 200, None]})
df["was_missing"] = df["price"].isna()
df["price"] = df["price"].fillna(df.groupby("kind")["price"].transform("median"))
print(df)
```

Filling by group keeps a shoe from getting the price of a phone. The extra column keeps the information that it was missing, which is often useful to a model.

### Outliers

A salary 10 times the usual may be a typing mistake, or the manager. Look at it before you remove it. If it's real, use the median, a log scale, or limit values to the 1st and 99th percentile. If you drop rows, say how many and why.

! Work out what you fill in on the **training** rows only. Otherwise the test has already helped you.

? Which gap can't be repaired by filling in averages?

- People with very high debts leave the field empty

* A sensor that failed at random
* A lost page of a paper form
* A server that was down for a minute
  = The gap depends on the value itself. The average of those who answered is far too low.

# 5

tasks: pb-pivot

## 12 | Split, apply, combine

`groupby` does three things: split the table by a key, work something out for each part, put the answers together again.

```run Add the largest amount and the number of different days.
import pandas as pd

df = pd.DataFrame({"city": ["Pune", "Pune", "Agra"], "day": [1, 2, 1], "amount": [100, 300, 50]})
print(df.groupby("city").agg(total=("amount", "sum"), orders=("amount", "size")))
df["share"] = df["amount"] / df.groupby("city")["amount"].transform("sum")
print(df)
```

- `agg` gives **one row for each group**.
- `transform` gives **one value for each old row**: just right for “share of its city” or “distance from the group's mean”.

### Wide and long

A table with a column for each month is nice to read and hard to work with. Long form has one row for each city and month, and nearly every tool wants it that way. `melt` makes it long, `pivot_table` wide.

```run Turn it back with pivot_table(index="city", columns="month", values="sales").
import pandas as pd

wide = pd.DataFrame({"city": ["Pune", "Agra"], "Jan": [10, 4], "Feb": [12, 5]})
print(wide.melt(id_vars="city", var_name="month", value_name="sales"))
```

? You want each order's share of its customer's total. `agg` or `transform`?

- transform, since every order keeps its row

* agg, since it's a sum
* Either, they give the same
* Neither
  = agg would leave one row for each customer. transform writes the total beside every order.

## 12 | Joins that don't multiply

`merge` is the join of SQL, with the same trap: if a key stands twice on the right, every row on the left that matches is doubled. Your revenue has just grown by itself.

```run Drop the second line for customer 1 and run it again.
import pandas as pd

orders = pd.DataFrame({"order": [1, 2, 3], "customer": [1, 1, 9], "amount": [100, 50, 70]})
people = pd.DataFrame({"customer": [1, 1, 2], "city": ["Pune", "Pune West", "Agra"]})
both = orders.merge(people, on="customer", how="left", indicator=True)
print(both)
print(orders["amount"].sum(), both["amount"].sum())
try:
    orders.merge(people, on="customer", validate="many_to_one")
except Exception as error:
    print(type(error).__name__)
```

Three habits:

1. Say what you expect with `validate="many_to_one"`. If it isn't so, it fails at once.
2. Compare the number of rows and one total before and after.
3. Look at `_merge`: how many found no partner, and why?

> Keys that look equal often aren't: `"0012"` and `12`, or `"A1"` and `"A1 "`. Clean both sides the same way.

? After a left join, the table has more rows than before. Why?

- Some keys stand more than once on the right

* Left joins add empty rows
* The left table had duplicates
* The keys have different types
  = One order with two matching rows becomes two orders. Make the right side unique first.

# 6

tasks: pb-z-scores

## 12 | Meet your data

Exploring isn't making thirty charts. It's a talk: ask something, look, ask the next thing.

: What is one row? | A person, a visit, a day? Half of all mistakes begin here.
: How much, from when? | Rows, dates, gaps in time.
: One column at a time | Its shape, its odd values, its gaps.
: Two at a time | How does the target change with each input?
: Then by group | Does it hold for each city, or only for all together?

```run Look at the shares by city as well. Does the picture stay the same?
import pandas as pd

df = pd.DataFrame({
    "city":   ["A"] * 100 + ["B"] * 100,
    "course": ["old"] * 80 + ["new"] * 20 + ["old"] * 20 + ["new"] * 80,
    "passed": [1] * 64 + [0] * 16 + [1] * 17 + [0] * 3 + [1] * 6 + [0] * 14 + [1] * 28 + [0] * 52,
})
print(df.groupby("course")["passed"].mean())
```

All together, the old course looks far better. City by city, the new one wins in both. Most people of the weaker city took the new one, and that pulls it down. It's called **Simpson's paradox**, and it's the reason for the last step.

? What should you find out first about a new table?

- What one row stands for

* Which model fits
* The correlation of all columns
* The nicest colours
  = If a row is a visit and you treat it as a person, everything after it is wrong.

## 11 | From finding to sentence

Nobody wants your notebook. They want to know what to do. Write each finding as **one sentence with a number**, and add what follows from it.

- Weak: “Here's the distribution of delivery times.”
- Better: “One order in five takes over 45 minutes, and two thirds of those come from three restaurants.”
- Best: “… If those three were as quick as the rest, late orders would fall from 20% to about 8%.”

```run Which three restaurants cause most late orders? Print their share of all late ones.
import pandas as pd

late = pd.Series({"Rasoi": 44, "Tandoor": 36, "Dosa Hub": 28, "Cafe 9": 18, "Bombay": 14, "Zest": 12, "Lotus": 10})
share = (late.sort_values(ascending=False).cumsum() / late.sum()).round(2)
print(share)
```

### Be your own critic

Before you send it, try to break it. Is it still true without the largest customer? In the other half of the year? If you count people and not orders? What else could explain it? Write down what you checked. “I looked, and it isn't the holidays” saves the next meeting.

! If you search long enough, you'll find a pattern in noise. Split the data in two: search in one half, and check in the other.

? You tried 40 groupings and one shows a large effect. What now?

- Check it on data you haven't looked at

* Report it at once
* Try 40 more
* Choose a nicer chart
  = Among 40, one or two look special by luck alone.

# 7

## 12 | Give the model a hint

A model sees numbers and no meaning. “Built 1998, sold 2020” holds the age of a house, but a linear model can't subtract by itself. **Feature engineering** writes your knowledge into columns.

```run Add a column "rooms per person" for a family of 4.
import numpy as np
import pandas as pd

homes = pd.DataFrame({"built": [1998, 2015], "sold": [2020, 2021], "area": [900, 1200], "price_lakh": [45, 96]})
homes["age"] = homes["sold"] - homes["built"]
homes["log_area"] = np.log(homes["area"])
print(homes)
```

- **Differences and ratios**: age, price per square foot, debt ÷ income.
- **Counts over time**: orders in the last 7 and 90 days, and the ratio of the two.
- **Logs** for money and counts, where 100 → 200 means as much as 1,000 → 2,000.
- **Circles**: hour 23 lies next to hour 0. Use sin and cos of the hour.
- **Categories**: one-hot for a few; the frequency or a careful target average for many.

! Price per square foot is a great column, unless price is what you predict. For every column, ask: do I know this **at the moment** I need the prediction?

? You predict whether a delivery will be late. Which column mustn't be used?

- The time the rider arrived

* The hour of the order
* The distance
* The number of open orders in the kitchen
  = At the time of the order, nobody knows when the rider will arrive.

## 12 | The same steps for old and new data

Your notebook fills gaps with the mean, scales, and makes one-hot columns. Tomorrow a single new row arrives. With which mean? And what about a city you've never seen? The numbers have to be **learned once, on the training data**, and kept with the model.

```run Send a row with the city "Goa". What do you get?
import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

train = pd.DataFrame({"age": [20, 30, None, 40], "city": ["Pune", "Agra", "Pune", "Agra"]})
prepare = make_column_transformer(
    (make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), ["age"]),
    (OneHotEncoder(handle_unknown="ignore", sparse_output=False), ["city"]),
)
prepare.fit(train)
print(prepare.transform(pd.DataFrame({"age": [None], "city": ["Pune"]})))
```

`fit` learns the median, the scale and the cities. `transform` only applies them. In cross-validation, a pipeline repeats `fit` in each round on that round's training part, so nothing leaks.

> Prefer few columns that you understand. Each one has to be delivered fresh, watched and explained for as long as the model lives.

? Why keep the scaler with the model?

- New rows must be scaled with the numbers from training

* It makes the model smaller
* Scalers can't be made twice
* It's needed for the plots
  = Scaling a single new row with its own mean would always give 0.

# 8

tasks: pb-moving-average

## 12 | Time is a column with rules

Turn texts into dates first; then pandas can cut, shift and gather by time.

```run Resample to weeks: "W". What happens to the last, unfinished week?
import pandas as pd

days = pd.to_datetime(["2026-03-01", "2026-03-02", "2026-03-04", "2026-03-04"], format="%Y-%m-%d")
sales = pd.Series([10, 20, 5, 15], index=days)
daily = sales.resample("D").sum()
print(daily)
print(daily.rolling(3).mean().round(1).tolist())
```

`resample` made a row for 3 March, though nothing was sold. For sales, 0 is right. For a **price** or a temperature, it's wrong: carry the last value on with `ffill`.

! `03/04/2026` is 3 April in India and 4 March in the USA. Say the format: `format="%d/%m/%Y"`. If pandas guesses, it may guess row by row.

An unfinished day at the end always looks like a collapse. Cut it off before you draw the chart, or someone will call you.

? A sensor sends nothing for an hour. What do you fill in for the temperature?

- The last value, or a line between both sides

* 0
* The mean of the year
* Nothing: delete the day
  = The room didn't cool down to 0. For counts it's different: no sale means 0 sales.

## 12 | What did we know then?

Features over time have one iron rule: only look back.

```run Remove the shift(1). What does "usual" know now that it shouldn't?
import pandas as pd

df = pd.DataFrame({"day": range(1, 7), "sales": [10, 12, 11, 30, 13, 12]})
df["yesterday"] = df["sales"].shift(1)
df["usual"] = df["sales"].shift(1).rolling(3).mean().round(1)
print(df)
```

Without the shift, the average of “the last three days” contains the day you want to predict. The model looks brilliant and fails in real life.

### Joining two clocks

Orders and prices change at different times. `merge_asof` finds, for each order, the last price **before** it:

```run Give each order the price that was valid at its time.
import pandas as pd

orders = pd.DataFrame({"at": [5, 12, 20], "order": [1, 2, 3]})
prices = pd.DataFrame({"at": [0, 10, 18], "price": [100, 110, 90]})
print(pd.merge_asof(orders, prices, on="at"))
```

- Give each user their own look-back with `groupby("user")`.
- The first rows have no past. Leave the gap, and don't fill it from the future.

? Why `shift(1)` before `rolling(7).mean()`?

- Otherwise the value of the day itself is in its own feature

* To make it quicker
* To fill gaps
* Because rolling starts at 0
  = A window ends at the current row. The shift moves it back by one.

# 9

tasks: pb-external-sort

## 11 | When the file is too big

A CSV of 6 GB, and 8 GB of memory. Before you rent a bigger machine, look at what you're storing.

```run Try the same for a column with 1,000,000 different names. Does category still help?
import numpy as np
import pandas as pd

df = pd.DataFrame({"city": np.random.default_rng(0).choice(["Pune", "Delhi", "Chennai"], 200_000), "age": np.full(200_000, 21)})
mb = lambda d: round(d.memory_usage(deep=True).sum() / 1e6, 1)
print(mb(df))
small = df.astype({"city": "category", "age": "int8"})
print(mb(small), (small["age"] == df["age"]).all())
```

200,000 times the word “Pune” is waste. A **category** keeps each word once, and small numbers beside it.

: Only the columns you need | `usecols=[…]` or, better, Parquet: it stores columns, with their types, and small.
: Smaller types | int8 up to 127, float32 where 7 digits are enough.
: In pieces | `read_csv(…, chunksize=100_000)`, and add up as you go.
: Another tool | DuckDB or Polars read more than your memory holds.

? Why is Parquet quicker than CSV when you need 3 of 80 columns?

- It keeps columns apart, so only those three are read

* It leaves out rows
* It stores texts only
* It's always in memory
  = A CSV has to be read line by line, all 80 columns of it, and every number has to be made from text.

## 11 | Quick pandas

The slowest way to use pandas is a loop over its rows. `iterrows` builds a whole object for each of them.

```run Write the same with np.where: 5% above 1000, otherwise 0.
import time
import numpy as np
import pandas as pd

df = pd.DataFrame({"amount": np.arange(20_000) % 2000})
t = time.perf_counter()
one = [row["amount"] * 0.05 if row["amount"] > 1000 else 0 for _, row in df.iterrows()]
slow = time.perf_counter() - t
t = time.perf_counter()
two = (df["amount"] * 0.05).where(df["amount"] > 1000, 0)
print(np.allclose(one, two), f"{slow / (time.perf_counter() - t):.0f} times as slow")
```

`apply(axis=1)` isn't much better: a loop in disguise. In this order, try: operations on whole columns, `np.where` and `np.select`, `map` with a dictionary, a merge with a small table, and only then `apply`.

### Measure first

Nine tenths of the time are nearly always lost in one place, and rarely the one you suspect. `%timeit` for a line, `%prun` for a whole cell. And ask whether it matters at all: a job that runs once a month may take four minutes.

? Your row-wise `apply` looks up a discount by city. What replaces it?

- `df["city"].map(discounts)`

* `iterrows`
* Two nested loops
* A larger machine
  = map looks up a whole column at once in a dictionary.

# 10 | Making Data Sets You Can Trust | Labels, samples and leaks: what happens before any model.

tasks: pb-stratified

## 12 | Who writes the answers?

A model learns what the labels say, and not what's true. If two people label the same 100 complaints and agree on 70, no model can be judged at 90%.

```run Let both agree on 5 more "ok" cases. What happens to kappa?
import numpy as np

a = np.array(["rude"] * 12 + ["ok"] * 88)
b = a.copy()
b[6:12], b[12:18] = "ok", "rude"
agreed = (a == b).mean()
chance = sum((a == k).mean() * (b == k).mean() for k in ("rude", "ok"))
print(agreed, round((agreed - chance) / (1 - chance), 2))
```

88% agreement sounds fine. But both say “ok” nearly always, so chance alone gives 79%. **Kappa** takes that off, and what's left is a modest 0.43.

: Write a guide | One page, with the difficult cases: “Sarcasm counts as rude.”
: Label 50 together | Talk about every disagreement, and change the guide.
: Label twice | A part of the rows by two people, always.
: Keep who and when | Then you can repair the work of one bad week.

? Two people agree on 95% of rows, and 96% of rows are “no”. What do you think?

- Look at kappa: the agreement may be mostly chance

* Excellent labels
* Too many labels
* The rows are too easy to matter
  = Saying “no” to everything would agree about as often.

## 12 | The same person on both sides

You have 5,000 X-rays of 900 patients. Split the **pictures** at random, and the same patient sits in training and test. The model recognises people and not illnesses, and the score is a dream.

```run Split by patient with GroupShuffleSplit. What does the score say then?
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier

rng = np.random.default_rng(0)
patient = np.repeat(np.arange(100), 5)
X = rng.normal(size=(100, 10))[patient] + rng.normal(0, 0.1, (500, 10))
y = rng.integers(0, 2, 100)[patient]          # the illness is pure chance here
a, b, ya, yb = train_test_split(X, y, random_state=0)
print(KNeighborsClassifier(1).fit(a, ya).score(b, yb))
```

There's nothing to learn, and the model scores nearly 100%.

Split by what will be **new** in real life: new patients, new shops, later days. Near copies are the same trap: the same photo in two sizes, the same text with another date. Remove them before you split.

- Rare classes: split so that each part holds its share.
- The test set should look like the real world, and training may be balanced.
- Write the split down as a file of ids. “Random” isn't repeatable by itself.

? Your model reads handwriting and will be used by new writers. How do you split?

- By writer: nobody is on both sides

* By letter, at random
* By page
* Not at all
  = Otherwise it's tested on hands it has already seen.
