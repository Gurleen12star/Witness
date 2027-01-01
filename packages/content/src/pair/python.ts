import type { PairRound } from "./types.js";

export const PYTHON_ROUNDS: PairRound[] = [
  {
    id: "pair-chunks",
    title: "Search Your Own Documents",
    track: "ai_ml",
    language: "python",
    level: "medium",
    about: "Cut text into pieces that overlap, rank them, and say “I don't know”.",
    brief:
      "A college wants a helper that answers from its own rules. Before any language model comes in, the right passage has to be found. Two helpers are there already.",
    code: `import re


def words(text):
    return re.findall(r"[a-z0-9]+", text.lower())


def score(question, passage):
    """How many different words of the question occur in the passage."""
    return len(set(words(question)) & set(words(passage)))
`,
    explain:
      "`words` cuts a text into small-letter words and numbers and drops the punctuation. `score` counts how many *different* words of the question are in the passage, so saying a word three times doesn't help.",
    read: [
      {
        ask: 'What does `words("It\'s 5 PM!")` give?',
        options: [
          '["it", "s", "5", "pm"]',
          '["it\'s", "5", "pm"]',
          '["It", "s", "5", "PM"]',
          '["its", "5", "pm"]',
        ],
        answer: 0,
        why: "Only letters and digits belong to a word, so the apostrophe cuts “it's” in two.",
      },
      {
        ask: 'What does `score("fee fee fee", "The fee is due")` give?',
        options: ["1", "3", "0", "4"],
        answer: 0,
        why: "Both sides become sets, and a set holds “fee” once.",
      },
      {
        ask: "A long passage and a short one have the same score. Which one does `score` prefer?",
        options: [
          "Neither: length isn't looked at",
          "The short one",
          "The long one",
          "The first one",
        ],
        answer: 0,
        why: "It only counts shared words. Long passages therefore win too often, which is one reason to cut them up.",
      },
    ],
    steps: [
      {
        id: "chunks",
        title: "Cut into pieces",
        ask: "Write `chunks(text, size, overlap)`. It returns pieces of `size` words as texts.",
        rules: [
          "Each piece begins with the last `overlap` words of the piece before.",
          "No piece that only repeats what the one before already holds.",
          "An empty text gives an empty list.",
        ],
        piece: "chunks",
        tests: [
          { name: "no overlap", expr: 'chunks("a b c d", 2, 0)', want: '["a b", "c d"]' },
          {
            name: "one word shared",
            expr: 'chunks("a b c d e f", 4, 1)',
            want: '["a b c d", "d e f"]',
          },
          { name: "an empty text", expr: 'chunks("", 4, 1)', want: "[]" },
        ],
        final: [
          {
            name: "a text as long as one piece",
            expr: 'chunks("a b c d", 4, 2)',
            want: '["a b c d"]',
          },
          {
            name: "two words shared",
            expr: 'chunks("a b c d e f", 4, 2)',
            want: '["a b c d", "c d e f"]',
          },
        ],
        offers: [
          {
            say: "Each piece starts `size - overlap` words after the last. All three tests pass.",
            code: `def chunks(text, size, overlap):
    parts = text.split()
    step = size - overlap
    return [" ".join(parts[i:i + size]) for i in range(0, len(parts), step)]
`,
            fault: {
              words: [
                "repeat",
                "last",
                "extra",
                "duplicate",
                "overlap",
                "end",
                "tail",
                "one piece",
                "twice",
              ],
              what: "It goes on until the very last word. With an overlap, that leaves a last piece that holds only words of the piece before.",
              line: 'return [" ".join(parts[i:i + size]) for i in range(0, len(parts), step)]',
              shows: {
                name: "a text as long as one piece",
                expr: 'chunks("a b c d", 4, 2)',
                want: '["a b c d"]',
              },
            },
          },
          {
            say: "Right, the last piece was only a repeat. The loop now stops where nothing new would come.",
            code: `def chunks(text, size, overlap):
    parts = text.split()
    if not parts:
        return []
    step = size - overlap
    last = max(len(parts) - overlap, 1)
    return [" ".join(parts[i:i + size]) for i in range(0, last, step)]
`,
          },
        ],
      },
      {
        id: "best",
        title: "The best passages",
        ask: "Write `best(question, passages, k)`. It returns the `k` best passages, the best first.",
        rules: [
          "Passages that share no word with the question are left out.",
          "With equal scores, the one that came first stays first.",
        ],
        piece: "best",
        tests: [
          {
            name: "the better one first",
            expr: 'best("exam fee date", ["the fee", "exam fee date", "a cat"], 2)',
            want: '["exam fee date", "the fee"]',
          },
          { name: "nothing fits", expr: 'best("fee", ["a cat"], 3)', want: "[]" },
        ],
        final: [
          {
            name: "equal scores keep their order",
            expr: 'best("fee", ["a fee", "z fee", "m fee"], 3)',
            want: '["a fee", "z fee", "m fee"]',
          },
        ],
        offers: [
          {
            say: "I pair each passage with its score and sort from high to low.",
            code: `def best(question, passages, k):
    ranked = sorted(((score(question, p), p) for p in passages), reverse=True)
    return [p for points, p in ranked if points > 0][:k]
`,
            fault: {
              words: ["tie", "equal", "same score", "order", "stable", "alphabet", "first", "key"],
              what: "With equal scores, the pairs are compared by their text, backwards. The order of the documents is lost.",
              line: "ranked = sorted(((score(question, p), p) for p in passages), reverse=True)",
              shows: {
                name: "equal scores keep their order",
                expr: 'best("fee", ["a fee", "z fee", "m fee"], 3)',
                want: '["a fee", "z fee", "m fee"]',
              },
            },
          },
          {
            say: "You're right about equal scores. Now only the score is compared, and Python's sort keeps the rest in order.",
            code: `def best(question, passages, k):
    found = [p for p in passages if score(question, p) > 0]
    return sorted(found, key=lambda p: score(question, p), reverse=True)[:k]
`,
          },
        ],
      },
      {
        id: "answer",
        title: "Answer, or say you don't know",
        ask: "Write `answer(question, documents)`, where documents is a dictionary: name → text.",
        rules: [
          'Return `{"text": …, "source": …}` for the best document.',
          'If nothing fits, the text is "I don\'t know" and the source is None.',
        ],
        piece: "answer",
        tests: [
          {
            name: "finds the source",
            expr: 'answer("library hours", {"rules": "No food", "library": "Library hours: 9 to 5"})',
            want: '{"text": "Library hours: 9 to 5", "source": "library"}',
          },
        ],
        final: [
          {
            name: "nothing fits",
            expr: 'answer("weather", {"rules": "No food"})',
            want: '{"text": "I don\'t know", "source": None}',
          },
          { name: "no documents", expr: 'answer("fee", {})["source"]', want: "None" },
        ],
        offers: [
          {
            say: "It looks for the name with the best score, and only answers if the score isn't 0.",
            code: `def answer(question, documents):
    name = max(documents, key=lambda n: score(question, documents[n]), default=None)
    if name is None or score(question, documents[name]) == 0:
        return {"text": "I don't know", "source": None}
    return {"text": documents[name], "source": name}
`,
          },
        ],
      },
    ],
    close: {
      ask: "A student asks “When must I pay?” and the rules say “The fee is due on 5 July”. What happens here, and how would you improve it?",
      points: [
        {
          label: "no shared word, so nothing is found",
          any: [
            "no word",
            "not found",
            "don't know",
            "doesn't match",
            "no match",
            "zero",
            "different words",
          ],
        },
        {
          label: "embeddings compare meaning",
          any: ["embedding", "vector", "semantic", "meaning"],
        },
        {
          label: "measure it with real questions",
          any: ["test set", "evaluate", "measure", "recall", "real questions", "labelled"],
        },
      ],
      model:
        "“Pay” and “fee is due” share no word, so the score is 0 and the helper says it doesn't know. Embeddings compare meaning instead of letters, and together with word search they find both kinds. I'd first collect about 50 real questions with their right passage, and measure how often it's among the first three, before and after.",
    },
  },
  {
    id: "pair-metrics",
    title: "Is The Spam Filter Any Good?",
    track: "ai_ml",
    language: "python",
    level: "medium",
    about: "Precision and recall, a threshold, and a split that doesn't cheat.",
    brief:
      "A team says that its spam filter is 97 percent right. You've got an hour to find out what that's worth. 1 means spam, 0 means a normal mail.",
    code: `def accuracy(truth, guess):
    return sum(t == g for t, g in zip(truth, guess)) / len(truth)


def decide(scores, threshold):
    """1 for every score that reaches the threshold."""
    return [int(s >= threshold) for s in scores]
`,
    explain:
      "`accuracy` is the share of mails where guess and truth agree. `decide` turns scores between 0 and 1 into yes or no: a score that's equal to the threshold counts as spam.",
    read: [
      {
        ask: "3 of 100 mails are spam. A filter that always says 0: what's its accuracy?",
        options: ["97 percent", "3 percent", "50 percent", "0 percent"],
        answer: 0,
        why: "It's right about all 97 normal mails, and finds no spam at all. So 97 percent alone says nothing.",
      },
      {
        ask: "What does `decide([0.5, 0.49], 0.5)` give?",
        options: ["[1, 0]", "[0, 0]", "[1, 1]", "[True, False]"],
        answer: 0,
        why: "`>=` includes 0.5 itself, and `int` turns True into 1.",
      },
      {
        ask: "`guess` is shorter than `truth`. What does `accuracy` do?",
        options: [
          "It quietly counts the missing ones as wrong",
          "It raises an error",
          "It gives NaN",
          "It ignores the missing ones completely",
        ],
        answer: 0,
        why: "`zip` stops at the shorter list, but the result is divided by all of `truth`. A quiet mistake like that is worth a check at the top.",
      },
    ],
    steps: [
      {
        id: "rates",
        title: "Precision and recall",
        ask: "Write `precision_recall(truth, guess)`. It returns both as a tuple, rounded to two digits.",
        rules: [
          "Precision: of the mails marked as spam, how many really are.",
          "Recall: of the real spam, how much was marked.",
          "Where there's nothing to divide by, the value is 0.0.",
        ],
        piece: "precision_recall",
        tests: [
          {
            name: "everything right",
            expr: "precision_recall([1, 0, 1], [1, 0, 1])",
            want: "(1.0, 1.0)",
          },
          {
            name: "half of each",
            expr: "precision_recall([1, 1, 0, 0], [1, 0, 1, 0])",
            want: "(0.5, 0.5)",
          },
          { name: "nothing marked", expr: "precision_recall([1, 0], [0, 0])", want: "(0.0, 0.0)" },
        ],
        final: [
          {
            name: "careful, and misses a lot",
            expr: "precision_recall([1, 1, 1, 0], [1, 0, 0, 0])",
            want: "(1.0, 0.33)",
          },
          {
            name: "marks nearly everything",
            expr: "precision_recall([1, 0, 0, 0], [1, 1, 1, 0])",
            want: "(0.33, 1.0)",
          },
        ],
        offers: [
          {
            say: "I count hits, false alarms and misses, and divide. Green on all three.",
            code: `def precision_recall(truth, guess):
    hits = sum(t == 1 and g == 1 for t, g in zip(truth, guess))
    marked = sum(truth)
    real = sum(guess)
    precision = hits / marked if marked else 0.0
    recall = hits / real if real else 0.0
    return round(precision, 2), round(recall, 2)
`,
            fault: {
              words: [
                "swap",
                "wrong way",
                "marked",
                "real",
                "other way",
                "exchang",
                "mixed",
                "precision",
                "recall",
                "truth",
              ],
              what: "`marked` adds up the truth and `real` the guesses: precision and recall are exchanged. The tests you were given have equal values, so they can't see it.",
              line: "marked = sum(truth)",
              shows: {
                name: "careful, and misses a lot",
                expr: "precision_recall([1, 1, 1, 0], [1, 0, 0, 0])",
                want: "(1.0, 0.33)",
              },
            },
          },
          {
            say: "Yes, the two sums were exchanged. `marked` now counts the guesses, `real` the truth.",
            code: `def precision_recall(truth, guess):
    hits = sum(t == 1 and g == 1 for t, g in zip(truth, guess))
    marked = sum(guess)
    real = sum(truth)
    precision = hits / marked if marked else 0.0
    recall = hits / real if real else 0.0
    return round(precision, 2), round(recall, 2)
`,
          },
        ],
      },
      {
        id: "threshold",
        title: "Choose the threshold",
        ask: "Write `best_threshold(truth, scores)`. It tries every score as the threshold.",
        rules: [
          "Take the one with the best F1, which is 2 × P × R ÷ (P + R).",
          "With equal F1, take the higher threshold: fewer good mails get lost.",
        ],
        piece: "best_threshold",
        tests: [
          {
            name: "a clean cut",
            expr: "best_threshold([1, 1, 0, 0], [0.9, 0.8, 0.3, 0.1])",
            want: "0.8",
          },
        ],
        final: [
          {
            name: "one spam far down",
            expr: "best_threshold([1, 0, 1], [0.9, 0.5, 0.4])",
            want: "0.4",
          },
          { name: "equal F1", expr: "best_threshold([0, 0], [0.7, 0.2])", want: "0.7" },
        ],
        offers: [
          {
            say: "I go through the scores from high to low, and only change my mind for a better F1. So the higher threshold wins a tie.",
            code: `def best_threshold(truth, scores):
    best, best_f1 = None, -1.0
    for threshold in sorted(set(scores), reverse=True):
        p, r = precision_recall(truth, decide(scores, threshold))
        f1 = 2 * p * r / (p + r) if p + r else 0.0
        if f1 > best_f1:
            best, best_f1 = threshold, f1
    return best
`,
          },
        ],
      },
      {
        id: "split",
        title: "Split without cheating",
        ask: 'Write `split(rows, share)`, where each row has a `"user"`. It returns `(train, test)`.',
        rules: [
          "The first `share` of the users (in order of appearance, rounded down) go to training.",
          "No user may have mails on both sides.",
        ],
        piece: "split",
        tests: [
          {
            name: "four users",
            expr: '[len(part) for part in split([{"user": u} for u in "abcd"], 0.5)]',
            want: "[2, 2]",
          },
        ],
        final: [
          {
            name: "one user wrote most of it",
            expr: '[[r["user"] for r in part] for part in split([{"user": u} for u in "aaab"], 0.5)]',
            want: '[["a", "a", "a"], ["b"]]',
          },
        ],
        offers: [
          {
            say: "The first half of the rows is for training, the rest for testing.",
            code: `def split(rows, share):
    cut = int(len(rows) * share)
    return rows[:cut], rows[cut:]
`,
            fault: {
              words: ["user", "both sides", "leak", "same person", "group", "rows", "cheat"],
              what: "It cuts by rows and not by users. Mails of the same person land on both sides, and the test then measures how well the filter remembers people.",
              line: "cut = int(len(rows) * share)",
              shows: {
                name: "one user wrote most of it",
                expr: '[[r["user"] for r in part] for part in split([{"user": u} for u in "aaab"], 0.5)]',
                want: '[["a", "a", "a"], ["b"]]',
              },
            },
          },
          {
            say: "True, that let the same user into both parts. I now cut the list of users and sort the rows by it.",
            code: `def split(rows, share):
    users = list(dict.fromkeys(row["user"] for row in rows))
    known = set(users[:int(len(users) * share)])
    train = [row for row in rows if row["user"] in known]
    test = [row for row in rows if row["user"] not in known]
    return train, test
`,
          },
        ],
      },
    ],
    close: {
      ask: "The team says 97 percent. What do you report after this hour, and what would you ask them?",
      points: [
        {
          label: "accuracy misleads when spam is rare",
          any: ["rare", "imbalance", "imbalanced", "always", "baseline", "few spam", "3 percent"],
        },
        {
          label: "precision and recall, and which mistake costs more",
          any: ["precision", "recall", "cost", "false alarm", "false positive", "lost mail"],
        },
        {
          label: "how the test data was chosen",
          any: ["split", "leak", "same user", "test data", "test set", "time"],
        },
      ],
      model:
        "With 3 percent spam, 97 percent is what a filter gets that does nothing. I'd report precision and recall at the chosen threshold, and ask which mistake costs more: a lost job offer is worse than one more advert. Then I'd ask how they split the data, whether the same senders are on both sides, and whether the test mails are newer than the training ones.",
    },
  },
  {
    id: "pair-weeks",
    title: "The Weekly Sales Report",
    track: "data_science",
    language: "python",
    level: "easy",
    about: "Sales by week, the change in percent, and the best city.",
    brief:
      "Every Monday, somebody builds the sales report by hand. You're asked to do it in Python, with an assistant, before lunch.",
    code: `from datetime import date, timedelta

SALES = [
    ("2026-07-13", "Pune", 1200),
    ("2026-07-15", "Delhi", 800),
    ("2026-07-21", "Pune", 1500),
]


def total(rows):
    return sum(amount for _, _, amount in rows)
`,
    explain:
      "Each row is a date as text, a city and an amount. `total` unpacks the three and adds up only the last. `timedelta` is imported already, for steps of days.",
    read: [
      {
        ask: "What does `total([])` give?",
        options: ["0", "None", "An error", "[]"],
        answer: 0,
        why: "`sum` of nothing is 0.",
      },
      {
        ask: 'The dates are text. Does `"2026-07-13" < "2026-07-21"` still compare them rightly?',
        options: [
          "Yes, because year, month and day stand in this order with all digits",
          "No, text can't be compared",
          "Only within one month",
          "Only in Python 2",
        ],
        answer: 0,
        why: "In the ISO form, the order of the letters is the order of time. With 13/07/2026, it wouldn't be.",
      },
      {
        ask: "13 July 2026 is a Monday. What does `date(2026, 7, 15).weekday()` give?",
        options: ["2", "3", "Wednesday", "15"],
        answer: 0,
        why: "`weekday()` counts from Monday = 0, so Wednesday is 2. `isoweekday()` would say 3.",
      },
    ],
    steps: [
      {
        id: "weeks",
        title: "Add up by week",
        ask: "Write `by_week(rows)`. It returns a dictionary: the Monday of the week → its total.",
        rules: ["The Monday is written like `2026-07-13`.", "Weeks stand in order of time."],
        piece: "by_week",
        tests: [
          {
            name: "two weeks",
            expr: "by_week(SALES)",
            want: '{"2026-07-13": 2000, "2026-07-20": 1500}',
          },
        ],
        final: [
          {
            name: "a week across two months",
            expr: 'by_week([("2026-07-01", "Pune", 100)])',
            want: '{"2026-06-29": 100}',
          },
          {
            name: "rows in any order",
            expr: "list(by_week(SALES[::-1]))",
            want: '["2026-07-13", "2026-07-20"]',
          },
        ],
        offers: [
          {
            say: "For each date, I go back to the Monday by taking away the weekday. The test passes.",
            code: `def by_week(rows):
    weeks = {}
    for text, _, amount in sorted(rows):
        day = date.fromisoformat(text)
        monday = day.replace(day=day.day - day.weekday())
        key = monday.isoformat()
        weeks[key] = weeks.get(key, 0) + amount
    return weeks
`,
            fault: {
              words: [
                "month",
                "first",
                "july 1",
                "negative",
                "0",
                "timedelta",
                "replace",
                "beginning",
                "start of",
              ],
              what: "`replace` stays within the month. On 1 July, a Wednesday, the day becomes −1 and Python stops with an error.",
              line: "monday = day.replace(day=day.day - day.weekday())",
              shows: {
                name: "a week across two months",
                expr: 'by_week([("2026-07-01", "Pune", 100)])',
                want: '{"2026-06-29": 100}',
              },
            },
          },
          {
            say: "Right, that breaks at the start of a month. `timedelta` steps back over the border.",
            code: `def by_week(rows):
    weeks = {}
    for text, _, amount in sorted(rows):
        day = date.fromisoformat(text)
        monday = day - timedelta(days=day.weekday())
        key = monday.isoformat()
        weeks[key] = weeks.get(key, 0) + amount
    return weeks
`,
          },
        ],
      },
      {
        id: "change",
        title: "The change in percent",
        ask: "Write `change(totals)` for a list of weekly totals. It returns the change to the week before.",
        rules: [
          "In percent, rounded to one digit. The first week has None.",
          "After a week with 0, the change is None as well.",
        ],
        piece: "change",
        tests: [
          { name: "up and down", expr: "change([2000, 1500, 1800])", want: "[None, -25.0, 20.0]" },
          { name: "one week", expr: "change([2000])", want: "[None]" },
        ],
        final: [
          {
            name: "a week without sales",
            expr: "change([100, 0, 50])",
            want: "[None, -100.0, None]",
          },
          { name: "no weeks", expr: "change([])", want: "[]" },
        ],
        offers: [
          {
            say: "I compare each week with the one before it.",
            code: `def change(totals):
    result = [None]
    for before, now in zip(totals, totals[1:]):
        result.append(round((now - before) / before * 100, 1))
    return result
`,
            fault: {
              words: ["zero", "0", "divide", "division", "empty", "without sales", "holiday"],
              what: "After a week with 0 sales, it divides by zero. And no weeks at all still give `[None]`.",
              line: "result.append(round((now - before) / before * 100, 1))",
              shows: {
                name: "a week without sales",
                expr: "change([100, 0, 50])",
                want: "[None, -100.0, None]",
              },
            },
          },
          {
            say: "Yes, a week with nothing sold would stop the report. Both empty cases are covered now.",
            code: `def change(totals):
    result = [None] if totals else []
    for before, now in zip(totals, totals[1:]):
        result.append(round((now - before) / before * 100, 1) if before else None)
    return result
`,
          },
        ],
      },
      {
        id: "city",
        title: "The best city",
        ask: "Write `top_city(rows)`. It returns the city with the highest total.",
        rules: ["With equal totals, the first in the alphabet.", "Without rows, None."],
        piece: "top_city",
        tests: [{ name: "Pune leads", expr: "top_city(SALES)", want: '"Pune"' }],
        final: [
          {
            name: "equal totals",
            expr: 'top_city([("2026-07-13", "Pune", 5), ("2026-07-13", "Agra", 5)])',
            want: '"Agra"',
          },
          { name: "no rows", expr: "top_city([])", want: "None" },
        ],
        offers: [
          {
            say: "I add up by city, then take the smallest of (minus the total, name). That settles ties by the alphabet.",
            code: `def top_city(rows):
    totals = {}
    for _, city, amount in rows:
        totals[city] = totals.get(city, 0) + amount
    return min(totals, key=lambda city: (-totals[city], city), default=None)
`,
          },
        ],
      },
    ],
    close: {
      ask: "Your manager sees “−25 percent” and is alarmed. What do you check before you explain it?",
      points: [
        {
          label: "whether the last week is complete",
          any: ["complete", "unfinished", "full week", "days", "half", "not over"],
        },
        {
          label: "the same week last year, or the season",
          any: ["last year", "season", "holiday", "festival", "same week"],
        },
        {
          label: "which city or product it comes from",
          any: ["city", "product", "where", "break down", "split", "segment"],
        },
        {
          label: "whether data is missing",
          any: ["missing", "late", "data", "import", "not loaded"],
        },
      ],
      model:
        "First, whether the week is over: on a Tuesday, two days stand against seven. Then whether all shops have sent their data. Then the same week last year, since a festival may have moved. If it's real, I split it by city and product, because usually one place explains most of it.",
    },
  },
  {
    id: "pair-customers",
    title: "Clean A Customer List",
    track: "data_science",
    language: "python",
    level: "medium",
    about: "Phone numbers in five styles, and the same person three times.",
    brief:
      "Three shops have joined their customer lists. Phone numbers come in every style, and many people are in there twice. The phone number decides who is who.",
    code: `import re

ROWS = [
    {"name": "Asha", "phone": "+91 87654 32109", "email": "asha@example.com", "seen": "2026-05-01"},
    {"name": "Asha R", "phone": "08765432109", "email": "asha.r@example.com", "seen": "2026-06-10"},
    {"name": "Ravi", "phone": "call me", "email": None, "seen": "2026-06-11"},
]


def digits(text):
    return re.sub(r"\\D", "", text or "")
`,
    explain:
      '`digits` removes everything that isn\'t a digit. `text or ""` means that a missing value (None) gives an empty text and not an error.',
    read: [
      {
        ask: 'What does `digits("+91 87654 32109")` give?',
        options: ['"918765432109"', '"8765432109"', "918765432109 as a number", '"+918765432109"'],
        answer: 0,
        why: "The plus and the spaces go, the 91 stays. And it's still text, so a leading 0 wouldn't be lost.",
      },
      {
        ask: "What does `digits(None)` give?",
        options: ['""', "None", "An error", '"None"'],
        answer: 0,
        why: '`None or ""` is the empty text, and there\'s nothing in it to remove.',
      },
      {
        ask: "Are the first two rows the same person?",
        options: [
          "By phone number yes, by name or email no",
          "No, the names differ",
          "No, the emails differ",
          "That can't be said from the data",
        ],
        answer: 0,
        why: "Both numbers mean 8765432109. The brief says that the phone decides, so that's the rule here.",
      },
    ],
    steps: [
      {
        id: "phone",
        title: "One style for phone numbers",
        ask: "Write `phone(text)`. It returns the ten digits of an Indian mobile number, or None.",
        rules: [
          "A leading +91 or 0 is dropped.",
          "A mobile number has ten digits and begins with 6, 7, 8 or 9. Anything else is None.",
        ],
        piece: "phone",
        tests: [
          { name: "with +91", expr: 'phone("+91 87654 32109")', want: '"8765432109"' },
          { name: "with 0", expr: 'phone("08765432109")', want: '"8765432109"' },
          { name: "no number", expr: 'phone("call me")', want: "None" },
        ],
        final: [
          {
            name: "a number that begins with 9",
            expr: 'phone("+91 98765 43210")',
            want: '"9876543210"',
          },
          { name: "a landline", expr: 'phone("020 2567 1234")', want: "None" },
          { name: "too short", expr: 'phone("98765")', want: "None" },
        ],
        offers: [
          {
            say: "I take the digits, strip the 0 or the 91 in front, and check the length. Three of three pass.",
            code: `def phone(text):
    number = digits(text).lstrip("0")
    if len(number) > 10:
        number = number.lstrip("91")
    ok = len(number) == 10 and number[0] in "6789"
    return number if ok else None
`,
            fault: {
              words: [
                "lstrip",
                "begins with 9",
                "starts with 9",
                "strips",
                "9 itself",
                "characters",
                "removeprefix",
                "98",
              ],
              what: '`lstrip("91")` removes every 9 and 1 in front, not the text “91”. A number such as 98765 43210 loses its own 9.',
              line: 'number = number.lstrip("91")',
              shows: {
                name: "a number that begins with 9",
                expr: 'phone("+91 98765 43210")',
                want: '"9876543210"',
              },
            },
          },
          {
            say: "Right: `lstrip` takes single characters. I now cut off exactly two digits if twelve are there.",
            code: `def phone(text):
    number = digits(text)
    if len(number) == 12 and number.startswith("91"):
        number = number[2:]
    elif len(number) == 11 and number.startswith("0"):
        number = number[1:]
    ok = len(number) == 10 and number[0] in "6789"
    return number if ok else None
`,
          },
        ],
      },
      {
        id: "merge",
        title: "One row for each person",
        ask: "Write `merge(rows)`. It returns a dictionary: phone → the joined row.",
        rules: [
          "The newest value of each field wins, by the date in `seen`.",
          "A field that's empty in the newest row keeps its older value.",
          "Rows without a valid phone are left out.",
        ],
        piece: "merge",
        tests: [
          {
            name: "the newest name",
            expr: '[row["name"] for row in merge(ROWS).values()]',
            want: '["Asha R"]',
          },
          { name: "one person is left", expr: "list(merge(ROWS))", want: '["8765432109"]' },
        ],
        final: [
          {
            name: "an empty email keeps the old one",
            expr: 'merge([ROWS[0], {**ROWS[1], "email": None}])["8765432109"]["email"]',
            want: '"asha@example.com"',
          },
          {
            name: "rows in the wrong order",
            expr: 'merge(ROWS[::-1])["8765432109"]["name"]',
            want: '"Asha R"',
          },
        ],
        offers: [
          {
            say: "I sort by date and let later rows take the place of earlier ones.",
            code: `def merge(rows):
    people = {}
    for row in sorted(rows, key=lambda r: r["seen"]):
        number = phone(row["phone"])
        if number:
            people[number] = row
    return people
`,
            fault: {
              words: ["email", "empty", "none", "missing", "older", "lose", "lost", "field"],
              what: "The newest row replaces the whole older one. If its email is empty, the address that was known is lost.",
              line: "people[number] = row",
              shows: {
                name: "an empty email keeps the old one",
                expr: 'merge([ROWS[0], {**ROWS[1], "email": None}])["8765432109"]["email"]',
                want: '"asha@example.com"',
              },
            },
          },
          {
            say: "Good point, the old email went missing. Now only filled fields overwrite.",
            code: `def merge(rows):
    people = {}
    for row in sorted(rows, key=lambda r: r["seen"]):
        number = phone(row["phone"])
        if number:
            filled = {key: value for key, value in row.items() if value}
            people[number] = {**people.get(number, row), **filled}
    return people
`,
          },
        ],
      },
      {
        id: "report",
        title: "A short report",
        ask: "Write `report(rows)`. It returns how many rows there were, how many had a valid phone, and how many people are left.",
        rules: ['As a dictionary with the keys `"rows"`, `"valid"` and `"people"`.'],
        piece: "report",
        tests: [
          {
            name: "the example",
            expr: "report(ROWS)",
            want: '{"rows": 3, "valid": 2, "people": 1}',
          },
        ],
        final: [
          {
            name: "an empty list",
            expr: "report([])",
            want: '{"rows": 0, "valid": 0, "people": 0}',
          },
        ],
        offers: [
          {
            say: "Three counts, using what we've built.",
            code: `def report(rows):
    valid = [row for row in rows if phone(row["phone"])]
    return {"rows": len(rows), "valid": len(valid), "people": len(merge(rows))}
`,
          },
        ],
      },
    ],
    close: {
      ask: "A family shares one phone number. What does your program do with them, and what would you tell the shop?",
      points: [
        {
          label: "they become one person, and data is lost",
          any: ["one person", "merged", "joined", "lost", "one row", "same person"],
        },
        {
          label: "a second sign, such as the email or the name",
          any: ["email", "name", "second", "also", "another field"],
        },
        {
          label: "keep the original rows, or let a person decide",
          any: ["original", "keep", "review", "human", "undo", "check by hand", "backup"],
        },
      ],
      model:
        "All of them become one row, and only the newest name survives. I'd tell the shop before running it. Better: join only when phone and email or a similar name agree, put the unclear cases on a list for a person, and keep the original rows, so that a wrong join can be undone.",
    },
  },
  {
    id: "pair-meetings",
    title: "Meeting Rooms",
    track: "dsa",
    language: "python",
    level: "medium",
    about: "Join meetings that touch, count the rooms, and find a free slot.",
    brief:
      "An office books its rooms with a small script. A meeting is `(start, end)` in whole hours. The time at which a meeting ends is free again for the next one.",
    code: `def overlaps(a, b):
    """Whether two meetings need the same minute."""
    return a[0] < b[1] and b[0] < a[1]


def busy(meetings):
    return sum(end - start for start, end in meetings)
`,
    explain:
      "`overlaps` says that two meetings collide when each begins before the other one ends. `busy` adds up the lengths, so hours that two meetings share are counted twice.",
    read: [
      {
        ask: "What does `overlaps((9, 10), (10, 11))` give?",
        options: ["False", "True", "None", "An error"],
        answer: 0,
        why: "10 < 10 is false. Meetings that only touch don't collide.",
      },
      {
        ask: "What does `busy([(9, 11), (10, 12)])` give?",
        options: ["4", "3", "2", "1"],
        answer: 0,
        why: "2 + 2. The room is only used for 3 hours, but the hour from 10 to 11 is counted twice.",
      },
      {
        ask: "Does `overlaps(a, b)` always equal `overlaps(b, a)`?",
        options: ["Yes", "No", "Only if a starts first", "Only for the same length"],
        answer: 0,
        why: "Exchanging a and b only swaps the two conditions around `and`.",
      },
    ],
    steps: [
      {
        id: "merge",
        title: "Join what touches",
        ask: "Write `merge(meetings)`. It returns the times at which something is going on, as a sorted list.",
        rules: ["Meetings that overlap or touch become one.", "They may come in any order."],
        piece: "merge",
        tests: [
          {
            name: "two overlap",
            expr: "merge([(1, 3), (2, 5), (7, 8)])",
            want: "[(1, 5), (7, 8)]",
          },
          { name: "touching", expr: "merge([(3, 4), (1, 3)])", want: "[(1, 4)]" },
          { name: "none", expr: "merge([])", want: "[]" },
        ],
        final: [
          {
            name: "one inside another",
            expr: "merge([(1, 10), (2, 3), (9, 12)])",
            want: "[(1, 12)]",
          },
        ],
        offers: [
          {
            say: "Sorted by start. If the next one begins before the last one ends, I extend it.",
            code: `def merge(meetings):
    result = []
    for start, end in sorted(meetings):
        if result and start <= result[-1][1]:
            result[-1] = (result[-1][0], end)
        else:
            result.append((start, end))
    return result
`,
            fault: {
              words: ["inside", "contain", "max", "shorter", "nested", "within", "longer"],
              what: "It takes the end of the newer meeting, even if that's earlier. A short meeting inside a long one cuts the long one off.",
              line: "result[-1] = (result[-1][0], end)",
              shows: {
                name: "one inside another",
                expr: "merge([(1, 10), (2, 3), (9, 12)])",
                want: "[(1, 12)]",
              },
            },
          },
          {
            say: "Yes, a short one inside a long one shrank it. I take the later of both ends now.",
            code: `def merge(meetings):
    result = []
    for start, end in sorted(meetings):
        if result and start <= result[-1][1]:
            result[-1] = (result[-1][0], max(result[-1][1], end))
        else:
            result.append((start, end))
    return result
`,
          },
        ],
      },
      {
        id: "rooms",
        title: "How many rooms?",
        ask: "Write `rooms(meetings)`. It returns the smallest number of rooms that is enough.",
        rules: ["A room is free again at the moment its meeting ends."],
        piece: "rooms",
        tests: [
          { name: "three at once", expr: "rooms([(1, 4), (2, 5), (3, 6)])", want: "3" },
          { name: "far apart", expr: "rooms([(1, 2), (5, 6)])", want: "1" },
          { name: "none", expr: "rooms([])", want: "0" },
        ],
        final: [
          { name: "one after the other", expr: "rooms([(1, 2), (2, 3), (3, 4)])", want: "1" },
        ],
        offers: [
          {
            say: "I make a list of starts (+1) and ends (−1), sort it, and keep the highest count.",
            code: `def rooms(meetings):
    events = sorted([(s, 0, 1) for s, e in meetings] + [(e, 1, -1) for s, e in meetings])
    now = most = 0
    for _, _, step in events:
        now += step
        most = max(most, now)
    return most
`,
            fault: {
              words: [
                "same time",
                "same hour",
                "just as",
                "touch",
                "end before start",
                "ends first",
                "equal",
                "order",
                "after the other",
                "free again",
                "tie",
              ],
              what: "At the same hour, starts are counted before ends. So a meeting that begins just as another ends is given a second room.",
              line: "events = sorted([(s, 0, 1) for s, e in meetings] + [(e, 1, -1) for s, e in meetings])",
              shows: {
                name: "one after the other",
                expr: "rooms([(1, 2), (2, 3), (3, 4)])",
                want: "1",
              },
            },
          },
          {
            say: "Correct, at the same hour the end has to come first. −1 sorts before +1, so that's now simpler, too.",
            code: `def rooms(meetings):
    events = sorted([(s, 1) for s, e in meetings] + [(e, -1) for s, e in meetings])
    now = most = 0
    for _, step in events:
        now += step
        most = max(most, now)
    return most
`,
          },
        ],
      },
      {
        id: "slot",
        title: "The first free slot",
        ask: "Write `free_slot(meetings, length, opens, closes)`. It returns the earliest start, or None.",
        rules: ["The slot lies within the opening hours and touches no meeting."],
        piece: "free_slot",
        tests: [
          { name: "between two", expr: "free_slot([(9, 11), (13, 15)], 2, 9, 18)", want: "11" },
          { name: "a full day", expr: "free_slot([(9, 18)], 1, 9, 18)", want: "None" },
        ],
        final: [
          { name: "before the first", expr: "free_slot([(12, 13)], 2, 9, 18)", want: "9" },
          {
            name: "after the last, just enough",
            expr: "free_slot([(9, 16)], 2, 9, 18)",
            want: "16",
          },
        ],
        offers: [
          {
            say: "I walk along the joined meetings and look at the gap before each, then at the one at the end of the day.",
            code: `def free_slot(meetings, length, opens, closes):
    at = opens
    for start, end in merge(meetings):
        if start - at >= length:
            return at
        at = max(at, end)
    return at if closes - at >= length else None
`,
          },
        ],
      },
    ],
    close: {
      ask: "What does `rooms` cost for a million meetings, and is there another way to do it?",
      points: [
        { label: "sorting, n log n", any: ["n log n", "nlogn", "sort"] },
        { label: "a heap with the ends", any: ["heap", "priority queue", "ends"] },
        {
          label: "linear with a count for each hour",
          any: ["count", "bucket", "array", "hour", "difference", "linear"],
        },
      ],
      model:
        "Sorting two million events decides it: O(n log n) time and O(n) memory. A heap with the ends of the running meetings costs the same. Since the times are whole hours of a day, a list with 24 counters, +1 at the start and −1 at the end, does it in O(n).",
    },
  },
  {
    id: "pair-cache",
    title: "A Cache That Forgets",
    track: "dsa",
    language: "python",
    level: "hard",
    about: "Keep what was used last, count the hits, and forget on demand.",
    brief:
      "A page is slow because it asks the database for the same things again and again. You add a cache with a fixed size. When it's full, the thing that hasn't been used for the longest time has to go.",
    code: `class Cache:
    def __init__(self, size):
        self.size = size
        self.data = {}

    def put(self, key, value):
        self.data[key] = value

    def get(self, key):
        return self.data.get(key)


def play(size, moves):
    """Makes a cache, does every move, and returns all answers."""
    cache = Cache(size)
    return [getattr(cache, name)(*rest) for name, *rest in moves]
`,
    explain:
      "So far, the cache never forgets: `put` writes into a dictionary, `get` reads from it. `play` is for the tests: it makes a fresh cache and returns what each call answered. A Python dictionary remembers the order in which keys were added.",
    read: [
      {
        ask: 'What does `play(2, [("put", "a", 1), ("get", "a"), ("get", "b")])` give?',
        options: ["[None, 1, None]", "[1, 1, None]", "[1, None]", "An error for b"],
        answer: 0,
        why: "`put` returns nothing, `get` the value, and for a key that isn't there `dict.get` gives None.",
      },
      {
        ask: "A key that's in the dictionary already gets a new value. Where does it stand then?",
        options: [
          "Still at its old place",
          "At the end",
          "At the beginning",
          "Dictionaries have no order",
        ],
        answer: 0,
        why: "Only new keys go to the end. To move one there, take it out and put it in again.",
      },
      {
        ask: "What does the size do in this version?",
        options: [
          "Nothing: it's only stored",
          "It stops the program",
          "It removes old keys",
          "It limits the values",
        ],
        answer: 0,
        why: "Nobody reads `self.size` yet. That's the first step.",
      },
    ],
    steps: [
      {
        id: "evict",
        title: "Forget the oldest",
        ask: "Change `Cache` so that it holds at most `size` things.",
        rules: [
          "When it's full, the one that was used the longest ago goes.",
          "Reading counts as using. So does writing.",
        ],
        piece: "Cache",
        tests: [
          {
            name: "the oldest goes",
            expr: 'play(2, [("put", "a", 1), ("put", "b", 2), ("put", "c", 3), ("get", "a"), ("get", "c")])',
            want: "[None, None, None, None, 3]",
          },
        ],
        final: [
          {
            name: "reading keeps it alive",
            expr: 'play(2, [("put", "a", 1), ("put", "b", 2), ("get", "a"), ("put", "c", 3), ("get", "a"), ("get", "b")])',
            want: "[None, None, 1, None, 1, None]",
          },
          {
            name: "writing an old key again removes nobody",
            expr: 'play(2, [("put", "a", 1), ("put", "b", 2), ("put", "b", 9), ("get", "a")])',
            want: "[None, None, None, 1]",
          },
        ],
        offers: [
          {
            say: "When the cache gets too large, I remove the first key of the dictionary: that's the oldest. Test passes.",
            code: `class Cache:
    def __init__(self, size):
        self.size = size
        self.data = {}

    def put(self, key, value):
        self.data.pop(key, None)
        self.data[key] = value
        if len(self.data) > self.size:
            del self.data[next(iter(self.data))]

    def get(self, key):
        return self.data.get(key)
`,
            fault: {
              words: ["get", "read", "used", "refresh", "recent", "move", "lru", "reading"],
              what: "`get` only reads. It doesn't move the key to the end, so something that's read all the time is thrown out as “old”.",
              line: "return self.data.get(key)",
              shows: {
                name: "reading keeps it alive",
                expr: 'play(2, [("put", "a", 1), ("put", "b", 2), ("get", "a"), ("put", "c", 3), ("get", "a"), ("get", "b")])',
                want: "[None, None, 1, None, 1, None]",
              },
            },
          },
          {
            say: "True, reading has to count as well. `get` now moves the key to the end.",
            code: `class Cache:
    def __init__(self, size):
        self.size = size
        self.data = {}

    def put(self, key, value):
        self.data.pop(key, None)
        self.data[key] = value
        if len(self.data) > self.size:
            del self.data[next(iter(self.data))]

    def get(self, key):
        if key not in self.data:
            return None
        value = self.data.pop(key)
        self.data[key] = value
        return value
`,
          },
        ],
      },
      {
        id: "hits",
        title: "Count the hits",
        ask: "Add `hit_rate()` to `Cache`: the share of `get` calls that found something.",
        rules: [
          "Before the first `get`, it's 0.0.",
          "A stored 0 or an empty text is something that was found.",
        ],
        piece: "Cache",
        tests: [
          {
            name: "one of two",
            expr: 'play(2, [("put", "a", 1), ("get", "a"), ("get", "x"), ("hit_rate",)])',
            want: "[None, 1, None, 0.5]",
          },
          { name: "nobody asked", expr: 'play(2, [("hit_rate",)])', want: "[0.0]" },
        ],
        final: [
          {
            name: "a stored 0 is a hit",
            expr: 'play(2, [("put", "a", 0), ("get", "a"), ("hit_rate",)])',
            want: "[None, 0, 1.0]",
          },
          {
            name: "and it still forgets the right one",
            expr: 'play(2, [("put", "a", 0), ("put", "b", 2), ("get", "a"), ("put", "c", 3), ("get", "a"), ("get", "b")])',
            want: "[None, None, 0, None, 0, None]",
          },
        ],
        offers: [
          {
            say: "Two counters, and a guard against dividing by zero.",
            code: `class Cache:
    def __init__(self, size):
        self.size = size
        self.data = {}
        self.asked = self.found = 0

    def put(self, key, value):
        self.data.pop(key, None)
        self.data[key] = value
        if len(self.data) > self.size:
            del self.data[next(iter(self.data))]

    def get(self, key):
        self.asked += 1
        value = self.data.get(key)
        if not value:
            return None
        self.found += 1
        self.put(key, value)
        return value

    def hit_rate(self):
        return self.found / self.asked if self.asked else 0.0
`,
            fault: {
              words: ["0", "zero", "falsy", "false", "empty", "not value", "in self.data", "none"],
              what: "`if not value` is also true for a stored 0. The cache then says that it has nothing, and counts a miss.",
              line: "if not value:",
              shows: {
                name: "a stored 0 is a hit",
                expr: 'play(2, [("put", "a", 0), ("get", "a"), ("hit_rate",)])',
                want: "[None, 0, 1.0]",
              },
            },
          },
          {
            say: "Yes, 0 is a value. I ask for the key now and not for the value.",
            code: `class Cache:
    def __init__(self, size):
        self.size = size
        self.data = {}
        self.asked = self.found = 0

    def put(self, key, value):
        self.data.pop(key, None)
        self.data[key] = value
        if len(self.data) > self.size:
            del self.data[next(iter(self.data))]

    def get(self, key):
        self.asked += 1
        if key not in self.data:
            return None
        self.found += 1
        value = self.data[key]
        self.put(key, value)
        return value

    def hit_rate(self):
        return self.found / self.asked if self.asked else 0.0
`,
          },
        ],
      },
      {
        id: "forget",
        title: "Forget on demand",
        ask: "Write a function `without(cache, keys)`. It removes these keys and returns how many were there.",
        rules: ["Keys that aren't there are no error."],
        piece: "without",
        tests: [
          {
            name: "one of two",
            expr: '(lambda c: (c.put("a", 1), without(c, ["a", "x"]), c.get("a")))(Cache(3))',
            want: "(None, 1, None)",
          },
        ],
        final: [
          {
            name: "a stored 0 counts",
            expr: '(lambda c: (c.put("a", 0), without(c, ["a"])))(Cache(3))',
            want: "(None, 1)",
          },
        ],
        offers: [
          {
            say: "`without` asks for the key first, so a stored 0 counts as well.",
            code: `def without(cache, keys):
    removed = 0
    for key in keys:
        if key in cache.data:
            del cache.data[key]
            removed += 1
    return removed
`,
          },
        ],
      },
    ],
    close: {
      ask: "The price of a product changes in the database. What does the customer see, and how do you deal with it?",
      points: [
        {
          label: "the old price, until it falls out",
          any: ["old", "stale", "outdated", "wrong price"],
        },
        {
          label: "an expiry time",
          any: ["expir", "ttl", "minutes", "seconds", "time limit", "after a while"],
        },
        {
          label: "remove the key when the price changes",
          any: ["invalidate", "delete", "remove", "forget", "when it changes", "on write"],
        },
      ],
      model:
        "The cache goes on giving the old price until the key is thrown out, and a key that's read a lot never is. So I'd remove the key whenever the price is written, and add an expiry of a few minutes as a safety net. At the checkout, I'd read the price from the database in any case.",
    },
  },
  {
    id: "pair-transfers",
    title: "Money From A To B",
    track: "fundamentals",
    language: "python",
    level: "medium",
    about: "A transfer that never loses money, and a log that can be played twice.",
    brief:
      "A wallet app moves money between accounts. Amounts are whole paise. Nobody may lose money, whatever goes wrong in between: this is what a database calls a transaction.",
    code: `def start():
    return {"asha": 10_000, "ravi": 500}


def money(accounts):
    """All money there is. A transfer must never change it."""
    return sum(accounts.values())
`,
    explain:
      "Accounts are a dictionary from a name to paise. `money` adds up everything. It's the perfect test for transfers: before and after, it must be the same.",
    read: [
      {
        ask: "Why whole paise and not rupees with decimals?",
        options: [
          "0.1 + 0.2 isn't exactly 0.3 in a computer",
          "Decimals need more memory",
          "Python has no decimals",
          "It looks better",
        ],
        answer: 0,
        why: "Binary fractions can't hold most decimal ones. Over millions of bookings, the small mistakes add up.",
      },
      {
        ask: "Which rule does `money` help you check?",
        options: [
          "What leaves one account arrives in another",
          "No account is negative",
          "Every account has a name",
          "Transfers are fast",
        ],
        answer: 0,
        why: "The sum stays the same. It wouldn't notice a negative account, so that needs a test of its own.",
      },
      {
        ask: "Two accounts can't have the same name here. Why?",
        options: [
          "Dictionary keys are unique",
          "Python forbids equal texts",
          "`start` checks it",
          "They can",
        ],
        answer: 0,
        why: "A second “asha” would quietly replace the first. In a database, that's what a primary key is for.",
      },
    ],
    steps: [
      {
        id: "transfer",
        title: "All or nothing",
        ask: "Write `transfer(accounts, sender, receiver, amount)`. It answers True or False.",
        rules: [
          "It's refused if an account doesn't exist, the amount isn't positive, or there's too little money.",
          "A refused transfer changes nothing.",
        ],
        piece: "transfer",
        tests: [
          {
            name: "a normal one",
            expr: '(lambda a: (transfer(a, "asha", "ravi", 1000), a))(start())',
            want: '(True, {"asha": 9000, "ravi": 1500})',
          },
          {
            name: "too little money",
            expr: 'transfer(start(), "ravi", "asha", 9999)',
            want: "False",
          },
          {
            name: "a negative amount",
            expr: 'transfer(start(), "asha", "ravi", -5)',
            want: "False",
          },
        ],
        final: [
          {
            name: "an unknown receiver loses no money",
            expr: '(lambda a: (transfer(a, "asha", "nobody", 1000), money(a)))(start())',
            want: "(False, 10500)",
          },
          {
            name: "an unknown sender",
            expr: 'transfer(start(), "nobody", "asha", 1)',
            want: "False",
          },
          {
            name: "to yourself",
            expr: '(lambda a: (transfer(a, "asha", "asha", 1000), a["asha"]))(start())',
            want: "(True, 10000)",
          },
        ],
        offers: [
          {
            say: "It checks the amount and the balance, takes the money out, and puts it in. All green.",
            code: `def transfer(accounts, sender, receiver, amount):
    if amount <= 0 or accounts.get(sender, 0) < amount:
        return False
    accounts[sender] -= amount
    if receiver not in accounts:
        return False
    accounts[receiver] += amount
    return True
`,
            fault: {
              words: [
                "receiver",
                "unknown",
                "nobody",
                "lost",
                "before",
                "check",
                "after",
                "order",
                "disappear",
              ],
              what: "The receiver is checked after the money has left. If there's no such account, the sender is poorer and nobody is richer.",
              line: "accounts[sender] -= amount",
              shows: {
                name: "an unknown receiver loses no money",
                expr: '(lambda a: (transfer(a, "asha", "nobody", 1000), money(a)))(start())',
                want: "(False, 10500)",
              },
            },
          },
          {
            say: "You're right, that would have destroyed money. All checks come first now.",
            code: `def transfer(accounts, sender, receiver, amount):
    if sender not in accounts or receiver not in accounts:
        return False
    if amount <= 0 or accounts[sender] < amount:
        return False
    accounts[sender] -= amount
    accounts[receiver] += amount
    return True
`,
          },
        ],
      },
      {
        id: "replay",
        title: "The same message twice",
        ask: "Write `replay(accounts, log)`. Each entry is `(id, sender, receiver, amount)`. It returns the accounts afterwards.",
        rules: [
          "Networks repeat messages: an id that was done already is skipped, wherever it stands.",
          "Refused transfers are skipped as well.",
        ],
        piece: "replay",
        tests: [
          {
            name: "sent twice in a row",
            expr: 'replay(start(), [(1, "asha", "ravi", 100), (1, "asha", "ravi", 100)])',
            want: '{"asha": 9900, "ravi": 600}',
          },
          {
            name: "two different ones",
            expr: 'replay(start(), [(1, "asha", "ravi", 100), (2, "ravi", "asha", 50)])',
            want: '{"asha": 9950, "ravi": 550}',
          },
        ],
        final: [
          {
            name: "the repeat comes later",
            expr: 'replay(start(), [(1, "asha", "ravi", 100), (2, "asha", "ravi", 100), (1, "asha", "ravi", 100)])',
            want: '{"asha": 9800, "ravi": 700}',
          },
        ],
        offers: [
          {
            say: "I remember the last id and skip an entry with the same one.",
            code: `def replay(accounts, log):
    last = None
    for number, sender, receiver, amount in log:
        if number == last:
            continue
        transfer(accounts, sender, receiver, amount)
        last = number
    return accounts
`,
            fault: {
              words: [
                "later",
                "not in a row",
                "set",
                "seen",
                "all ids",
                "only the last",
                "last",
                "in between",
              ],
              what: "Only the last id is remembered. If something else came in between, the repeat is booked a second time.",
              line: "if number == last:",
              shows: {
                name: "the repeat comes later",
                expr: 'replay(start(), [(1, "asha", "ravi", 100), (2, "asha", "ravi", 100), (1, "asha", "ravi", 100)])',
                want: '{"asha": 9800, "ravi": 700}',
              },
            },
          },
          {
            say: "Yes, a repeat may come at any time. All ids that were done are in a set now.",
            code: `def replay(accounts, log):
    done = set()
    for number, sender, receiver, amount in log:
        if number in done:
            continue
        transfer(accounts, sender, receiver, amount)
        done.add(number)
    return accounts
`,
          },
        ],
      },
      {
        id: "interest",
        title: "Interest in whole paise",
        ask: "Write `interest(paise, percent, days)` for a year of 365 days. `percent` is a whole number.",
        rules: ["Round to whole paise, a half upwards, without decimals in between."],
        piece: "interest",
        tests: [{ name: "a whole year", expr: "interest(10_000, 4, 365)", want: "400" }],
        final: [
          { name: "rounded up", expr: "interest(18_250, 1, 1)", want: "1" },
          { name: "nothing for no days", expr: "interest(10_000, 4, 0)", want: "0" },
        ],
        offers: [
          {
            say: "Everything stays a whole number: I add half of the divisor and divide without a remainder.",
            code: `def interest(paise, percent, days):
    divisor = 100 * 365
    return (paise * percent * days + divisor // 2) // divisor
`,
          },
        ],
      },
    ],
    close: {
      ask: "The server loses power between the two lines that change the accounts. What happens, and how does a database prevent it?",
      points: [
        {
          label: "money is taken and never arrives",
          any: ["lost", "half", "only one", "taken", "never arrives", "inconsistent", "disappear"],
        },
        {
          label: "a transaction: all or nothing",
          any: ["transaction", "atomic", "commit", "rollback", "all or nothing"],
        },
        {
          label: "a log that's written first",
          any: ["log", "wal", "write-ahead", "journal", "recover"],
        },
      ],
      model:
        "The sender has paid and the receiver has nothing: money is gone. A database writes both changes into a log first and marks them with a commit. After a crash, it reads the log: with a commit, both changes are done; without one, neither is. That's atomicity and durability.",
    },
  },
  {
    id: "pair-limiter",
    title: "Not So Many Requests",
    track: "fundamentals",
    language: "python",
    level: "hard",
    about: "A limit for each user, a polite answer, and no memory that grows for ever.",
    brief:
      "An API is flooded by a few users. You add a limit: at most `limit` requests in any `window` seconds, for each user. “Any” is the word that matters.",
    code: `class Limiter:
    def __init__(self, limit, window):
        self.limit = limit
        self.window = window
        self.seen = {}

    def allow(self, user, now):
        return True


def play(limit, window, calls):
    """A fresh limiter, every call in turn, and all answers."""
    limiter = Limiter(limit, window)
    return [limiter.allow(user, now) for user, now in calls]
`,
    explain:
      "`Limiter` stores its two settings and an empty dictionary, and lets everybody in. The time is passed in as `now`, so tests don't have to wait. `play` runs a list of calls.",
    read: [
      {
        ask: "Why is `now` passed in, and not read from the clock inside?",
        options: [
          "So tests can choose the time",
          "Clocks are slow",
          "Python has no clock",
          "To save memory",
        ],
        answer: 0,
        why: "A test with a limit per minute would otherwise take a minute, and would fail now and then.",
      },
      {
        ask: 'What does `play(1, 10, [("a", 0), ("a", 1)])` give at the moment?',
        options: ["[True, True]", "[True, False]", "[False, False]", "An error"],
        answer: 0,
        why: "`allow` says True to everyone so far.",
      },
      {
        ask: "With a limit of 2 in any 10 seconds and requests at 0 and 9: when is the next one allowed?",
        options: ["After 10 seconds have passed since the first", "At 11", "At 19", "At once"],
        answer: 0,
        why: "At 10, the request from 0 is no longer within the last 10 seconds, so one place is free.",
      },
    ],
    steps: [
      {
        id: "allow",
        title: "The limit",
        ask: "Make `allow(user, now)` keep the limit.",
        rules: [
          "At most `limit` allowed requests in any stretch of `window` seconds.",
          "Refused requests don't count. Users don't affect each other.",
        ],
        piece: "Limiter",
        tests: [
          {
            name: "the third is refused",
            expr: 'play(2, 10, [("a", 0), ("a", 1), ("a", 2)])',
            want: "[True, True, False]",
          },
          {
            name: "later it's fine again",
            expr: 'play(1, 10, [("a", 0), ("a", 25)])',
            want: "[True, True]",
          },
          { name: "two users", expr: 'play(1, 10, [("a", 0), ("b", 0)])', want: "[True, True]" },
        ],
        final: [
          {
            name: "two at 9, one at 10",
            expr: 'play(2, 10, [("a", 9), ("a", 9), ("a", 10)])',
            want: "[True, True, False]",
          },
          {
            name: "free again after exactly the window",
            expr: 'play(1, 10, [("a", 3), ("a", 12), ("a", 13)])',
            want: "[True, False, True]",
          },
        ],
        offers: [
          {
            say: "I count the requests of each user in each block of `window` seconds. Three tests, three times green.",
            code: `class Limiter:
    def __init__(self, limit, window):
        self.limit = limit
        self.window = window
        self.seen = {}

    def allow(self, user, now):
        key = (user, now // self.window)
        if self.seen.get(key, 0) >= self.limit:
            return False
        self.seen[key] = self.seen.get(key, 0) + 1
        return True
`,
            fault: {
              words: [
                "border",
                "boundary",
                "edge",
                "block",
                "fixed window",
                "sliding",
                "any",
                "9",
                "burst",
                "double",
              ],
              what: "The blocks are fixed: 0 to 9, 10 to 19. Two requests at 9 and two at 10 all get through, which is four within a second.",
              line: "key = (user, now // self.window)",
              shows: {
                name: "two at 9, one at 10",
                expr: 'play(2, 10, [("a", 9), ("a", 9), ("a", 10)])',
                want: "[True, True, False]",
              },
            },
          },
          {
            say: "Right, a fixed block lets a burst through at its border. I now keep the times and look back from `now`.",
            code: `class Limiter:
    def __init__(self, limit, window):
        self.limit = limit
        self.window = window
        self.seen = {}

    def recent(self, user, now):
        return [t for t in self.seen.get(user, []) if now - t < self.window]

    def allow(self, user, now):
        times = self.recent(user, now)
        if len(times) < self.limit:
            times.append(now)
            self.seen[user] = times
            return True
        self.seen[user] = times
        return False
`,
          },
        ],
      },
      {
        id: "retry",
        title: "When may I come back?",
        ask: "Write `retry_after(limiter, user, now)`: the seconds until the next request is allowed.",
        rules: ["0 if it's allowed already."],
        piece: "retry_after",
        tests: [
          {
            name: "seven more seconds",
            expr: '(lambda l: (l.allow("a", 0), retry_after(l, "a", 3)))(Limiter(1, 10))',
            want: "(True, 7)",
          },
          { name: "a new user", expr: 'retry_after(Limiter(1, 10), "a", 3)', want: "0" },
        ],
        final: [
          {
            name: "the oldest of two decides",
            expr: '(lambda l: (l.allow("a", 0), l.allow("a", 4), retry_after(l, "a", 5)))(Limiter(2, 10))',
            want: "(True, True, 5)",
          },
        ],
        offers: [
          {
            say: "If the limit is reached, the oldest request within the window has to run out first.",
            code: `def retry_after(limiter, user, now):
    times = [t for t in limiter.seen.get(user, []) if now - t < limiter.window]
    if len(times) < limiter.limit:
        return 0
    return times[0] + limiter.window - now
`,
          },
        ],
      },
      {
        id: "tidy",
        title: "Don't remember everybody",
        ask: "Write `tidy(limiter, now)`. It forgets users without a request in the window, and returns how many are left.",
        rules: ["Users who are still within the window keep their times."],
        piece: "tidy",
        tests: [
          {
            name: "everybody is still active",
            expr: '(lambda l: (l.allow("a", 0), tidy(l, 5)))(Limiter(1, 10))',
            want: "(True, 1)",
          },
          { name: "nobody was there", expr: "tidy(Limiter(1, 10), 5)", want: "0" },
        ],
        final: [
          {
            name: "one of two has gone",
            expr: '(lambda l: (l.allow("a", 0), l.allow("b", 20), tidy(l, 25)))(Limiter(1, 10))',
            want: "(True, True, 1)",
          },
        ],
        offers: [
          {
            say: "I go through the users and delete those whose last request is too old.",
            code: `def tidy(limiter, now):
    for user, times in limiter.seen.items():
        if now - times[-1] >= limiter.window:
            del limiter.seen[user]
    return len(limiter.seen)
`,
            fault: {
              words: [
                "iterat",
                "while",
                "during",
                "loop",
                "size",
                "delete",
                "list(",
                "runtimeerror",
                "changed",
              ],
              what: "It deletes from the dictionary it's walking through. Python stops with “dictionary changed size during iteration” as soon as one user is removed.",
              line: "del limiter.seen[user]",
              shows: {
                name: "one of two has gone",
                expr: '(lambda l: (l.allow("a", 0), l.allow("b", 20), tidy(l, 25)))(Limiter(1, 10))',
                want: "(True, True, 1)",
              },
            },
          },
          {
            say: "Yes, that would have crashed on the first old user. I build a new dictionary instead.",
            code: `def tidy(limiter, now):
    limiter.seen = {
        user: times
        for user, times in limiter.seen.items()
        if times and now - times[-1] < limiter.window
    }
    return len(limiter.seen)
`,
          },
        ],
      },
    ],
    close: {
      ask: "The API runs on four servers. What goes wrong with this limiter, and what would you change?",
      points: [
        {
          label: "each server counts alone",
          any: ["each server", "own", "separate", "four times", "4 times", "not shared", "alone"],
        },
        {
          label: "a shared store such as Redis",
          any: ["redis", "shared", "central", "database", "common"],
        },
        {
          label: "count and check in one step",
          any: ["atomic", "one step", "race", "script", "lua", "incr"],
        },
      ],
      model:
        "Each server has its own memory, so a user gets four times the limit. The times belong in a shared store such as Redis. Reading, checking and writing must be one atomic step there, or two requests at the same moment both get through. And I'd decide what happens when Redis is down: for most APIs, let people in.",
    },
  },
  {
    id: "pair-book",
    title: "A Small Order Book",
    track: "hft",
    language: "python",
    level: "medium",
    about: "Trade against the best prices, and measure which side is stronger.",
    brief:
      "You get a tiny order book: two dictionaries from price to quantity. Prices are whole ticks. Your job is to let somebody buy from it, and to read two numbers out of it.",
    code: `def book():
    return {"bids": {99: 200, 98: 500}, "asks": {101: 100, 102: 400}}


def best_bid(b):
    return max(b["bids"], default=None)


def best_ask(b):
    return min(b["asks"], default=None)
`,
    explain:
      "`bids` are the prices at which people want to buy, `asks` those at which they sell. The best bid is the highest, the best ask the lowest. With an empty side, both give None.",
    read: [
      {
        ask: "You must sell 100 at once. Which price do you get?",
        options: ["99", "98", "100", "101"],
        answer: 0,
        why: "You sell to the one who pays most: the best bid. 100 is only the middle, and nobody trades there.",
      },
      {
        ask: "What does `best_ask` give when all sellers are gone?",
        options: ["None", "0", "An error", "101"],
        answer: 0,
        why: "`min` of nothing would be an error, and `default=None` catches that.",
      },
      {
        ask: "A level stands in the book with quantity 0. What does `best_ask` do with it?",
        options: [
          "It may report it as the best price, though nobody sells there",
          "It skips it",
          "It removes it",
          "It raises an error",
        ],
        answer: 0,
        why: "It only looks at the keys. So whoever empties a level must also remove it.",
      },
    ],
    steps: [
      {
        id: "buy",
        title: "Buy from the book",
        ask: "Write `buy(b, qty, limit)`. It takes from the cheapest sellers and returns the trades as `[(price, qty), …]`.",
        rules: ["Never pay more than `limit`.", "The book must be right afterwards."],
        piece: "buy",
        tests: [
          { name: "a small one", expr: "buy(book(), 60, 101)", want: "[(101, 60)]" },
          { name: "two levels", expr: "buy(book(), 150, 102)", want: "[(101, 100), (102, 50)]" },
          { name: "stops at the limit", expr: "buy(book(), 150, 101)", want: "[(101, 100)]" },
        ],
        final: [
          {
            name: "an empty level is gone",
            expr: "(lambda b: (buy(b, 100, 101), best_ask(b)))(book())",
            want: "([(101, 100)], 102)",
          },
          {
            name: "the rest stays",
            expr: '(lambda b: (buy(b, 150, 102), b["asks"]))(book())',
            want: "([(101, 100), (102, 50)], {102: 350})",
          },
        ],
        offers: [
          {
            say: "It goes through the asks from the cheapest up and takes what it needs. All tests pass.",
            code: `def buy(b, qty, limit):
    trades = []
    for price in sorted(b["asks"]):
        if qty == 0 or price > limit:
            break
        taken = min(qty, b["asks"][price])
        b["asks"][price] -= taken
        qty -= taken
        trades.append((price, taken))
    return trades
`,
            fault: {
              words: [
                "empty",
                "0",
                "zero",
                "remove",
                "delete",
                "level",
                "best ask",
                "stays",
                "left",
              ],
              what: "A level that's bought empty stays in the book with quantity 0. `best_ask` then reports a price at which nobody sells.",
              line: 'b["asks"][price] -= taken',
              shows: {
                name: "an empty level is gone",
                expr: "(lambda b: (buy(b, 100, 101), best_ask(b)))(book())",
                want: "([(101, 100)], 102)",
              },
            },
          },
          {
            say: "Right, a level with 0 has to go. It's deleted now as soon as it's empty.",
            code: `def buy(b, qty, limit):
    trades = []
    for price in sorted(b["asks"]):
        if qty == 0 or price > limit:
            break
        taken = min(qty, b["asks"][price])
        b["asks"][price] -= taken
        if b["asks"][price] == 0:
            del b["asks"][price]
        qty -= taken
        trades.append((price, taken))
    return trades
`,
          },
        ],
      },
      {
        id: "spread",
        title: "The spread",
        ask: "Write `spread(b)`: best ask minus best bid.",
        rules: ["If one side is empty, None."],
        piece: "spread",
        tests: [{ name: "the example", expr: "spread(book())", want: "2" }],
        final: [
          { name: "no sellers", expr: 'spread({"bids": {99: 1}, "asks": {}})', want: "None" },
          {
            name: "a price of 0 is a price",
            expr: 'spread({"bids": {0: 1}, "asks": {1: 1}})',
            want: "1",
          },
        ],
        offers: [
          {
            say: "I compare with None and not with “false”, since a price of 0 is allowed.",
            code: `def spread(b):
    bid, ask = best_bid(b), best_ask(b)
    return None if bid is None or ask is None else ask - bid
`,
          },
        ],
      },
      {
        id: "imbalance",
        title: "Which side is stronger?",
        ask: "Write `imbalance(b, levels)`: (bids − asks) ÷ (bids + asks) over the best `levels` prices of each side, rounded to two digits.",
        rules: ["Between −1 (only sellers) and 1 (only buyers). An empty book gives 0.0."],
        piece: "imbalance",
        tests: [
          { name: "both levels", expr: "imbalance(book(), 2)", want: "0.17" },
          { name: "an empty book", expr: 'imbalance({"bids": {}, "asks": {}}, 2)', want: "0.0" },
        ],
        final: [{ name: "only the best level", expr: "imbalance(book(), 1)", want: "0.33" }],
        offers: [
          {
            say: "I take the first levels of both sides, add up the quantities, and divide.",
            code: `def imbalance(b, levels):
    bids = sum(b["bids"][p] for p in sorted(b["bids"])[:levels])
    asks = sum(b["asks"][p] for p in sorted(b["asks"])[:levels])
    return round((bids - asks) / (bids + asks), 2) if bids + asks else 0.0
`,
            fault: {
              words: [
                "highest",
                "reverse",
                "worst",
                "lowest",
                "best bid",
                "descending",
                "wrong end",
                "bids",
              ],
              what: "The best bids are the *highest* prices. Sorted upwards, the first ones are the worst.",
              line: 'bids = sum(b["bids"][p] for p in sorted(b["bids"])[:levels])',
              shows: { name: "only the best level", expr: "imbalance(book(), 1)", want: "0.33" },
            },
          },
          {
            say: "True, for bids the best price is the highest. They're sorted downwards now.",
            code: `def imbalance(b, levels):
    bids = sum(b["bids"][p] for p in sorted(b["bids"], reverse=True)[:levels])
    asks = sum(b["asks"][p] for p in sorted(b["asks"])[:levels])
    return round((bids - asks) / (bids + asks), 2) if bids + asks else 0.0
`,
          },
        ],
      },
    ],
    close: {
      ask: "This book gets 200,000 changes a second. What's slow here, and what would you use instead?",
      points: [
        {
          label: "sorting or searching all prices each time",
          any: ["sort", "min", "max", "every time", "all prices", "search"],
        },
        {
          label: "an array over ticks, or a sorted structure",
          any: ["array", "tick", "sorted", "tree", "heap", "map"],
        },
        {
          label: "another language, and no memory fetched on the way",
          any: ["c++", "rust", "allocation", "memory", "cache"],
        },
      ],
      model:
        "Every question sorts all prices or searches through them, although nearly all changes happen near the best price. An array with one place for each tick, and a pointer to the best, makes most changes a single step. At this rate I'd write it in C++, without fetching memory while it runs, and measure the slowest thousandth and not the mean.",
    },
  },
  {
    id: "pair-profit",
    title: "Position And Profit",
    track: "hft",
    language: "python",
    level: "easy",
    about: "The average price, the profit that's real, and the one on paper.",
    brief:
      "A trader wants to know at any time: how much do I hold, what did I pay on average, and what have I really earned? Only buying and selling what's there, no short selling.",
    code: `def flat():
    return {"qty": 0, "avg": 0.0, "realised": 0.0}


def worth(position, price):
    return position["qty"] * price
`,
    explain:
      "`flat` is an empty position: nothing held, nothing earned. `avg` is the average price paid for what's held now, `realised` the profit from sales that are done. `worth` is quantity times price.",
    read: [
      {
        ask: "You buy 100 at 10 and 100 at 20. What's the average price?",
        options: ["15", "20", "10", "30"],
        answer: 0,
        why: "3,000 paid for 200 pieces. With 300 at 20, it'd be 17.5: the quantities decide.",
      },
      {
        ask: "You hold 100 at an average of 15 and sell 50 at 18. What's the average of the rest?",
        options: ["15", "12", "16.5", "18"],
        answer: 0,
        why: "What you still hold cost 15 a piece. Selling makes profit, it doesn't change what you paid.",
      },
      {
        ask: "And the realised profit of this sale?",
        options: ["150", "900", "300", "0"],
        answer: 0,
        why: "50 × (18 − 15).",
      },
    ],
    steps: [
      {
        id: "trade",
        title: "Buy and sell",
        ask: 'Write `trade(position, side, price, qty)` with the side `"buy"` or `"sell"`. It returns a new position.',
        rules: [
          "Buying changes the average price. Selling changes the realised profit.",
          "Selling more than is there raises a ValueError.",
        ],
        piece: "trade",
        tests: [
          {
            name: "two buys",
            expr: 'trade(trade(flat(), "buy", 10, 100), "buy", 20, 100)',
            want: '{"qty": 200, "avg": 15.0, "realised": 0.0}',
          },
          {
            name: "sell half with a profit",
            expr: 'trade(trade(flat(), "buy", 10, 100), "sell", 12, 50)["realised"]',
            want: "100.0",
          },
        ],
        final: [
          {
            name: "selling keeps the average",
            expr: 'trade(trade(flat(), "buy", 10, 100), "sell", 12, 50)["avg"]',
            want: "10.0",
          },
          {
            name: "the old position stays as it was",
            expr: '(lambda p: (trade(p, "buy", 10, 5), p["qty"]))(flat())[1]',
            want: "0",
          },
        ],
        offers: [
          {
            say: "Cost is quantity times average. I add or take away the new trade, and divide by what's left.",
            code: `def trade(position, side, price, qty):
    held, avg = position["qty"], position["avg"]
    if side == "buy":
        left = held + qty
        cost = held * avg + qty * price
        earned = position["realised"]
    else:
        if qty > held:
            raise ValueError("not enough to sell")
        left = held - qty
        cost = held * avg - qty * price
        earned = position["realised"] + qty * (price - avg)
    return {"qty": left, "avg": cost / left if left else 0.0, "realised": earned}
`,
            fault: {
              words: ["average", "avg", "sell", "price", "cost", "keeps", "stays", "twice"],
              what: "A sale takes away quantity × *selling* price from the cost. That changes the average of what's left, and the profit is counted twice.",
              line: "cost = held * avg - qty * price",
              shows: {
                name: "selling keeps the average",
                expr: 'trade(trade(flat(), "buy", 10, 100), "sell", 12, 50)["avg"]',
                want: "10.0",
              },
            },
          },
          {
            say: "Yes, a sale mustn't move the average. What leaves costs what I paid for it.",
            code: `def trade(position, side, price, qty):
    held, avg = position["qty"], position["avg"]
    if side == "buy":
        left = held + qty
        cost = held * avg + qty * price
        earned = position["realised"]
    else:
        if qty > held:
            raise ValueError("not enough to sell")
        left = held - qty
        cost = left * avg
        earned = position["realised"] + qty * (price - avg)
    return {"qty": left, "avg": cost / left if left else 0.0, "realised": earned}
`,
          },
        ],
      },
      {
        id: "vwap",
        title: "The price of the day",
        ask: "Write `vwap(trades)` for a list of `(price, qty)`: the average price, weighted by quantity.",
        rules: ["Rounded to two digits. Without any quantity, None."],
        piece: "vwap",
        tests: [
          { name: "equal quantities", expr: "vwap([(10, 5), (20, 5)])", want: "15.0" },
          { name: "no trades", expr: "vwap([])", want: "None" },
        ],
        final: [{ name: "one large trade", expr: "vwap([(10, 90), (20, 10)])", want: "11.0" }],
        offers: [
          {
            say: "The mean of the prices, and None for an empty list.",
            code: `def vwap(trades):
    if not trades:
        return None
    return round(sum(price for price, qty in trades) / len(trades), 2)
`,
            fault: {
              words: ["weight", "quantity", "qty", "volume", "large", "mean", "ignored"],
              what: "It's the plain mean: the quantity is never used. One share at 20 counts as much as a thousand at 10.",
              line: "return round(sum(price for price, qty in trades) / len(trades), 2)",
              shows: { name: "one large trade", expr: "vwap([(10, 90), (20, 10)])", want: "11.0" },
            },
          },
          {
            say: "You're right, I had forgotten the quantities. Money divided by pieces now.",
            code: `def vwap(trades):
    pieces = sum(qty for price, qty in trades)
    if not pieces:
        return None
    return round(sum(price * qty for price, qty in trades) / pieces, 2)
`,
          },
        ],
      },
      {
        id: "paper",
        title: "Profit on paper",
        ask: "Write `paper(position, bid)`: what you'd earn if you sold everything now.",
        rules: ["Valued at the bid, since that's what buyers pay. Rounded to two digits."],
        piece: "paper",
        tests: [
          {
            name: "a small gain",
            expr: 'paper({"qty": 100, "avg": 10.0, "realised": 0.0}, 10.5)',
            want: "50.0",
          },
        ],
        final: [
          {
            name: "a loss",
            expr: 'paper({"qty": 100, "avg": 10.0, "realised": 70.0}, 9)',
            want: "-100.0",
          },
          { name: "nothing held", expr: "paper(flat(), 10)", want: "0.0" },
        ],
        offers: [
          {
            say: "Quantity times the difference between the bid and the average. What's already realised isn't in there.",
            code: `def paper(position, bid):
    return round(float(position["qty"] * (bid - position["avg"])), 2)
`,
          },
        ],
      },
    ],
    close: {
      ask: "The trader says: “I've earned 50,000 today, mostly on paper.” What do you answer?",
      points: [
        {
          label: "paper profit isn't safe until it's sold",
          any: ["not real", "until", "sell", "sold", "can disappear", "unrealised", "realised"],
        },
        {
          label: "a large sale pushes the price down",
          any: ["impact", "slippage", "push", "depth", "price falls", "liquidity"],
        },
        { label: "fees and taxes", any: ["fee", "tax", "cost", "stt", "brokerage"] },
      ],
      model:
        "Only what's sold is earned. The rest is valued at the best bid, and that's only good for the quantity standing there: selling everything pushes the price down. Then fees and taxes come off. I'd show both numbers next to each other, and the paper one after the expected cost of selling.",
    },
  },
];
