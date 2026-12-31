"""Runs a student's FastAPI or Django app without a server: each request is handed to the app as a
function call. Python in the browser has no threads and no sockets, so FastAPI's plain functions
are called in place, on a small event loop of our own."""
import asyncio
import contextlib
import importlib
import importlib.util
import io
import json
import os
import sys
import time
import traceback
import types


# FastAPI's libraries name ssl's parts but use none of them here; the real ssl is a big download.
if "ssl" not in sys.modules and importlib.util.find_spec("ssl") is None:
    ssl = types.ModuleType("ssl")
    for name in ("SSLContext", "SSLError", "SSLObject", "MemoryBIO", "SSLWantReadError", "SSLSyscallError", "SSLEOFError", "SSLZeroReturnError"):
        setattr(ssl, name, type(name, (Exception,), {}))
    sys.modules["ssl"] = ssl


class NoSockets:
    def select(self, timeout=None):
        if timeout:
            time.sleep(min(timeout, 1))
        return []


class Loop(asyncio.BaseEventLoop):
    def __init__(self):
        super().__init__()
        self._selector = NoSockets()

    def _process_events(self, events):
        pass

    def _write_to_self(self):
        pass


loop = Loop()
# What a FastAPI app does when it stops.
at_end = []


def finish(coroutine):
    """Runs a coroutine to its end, although the page's own event loop is running."""
    outer = asyncio._get_running_loop()
    asyncio._set_running_loop(None)
    try:
        return loop.run_until_complete(coroutine)
    finally:
        asyncio._set_running_loop(outer)


def boot_fastapi(space):
    # By name, so that the page doesn't download FastAPI's parts for a Django app, or the reverse.
    to_thread = importlib.import_module("anyio.to_thread")

    async def in_place(function, *args, **_options):
        return function(*args)

    to_thread.run_sync = in_place
    importlib.import_module("starlette.concurrency").anyio.to_thread = to_thread

    module = importlib.import_module("main")
    space.update(vars(module))
    app = module.app

    async def start():
        waiting, said = asyncio.Queue(), asyncio.Queue()
        await waiting.put({"type": "lifespan.startup"})
        life = asyncio.ensure_future(app({"type": "lifespan", "asgi": {"version": "3.0"}, "state": {}}, waiting.get, said.put))
        answer = asyncio.ensure_future(said.get())
        await asyncio.wait([life, answer], return_when=asyncio.FIRST_COMPLETED)
        answer.cancel()
        return life, waiting

    async def end(life, waiting):
        await waiting.put({"type": "lifespan.shutdown"})
        await asyncio.wait([life], timeout=1)

    life = finish(start())
    at_end.append(lambda: finish(end(*life)))

    def ask(method, path, headers, body, kind):
        from urllib.parse import unquote

        route, _, query = path.partition("?")
        sent = {"host": "testserver", "accept": "*/*", "user-agent": "testclient"}
        if kind:
            sent["content-type"] = kind
        if body or method in ("POST", "PUT", "PATCH"):
            sent["content-length"] = str(len(body))
        sent.update({name.lower(): str(value) for name, value in headers.items()})
        scope = {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": method,
            "scheme": "http",
            "path": unquote(route),
            "raw_path": route.encode(),
            "root_path": "",
            "query_string": query.encode(),
            "headers": [(name.encode("latin-1"), value.encode("latin-1")) for name, value in sent.items()],
            "client": ("testclient", 50000),
            "server": ("testserver", 80),
            "state": {},
        }
        answer = {"status": 500, "headers": [], "body": b""}
        given = []

        async def receive():
            if given:
                await asyncio.sleep(0)
                return {"type": "http.disconnect"}
            given.append(True)
            return {"type": "http.request", "body": body, "more_body": False}

        async def send(message):
            if message["type"] == "http.response.start":
                answer["status"] = message["status"]
                answer["headers"] = message.get("headers", [])
            elif message["type"] == "http.response.body":
                answer["body"] += message.get("body", b"")

        try:
            finish(app(scope, receive, send))
        except Exception:
            # As a server does: the student sees a 500, and the reason in the console.
            traceback.print_exc()
        return answer["status"], {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in answer["headers"]}, answer["body"]

    return ask


def boot_django(space):
    # The page's own event loop makes Django think it's in async code.
    os.environ["DJANGO_ALLOW_ASYNC_UNSAFE"] = "true"
    here = os.getcwd()
    if not os.path.exists("shop/__init__.py"):
        open("shop/__init__.py", "w").close()
    # Django can only be set up once in a process: the next run needs a clean one.
    for name in [name for name in sys.modules if name == "django" or name.startswith("django.")]:
        del sys.modules[name]
    django = importlib.import_module("django")
    settings = importlib.import_module("django.conf").settings
    settings.configure(
        DEBUG=False,
        SECRET_KEY="witness-not-secret",
        ROOT_URLCONF="shop.urls",
        ALLOWED_HOSTS=["*"],
        INSTALLED_APPS=["django.contrib.contenttypes", "django.contrib.auth", "django.contrib.sessions", "shop"],
        MIDDLEWARE=[
            "django.contrib.sessions.middleware.SessionMiddleware",
            "django.middleware.common.CommonMiddleware",
            "django.contrib.auth.middleware.AuthenticationMiddleware",
        ]
        + (["shop.middleware.ApiMiddleware"] if os.path.exists("shop/middleware.py") else []),
        DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}},
        DEFAULT_AUTO_FIELD="django.db.models.BigAutoField",
        USE_TZ=True,
        TIME_ZONE="UTC",
        TEMPLATES=[
            {
                "BACKEND": "django.template.backends.django.DjangoTemplates",
                "DIRS": [os.path.join(here, "templates")],
                "APP_DIRS": True,
                "OPTIONS": {"context_processors": []},
            }
        ],
        PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"],
    )
    django.setup()
    importlib.import_module("django.core.management").call_command("migrate", run_syncdb=True, verbosity=0, interactive=False)
    for name in ("models", "views", "urls"):
        try:
            space.update(vars(importlib.import_module("shop." + name)))
        except ModuleNotFoundError as missing:
            if missing.name != "shop." + name:
                raise
    client = importlib.import_module("django.test").Client(raise_request_exception=False)

    def ask(method, path, headers, body, kind):
        extra = {"HTTP_" + name.upper().replace("-", "_"): value for name, value in headers.items()}
        answer = client.generic(method, path, body, content_type=kind or "application/octet-stream", **extra)
        return answer.status_code, {name.lower(): value for name, value in answer.items()}, answer.content

    return ask


def respond(ask, space, request):
    if "exec" in request:
        scope = dict(space)
        exec(request["exec"], scope)
        return {"value": scope.get("result")}
    from urllib.parse import urlencode

    body, kind = b"", None
    if "json" in request:
        body, kind = json.dumps(request["json"]).encode(), "application/json"
    elif "form" in request:
        body, kind = urlencode(request["form"]).encode(), "application/x-www-form-urlencoded"
    elif "text" in request:
        body = str(request["text"]).encode()
    status, got, raw = ask(request.get("method", "GET").upper(), request["path"], request.get("headers") or {}, body, kind)
    text = raw.decode("utf-8", "replace")
    out = {"status": status, "body": json.loads(text) if "json" in got.get("content-type", "") and text else text}
    if request.get("headers_out"):
        out["headers"] = {name.lower(): got.get(name.lower()) for name in request["headers_out"]}
    return out


def fill(value, saved):
    text = json.dumps(value)
    for name, found in saved.items():
        text = text.replace("{{" + name + "}}", json.dumps(found)[1:-1] if isinstance(found, str) else json.dumps(found).replace('"', '\\"'))
    return json.loads(text)


def pick(value, path):
    for part in path.split("."):
        value = value.get(part) if isinstance(value, dict) else value[int(part)] if isinstance(value, list) and part.isdigit() else None
    return value


def main(requests):
    """The answers, and what the app printed."""
    out = io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        answers = serve(json.loads(requests))
    return {"answers": answers, "printed": out.getvalue()}


def serve(requests):
    space, saved, answers = {}, {}, []
    ask = boot_django(space) if os.path.isdir("shop") else boot_fastapi(space)
    for request in requests:
        try:
            request = fill(request, saved)
            value = respond(ask, space, request)
            keep = request.get("save")
            if keep:
                saved[keep["name"]] = pick(value, keep["from"])
            answers.append({"ok": True, "value": value})
        except BaseException as failure:
            answers.append({"ok": False, "error": f"{type(failure).__name__}: {failure}"})
    for close in at_end:
        close()
    return answers
