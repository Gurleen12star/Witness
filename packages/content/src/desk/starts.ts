import type { Block } from "@witness/shared";
import { cell, formula, lab, lesson, list, p, py, quiz, steps, tip, warn } from "./kit.js";
import { OUTLINES, type Outline } from "./outlines.js";
import { checkLesson, labLesson, meaning, sec, watchEnglish } from "./parts.js";

/**
 * The first module of courses whose other modules are still being written, so every course has a
 * place to start: one theory lesson, one lab in the editor, a check and three tasks.
 */

const NO_HINDI =
  "We haven't found a Hindi video on this that we could open and check, so there's only the English one for now.";
const NO_VIDEO =
  "We haven't found a video on this that we could open and check. We'd rather give you no link than a wrong one.";
const video = (title: string, by: string, url: string): Block[] => [
  watchEnglish([title, by, url]),
  p(NO_HINDI),
];
const noVideo: Block[] = [p(NO_VIDEO)];

const devTools = [
  lesson("ai-tools-1-l1", "Talk to the computer by typing", 22, [
    sec("question", "Why does everyone in tech stare at a black window?"),
    p(
      "With the mouse you can rename one file. With one typed line you can rename a thousand, put it in a file, and do it again tomorrow. And the server your model will run on has no screen at all: typing is the only way in.",
    ),
    sec("simple", "You are always somewhere"),
    p(
      "Think of a building with rooms inside rooms. The terminal is you, standing in one room. You can ask where you are, look around, walk into a room, or go back up.",
    ),
    list([
      "`pwd` — where am I? (print working directory)",
      "`ls` — what's in this room? `ls -la` also shows hidden things, with sizes and owners.",
      "`cd projects` — walk in. `cd ..` — go up one. `cd ~` — go home.",
      "`mkdir data` — build a room. `touch notes.txt` — put in an empty file.",
      "`cat notes.txt` — read a file. `head -5 marks.csv` — only its first five lines.",
      "`cp a.txt b.txt` copies, `mv a.txt b.txt` moves or renames, `rm a.txt` deletes.",
    ]),
    warn(
      "`rm` has no recycle bin. `rm -r folder` deletes everything in it at once. Always run `ls` with the same path first and read what it shows.",
    ),
    sec("hand", "Paths, on paper"),
    p("You're in `/home/asha/projects`. Where does each of these lead?"),
    list([
      "`data/marks.csv` → `/home/asha/projects/data/marks.csv`. It doesn't begin with `/`, so it starts from where you are: a **relative** path.",
      "`/data/marks.csv` → exactly that, from the top: an **absolute** path. It has nothing to do with your project.",
      "`../notes.txt` → `/home/asha/notes.txt`. `..` is one room up.",
    ]),
    p(
      "Most “No such file” errors of beginners are only this: the program was started from another room than they thought.",
    ),
    sec("simple", "Small tools, joined by pipes"),
    p(
      "Each tool does one thing. The sign `|` hands the output of one to the next, like people passing buckets.",
    ),
    py(
      "cat visits.log | grep ERROR | sort | uniq -c | sort -rn | head -3",
      "Reads the log, keeps error lines, puts the same ones together, counts them, and shows the three most frequent",
    ),
    p(
      "`> file` writes the output into a file and **replaces** what was there. `>> file` adds at the end.",
    ),
    quiz(
      "ai-tools-1-l1-q1",
      "You're in `/home/asha`. What does `cd ../ravi/data` do?",
      [
        "Goes to /home/asha/ravi/data",
        "Goes to /home/ravi/data",
        "Goes to /ravi/data",
        "An error in every case",
      ],
      1,
      "`..` goes up to /home, then down into ravi and data.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“The disk of a server is full. What do you do?”** `df -h` shows the disks, `du -sh *` the sizes of folders. Go down into the largest one. Look before you delete.",
      '**“How do you find a word in many files?”** `grep -rn "word" folder`.',
    ]),
    sec("notes", "Keep this"),
    list([
      "`pwd`, `ls`, `cd` before anything else.",
      "A path with `/` in front starts at the top, all others where you are.",
      "`|` joins tools, `>` replaces a file, `>>` adds to it.",
    ]),
  ]),
  labLesson(
    "ai-tools-1-l2",
    "Lab: build a tiny terminal",
    25,
    [
      p(
        "Nothing makes paths clearer than writing them yourself. You'll finish a small terminal in Python with a file system made of a dictionary.",
      ),
      steps(
        [
          "resolve",
          "Turn any path into an absolute one. Split it at `/` and walk: `..` takes the last part away, `.` and empty parts do nothing.",
        ],
        ["Try it", "The program runs a list of commands and prints what a real terminal would."],
        ["Add one", "Write `cat`, which prints a file or a friendly error."],
      ),
      tip("`..` in the top room stays in the top room. Real systems do the same."),
      quiz(
        "ai-tools-1-l2-q1",
        "Why must a web server be careful with `..` in a file name?",
        [
          "It's slow",
          "Someone could climb out of the public folder and read private files",
          "It isn't allowed in names",
          "It makes files larger",
        ],
        1,
        "It's called path traversal, and it's one of the oldest attacks.",
      ),
    ],
    "Write `resolve`. All five commands should give a sensible answer.",
    `
FILES = {
    "/home/asha": None,
    "/home/asha/data": None,
    "/home/asha/data/marks.csv": "name,marks\\nasha,91\\nravi,78",
    "/home/asha/notes.txt": "revise paths",
}


def resolve(here, path):
    """The absolute path that this path means when you stand in here."""
    parts = [] if path.startswith("/") else here.strip("/").split("/")
    # Your turn: walk through path.split("/").
    return "/" + "/".join(parts)


def run(here, line):
    command, _, path = line.partition(" ")
    target = resolve(here, path)
    if command == "pwd":
        return here, here
    if command == "cd":
        return (target, "") if FILES.get(target, "") is None else (here, f"cd: no such folder: {path}")
    if command == "ls":
        inside = [name[len(target) + 1 :] for name in FILES if name.startswith(target + "/")]
        return here, "  ".join(sorted(name for name in inside if "/" not in name))
    return here, f"{command}: command not found"


here = "/home/asha"
for line in ("pwd", "ls", "cd data", "ls", "cd ../../asha", "pwd", "cat notes.txt"):
    here, out = run(here, line)
    print(f"$ {line}\\n{out}")
`,
  ),
  checkLesson(
    "ai-tools-1",
    [
      [
        "Which command shows where you are?",
        ["ls", "pwd", "cd", "cat"],
        1,
        "Print working directory.",
      ],
      [
        "`python train.py > log.txt` runs twice. What's in log.txt?",
        ["Both runs", "Only the second run", "Only the first run", "Nothing"],
        1,
        "`>` replaces the file each time. `>>` would add.",
      ],
      [
        "Which path is relative?",
        ["/usr/bin", "~/data", "data/marks.csv", "/data"],
        2,
        "It has no `/` or `~` in front, so it starts where you are.",
      ],
    ],
    [
      [
        "A friend's program says “No such file: data/marks.csv”, but the file is there. What do you check?",
        [
          [
            "From which folder it was started",
            "which folder",
            "where",
            "pwd",
            "started",
            "working directory",
            "current",
          ],
          [
            "The path is relative to that folder",
            "relative",
            "absolute",
            "starts from",
            "from there",
            "path",
          ],
        ],
        "I'd check from which folder the program was started, with pwd. The path is relative, so it's looked up from there and not from where the script lies. I'd either change into the project's folder first or build the path from the script's own place.",
      ],
    ],
    video(
      "Course overview and the shell",
      "MIT, The Missing Semester",
      "https://missing.csail.mit.edu/2026/course-shell",
    ),
  ),
];

const series = [
  lesson("ai-ts-1-l1", "What a series is made of", 24, [
    sec("question", "The canteen sold 412 plates yesterday. Is that a lot?"),
    p(
      "You can't say without its history. Perhaps it was a Monday, and Mondays are always full. Perhaps sales have grown all year. A time series is a row of values **in order of time**, and its first rule is that the order carries the meaning. Shuffle the rows of a normal table and nothing is lost. Shuffle a series and everything is.",
    ),
    sec("simple", "Three layers"),
    list([
      "**Trend:** the slow direction. More students, more plates.",
      "**Season:** a pattern that repeats with a fixed length: every 7 days, every 12 months. Diwali isn't quite one, because its date moves.",
      "**What's left:** rain, a cricket match, chance. Nobody can predict it from the past alone.",
    ]),
    formula("value = trend + season + rest"),
    p(
      "Sometimes the weekends don't fall by 50 plates but by 20 per cent. Then the layers are multiplied, not added. A trick: take the logarithm of the values, and multiplied layers become added ones.",
    ),
    sec("hand", "Take a week apart"),
    p("Two weeks of sales, Monday to Sunday: 60 52 50 51 55 30 24, then 67 59 57 58 62 37 31."),
    list([
      "Average of week 1: 322 ÷ 7 = 46. Average of week 2: 371 ÷ 7 = 53. The trend grows by 7 plates a week, so by 1 a day.",
      "Monday is 60 − 46 = +14 above its week's average, and in week 2 it's 67 − 53 = +14 again. That's the season.",
      "Nothing is left here: we made it so. In real data, the rest is what you study next.",
    ]),
    cell(
      `
sales = [60, 52, 50, 51, 55, 30, 24, 67, 59, 57, 58, 62, 37, 31]
weeks = [sales[i : i + 7] for i in range(0, 14, 7)]
levels = [sum(week) / 7 for week in weeks]
print("weekly level:", levels)
for day, name in enumerate("Mon Tue Wed Thu Fri Sat Sun".split()):
    print(name, [round(week[day] - level, 1) for week, level in zip(weeks, levels)])
`,
      "Raise one Friday to 95, as if there had been a college festival. Which numbers change, and why more than one?",
    ),
    sec("graph", "Time only runs forward"),
    lab(
      "backtest",
      "Move the cut. Everything right of it is the future: watch which method guesses it best.",
      "A series, a cut, and forecasts made only from what came before.",
    ),
    meaning(
      ["The line left of the cut", "What was known on that day. A method may only look here."],
      ["The gap right of the cut", "The error. It usually grows the further ahead you look."],
      ["Waves of equal length", "The season. Count the days from top to top."],
    ),
    sec("limits", "Traps"),
    list([
      "Missing days that aren't in the table at all. A closed Sunday must be a 0 or a gap, or all following days shift.",
      "Splitting at random into training and test. The model then learns from tomorrow to predict today.",
      "Two series that both grow look related. Ice cream sales and phone sales both rise, and neither causes the other.",
    ]),
    quiz(
      "ai-ts-1-l1-q1",
      "Hourly data of a website, with a pattern each day and one each week. How long are its two seasons, in rows?",
      ["7 and 12", "24 and 7", "24 and 168", "60 and 24"],
      2,
      "One row per hour: a day is 24 rows, and a week 7 × 24 = 168.",
    ),
    sec("notes", "Keep this"),
    list([
      "Order carries the meaning. Never shuffle.",
      "Trend, season, rest.",
      "Subtract the level of the week to see the season.",
    ]),
  ]),
  labLesson(
    "ai-ts-1-l2",
    "Lab: take a series apart",
    28,
    [
      p(
        "120 days of a canteen, with a trend, a week and some noise. You know what's inside, because the program made it. So you can check how close you come.",
      ),
      steps(
        [
          "Trend",
          "A moving average over exactly one season (7 days), centred on each day. Every weekday is in it once, so the season cancels out.",
        ],
        ["Season", "Subtract the trend, then average all Mondays, all Tuesdays and so on."],
        ["Rest", "What remains. Its spread should be near the 3 that we put in."],
      ),
      warn(
        "A moving average over 5 or 10 days doesn't cancel a week. Try it and look at the rest.",
      ),
      quiz(
        "ai-ts-1-l2-q1",
        "Why are the first and last three days without a trend?",
        [
          "They're bad data",
          "The centred window would need days before the start and after the end",
          "To save time",
          "The season is missing there",
        ],
        1,
        "For forecasts that's a real problem: the end of the series is what matters most. Later methods look only back.",
      ),
    ],
    "Write `trend_of` and `season_of`. The rest should have a spread near 3.",
    `
import numpy as np

rng = np.random.default_rng(4)
days = np.arange(120)
true_season = np.array([14, 6, 4, 5, 9, -16, -22])
sales = 200 + 0.5 * days + true_season[days % 7] + rng.normal(0, 3, 120)


def trend_of(series, length):
    """The centred moving average, with nan where the window doesn't fit."""
    # Your turn.
    return np.full(len(series), series.mean())


def season_of(series, trend, length):
    """One number for each place in the season, adding up to 0."""
    # Your turn: use np.nanmean over the days that share a place.
    return np.zeros(length)


trend = trend_of(sales, 7)
season = season_of(sales, trend, 7)
rest = sales - trend - season[days % 7]
print("growth a day :", round((trend[116] - trend[3]) / 113, 2), "(we put in 0.5)")
print("season found :", np.round(season, 1))
print("season put in:", true_season)
print("spread left  :", round(float(np.nanstd(rest)), 1), "(we put in 3)")
`,
  ),
  checkLesson(
    "ai-ts-1",
    [
      [
        "Which moving average removes a weekly pattern from daily data?",
        ["3 days", "7 days", "10 days", "12 days"],
        1,
        "Each weekday must be in it equally often.",
      ],
      [
        "Sales in December are always double the yearly average, however large that is. The layers are…",
        ["added", "multiplied", "random", "missing"],
        1,
        "A fixed factor, not a fixed number.",
      ],
      [
        "Why never shuffle a series before splitting it?",
        [
          "It's slow",
          "The model would learn from the future",
          "Pandas can't",
          "The graph looks bad",
        ],
        1,
        "Then the test is far too kind.",
      ],
    ],
    [
      [
        "Your chart of daily orders falls sharply every seventh day. Is something wrong? What do you do?",
        [
          ["It's probably a weekly pattern", "week*", "season*", "sunday", "closed", "pattern"],
          [
            "Compare with the same weekday, or remove the season",
            "same day",
            "same weekday",
            "last week",
            "compare",
            "remove",
            "subtract",
            "average",
          ],
        ],
        "Probably not: every seventh day is a weekly season, for example a closed Sunday. I'd compare each day with the same weekday of the weeks before, or subtract the usual weekly pattern, and only then look for a real fall.",
      ],
    ],
    noVideo,
  ),
];

const recsys = [
  lesson("ai-rec-1-l1", "What to show to whom", 24, [
    sec("question", "Ten million videos, one screen. Which ten do you show?"),
    p(
      "Search answers a question. A recommender answers when **nobody asked**. It has a table with a row for each user and a column for each item, and nearly every cell is empty: an active user has seen perhaps 200 of ten million videos. The job is to guess the empty cells, then show the best.",
    ),
    sec("simple", "Three ways to guess"),
    list([
      "**Popular:** show everyone what most people like. Simple, no knowledge of you, and hard to beat at the start.",
      "**By content:** you watched two videos on pointers, so here's a third. It needs a description of the items.",
      "**By people like you:** students who liked what you liked also liked this. It needs no description, only behaviour. It can surprise you.",
    ]),
    sec("simple", "What counts as liking?"),
    list([
      "**Explicit:** stars, a thumb. Clear, but few people give them, and mostly when they're delighted or angry.",
      "**Implicit:** clicked, watched to the end, bought. There's plenty, but it's a hint. A click may be a mistake, and silence may only mean that you never saw it.",
    ]),
    sec("hand", "Guess one cell"),
    p(
      "Asha: Python 5, SQL 4, Design 1. Ravi: Python 5, SQL 5, Design 1, **Docker 5**. Meera: Python 1, SQL 2, Design 5, Docker 1. Will Asha like Docker?",
    ),
    list([
      "Asha and Ravi differ by 0, 1 and 0. Asha and Meera by 4, 2 and 4.",
      "So Ravi is much more like her, and his 5 should count more than Meera's 1.",
      "With weights 1 ÷ (1 + average difference), Ravi gets 0.75 and Meera 0.23. The guess: (0.75 × 5 + 0.23 × 1) ÷ 0.98 = **4.1**.",
    ]),
    sec("limits", "The cold start"),
    p(
      "A new user has no row. A new item has no column: nobody watched it, so nobody is shown it, so nobody watches it. Answers: ask three questions at sign-up (you did that on Witness), start with what's popular in the user's branch, and give each new item a small, fixed share of screens.",
    ),
    warn(
      "A recommender shapes the data it learns from. What it doesn't show can't be liked. After a year, its data says that its first choices were right.",
    ),
    quiz(
      "ai-rec-1-l1-q1",
      "A user never clicked on a course. What does that tell you?",
      [
        "They dislike it",
        "Little: perhaps they never saw it",
        "They finished it",
        "It's a bad course",
      ],
      1,
      "Silence isn't dislike. That's why systems log what was **shown**, not only what was clicked.",
    ),
    sec("interview", "What interviewers ask"),
    list([
      "**“How would you recommend to a new user?”** Popular in their group, a short question, then learn fast from the first clicks.",
      "**“Accuracy went up, but people leave. Why?”** Perhaps it shows ten versions of the same thing. Variety and freshness need their own measures.",
    ]),
    sec("notes", "Keep this"),
    list([
      "Users × items, nearly empty.",
      "Popular first: it's the bar to beat.",
      "Log what was shown.",
      "New users and new items need their own plan.",
    ]),
  ]),
  labLesson(
    "ai-rec-1-l2",
    "Lab: from popular to personal",
    28,
    [
      p(
        "Eight students, eight courses. First the simple bar, then neighbours, then a new student.",
      ),
      steps(
        ["Popular", "Average the ratings that exist. A 0 means “not rated”, not “bad”."],
        ["Alike", "How alike are two students? Compare only the courses that both rated."],
        ["Guess", "Average the ratings of others, weighted by how alike they are."],
      ),
      list([
        "Popular gives everybody the same list.",
        "With neighbours, the web group and the data group get different courses.",
        "For the new student with one rating, it's shaky. That's the cold start.",
      ]),
      quiz(
        "ai-rec-1-l2-q1",
        "What happens if you average with the 0s?",
        [
          "Nothing",
          "Courses that few people rated look bad",
          "Popular courses look bad",
          "An error",
        ],
        1,
        "Missing would be counted as the worst rating. It's the most frequent bug in first recommenders.",
      ),
    ],
    "Write `popular`, `alike` and `guess`. Web and data students should get different lists.",
    `
import numpy as np

COURSES = ["HTML", "React", "CSS", "Node", "Python", "Statistics", "SQL", "ML"]
R = np.array([  # 0 = not rated
    [5, 5, 4, 0, 1, 0, 2, 0],
    [4, 5, 0, 5, 0, 1, 0, 1],
    [5, 0, 5, 4, 2, 0, 0, 1],
    [0, 1, 0, 2, 5, 5, 4, 0],
    [1, 0, 2, 0, 5, 4, 0, 5],
    [0, 2, 1, 0, 4, 0, 5, 5],
    [4, 4, 0, 0, 0, 0, 3, 0],
    [0, 0, 0, 0, 5, 0, 0, 0],  # the new student
], float)


def popular(R):
    """The average rating of each course, over those who rated it."""
    # Your turn.
    return np.zeros(R.shape[1])


def alike(a, b):
    """1 / (1 + the average difference over courses both rated), or 0 if there are none."""
    # Your turn.
    return 1.0


def guess(R, student, course):
    """The others' ratings of this course, weighted by how alike they are."""
    # Your turn. Without anyone to ask, fall back to popular.
    return popular(R)[course]


print("popular:", [COURSES[i] for i in np.argsort(-popular(R))[:3]])
for student, name in ((0, "a web student"), (3, "a data student"), (7, "the new student")):
    new = [c for c in range(8) if R[student, c] == 0]
    best = sorted(new, key=lambda c: -guess(R, student, c))[:2]
    print(f"{name}:", [(COURSES[c], round(guess(R, student, c), 1)) for c in best])
`,
  ),
  checkLesson(
    "ai-rec-1",
    [
      [
        "Which of these is implicit feedback?",
        ["Five stars", "Watching a video to the end", "A thumb up", "A written review"],
        1,
        "It's what people do, not what they say.",
      ],
      [
        "What's the cold start?",
        [
          "A slow server",
          "New users or items without any history",
          "Too much data",
          "An old model",
        ],
        1,
        "Nothing to learn from yet.",
      ],
      [
        "Why begin with “most popular”?",
        [
          "It's personal",
          "It's simple, and it's the bar every model must beat",
          "It needs a GPU",
          "It avoids all bias",
        ],
        1,
        "If a complex model doesn't beat it, you don't need the model.",
      ],
    ],
    [
      [
        "Why does a recommender need to record what it showed, and not only what was clicked?",
        [
          [
            "No click can mean never seen",
            "never saw",
            "not seen",
            "not shown",
            "didn't see",
            "silence",
          ],
          [
            "Otherwise it learns the wrong thing, or can't measure the click rate",
            "wrong",
            "dislike",
            "learn*",
            "rate",
            "measure",
            "negative",
          ],
        ],
        "Because no click can mean two things: the person saw it and wasn't interested, or never saw it. Only a record of what was shown tells them apart. Without it, the model would treat everything it never showed as disliked, and we couldn't work out a click rate.",
      ],
    ],
    video(
      "Lecture: Recommender systems, introduction",
      "MIT Open Learning Library, 6.036",
      "https://openlearninglibrary.mit.edu/courses/course-v1:MITx+6.036+1T2019/courseware/Week12/recommender_systems/",
    ),
  ),
];

const rl = [
  lesson("ai-rl-1-l1", "Learning without being told the answer", 24, [
    sec("question", "Who shows a child how to ride a cycle?"),
    p(
      "Nobody can list the right angle of the handle for each moment. The child tries, falls or doesn't fall, and adjusts. In supervised learning, a teacher gives the right answer for every example. In **reinforcement learning** there's only a reward, often late, and never a word about which move earned it.",
    ),
    sec("simple", "The loop"),
    list(
      [
        "The **agent** sees the **state**: where am I?",
        "It picks an **action**: what do I do?",
        "The **environment** answers with a **reward** and the next state.",
        "Again, until the end of the **episode**.",
      ],
      true,
    ),
    p(
      "What the agent learns is a **policy**: for each state, what to do. A good policy isn't the one with the best next reward but the one with the most reward **in total**.",
    ),
    sec("simple", "Why it's hard"),
    list([
      "**Late rewards.** You lose a chess game at move 40 because of move 12. Which move gets the blame?",
      "**Explore or exploit.** Go to the good dhaba you know, or try the new one? If you never try, you never find a better one.",
      "**It makes its own data.** A bad policy sees only bad situations and learns from those.",
    ]),
    sec("hand", "Rewards later count less"),
    p(
      "We multiply a reward by γ (gamma) for each step we wait for it. With γ = 0.9, 10 points in three steps are worth 10 × 0.9³ = 7.29 today. The sum of all such values is the **return**.",
    ),
    formula("G = r₁ + γ r₂ + γ² r₃ + …"),
    p(
      "Rewards 0, 0, 10 with γ = 0.9: G = 0 + 0 + 8.1 = 8.1. Rewards 2, 2, 2: G = 2 + 1.8 + 1.62 = 5.42. The patient path wins. With γ = 0.3 it's 0.9 against 2.78, and the greedy one wins. γ says how patient you are.",
    ),
    cell(
      `
def total(rewards, gamma):
    value = 0.0
    for reward in reversed(rewards):  # from the back: value = reward + gamma * value
        value = reward + gamma * value
    return value

for gamma in (0.3, 0.6, 0.9, 0.99):
    print(gamma, " patient:", round(total([0, 0, 10], gamma), 2), " greedy:", round(total([2, 2, 2], gamma), 2))
`,
      "At which gamma do both paths become equal? Come closer by trying.",
    ),
    sec("graph", "Watch an agent find its way"),
    lab(
      "q-learning",
      "Let it run for a few episodes, then for a hundred. Where do the numbers appear first?",
      "A small grid, and the value of each move as the agent learns it.",
    ),
    meaning(
      [
        "Numbers near the goal",
        "They come first: the reward spreads backwards, one step each time.",
      ],
      ["Arrows", "The policy: the move with the highest number in each cell."],
      ["Detours that vanish", "The discount: a longer way is worth less."],
    ),
    sec("limits", "Be careful what you reward"),
    p(
      "Agents do what you reward, not what you mean. A cleaning robot that earns points for dirt it picks up may drop it again and pick it up twice. Look at the behaviour, not only at the score.",
    ),
    quiz(
      "ai-rl-1-l1-q1",
      "A delivery robot gets +1 at the goal and nothing else, with γ = 1. It wanders for hours before it arrives. Why?",
      [
        "It's broken",
        "With γ = 1 and no cost for a step, a slow way is worth just as much",
        "The goal is too small",
        "It explores too little",
      ],
      1,
      "A small cost for each step, or γ below 1, makes shorter ways better.",
    ),
    sec("notes", "Keep this"),
    list([
      "State, action, reward, next state.",
      "Maximise the return, not the next reward.",
      "γ is patience.",
      "You get what you reward.",
    ]),
  ]),
  labLesson(
    "ai-rl-1-l2",
    "Lab: write the world yourself",
    28,
    [
      p(
        "Every RL library asks for the same two functions: `reset()` and `step(action)`. You'll write a small world and let three policies walk through it.",
      ),
      steps(
        [
          "step",
          "Move, but stay inside the grid. Each step costs 1, the hole costs 20 and the goal gives 20. Hole and goal end the episode.",
        ],
        ["Return", "Add up the rewards with γ."],
        [
          "Compare",
          "Random, always right-then-down, and your own policy. 500 episodes for the random one.",
        ],
      ),
      list([
        "The random walker is far below 0 on average.",
        "Right-then-down falls into the hole.",
        "Yours should reach about 10.",
      ]),
      quiz(
        "ai-rl-1-l2-q1",
        "Why does `step` return `done`?",
        [
          "For the looks",
          "The agent must know that no reward follows, and the loop must stop",
          "To save memory",
          "It's the reward",
        ],
        1,
        "Without an end, the value of the last state would be guessed from states that never come.",
      ),
    ],
    "Write `step` and a policy that walks around the hole.",
    `
import random

SIZE, START, HOLE, GOAL = 4, (0, 0), (0, 3), (3, 3)
MOVES = {"up": (-1, 0), "down": (1, 0), "left": (0, -1), "right": (0, 1)}


class Grid:
    def reset(self):
        self.at = START
        return self.at

    def step(self, action):
        """Returns (state, reward, done)."""
        # Your turn.
        return self.at, -1, True


def right_then_down(state):
    return "right" if state[1] < SIZE - 1 else "down"


def mine(state):
    # Your turn: around the hole at the top right.
    return "right"


def play(policy, gamma=0.95):
    world, value, weight = Grid(), 0.0, 1.0
    state = world.reset()
    for _ in range(100):
        state, reward, done = world.step(policy(state))
        value += weight * reward
        weight *= gamma
        if done:
            break
    return value


random.seed(1)
walks = [play(lambda state: random.choice(list(MOVES))) for _ in range(500)]
print("random         :", round(sum(walks) / 500, 1))
print("right then down:", round(play(right_then_down), 1))
print("mine           :", round(play(mine), 1))
`,
  ),
  checkLesson(
    "ai-rl-1",
    [
      [
        "What's a policy?",
        [
          "The reward",
          "What the agent does in each state",
          "The rules of the game",
          "The final score",
        ],
        1,
        "A mapping from states to actions.",
      ],
      [
        "Rewards 1, 0, 4 with γ = 0.5. What's the return?",
        ["5", "2", "3", "1"],
        1,
        "1 + 0 + 0.25 × 4 = 2.",
      ],
      [
        "Which of these fits reinforcement learning best?",
        [
          "Sort photos with labels",
          "Learn to steer a boat by trying in a simulator",
          "Group customers",
          "Translate a sentence with examples",
        ],
        1,
        "Actions change what comes next, and only the result is judged.",
      ],
    ],
    [
      [
        "Someone wants to use RL to decide which exam question a student gets next. What would you reward, and what could go wrong?",
        [
          [
            "Learning later, not a click or a right answer now",
            "learn*",
            "later",
            "remember",
            "understand",
            "improve",
            "progress",
            "test",
          ],
          [
            "It may pick only easy questions or keep people busy",
            "easy",
            "game",
            "cheat",
            "trick",
            "only",
            "wrong",
            "busy",
            "clicks",
          ],
        ],
        "I'd reward what the student can still do some days later, for example a test at the end of the week. If I rewarded each right answer, it would soon ask only easy questions. If I rewarded time in the app, it would keep the student busy without teaching anything.",
      ],
    ],
    noVideo,
  ),
];

export const startLessons = [...devTools, ...series, ...recsys, ...rl];

/** An outline whose first modules are written, the rest as planned. */
export const startOf = (
  course: keyof typeof OUTLINES,
  ...written: { id: string }[][]
): Outline => ({
  ...OUTLINES[course],
  foundation: OUTLINES[course].foundation.map(([title, summary], i) => [
    title,
    summary,
    (written[i] ?? []).map((entry) => entry.id),
  ]),
});

export const START_OUTLINES = {
  dev_tools: startOf("dev_tools", devTools),
  time_series: startOf("time_series", series),
  recsys: startOf("recsys", recsys),
  rl: startOf("rl", rl),
};
