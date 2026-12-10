import type { LangKit } from "./kit.js";

const src = String.raw;
const file = (code: string) => ({ "main.py": code });

const HEAD = src`from fastapi import FastAPI
from fastapi.responses import JSONResponse

app = FastAPI()


def reply(body, status=200):
    """Send body as JSON with a status code. It is given to you."""
    return JSONResponse(body, status_code=status)

`;
const START = HEAD + "# Your routes go here.\n";
const withImports = (extra: string) =>
  HEAD.replace(
    "from fastapi.responses import JSONResponse",
    `from fastapi.responses import JSONResponse${extra}`,
  );
const HELLO = src`@app.get("/hello")
def hello():
    return {"message": "Hello, Witness"}
`;

/** FastAPI: every task's starting file, answer and last hint. */
export const fastapiKit: LangKit = {
  "1e": {
    starter: file(START),
    solution: file(HEAD + HELLO),
    hint: '@app.get("/hello") above a function that returns {"message": "Hello, Witness"}. FastAPI turns the dictionary into JSON.',
  },
  "1m": {
    starter: file(START),
    solution: file(
      HEAD +
        src`@app.get("/greet/{name}")
def greet(name: str):
    return {"greeting": "Namaste, " + name}
`,
    ),
    hint: 'Put {name} in the path and add a parameter called name to the function: @app.get("/greet/{name}").',
  },
  "1h": {
    starter: file(START),
    solution: file(
      withImports(", PlainTextResponse") +
        src`@app.get("/ping")
def ping():
    return PlainTextResponse("pong")


@app.get("/about")
def about():
    return {"app": "witness-api", "version": "1.0"}
`,
    ),
    hint: 'A function that returns a dictionary is sent as JSON. For plain text return PlainTextResponse("pong") (import it from fastapi.responses).',
  },
  "2e": {
    starter: file(START),
    solution: file(
      HEAD +
        src`@app.get("/add")
def add(a: int, b: int):
    return {"sum": a + b}
`,
    ),
    hint: "A function parameter that is not in the path is read from the query string. Declare it as an int: def add(a: int, b: int).",
  },
  "2m": {
    starter: file(START),
    solution: file(
      HEAD +
        src`notes = []


@app.post("/notes")
def add_note(body: dict):
    title = body.get("title")
    if not isinstance(title, str) or not title.strip():
        return reply({"error": "title is required"}, 400)
    note = {"id": len(notes) + 1, "title": title}
    notes.append(note)
    return reply(note, 201)


@app.get("/notes")
def list_notes():
    return notes
`,
    ),
    hint: "Declare the JSON body as a parameter: def add_note(body: dict). Keep notes = [] at the top of the file, and use len(notes) + 1 for the next id.",
  },
  "2h": {
    starter: file(START),
    solution: file(
      HEAD +
        src`@app.post("/signup")
def signup(body: dict):
    name = body.get("name")
    email = body.get("email")
    age = body.get("age")
    problems = []
    if not isinstance(name, str) or not name.strip():
        problems.append("name is required")
    if not isinstance(email, str) or "@" not in email or "." not in email.split("@", 1)[1]:
        problems.append("email is not valid")
    if isinstance(age, bool) or not isinstance(age, int) or not 13 <= age <= 120:
        problems.append("age must be between 13 and 120")
    if problems:
        return reply({"errors": problems}, 400)
    return reply({"ok": True, "name": name}, 201)
`,
    ),
    hint: "Check the type before the value: isinstance(age, int). Note that True is also an int in Python, so rule bool out.",
  },
  "3e": {
    starter: file(START),
    solution: file(
      HEAD +
        src`books = {1: "Malgudi Days", 2: "Train to Pakistan", 3: "The White Tiger"}


@app.get("/books/{book_id}")
def get_book(book_id: int):
    title = books.get(book_id)
    if title is None:
        return reply({"error": "book not found"}, 404)
    return {"id": book_id, "title": title}
`,
    ),
    hint: "dict.get returns None for a missing key. Then return reply({...}, 404) instead of the book.",
  },
  "3m": {
    starter: file(START),
    solution: file(
      withImports("").replace(
        "from fastapi import FastAPI",
        "from fastapi import FastAPI, Response",
      ) +
        src`tasks = []
next_id = 1


@app.post("/tasks")
def add_task(body: dict):
    global next_id
    title = body.get("title")
    if not isinstance(title, str) or not title.strip():
        return reply({"error": "title is required"}, 400)
    task = {"id": next_id, "title": title, "done": False}
    next_id += 1
    tasks.append(task)
    return reply(task, 201)


@app.get("/tasks")
def list_tasks():
    return tasks


@app.delete("/tasks/{task_id}")
def delete_task(task_id: int):
    for task in tasks:
        if task["id"] == task_id:
            tasks.remove(task)
            return Response(status_code=204)
    return reply({"error": "task not found"}, 404)
`,
    ),
    hint: "A function that changes a module variable must say global next_id first. Return Response(status_code=204) for a delete.",
  },
  "3h": {
    starter: file(START),
    solution: file(
      HEAD.replace("from fastapi import FastAPI", "from fastapi import FastAPI") +
        src`tasks = []
next_id = 1


@app.post("/tasks")
def add_task(body: dict):
    global next_id
    title = body.get("title")
    if not isinstance(title, str) or not title.strip():
        return reply({"error": "title is required"}, 400)
    if any(task["title"].lower() == title.lower() for task in tasks):
        return reply({"error": "task already exists"}, 409)
    task = {"id": next_id, "title": title, "done": False}
    next_id += 1
    tasks.append(task)
    return reply(task, 201)


@app.get("/tasks")
def list_tasks():
    return tasks


@app.put("/tasks/{task_id}")
def update_task(task_id: str, body: dict):
    if not task_id.isdigit():
        return reply({"error": "id must be a number"}, 400)
    for task in tasks:
        if task["id"] == int(task_id):
            task["done"] = bool(body.get("done"))
            return task
    return reply({"error": "task not found"}, 404)
`,
    ),
    hint: "Declare the id as str so FastAPI does not answer 422 for you, then use task_id.isdigit() for the 400.",
  },
  "4e": {
    starter: file(START),
    solution: file(
      HEAD +
        src`class Library:
    """The repository: the only code that knows how books are kept."""

    def __init__(self):
        self.books = []

    def add(self, title, author):
        book = {"id": len(self.books) + 1, "title": title, "author": author}
        self.books.append(book)
        return book

    def all(self):
        return sorted(self.books, key=lambda book: book["title"])

    def find(self, book_id):
        return next((book for book in self.books if book["id"] == book_id), None)


library = Library()


@app.post("/library")
def add_book(body: dict):
    return reply(library.add(body.get("title"), body.get("author")), 201)


@app.get("/library")
def list_books():
    return library.all()


@app.get("/library/{book_id}")
def get_book(book_id: int):
    book = library.find(book_id)
    if book is None:
        return reply({"error": "book not found"}, 404)
    return book
`,
    ),
    hint: "Make a small class with add, all and find. Create one instance at the top of the file and let every route call it.",
  },
  "4m": {
    starter: file(START),
    solution: file(
      HEAD.replace("from fastapi import FastAPI", "from fastapi import FastAPI, Response") +
        src`class Library:
    def __init__(self):
        self.books = []
        self.last_id = 0

    def add(self, title, author):
        self.last_id += 1
        book = {"id": self.last_id, "title": title, "author": author}
        self.books.append(book)
        return book

    def list(self, author=None):
        found = [b for b in self.books if author is None or b["author"].lower() == author.lower()]
        return sorted(found, key=lambda book: book["title"])

    def find(self, book_id):
        return next((book for book in self.books if book["id"] == book_id), None)

    def remove(self, book_id):
        book = self.find(book_id)
        if book is not None:
            self.books.remove(book)
        return book is not None


library = Library()


@app.post("/library")
def add_book(body: dict):
    return reply(library.add(body.get("title"), body.get("author")), 201)


@app.get("/library")
def list_books(author: str | None = None):
    return library.list(author)


@app.get("/library/{book_id}")
def get_book(book_id: int):
    book = library.find(book_id)
    if book is None:
        return reply({"error": "book not found"}, 404)
    return book


@app.delete("/library/{book_id}")
def delete_book(book_id: int):
    if not library.remove(book_id):
        return reply({"error": "book not found"}, 404)
    return Response(status_code=204)
`,
    ),
    hint: "An optional query value has a default: author: str | None = None. Compare both sides in lower case, and keep a separate last_id so ids are never reused.",
  },
  "4h": {
    starter: file(START),
    solution: file(
      HEAD +
        src`items = []


@app.post("/items")
def add_item(body: dict):
    item = {"id": len(items) + 1, "name": body.get("name")}
    items.append(item)
    return reply(item, 201)


@app.get("/items")
def list_items(page: int = 1, size: int = 10):
    if page < 1:
        return reply({"error": "page must be at least 1"}, 400)
    if size < 1:
        return reply({"error": "size must be at least 1"}, 400)
    start = (page - 1) * size
    total = len(items)
    return {
        "items": items[start : start + size],
        "page": page,
        "size": size,
        "total": total,
        "pages": -(-total // size),
    }
`,
    ),
    hint: "Slicing past the end of a list is safe in Python: items[start:start + size]. -(-total // size) rounds up.",
  },
  "5e": {
    starter: file(START),
    solution: file(
      HEAD +
        src`import secrets

PASSWORDS = {"asha": "pass123", "admin": "admin123"}


@app.post("/login")
def login(body: dict):
    username = body.get("username")
    password = body.get("password")
    if not username or not password:
        return reply({"error": "username and password are required"}, 400)
    if PASSWORDS.get(username) != password:
        return reply({"error": "wrong username or password"}, 401)
    return {"token": secrets.token_hex(16)}
`,
    ),
    hint: "secrets.token_hex(16) makes a random token. Check for missing fields (400) before you compare the password (401).",
  },
  "5m": {
    starter: file(START),
    solution: file(
      HEAD +
        src`import secrets

from fastapi import Request

PASSWORDS = {"asha": "pass123", "admin": "admin123"}
sessions = {}


def current_user(request: Request):
    header = request.headers.get("authorization", "")
    if not header.startswith("Bearer "):
        return None
    return sessions.get(header[len("Bearer "):])


@app.post("/login")
def login(body: dict):
    username = body.get("username")
    password = body.get("password")
    if not username or not password:
        return reply({"error": "username and password are required"}, 400)
    if PASSWORDS.get(username) != password:
        return reply({"error": "wrong username or password"}, 401)
    token = secrets.token_hex(16)
    sessions[token] = username
    return {"token": token}


@app.get("/me")
def me(request: Request):
    user = current_user(request)
    if user is None:
        return reply({"error": "login required"}, 401)
    return {"username": user}
`,
    ),
    hint: "Add a request: Request parameter to read request.headers. sessions maps each token to its username.",
  },
  "5h": {
    starter: file(START),
    solution: file(
      HEAD +
        src`import secrets

from fastapi import Request

PASSWORDS = {"asha": "pass123", "admin": "admin123"}
sessions = {}


def current_user(request: Request):
    header = request.headers.get("authorization", "")
    if not header.startswith("Bearer "):
        return None
    return sessions.get(header[len("Bearer "):])


@app.post("/login")
def login(body: dict):
    username = body.get("username")
    password = body.get("password")
    if not username or not password:
        return reply({"error": "username and password are required"}, 400)
    if PASSWORDS.get(username) != password:
        return reply({"error": "wrong username or password"}, 401)
    token = secrets.token_hex(16)
    sessions[token] = username
    return {"token": token}


@app.get("/me")
def me(request: Request):
    user = current_user(request)
    if user is None:
        return reply({"error": "login required"}, 401)
    return {"username": user}


@app.get("/admin/report")
def report(request: Request):
    user = current_user(request)
    if user is None:
        return reply({"error": "login required"}, 401)
    if user != "admin":
        return reply({"error": "admins only"}, 403)
    return {"report": "ok"}
`,
    ),
    hint: "Ask who is calling first (401 when nobody), then whether that user is admin (403 when not).",
  },
  "6e": {
    starter: file(
      HEAD +
        src`pets = {}


@app.post("/pets")
def add_pet(body: dict):
    name = body.get("name")
    if not isinstance(name, str) or not name.strip():
        return reply({"error": "name is required"}, 400)
    pet_id = len(pets) + 1
    pets[pet_id] = name
    return reply({"id": pet_id, "name": name}, 200)


@app.get("/pets/{pet_id}")
def get_pet(pet_id: int):
    if pet_id not in pets:
        return reply({"error": "pet not found"}, 200)
    return {"id": pet_id, "name": pets[pet_id]}
`,
    ),
    solution: file(
      HEAD +
        src`pets = {}


@app.post("/pets")
def add_pet(body: dict):
    name = body.get("name")
    if not isinstance(name, str) or not name.strip():
        return reply({"error": "name is required"}, 400)
    pet_id = len(pets) + 1
    pets[pet_id] = name
    return reply({"id": pet_id, "name": name}, 201)


@app.get("/pets/{pet_id}")
def get_pet(pet_id: int):
    if pet_id not in pets:
        return reply({"error": "pet not found"}, 404)
    return {"id": pet_id, "name": pets[pet_id]}
`,
    ),
    hint: "A created pet is 201 and a missing pet is 404. Two numbers in two reply calls are wrong.",
  },
  "6m": {
    starter: file(
      HEAD +
        src`@app.get("/range")
def number_range(start: int, end: int):
    numbers = list(range(start, end))
    return {"numbers": numbers, "count": len(numbers)}
`,
    ),
    solution: file(
      HEAD +
        src`@app.get("/range")
def number_range(start: int, end: int):
    if start > end:
        return reply({"error": "start must not be after end"}, 400)
    numbers = list(range(start, end + 1))
    return {"numbers": numbers, "count": len(numbers)}
`,
    ),
    hint: "range(start, end) stops before end. And nothing refuses a start that is after the end.",
  },
  "6h": {
    starter: file(
      HEAD +
        src`items = []


@app.post("/cart/items")
def add_item(body: dict):
    items.append(body)
    return reply(body, 201)


@app.get("/cart")
def cart():
    total = sum(item["price"] for item in items)
    if total > 1000:
        total -= 10
    return {"items": items, "total": total}


@app.delete("/cart")
def clear():
    items.clear()
    return Response(status_code=204)
`.replace("from fastapi import FastAPI", "from fastapi import FastAPI, Response"),
    ),
    solution: file(
      HEAD.replace("from fastapi import FastAPI", "from fastapi import FastAPI, Response") +
        src`items = []


@app.post("/cart/items")
def add_item(body: dict):
    items.append(body)
    return reply(body, 201)


@app.get("/cart")
def cart():
    total = sum(item["price"] * item["qty"] for item in items)
    if total >= 1000:
        total -= total // 10
    return {"items": items, "total": total}


@app.delete("/cart")
def clear():
    items.clear()
    return Response(status_code=204)
`,
    ),
    hint: "Three lines: the line total needs qty, the cut-off is >= 1000, and the discount is total // 10, not 10.",
  },
  "7e": {
    starter: file(START + "\n" + HELLO),
    solution: file(
      HEAD +
        src`@app.middleware("http")
async def secure(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    return response


` +
        HELLO,
    ),
    hint: 'A function decorated with @app.middleware("http") sees every request. Call await call_next(request), add headers to the response, and return it.',
  },
  "7m": {
    starter: file(START),
    solution: file(
      HEAD +
        src`import hashlib
import hmac
import secrets

users = []


def hash_of(salt, password):
    return hashlib.sha256((salt + password).encode()).hexdigest()


def public_view(user):
    """What callers may see: never the salt or the hash."""
    return {"id": user["id"], "name": user["name"], "email": user["email"]}


def find(user_id):
    return next((u for u in users if u["id"] == user_id), None)


@app.post("/users")
def add_user(body: dict):
    salt = secrets.token_hex(8)
    user = {
        "id": len(users) + 1,
        "name": body.get("name"),
        "email": body.get("email"),
        "salt": salt,
        "hash": hash_of(salt, body.get("password") or ""),
    }
    users.append(user)
    return reply(public_view(user), 201)


@app.get("/users/{user_id}")
def get_user(user_id: int):
    user = find(user_id)
    if user is None:
        return reply({"error": "user not found"}, 404)
    return public_view(user)


@app.post("/users/{user_id}/check")
def check(user_id: int, body: dict):
    user = find(user_id)
    if user is None:
        return reply({"error": "user not found"}, 404)
    attempt = hash_of(user["salt"], body.get("password") or "")
    return {"valid": hmac.compare_digest(attempt, user["hash"])}
`,
    ),
    hint: "Store a random salt and sha256(salt + password), never the password. Build every answer with public_view so nothing secret can leak. hmac.compare_digest compares without leaking timing.",
  },
  "7h": {
    starter: file(START),
    solution: file(
      HEAD +
        src`PASSWORDS = {"asha": "pass123", "ravi": "pass456"}
failures = {}


@app.post("/login")
def login(body: dict):
    username = body.get("username")
    if failures.get(username, 0) >= 3:
        return reply({"error": "too many attempts"}, 429)
    if PASSWORDS.get(username) != body.get("password"):
        failures[username] = failures.get(username, 0) + 1
        return reply({"error": "wrong username or password"}, 401)
    return {"ok": True}
`,
    ),
    hint: "Look at failures.get(username, 0) before checking the password. Add one only in the branch where the password is wrong.",
  },
  "8e": {
    starter: file(START),
    solution: file(
      HEAD.replace("from fastapi import FastAPI", "from fastapi import FastAPI, Response") +
        src`@app.get("/catalog")
def catalog(response: Response):
    response.headers["Cache-Control"] = "public, max-age=60"
    return [{"id": 1, "name": "Notebook"}, {"id": 2, "name": "Pen"}]


@app.get("/orders")
def orders(response: Response):
    response.headers["Cache-Control"] = "no-store"
    return []
`,
    ),
    hint: 'Add a response: Response parameter to the function and set response.headers["Cache-Control"] before you return.',
  },
  "8m": {
    starter: file(START),
    solution: file(
      HEAD.replace(
        "from fastapi import FastAPI",
        "from fastapi import FastAPI, Request, Response",
      ) +
        src`@app.get("/report")
def report(request: Request):
    if request.headers.get("if-none-match") == '"v1"':
        return Response(status_code=304, headers={"ETag": '"v1"'})
    return JSONResponse({"total": 42}, headers={"ETag": '"v1"'})
`,
    ),
    hint: 'Read request.headers.get("if-none-match"). On a match return Response(status_code=304) with no body.',
  },
  "8h": {
    starter: file(START),
    solution: file(
      HEAD +
        src`memo = {}
stats = {"computed": 0, "hits": 0}


def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a


@app.get("/fib/{n}")
def get_fib(n: int):
    if n < 0:
        return reply({"error": "n must be 0 or more"}, 400)
    if n > 70:
        return reply({"error": "n must be 70 or less"}, 400)
    if n in memo:
        stats["hits"] += 1
        return {"value": memo[n], "cached": True}
    memo[n] = fib(n)
    stats["computed"] += 1
    return {"value": memo[n], "cached": False}


@app.get("/stats")
def get_stats():
    return stats
`,
    ),
    hint: 'A dictionary from n to its answer is the cache. On a hit add to stats["hits"], on a miss compute, store and add to stats["computed"].',
  },
  "9e": {
    starter: file(START),
    solution: file(
      HEAD +
        src`VERSION = "1.0.0"

` +
        HELLO +
        src`

@app.get("/health")
def health():
    return {"status": "ok", "version": VERSION}
`,
    ),
    hint: "The route does no work: it only answers status ok and the version constant.",
  },
  "9m": {
    starter: file(START),
    solution: file(
      HEAD +
        src`state = {"ready": False}


@app.get("/ready")
def ready():
    if not state["ready"]:
        return reply({"ready": False}, 503)
    return {"ready": True}


@app.post("/warmup")
def warmup():
    state["ready"] = True
    return {"ready": True}
`,
    ),
    hint: "A dictionary (or a global) holds the one true/false value. 503 means not ready yet.",
  },
  "9h": {
    starter: file(START + "\n" + HELLO),
    solution: file(
      HEAD +
        src`counts = {"total": 0, "paths": {}}


@app.middleware("http")
async def count(request, call_next):
    if request.url.path != "/metrics":
        counts["total"] += 1
        counts["paths"][request.url.path] = counts["paths"].get(request.url.path, 0) + 1
    return await call_next(request)


` +
        HELLO +
        src`

@app.get("/metrics")
def metrics():
    return counts
`,
    ),
    hint: "Middleware runs for every request, even ones no route matches. request.url.path has no query string.",
  },

  /* ------------------------------------------------------------------ test questions */
  ft1: {
    starter: file(START),
    solution: file(
      HEAD +
        src`@app.get("/version")
def version():
    return {"name": "witness", "version": "1.0"}
`,
    ),
    hint: "",
  },
  ft2: {
    starter: file(START),
    solution: file(
      HEAD +
        src`@app.get("/multiply")
def multiply(a: int, b: int):
    return {"product": a * b}
`,
    ),
    hint: "",
  },
  ft3: {
    starter: file(START),
    solution: file(
      HEAD +
        src`users = {1: "Asha", 2: "Ravi"}


@app.get("/users/{user_id}")
def get_user(user_id: int):
    if user_id not in users:
        return reply({"error": "user not found"}, 404)
    return {"id": user_id, "name": users[user_id]}
`,
    ),
    hint: "",
  },
  ft4: {
    starter: file(START),
    solution: file(
      withImports(", PlainTextResponse") +
        src`@app.get("/shout/{word}")
def shout(word: str):
    return PlainTextResponse(word.upper() + "!")
`,
    ),
    hint: "",
  },
  ft5: {
    starter: file(START),
    solution: file(
      HEAD +
        src`count = 0


@app.post("/comments")
def add_comment(body: dict):
    global count
    text = body.get("text")
    if not isinstance(text, str) or not text.strip():
        return reply({"error": "text is required"}, 400)
    count += 1
    return reply({"id": count, "text": text}, 201)
`,
    ),
    hint: "",
  },
  ft6: {
    starter: file(START),
    solution: file(
      HEAD.replace("from fastapi import FastAPI", "from fastapi import FastAPI, Response") +
        src`files = {"a.txt", "b.txt"}


@app.delete("/files/{name}")
def delete_file(name: str):
    if name not in files:
        return reply({"error": "file not found"}, 404)
    files.remove(name)
    return Response(status_code=204)
`,
    ),
    hint: "",
  },
  it1: {
    starter: file(START),
    solution: file(
      HEAD +
        src`products = []


@app.post("/products")
def add_product(body: dict):
    product = {"id": len(products) + 1, "name": body.get("name"), "price": body.get("price")}
    products.append(product)
    return reply(product, 201)


@app.get("/products")
def list_products(max: int | None = None):
    found = [p for p in products if max is None or p["price"] <= max]
    return sorted(found, key=lambda p: p["name"])
`,
    ),
    hint: "",
  },
  it2: {
    starter: file(START),
    solution: file(
      HEAD +
        src`categories = []


@app.post("/things")
def add_thing(body: dict):
    categories.append((body.get("category") or "").lower())
    return reply(body, 201)


@app.get("/things/count")
def count(category: str = ""):
    want = category.lower()
    return {"count": sum(1 for c in categories if not want or c == want)}
`,
    ),
    hint: "",
  },
  it3: {
    starter: file(START),
    solution: file(
      HEAD +
        src`import secrets

from fastapi import Request

tokens = set()


@app.post("/login")
def login(body: dict):
    if body.get("username") != "asha" or body.get("password") != "pass123":
        return reply({"error": "wrong username or password"}, 401)
    token = secrets.token_hex(16)
    tokens.add(token)
    return {"token": token}


@app.get("/secret")
def secret(request: Request):
    header = request.headers.get("authorization", "")
    if not header.startswith("Bearer ") or header[7:] not in tokens:
        return reply({"error": "login required"}, 401)
    return {"secret": "42"}
`,
    ),
    hint: "",
  },
  it4: {
    starter: file(START),
    solution: file(
      HEAD +
        src`accounts = {}


@app.post("/register")
def register(body: dict):
    username = body.get("username")
    password = body.get("password") or ""
    if len(password) < 6:
        return reply({"error": "password too short"}, 400)
    if username in accounts:
        return reply({"error": "username taken"}, 409)
    accounts[username] = password
    return reply({"username": username}, 201)
`,
    ),
    hint: "",
  },
  it5: {
    starter: file(
      HEAD +
        src`@app.get("/discount")
def discount(price: int, percent: int):
    final = price - percent
    return {"final": final}
`,
    ),
    solution: file(
      HEAD +
        src`@app.get("/discount")
def discount(price: int, percent: int):
    final = price - price * percent // 100
    return {"final": final}
`,
    ),
    hint: "",
  },
  it6: {
    starter: file(
      HEAD +
        src`@app.get("/pages")
def pages(page: int, size: int):
    start = page * size
    items = [n for n in range(start, start + size) if n <= 10]
    return {"items": items, "hasMore": start + size < 10}
`,
    ),
    solution: file(
      HEAD +
        src`@app.get("/pages")
def pages(page: int, size: int):
    first = (page - 1) * size + 1
    items = [n for n in range(first, first + size) if n <= 10]
    return {"items": items, "hasMore": first + size - 1 < 10}
`,
    ),
    hint: "",
  },
  at1: {
    starter: file(START),
    solution: file(
      HEAD +
        src`@app.middleware("http")
async def frame_guard(request, call_next):
    response = await call_next(request)
    response.headers["X-Frame-Options"] = "DENY"
    return response


` +
        HELLO,
    ),
    hint: "",
  },
  at2: {
    starter: file(START),
    solution: file(
      HEAD +
        src`calls = {"n": 0}


@app.get("/ping")
def ping():
    calls["n"] += 1
    if calls["n"] > 3:
        return reply({"error": "too many requests"}, 429)
    return {"pong": True}
`,
    ),
    hint: "",
  },
  at3: {
    starter: file(START),
    solution: file(
      HEAD.replace(
        "from fastapi import FastAPI",
        "from fastapi import FastAPI, Request, Response",
      ) +
        src`@app.get("/menu")
def menu(request: Request):
    if request.headers.get("if-none-match") == '"m1"':
        return Response(status_code=304, headers={"ETag": '"m1"'})
    return JSONResponse(["tea", "coffee"], headers={"ETag": '"m1"'})
`,
    ),
    hint: "",
  },
  at4: {
    starter: file(START),
    solution: file(
      HEAD +
        src`seen = set()


@app.get("/square/{n}")
def square(n: int):
    cached = n in seen
    seen.add(n)
    return {"value": n * n, "cached": cached}
`,
    ),
    hint: "",
  },
  at5: {
    starter: file(START),
    solution: file(
      HEAD +
        src`state = {"warm": False}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/ready")
def ready():
    if not state["warm"]:
        return reply({"ready": False}, 503)
    return {"ready": True}


@app.post("/warmup")
def warmup():
    state["warm"] = True
    return {"ready": True}
`,
    ),
    hint: "",
  },
  at6: {
    starter: file(START),
    solution: file(
      HEAD +
        src`visits = {"n": 0}


@app.middleware("http")
async def count(request, call_next):
    if request.url.path != "/stats":
        visits["n"] += 1
    return await call_next(request)


` +
        HELLO +
        src`

@app.get("/stats")
def stats():
    return {"visits": visits["n"]}
`,
    ),
    hint: "",
  },
};
