"""Witness server harness for Python: boots the student's FastAPI or Django app in-process and
answers JSON requests, one per line, with JSON answers. Nothing here is the student's."""
import json
import os
import sys
import traceback

framework = sys.argv[1]
sys.path.insert(0, os.getcwd())
namespace = {}


def boot_fastapi():
    import importlib

    module = importlib.import_module("main")
    from fastapi.testclient import TestClient

    namespace.update(vars(module))
    return TestClient(module.app, raise_server_exceptions=False)


def boot_django():
    import django
    from django.conf import settings

    settings.configure(
        DEBUG=False,
        SECRET_KEY="witness-not-secret",
        ROOT_URLCONF="shop.urls",
        ALLOWED_HOSTS=["*"],
        INSTALLED_APPS=[
            "django.contrib.contenttypes",
            "django.contrib.auth",
            "django.contrib.sessions",
            "shop",
        ],
        MIDDLEWARE=[
            "django.contrib.sessions.middleware.SessionMiddleware",
            "django.middleware.common.CommonMiddleware",
            "django.contrib.auth.middleware.AuthenticationMiddleware",
        ]
        # A student's own middleware: a class called ApiMiddleware in shop/middleware.py.
        + (["shop.middleware.ApiMiddleware"] if os.path.exists(os.path.join(os.getcwd(), "shop", "middleware.py")) else []),
        DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}},
        DEFAULT_AUTO_FIELD="django.db.models.BigAutoField",
        USE_TZ=True,
        TIME_ZONE="UTC",
        TEMPLATES=[
            {
                "BACKEND": "django.template.backends.django.DjangoTemplates",
                "DIRS": [os.path.join(os.getcwd(), "templates")],
                "APP_DIRS": True,
                "OPTIONS": {"context_processors": []},
            }
        ],
        PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"],
    )
    django.setup()
    from django.core.management import call_command

    call_command("migrate", run_syncdb=True, verbosity=0, interactive=False)
    from django.test import Client

    import importlib

    for name in ("models", "views", "urls"):
        try:
            namespace.update(vars(importlib.import_module("shop." + name)))
        except ModuleNotFoundError:
            pass
    return Client(raise_request_exception=False)


def respond(client, request):
    if "exec" in request:
        scope = dict(namespace)
        exec(request["exec"], scope)
        result = scope.get("result")
        return {"value": result}
    method = request.get("method", "GET").upper()
    path = request["path"]
    headers = {k: v for k, v in (request.get("headers") or {}).items()}
    kwargs = {}
    if framework == "fastapi":
        if "json" in request:
            kwargs["json"] = request["json"]
        if "form" in request:
            kwargs["data"] = request["form"]
        if "text" in request:
            kwargs["content"] = request["text"]
        response = client.request(method, path, headers=headers, **kwargs)
        content_type = response.headers.get("content-type", "")
        body = response.json() if "json" in content_type and response.content else response.text
        got = {k.lower(): v for k, v in response.headers.items()}
        status = response.status_code
    else:
        extra = {("HTTP_" + k.upper().replace("-", "_")): v for k, v in headers.items()}
        if "json" in request:
            response = client.generic(
                method, path, json.dumps(request["json"]), content_type="application/json", **extra
            )
        elif "form" in request:
            if method == "POST":
                response = client.post(path, request["form"], **extra)
            else:
                response = client.generic(method, path, "&".join(f"{k}={v}" for k, v in request["form"].items()), content_type="application/x-www-form-urlencoded", **extra)
        else:
            response = client.generic(method, path, request.get("text", ""), **extra)
        content_type = response.get("Content-Type", "")
        raw = response.content.decode("utf-8", "replace")
        body = json.loads(raw) if "json" in content_type and raw else raw
        got = {k.lower(): v for k, v in response.items()}
        status = response.status_code
    out = {"status": status, "body": body}
    wanted = request.get("headers_out") or []
    if wanted:
        out["headers"] = {name.lower(): got.get(name.lower()) for name in wanted}
    return out


def main():
    try:
        client = boot_fastapi() if framework == "fastapi" else boot_django()
    except BaseException:
        sys.stderr.write(traceback.format_exc())
        sys.stderr.flush()
        return 3
    sys.stdout.write("READY\n")
    sys.stdout.flush()
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            answer = {"ok": True, "value": respond(client, json.loads(line))}
        except BaseException as failure:
            answer = {"ok": False, "error": f"{type(failure).__name__}: {failure}"}
        sys.stdout.write(json.dumps(answer, default=str) + "\n")
        sys.stdout.flush()
    return 0


sys.exit(main())
