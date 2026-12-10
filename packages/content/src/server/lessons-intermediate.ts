import { same, type LessonSpec } from "./lesson-kit.js";

const src = String.raw;

/** Intermediate: storing data, signing in, testing. Six lessons, shared by every server course. */
export const INTERMEDIATE_LESSONS: LessonSpec[] = [
  /* ------------------------------------------------------------ 4: connecting a database */
  {
    n: "4-1",
    title: "Keeping data in a repository",
    minutes: 15,
    items: [
      {
        p: "Until now each route reached straight into a list. That works for ten lines and falls apart at a thousand. The usual fix is a **repository**: one piece of code that knows how data is kept, with a few clear methods such as `add`, `all` and `find`. The routes ask the repository, and never look inside it.",
      },
      {
        code: same(
          src`routes  →  repository  →  storage
(HTTP)     (add, all, find)   (a list today, a database tomorrow)`,
        ),
        caption: "Three layers, each with one job",
      },
      {
        p: {
          go: "In Go a repository is a struct with methods. The routes receive it from `NewHandler`, and the mutex inside makes it safe when several requests arrive at once.",
          fastapi:
            "In Python a repository is a class. Create one instance at the top of the file and every route uses it.",
          django:
            "Django gives you a repository for free: the **ORM**. A model class describes a table, and `Book.objects` is the repository. The editor creates the table for you from your model, so you only write the class.",
          spring:
            "In Spring a repository is a class marked `@Repository`. Spring creates one instance and passes it to any controller that asks for it in its constructor. That is called **dependency injection**.",
          aspnet:
            "In ASP.NET Core a repository is a class you register with `services.AddSingleton<BookRepository>()`. Any route that lists it as a parameter receives the one shared instance: that is **dependency injection**.",
        },
      },
      {
        code: {
          go: src`type repo struct {
	mu    sync.Mutex
	books []book
}

func (r *repo) add(title, author string) book {
	r.mu.Lock()
	defer r.mu.Unlock()
	b := book{ID: len(r.books) + 1, Title: title, Author: author}
	r.books = append(r.books, b)
	return b
}`,
          fastapi: src`class Library:
    def __init__(self):
        self.books = []

    def add(self, title, author):
        book = {"id": len(self.books) + 1, "title": title, "author": author}
        self.books.append(book)
        return book

library = Library()`,
          django: src`# shop/models.py
class Book(models.Model):
    title = models.CharField(max_length=200)
    author = models.CharField(max_length=100)

# shop/views.py
book = Book.objects.create(title="Gitanjali", author="Tagore")
books = Book.objects.order_by("title")`,
          spring: src`@Repository
class BookRepository {
    private final List<Map<String, Object>> books = new ArrayList<>();

    Map<String, Object> add(Object title, Object author) { ... }
}

@RestController
class ApiController {
    private final BookRepository books;
    ApiController(BookRepository books) { this.books = books; }
}`,
          aspnet: src`public class BookRepository
{
    private readonly List<Book> books = new();
    public Book Add(string title, string author) { ... }
}

services.AddSingleton<BookRepository>();
app.MapGet("/library", (BookRepository repo) => Results.Ok(repo.All()));`,
        },
        caption: "A repository in your language",
      },
      {
        warn: "Your editor has no database server for these courses, so the repositories here keep data in memory (Django uses a real in-memory SQLite database through its ORM). In memory means the data is lost when the program stops. The point of the pattern is that swapping in PostgreSQL later changes the repository only, never the routes.",
      },
      {
        ask: "What is the main benefit of a repository?",
        options: [
          "It makes the server faster",
          "The routes do not need to know how data is stored, so storage can change",
          "It encrypts the data",
          "It removes the need for ids",
        ],
        answer: 1,
        why: "One place knows about storage. Everything else asks it questions, so you can change the storage without touching the routes.",
      },
      {
        ask: "What does the repository return when a book id is not found?",
        options: [
          "It answers 404 itself",
          "Nothing or an empty value: the route decides on the 404",
          "It crashes the server",
          "A random book",
        ],
        answer: 1,
        why: "The repository is not about HTTP. It reports that nothing was found, and the route turns that into a 404.",
      },
    ],
  },
  {
    n: "4-2",
    title: "Filtering, sorting and pages",
    minutes: 15,
    items: [
      {
        p: "A list route rarely returns everything. Callers ask for **some** of it: books by one author, sorted by title, ten at a time. These all go in the query string, and the repository does the work.",
      },
      { code: same("GET /library?author=narayan"), caption: "Filtering" },
      {
        p: "Make the filter optional: with no `author`, return every book. Compare in lower case on both sides so `Narayan` and `narayan` match. Then **sort** the result: callers should never depend on the order a list happens to be stored in.",
      },
      {
        p: "A list that can grow without limit must be sent in **pages**. The caller says which `page` and how many per page (`size`), and the server returns one slice, plus enough to build a pager: how many there are in all, and how many pages that makes.",
      },
      {
        code: same(
          src`GET /items?page=2&size=2
{ "items": [ ... 2 items ... ], "page": 2, "size": 2, "total": 5, "pages": 3 }`,
        ),
        caption: "A page of results",
      },
      {
        p: "Page 1 starts at position 0, so page `p` starts at `(p - 1) * size`. The number of pages is the total divided by the size, **rounded up**: five items in pages of two make three pages.",
      },
      {
        code: {
          go: src`start := (page - 1) * size
end := start + size
if start > total { start = total }
if end > total { end = total }
pages := (total + size - 1) / size   // integer division rounds down, so add size - 1 first`,
          fastapi: src`start = (page - 1) * size
page_items = items[start : start + size]   # a slice past the end is just shorter
pages = -(-total // size)                  # round up`,
          django: src`start = (page - 1) * size
rows = Item.objects.order_by("id")[start : start + size]   # becomes LIMIT and OFFSET
pages = -(-total // size)                                   # round up`,
          spring: src`int start = Math.min((page - 1) * size, total);
int end = Math.min(start + size, total);
List<Map<String, Object>> pageItems = items.subList(start, end);
int pages = (total + size - 1) / size;`,
          aspnet: src`var pageItems = Items.Skip((page - 1) * size).Take(size).ToList();
int pages = (total + size - 1) / size;`,
        },
        caption: "Taking one page",
      },
      {
        list: [
          "Refuse nonsense: a `page` or `size` below 1 is a **400** with a message.",
          "Choose sensible defaults, such as page 1 and size 10, so a plain `GET /items` works.",
          "Always sort before you page, or pages can overlap or skip items.",
        ],
      },
      {
        ask: "With 5 items and a page size of 2, how many pages are there?",
        options: ["2", "2.5", "3", "5"],
        answer: 2,
        why: "5 divided by 2 is 2.5, and a half-full last page is still a page: 3 pages.",
      },
      {
        ask: "Page 3 of size 10 starts at which position, counting from 0?",
        options: ["10", "20", "30", "21"],
        answer: 1,
        why: "(3 − 1) × 10 = 20. The first two pages hold positions 0 to 19.",
      },
    ],
  },

  /* ----------------------------------------------------------------- 5: authentication */
  {
    n: "5-1",
    title: "Log in and tokens",
    minutes: 15,
    items: [
      {
        p: "**Authentication** means finding out who is calling. The standard recipe has three steps. The caller sends a username and password to `POST /login`. If they match, the server makes a long random **token** and remembers which user it belongs to. From then on the caller shows the token with every request instead of the password.",
      },
      {
        code: same(
          src`POST /login   { "username": "asha", "password": "pass123" }
→ 200          { "token": "9f3c0a…" }

GET /me       Authorization: Bearer 9f3c0a…
→ 200          { "username": "asha" }`,
        ),
        caption: "Log in once, then show the token",
      },
      {
        p: "A token must be impossible to guess. Do not use the username, a counter, or the time. Use your language's **cryptographically secure** random generator:",
      },
      {
        code: {
          go: src`raw := make([]byte, 16)
rand.Read(raw)                    // crypto/rand, not math/rand
token := hex.EncodeToString(raw)`,
          fastapi: src`import secrets

token = secrets.token_hex(16)`,
          django: src`import secrets

token = secrets.token_hex(16)`,
          spring: src`byte[] raw = new byte[16];
new java.security.SecureRandom().nextBytes(raw);
String token = HexFormat.of().formatHex(raw);`,
          aspnet: src`string token = Convert.ToHexString(
    System.Security.Cryptography.RandomNumberGenerator.GetBytes(16));`,
        },
        caption: "A token nobody can guess",
      },
      {
        list: [
          "Missing username or password: **400**. Wrong username or password: **401**.",
          'Say "wrong username or password" in both cases. If you say which one was wrong, you are helping people guess valid usernames.',
          "The token travels in the `Authorization` header as `Bearer <token>`. Find it, cut off the word `Bearer `, and look the rest up in your table of sessions.",
        ],
      },
      {
        warn: "Real systems never store passwords as written, and tokens usually expire. The tasks here keep both simple so you can see the shape. Module 7 shows how to store a password safely.",
      },
      {
        ask: "Why use a secure random generator for tokens?",
        options: [
          "It is faster",
          "Ordinary random numbers can be predicted, and a guessed token is a stolen account",
          "Tokens must be numbers",
          "It makes them shorter",
        ],
        answer: 1,
        why: "If an attacker can predict the next token, they can walk into someone's account. Secure generators are built to be unpredictable.",
      },
      {
        ask: "Where does the caller send the token?",
        options: [
          "In the URL path",
          "In the Authorization header as Bearer <token>",
          "In a cookie named password",
          "In the status code",
        ],
        answer: 1,
        why: "`Authorization: Bearer <token>` is the standard place, and keeps it out of logs that record URLs.",
      },
    ],
  },
  {
    n: "5-2",
    title: "Who may do what",
    minutes: 14,
    items: [
      {
        p: "**Authorization** is the next question: now that we know who you are, are you allowed to do this? A normal user may read their own page. Only an admin may read the sales report.",
      },
      {
        p: "Every protected route asks the same two questions, in this order:",
      },
      {
        list: [
          "**Who is calling?** No token, or one we never gave out: **401 Unauthorized**.",
          "**May they do this?** A known user without permission: **403 Forbidden**.",
        ],
      },
      {
        code: {
          go: src`user, ok := userOf(r)
if !ok {
	writeJSON(w, 401, map[string]any{"error": "login required"})
	return
}
if user != "admin" {
	writeJSON(w, 403, map[string]any{"error": "admins only"})
	return
}`,
          fastapi: src`user = current_user(request)
if user is None:
    return reply({"error": "login required"}, 401)
if user != "admin":
    return reply({"error": "admins only"}, 403)`,
          django: src`user = current_user(request)
if user is None:
    return JsonResponse({"error": "login required"}, status=401)
if user != "admin":
    return JsonResponse({"error": "admins only"}, status=403)`,
          spring: src`String user = userOf(auth);
if (user == null) return error(401, "login required");
if (!user.equals("admin")) return error(403, "admins only");`,
          aspnet: src`string? user = UserOf(context);
if (user is null) return Error(401, "login required");
if (user != "admin") return Error(403, "admins only");`,
        },
        caption: "Check identity, then permission",
      },
      {
        p: "Do not repeat these lines in every route. Put the first question in one helper that finds the user from the request, and call it at the top of each protected route. A bug fixed there is fixed everywhere.",
      },
      {
        tip: "Think about what a caller learns from a wrong answer. Answering 403 for a page that does not exist tells strangers which secret pages exist. For private data, sometimes 404 is the safer reply.",
      },
      {
        ask: "A signed-in student asks for the admin report. Which status?",
        options: ["200", "401", "403", "404"],
        answer: 2,
        why: "We know who they are (so not 401), and they are not allowed (403).",
      },
      {
        ask: "Why put the 'who is calling' lookup in one helper?",
        options: [
          "To make the file longer",
          "So every route checks it the same way, and a fix applies everywhere",
          "Because frameworks require it",
          "To avoid using headers",
        ],
        answer: 1,
        why: "Security code copied into many places drifts. One helper means one place to get it right.",
      },
    ],
  },

  /* ----------------------------------------------------------------------- 6: testing */
  {
    n: "6-1",
    title: "Tests that call your routes",
    minutes: 14,
    items: [
      {
        p: "A **test** is a small program that uses your code and checks the result. For an API, a test sends a request to a route and checks the status and the body. If someone later changes the code and breaks a route, the test fails and says which.",
      },
      {
        p: "Every test has three parts: **arrange** (set up the situation), **act** (send the request) and **assert** (check the answer). Here is the same test in your language's usual tool. In your editor, the checks beside each task play this role: they send requests to your server and compare the answers.",
      },
      {
        code: {
          go: src`func TestHello(t *testing.T) {
	request := httptest.NewRequest("GET", "/hello", nil)
	recorder := httptest.NewRecorder()
	NewHandler().ServeHTTP(recorder, request)

	if recorder.Code != 200 {
		t.Fatalf("status = %d, want 200", recorder.Code)
	}
}`,
          fastapi: src`from fastapi.testclient import TestClient

client = TestClient(app)

def test_hello():
    response = client.get("/hello")
    assert response.status_code == 200
    assert response.json() == {"message": "Hello, Witness"}`,
          django: src`from django.test import TestCase

class HelloTests(TestCase):
    def test_hello(self):
        response = self.client.get("/hello")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"message": "Hello, Witness"})`,
          spring: src`@SpringBootTest
@AutoConfigureMockMvc
class HelloTests {
    @Autowired MockMvc mvc;

    @Test
    void hello() throws Exception {
        mvc.perform(get("/hello"))
           .andExpect(status().isOk())
           .andExpect(jsonPath("$.message").value("Hello, Witness"));
    }
}`,
          aspnet: src`public class HelloTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient client;
    public HelloTests(WebApplicationFactory<Program> factory) => client = factory.CreateClient();

    [Fact]
    public async Task Hello()
    {
        var response = await client.GetAsync("/hello");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}`,
        },
        caption: "One test, arrange / act / assert",
      },
      {
        list: [
          "Test the **good case** and the **bad cases**: a missing field, an unknown id, a duplicate.",
          "Test the **edges**: the first item, the last item, a page past the end, exactly 1000 rupees.",
          "A test must be able to fail. Before you trust a new test, break the code on purpose and watch it go red.",
        ],
      },
      {
        warn: "The sample tests above show how a real project is tested. They use test packages (`testing`, `pytest`, `JUnit`, `xUnit`) that your editor does not run. Here, the task checks do the same job for you.",
      },
      {
        ask: "What are the three parts of a test?",
        options: [
          "Plan, build, ship",
          "Arrange, act, assert",
          "Read, write, delete",
          "Start, stop, restart",
        ],
        answer: 1,
        why: "Set up the situation, do the thing, check the result.",
      },
      {
        ask: "Why test the edges, such as exactly 1000?",
        options: [
          "Bugs hide where a rule changes: < versus <=, first versus last",
          "Edges are easier to pass",
          "Frameworks require it",
          "They run faster",
        ],
        answer: 0,
        why: "Off-by-one mistakes live at the boundaries, so that is where a test pays off.",
      },
    ],
  },
  {
    n: "6-2",
    title: "Reading a failing test",
    minutes: 14,
    items: [
      {
        p: "A failing check is not bad news. It is the program telling you exactly where it disagrees with what you wanted, and it saves you hours of guessing. Learn to read the message in three steps.",
      },
      {
        list: [
          "**What did we send?** The request in the check's name, such as `GET /range?start=3&end=6`.",
          "**What did we expect?** The status and body the task asked for.",
          "**What did we get?** Compare the two, character by character. The difference is the bug.",
        ],
      },
      {
        p: "Many bugs are one of four kinds. Look for them first:",
      },
      {
        list: [
          "**Off by one**: a loop stops one early or runs one late (`<` where you wanted `<=`).",
          "**Wrong status**: the right answer, with 200 where it should be 201 or 404.",
          "**Wrong unit**: adding 10 where you meant 10 percent.",
          "**Missing case**: nothing handles an empty list, a zero, or two items with the same name.",
        ],
      },
      {
        code: same(
          src`GET /range?start=3&end=6
expected  { "numbers": [3, 4, 5, 6], "count": 4 }
got       { "numbers": [3, 4, 5],    "count": 3 }`,
        ),
        caption: "The answer is one number short, so the loop ends one early",
      },
      {
        p: "Change **one thing at a time**, then run the checks again. If you change three lines and the result improves, you do not know which line helped. If it gets worse, you do not know which hurt.",
      },
      {
        tip: "When a check fails and you cannot see why, send the same request by hand in your head: walk through your code with those exact values, line by line, and write down what each variable holds.",
      },
      {
        ask: "A check expects `[3, 4, 5, 6]` and gets `[3, 4, 5]`. What is the likely bug?",
        options: [
          "A wrong status code",
          "An off-by-one: the loop stops one early",
          "A missing header",
          "A slow query",
        ],
        answer: 1,
        why: "The last number is missing, which is the classic sign of a loop that stops one too soon.",
      },
      {
        ask: "Why change one thing at a time when debugging?",
        options: [
          "It is quicker to type",
          "You can tell which change fixed or broke the result",
          "Frameworks demand it",
          "It uses less memory",
        ],
        answer: 1,
        why: "If you change several things at once, you cannot tell which one mattered.",
      },
    ],
  },
];
