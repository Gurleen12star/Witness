import { mixed, type BugDrill, type DrillTopic } from "./kit.js";

/**
 * Fix the model: a short program that runs and is still wrong. Find the line, then choose what
 * repairs it. Each is a mistake that real teams make, and that no error message points out.
 */
const bug = (
  id: string,
  topic: DrillTopic,
  title: string,
  symptom: string,
  line: number,
  code: string,
  options: string[],
  answer: number,
  why: string,
): BugDrill => ({
  kind: "bug",
  id: `bug-${id}`,
  topic,
  title,
  symptom,
  line,
  code: code.trim(),
  ...mixed(id, options, answer),
  why,
});

export const BUG_DRILLS: BugDrill[] = [
  bug(
    "zero-grad",
    "dl",
    "The Loss That Explodes",
    "The loss falls for a few steps, then climbs higher and higher.",
    5,
    `
for x, y in loader:
    prediction = model(x)
    loss = criterion(prediction, y)
    loss.backward()
    optimizer.step()
    total += loss.item()
`,
    [
      "Call `optimizer.zero_grad()` after the step",
      "Call `loss.backward()` twice",
      "Remove `loss.item()`",
      "Use a larger batch",
    ],
    0,
    "PyTorch adds new slopes to the old ones. Without setting them back to zero, each step uses the sum of all steps before.",
  ),
  bug(
    "eval-mode",
    "dl",
    "Different Every Time",
    "The same picture gets another score each time it's tested.",
    1,
    `
model.train()
with torch.no_grad():
    for x, y in test_loader:
        correct += (model(x).argmax(1) == y).sum().item()
print(correct / len(test_set))
`,
    [
      "`model.eval()` instead",
      "Remove `torch.no_grad()`",
      "Shuffle the test set",
      "Use `softmax` first",
    ],
    0,
    "In training mode, dropout still switches off random units, and batch norm goes by the batch. `no_grad` only saves memory. It doesn't change the mode.",
  ),
  bug(
    "double-softmax",
    "dl",
    "Learns, but Slowly",
    "The model trains, but far more slowly than a friend's, and its scores stay timid.",
    6,
    `
class Net(nn.Module):
    def forward(self, x):
        x = torch.relu(self.first(x))
        scores = self.last(x)
        # chances for the loss
        return torch.softmax(scores, dim=1)

criterion = nn.CrossEntropyLoss()
`,
    ["Return `scores` as they are", "Use `dim=0`", "Use `sigmoid`", "Add another softmax"],
    0,
    "`CrossEntropyLoss` does the softmax itself. A softmax of chances is nearly flat, so the slopes are tiny.",
  ),
  bug(
    "softmax-dim",
    "dl",
    "Chances That Don't Add Up",
    "Each row should add up to 1. It's the columns that do.",
    2,
    `
scores = model(batch)              # shape (32, 10)
chances = torch.softmax(scores, dim=0)
best = chances.argmax(dim=1)
`,
    ["`dim=1`", "`dim=2`", "`argmax(dim=0)`", "Divide by 32"],
    0,
    "`dim=0` runs over the 32 examples, so the pictures of a batch compete with each other. The ten classes lie along `dim=1`.",
  ),
  bug(
    "item-graph",
    "dl",
    "Memory Grows and Grows",
    "After an hour of training, the card is out of memory.",
    5,
    `
for x, y in loader:
    loss = criterion(model(x), y)
    loss.backward()
    optimizer.step(); optimizer.zero_grad()
    history.append(loss)
`,
    [
      "`history.append(loss.item())`",
      "Train fewer epochs",
      "Use `del model`",
      "Append only at the end",
    ],
    0,
    "`loss` drags the whole network of its calculation along. As a plain number it's just a number.",
  ),
  bug(
    "frozen-head",
    "dl",
    "Transfer That Learns Nothing",
    "Fine-tuning ran for ten epochs. Accuracy is at guessing level.",
    4,
    `
model = load_pretrained()
model.head = nn.Linear(768, 5)

for p in model.parameters():
    p.requires_grad = False

optimizer = Adam(model.parameters(), lr=1e-3)
`,
    [
      "Freeze only the body, not the new head",
      "Use `lr=1`",
      "Remove the optimizer",
      "Use 768 outputs",
    ],
    0,
    "The loop also froze the new head, which begins with random weights. Freeze first and add the head after, or leave the head out.",
  ),
  bug(
    "wrong-shape",
    "dl",
    "A Loss Too Good to Learn From",
    "Predictions all drift to the average of the targets.",
    3,
    `
prediction = model(x)              # shape (64, 1)
target = y                         # shape (64,)
loss = ((prediction - target) ** 2).mean()
loss.backward()
`,
    ["`prediction.squeeze(1) - target`", "Use `.sum()`", "Shuffle `y`", "Use `abs`"],
    0,
    "(64, 1) minus (64,) spreads to (64, 64): every prediction is compared with every target. The best answer to that is the average.",
  ),
  bug(
    "lr-schedule",
    "dl",
    "Stuck After One Epoch",
    "The learning rate should fall slowly. It's nearly zero after a single epoch.",
    6,
    `
scheduler = ExponentialLR(optimizer, gamma=0.95)
for epoch in range(20):
    for x, y in loader:
        train_step(x, y)
        # 1,000 batches in each epoch
        scheduler.step()
`,
    ["Move it out of the inner loop", "`gamma=1.05`", "Call it twice", "Use more epochs"],
    0,
    "0.95 multiplied 1,000 times is practically 0. This schedule is meant for once in each epoch.",
  ),
  bug(
    "label-order",
    "dl",
    "Correct on Screen, Wrong Outside",
    "Training accuracy is 94%. In the app, cats are called dogs.",
    2,
    `
# training used folders sorted by name: cat, dog, fox
labels = ["dog", "cat", "fox"]
index = model(picture).argmax(1).item()
print(labels[index])
`,
    [
      "Save the order of the classes with the model",
      "Train for longer",
      "Use `argmin`",
      "Rename the pictures",
    ],
    0,
    "The model only knows 0, 1 and 2. What they mean was fixed by the training folders, and must travel with the model.",
  ),

  bug(
    "scale-leak",
    "ml",
    "Too Good at Home",
    "Cross-validation says 91%, new data says 84%.",
    1,
    `
X = choose_best(X, y, k=20)        # the 20 features closest to y
X_train, X_test, y_train, y_test = train_test_split(X, y)
model = make_pipeline(StandardScaler(), LogisticRegression())
model.fit(X_train, y_train)
print(model.score(X_test, y_test))
`,
    [
      "Split first, and choose features on the training part only",
      "Scale twice",
      "Use more features",
      "Remove the test set",
    ],
    0,
    "Choosing the features has already seen the answers of the test rows. Put that step into the pipeline too, so it's fitted after the split.",
  ),
  bug(
    "test-tune",
    "ml",
    "Fifty Tries",
    "The best of 50 settings scored 89% on the test. In use it's 85%.",
    3,
    `
for depth in range(1, 51):
    model = Tree(max_depth=depth).fit(X_train, y_train)
    score = model.score(X_test, y_test)
    best = max(best, (score, depth))
print("test accuracy:", best[0])
`,
    [
      "Choose with a validation part and use the test once",
      "Try 500 depths",
      "Print the average",
      "Use a random depth",
    ],
    0,
    "The best of 50 tries is also the luckiest. Whatever you use for choosing can't tell you how good the choice is.",
  ),
  bug(
    "accuracy-rare",
    "ml",
    "99% and Useless",
    "A fraud model reports 99% accuracy and has never caught a fraud.",
    3,
    `
model.fit(X_train, y_train)        # 1% of the rows are fraud
said = model.predict(X_test)
print("accuracy:", (said == y_test).mean())
`,
    [
      "Report recall and precision for fraud",
      "Report the training accuracy",
      "Round to 100%",
      "Use a larger test set",
    ],
    0,
    "Saying “no fraud” every time is right in 99 of 100 cases. For rare things, ask how many were found and how many alarms were false.",
  ),
  bug(
    "group-split",
    "ml",
    "The Same Patient Twice",
    "A skin model is great in tests and poor in another hospital.",
    2,
    `
# 5 pictures of each of 2,000 patients
train, test = train_test_split(pictures, test_size=0.2)
model.fit(train)
`,
    ["Split by patient", "Use `test_size=0.5`", "Take one picture in all", "Sort the pictures"],
    0,
    "With a random split, pictures of the same person lie in both parts, and the model recognises the person.",
  ),
  bug(
    "time-split",
    "ml",
    "It Knew the Future",
    "The sales forecast is brilliant in tests, and poor from the first week.",
    1,
    `
train, test = train_test_split(sales, shuffle=True)
model.fit(train[features], train["amount"])
print(error(model.predict(test[features]), test["amount"]))
`,
    [
      "Train on the past and test on the weeks after",
      "Shuffle twice",
      "Leave out the features",
      "Use the median",
    ],
    0,
    "Shuffled, the model learns from Tuesday and Thursday to predict Wednesday. In use, there's no Thursday.",
  ),
  bug(
    "get-dummies",
    "ml",
    "Works in the Notebook",
    "In production, prediction fails with “expected 14 features, got 11”.",
    4,
    `
train = pd.get_dummies(train_raw)
model.fit(train, y)

new = pd.get_dummies(today_raw)
model.predict(new)
`,
    [
      "Use an encoder fitted on the training data",
      "Fill with random columns",
      "Train on today's data",
      "Leave out three rows",
    ],
    0,
    "Today no customer came from three of the cities, so three columns are missing. A fitted encoder remembers all of them, and their order.",
  ),
  bug(
    "target-inside",
    "ml",
    "One Feature Explains Everything",
    "A churn model reaches 99.8%. One column is responsible.",
    2,
    `
features = ["age", "plan", "monthly_fee",
            "days_since_cancellation", "tickets"]
model.fit(customers[features], customers["left"])
`,
    [
      "Leave out what's only known after the event",
      "Add more trees",
      "Scale the feature",
      "Use it twice",
    ],
    0,
    "Only people who left have a cancellation date. At the moment of prediction, nobody knows it.",
  ),
  bug(
    "knn-scale",
    "ml",
    "Only the Salary Counts",
    "A nearest-neighbour model ignores the age completely.",
    2,
    `
X = people[["age", "salary"]]      # 18-70 and 200000-3000000
model = KNeighborsClassifier(5).fit(X, y)
`,
    [
      "Scale the features first",
      "Use 500 neighbours",
      "Leave out the salary",
      "Measure age in days",
    ],
    0,
    "A difference of 40 years is nothing beside a difference of ₹50,000. Distances need features on the same scale.",
  ),
  bug(
    "cluster-id",
    "ml",
    "The Group That Moves",
    "The report says group 2 are the big spenders. This month, group 2 are students.",
    3,
    `
groups = KMeans(4).fit_predict(X_this_month)
# last month: group 2 = big spenders
send_offer(customers[groups == 2])
`,
    [
      "Keep last month's model, or name groups by their centres",
      "Use 5 groups",
      "Send it to group 3",
      "Sort the customers",
    ],
    0,
    "The numbers of clusters mean nothing, and change with each fit. What a group is, you see from its centre.",
  ),

  bug(
    "mean-of-means",
    "stats",
    "An Average That Lies",
    "Two colleges: 10 students with 90, 990 with 60. The report says 75.",
    2,
    `
by_college = marks.groupby("college")["mark"].mean()
average = by_college.mean()
print("average mark:", average)
`,
    ['`marks["mark"].mean()`', "`by_college.max()`", "`by_college.sum()`", "Round it"],
    0,
    "Averaging averages gives the small college as much weight as the large one. Over all students it's 60.3.",
  ),
  bug(
    "population-std",
    "stats",
    "Too Sure of Itself",
    "With 5 samples, the interval is right far less often than 95% of the time.",
    2,
    `
m = np.mean(sample)
s = np.std(sample)
low, high = m - t * s / np.sqrt(5), m + t * s / np.sqrt(5)
`,
    ["`np.std(sample, ddof=1)`", "`np.std(sample) * 2`", "Divide by 5", "Use the median"],
    0,
    "NumPy divides by n. For a sample, divide by n − 1, or the spread comes out too small. With 5 values that's 12%.",
  ),
  bug(
    "peeking",
    "stats",
    "Stop When It's Green",
    "The team's A/B tests are significant remarkably often, and nothing improves.",
    4,
    `
while True:
    wait_a_day()
    p = test(results_a(), results_b())
    if p < 0.05:
        announce("B wins!")
        break
`,
    [
      "Fix the number of visitors beforehand, and test once",
      "Use p < 0.5",
      "Look every hour",
      "Announce A instead",
    ],
    0,
    "Look every day and stop at the first success, and sooner or later chance alone will win. 5% false alarms only holds for one look.",
  ),
  bug(
    "nan-compare",
    "stats",
    "Nobody Is Missing",
    "The report counts 0 missing ages. There are 300.",
    1,
    `
missing = (table["age"] == np.nan).sum()
print("missing ages:", missing)
print("average age:", table["age"].mean())
`,
    ['`table["age"].isna().sum()`', "`== None`", "`== 0`", "`.count()`"],
    0,
    "NaN isn't equal to anything, not even to itself. Ask with `isna()`.",
  ),

  bug(
    "step-too-large",
    "maths",
    "Jumping Over the Valley",
    "Gradient descent on w² begins at 1 and ends at 10³⁰.",
    3,
    `
w = 1.0
for step in range(200):
    w = w - 1.2 * (2 * w)
print(w)
`,
    ["A rate below 1, such as 0.1", "More steps", "`w + ` instead of `w - `", "Begin at 2"],
    0,
    "Each step multiplies w by 1 − 2.4 = −1.4: it jumps over the lowest point and lands higher than before.",
  ),
  bug(
    "row-column",
    "maths",
    "Runs, but Nonsense",
    "The dot products of 3 users with 3 films look odd. There's no error.",
    3,
    `
users = np.array([[1, 0, 2], [0, 1, 1], [3, 1, 0]])  # a row for each user
films = np.array([[5, 1, 0], [0, 4, 1], [2, 2, 3]])  # a row for each film
scores = users @ films
`,
    ["`users @ films.T`", "`users * films`", "`films @ users`", "`users + films`"],
    0,
    "Row times column: the films must stand in columns. Both tables are 3 × 3, so nothing complains.",
  ),
  bug(
    "int-division",
    "maths",
    "Everything Is Black",
    "After preparing the pictures, nearly all pixels are 0.",
    2,
    `
picture = load("cat.png")          # whole numbers from 0 to 255
picture = picture // 255
batch.append(picture)
`,
    ["`picture / 255`", "`picture % 255`", "`picture // 25`", "`picture * 255`"],
    0,
    "`//` cuts off everything after the point. Only a pure white pixel stays 1.",
  ),

  bug(
    "chunk-overlap",
    "llm",
    "The Answer Between Two Chunks",
    "The bot misses rules that are in the document. They always lie at a border.",
    2,
    `
size = 500
chunks = [text[i:i + size] for i in range(0, len(text), size)]
store(chunks)
`,
    [
      "Let neighbours overlap, and cut at paragraphs",
      "Use `size = 50`",
      "Store the whole text as one",
      "Sort the chunks",
    ],
    0,
    "A sentence that's cut in half fits no question well. An overlap, or better a cut at paragraphs, keeps it whole somewhere.",
  ),
  bug(
    "two-embedders",
    "llm",
    "Search Finds Anything but the Answer",
    "After an upgrade, the search returns random passages.",
    2,
    `
index = load_index("docs.index")   # built last year with embed-small-v1
vector = embed(question, model="embed-large-v2")
hits = index.search(vector, k=5)
`,
    [
      "Embed the documents again with the same model",
      "Use `k=50`",
      "Ask twice",
      "Make the question longer",
    ],
    0,
    "Each embedding model has its own map. A place on one means nothing on the other.",
  ),
  bug(
    "history-grows",
    "llm",
    "The Bill Triples",
    "A chat becomes slower and dearer with each message, and fails after an hour.",
    4,
    `
messages = [{"role": "system", "content": RULES}]
while question := ask_user():
    messages.append({"role": "user", "content": question})
    reply = model(messages)
    messages.append({"role": "assistant", "content": reply})
`,
    [
      "Keep the rules and the last few turns, and sum up the rest",
      "Leave out the rules",
      "Ask shorter questions",
      "Send every message twice",
    ],
    0,
    "The whole conversation is sent and paid for each time. Its cost grows with the square of its length, until the context is full.",
  ),
  bug(
    "retry-storm",
    "llm",
    "Making It Worse",
    "The provider was slow for a minute. We were down for an hour.",
    6,
    `
def ask(prompt):
    while True:
        try:
            return client.send(prompt)
        except TooManyRequests:
            continue
`,
    [
      "Wait longer after each failure, with a little chance, and give up in the end",
      "Use more threads",
      "Catch all errors",
      "Remove the try",
    ],
    0,
    "Whoever is asked too often is now asked as fast as possible, by everybody at the same time.",
  ),
  bug(
    "eval-order",
    "llm",
    "The Judge Who Likes A",
    "The judge prefers the new version in 71% of cases. With names swapped, it prefers the old one.",
    3,
    `
for question in questions:
    new, old = new_bot(question), old_bot(question)
    verdict = judge(f"A: {new}\\nB: {old}\\nWhich is better?")
    wins += verdict == "A"
`,
    [
      "Ask in both orders and count only agreements",
      "Always put the old one first",
      "Ask for longer answers",
      "Use fewer questions",
    ],
    0,
    "Model judges lean towards one place. Ask twice with the places swapped, and count a win only when both agree.",
  ),

  bug(
    "skew",
    "ops",
    "Good on Monday, Bad on Tuesday",
    "Offline 88%, live 71%, from the first minute.",
    3,
    `
# training: average of the last 30 days, without today
def feature_live(user):
    return average(orders(user, days=30, include_today=True))
`,
    [
      "Use one and the same function for training and live",
      "Use 60 days",
      "Train again on the same data",
      "Add a cache",
    ],
    0,
    "One small difference in a definition, and the model sees numbers that it never learned from. One function, used in both places, can't drift apart.",
  ),
  bug(
    "cache-key",
    "ops",
    "Someone Else's Marks",
    "Asha sees Ravi's marks. Only sometimes.",
    2,
    `
def summary(user, term):
    key = f"summary:{term}"
    if key not in cache:
        cache[key] = model(marks(user, term))
    return cache[key]
`,
    [
      "Put the user into the key",
      "Clear the cache each night",
      "Use a larger cache",
      "Ask the model to be careful",
    ],
    0,
    "Whoever comes first fills the cache for everybody. Everything that the answer depends on belongs in the key.",
  ),
  bug(
    "silent-default",
    "ops",
    "Everyone Is Average",
    "Since Thursday all risk scores are 0.5. No alarm went off.",
    5,
    `
def score(customer):
    try:
        return model.predict(features(customer))
    except Exception:
        return 0.5
`,
    [
      "Log and count failures, and raise an alarm",
      "Return 0.4",
      "Try ten times",
      "Catch it earlier",
    ],
    0,
    "A fallback is fine. A fallback that nobody hears about turns a broken model into quiet damage.",
  ),
  bug(
    "latest-tag",
    "ops",
    "It Worked Yesterday",
    "The same code gives other results after a restart.",
    2,
    `
# Dockerfile
FROM python:latest
RUN pip install numpy scikit-learn
COPY . /app
`,
    [
      "Name exact versions here and in the next line",
      "Restart again",
      "Copy the files first",
      "Use a larger machine",
    ],
    0,
    "“latest” is something else each month. Fix the versions of Python and of all packages.",
  ),
];
