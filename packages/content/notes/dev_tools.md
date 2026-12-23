# 2

## 12 | One room for each project

Project A needs pandas 1, project B pandas 2. Installed into one Python, the second destroys the first. A **virtual environment** is a folder with its own Python and its own packages: one room for each project.

```text In the terminal
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install pandas
deactivate
```

After `activate`, `python` and `pip` mean those in the folder. Close the terminal, and you're outside again. If an import fails though you've installed the package, nine times out of ten you installed it into another room. Ask where you are:

```run Read the path. Is this a virtual environment?
import sys

print(sys.executable)
print(sys.prefix != sys.base_prefix)
```

- Never `sudo pip install`: it changes the Python your system needs.
- Don't put `.venv` into Git. It's large, and it only fits your machine.
- `uv` does all this far quicker: `uv venv`, `uv pip install pandas`. The idea is the same.

? `import pandas` fails though `pip install pandas` just worked. The most likely reason?

- pip and python belong to different environments

* pandas is broken
* The internet was too slow
* Python needs a restart of the computer
  = Use `python -m pip install …`: it installs into exactly the Python you're running.

## 11 | The same tomorrow, and on every machine

“It works on my machine” means: my versions differ from yours. Write them down.

```text requirements.txt
pandas==2.3.1
scikit-learn==1.7.0
```

```run Allow any version from 2.1 up to, but not including, 3.
wants = {"pandas": (2, 1)}
has = {"pandas": (2, 3, 1)}
for name, least in wants.items():
    fine = has[name][: len(least)] >= least and has[name][0] == least[0]
    print(name, has[name], "fits" if fine else "doesn't fit")
```

Three numbers, such as 2.3.1: the first changes when something may **break**, the second when something is **added**, the third when something is **repaired**. So `>=2.1,<3` is a sensible wish.

- **What you need** (`pyproject.toml` or a short list): pandas, scikit-learn.
- **What you got** (a lock file such as `uv.lock`, or `pip freeze`): every package, with the exact version, also those that came along.

Keep both. The first is for people, the second makes the server run exactly what you tested.

! Mind the spelling when you install. Fake packages with nearly the same name exist, and `pip install` runs their code at once.

? Why isn't a list of names without versions enough?

- Next month, the same command installs something else

* pip refuses it
* It's slower
* Names can change
  = Your code didn't change, and still it breaks. A lock file prevents that.

# 3

## 11 | Notebooks: great for looking, bad for keeping

A notebook shows code, pictures and thoughts together. For trying things out, nothing is better. It has one trap: cells run in **your** order, and not from top to bottom.

```run Play a notebook: run the cells as 1, 3, 2. What's the result?
def cell_1(m): m["price"] = 100
def cell_2(m): m["price"] = m["price"] * 1.18
def cell_3(m): m["bill"] = m["price"] * 2

memory = {}
for cell in (cell_1, cell_2, cell_2, cell_3):   # someone pressed cell 2 twice
    cell(memory)
print(round(memory["bill"], 2), "and it should be", 100 * 1.18 * 2)
```

Nobody sees afterwards that a cell ran twice. The number simply is wrong.

- **Restart and run all** before you believe a result, and always before you share it.
- A cell that changes its own input is dangerous. Give the result a new name.
- Imports and settings stand in the first cell.
- Clear large outputs before you save: they blow up the file, and may hold customers' data.

? A notebook gives another number after “Restart and run all”. What was wrong?

- The old result depended on the order in which cells were run

* The restart broke it
* Python calculates differently
* The data changed
  = Something from an old cell was still in memory. Only the clean run counts.

## 11 | From notebook to script

As soon as something is needed a second time, move it out: into functions, in a file, that a notebook can import and a server can run.

```run Write clean() so that it also removes rows without a name.
def clean(rows):
    """Rows with a real mark, and names without spaces around them."""
    return [{**r, "name": r["name"].strip()} for r in rows if r["mark"] is not None]

def average(rows):
    return sum(r["mark"] for r in rows) / len(rows)

def main():
    rows = [{"name": " Asha", "mark": 80}, {"name": "Dev", "mark": None}]
    print(clean(rows))
    print(average(clean(rows)))

if __name__ == "__main__":
    main()
```

: Copy the working cells | Into a file such as `report.py`.
: Cut into functions | What goes in, what comes out? No hidden variables.
: Take out what's fixed | Paths, dates and limits become arguments.
: Write one test | With three rows you can check in your head.

In the notebook, put `%load_ext autoreload` and `%autoreload 2` into the first cell. Then it picks up changes in your file without a restart.

> A good share of work: the notebook asks and shows, the module calculates.

? What's the main reason to move code into functions?

- They can be tested and used again without the notebook

* They run faster
* Notebooks can't hold loops
* It looks more serious
  = A function has clear inputs. A cell depends on everything that ran before it.

# 4

## 12 | Save points for your work

`report_final_v3_really.py` is the poor man's Git. Git keeps every version, with a message, and lets you go back.

```text The daily round
git status                 # what changed?
git diff                   # what exactly?
git add clean.py           # this goes into the next save point
git commit -m "drop rows without a mark"
git log --oneline
```

There are three places: your **files**, the **stage** (what goes into the next commit), and the **history**. The stage surprises beginners. It lets you change five things and save them as two sensible commits.

```run Change b.py as well after the add. Which version is committed?
files, stage, history = {"a.py": "1", "b.py": "1"}, {}, []

def add(name): stage[name] = files[name]
def commit(message): history.append((message, dict(stage)))

add("a.py"); add("b.py"); commit("start")
files["a.py"] = "2"
add("a.py")
files["a.py"] = "3"
commit("second")
print(history[-1])
```

The commit holds what was on the stage, version 2, and not what's in the file now.

- A commit does one thing, and its message ends the sentence “This will…”
- Commit often. A small step is easy to understand and easy to take back.

! `.gitignore` keeps things out: `.venv/`, data, and above all `.env` with your keys. Once a key is in the history, it's out in the world.

? You changed a file after `git add`. What will `git commit` save?

- The version from the moment of the add

* The newest version
* Both
* Nothing
  = Add takes a photo. Later changes need another add.

## 12 | Branches, and ways back

A **branch** is a second line of history: try something there, and `main` stays fine.

```text
git switch -c better-prices      # a new branch, and go there
git commit -am "try log prices"
git switch main
git merge better-prices
```

If both lines changed the same place, Git can't decide: a **conflict**. It writes both versions into the file, between `<<<<<<<` and `>>>>>>>`. Choose, delete the marks, run your tests, commit. It's not an accident, it's a question.

### I broke something

- Not added yet, and I want the old file: `git restore clean.py`
- Added by mistake: `git restore --staged clean.py`
- Wrong message: `git commit --amend`, as long as nobody has it yet
- A bad commit that others have: `git revert <id>`, which adds a new commit that undoes it
- “I've lost everything”: `git reflog` remembers where you've been, for weeks

```run Undo commit 2 with a revert. Is the history longer or shorter afterwards?
history = [("1", 100), ("2 broken", 0)]
history.append(("revert 2", history[0][1]))
print(history)
print("value now:", history[-1][1])
```

! `git push --force` replaces what others have. On a shared branch, never.

? A bad commit is on `main`, and others have pulled it. What's right?

- `git revert`: a new commit that undoes it

* `git reset` and push with force
* Delete the repository
* Edit the old commit
  = History that others have stays as it is. You add to it.

# 5

tasks: pb-review-diff

## 12 | Working on the same thing

Git is on your machine, GitHub is where you meet. The way is always the same: branch, commits, **pull request**, review, merge.

```text
git switch -c fix-late-orders
git commit -am "count late orders by local day"
git push -u origin fix-late-orders
```

Then open the pull request on GitHub: “I'd like to put this into main. Please look at it.”

### A request people like to read

- **Small.** 100 lines get a careful look, 2,000 get “looks good”.
- **Why** before what: “Orders after 18:30 UTC landed on the wrong day.”
- How you checked it: the command, the numbers before and after, a picture.

```run A request with 1,900 changed lines: how would you cut it up?
def advice(lines):
    return "read in one go" if lines <= 200 else "cut it up" if lines <= 800 else "nobody will read this carefully"

for lines in (80, 450, 1900):
    print(lines, advice(lines))
```

Before you begin in the morning: `git switch main`, `git pull`, new branch. Most conflicts come from branches that live for weeks.

? Your request mixes a repair, renamed files and a new feature. What's best?

- Three requests

* One, to save time
* Push straight to main
* Leave out the description
  = A reviewer can't see the repair among 40 renamed files, and you can't take back one without the others.

## 11 | Reviewing, and being reviewed

A review isn't an exam. It's a second pair of eyes for the things the first pair is blind to.

Look in this order: **Does it do the right thing? What about empty, missing, twice? Is it tested? Can I understand it?** The names of variables come last, and a tool should take care of the commas.

```run There are two mistakes in here. Which would you mention first?
def average_per_day(orders, days):
    total = 0
    for order in orders:
        total += order["amount"]
    return total / days

print(average_per_day([{"amount": 100}, {"amount": 50}], 2))
```

(What if `days` is 0? And do refunded orders count? The second one is a question, not an order: “Should refunds count here?”)

- Write about the code and not about the person: “This fails for an empty list”, not “You forgot…”
- Say how much it matters: “must” or “just an idea”.
- Say what's good, too. It teaches as much.

If it's your code: thank them, don't defend it at once, and answer each remark, with a change or a reason.

### Issues

A good report holds what you did, what you expected, what happened, and the smallest example that shows it. Making that example finds the reason half of the time.

? What should a review look at first?

- Whether it does the right thing, also in odd cases

* The names
* The spaces
* How long it took
  = A beautifully named function that counts refunds as sales is still wrong.

# 6

tasks: pb-status-codes

## 12 | Asking a server

Your browser, an app and your Python script all speak the same way: a **request** goes out, a **response** comes back. That's HTTP.

```text
GET /orders/7?detail=full HTTP/1.1
Host: api.shop.in
Authorization: Bearer …

HTTP/1.1 200 OK
Content-Type: application/json

{"id": 7, "total": 250}
```

- **Method**: GET reads, POST makes something new, PUT or PATCH changes, DELETE removes.
- **Path and query**: which thing, and how.
- **Headers**: notes on the envelope: who you are, which language you speak.
- **Body**: the content, mostly JSON.

```run Take a URL with a space and an & in the search text. What do they become?
from urllib.parse import parse_qs, urlencode, urlparse

url = "https://api.shop.in/orders?" + urlencode({"city": "New Delhi", "page": 2})
print(url)
print(parse_qs(urlparse(url).query))
```

GET must be harmless: asking twice changes nothing. POST isn't. If your payment request gets no answer, was it paid or not? That's why good APIs let you send an **idempotency key**: the same key twice pays once.

? A POST for a payment timed out. What may you do?

- Send it again with the same idempotency key

* Send it again and hope
* Assume that it failed
* Switch to GET
  = The server may have done the work, and only the answer got lost.

## 11 | Reading the answer

The first digit of the status tells you whose turn it is.

- **2xx** fine. **3xx** look over there.
- **4xx** you did something wrong: 400 bad request, 401 who are you?, 403 you may not, 404 isn't here, 429 too many.
- **5xx** the server did something wrong.

Repeat 5xx and 429 after a pause. Repeating a 400 is pointless: the same mistake gives the same answer.

```run Read the total safely when "items" is missing altogether.
import json

body = '{"id": 7, "customer": null, "items": [{"price": 100}, {"price": 150}]}'
data = json.loads(body)
print(data["customer"])
print(sum(item["price"] for item in data.get("items", [])))
print((data["customer"] or {}).get("name", "unknown"))
```

Note the last line: the key `customer` **is** there, and its value is null. `data.get("customer", {})` would give `None`, and `.get("name")` on that fails.

### Try it by hand first

```text
curl -i https://api.github.com/zen
```

`-i` shows the headers. If it fails with curl, your Python isn't to blame.

> The answer isn't always JSON. A proxy may send an HTML page with “502 Bad Gateway”. Check the status before you parse.

? You get a 429. What's the right reaction?

- Wait, as long as `Retry-After` says, and try again

* Try again at once, ten times
* Change the request
* Give up for good
  = It means “too many requests”. Asking faster makes it worse.

# 7

tasks: pb-paginate

## 12 | A call that survives bad days

A first try with `requests` is one line. In real use, three things are missing.

```py
import os, requests

response = requests.get(
    "https://api.shop.in/orders",
    params={"city": "Pune"},
    headers={"Authorization": f"Bearer {os.environ['SHOP_KEY']}"},
    timeout=10,
)
response.raise_for_status()
orders = response.json()
```

: timeout | Without it, a silent server makes your program wait forever.
: raise_for_status | Turns a 4xx or 5xx into an error, so you don't treat an error page as data.
: The key from the environment | Never in the code, never in Git, never in a screenshot.

```run Make the server fail 4 times. After how many seconds do you give up?
def call_with_patience(call, tries=4):
    waited = 0
    for i in range(tries):
        try:
            return call(), waited
        except ConnectionError:
            if i == tries - 1:
                raise
            waited += 2**i

answers = iter([ConnectionError, ConnectionError, "ok"])
def call():
    a = next(answers)
    if a is ConnectionError:
        raise a("no answer")
    return a

print(call_with_patience(call))
```

Waiting 1, 2, 4 seconds gives a tired server time to recover. Add a little chance, or a thousand clients all come back in the same second.

? What's the worst about a request without a timeout?

- Your program can hang forever, without an error

* It's refused
* It costs more
* It returns half the data
  = A crash can be seen. A script that waits all night looks as if it were working.

## 11 | Many pages, many calls

APIs give 100 rows at a time and tell you how to get the next ones: a page number or, better, a **cursor**.

```run The server says next is None on page 1. Is the loop still right?
pages = {None: {"items": [1, 2], "next": "b"}, "b": {"items": [3], "next": None}}

def everything(get):
    items, cursor = [], None
    while True:
        page = get(cursor)
        items += page["items"]
        cursor = page["next"]
        if cursor is None:
            return items

print(everything(pages.get))
```

- **Be polite**: keep below the limit, and pause between calls.
- **Keep what you have**: save each page as it comes. If page 80 fails, go on from there.
- **Save the raw answer**: when you find a mistake in your parsing, you won't have to ask again.
- **Several at once**: with `ThreadPoolExecutor(8)`, 100 slow calls take a tenth of the time, since your program mostly waits.

### Test without the internet

Pass the function that fetches as an argument, as above. In a test, a dictionary plays the server: quick, free, and it can be as nasty as you like.

? Why save the raw answers before you parse them?

- A mistake in parsing can then be repaired without calling again

* It's faster
* APIs demand it
* JSON can't be parsed twice
  = Calls cost time and money, and tomorrow the data may be gone.

# 8

## 12 | pytest in ten minutes

Put functions named `test_…` into files named `test_….py`, and run `pytest`. It finds them, runs them, and shows for each failure what was expected and what came.

```py test_prices.py
import pytest
from prices import discount

def test_nothing_below_500():
    assert discount(499) == 0

@pytest.mark.parametrize("total, off", [(500, 50), (1000, 100), (0, 0)])
def test_table(total, off):
    assert discount(total) == off

def test_negative_is_refused():
    with pytest.raises(ValueError):
        discount(-1)
```

```run Write discount() so that all three hold.
def discount(total):
    if total < 0:
        raise ValueError("A total can't be negative")
    return total // 10 if total >= 500 else 0

for total, off in [(499, 0), (500, 50), (1000, 100), (0, 0)]:
    assert discount(total) == off, (total, discount(total))
print("passed")
```

`parametrize` runs one test with many inputs, and each shows up by itself. That's the cheapest way to cover the edges.

- `pytest -k price` runs only what has “price” in its name.
- `pytest -x` stops at the first failure.
- `pytest --lf` repeats only those that failed last time.

? Which test would you write first for a function that was just repaired?

- One that fails with the old code

* One with random numbers
* One that prints the result
* None, it works now
  = It proves the repair, and makes sure the mistake doesn't come back.

## 12 | Tests for data and models

Your code depends on a database, an API, today's date. In a test, replace them by something small and fixed.

```run Test what happens when the shop has no sales at all.
def report(load, today):
    rows = [r for r in load() if r["day"] == today]
    return {"day": today, "orders": len(rows), "total": sum(r["amount"] for r in rows)}

fake = lambda: [{"day": "2026-03-01", "amount": 100}, {"day": "2026-03-02", "amount": 70}]
assert report(fake, "2026-03-01") == {"day": "2026-03-01", "orders": 1, "total": 100}
print("passed")
```

`load` and `today` come in from outside, so the test decides what they are. That's the whole secret of code that can be tested.

A **fixture** in pytest prepares something for many tests: a small table, a temporary folder (`tmp_path`).

### What to test in ML

You can't test that accuracy is 0.87. You can test:

- the shape and the range of the output: chances between 0 and 1
- that the same seed gives the same result
- that a model **learns ten rows by heart**; if it can't, training is broken
- that things which mustn't matter don't: the same text with an extra space gets the same answer
- that it beats the simplest baseline on a fixed small set

? Why pass today's date in as an argument?

- The test can choose the day, and gives the same result every day

* Python can't read the date in tests
* It's faster
* Dates are secret
  = A test that uses the real date fails one day without any change to the code.

# 9

## 12 | Finding your way in strange code

In your first job, you'll read ten lines for each one you write. Don't begin with the first file. Begin with a **question**: what happens when someone presses “Pay”?

: Read the README and run it | If it doesn't run, that's your first finding.
: Look at the folders | Names tell half of it.
: Find the way in | `main.py`, the routes, or the tests.
: Follow one request | From the way in to the database and back. Leave everything else out.
: Draw it | Five boxes on paper.

```text Tools that help
git log --oneline -- payments.py      # how did it become like this?
git blame payments.py                 # who, when, and with which message
grep -rn "apply_discount" .           # where is it used?
```

```run Find out where `price` changes. Which line would you put a print at?
def load(): return {"price": 100, "city": "Pune"}
def tax(order): return {**order, "price": order["price"] * 1.18}
def ship(order): return {**order, "price": order["price"] + 40} if order["city"] != "Pune" else order

order = load()
for step in (tax, ship):
order = step(order)
print(step.**name**, order)

````

**Tests are the best guide**: they show how something is meant to be used, and they're never out of date.

? You need to understand a large project. What do you do first?
* Run it, and follow one real case through it
- Read all files in order
- Rewrite it
- Read only the comments
= One path from end to end teaches more than a hundred files read halfway.

## 11 | Changing what you didn't write
**Chesterton's fence**: if you find a fence across a road, don't take it away until you know why it's there. That odd `if city != "Pune"` cost somebody a night. Ask `git blame` before you delete it.

: Make it visible | Write a test that shows what the code does today, right or wrong.
: Change one thing | Either tidy up or change what it does. Never both in one commit.
: Run everything | The tests, and the program itself.
: Leave a trace | A sentence on why, where the next one will look.

```run The old function rounds oddly. Write down what it does before you touch it.
def old(amount):
    return int(amount * 100 + 0.5) / 100

for amount in (1.005, 2.675, 10, 0):
    print(amount, "->", old(amount))
````

### Reading AI's code

An assistant writes 200 lines in ten seconds, and they look good. They're strange code, like any other. Can you explain every line? Does the function it calls exist in your version? What happens with an empty list? What you hand in is yours, whoever typed it.

> A question that took you 30 minutes should be asked, together with what you've tried. One that took you 2 minutes shouldn't yet.

? You find a strange special case with no comment. What now?

- Look in the history why it's there

* Delete it, the code gets shorter
* Copy it elsewhere
* Ignore it for good
  = Most strange lines repair something that once really happened.

# 10 | Your Own Small Web Service | Put a function behind an address, and let others call it.

tasks: pb-parse-env

## 12 | A function with an address

You've written a function that guesses a price. How can the app of a colleague use it? Give it an address: a small web service.

```py main.py
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()

class Home(BaseModel):
    area: float = Field(gt=0, le=20000)
    rooms: int = Field(ge=1, le=20)

@app.post("/price")
def price(home: Home) -> dict:
    return {"lakh": round(home.area * 0.05 + home.rooms * 2, 1)}

@app.get("/health")
def health() -> dict:
    return {"ok": True}
```

Start it with `uvicorn main:app --reload` and open `/docs`: FastAPI has made a page where you can try it.

```run Send an area of -5. Who should notice, and what should come back?
def price(body):
    if not isinstance(body.get("area"), (int, float)) or not 0 < body["area"] <= 20000:
        return 422, {"error": "area must be between 0 and 20,000"}
    return 200, {"lakh": round(body["area"] * 0.05 + body.get("rooms", 1) * 2, 1)}

print(price({"area": 900, "rooms": 2}))
print(price({"area": "big"}))
```

The class `Home` does that check for you. Whatever comes from outside is wrong until it's checked.

? Why does the service have `/health`?

- So that other programs can ask whether it's alive

* FastAPI needs it
* For the documentation
* To warm up the model
  = The platform asks it every few seconds and restarts the service if no answer comes.

## 11 | Online, and safe

On your laptop, the service ends when you close it. A platform runs it for you: you give it your code or a container, and it gives you an address.

- **Settings from outside**: port, keys, the address of the database. The same code runs everywhere.
- **Load the model once**, at the start and not for each request.
- **Limits**: how large may a request be, how many a minute?
- **Logs**: time, path, status, how long it took. No personal data.

```run Set the limit to 2 a minute. What does the third caller get?
from collections import deque

def make_guard(most, window=60):
    seen = deque()
    def allowed(now):
        while seen and seen[0] <= now - window:
            seen.popleft()
        if len(seen) >= most:
            return 429
        seen.append(now)
        return 200
    return allowed

guard = make_guard(3)
print([guard(t) for t in (0, 5, 10, 15, 61)])
```

! `CORS: *`, no login and a paid AI key behind it: within a day, someone else is using your money. Put a login or at least a limit in front of everything that costs.

? Where should the model be loaded?

- Once, when the service starts

* In every request
* In the browser
* In `/health`
  = Loading takes seconds. Each caller would wait for it, and memory would run out.
