import type { LangKit, Variant } from "./kit.js";

const src = String.raw;

type Parts = {
  routes: string;
  members?: string;
  services?: string;
  usings?: string;
  /** Other types in the same file, such as a record or a repository class. */
  extra?: string;
};

/** App.cs: the usings, the given helpers, and what the task adds around them. */
const app = (parts: Parts): Record<string, string> => ({
  "App.cs": src`using System.Text.Json;${parts.usings ?? ""}

${parts.extra ?? ""}public static class App
{
    // Helpers: given to you.
    static IResult Reply(int status, object body) => Results.Json(body, statusCode: status);

    static IResult Error(int status, string message) => Reply(status, new { error = message });

    /// <summary>A text field of a JSON body, or null when it is missing or not text.</summary>
    static string? Text(JsonElement body, string name) =>
        body.ValueKind == JsonValueKind.Object
        && body.TryGetProperty(name, out var value)
        && value.ValueKind == JsonValueKind.String
            ? value.GetString()
            : null;
${parts.members ?? ""}
    public static void ConfigureServices(IServiceCollection services)
    {
${parts.services ?? ""}    }

    public static void Configure(WebApplication app)
    {
${parts.routes}    }
}
`,
});

const START = app({ routes: "        // Your routes go here.\n" });
const variant = (
  starter: Parts | Record<string, string>,
  solution: Parts,
  hint: string,
): Variant => ({
  starter: "routes" in starter ? app(starter as Parts) : (starter as Record<string, string>),
  solution: app(solution),
  hint,
});
const fresh = (solution: Parts, hint: string): Variant =>
  ({ starter: START, solution: app(solution), hint }) satisfies Variant;

const HELLO = src`        app.MapGet("/hello", () => Results.Ok(new { message = "Hello, Witness" }));
`;

const SECURE = (headers: string) => src`        app.Use(async (context, next) =>
        {
${headers}            await next();
        });
`;

const LOGIN = src`    static readonly Dictionary<string, string> Passwords = new() { ["asha"] = "pass123", ["admin"] = "admin123" };
    static readonly Dictionary<string, string> Sessions = new();

    static string? UserOf(HttpContext context)
    {
        string header = context.Request.Headers.Authorization.ToString();
        if (!header.StartsWith("Bearer ")) return null;
        return Sessions.TryGetValue(header.Substring(7), out var user) ? user : null;
    }
`;
const LOGIN_ROUTES = src`        app.MapPost("/login", (JsonElement body) =>
        {
            string? username = Text(body, "username");
            string? password = Text(body, "password");
            if (string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
                return Error(400, "username and password are required");
            if (!Passwords.TryGetValue(username, out var wanted) || wanted != password)
                return Error(401, "wrong username or password");
            string token = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(16));
            Sessions[token] = username;
            return Results.Ok(new { token });
        });

        app.MapGet("/me", (HttpContext context) =>
        {
            string? user = UserOf(context);
            return user is null ? Error(401, "login required") : Results.Ok(new { username = user });
        });
`;

const TASK_TYPE = src`public class TaskItem
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public bool Done { get; set; }
}

`;
const TASK_MEMBERS = src`
    static readonly List<TaskItem> Tasks = new();
    static int nextId = 1;
`;
const taskRoutes = (
  duplicateCheck: string,
) => src`        app.MapPost("/tasks", (JsonElement body) =>
        {
            string? title = Text(body, "title");
            if (string.IsNullOrWhiteSpace(title)) return Error(400, "title is required");
${duplicateCheck}            var task = new TaskItem { Id = nextId++, Title = title };
            Tasks.Add(task);
            return Reply(201, task);
        });

        app.MapGet("/tasks", () => Results.Ok(Tasks));
`;

/** ASP.NET Core: every task's starting file, answer and last hint. */
export const aspnetKit: LangKit = {
  "1e": fresh(
    { routes: HELLO },
    'app.MapGet("/hello", ...) joins a method and a path to a lambda. Return Results.Ok(new { message = "Hello, Witness" }); the anonymous object becomes JSON.',
  ),
  "1m": fresh(
    {
      routes: src`        app.MapGet("/greet/{name}", (string name) => Results.Ok(new { greeting = "Namaste, " + name }));
`,
    },
    "Put {name} in the path and add a parameter with the same name to the lambda: (string name) => ...",
  ),
  "1h": fresh(
    {
      routes: src`        app.MapGet("/ping", () => Results.Text("pong"));
        app.MapGet("/about", () => Results.Ok(new { app = "witness-api", version = "1.0" }));
`,
    },
    'Results.Text("pong") sends plain text. Results.Ok(new { ... }) sends JSON.',
  ),
  "2e": fresh(
    {
      routes: src`        app.MapGet("/add", (int a, int b) => Results.Ok(new { sum = a + b }));
`,
    },
    "A lambda parameter that is not in the path is read from the query string and converted: (int a, int b).",
  ),
  "2m": fresh(
    {
      extra: "public record Note(int Id, string Title);\n\n",
      members: "\n    static readonly List<Note> Notes = new();\n",
      routes: src`        app.MapPost("/notes", (JsonElement body) =>
        {
            string? title = Text(body, "title");
            if (string.IsNullOrWhiteSpace(title)) return Error(400, "title is required");
            var note = new Note(Notes.Count + 1, title);
            Notes.Add(note);
            return Reply(201, note);
        });

        app.MapGet("/notes", () => Results.Ok(Notes));
`,
    },
    "A JsonElement parameter receives the JSON body. Keep the notes in a static list, and use Reply(201, note) for the answer.",
  ),
  "2h": fresh(
    {
      routes: src`        app.MapPost("/signup", (JsonElement body) =>
        {
            string? name = Text(body, "name");
            string? email = Text(body, "email");
            var problems = new List<string>();
            if (string.IsNullOrWhiteSpace(name)) problems.Add("name is required");
            int at = email?.IndexOf('@') ?? -1;
            if (email is null || at < 0 || !email.Substring(at).Contains('.')) problems.Add("email is not valid");
            bool ageOk = body.ValueKind == JsonValueKind.Object
                && body.TryGetProperty("age", out var age)
                && age.ValueKind == JsonValueKind.Number
                && age.TryGetInt32(out int years)
                && years >= 13 && years <= 120;
            if (!ageOk) problems.Add("age must be between 13 and 120");
            if (problems.Count > 0) return Reply(400, new { errors = problems });
            return Reply(201, new { ok = true, name });
        });
`,
    },
    'Text(body, "name") returns null for a missing or non-text field. For the age check the kind is Number, and TryGetInt32 refuses 13.5.',
  ),
  "3e": fresh(
    {
      members: src`
    static readonly Dictionary<int, string> Books = new()
    {
        [1] = "Malgudi Days", [2] = "Train to Pakistan", [3] = "The White Tiger",
    };
`,
      routes: src`        app.MapGet("/books/{id:int}", (int id) =>
            Books.TryGetValue(id, out var title)
                ? Results.Ok(new { id, title })
                : Error(404, "book not found"));
`,
    },
    "TryGetValue tells you whether the key exists. Answer Error(404, ...) when it does not.",
  ),
  "3m": fresh(
    {
      extra: TASK_TYPE,
      members: TASK_MEMBERS,
      routes:
        taskRoutes("") +
        src`
        app.MapDelete("/tasks/{id:int}", (int id) =>
        {
            int removed = Tasks.RemoveAll(task => task.Id == id);
            return removed == 0 ? Error(404, "task not found") : Results.NoContent();
        });
`,
    },
    "Results.NoContent() is a 204. List.RemoveAll returns how many it removed, so 0 means not found. Never reuse an id: count up in a separate field.",
  ),
  "3h": fresh(
    {
      extra: TASK_TYPE,
      members: TASK_MEMBERS,
      routes:
        taskRoutes(
          src`            if (Tasks.Any(task => string.Equals(task.Title, title, StringComparison.OrdinalIgnoreCase)))
                return Error(409, "task already exists");
`,
        ) +
        src`
        app.MapPut("/tasks/{id}", (string id, JsonElement body) =>
        {
            if (!int.TryParse(id, out int number)) return Error(400, "id must be a number");
            var task = Tasks.FirstOrDefault(t => t.Id == number);
            if (task is null) return Error(404, "task not found");
            task.Done = body.TryGetProperty("done", out var done) && done.ValueKind == JsonValueKind.True;
            return Results.Ok(task);
        });
`,
    },
    "Take the id as a string so you control the 400, and use int.TryParse. StringComparison.OrdinalIgnoreCase compares without capital letters.",
  ),
  "4e": variant(
    START,
    {
      extra: src`public record Book(int Id, string Title, string Author);

/// <summary>The repository: the only code that knows how books are kept.</summary>
public class BookRepository
{
    private readonly List<Book> books = new();

    public Book Add(string title, string author)
    {
        var book = new Book(books.Count + 1, title, author);
        books.Add(book);
        return book;
    }

    public List<Book> All() => books.OrderBy(book => book.Title, StringComparer.Ordinal).ToList();

    public Book? Find(int id) => books.FirstOrDefault(book => book.Id == id);
}

`,
      services: "        services.AddSingleton<BookRepository>();\n",
      routes: src`        app.MapPost("/library", (BookRepository repo, JsonElement body) =>
            Reply(201, repo.Add(Text(body, "title") ?? "", Text(body, "author") ?? "")));

        app.MapGet("/library", (BookRepository repo) => Results.Ok(repo.All()));

        app.MapGet("/library/{id:int}", (BookRepository repo, int id) =>
            repo.Find(id) is { } book ? Results.Ok(book) : Error(404, "book not found"));
`,
    },
    "Put the storing in a class of its own, register it with services.AddSingleton<BookRepository>(), and ask for it as a lambda parameter. ASP.NET passes the one instance in.",
  ),
  "4m": variant(
    START,
    {
      extra: src`public record Book(int Id, string Title, string Author);

public class BookRepository
{
    private readonly List<Book> books = new();
    private int lastId = 0;

    public Book Add(string title, string author)
    {
        var book = new Book(++lastId, title, author);
        books.Add(book);
        return book;
    }

    public List<Book> List(string? author) =>
        books
            .Where(book => author is null || string.Equals(book.Author, author, StringComparison.OrdinalIgnoreCase))
            .OrderBy(book => book.Title, StringComparer.Ordinal)
            .ToList();

    public Book? Find(int id) => books.FirstOrDefault(book => book.Id == id);

    public bool Remove(int id) => books.RemoveAll(book => book.Id == id) > 0;
}

`,
      services: "        services.AddSingleton<BookRepository>();\n",
      routes: src`        app.MapPost("/library", (BookRepository repo, JsonElement body) =>
            Reply(201, repo.Add(Text(body, "title") ?? "", Text(body, "author") ?? "")));

        app.MapGet("/library", (BookRepository repo, string? author) => Results.Ok(repo.List(author)));

        app.MapGet("/library/{id:int}", (BookRepository repo, int id) =>
            repo.Find(id) is { } book ? Results.Ok(book) : Error(404, "book not found"));

        app.MapDelete("/library/{id:int}", (BookRepository repo, int id) =>
            repo.Remove(id) ? Results.NoContent() : Error(404, "book not found"));
`,
    },
    "string? author is null when the query has no author. Keep lastId separate so a delete never reuses an id.",
  ),
  "4h": fresh(
    {
      extra: "public record Item(int Id, string Name);\n\n",
      members: "\n    static readonly List<Item> Items = new();\n",
      routes: src`        app.MapPost("/items", (JsonElement body) =>
        {
            var item = new Item(Items.Count + 1, Text(body, "name") ?? "");
            Items.Add(item);
            return Reply(201, item);
        });

        app.MapGet("/items", (int page = 1, int size = 10) =>
        {
            if (page < 1) return Error(400, "page must be at least 1");
            if (size < 1) return Error(400, "size must be at least 1");
            int total = Items.Count;
            var pageItems = Items.Skip((page - 1) * size).Take(size).ToList();
            return Results.Ok(new { items = pageItems, page, size, total, pages = (total + size - 1) / size });
        });
`,
    },
    "Skip((page - 1) * size).Take(size) is safe past the end of the list. (total + size - 1) / size rounds up.",
  ),
  "5e": fresh(
    {
      members: src`
    static readonly Dictionary<string, string> Passwords = new() { ["asha"] = "pass123", ["admin"] = "admin123" };
`,
      routes: src`        app.MapPost("/login", (JsonElement body) =>
        {
            string? username = Text(body, "username");
            string? password = Text(body, "password");
            if (string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
                return Error(400, "username and password are required");
            if (!Passwords.TryGetValue(username, out var wanted) || wanted != password)
                return Error(401, "wrong username or password");
            string token = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(16));
            return Results.Ok(new { token });
        });
`,
    },
    "RandomNumberGenerator.GetBytes(16) makes unguessable bytes and Convert.ToHexString turns them into text. Check missing fields before the password.",
  ),
  "5m": fresh(
    { members: "\n" + LOGIN, routes: LOGIN_ROUTES },
    "context.Request.Headers.Authorization is the header. Sessions maps each token to its username.",
  ),
  "5h": fresh(
    {
      members: "\n" + LOGIN,
      routes:
        LOGIN_ROUTES +
        src`
        app.MapGet("/admin/report", (HttpContext context) =>
        {
            string? user = UserOf(context);
            if (user is null) return Error(401, "login required");
            if (user != "admin") return Error(403, "admins only");
            return Results.Ok(new { report = "ok" });
        });
`,
    },
    "Ask who is calling first (401 when nobody), then whether that user is admin (403 when not).",
  ),
  "6e": variant(
    {
      members: "\n    static readonly Dictionary<int, string> Pets = new();\n",
      routes: src`        app.MapPost("/pets", (JsonElement body) =>
        {
            string? name = Text(body, "name");
            if (string.IsNullOrWhiteSpace(name)) return Error(400, "name is required");
            int id = Pets.Count + 1;
            Pets[id] = name;
            return Reply(200, new { id, name });
        });

        app.MapGet("/pets/{id:int}", (int id) =>
            Pets.TryGetValue(id, out var name) ? Results.Ok(new { id, name }) : Error(200, "pet not found"));
`,
    },
    {
      members: "\n    static readonly Dictionary<int, string> Pets = new();\n",
      routes: src`        app.MapPost("/pets", (JsonElement body) =>
        {
            string? name = Text(body, "name");
            if (string.IsNullOrWhiteSpace(name)) return Error(400, "name is required");
            int id = Pets.Count + 1;
            Pets[id] = name;
            return Reply(201, new { id, name });
        });

        app.MapGet("/pets/{id:int}", (int id) =>
            Pets.TryGetValue(id, out var name) ? Results.Ok(new { id, name }) : Error(404, "pet not found"));
`,
    },
    "A created pet is 201 and a missing pet is 404. Two status numbers are wrong.",
  ),
  "6m": variant(
    {
      routes: src`        app.MapGet("/range", (int start, int end) =>
        {
            var numbers = Enumerable.Range(start, Math.Max(0, end - start)).ToList();
            return Results.Ok(new { numbers, count = numbers.Count });
        });
`,
    },
    {
      routes: src`        app.MapGet("/range", (int start, int end) =>
        {
            if (start > end) return Error(400, "start must not be after end");
            var numbers = Enumerable.Range(start, end - start + 1).ToList();
            return Results.Ok(new { numbers, count = numbers.Count });
        });
`,
    },
    "Enumerable.Range(start, count) takes a count, not an end, and the count here is one too small. And nothing refuses a start that is after the end.",
  ),
  "6h": variant(
    {
      extra: "public record CartItem(string Name, int Price, int Qty);\n\n",
      members: "\n    static readonly List<CartItem> Items = new();\n",
      routes: src`        app.MapPost("/cart/items", (CartItem item) =>
        {
            Items.Add(item);
            return Reply(201, item);
        });

        app.MapGet("/cart", () =>
        {
            int total = Items.Sum(item => item.Price);
            if (total > 1000) total -= 10;
            return Results.Ok(new { items = Items, total });
        });

        app.MapDelete("/cart", () =>
        {
            Items.Clear();
            return Results.NoContent();
        });
`,
    },
    {
      extra: "public record CartItem(string Name, int Price, int Qty);\n\n",
      members: "\n    static readonly List<CartItem> Items = new();\n",
      routes: src`        app.MapPost("/cart/items", (CartItem item) =>
        {
            Items.Add(item);
            return Reply(201, item);
        });

        app.MapGet("/cart", () =>
        {
            int total = Items.Sum(item => item.Price * item.Qty);
            if (total >= 1000) total -= total / 10;
            return Results.Ok(new { items = Items, total });
        });

        app.MapDelete("/cart", () =>
        {
            Items.Clear();
            return Results.NoContent();
        });
`,
    },
    "Three lines: the line total needs Qty, the cut-off is >= 1000, and the discount is total / 10, not 10.",
  ),
  "7e": variant(
    { routes: HELLO },
    {
      routes:
        SECURE(src`            context.Response.Headers["X-Content-Type-Options"] = "nosniff";
            context.Response.Headers["X-Frame-Options"] = "DENY";
`) + HELLO,
    },
    "app.Use(async (context, next) => { ... await next(); }) runs for every request, even ones no route matches. Set the headers first, then call next.",
  ),
  "7m": fresh(
    {
      extra: src`public class User
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Salt { get; set; } = "";
    public string Hash { get; set; } = "";
}

`,
      members: src`
    static readonly List<User> Users = new();

    static string HashOf(string salt, string password) =>
        Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(salt + password)));

    /// <summary>What callers may see: never the salt or the hash.</summary>
    static object PublicView(User user) => new { id = user.Id, name = user.Name, email = user.Email };
`,
      routes: src`        app.MapPost("/users", (JsonElement body) =>
        {
            string salt = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(8));
            var user = new User
            {
                Id = Users.Count + 1,
                Name = Text(body, "name") ?? "",
                Email = Text(body, "email") ?? "",
                Salt = salt,
                Hash = HashOf(salt, Text(body, "password") ?? ""),
            };
            Users.Add(user);
            return Reply(201, PublicView(user));
        });

        app.MapGet("/users/{id:int}", (int id) =>
            Users.FirstOrDefault(u => u.Id == id) is { } user ? Results.Ok(PublicView(user)) : Error(404, "user not found"));

        app.MapPost("/users/{id:int}/check", (int id, JsonElement body) =>
        {
            var user = Users.FirstOrDefault(u => u.Id == id);
            if (user is null) return Error(404, "user not found");
            string attempt = HashOf(user.Salt, Text(body, "password") ?? "");
            bool valid = System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(
                System.Text.Encoding.UTF8.GetBytes(attempt), System.Text.Encoding.UTF8.GetBytes(user.Hash));
            return Results.Ok(new { valid });
        });
`,
    },
    "Store a random salt and SHA-256(salt + password), never the password. Build every answer with PublicView so nothing secret can leak. FixedTimeEquals compares without leaking timing.",
  ),
  "7h": fresh(
    {
      members: src`
    static readonly Dictionary<string, string> Passwords = new() { ["asha"] = "pass123", ["ravi"] = "pass456" };
    static readonly Dictionary<string, int> Failures = new();
`,
      routes: src`        app.MapPost("/login", (JsonElement body) =>
        {
            string username = Text(body, "username") ?? "";
            if (Failures.GetValueOrDefault(username) >= 3) return Error(429, "too many attempts");
            if (!Passwords.TryGetValue(username, out var wanted) || wanted != Text(body, "password"))
            {
                Failures[username] = Failures.GetValueOrDefault(username) + 1;
                return Error(401, "wrong username or password");
            }
            return Results.Ok(new { ok = true });
        });
`,
    },
    "Look at Failures.GetValueOrDefault(username) before checking the password. Add one only in the branch where the password is wrong.",
  ),
  "8e": fresh(
    {
      routes: src`        app.MapGet("/catalog", (HttpContext context) =>
        {
            context.Response.Headers.CacheControl = "public, max-age=60";
            return Results.Ok(new[] { new { id = 1, name = "Notebook" }, new { id = 2, name = "Pen" } });
        });

        app.MapGet("/orders", (HttpContext context) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            return Results.Ok(Array.Empty<object>());
        });
`,
    },
    "Ask for HttpContext in the lambda and set context.Response.Headers.CacheControl before you return.",
  ),
  "8m": fresh(
    {
      routes: src`        app.MapGet("/report", (HttpContext context) =>
        {
            context.Response.Headers.ETag = "\"v1\"";
            if (context.Request.Headers.IfNoneMatch.ToString() == "\"v1\"") return Results.StatusCode(304);
            return Results.Ok(new { total = 42 });
        });
`,
    },
    "Compare context.Request.Headers.IfNoneMatch with the current ETag. On a match, Results.StatusCode(304) sends no body.",
  ),
  "8h": fresh(
    {
      members: src`
    static readonly Dictionary<int, long> Memo = new();
    static int computed = 0;
    static int hits = 0;

    static long Fib(int n)
    {
        long a = 0, b = 1;
        for (int i = 0; i < n; i++) (a, b) = (b, a + b);
        return a;
    }
`,
      routes: src`        app.MapGet("/fib/{n}", (string n) =>
        {
            if (!int.TryParse(n, out int number) || number < 0) return Error(400, "n must be 0 or more");
            if (number > 70) return Error(400, "n must be 70 or less");
            if (Memo.TryGetValue(number, out long known))
            {
                hits++;
                return Results.Ok(new { value = known, cached = true });
            }
            long value = Fib(number);
            Memo[number] = value;
            computed++;
            return Results.Ok(new { value, cached = false });
        });

        app.MapGet("/stats", () => Results.Ok(new { computed, hits }));
`,
    },
    "A dictionary from n to its answer is the cache. Use long, because fib(50) does not fit in an int. Take n as a string so a negative number still reaches your code.",
  ),
  "9e": fresh(
    {
      members: '\n    const string Version = "1.0.0";\n',
      routes:
        HELLO +
        src`        app.MapGet("/health", () => Results.Ok(new { status = "ok", version = Version }));
`,
    },
    "The route does no work: it only answers status ok and the version constant.",
  ),
  "9m": fresh(
    {
      members: "\n    static bool ready = false;\n",
      routes: src`        app.MapGet("/ready", () => ready ? Results.Ok(new { ready = true }) : Reply(503, new { ready = false }));

        app.MapPost("/warmup", () =>
        {
            ready = true;
            return Results.Ok(new { ready = true });
        });
`,
    },
    "A static bool holds the one true/false value. 503 means not ready yet.",
  ),
  "9h": variant(
    { routes: HELLO },
    {
      members: src`
    static int total = 0;
    static readonly Dictionary<string, int> Paths = new();
`,
      routes:
        src`        app.Use(async (context, next) =>
        {
            string path = context.Request.Path.Value ?? "/";
            if (path != "/metrics")
            {
                total++;
                Paths[path] = Paths.GetValueOrDefault(path) + 1;
            }
            await next();
        });

` +
        HELLO +
        src`        app.MapGet("/metrics", () => Results.Ok(new { total, paths = Paths }));
`,
    },
    "Middleware sees every request, even a 404. context.Request.Path has no query string. Skip the count when the path is /metrics.",
  ),

  /* ------------------------------------------------------------------ test questions */
  ft1: fresh(
    {
      routes: src`        app.MapGet("/version", () => Results.Ok(new { name = "witness", version = "1.0" }));
`,
    },
    "",
  ),
  ft2: fresh(
    {
      routes: src`        app.MapGet("/multiply", (int a, int b) => Results.Ok(new { product = a * b }));
`,
    },
    "",
  ),
  ft3: fresh(
    {
      members: src`
    static readonly Dictionary<int, string> Users = new() { [1] = "Asha", [2] = "Ravi" };
`,
      routes: src`        app.MapGet("/users/{id:int}", (int id) =>
            Users.TryGetValue(id, out var name) ? Results.Ok(new { id, name }) : Error(404, "user not found"));
`,
    },
    "",
  ),
  ft4: fresh(
    {
      routes: src`        app.MapGet("/shout/{word}", (string word) => Results.Text(word.ToUpperInvariant() + "!"));
`,
    },
    "",
  ),
  ft5: fresh(
    {
      members: "\n    static int count = 0;\n",
      routes: src`        app.MapPost("/comments", (JsonElement body) =>
        {
            string? text = Text(body, "text");
            if (string.IsNullOrWhiteSpace(text)) return Error(400, "text is required");
            count++;
            return Reply(201, new { id = count, text });
        });
`,
    },
    "",
  ),
  ft6: fresh(
    {
      members: '\n    static readonly HashSet<string> Files = new() { "a.txt", "b.txt" };\n',
      routes: src`        app.MapDelete("/files/{name}", (string name) =>
            Files.Remove(name) ? Results.NoContent() : Error(404, "file not found"));
`,
    },
    "",
  ),
  it1: fresh(
    {
      extra: "public record Product(int Id, string Name, int Price);\n\n",
      members: "\n    static readonly List<Product> Products = new();\n",
      routes: src`        app.MapPost("/products", (JsonElement body) =>
        {
            int price = body.TryGetProperty("price", out var p) && p.TryGetInt32(out int n) ? n : 0;
            var product = new Product(Products.Count + 1, Text(body, "name") ?? "", price);
            Products.Add(product);
            return Reply(201, product);
        });

        app.MapGet("/products", (int? max) =>
            Results.Ok(Products.Where(p => max is null || p.Price <= max).OrderBy(p => p.Name, StringComparer.Ordinal).ToList()));
`,
    },
    "",
  ),
  it2: fresh(
    {
      members: "\n    static readonly List<string> Categories = new();\n",
      routes: src`        app.MapPost("/things", (JsonElement body) =>
        {
            Categories.Add((Text(body, "category") ?? "").ToLowerInvariant());
            return Reply(201, body);
        });

        app.MapGet("/things/count", (string? category) =>
        {
            string want = (category ?? "").ToLowerInvariant();
            return Results.Ok(new { count = Categories.Count(c => want == "" || c == want) });
        });
`,
    },
    "",
  ),
  it3: fresh(
    {
      members: "\n    static readonly HashSet<string> Tokens = new();\n",
      routes: src`        app.MapPost("/login", (JsonElement body) =>
        {
            if (Text(body, "username") != "asha" || Text(body, "password") != "pass123")
                return Error(401, "wrong username or password");
            string token = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(16));
            Tokens.Add(token);
            return Results.Ok(new { token });
        });

        app.MapGet("/secret", (HttpContext context) =>
        {
            string header = context.Request.Headers.Authorization.ToString();
            if (!header.StartsWith("Bearer ") || !Tokens.Contains(header.Substring(7)))
                return Error(401, "login required");
            return Results.Ok(new { secret = "42" });
        });
`,
    },
    "",
  ),
  it4: fresh(
    {
      members: "\n    static readonly Dictionary<string, string> Accounts = new();\n",
      routes: src`        app.MapPost("/register", (JsonElement body) =>
        {
            string username = Text(body, "username") ?? "";
            string password = Text(body, "password") ?? "";
            if (password.Length < 6) return Error(400, "password too short");
            if (Accounts.ContainsKey(username)) return Error(409, "username taken");
            Accounts[username] = password;
            return Reply(201, new { username });
        });
`,
    },
    "",
  ),
  it5: variant(
    {
      routes: src`        app.MapGet("/discount", (int price, int percent) =>
        {
            int final = price - percent;
            return Results.Ok(new { final });
        });
`,
    },
    {
      routes: src`        app.MapGet("/discount", (int price, int percent) =>
        {
            int final = price - price * percent / 100;
            return Results.Ok(new { final });
        });
`,
    },
    "",
  ),
  it6: variant(
    {
      routes: src`        app.MapGet("/pages", (int page, int size) =>
        {
            int start = page * size;
            var items = Enumerable.Range(start, size).Where(n => n <= 10).ToList();
            return Results.Ok(new { items, hasMore = start + size < 10 });
        });
`,
    },
    {
      routes: src`        app.MapGet("/pages", (int page, int size) =>
        {
            int first = (page - 1) * size + 1;
            var items = Enumerable.Range(first, size).Where(n => n <= 10).ToList();
            return Results.Ok(new { items, hasMore = first + size - 1 < 10 });
        });
`,
    },
    "",
  ),
  at1: variant(
    { routes: HELLO },
    {
      routes:
        SECURE(src`            context.Response.Headers["X-Frame-Options"] = "DENY";
`) + HELLO,
    },
    "",
  ),
  at2: fresh(
    {
      members: "\n    static int calls = 0;\n",
      routes: src`        app.MapGet("/ping", () =>
        {
            calls++;
            return calls > 3 ? Error(429, "too many requests") : Results.Ok(new { pong = true });
        });
`,
    },
    "",
  ),
  at3: fresh(
    {
      routes: src`        app.MapGet("/menu", (HttpContext context) =>
        {
            context.Response.Headers.ETag = "\"m1\"";
            if (context.Request.Headers.IfNoneMatch.ToString() == "\"m1\"") return Results.StatusCode(304);
            return Results.Ok(new[] { "tea", "coffee" });
        });
`,
    },
    "",
  ),
  at4: fresh(
    {
      members: "\n    static readonly HashSet<int> Seen = new();\n",
      routes: src`        app.MapGet("/square/{n:int}", (int n) =>
        {
            bool cached = !Seen.Add(n);
            return Results.Ok(new { value = n * n, cached });
        });
`,
    },
    "",
  ),
  at5: fresh(
    {
      members: "\n    static bool warm = false;\n",
      routes: src`        app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

        app.MapGet("/ready", () => warm ? Results.Ok(new { ready = true }) : Reply(503, new { ready = false }));

        app.MapPost("/warmup", () =>
        {
            warm = true;
            return Results.Ok(new { ready = true });
        });
`,
    },
    "",
  ),
  at6: variant(
    { routes: HELLO },
    {
      members: "\n    static int visits = 0;\n",
      routes:
        src`        app.Use(async (context, next) =>
        {
            if (context.Request.Path.Value != "/stats") visits++;
            await next();
        });

` +
        HELLO +
        src`        app.MapGet("/stats", () => Results.Ok(new { visits }));
`,
    },
    "",
  ),
};
