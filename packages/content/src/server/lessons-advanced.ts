import { same, type LessonSpec } from "./lesson-kit.js";

const src = String.raw;

/** Advanced: security, caching, deploying. Six lessons, shared by every server course. */
export const ADVANCED_LESSONS: LessonSpec[] = [
  /* -------------------------------------------------------------------------- 7: security */
  {
    n: "7-1",
    title: "Headers and hidden fields",
    minutes: 15,
    items: [
      {
        p: "Security is mostly small habits, done every time. Two of the most valuable are to **say what the browser may do with your answers**, and to **never send anything the caller does not need**.",
      },
      {
        p: "Security **headers** tell the browser how to treat your pages. Two to start with:",
      },
      {
        list: [
          "`X-Content-Type-Options: nosniff`: the browser must trust the Content-Type you sent, and not guess that a text file is really a script.",
          "`X-Frame-Options: DENY`: no other site may show your page inside a frame, which stops 'clickjacking' (tricking someone into clicking a hidden button).",
        ],
      },
      {
        p: "They belong on **every** response, including errors. So do not add them route by route. Use **middleware**: code that wraps every request, whatever route handles it.",
      },
      {
        code: {
          go: src`func secure(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		next.ServeHTTP(w, r)
	})
}

// in NewHandler:  return secure(mux)`,
          fastapi: src`@app.middleware("http")
async def secure(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    return response`,
          django: src`# shop/middleware.py (the editor registers ApiMiddleware for you)
class ApiMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response["X-Content-Type-Options"] = "nosniff"
        response["X-Frame-Options"] = "DENY"
        return response`,
          spring: src`@Component
class SecurityHeaders extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest request,
            HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("X-Frame-Options", "DENY");
        chain.doFilter(request, response);
    }
}`,
          aspnet: src`app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    await next();
});`,
        },
        caption: "Middleware that adds the headers to every response",
      },
      {
        p: "The second habit is about **what you send back**. A user record holds a name, an email, and a password hash. The caller of `GET /users/1` needs the first two. Build every answer from the fields you **choose**, never by sending the stored record as it is:",
      },
      {
        code: same(
          src`stored:   { id, name, email, salt, hash }
answer:   { id, name, email }          ← pick the fields; never send salt or hash`,
        ),
        caption: "Choose what leaves your server",
      },
      {
        p: "And never store a password as written. Store a random **salt** and a **hash** of salt plus password. To check a login, hash the attempt with the same salt and compare. Compare in **constant time**, so how long the check takes does not reveal how many characters matched.",
      },
      {
        warn: "A fast hash like SHA-256 is fine for learning the shape, but real systems use a deliberately slow password hash such as bcrypt, scrypt or Argon2, so that guessing millions of passwords takes too long to be worth it.",
      },
      {
        ask: "Why add security headers in middleware rather than in each route?",
        options: [
          "Routes cannot set headers",
          "Middleware covers every response, including 404s and errors, in one place",
          "It is faster",
          "Browsers ignore headers set in routes",
        ],
        answer: 1,
        why: "One place means none can be forgotten, and error pages are covered too.",
      },
      {
        ask: "A user record includes a password hash. What should `GET /users/1` do?",
        options: [
          "Send the whole record",
          "Send only the fields the caller needs, never the hash",
          "Send the hash but encrypted",
          "Refuse all requests",
        ],
        answer: 1,
        why: "A leaked hash can be attacked offline. If it is never sent, it cannot leak this way.",
      },
    ],
  },
  {
    n: "7-2",
    title: "Slowing down attackers",
    minutes: 15,
    items: [
      {
        p: "An open login route invites **guessing**. A program can try thousands of passwords a minute. You cannot stop people trying, but you can make trying useless. The simplest defence is a **limit**: after a few failures, refuse to answer, however right the next attempt is.",
      },
      {
        code: {
          go: src`if failures[username] >= 3 {
	writeJSON(w, 429, map[string]any{"error": "too many attempts"})
	return
}
if want != password {
	failures[username]++
	writeJSON(w, 401, map[string]any{"error": "wrong username or password"})
	return
}`,
          fastapi: src`if failures.get(username, 0) >= 3:
    return reply({"error": "too many attempts"}, 429)
if PASSWORDS.get(username) != password:
    failures[username] = failures.get(username, 0) + 1
    return reply({"error": "wrong username or password"}, 401)`,
          django: src`if failures.get(username, 0) >= 3:
    return JsonResponse({"error": "too many attempts"}, status=429)
if PASSWORDS.get(username) != password:
    failures[username] = failures.get(username, 0) + 1
    return JsonResponse({"error": "wrong username or password"}, status=401)`,
          spring: src`if (failures.getOrDefault(username, 0) >= 3) return error(429, "too many attempts");
if (!password.equals(passwords.get(username))) {
    failures.merge(username, 1, Integer::sum);
    return error(401, "wrong username or password");
}`,
          aspnet: src`if (Failures.GetValueOrDefault(username) >= 3) return Error(429, "too many attempts");
if (!Passwords.TryGetValue(username, out var wanted) || wanted != password)
{
    Failures[username] = Failures.GetValueOrDefault(username) + 1;
    return Error(401, "wrong username or password");
}`,
        },
        caption: "Lock a username after three failures",
      },
      {
        p: "The status for 'slow down' is **429 Too Many Requests**. Notice two details. The check happens **before** the password is compared, so even the right password is refused once locked. And only **failures** are counted: a successful login should not use up the allowance.",
      },
      {
        p: "A real lock expires after a few minutes, or counts per address as well as per username, and sends the caller a `Retry-After` header. The idea is the same.",
      },
      {
        h: "Never build commands from input",
      },
      {
        p: "The other big family of attacks is **injection**: input that is mistaken for code. If you build a SQL query by joining text, `' OR 1=1 --` can change what the query means. The rule has no exceptions: pass values as **parameters**, and let the database library keep data and command apart.",
      },
      {
        code: {
          go: src`// wrong: "select * from users where name = '" + name + "'"
db.Query("select * from users where name = $1", name)`,
          fastapi: src`# wrong: f"select * from users where name = '{name}'"
cursor.execute("select * from users where name = ?", (name,))`,
          django: src`# the ORM passes values as parameters for you
User.objects.filter(name=name)`,
          spring: src`// wrong: "select * from users where name = '" + name + "'"
jdbc.query("select * from users where name = ?", mapper, name);`,
          aspnet: src`// wrong: $"select * from users where name = '{name}'"
command.CommandText = "select * from users where name = @name";
command.Parameters.AddWithValue("@name", name);`,
        },
        caption: "Parameters, never joined text",
      },
      {
        ask: "Which status says 'too many attempts, slow down'?",
        options: ["401", "403", "429", "503"],
        answer: 2,
        why: "429 Too Many Requests is the status for rate limits.",
      },
      {
        ask: "Why check the lock before comparing the password?",
        options: [
          "It is faster",
          "Otherwise an attacker could keep guessing, and the right guess would still get in",
          "Passwords are case sensitive",
          "Frameworks require this order",
        ],
        answer: 1,
        why: "A lock only works if it applies to every attempt, including a correct one.",
      },
    ],
  },

  /* --------------------------------------------------------------- 8: performance and caching */
  {
    n: "8-1",
    title: "Caching with headers",
    minutes: 14,
    items: [
      {
        p: "The fastest request is one that never reaches your server. Browsers, phones and CDNs can **cache** answers, and you control how with **response headers**.",
      },
      {
        list: [
          "`Cache-Control: public, max-age=60`: anyone may keep this answer for 60 **seconds**, and reuse it without asking again.",
          "`Cache-Control: no-store`: never keep this. Use it for anything personal, such as orders or an account page.",
        ],
      },
      {
        code: {
          go: src`w.Header().Set("Cache-Control", "public, max-age=60")
writeJSON(w, 200, catalog)`,
          fastapi: src`@app.get("/catalog")
def catalog(response: Response):
    response.headers["Cache-Control"] = "public, max-age=60"
    return [...]`,
          django: src`response = JsonResponse(catalog, safe=False)
response["Cache-Control"] = "public, max-age=60"
return response`,
          spring: src`return ResponseEntity.ok()
        .header("Cache-Control", "public, max-age=60")
        .body(catalog);`,
          aspnet: src`context.Response.Headers.CacheControl = "public, max-age=60";
return Results.Ok(catalog);`,
        },
        caption: "Let everybody keep the catalogue for a minute",
      },
      {
        p: "After the time is up, the caller must ask again. But asking again does not mean downloading again. With an **ETag**, a short label for the version of an answer, the caller sends back the label it holds in `If-None-Match`. If nothing has changed, you answer **304 Not Modified** with **no body**, and the caller reuses its copy.",
      },
      {
        code: same(
          src`GET /report                         →  200  ETag: "v1"   { "total": 42 }
GET /report  If-None-Match: "v1"    →  304  (no body)`,
        ),
        caption: "A conditional request",
      },
      {
        code: {
          go:
            src`w.Header().Set("ETag", ` +
            '`"v1"`' +
            src`)
if r.Header.Get("If-None-Match") == ` +
            '`"v1"`' +
            src` {
	w.WriteHeader(304)
	return
}`,
          fastapi: src`if request.headers.get("if-none-match") == '"v1"':
    return Response(status_code=304, headers={"ETag": '"v1"'})
return JSONResponse({"total": 42}, headers={"ETag": '"v1"'})`,
          django: src`if request.headers.get("If-None-Match") == '"v1"':
    response = HttpResponseNotModified()
else:
    response = JsonResponse({"total": 42})
response["ETag"] = '"v1"'`,
          spring: src`if ("\"v1\"".equals(seen)) return ResponseEntity.status(304).header("ETag", "\"v1\"").build();
return ResponseEntity.ok().header("ETag", "\"v1\"").body(Map.of("total", 42));`,
          aspnet: src`context.Response.Headers.ETag = "\"v1\"";
if (context.Request.Headers.IfNoneMatch.ToString() == "\"v1\"") return Results.StatusCode(304);
return Results.Ok(new { total = 42 });`,
        },
        caption: "Answering 304",
      },
      {
        warn: "Caching the wrong thing is a bug that is very hard to see. If `/orders` said `max-age=3600`, the next person on a shared computer could see the first person's orders. When in doubt: `no-store`.",
      },
      {
        ask: "`Cache-Control: max-age=60` means what?",
        options: ["Cache for 60 minutes", "Cache for 60 seconds", "Never cache", "Cache 60 items"],
        answer: 1,
        why: "max-age is in seconds.",
      },
      {
        ask: "What does a 304 response save?",
        options: [
          "A database query only",
          "Sending the body again: the caller reuses what it already has",
          "Logging in again",
          "The status line",
        ],
        answer: 1,
        why: "304 says 'unchanged, use your copy', so the body is not sent.",
      },
    ],
  },
  {
    n: "8-2",
    title: "Remembering answers",
    minutes: 14,
    items: [
      {
        p: "Some answers are expensive to work out: a big calculation, a slow database query, a call to another service. If the same question comes again, working it out again is waste. **Caching** (also called **memoizing**) stores the answer the first time, and reuses it after.",
      },
      {
        code: same(
          src`ask for n
  already stored?   yes → return it   (a hit)
                    no  → work it out, store it, return it   (computed)`,
        ),
        caption: "The shape of every cache",
      },
      {
        code: {
          go: src`if value, found := memo[n]; found {
	hits++
	return value, true
}
value := fib(n)
memo[n] = value
computed++`,
          fastapi: src`if n in memo:
    stats["hits"] += 1
    return {"value": memo[n], "cached": True}
memo[n] = fib(n)
stats["computed"] += 1`,
          django: src`if n in memo:
    stats["hits"] += 1
    return JsonResponse({"value": memo[n], "cached": True})
memo[n] = fib(n)
stats["computed"] += 1`,
          spring: src`if (memo.containsKey(n)) {
    hits++;
    return Map.of("value", memo.get(n), "cached", true);
}
memo.put(n, fib(n));
computed++;`,
          aspnet: src`if (Memo.TryGetValue(number, out long known))
{
    hits++;
    return Results.Ok(new { value = known, cached = true });
}
Memo[number] = Fib(number);
computed++;`,
        },
        caption: "A hit, or work it out and store it",
      },
      {
        p: "Counting **hits** and **computed** answers is how you know the cache is worth having. A cache with few hits is just extra memory. Measure before you decide.",
      },
      {
        h: "Two things that go wrong",
      },
      {
        list: [
          "**Stale answers.** If the real data changes but the cache does not, callers see old facts. Decide how long an answer may be kept, or clear it when the data changes. This is called **invalidation**, and it is famously one of the hard problems.",
          "**Unbounded growth.** A cache that keeps every answer for ever will eventually eat all the memory. Real caches have a size limit and throw out the least recently used entries.",
        ],
      },
      {
        p: "Also refuse input that makes a calculation explode. `fib(5000)` could take a long time and a huge number. Put a limit on what callers may ask (here, n must be 70 or less), and answer 400 outside it. Checking the limit **before** the cache keeps refused values out of it.",
      },
      {
        ask: "An answer is looked up, found in the store, and returned. What is that called?",
        options: ["A miss", "A hit", "An invalidation", "A conflict"],
        answer: 1,
        why: "A hit means the cache already had it, so no work was needed.",
      },
      {
        ask: "What is the risk of a cache that never expires?",
        options: [
          "It runs too fast",
          "Callers can see stale answers after the real data changes",
          "It changes status codes",
          "It blocks logins",
        ],
        answer: 1,
        why: "Without expiry or invalidation, the cache keeps serving the old answer.",
      },
    ],
  },

  /* ------------------------------------------------------------------------ 9: deploying */
  {
    n: "9-1",
    title: "Health, readiness and configuration",
    minutes: 14,
    items: [
      {
        p: "When your API runs on a hosting platform, nobody watches the terminal. The platform needs to ask it questions, and your code needs to be told things the platform knows. Both happen through small, plain agreements.",
      },
      {
        p: "A **health check** is a route the platform calls over and over. If it answers `200`, the program is alive. If it stops answering, the platform restarts it. Keep it tiny, with no database calls: if the database is slow, you do not want the platform to restart a perfectly healthy server.",
      },
      {
        code: same('GET /health  →  200  { "status": "ok", "version": "1.0.0" }'),
        caption: "A health route",
      },
      {
        p: "A **readiness check** answers a different question: not 'are you alive' but 'can you take traffic yet'. A new copy needs time to load data and warm up. Until it is ready, `GET /ready` answers **503 Service Unavailable**, and the platform keeps sending people to the old copies. When it is ready, the answer becomes 200.",
      },
      {
        code: {
          go: src`var ready atomic.Bool   // true or false, safe to share between requests

if !ready.Load() {
	writeJSON(w, 503, map[string]any{"ready": false})
	return
}`,
          fastapi: src`state = {"ready": False}

if not state["ready"]:
    return reply({"ready": False}, 503)`,
          django: src`state = {"ready": False}

if not state["ready"]:
    return JsonResponse({"ready": False}, status=503)`,
          spring: src`private final AtomicBoolean ready = new AtomicBoolean(false);

if (!ready.get()) return ResponseEntity.status(503).body(Map.of("ready", false));`,
          aspnet: src`static bool ready = false;

app.MapGet("/ready", () => ready ? Results.Ok(new { ready = true }) : Reply(503, new { ready = false }));`,
        },
        caption: "Not ready is 503, not 200",
      },
      {
        h: "Configuration",
      },
      {
        p: "Anything that changes between your laptop and the real server, such as the database address, a secret key or the port, must **not** be written in the code. Read it from an **environment variable** instead, with a safe default for development:",
      },
      {
        code: {
          go: src`port := os.Getenv("PORT")
if port == "" {
	port = "8080"
}`,
          fastapi: src`import os

port = int(os.environ.get("PORT", "8000"))`,
          django: src`import os

SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]   # no default: refuse to start without it`,
          spring: "# application.properties\nserver.port=${PORT:8080}",
          aspnet: src`string port = Environment.GetEnvironmentVariable("PORT") ?? "8080";`,
        },
        caption: "Configuration comes from outside the code",
      },
      {
        warn: "Never put a password, API key or secret in code that goes into Git. Anyone who can read the repository can read the secret, and it stays in the history even after you delete it.",
      },
      {
        ask: "A server is alive but still loading data. Which route says 'not yet'?",
        options: [
          "/health returns 500",
          "/ready returns 503 until it is ready",
          "/ready returns 404",
          "/health returns 301",
        ],
        answer: 1,
        why: "Readiness is the question 'can you take traffic'. 503 tells the platform to wait.",
      },
      {
        ask: "Where should a database password live?",
        options: [
          "In the source code",
          "In an environment variable or a secrets store",
          "In the README",
          "In the URL",
        ],
        answer: 1,
        why: "Secrets stay out of code, so they stay out of Git.",
      },
    ],
  },
  {
    n: "9-2",
    title: "Shipping it",
    minutes: 15,
    items: [
      {
        p: "Shipping means getting your program from your laptop to a computer that runs it for everyone, all the time. Most teams today do this by packing the program and everything it needs into a **container image**, and asking a platform to run copies of that image.",
      },
      {
        p: "A **Dockerfile** is the recipe for the image: start from a base, copy your code, install what it needs, and say how to start it.",
      },
      {
        code: {
          go: src`FROM golang:1.24 AS build
WORKDIR /src
COPY . .
RUN go build -o /server .

FROM gcr.io/distroless/base-debian12
COPY --from=build /server /server
CMD ["/server"]`,
          fastapi: src`FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]`,
          django: src`FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["gunicorn", "project.wsgi", "--bind", "0.0.0.0:8000"]`,
          spring: src`FROM maven:3-eclipse-temurin-21 AS build
WORKDIR /src
COPY . .
RUN mvn -q package -DskipTests

FROM eclipse-temurin:21-jre
COPY --from=build /src/target/app.jar /app.jar
CMD ["java", "-jar", "/app.jar"]`,
          aspnet: src`FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:8.0
COPY --from=build /out /app
CMD ["dotnet", "/app/app.dll"]`,
        },
        caption: "A Dockerfile for your language",
      },
      {
        p: "Once it runs in production, you need to **see** it. Three things matter:",
      },
      {
        list: [
          "**Logs**: one line per event, with a time, a level and enough to find the cause. Never log passwords or tokens.",
          "**Metrics**: numbers over time, such as requests per path, errors per minute and how long answers take. A `/metrics` route that counts requests is the beginning of it.",
          "**Alerts**: a message to a person when a number goes wrong, such as errors above 2% for five minutes.",
        ],
      },
      {
        p: "Counting requests is best done in **one place that every request passes through**, such as middleware, so nothing, not even a 404, is missed. Count by path **without** the query string, or `/hello?x=1` and `/hello?x=2` will look like different pages.",
      },
      {
        h: "A release checklist",
      },
      {
        list: [
          "The tests pass, and you ran them on the same version you are shipping.",
          "Secrets come from the environment, not the code.",
          "`/health` and `/ready` answer, and the platform uses them.",
          "You know how to go back to the last version if this one is bad.",
        ],
      },
      {
        ask: "Why count requests in middleware instead of in each route?",
        options: [
          "Routes cannot count",
          "Middleware sees every request, including ones no route matches",
          "It is required by Docker",
          "It makes the count smaller",
        ],
        answer: 1,
        why: "A request to a path that does not exist never reaches a route, but middleware still sees it.",
      },
      {
        ask: "Which belongs in a log line?",
        options: [
          "The user's password",
          "A time, a level and what happened",
          "The database secret",
          "Nothing at all",
        ],
        answer: 1,
        why: "Logs are for finding causes. Passwords and tokens must never be written to them.",
      },
    ],
  },
];
