# 4

tasks: pb-histogram

## 11 | Many small charts beat one crowded one

Eight cities in one line chart is a plate of noodles. Give each city its own small chart, all with the **same axes**, and the eye compares them in a second. That's called small multiples.

```run Set sharey=False. Which city now looks as strong as Pune, though it isn't?
import matplotlib.pyplot as plt

sales = {"Pune": [40, 44, 51, 60], "Agra": [9, 10, 8, 11], "Kochi": [20, 18, 22, 21], "Surat": [30, 24, 19, 12]}
fig, axes = plt.subplots(1, 4, figsize=(9, 2.4), sharey=True)
for ax, (city, values) in zip(axes, sales.items()):
    for other in sales.values():
        ax.plot(other, color="#d9d9d9", linewidth=1)
    ax.plot(values, color="#ff5a1f", linewidth=2.5)
    ax.set_title(city, loc="left", fontsize=10)
    ax.spines[["top", "right"]].set_visible(False)
plt.tight_layout()
plt.show()
```

The grey lines are the other cities: each small chart shows its own story _and_ where it stands.

- Same axes, or people compare what can't be compared.
- An order with a meaning: by size, by region, and not by the alphabet.
- From about 12 charts on, ask which ones matter, and leave the rest to a table.

? Why should small multiples share their y axis?

- So that the same height means the same value everywhere

* It saves space
* matplotlib needs it
* It makes them prettier
  = With an axis each, a rise from 9 to 11 looks as large as one from 40 to 60.

## 11 | Colour has three jobs

Before you pick a colour, ask what it should say.

- **Which one?** Categories: a few clearly different colours. After about six, nobody can tell them apart.
- **How much?** From light to dark in **one** colour.
- **Which side?** Two colours with a pale middle, for values above and below something, such as profit and loss.

```run Swap "Blues" for "rainbow". Where do you see borders that aren't in the data?
import numpy as np
import matplotlib.pyplot as plt

x, y = np.meshgrid(np.linspace(-2, 2, 60), np.linspace(-2, 2, 60))
plt.figure(figsize=(4, 3))
plt.imshow(np.exp(-(x**2 + y**2)), cmap="Blues")
plt.colorbar(label="Share")
plt.show()
```

A rainbow has bright yellow in the middle and invents edges in a smooth hill.

### One man in twelve

About 8% of men see red and green as nearly the same. So never let colour carry the meaning alone: write the name beside the line, use another shape, or a dashed line. Print the chart in black and white: can you still read it?

> The strongest tool is grey. Draw everything in grey, and the one thing you talk about in colour.

? You show profit and loss for each district on a map. Which colours?

- Two colours that meet in a pale tone at 0

* From light to dark in one colour
* A different colour for each district
* A rainbow
  = The value has two sides and a middle that means something.

# 5

## 12 | A dashboard answers questions

Most dashboards show everything that was easy to count. A good one begins with a person: who opens it, when, and what do they do afterwards? “The shop manager, at 9 in the morning, decides whom to call.”

: One number first | Is today good or bad, compared with what?
: Then the shape | The last four weeks, so today has a neighbour.
: Then where | By city or product, sorted by how much it matters.
: Then the rows | A way down to the orders behind it.

```run Change today to 700. Is that worth a call? Compare with the usual spread.
from statistics import mean, stdev

last_mondays = [1010, 960, 1040, 990, 1005, 970]
today = 905
usual, spread = mean(last_mondays), stdev(last_mondays)
print(f"{today} orders, usual {usual:.0f} ({today / usual - 1:+.0%})")
print("Look into it" if abs(today - usual) > 2 * spread else "A normal day")
```

“905 orders” says nothing. “905, usually 996 on a Monday” says a lot. Compare Mondays with Mondays, and give people a feeling for what's normal.

! Never show a number without its time and its definition. Two teams with two versions of “active users” will argue for an hour.

? What should be decided first for a new dashboard?

- Who uses it and what they'll do with it

* The colours
* The tool
* The number of charts
  = A chart that changes nobody's next step can go.

## 11 | Quick to read, hard to break

People look at a dashboard for a few seconds. Help them.

- **Top left** is read first: the most important number goes there.
- **Five to seven** elements on one screen. For more, make a second page for another question.
- **Titles that say something**: “Late orders are rising in the west” in place of “Orders by region and time”.
- **The same thing looks the same**: Pune is orange in every chart, or in none.

### The boring half

A dashboard that shows yesterday's numbers as today's is worse than none. So write on it when the data was last loaded, and make it turn grey if that's too long ago.

```run Set the last load to 20 hours ago. What should the page say?
from datetime import datetime, timedelta

now = datetime(2026, 3, 2, 9, 0)
loaded = now - timedelta(hours=2)
age = now - loaded
print(f"Data from {loaded:%d %b, %H:%M}")
print("STALE: don't decide on this" if age > timedelta(hours=12) else "Up to date")
```

Check the numbers against a second source before the first launch. One wrong total, and nobody will believe the others for a year. And look once in a quarter at who still opens it. Delete what nobody misses.

? The load failed last night. What should the dashboard do?

- Show clearly that the numbers are old

* Show them as always
* Show 0
* Fill in an estimate
  = Old numbers are fine as long as they say so. 0 looks like a disaster.

# 6

tasks: pb-nice-ticks

## 11 | How charts lie

Hardly anyone lies with false numbers. They lie with true ones.

```run Set the lower limit to 0. How large is the difference really?
import matplotlib.pyplot as plt

fig, ax = plt.subplots(figsize=(4, 2.6))
ax.bar(["Ours", "Theirs"], [98, 95], color=["#ff5a1f", "#bdbdbd"])
ax.set_ylim(94, 98.5)
ax.set_title("Satisfied customers, in %", loc="left")
plt.show()
print("ratio of the bars:", (98 - 94) / (95 - 94), " ratio of the numbers:", round(98 / 95, 2))
```

A bar says its value by its **length**. Cut off the bottom, and 3% look like four times as much. A line may start elsewhere, since it speaks through its slope, but say so.

- **Two y axes**: by stretching one, you can make any two lines cross wherever you like.
- **Picking the start**: “up 40% since April”, when April was the worst month in years.
- **Areas**: a circle with twice the width has four times the area.
- **Adding up over time**: a running total always rises, also when sales die.

? Which chart must start at 0?

- A bar chart

* A line chart of temperatures
* A scatter plot
* None ever
  = The length of a bar is its message. If a part is missing, the message is false.

## 10 | Say what you don't know

An honest chart answers the questions a careful reader has.

- **How many?** “80% prefer it” from 5 people is a different thing from 5,000. Write n beside it.
- **Compared with what?** A number alone is neither good nor bad.
- **What's missing?** Shops that closed don't stand in the list of shops.
- **How sure?** Show the range and not only the middle.

```run Give the first course 400 votes. Do you still doubt it?
from math import sqrt

for name, yes, n in [("New course", 9, 10), ("Old course", 410, 500)]:
    share = yes / n
    edge = 1.96 * sqrt(share * (1 - share) / n)
    print(f"{name}: {share:.0%} of {n}, from {share - edge:.0%} to {min(1, share + edge):.0%}")
```

90% beats 82% on the slide. With the ranges beside it, nobody knows which is better.

### A test before you send it

Show the chart to someone for five seconds and take it away. Ask what they saw. If they tell you something that isn't true, the chart is wrong, whatever the numbers say.

> Per person, per order, per km: ask whether a total should be a rate. The largest state always leads a list of totals.

? “Uttar Pradesh has the most road accidents of all states.” What's missing?

- The rate, such as per vehicle or per person

* A pie chart
* More states
* The colours of the map
  = It's also among those with the most people and vehicles. Totals mostly show size.

# 7

## 12 | One chart, one sentence

A report isn't the diary of your work. It answers a question. Start with the **answer**, then show why it's true, then say what should happen.

Take a chart named “Complaints by month”. The reader has to find out alone why it's there. Now name it “Complaints doubled after we changed the courier in May”, draw a line at May, and turn the rest grey. Same data, and nobody has to search.

```run Rewrite the title so that it says what to do.
import matplotlib.pyplot as plt

months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"]
values = [20, 22, 19, 21, 34, 41, 43]
fig, ax = plt.subplots(figsize=(6, 3))
ax.bar(months, values, color=["#cfcfcf"] * 4 + ["#ff5a1f"] * 3)
ax.set_title("Complaints doubled after we changed the courier in May", loc="left", fontsize=11)
for i, v in enumerate(values):
    ax.text(i, v + 0.8, v, ha="center", fontsize=9)
ax.set_yticks([])
ax.spines[["top", "right", "left"]].set_visible(False)
plt.show()
```

: Where are we? | “Complaints were steady at 20 a month.”
: What changed? | “Since May, there are 40.”
: So what? | “Four of five are about late parcels. Let's talk to the courier this week, or go back.”

! “After” isn't “because”. If you only know the order of things, say so, and say how you'd find out.

? Which title helps most?

- “Two thirds of refunds come from one product”

* “Refunds by product, 2026”
* “Analysis of refunds”
* “Figure 3”
  = It tells the finding. The chart then has one job: to show that it's true.

## 11 | Know who listens

The same finding needs three forms.

- **The manager** has two minutes: the answer, the money, the decision you need.
- **The team** has twenty: how you know, what you ruled out, what remains open.
- **The next analyst** needs everything: data, code, definitions.

```run Cut it to 20 words without losing the number and the request.
text = "Late parcels cost us 1,200 customers a year. If we go back to the old courier, we keep about half. I need your yes by Friday."
print(len(text.split()), "words")
```

Write the two-minute version first. If you can't, you don't yet know what you found.

### In front of people

Put up one chart at a time. Say what the axes are before you say what's interesting: “Each dot is a shop, to the right are the large ones.” Then be silent for three seconds, so they can look.

When someone asks what you don't know, say “I don't know, I'll tell you tomorrow.” It's the sentence that makes them believe the rest.

> Bring the one chart that speaks **against** you, and explain it before somebody else finds it.

? You have two minutes with the head of the company. How do you begin?

- With the decision you need, and what it's worth

* With how you cleaned the data
* With the history of the project
* With your best chart
  = If only one sentence gets through, it should be that one.

# 8

## 11 | When a chart should move

Interaction is worth it if the reader has questions you can't know: “And my city?” It isn't, if it only hides what you should have decided. Most people never click.

: Overview first | The whole picture, without a click.
: Zoom and filter | Down to what they care about.
: Details on demand | The exact value under the pointer.

```run Add a third city to the data, then ask for it.
sales = [("Pune", "Mar", 60), ("Agra", "Mar", 11), ("Pune", "Apr", 66), ("Agra", "Apr", 9)]

def view(city=None):
    rows = [r for r in sales if city in (None, r[0])]
    return {"rows": len(rows), "total": sum(r[2] for r in rows)}

print(view())
print(view("Agra"))
```

Every interactive chart is this: one table, a **state** (what's chosen), and a drawing made from both. Libraries such as Plotly, Altair or Vega do the drawing: `px.line(df, x="month", y="sales", color="city")` gives you hover and zoom for free.

- Put the most useful choice in as the default.
- Show what's filtered, and offer a way back.
- Nothing important may hide in a tooltip: phones have no pointer.

? What belongs in the first view, before any click?

- The main finding

* An empty chart with filters
* A help text
* All the data points with labels
  = Most readers never touch the controls.

## 11 | Fast and open to all

100,000 dots as SVG make the browser cry: each one is an element of the page. Draw on a canvas, or send fewer points. Nobody sees more than the screen has pixels.

```run Use 50 boxes. Does the picture lose anything that matters?
import numpy as np

rng = np.random.default_rng(0)
x, y = rng.normal(size=(2, 100_000))
counts, _, _ = np.histogram2d(x, y, bins=30)
print("dots:", len(x), " boxes:", int((counts > 0).sum()))
print("densest box:", int(counts.max()))
```

Boxes with counts also show what dots hide: where a thousand of them lie on top of each other.

### Everyone's chart

- Every control works with the **keyboard**, and shows where you are.
- Text is large enough and has contrast; colour is never the only sign.
- There's a **table** with the same numbers, or a sentence that says what the chart shows. A screen reader can't read a picture.
- Movement stops for people who asked their system for less of it.

> Animate only what changes, and let it take less than half a second. A chart that dances is a chart nobody can compare.

? 200,000 points make your scatter plot slow. What's a good first step?

- Count them in small boxes and colour these

* Buy faster laptops for the readers
* Show only the first 1,000
* Use larger dots
  = The first 1,000 may be special in some way. Boxes keep the whole shape.

# 9

## 12 | Draw the doubt

“Sales next month: 540” will be wrong. “Between 480 and 610” can be right. Show the range, and people plan for it.

```run Widen the range as time goes on: multiply 25 by the square root of the month.
import numpy as np
import matplotlib.pyplot as plt

past = np.array([420, 450, 470, 465, 500, 520])
months = np.arange(6, 10)
middle = 520 + 15 * np.arange(1, 5)
edge = 25 * np.arange(1, 5)
fig, ax = plt.subplots(figsize=(6, 3))
ax.plot(range(6), past, color="#333")
ax.fill_between(months, middle - edge, middle + edge, color="#ff5a1f", alpha=0.25, label="8 of 10 months")
ax.plot(months, middle, color="#ff5a1f", linestyle="--")
ax.legend(frameon=False, loc="upper left")
plt.show()
```

- Say what the band means: 80%, 95%, or simply the smallest and the largest?
- Error bars are the most misread thing in science. One standard deviation, a standard error and a 95% interval look the same and differ by a factor of ten. **Write it on the chart.**
- Two bands that overlap a little may still differ clearly. Better show the **difference** with its own range.

? A chart shows bars with “error bars” and no further word. What's the trouble?

- Nobody knows whether they show people's spread or the doubt about the mean

* They should be red
* They're too long
* Bars can't have error bars
  = Spread of the data and doubt about the average are very different sizes.

## 11 | Chances people understand

“30% chance of rain”: a third of the area, a third of the day, or three days out of ten like this one? People do far better with **counts**.

```run Make it 1 in 1,000 who are ill. What does a positive test mean then?
people, ill_rate, finds, false_alarm = 1000, 0.01, 0.9, 0.05
ill = people * ill_rate
right, wrong = ill * finds, (people - ill) * false_alarm
print(f"Of {people} people, {right + wrong:.0f} test positive. {right:.0f} of them are ill.")
```

“The test is 90% accurate” sounds like doom. “Of 58 or 59 with a positive result, 9 are ill” makes everyone calm and right.

### Pictures for chance

- **A hundred little people**, 12 of them coloured.
- **Dots instead of a curve**: 20 dots, each a possible outcome. “In 3 of 20, we miss the date.”
- **A few possible futures** as thin lines, in place of one smooth band.

And always give the base: “doubles your risk” may mean from 1 to 2 in a million.

! Don't hide doubt because it might look weak. People forgive a wide range. They don't forgive a sure number that was wrong.

? “This doubles your risk.” What do you need to know?

- Double of what

* The colour of the chart
* Who paid for the study, and nothing else
* Nothing, it's clear
  = From 1 to 2 in a million hardly matters. From 20% to 40% does.

# 10 | A Chart Clinic | Bad charts on the table: what's wrong, and how to repair them.

## 12 | Seven charts to repair

Take any chart and go through the same list. It takes a minute and finds nearly everything.

: What should I see? | If you can't say it in a sentence, stop here.
: Right form? | Compare: bars. Over time: a line. Two numbers: dots. Parts of a whole: a stacked bar, or a pie with at most three slices.
: Honest? | Bars from 0, fair start, rates where they're needed.
: What can go? | Borders, shadows, a legend for one line, every second number.
: Readable? | Names beside the lines, no text on its side.

```run Sort by the alphabet instead. How long do you need to find the third largest?
import matplotlib.pyplot as plt

share = {"Search": 41, "Friends": 23, "Ads": 17, "Social": 11, "Other": 8}
names = sorted(share, key=share.get)
fig, ax = plt.subplots(figsize=(5, 2.4))
ax.barh(names, [share[n] for n in names], color=["#cfcfcf"] * 4 + ["#ff5a1f"])
for i, n in enumerate(names):
    ax.text(share[n] + 0.6, i, f"{share[n]}%", va="center")
ax.set_xticks([])
ax.spines[["top", "right", "bottom"]].set_visible(False)
ax.set_title("Four in ten find us by search", loc="left")
plt.show()
```

This was a pie with five slices and a legend. Now the names stand at the bars, the values at their ends, and nobody has to compare angles.

? A pie chart has nine slices. What's the best repair?

- A sorted bar chart

* A 3D pie
* More colours
* Two pies
  = Eyes compare lengths well and angles badly.

## 11 | Before you press send

- The title says the finding, and a line below says what's measured, where and when.
- Units are on the axis: ₹ lakh, minutes, %.
- The source and the date stand at the bottom, small.
- Numbers are rounded to what matters: 41%, not 41.27%.
- It works on a phone: no text smaller than about 9 points when it's shown.
- Someone who wasn't there understands it.

```run Round to what you can defend with 230 answers. How many digits are honest?
value = 0.41304
print(f"{value:.5f}  {value:.1%}  {value:.0%}")
people = 230
print(f"one person more or less moves it by {1 / people:.1%}")
```

41.304% from 230 answers pretends to an exactness that isn't there: one single person moves it by nearly half a point.

### Make it repeatable

Draw charts with code, and keep the code beside the picture. In a month somebody will say “the same, but for April”, and you'll need one minute and not a morning. Put your colours, fonts and sizes into one small function, and all charts of a report look like one family.

? Which of these numbers is honest for 41 of 100 answers?

- 41%

* 41.000%
* 0.41000
* “Nearly half”
  = Digits promise precision. With 100 answers, whole percents are already generous.
