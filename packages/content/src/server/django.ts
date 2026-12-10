import type { LangKit, Variant } from "./kit.js";

const src = String.raw;

const VIEWS_HEAD = (imports = "") => src`import json
from django.http import JsonResponse
${imports}

def read_json(request):
    """The request's JSON body as a dict ({} when it is missing). It is given to you."""
    try:
        data = json.loads(request.body or b"{}")
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}

`;

const URLS = (routes: string) => src`from django.urls import path
from . import views

urlpatterns = [
${routes}]
`;

type Parts = {
  routes: string;
  views: string;
  imports?: string;
  models?: string;
  middleware?: string;
};

const files = (parts: Parts) => ({
  "shop/urls.py": URLS(parts.routes),
  "shop/views.py": VIEWS_HEAD(parts.imports) + parts.views,
  ...(parts.models ? { "shop/models.py": parts.models } : {}),
  ...(parts.middleware ? { "shop/middleware.py": parts.middleware } : {}),
});

const EMPTY: Parts = { routes: "    # Your routes go here.\n", views: "" };
const ONLY = (methods: string) => `from django.views.decorators.http import ${methods}\n`;

const variant = (starter: Parts, solution: Parts, hint: string): Variant => ({
  starter: files(starter),
  solution: files(solution),
  hint,
});
const fresh = (solution: Parts, hint: string): Variant => variant(EMPTY, solution, hint);

const HELLO_ROUTE = `    path("hello", views.hello),\n`;
const HELLO_VIEW = src`@require_GET
def hello(request):
    return JsonResponse({"message": "Hello, Witness"})
`;
const PASS_THROUGH = src`class ApiMiddleware:
    """Runs around every request. The editor registers it, as you would in settings.MIDDLEWARE."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        return response
`;

/** Django: every task's starting files, answer and last hint. */
export const djangoKit: LangKit = {
  "1e": fresh(
    {
      routes: HELLO_ROUTE,
      imports: ONLY("require_GET"),
      views: HELLO_VIEW,
    },
    'A view is a function that takes a request and returns a response: JsonResponse({"message": "Hello, Witness"}). Register it in urls.py with path("hello", views.hello), and add @require_GET so other methods answer 405.',
  ),
  "1m": fresh(
    {
      routes: `    path("greet/<str:name>", views.greet),\n`,
      views: src`def greet(request, name):
    return JsonResponse({"greeting": "Namaste, " + name})
`,
    },
    'A path can capture a value: path("greet/<str:name>", views.greet). The view gets it as an argument.',
  ),
  "1h": fresh(
    {
      routes: `    path("ping", views.ping),\n    path("about", views.about),\n`,
      imports: ONLY("require_GET").replace("\n", "\nfrom django.http import HttpResponse\n"),
      views: src`@require_GET
def ping(request):
    return HttpResponse("pong", content_type="text/plain")


@require_GET
def about(request):
    return JsonResponse({"app": "witness-api", "version": "1.0"})
`,
    },
    'HttpResponse("pong", content_type="text/plain") sends plain text. JsonResponse sets the JSON content type for you.',
  ),
  "2e": fresh(
    {
      routes: `    path("add", views.add),\n`,
      views: src`def add(request):
    a = int(request.GET.get("a", 0))
    b = int(request.GET.get("b", 0))
    return JsonResponse({"sum": a + b})
`,
    },
    'request.GET holds the query string. request.GET.get("a") is text, so int(...) it.',
  ),
  "2m": fresh(
    {
      routes: `    path("notes", views.notes_route),\n`,
      imports: ONLY("require_http_methods"),
      views: src`notes = []


@require_http_methods(["GET", "POST"])
def notes_view(request):
    if request.method == "GET":
        return JsonResponse(notes, safe=False)
    title = read_json(request).get("title")
    if not isinstance(title, str) or not title.strip():
        return JsonResponse({"error": "title is required"}, status=400)
    note = {"id": len(notes) + 1, "title": title}
    notes.append(note)
    return JsonResponse(note, status=201)
`.replace("notes_view", "notes_route"),
    },
    "One URL can serve two methods: check request.method inside the view. read_json(request) gives the JSON body as a dict. A list needs JsonResponse(notes, safe=False).",
  ),
  "2h": fresh(
    {
      routes: `    path("signup", views.signup),\n`,
      imports: ONLY("require_POST"),
      views: src`@require_POST
def signup(request):
    data = read_json(request)
    name, email, age = data.get("name"), data.get("email"), data.get("age")
    problems = []
    if not isinstance(name, str) or not name.strip():
        problems.append("name is required")
    if not isinstance(email, str) or "@" not in email or "." not in email.split("@", 1)[1]:
        problems.append("email is not valid")
    if isinstance(age, bool) or not isinstance(age, int) or not 13 <= age <= 120:
        problems.append("age must be between 13 and 120")
    if problems:
        return JsonResponse({"errors": problems}, status=400)
    return JsonResponse({"ok": True, "name": name}, status=201)
`,
    },
    "Collect problems in a list. isinstance(age, int) checks the type, but True is an int too, so rule bool out.",
  ),
  "3e": fresh(
    {
      routes: `    path("books/<int:book_id>", views.book),\n`,
      views: src`BOOKS = {1: "Malgudi Days", 2: "Train to Pakistan", 3: "The White Tiger"}


def book(request, book_id):
    title = BOOKS.get(book_id)
    if title is None:
        return JsonResponse({"error": "book not found"}, status=404)
    return JsonResponse({"id": book_id, "title": title})
`,
    },
    "dict.get returns None for a missing key. Then answer JsonResponse({...}, status=404).",
  ),
  "3m": fresh(
    {
      routes: `    path("tasks", views.tasks_route),\n    path("tasks/<str:task_id>", views.task_route),\n`,
      imports: ONLY("require_http_methods").replace(
        "\n",
        "\nfrom django.http import HttpResponse\n",
      ),
      views: src`tasks = []
next_id = 1


@require_http_methods(["GET", "POST"])
def tasks_route(request):
    global next_id
    if request.method == "GET":
        return JsonResponse(tasks, safe=False)
    title = read_json(request).get("title")
    if not isinstance(title, str) or not title.strip():
        return JsonResponse({"error": "title is required"}, status=400)
    task = {"id": next_id, "title": title, "done": False}
    next_id += 1
    tasks.append(task)
    return JsonResponse(task, status=201)


@require_http_methods(["DELETE"])
def task_route(request, task_id):
    for task in tasks:
        if str(task["id"]) == task_id:
            tasks.remove(task)
            return HttpResponse(status=204)
    return JsonResponse({"error": "task not found"}, status=404)
`,
    },
    "A function that changes a module variable must say global next_id first. HttpResponse(status=204) sends no body.",
  ),
  "3h": fresh(
    {
      routes: `    path("tasks", views.tasks_route),\n    path("tasks/<str:task_id>", views.task_route),\n`,
      imports: ONLY("require_http_methods"),
      views: src`tasks = []
next_id = 1


@require_http_methods(["GET", "POST"])
def tasks_route(request):
    global next_id
    if request.method == "GET":
        return JsonResponse(tasks, safe=False)
    title = read_json(request).get("title")
    if not isinstance(title, str) or not title.strip():
        return JsonResponse({"error": "title is required"}, status=400)
    if any(task["title"].lower() == title.lower() for task in tasks):
        return JsonResponse({"error": "task already exists"}, status=409)
    task = {"id": next_id, "title": title, "done": False}
    next_id += 1
    tasks.append(task)
    return JsonResponse(task, status=201)


@require_http_methods(["PUT"])
def task_route(request, task_id):
    if not task_id.isdigit():
        return JsonResponse({"error": "id must be a number"}, status=400)
    for task in tasks:
        if task["id"] == int(task_id):
            task["done"] = bool(read_json(request).get("done"))
            return JsonResponse(task)
    return JsonResponse({"error": "task not found"}, status=404)
`,
    },
    "Capture the id as <str:task_id> so you control the 400, then use task_id.isdigit().",
  ),
  "4e": variant(
    {
      routes: "    # Your routes go here.\n",
      views: "",
      models: src`from django.db import models

# Your model goes here.
`,
    },
    {
      routes: `    path("library", views.library),\n    path("library/<int:book_id>", views.book),\n`,
      imports: ONLY("require_http_methods") + "from .models import Book\n",
      models: src`from django.db import models


class Book(models.Model):
    title = models.CharField(max_length=200)
    author = models.CharField(max_length=100)

    def as_dict(self):
        return {"id": self.id, "title": self.title, "author": self.author}
`,
      views: src`@require_http_methods(["GET", "POST"])
def library(request):
    if request.method == "POST":
        data = read_json(request)
        book = Book.objects.create(title=data.get("title", ""), author=data.get("author", ""))
        return JsonResponse(book.as_dict(), status=201)
    books = Book.objects.order_by("title")
    return JsonResponse([book.as_dict() for book in books], safe=False)


def book(request, book_id):
    found = Book.objects.filter(id=book_id).first()
    if found is None:
        return JsonResponse({"error": "book not found"}, status=404)
    return JsonResponse(found.as_dict())
`,
    },
    'Define a Book model with a title and an author. Book.objects.create(...) saves a row, and Book.objects.order_by("title") reads them sorted. The editor creates the table for you.',
  ),
  "4m": variant(
    {
      routes: "    # Your routes go here.\n",
      views: "",
      models: src`from django.db import models

# Your model goes here.
`,
    },
    {
      routes: `    path("library", views.library),\n    path("library/<int:book_id>", views.book),\n`,
      imports:
        ONLY("require_http_methods").replace("\n", "\nfrom django.http import HttpResponse\n") +
        "from .models import Book\n",
      models: src`from django.db import models


class Book(models.Model):
    title = models.CharField(max_length=200)
    author = models.CharField(max_length=100)

    def as_dict(self):
        return {"id": self.id, "title": self.title, "author": self.author}
`,
      views: src`@require_http_methods(["GET", "POST"])
def library(request):
    if request.method == "POST":
        data = read_json(request)
        book = Book.objects.create(title=data.get("title", ""), author=data.get("author", ""))
        return JsonResponse(book.as_dict(), status=201)
    books = Book.objects.order_by("title")
    author = request.GET.get("author")
    if author:
        books = books.filter(author__iexact=author)
    return JsonResponse([book.as_dict() for book in books], safe=False)


@require_http_methods(["GET", "DELETE"])
def book(request, book_id):
    found = Book.objects.filter(id=book_id).first()
    if found is None:
        return JsonResponse({"error": "book not found"}, status=404)
    if request.method == "DELETE":
        found.delete()
        return HttpResponse(status=204)
    return JsonResponse(found.as_dict())
`,
    },
    'Chain queries: Book.objects.order_by("title").filter(author__iexact=author). iexact ignores capital letters.',
  ),
  "4h": variant(
    {
      routes: "    # Your routes go here.\n",
      views: "",
      models: src`from django.db import models

# Your model goes here.
`,
    },
    {
      routes: `    path("items", views.items),\n`,
      imports: ONLY("require_http_methods") + "from .models import Item\n",
      models: src`from django.db import models


class Item(models.Model):
    name = models.CharField(max_length=100)
`,
      views: src`@require_http_methods(["GET", "POST"])
def items(request):
    if request.method == "POST":
        item = Item.objects.create(name=read_json(request).get("name", ""))
        return JsonResponse({"id": item.id, "name": item.name}, status=201)
    try:
        page = int(request.GET.get("page", 1))
        size = int(request.GET.get("size", 10))
    except ValueError:
        return JsonResponse({"error": "page and size must be numbers"}, status=400)
    if page < 1:
        return JsonResponse({"error": "page must be at least 1"}, status=400)
    if size < 1:
        return JsonResponse({"error": "size must be at least 1"}, status=400)
    total = Item.objects.count()
    start = (page - 1) * size
    rows = Item.objects.order_by("id")[start : start + size]
    return JsonResponse(
        {
            "items": [{"id": row.id, "name": row.name} for row in rows],
            "page": page,
            "size": size,
            "total": total,
            "pages": -(-total // size),
        }
    )
`,
    },
    'A queryset slices like a list and turns the slice into SQL LIMIT and OFFSET: Item.objects.order_by("id")[start:start + size].',
  ),
  "5e": fresh(
    {
      routes: `    path("login", views.login),\n`,
      imports: ONLY("require_POST") + "import secrets\n",
      views: src`PASSWORDS = {"asha": "pass123", "admin": "admin123"}


@require_POST
def login(request):
    data = read_json(request)
    username, password = data.get("username"), data.get("password")
    if not username or not password:
        return JsonResponse({"error": "username and password are required"}, status=400)
    if PASSWORDS.get(username) != password:
        return JsonResponse({"error": "wrong username or password"}, status=401)
    return JsonResponse({"token": secrets.token_hex(16)})
`,
    },
    "secrets.token_hex(16) makes a random token. Check for missing fields (400) before you compare the password (401).",
  ),
  "5m": fresh(
    {
      routes: `    path("login", views.login),\n    path("me", views.me),\n`,
      imports: ONLY("require_POST") + "import secrets\n",
      views: src`PASSWORDS = {"asha": "pass123", "admin": "admin123"}
sessions = {}


def current_user(request):
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        return None
    return sessions.get(header[len("Bearer "):])


@require_POST
def login(request):
    data = read_json(request)
    username, password = data.get("username"), data.get("password")
    if not username or not password:
        return JsonResponse({"error": "username and password are required"}, status=400)
    if PASSWORDS.get(username) != password:
        return JsonResponse({"error": "wrong username or password"}, status=401)
    token = secrets.token_hex(16)
    sessions[token] = username
    return JsonResponse({"token": token})


def me(request):
    user = current_user(request)
    if user is None:
        return JsonResponse({"error": "login required"}, status=401)
    return JsonResponse({"username": user})
`,
    },
    'request.headers.get("Authorization") reads the header. sessions maps each token to its username.',
  ),
  "5h": fresh(
    {
      routes: `    path("login", views.login),\n    path("me", views.me),\n    path("admin/report", views.report),\n`,
      imports: ONLY("require_POST") + "import secrets\n",
      views: src`PASSWORDS = {"asha": "pass123", "admin": "admin123"}
sessions = {}


def current_user(request):
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        return None
    return sessions.get(header[len("Bearer "):])


@require_POST
def login(request):
    data = read_json(request)
    username, password = data.get("username"), data.get("password")
    if not username or not password:
        return JsonResponse({"error": "username and password are required"}, status=400)
    if PASSWORDS.get(username) != password:
        return JsonResponse({"error": "wrong username or password"}, status=401)
    token = secrets.token_hex(16)
    sessions[token] = username
    return JsonResponse({"token": token})


def me(request):
    user = current_user(request)
    if user is None:
        return JsonResponse({"error": "login required"}, status=401)
    return JsonResponse({"username": user})


def report(request):
    user = current_user(request)
    if user is None:
        return JsonResponse({"error": "login required"}, status=401)
    if user != "admin":
        return JsonResponse({"error": "admins only"}, status=403)
    return JsonResponse({"report": "ok"})
`,
    },
    "Ask who is calling first (401 when nobody), then whether that user is admin (403 when not).",
  ),
  "6e": variant(
    {
      routes: `    path("pets", views.add_pet),\n    path("pets/<int:pet_id>", views.get_pet),\n`,
      imports: ONLY("require_POST"),
      views: src`pets = {}


@require_POST
def add_pet(request):
    name = read_json(request).get("name")
    if not isinstance(name, str) or not name.strip():
        return JsonResponse({"error": "name is required"}, status=400)
    pet_id = len(pets) + 1
    pets[pet_id] = name
    return JsonResponse({"id": pet_id, "name": name}, status=200)


def get_pet(request, pet_id):
    if pet_id not in pets:
        return JsonResponse({"error": "pet not found"}, status=200)
    return JsonResponse({"id": pet_id, "name": pets[pet_id]})
`,
    },
    {
      routes: `    path("pets", views.add_pet),\n    path("pets/<int:pet_id>", views.get_pet),\n`,
      imports: ONLY("require_POST"),
      views: src`pets = {}


@require_POST
def add_pet(request):
    name = read_json(request).get("name")
    if not isinstance(name, str) or not name.strip():
        return JsonResponse({"error": "name is required"}, status=400)
    pet_id = len(pets) + 1
    pets[pet_id] = name
    return JsonResponse({"id": pet_id, "name": name}, status=201)


def get_pet(request, pet_id):
    if pet_id not in pets:
        return JsonResponse({"error": "pet not found"}, status=404)
    return JsonResponse({"id": pet_id, "name": pets[pet_id]})
`,
    },
    "A created pet is 201 and a missing pet is 404. Two status numbers are wrong.",
  ),
  "6m": variant(
    {
      routes: `    path("range", views.number_range),\n`,
      views: src`def number_range(request):
    start = int(request.GET.get("start", 0))
    end = int(request.GET.get("end", 0))
    numbers = list(range(start, end))
    return JsonResponse({"numbers": numbers, "count": len(numbers)})
`,
    },
    {
      routes: `    path("range", views.number_range),\n`,
      views: src`def number_range(request):
    start = int(request.GET.get("start", 0))
    end = int(request.GET.get("end", 0))
    if start > end:
        return JsonResponse({"error": "start must not be after end"}, status=400)
    numbers = list(range(start, end + 1))
    return JsonResponse({"numbers": numbers, "count": len(numbers)})
`,
    },
    "range(start, end) stops before end. And nothing refuses a start that is after the end.",
  ),
  "6h": variant(
    {
      routes: `    path("cart/items", views.add_item),\n    path("cart", views.cart),\n`,
      imports: ONLY("require_POST, require_http_methods").replace(
        "\n",
        "\nfrom django.http import HttpResponse\n",
      ),
      views: src`items = []


@require_POST
def add_item(request):
    item = read_json(request)
    items.append(item)
    return JsonResponse(item, status=201)


@require_http_methods(["GET", "DELETE"])
def cart(request):
    if request.method == "DELETE":
        items.clear()
        return HttpResponse(status=204)
    total = sum(item["price"] for item in items)
    if total > 1000:
        total -= 10
    return JsonResponse({"items": items, "total": total})
`,
    },
    {
      routes: `    path("cart/items", views.add_item),\n    path("cart", views.cart),\n`,
      imports: ONLY("require_POST, require_http_methods").replace(
        "\n",
        "\nfrom django.http import HttpResponse\n",
      ),
      views: src`items = []


@require_POST
def add_item(request):
    item = read_json(request)
    items.append(item)
    return JsonResponse(item, status=201)


@require_http_methods(["GET", "DELETE"])
def cart(request):
    if request.method == "DELETE":
        items.clear()
        return HttpResponse(status=204)
    total = sum(item["price"] * item["qty"] for item in items)
    if total >= 1000:
        total -= total // 10
    return JsonResponse({"items": items, "total": total})
`,
    },
    "Three lines: the line total needs qty, the cut-off is >= 1000, and the discount is total // 10, not 10.",
  ),
  "7e": variant(
    {
      routes: HELLO_ROUTE,
      imports: ONLY("require_GET"),
      views: HELLO_VIEW,
      middleware: PASS_THROUGH,
    },
    {
      routes: HELLO_ROUTE,
      imports: ONLY("require_GET"),
      views: HELLO_VIEW,
      middleware: src`class ApiMiddleware:
    """Runs around every request. The editor registers it, as you would in settings.MIDDLEWARE."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response["X-Content-Type-Options"] = "nosniff"
        response["X-Frame-Options"] = "DENY"
        return response
`,
    },
    "Middleware wraps every request, including 404s. Set the two headers on the response in __call__, then return it.",
  ),
  "7m": fresh(
    {
      routes: `    path("users", views.add_user),\n    path("users/<int:user_id>", views.get_user),\n    path("users/<int:user_id>/check", views.check),\n`,
      imports: ONLY("require_GET, require_POST") + "import hashlib\nimport hmac\nimport secrets\n",
      views: src`users = []


def hash_of(salt, password):
    return hashlib.sha256((salt + password).encode()).hexdigest()


def public_view(user):
    """What callers may see: never the salt or the hash."""
    return {"id": user["id"], "name": user["name"], "email": user["email"]}


def find(user_id):
    return next((u for u in users if u["id"] == user_id), None)


@require_POST
def add_user(request):
    data = read_json(request)
    salt = secrets.token_hex(8)
    user = {
        "id": len(users) + 1,
        "name": data.get("name"),
        "email": data.get("email"),
        "salt": salt,
        "hash": hash_of(salt, data.get("password") or ""),
    }
    users.append(user)
    return JsonResponse(public_view(user), status=201)


@require_GET
def get_user(request, user_id):
    user = find(user_id)
    if user is None:
        return JsonResponse({"error": "user not found"}, status=404)
    return JsonResponse(public_view(user))


@require_POST
def check(request, user_id):
    user = find(user_id)
    if user is None:
        return JsonResponse({"error": "user not found"}, status=404)
    attempt = hash_of(user["salt"], read_json(request).get("password") or "")
    return JsonResponse({"valid": hmac.compare_digest(attempt, user["hash"])})
`,
    },
    "Store a random salt and sha256(salt + password), never the password. Build every answer with public_view so nothing secret can leak.",
  ),
  "7h": fresh(
    {
      routes: `    path("login", views.login),\n`,
      imports: ONLY("require_POST"),
      views: src`PASSWORDS = {"asha": "pass123", "ravi": "pass456"}
failures = {}


@require_POST
def login(request):
    data = read_json(request)
    username = data.get("username")
    if failures.get(username, 0) >= 3:
        return JsonResponse({"error": "too many attempts"}, status=429)
    if PASSWORDS.get(username) != data.get("password"):
        failures[username] = failures.get(username, 0) + 1
        return JsonResponse({"error": "wrong username or password"}, status=401)
    return JsonResponse({"ok": True})
`,
    },
    "Look at failures.get(username, 0) before checking the password. Add one only in the branch where the password is wrong.",
  ),
  "8e": fresh(
    {
      routes: `    path("catalog", views.catalog),\n    path("orders", views.orders),\n`,
      views: src`def catalog(request):
    response = JsonResponse([{"id": 1, "name": "Notebook"}, {"id": 2, "name": "Pen"}], safe=False)
    response["Cache-Control"] = "public, max-age=60"
    return response


def orders(request):
    response = JsonResponse([], safe=False)
    response["Cache-Control"] = "no-store"
    return response
`,
    },
    'A response works like a dictionary of headers: response["Cache-Control"] = "public, max-age=60".',
  ),
  "8m": fresh(
    {
      routes: `    path("report", views.report),\n`,
      imports: "from django.http import HttpResponseNotModified\n",
      views: src`def report(request):
    if request.headers.get("If-None-Match") == '"v1"':
        response = HttpResponseNotModified()
    else:
        response = JsonResponse({"total": 42})
    response["ETag"] = '"v1"'
    return response
`,
    },
    'HttpResponseNotModified() is a 304 with no body. Compare request.headers.get("If-None-Match") with the current version.',
  ),
  "8h": fresh(
    {
      routes: `    path("fib/<str:n>", views.get_fib),\n    path("stats", views.get_stats),\n`,
      views: src`memo = {}
stats = {"computed": 0, "hits": 0}


def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a


def get_fib(request, n):
    try:
        n = int(n)
    except ValueError:
        return JsonResponse({"error": "n must be 0 or more"}, status=400)
    if n < 0:
        return JsonResponse({"error": "n must be 0 or more"}, status=400)
    if n > 70:
        return JsonResponse({"error": "n must be 70 or less"}, status=400)
    if n in memo:
        stats["hits"] += 1
        return JsonResponse({"value": memo[n], "cached": True})
    memo[n] = fib(n)
    stats["computed"] += 1
    return JsonResponse({"value": memo[n], "cached": False})


def get_stats(request):
    return JsonResponse(stats)
`,
    },
    "Capture n as <str:n>: a negative number such as -1 does not match <int:n>. A dictionary from n to its answer is the cache.",
  ),
  "9e": fresh(
    {
      routes: HELLO_ROUTE + `    path("health", views.health),\n`,
      imports: ONLY("require_GET"),
      views:
        HELLO_VIEW +
        src`

VERSION = "1.0.0"


@require_GET
def health(request):
    return JsonResponse({"status": "ok", "version": VERSION})
`,
    },
    "The route does no work: it only answers status ok and the version constant.",
  ),
  "9m": fresh(
    {
      routes: `    path("ready", views.ready),\n    path("warmup", views.warmup),\n`,
      imports: ONLY("require_GET, require_POST"),
      views: src`state = {"ready": False}


@require_GET
def ready(request):
    if not state["ready"]:
        return JsonResponse({"ready": False}, status=503)
    return JsonResponse({"ready": True})


@require_POST
def warmup(request):
    state["ready"] = True
    return JsonResponse({"ready": True})
`,
    },
    "A dictionary holds the one true/false value. 503 means not ready yet.",
  ),
  "9h": variant(
    {
      routes: HELLO_ROUTE,
      imports: ONLY("require_GET"),
      views: HELLO_VIEW,
      middleware: PASS_THROUGH,
    },
    {
      routes: HELLO_ROUTE + `    path("metrics", views.metrics),\n`,
      imports: ONLY("require_GET"),
      views:
        HELLO_VIEW +
        src`

@require_GET
def metrics(request):
    from .middleware import COUNTS

    return JsonResponse(COUNTS)
`,
      middleware: src`COUNTS = {"total": 0, "paths": {}}


class ApiMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path != "/metrics":
            COUNTS["total"] += 1
            COUNTS["paths"][request.path] = COUNTS["paths"].get(request.path, 0) + 1
        return self.get_response(request)
`,
    },
    "Count in the middleware: it sees every request, even ones no URL matches. request.path has no query string.",
  ),

  /* ------------------------------------------------------------------ test questions */
  ft1: fresh(
    {
      routes: `    path("version", views.version),\n`,
      imports: ONLY("require_GET"),
      views: src`@require_GET
def version(request):
    return JsonResponse({"name": "witness", "version": "1.0"})
`,
    },
    "",
  ),
  ft2: fresh(
    {
      routes: `    path("multiply", views.multiply),\n`,
      views: src`def multiply(request):
    a = int(request.GET.get("a", 0))
    b = int(request.GET.get("b", 0))
    return JsonResponse({"product": a * b})
`,
    },
    "",
  ),
  ft3: fresh(
    {
      routes: `    path("users/<int:user_id>", views.get_user),\n`,
      views: src`USERS = {1: "Asha", 2: "Ravi"}


def get_user(request, user_id):
    if user_id not in USERS:
        return JsonResponse({"error": "user not found"}, status=404)
    return JsonResponse({"id": user_id, "name": USERS[user_id]})
`,
    },
    "",
  ),
  ft4: fresh(
    {
      routes: `    path("shout/<str:word>", views.shout),\n`,
      imports: "from django.http import HttpResponse\n",
      views: src`def shout(request, word):
    return HttpResponse(word.upper() + "!", content_type="text/plain")
`,
    },
    "",
  ),
  ft5: fresh(
    {
      routes: `    path("comments", views.add_comment),\n`,
      imports: ONLY("require_POST"),
      views: src`count = 0


@require_POST
def add_comment(request):
    global count
    text = read_json(request).get("text")
    if not isinstance(text, str) or not text.strip():
        return JsonResponse({"error": "text is required"}, status=400)
    count += 1
    return JsonResponse({"id": count, "text": text}, status=201)
`,
    },
    "",
  ),
  ft6: fresh(
    {
      routes: `    path("files/<str:name>", views.delete_file),\n`,
      imports: ONLY("require_http_methods").replace(
        "\n",
        "\nfrom django.http import HttpResponse\n",
      ),
      views: src`files = {"a.txt", "b.txt"}


@require_http_methods(["DELETE"])
def delete_file(request, name):
    if name not in files:
        return JsonResponse({"error": "file not found"}, status=404)
    files.remove(name)
    return HttpResponse(status=204)
`,
    },
    "",
  ),
  it1: fresh(
    {
      routes: `    path("products", views.products_route),\n`,
      imports: ONLY("require_http_methods"),
      views: src`products = []


@require_http_methods(["GET", "POST"])
def products_route(request):
    if request.method == "POST":
        data = read_json(request)
        product = {"id": len(products) + 1, "name": data.get("name"), "price": data.get("price")}
        products.append(product)
        return JsonResponse(product, status=201)
    limit = request.GET.get("max")
    found = [p for p in products if limit is None or p["price"] <= int(limit)]
    return JsonResponse(sorted(found, key=lambda p: p["name"]), safe=False)
`,
    },
    "",
  ),
  it2: fresh(
    {
      routes: `    path("things", views.add_thing),\n    path("things/count", views.count),\n`,
      imports: ONLY("require_POST"),
      views: src`categories = []


@require_POST
def add_thing(request):
    data = read_json(request)
    categories.append((data.get("category") or "").lower())
    return JsonResponse(data, status=201)


def count(request):
    want = request.GET.get("category", "").lower()
    return JsonResponse({"count": sum(1 for c in categories if not want or c == want)})
`,
    },
    "",
  ),
  it3: fresh(
    {
      routes: `    path("login", views.login),\n    path("secret", views.secret),\n`,
      imports: ONLY("require_POST") + "import secrets\n",
      views: src`tokens = set()


@require_POST
def login(request):
    data = read_json(request)
    if data.get("username") != "asha" or data.get("password") != "pass123":
        return JsonResponse({"error": "wrong username or password"}, status=401)
    token = secrets.token_hex(16)
    tokens.add(token)
    return JsonResponse({"token": token})


def secret(request):
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer ") or header[7:] not in tokens:
        return JsonResponse({"error": "login required"}, status=401)
    return JsonResponse({"secret": "42"})
`,
    },
    "",
  ),
  it4: fresh(
    {
      routes: `    path("register", views.register),\n`,
      imports: ONLY("require_POST"),
      views: src`accounts = {}


@require_POST
def register(request):
    data = read_json(request)
    username = data.get("username")
    password = data.get("password") or ""
    if len(password) < 6:
        return JsonResponse({"error": "password too short"}, status=400)
    if username in accounts:
        return JsonResponse({"error": "username taken"}, status=409)
    accounts[username] = password
    return JsonResponse({"username": username}, status=201)
`,
    },
    "",
  ),
  it5: variant(
    {
      routes: `    path("discount", views.discount),\n`,
      views: src`def discount(request):
    price = int(request.GET.get("price", 0))
    percent = int(request.GET.get("percent", 0))
    final = price - percent
    return JsonResponse({"final": final})
`,
    },
    {
      routes: `    path("discount", views.discount),\n`,
      views: src`def discount(request):
    price = int(request.GET.get("price", 0))
    percent = int(request.GET.get("percent", 0))
    final = price - price * percent // 100
    return JsonResponse({"final": final})
`,
    },
    "",
  ),
  it6: variant(
    {
      routes: `    path("pages", views.pages),\n`,
      views: src`def pages(request):
    page = int(request.GET.get("page", 1))
    size = int(request.GET.get("size", 10))
    start = page * size
    items = [n for n in range(start, start + size) if n <= 10]
    return JsonResponse({"items": items, "hasMore": start + size < 10})
`,
    },
    {
      routes: `    path("pages", views.pages),\n`,
      views: src`def pages(request):
    page = int(request.GET.get("page", 1))
    size = int(request.GET.get("size", 10))
    first = (page - 1) * size + 1
    items = [n for n in range(first, first + size) if n <= 10]
    return JsonResponse({"items": items, "hasMore": first + size - 1 < 10})
`,
    },
    "",
  ),
  at1: variant(
    {
      routes: HELLO_ROUTE,
      imports: ONLY("require_GET"),
      views: HELLO_VIEW,
      middleware: PASS_THROUGH,
    },
    {
      routes: HELLO_ROUTE,
      imports: ONLY("require_GET"),
      views: HELLO_VIEW,
      middleware: src`class ApiMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response["X-Frame-Options"] = "DENY"
        return response
`,
    },
    "",
  ),
  at2: fresh(
    {
      routes: `    path("ping", views.ping),\n`,
      views: src`calls = {"n": 0}


def ping(request):
    calls["n"] += 1
    if calls["n"] > 3:
        return JsonResponse({"error": "too many requests"}, status=429)
    return JsonResponse({"pong": True})
`,
    },
    "",
  ),
  at3: fresh(
    {
      routes: `    path("menu", views.menu),\n`,
      imports: "from django.http import HttpResponseNotModified\n",
      views: src`def menu(request):
    if request.headers.get("If-None-Match") == '"m1"':
        response = HttpResponseNotModified()
    else:
        response = JsonResponse(["tea", "coffee"], safe=False)
    response["ETag"] = '"m1"'
    return response
`,
    },
    "",
  ),
  at4: fresh(
    {
      routes: `    path("square/<int:n>", views.square),\n`,
      views: src`seen = set()


def square(request, n):
    cached = n in seen
    seen.add(n)
    return JsonResponse({"value": n * n, "cached": cached})
`,
    },
    "",
  ),
  at5: fresh(
    {
      routes: `    path("health", views.health),\n    path("ready", views.ready),\n    path("warmup", views.warmup),\n`,
      imports: ONLY("require_POST"),
      views: src`state = {"warm": False}


def health(request):
    return JsonResponse({"status": "ok"})


def ready(request):
    if not state["warm"]:
        return JsonResponse({"ready": False}, status=503)
    return JsonResponse({"ready": True})


@require_POST
def warmup(request):
    state["warm"] = True
    return JsonResponse({"ready": True})
`,
    },
    "",
  ),
  at6: variant(
    {
      routes: HELLO_ROUTE,
      imports: ONLY("require_GET"),
      views: HELLO_VIEW,
      middleware: PASS_THROUGH,
    },
    {
      routes: HELLO_ROUTE + `    path("stats", views.stats),\n`,
      imports: ONLY("require_GET"),
      views:
        HELLO_VIEW +
        src`

def stats(request):
    from .middleware import VISITS

    return JsonResponse({"visits": VISITS["n"]})
`,
      middleware: src`VISITS = {"n": 0}


class ApiMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path != "/stats":
            VISITS["n"] += 1
        return self.get_response(request)
`,
    },
    "",
  ),
};
