# 4

tasks: pb-spread

## 12 | A spoon of soup

You taste one spoon and judge the whole pot. It works for two reasons: you stirred, and the spoon isn't tiny. The size of the pot doesn't matter. With people it's the same: 1,000 picked **at random** say a lot about 1.4 billion, and 100,000 from one website say little.

```run Ask 25 people in place of 100. How much further do the averages spread?
import numpy as np

rng = np.random.default_rng(0)
incomes = rng.exponential(30_000, 100_000)
averages = [rng.choice(incomes, 100).mean() for _ in range(1000)]
print(round(incomes.mean()), round(np.mean(averages)))
print(round(incomes.std()), round(np.std(averages)))
```

Two spreads, and you must keep them apart. **People** differ by about 30,000. **Averages of 100 people** differ by only 3,000. The second is the **standard error**:

$ standard error = spread ÷ √n

Four times as many people make it half as large. That's why the last bit of certainty is so expensive.

! No size repairs a one-sided sample. Asking 100,000 app users whether they like apps gives a very precise wrong answer.

? You want to halve the uncertainty of your average. How many more people do you ask?

- Four times as many

* Twice as many
* Ten more
* It can't be done
  = The error goes with 1 ÷ √n, and √4 = 2.

## 11 | Why the bell keeps appearing

Incomes are lopsided: many small, a few huge. Yet the **averages** of 100 incomes form a neat bell. That's the **central limit theorem**: add up many independent things, whatever they look like, and the sum tends towards a normal distribution.

~ central-limit | Raise n until the lopsided shape turns into a bell | Averages of n draws

```run What share falls within 2 standard errors? Change 1.96 to 2.58.
import numpy as np

rng = np.random.default_rng(1)
means = rng.exponential(1.0, (5000, 50)).mean(axis=1)
error = 1 / np.sqrt(50)
print(((means > 1 - 1.96 * error) & (means < 1 + 1.96 * error)).mean())
```

About 95%, just as the bell promises, though no single value came from a bell.

### Where it fails

- **Few values**: with 5 very lopsided numbers, the average is still lopsided.
- **Not independent**: 100 clicks by one person aren't 100 people.
- **Wild tails**: if one value can outweigh all others, such as losses in a crash, averages don't settle.

? What becomes normal as n grows?

- The average of the sample

* The data itself
* The largest value
* The population
  = The incomes stay lopsided however many you collect. Only their averages form the bell.

# 5

tasks: pb-weighted-mean

## 12 | A guess with honest edges

“The average is 54” sounds sure. “Between 51 and 57” is more useful, since it says how sure you may be. A **confidence interval** is the estimate, plus and minus about two standard errors.

```run Use only the first 10 values. What happens to the interval?
import numpy as np

rng = np.random.default_rng(3)
marks = rng.normal(54, 15, 100)
mean, error = marks.mean(), marks.std(ddof=1) / np.sqrt(len(marks))
print(f"{mean:.1f}, from {mean - 1.96 * error:.1f} to {mean + 1.96 * error:.1f}")
```

### What the 95% means

Not “the truth is in here with 95%”. The truth stands still; the interval moves. If a hundred teams did the same study, about 95 of their intervals would catch it. You don't know whether yours is one of the five.

~ confidence-interval | Count the intervals that miss | A hundred studies

- Small samples: use the t distribution, which has wider edges.
- A share: with 40 of 100, the error is √(0.4 · 0.6 / 100) ≈ 0.05, so 30% to 50%.
- No failure in n tries: the true rate may still be up to about 3 ÷ n.

? Your interval for the change in sales runs from −1% to +5%. What do you say?

- A small loss, nothing, or a good gain are all possible

* Sales rose by 2%
* Nothing happened
* The test has failed
  = Everything inside the interval fits the data. 0 is in there, and so is 5.

## 11 | Where estimates come from

How do you get from data to a number for “the chance that a visitor buys”? Ask: which chance makes what I saw **most likely**? That's **maximum likelihood**.

```run 7 of 10 bought. Which chance wins? And with 70 of 100?
import numpy as np

bought, visitors = 3, 10
chances = np.linspace(0.01, 0.99, 99)
likelihood = chances**bought * (1 - chances) ** (visitors - bought)
print(round(chances[likelihood.argmax()], 2))
near = chances[likelihood > likelihood.max() / 7]
print(near.min().round(2), near.max().round(2))
```

The winner is 0.3, as you'd expect. But chances from about 0.09 to 0.6 explain 3 of 10 nearly as well: with ten visitors you hardly know anything.

You've used maximum likelihood without its name. If the noise is a bell, it gives least squares. For yes and no, it gives cross-entropy. Two losses, one idea.

**Biased or not?** Dividing by n makes the spread of a sample a little too small, since the mean was fitted to the same data. Dividing by n − 1 repairs that. A small bias can be worth it, if the estimate shakes less: that's the idea behind ridge regression.

? What does maximum likelihood choose?

- The value under which the data you saw is most likely

* The value that's most likely true
* The average of all values
* The largest value
  = It speaks about the data, given the value. “How likely is the value?” is Bayes' question and needs a prior.

# 6

tasks: pb-chi-square pb-sample-size pb-permutation-test

## 13 | Could this be chance?

The new button got 23 clicks from 200 visitors, the old one 15 from 200. Better, or luck? Pretend the buttons are **equal**, and ask how often chance alone makes a gap this large. That share is the **p-value**.

```run Give each group ten times as many visitors and clicks. What happens to p?
import numpy as np

rng = np.random.default_rng(0)
a, b, n = 15, 23, 200
pool = np.r_[np.ones(a + b), np.zeros(2 * n - a - b)]
gaps = []
for _ in range(5000):
    rng.shuffle(pool)
    gaps.append(abs(pool[:n].sum() - pool[n:].sum()))
print("p =", (np.array(gaps) >= b - a).mean())
```

About one time in four. That's no proof of anything.

~ p-value | Move the result out until p falls below 0.05 | How rare is this by chance?

### What p is not

- Not the chance that the buttons are equal.
- Not the size of the effect: with a million visitors, a useless 0.01% also gives a tiny p.
- Not a wall at 0.05: 0.049 and 0.051 say the same.

So always report the **effect with its interval**, and p beside it.

? p = 0.03 means…

- If there were no difference, a gap this large would come up 3% of the time

* The new button is better with 97%
* The effect is 3%
* There's a 3% chance that the test is wrong
  = p starts from “no difference” and speaks about the data. It never tells how likely an idea is.

## 13 | An A/B test, done properly

: Decide first | One main number, such as orders per visitor, and the smallest change worth having.
: Work out the size | From 10% to 12% needs about 3,800 visitors in each group. Half the change needs four times as many.
: Split by person | Not by visit, or the same person sees both versions.
: Wait | Until the planned size and full weeks are reached. Weekends differ.
: Decide | Effect, interval, and what else moved, such as returns or complaints.

```run Peek only once, at the end. How often is there a false alarm then?
import numpy as np

rng = np.random.default_rng(0)

def false_alarm(looks):
    a, b = rng.random((2, 2000)) < 0.1
    for n in np.linspace(2000 / looks, 2000, looks).astype(int):
        p = (a[:n].mean() + b[:n].mean()) / 2
        z = abs(a[:n].mean() - b[:n].mean()) / np.sqrt(2 * p * (1 - p) / n)
        if z > 1.96:
            return True
    return False

print(np.mean([false_alarm(10) for _ in range(2000)]))
```

Both groups are equal, and still nearly one test in five “finds” something if you look ten times. That's what **peeking** does.

~ ab-test | Find a size that notices a small lift | Power and sample size

> Run an A/A test first: two equal groups. If it shows a difference, your splitting or counting is broken.

? Your test shows p = 0.04 on day 2 of 14. What do you do?

- Go on to the planned end

* Stop and launch
* Stop and drop the idea
* Add a third group
  = Early results jump about. Whoever stops at the first good moment collects false winners.

# 7

tasks: pb-early-features

## 12 | Together isn't because

Correlation says how well a straight line describes two columns: from −1 through 0 to 1. It's blind to two things: curves, and causes.

```run What's the correlation of x with x**2? Look at the picture in your head first.
import numpy as np

x = np.arange(-5, 6)
print(round(np.corrcoef(x, 2 * x + 1)[0, 1], 2))
print(round(np.corrcoef(x, x**2)[0, 1], 2))
```

x² is completely decided by x, and the correlation is 0. **Always draw the data.**

~ correlation | Make a clear pattern with a correlation near 0 | What r sees and doesn't

When A and B move together, there are four stories: A causes B, B causes A, something else causes both, or it's chance. Children with larger shoes read better: age causes both.

### Finding causes

- **Experiment**: let chance decide who gets it. Then nothing else can differ on average.
- **Without an experiment**: compare like with like, for example only children of the same age. That only removes what you thought of and measured.
- **A lucky accident**: a rule that starts at a line, such as a bonus from 60 marks on. Those with 59 and 61 are nearly the same people.

? Users with notifications on stay longer. Does switching them on for everybody keep people?

- Unknown: people who like the app also switch them on

* Yes, clearly
* No, clearly
* Yes, by the same amount
  = Liking the app may cause both. Let chance decide for a part of your users and compare.

## 13 | Reading a regression

A regression with several columns answers: how does y change with this one, **if the others stay the same**?

```run Leave out `age`. What does the weight for `shoe` say then?
import numpy as np

rng = np.random.default_rng(0)
age = rng.uniform(5, 15, 500)
shoe = age * 1.2 + 20 + rng.normal(0, 1, 500)
reading = age * 6 + rng.normal(0, 5, 500)
X = np.column_stack([np.ones(500), shoe, age])
print(np.linalg.lstsq(X, reading, rcond=None)[0].round(1))

````
With age in the model, shoes hardly matter, just as it should be. Without it, shoes take the credit.

- **Leaving out** a common cause makes the rest lie.
- **Putting in** a consequence also makes it lie: to judge a course, don't hold “feels prepared” fixed, since the course works through it.
- R² says how much of the spread is explained. It never says that the model is right.

### Look at what's left over
Plot the misses against the prediction. A cloud is good. A curve means the line is the wrong shape. A funnel means the spread grows, and your intervals are too narrow somewhere.

? You add a useless random column to a regression. What happens to R² on the same data?
* It goes up a little, or stays
- It goes down
- It becomes 0
- It jumps to 1
= More columns never fit the training data worse. Compare on new data, or use adjusted R².

# 8
tasks: pb-bootstrap pb-median
## 12 | Pull yourself up
How unsure is a **median**? Or the 95th percentile of waiting times? For the mean there's a formula, for most other things there isn't a handy one. The **bootstrap** needs none: treat your sample as the world, and draw from it again and again, **with** putting back.

```run Swap np.median for the 90th percentile: lambda v: np.percentile(v, 90).
import numpy as np

rng = np.random.default_rng(0)
waits = np.array([2, 3, 3, 4, 5, 5, 6, 8, 9, 12, 15, 31])
again = [np.median(rng.choice(waits, len(waits))) for _ in range(5000)]
print(np.median(waits), np.percentile(again, [2.5, 97.5]))
````

Each round leaves some values out and takes others twice. How much the median moves from round to round shows how much it would move with other customers.

Without putting back, every round would hold the same values and give the same median. That's the whole trick.

### What it can't do

- It can't invent what the sample never saw. The maximum is the classic failure.
- Rows that belong together must be drawn together: draw **customers**, not clicks.
- Ten values stay ten values.

? Why does the bootstrap draw with putting back?

- So that each round differs, as another sample would

* To save time
* To get larger samples
* To remove outliers
  = Without it, each round is the same set in another order.

## 11 | Resampling for models

Your model has 84% accuracy on 200 test rows, a colleague's has 82%. Is yours better? Resample the test rows, **the same ones for both models**, and count how often yours wins.

```run Use 2,000 rows in place of 200. How sure are you then?
import numpy as np

rng = np.random.default_rng(1)
n = 200
hard = rng.random(n)
mine = hard < 0.84 + rng.normal(0, 0.05, n)
theirs = hard < 0.82 + rng.normal(0, 0.05, n)
rows = rng.integers(0, n, (4000, n))
gap = mine[rows].mean(axis=1) - theirs[rows].mean(axis=1)
print(mine.mean(), theirs.mean(), "mine wins in", (gap > 0).mean())
```

Using the same rows for both matters: a hard question is hard for both, and that part cancels.

**Permutation tests** ask the opposite: shuffle the labels, so nothing can be learned, and see how often a gap this large appears.

**Bagging** is the bootstrap turned into a model: train a tree on each round, and average them. The rows a tree never saw, about 37%, test it for free. That's the out-of-bag score.

? About what share of rows is missing in one bootstrap round?

- 37%

* 0%
* 50%
* 5%
  = The chance to be missed n times is (1 − 1/n)ⁿ, which comes close to 1/e ≈ 0.37.

# 9

tasks: pb-bayes-update

## 13 | Start with what you know

A new seller has 5 of 5 good reviews, another 480 of 500. Who's better? The plain share says 100% against 96%. Your gut disagrees, and it's right: five reviews say little. Bayes turns the gut into numbers: begin with a **prior**, update it with data, get the **posterior**.

```run Give the new seller 50 of 50. Who's ahead now?
from random import Random

rng = Random(0)

def guess(good, bad, prior_good=9, prior_bad=1):
    a, b = good + prior_good, bad + prior_bad
    draws = sorted(rng.betavariate(a, b) for _ in range(20000))
    return round(a / (a + b), 3), round(draws[1000], 3)

print("5 of 5    ", guess(5, 0))
print("480 of 500", guess(480, 20))
```

The prior acts like 10 old reviews, 9 of them good. The first number is the estimate, the second a careful one: we're 95% sure it's better than that. The new seller is at 0.93 with a wide range.

With yes/no data it's this easy: a **Beta** prior, and you simply add the counts. Much data drowns the prior; little data leans on it.

~ bayes | Make the illness rarer and watch the answer | Prior, evidence, posterior

? When does the prior matter most?

- When there's little data

* When there's a lot of data
* Never
* Only when it's 0.5
  = Ten old reviews weigh a lot against 5 new ones, and nothing against 5,000.

## 12 | Decide with a posterior

With draws from the posterior you can answer the questions people really ask: “How likely is B better?” and “What do we lose if we're wrong?”

```run B now has 130 orders. How sure are you, and what's the expected loss?
from random import Random

rng = Random(0)
draws = 20000
a = [rng.betavariate(1 + 100, 1 + 900) for _ in range(draws)]
b = [rng.betavariate(1 + 118, 1 + 882) for _ in range(draws)]
print("B better:", round(sum(y > x for x, y in zip(a, b)) / draws, 2))
print("lost if wrong:", round(sum(max(x - y, 0) for x, y in zip(a, b)) / draws, 4))
```

“B is better with 90%, and if we're wrong, we lose about 0.05 points” is a sentence a manager can act on.

### Shrinking

You have 200 schools, some with 8 students. The best and the worst are always small ones, simply because small groups jump about. A **hierarchical** model pulls each school towards the average of all, small ones more. The ranking gets boring, and right.

- Say your prior openly, and show what another one would give.
- A prior of exactly 0 can never be changed by any evidence. Don't use one.
- Bigger models need sampling tools such as PyMC or Stan. The idea stays the same.

? The best five of 200 schools all have under 15 students. The likely reason?

- Small groups swing more, both up and down

* Small schools are better
* Large schools cheat
* The data is wrong
  = Look at the worst five: they're small as well.

# 10 | Causes Without an Experiment | What to do when you can't let chance decide.

tasks: pb-cost-threshold

## 12 | Before and after isn't enough

A city makes buses free in June, and rides rise by 20%. Because of the price? Perhaps they rise every June. Look at a neighbouring city that changed nothing: its rides rose by 12%. The effect is what's left: 8 points. That's **difference in differences**.

```run The other city rose by 25%. What does that say about free buses?
before = {"free": 100, "other": 80}
after = {"free": 120, "other": 89.6}

change = {city: after[city] / before[city] - 1 for city in before}
print({city: f"{c:.0%}" for city, c in change.items()})
print(f"because of the price: {change['free'] - change['other']:.0%}")
```

It rests on one belief: without the change, both would have moved **alike**. You can't prove it, but you can look at the years before. If the two lines ran side by side then, it's believable.

- **Matching**: for each person who took the course, find one who didn't and is as similar as possible.
- **A sharp line**: help for families below a certain income. Compare those just below with those just above.
- **A lottery**: too many applicants, and chance chose. An experiment for free.

? What must hold for difference in differences?

- Without the change, both groups would have moved alike

* Both groups start at the same level
* Both groups are equally large
* The change came by surprise
  = Levels may differ. It's the movement that has to be comparable.

## 11 | Draw who causes what

Before you choose the columns for a regression, draw arrows: what causes what?

- **Fork**: age → shoes, age → reading. Hold age fixed, or shoes will seem to matter.
- **Chain**: course → practice → marks. To judge the course, don't hold practice fixed: that's how it works.
- **Collision**: talent → famous ← luck. Among famous people, talent and luck seem to exclude each other, though they don't.

```run Look at all people, without the filter. What's the correlation then?
import numpy as np

rng = np.random.default_rng(0)
talent, luck = rng.normal(size=(2, 10000))
famous = talent + luck > 2
print(round(np.corrcoef(talent[famous], luck[famous])[0, 1], 2))
```

Choosing whom you look at has made a link out of nothing. The same happens when you study only customers who stayed, or only applicants who were hired.

> “Put everything into the model” is bad advice. A column that comes _after_ the cause can spoil the answer.

? You study only hired people and find: better marks go with worse interviews. Why?

- You had to be good in at least one of the two to be hired

* Good students interview badly
* Interviews are useless
* The marks are wrong
  = Hiring is a collision of both. Among the rejected are those who were weak in both, and you never see them.
