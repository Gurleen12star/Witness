import { same, type LessonSpec } from "./lesson-kit.js";

const src = String.raw;

/** Foundation: your first server, handling input, errors. Six lessons, shared by every server course. */
export const FOUNDATION_LESSONS: LessonSpec[] = [
  /* ---------------------------------------------------------------- 1: your first server */
  {
    n: "1-1",
    title: "What a server does",
    minutes: 12,
    items: [
      {
        p: "A **server** is a program that waits. When somebody sends it a **request**, it works out an answer and sends back a **response**. Every website, every app on your phone and every UPI payment talks to servers this way.",
      },
      {
        p: "A request has a **method** (what to do), a **path** (what to do it to), and sometimes headers and a body. A response has a **status code** (how it went), headers and a body:",
      },
      {
        code: same(
          src`GET /hello             →   200 OK
                           Content-Type: application/json
                           {"message":"Hello, Witness"}`,
        ),
        caption: "One request and its response",
      },
      {
        list: [
          "`GET` reads something. It should never change anything.",
          "`POST` creates something. `PUT` changes it. `DELETE` removes it.",
          "Status codes starting with **2** mean it worked, **4** means the caller made a mistake, **5** means the server did.",
        ],
      },
      {
        p: "A **route** joins a method and a path to a function. When a request arrives, the server finds the route that matches and runs its function. This is the smallest useful server in your language:",
      },
      {
        code: {
          go: src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /hello", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]any{"message": "Hello, Witness"})
	})
	return mux
}`,
          fastapi: src`@app.get("/hello")
def hello():
    return {"message": "Hello, Witness"}`,
          django: src`# shop/urls.py
urlpatterns = [
    path("hello", views.hello),
]

# shop/views.py
def hello(request):
    return JsonResponse({"message": "Hello, Witness"})`,
          spring: src`@RestController
class ApiController {
    @GetMapping("/hello")
    Object hello() {
        return Map.of("message", "Hello, Witness");
    }
}`,
          aspnet: src`app.MapGet("/hello", () => Results.Ok(new { message = "Hello, Witness" }));`,
        },
        caption: "A route that answers GET /hello",
      },
      {
        p: {
          go: 'In your editor, a small program around yours provides `main()` and calls your `NewHandler()` function, which returns all your routes. In a real project you add `main()` yourself: `http.ListenAndServe(":8080", NewHandler())`. The helper `writeJSON` is given to you at the top of the file.',
          fastapi:
            "In your editor the file must create `app = FastAPI()`, and the editor starts it for you. In a real project you run it with `uvicorn main:app`. FastAPI turns a returned dictionary into JSON on its own.",
          django:
            "In your editor, Django is set up around your `shop/` folder: `urls.py` lists the routes and `views.py` holds the functions they run. In a real project you create these with `django-admin startproject` and run `python manage.py runserver`. This course writes paths without a trailing slash, to keep the examples short; Django's own habit is to end paths with a slash.",
          spring:
            "In your editor, your controllers run in a small teaching runtime that understands the same annotations as Spring Boot (`@RestController`, `@GetMapping`, `@RequestParam`, `@PathVariable`, `@RequestBody`, `@ExceptionHandler` and more). The code you write is real Spring code. The editor is not the full framework, so a few things differ: there is no database, no security module and no configuration files here. To ship a real service you build the same classes with Maven or Gradle and the Spring Boot starter.",
          aspnet:
            "In your editor, the `App` class has two methods the editor calls for you: `ConfigureServices` for shared services, and `Configure` for your routes. In a real project those lines live in `Program.cs`, after `WebApplication.CreateBuilder(args)`. The editor has no NuGet packages, so everything here uses what ships with ASP.NET Core itself.",
        },
      },
      {
        ask: "Which part of a request says what to do, such as read, create or remove?",
        options: ["The path", "The method", "The status code", "The body"],
        answer: 1,
        why: "The method (GET, POST, PUT, DELETE) is the verb. The path says what it is done to. The status code belongs to the response.",
      },
      {
        ask: "A response has the status 404. Whose mistake does the number suggest?",
        options: [
          "The caller asked for something that is not there",
          "The server crashed",
          "Nobody's: it worked",
          "The database is down",
        ],
        answer: 0,
        why: "Status codes starting with 4 say the request was wrong or asked for something missing. A crash would be a 5xx.",
      },
    ],
  },
  {
    n: "1-2",
    title: "Paths, variables and text",
    minutes: 12,
    items: [
      {
        p: "Most paths are not fixed. `/greet/Asha` and `/greet/Ravi` should reach the same code with a different name. Part of the path becomes a **variable**, and the framework gives it to your function.",
      },
      {
        code: {
          go: src`mux.HandleFunc("GET /greet/{name}", func(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, 200, map[string]any{"greeting": "Namaste, " + r.PathValue("name")})
})`,
          fastapi: src`@app.get("/greet/{name}")
def greet(name: str):
    return {"greeting": "Namaste, " + name}`,
          django: src`# shop/urls.py
path("greet/<str:name>", views.greet),

# shop/views.py
def greet(request, name):
    return JsonResponse({"greeting": "Namaste, " + name})`,
          spring: src`@GetMapping("/greet/{name}")
Object greet(@PathVariable String name) {
    return Map.of("greeting", "Namaste, " + name);
}`,
          aspnet: src`app.MapGet("/greet/{name}", (string name) =>
    Results.Ok(new { greeting = "Namaste, " + name }));`,
        },
        caption: "GET /greet/Asha answers Namaste, Asha",
      },
      {
        p: "Answers do not have to be JSON. A plain text answer is just words. What the caller needs to know is which one it got, and that is the job of the **Content-Type** header: `application/json` for JSON and `text/plain` for text.",
      },
      {
        code: {
          go: src`mux.HandleFunc("GET /ping", func(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Write([]byte("pong"))
})`,
          fastapi: src`from fastapi.responses import PlainTextResponse

@app.get("/ping")
def ping():
    return PlainTextResponse("pong")`,
          django: src`def ping(request):
    return HttpResponse("pong", content_type="text/plain")`,
          spring: src`@GetMapping("/ping")
String ping() {
    return "pong";
}`,
          aspnet: src`app.MapGet("/ping", () => Results.Text("pong"));`,
        },
        caption: "A plain text answer",
      },
      {
        warn: "A route is the pair of a method and a path. `GET /ping` is not `POST /ping`. If the path exists but the method does not, the right answer is **405 Method Not Allowed**, not 404.",
      },
      {
        p: 'Names in the path are text until you convert them. In `/books/7`, the 7 arrives as `"7"`. Frameworks can convert for you when you say the type, but then a path like `/books/abc` is refused before your code runs. In Module 3 you will read the id as text yourself, so the error message is yours.',
      },
      {
        ask: "What is the right status when the path exists, but only for a different method?",
        options: ["200", "404", "405", "500"],
        answer: 2,
        why: "405 Method Not Allowed means this path is real but does not accept that method. 404 means no such path.",
      },
      {
        ask: "A route answers `pong` as plain text. Which header tells the caller it is not JSON?",
        options: ["Accept", "Content-Type", "Authorization", "Cache-Control"],
        answer: 1,
        why: "Content-Type describes the body being sent. For this route it is text/plain.",
      },
    ],
  },

  /* ----------------------------------------------------------------- 2: handling input */
  {
    n: "2-1",
    title: "Query strings and JSON bodies",
    minutes: 14,
    items: [
      {
        p: "A caller can send data in three places. The **path** names the thing (`/books/7`). The **query string** adjusts the request (`/books?author=Narayan&page=2`). The **body** carries a whole document, usually JSON, and is used with `POST`, `PUT` and `PATCH`.",
      },
      {
        code: {
          go: src`// GET /add?a=2&b=3
a, _ := strconv.Atoi(r.URL.Query().Get("a"))
b, _ := strconv.Atoi(r.URL.Query().Get("b"))
writeJSON(w, 200, map[string]any{"sum": a + b})`,
          fastapi: src`# GET /add?a=2&b=3
@app.get("/add")
def add(a: int, b: int):
    return {"sum": a + b}`,
          django: src`# GET /add?a=2&b=3
def add(request):
    a = int(request.GET.get("a", 0))
    b = int(request.GET.get("b", 0))
    return JsonResponse({"sum": a + b})`,
          spring: src`// GET /add?a=2&b=3
@GetMapping("/add")
Object add(@RequestParam int a, @RequestParam int b) {
    return Map.of("sum", a + b);
}`,
          aspnet: src`// GET /add?a=2&b=3
app.MapGet("/add", (int a, int b) => Results.Ok(new { sum = a + b }));`,
        },
        caption: "Reading the query string",
      },
      {
        p: "Query values always arrive as **text**. `a=2` is the text `2`, and adding two texts joins them: `2` and `3` give `23`. Convert before you calculate.",
      },
      {
        p: "A JSON body works the same way, except you read a whole object. Here a `POST /notes` reads the `title`:",
      },
      {
        code: {
          go: src`var in map[string]any
json.NewDecoder(r.Body).Decode(&in)
title, _ := in["title"].(string) // "" when missing or not text`,
          fastapi: src`@app.post("/notes")
def add_note(body: dict):
    title = body.get("title")   # None when missing`,
          django: src`def notes(request):
    title = read_json(request).get("title")   # None when missing`,
          spring: src`@PostMapping("/notes")
Object add(@RequestBody Map<String, Object> body) {
    Object title = body.get("title");   // null when missing
    ...
}`,
          aspnet: src`app.MapPost("/notes", (JsonElement body) =>
{
    string? title = Text(body, "title");   // null when missing or not text
    ...
});`,
        },
        caption: "Reading a JSON body",
      },
      {
        tip: "Keep state that must survive between requests, such as a list of notes, **outside** the route function. A variable inside it is created fresh for every request.",
      },
      {
        ask: "In `GET /add?a=2&b=3`, where do `a` and `b` travel?",
        options: ["In the path", "In the query string", "In the body", "In a header"],
        answer: 1,
        why: "Everything after the question mark is the query string.",
      },
      {
        ask: "Why must you convert query values before adding them?",
        options: [
          "They arrive as text, so + would join them",
          "They are always negative",
          "The server rounds them",
          "They are encrypted",
        ],
        answer: 0,
        why: "A query value is text. Joining `2` and `3` as text gives `23`, not 5.",
      },
    ],
  },
  {
    n: "2-2",
    title: "Validating what people send",
    minutes: 14,
    items: [
      {
        p: "Never trust input. Anyone can send your server anything: a missing field, a number where you expected text, an empty body, a name with ten thousand characters. **Validation** is checking the input before you use it, and answering **400 Bad Request** with a clear message when it is wrong.",
      },
      {
        p: "Good validation answers **every** problem at once. If the sign-up form has three mistakes, the caller should not have to fix them one request at a time. Collect the problems in a list, and answer 400 only if the list is not empty:",
      },
      {
        code: {
          go: src`problems := []string{}
if strings.TrimSpace(name) == "" {
	problems = append(problems, "name is required")
}
if !ok || age < 13 || age > 120 {
	problems = append(problems, "age must be between 13 and 120")
}
if len(problems) > 0 {
	writeJSON(w, 400, map[string]any{"errors": problems})
	return
}`,
          fastapi: src`problems = []
if not isinstance(name, str) or not name.strip():
    problems.append("name is required")
if isinstance(age, bool) or not isinstance(age, int) or not 13 <= age <= 120:
    problems.append("age must be between 13 and 120")
if problems:
    return reply({"errors": problems}, 400)`,
          django: src`problems = []
if not isinstance(name, str) or not name.strip():
    problems.append("name is required")
if isinstance(age, bool) or not isinstance(age, int) or not 13 <= age <= 120:
    problems.append("age must be between 13 and 120")
if problems:
    return JsonResponse({"errors": problems}, status=400)`,
          spring: src`List<String> problems = new ArrayList<>();
if (!(name instanceof String n) || n.isBlank()) problems.add("name is required");
if (!(age instanceof Integer a) || a < 13 || a > 120) problems.add("age must be between 13 and 120");
if (!problems.isEmpty()) return ResponseEntity.status(400).body(Map.of("errors", problems));`,
          aspnet: src`var problems = new List<string>();
if (string.IsNullOrWhiteSpace(name)) problems.Add("name is required");
if (!ageOk) problems.Add("age must be between 13 and 120");
if (problems.Count > 0) return Reply(400, new { errors = problems });`,
        },
        caption: "Collect every problem, then decide",
      },
      {
        list: [
          "Check that the field **exists**, then that it has the right **type**, then that the **value** is allowed.",
          "A string of spaces is not a name. Trim before you test for empty.",
          'Check the type before the range: `"thirty"` is not between 13 and 120, it is not a number at all.',
        ],
      },
      {
        warn: "Validation in the browser (a `required` attribute, a disabled button) is for the person's comfort. It does not protect you: anyone can skip the page and call your API directly. The server must always check.",
      },
      {
        ask: "A sign-up has a blank name, a bad email and an age of 5. What should the server answer?",
        options: [
          "400 with only the first problem",
          "400 listing all three problems",
          "200, and fix it later",
          "500",
        ],
        answer: 1,
        why: "Listing every problem lets the caller fix them all in one go.",
      },
      {
        ask: "Why is a `required` attribute in an HTML form not enough?",
        options: [
          "Browsers ignore it",
          "Callers can bypass the page and send requests directly",
          "It slows the page",
          "It only works for numbers",
        ],
        answer: 1,
        why: "The form is only a convenience. Requests can come from anywhere, so the server checks again.",
      },
    ],
  },

  /* -------------------------------------------------------------------------- 3: errors */
  {
    n: "3-1",
    title: "Status codes that help",
    minutes: 12,
    items: [
      {
        p: "A status code is the first thing a caller reads, so choose it with care. The ones you will use all the time:",
      },
      {
        list: [
          "`200 OK`: it worked, and here is the answer.",
          "`201 Created`: it worked and made something new. Use it for a successful `POST`.",
          "`204 No Content`: it worked and there is nothing to send back. Use it for a successful `DELETE`.",
          "`400 Bad Request`: what you sent is not valid.",
          "`401 Unauthorized`: I do not know who you are. (Log in first.)",
          "`403 Forbidden`: I know who you are, and you may not do this.",
          "`404 Not Found`: there is nothing at that address.",
          "`409 Conflict`: it clashes with what is already there, such as a duplicate.",
          "`500 Internal Server Error`: our code failed. This is never the caller's fault.",
        ],
      },
      {
        p: "An error answer should say **what** went wrong in words a programmer can act on. Use one shape for every error, so callers can handle them in one place:",
      },
      { code: same('{ "error": "book not found" }'), caption: "A consistent error body" },
      {
        p: "Looking something up that might not be there is the most common error of all. Check first, and answer 404 yourself:",
      },
      {
        code: {
          go: src`title, found := books[id]
if !found {
	writeJSON(w, 404, map[string]any{"error": "book not found"})
	return
}`,
          fastapi: src`title = books.get(book_id)
if title is None:
    return reply({"error": "book not found"}, 404)`,
          django: src`title = BOOKS.get(book_id)
if title is None:
    return JsonResponse({"error": "book not found"}, status=404)`,
          spring: src`String title = books.get(id);
if (title == null) return error(404, "book not found");`,
          aspnet: src`if (!Books.TryGetValue(id, out var title))
    return Error(404, "book not found");`,
        },
        caption: "Look it up, and say so when it is missing",
      },
      {
        tip: "Return early. Handle the failure at the top of the function, answer, and stop. The rest of the function then only has the good case, with no extra nesting.",
      },
      {
        ask: "A caller sends a valid request for a book id that does not exist. Which status?",
        options: ["200 with an empty body", "400", "404", "500"],
        answer: 2,
        why: "The request is well formed. The thing it names is missing. That is 404.",
      },
      {
        ask: "What is the difference between 401 and 403?",
        options: [
          "None, they are the same",
          "401: the server does not know who you are. 403: it knows, and you may not.",
          "401 is for GET, 403 is for POST",
          "401 means the server crashed",
        ],
        answer: 1,
        why: "401 is about identity (not signed in). 403 is about permission (signed in, but not allowed).",
      },
    ],
  },
  {
    n: "3-2",
    title: "Updating, deleting and conflicts",
    minutes: 15,
    items: [
      {
        p: "Real APIs let you create, read, update and delete the same thing. Together these are called **CRUD**. Each has its method and its success status:",
      },
      {
        list: [
          "Create: `POST /tasks` answers **201** with the new task, including its id.",
          "Read: `GET /tasks` answers **200** with a list. `GET /tasks/3` answers 200 with one, or **404**.",
          "Update: `PUT /tasks/3` answers **200** with the updated task, or **404** if there is no task 3.",
          "Delete: `DELETE /tasks/3` answers **204** with no body, or **404**.",
        ],
      },
      {
        p: "Some requests clash with what is already stored. Adding a task called `Read` when one already exists should not create a second copy: answer **409 Conflict**. Compare in a way that ignores capital letters, so `Read` and `read` count as the same.",
      },
      {
        code: {
          go: src`for _, t := range tasks {
	if strings.EqualFold(t.Title, title) {
		writeJSON(w, 409, map[string]any{"error": "task already exists"})
		return
	}
}`,
          fastapi: src`if any(task["title"].lower() == title.lower() for task in tasks):
    return reply({"error": "task already exists"}, 409)`,
          django: src`if any(task["title"].lower() == title.lower() for task in tasks):
    return JsonResponse({"error": "task already exists"}, status=409)`,
          spring: src`if (tasks.stream().anyMatch(task -> ((String) task.get("title")).equalsIgnoreCase(t)))
    return error(409, "task already exists");`,
          aspnet: src`if (Tasks.Any(task => string.Equals(task.Title, title, StringComparison.OrdinalIgnoreCase)))
    return Error(409, "task already exists");`,
        },
        caption: "Refuse a duplicate",
      },
      {
        p: "Order your checks from the cheapest and most basic to the most specific: is the id even a number (**400**)? Does a task with that id exist (**404**)? Is the change allowed (**409**, **403**)? Doing them in this order means every caller gets the most useful error.",
      },
      {
        warn: "Never reuse an id after a delete. If task 3 is deleted and the next new task also gets 3, an old link or a cached page will suddenly show somebody else's task. Count up in a separate field, not from the length of the list.",
      },
      {
        ask: "A task called `Read` exists. Someone adds `read`. Which answer fits best?",
        options: ["201", "400", "404", "409"],
        answer: 3,
        why: "The request is valid but clashes with what is stored. That is a conflict.",
      },
      {
        ask: "Why should ids never be reused after a delete?",
        options: [
          "It wastes memory",
          "An old link could suddenly point at a different record",
          "Ids must be even",
          "Databases forbid it",
        ],
        answer: 1,
        why: "Old links, caches and logs still hold the old id. Reusing it makes them point at the wrong thing.",
      },
    ],
  },
];
