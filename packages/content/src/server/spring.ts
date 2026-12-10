import type { LangKit, Variant } from "./kit.js";

const src = String.raw;

const APPLICATION = src`import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class Application {
    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}
`;

type Opts = { imports?: string; before?: string; extra?: Record<string, string> };

/** ApiController.java: the controller with its given helper, and anything the task adds around it. */
const controller = (members: string, opts: Opts = {}): Record<string, string> => ({
  "Application.java": APPLICATION,
  "ApiController.java": src`import java.util.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
${opts.imports ?? ""}
${opts.before ?? ""}
@RestController
class ApiController {

    /** An error answer: { "error": message } with a status. It is given to you. */
    static ResponseEntity<Object> error(int status, String message) {
        return ResponseEntity.status(status).body(Map.of("error", message));
    }

${members}}
`,
  ...(opts.extra ?? {}),
});

const START = controller("    // Your routes go here.\n");
const variant = (
  starter: Record<string, string>,
  solution: Record<string, string>,
  hint: string,
): Variant => ({ starter, solution, hint });
const fresh = (solution: Record<string, string>, hint: string): Variant =>
  variant(START, solution, hint);

const HELLO = src`    @GetMapping("/hello")
    Object hello() {
        return Map.of("message", "Hello, Witness");
    }
`;

const FILTER_IMPORTS = src`import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
`;
const filter = (name: string, body: string, fields = "") => ({
  [`${name}.java`]: src`${FILTER_IMPORTS}
@Component
class ${name} extends OncePerRequestFilter {
${fields}    @Override
    protected void doFilterInternal(
            HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
${body}    }
}
`,
});
const FILTER_STUB = (name: string) => filter(name, "        chain.doFilter(request, response);\n");

const LOGIN_CORE = src`    private final Map<String, String> passwords = Map.of("asha", "pass123", "admin", "admin123");
    private final Map<String, String> sessions = new HashMap<>();
    private final java.security.SecureRandom random = new java.security.SecureRandom();

    private String newToken() {
        byte[] raw = new byte[16];
        random.nextBytes(raw);
        return HexFormat.of().formatHex(raw);
    }

    private String userOf(String header) {
        if (header == null || !header.startsWith("Bearer ")) return null;
        return sessions.get(header.substring(7));
    }

    @PostMapping("/login")
    Object login(@RequestBody Map<String, Object> body) {
        Object username = body.get("username");
        Object password = body.get("password");
        if (!(username instanceof String u) || !(password instanceof String p) || u.isEmpty() || p.isEmpty())
            return error(400, "username and password are required");
        if (!p.equals(passwords.get(u))) return error(401, "wrong username or password");
        String token = newToken();
        sessions.put(token, u);
        return Map.of("token", token);
    }

    @GetMapping("/me")
    Object me(@RequestHeader(value = "Authorization", required = false) String auth) {
        String user = userOf(auth);
        if (user == null) return error(401, "login required");
        return Map.of("username", user);
    }
`;

const TASKS_BASE = src`    private final List<Map<String, Object>> tasks = new ArrayList<>();
    private int nextId = 1;

    @PostMapping("/tasks")
    Object add(@RequestBody Map<String, Object> body) {
        Object title = body.get("title");
        if (!(title instanceof String t) || t.isBlank()) return error(400, "title is required");
        ADDCHECK
        Map<String, Object> task = new LinkedHashMap<>();
        task.put("id", nextId++);
        task.put("title", t);
        task.put("done", false);
        tasks.add(task);
        return ResponseEntity.status(201).body(task);
    }

    @GetMapping("/tasks")
    Object list() {
        return tasks;
    }
`;

const BOOK_REPO = (listBody: string, extra = "") => src`import java.util.*;
import org.springframework.stereotype.Repository;

/** The repository: the only code that knows how books are kept. */
@Repository
class BookRepository {
    private final List<Map<String, Object>> books = new ArrayList<>();
    private int lastId = 0;

    Map<String, Object> add(Object title, Object author) {
        Map<String, Object> book = new LinkedHashMap<>();
        book.put("id", ++lastId);
        book.put("title", title);
        book.put("author", author);
        books.add(book);
        return book;
    }

${listBody}
    Optional<Map<String, Object>> find(int id) {
        return books.stream().filter(b -> (int) b.get("id") == id).findFirst();
    }
${extra}}
`;

/** Spring Boot: every task's starting files, answer and last hint. */
export const springKit: LangKit = {
  "1e": fresh(
    controller(HELLO),
    'A controller method with @GetMapping("/hello") that returns a Map. Spring turns the Map into JSON: return Map.of("message", "Hello, Witness").',
  ),
  "1m": fresh(
    controller(src`    @GetMapping("/greet/{name}")
    Object greet(@PathVariable String name) {
        return Map.of("greeting", "Namaste, " + name);
    }
`),
    "Put {name} in the path and read it with @PathVariable String name.",
  ),
  "1h": fresh(
    controller(src`    @GetMapping("/ping")
    String ping() {
        return "pong";
    }

    @GetMapping("/about")
    Object about() {
        return Map.of("app", "witness-api", "version", "1.0");
    }
`),
    "A method that returns a String is sent as plain text. One that returns a Map is sent as JSON.",
  ),
  "2e": fresh(
    controller(src`    @GetMapping("/add")
    Object add(@RequestParam int a, @RequestParam int b) {
        return Map.of("sum", a + b);
    }
`),
    "@RequestParam reads a query value and converts it: @RequestParam int a.",
  ),
  "2m": fresh(
    controller(src`    private final List<Map<String, Object>> notes = new ArrayList<>();

    @PostMapping("/notes")
    Object add(@RequestBody Map<String, Object> body) {
        Object title = body.get("title");
        if (!(title instanceof String t) || t.isBlank()) return error(400, "title is required");
        Map<String, Object> note = new LinkedHashMap<>();
        note.put("id", notes.size() + 1);
        note.put("title", t);
        notes.add(note);
        return ResponseEntity.status(201).body(note);
    }

    @GetMapping("/notes")
    Object list() {
        return notes;
    }
`),
    "@RequestBody Map<String, Object> reads the JSON. Keep the notes in a field, and answer ResponseEntity.status(201).body(note).",
  ),
  "2h": fresh(
    controller(src`    @PostMapping("/signup")
    Object signup(@RequestBody Map<String, Object> body) {
        Object name = body.get("name");
        Object email = body.get("email");
        Object age = body.get("age");
        List<String> problems = new ArrayList<>();
        if (!(name instanceof String n) || n.isBlank()) problems.add("name is required");
        if (!(email instanceof String e) || e.indexOf('@') < 0 || !e.substring(e.indexOf('@')).contains("."))
            problems.add("email is not valid");
        if (!(age instanceof Integer a) || a < 13 || a > 120) problems.add("age must be between 13 and 120");
        if (!problems.isEmpty()) return ResponseEntity.status(400).body(Map.of("errors", problems));
        return ResponseEntity.status(201).body(Map.of("ok", true, "name", name));
    }
`),
    "Read every field as Object, then test it with instanceof before you use it. A missing field is just null.",
  ),
  "3e": fresh(
    controller(src`    private final Map<Integer, String> books =
            Map.of(1, "Malgudi Days", 2, "Train to Pakistan", 3, "The White Tiger");

    @GetMapping("/books/{id}")
    Object book(@PathVariable int id) {
        String title = books.get(id);
        if (title == null) return error(404, "book not found");
        return Map.of("id", id, "title", title);
    }
`),
    'Map.get returns null for a missing key. Then return error(404, "book not found") instead of the book.',
  ),
  "3m": fresh(
    controller(
      TASKS_BASE.replace("        ADDCHECK\n", "") +
        src`
    @DeleteMapping("/tasks/{id}")
    Object delete(@PathVariable int id) {
        boolean removed = tasks.removeIf(task -> (int) task.get("id") == id);
        if (!removed) return error(404, "task not found");
        return ResponseEntity.noContent().build();
    }
`,
    ),
    "ResponseEntity.noContent().build() sends 204 with no body. List.removeIf tells you whether it removed anything.",
  ),
  "3h": fresh(
    controller(
      TASKS_BASE.replace(
        "        ADDCHECK\n",
        src`        if (tasks.stream().anyMatch(task -> ((String) task.get("title")).equalsIgnoreCase(t)))
            return error(409, "task already exists");
`,
      ) +
        src`
    @PutMapping("/tasks/{id}")
    Object update(@PathVariable String id, @RequestBody Map<String, Object> body) {
        if (!id.matches("\\d+")) return error(400, "id must be a number");
        for (Map<String, Object> task : tasks) {
            if ((int) task.get("id") == Integer.parseInt(id)) {
                task.put("done", Boolean.TRUE.equals(body.get("done")));
                return task;
            }
        }
        return error(404, "task not found");
    }
`,
    ),
    "Take the id as a String so you control the 400. equalsIgnoreCase compares titles without capital letters.",
  ),
  "4e": variant(
    START,
    controller(
      src`    private final BookRepository books;

    ApiController(BookRepository books) {
        this.books = books;
    }

    @PostMapping("/library")
    Object add(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(201).body(books.add(body.get("title"), body.get("author")));
    }

    @GetMapping("/library")
    Object list() {
        return books.all();
    }

    @GetMapping("/library/{id}")
    Object one(@PathVariable int id) {
        return books.find(id).<Object>map(book -> book).orElseGet(() -> error(404, "book not found"));
    }
`,
      {
        extra: {
          "BookRepository.java": BOOK_REPO(src`    List<Map<String, Object>> all() {
        List<Map<String, Object>> sorted = new ArrayList<>(books);
        sorted.sort(Comparator.comparing(book -> (String) book.get("title")));
        return sorted;
    }
`),
        },
      },
    ),
    "Put the storing in a @Repository class and let the controller receive it through its constructor. Spring creates and passes it for you.",
  ),
  "4m": variant(
    START,
    controller(
      src`    private final BookRepository books;

    ApiController(BookRepository books) {
        this.books = books;
    }

    @PostMapping("/library")
    Object add(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(201).body(books.add(body.get("title"), body.get("author")));
    }

    @GetMapping("/library")
    Object list(@RequestParam(required = false) String author) {
        return books.list(author);
    }

    @GetMapping("/library/{id}")
    Object one(@PathVariable int id) {
        return books.find(id).<Object>map(book -> book).orElseGet(() -> error(404, "book not found"));
    }

    @DeleteMapping("/library/{id}")
    Object remove(@PathVariable int id) {
        if (!books.remove(id)) return error(404, "book not found");
        return ResponseEntity.noContent().build();
    }
`,
      {
        extra: {
          "BookRepository.java": BOOK_REPO(
            src`    List<Map<String, Object>> list(String author) {
        List<Map<String, Object>> found = new ArrayList<>();
        for (Map<String, Object> book : books) {
            if (author == null || ((String) book.get("author")).equalsIgnoreCase(author)) found.add(book);
        }
        found.sort(Comparator.comparing(book -> (String) book.get("title")));
        return found;
    }
`,
            src`
    boolean remove(int id) {
        return books.removeIf(book -> (int) book.get("id") == id);
    }
`,
          ),
        },
      },
    ),
    "@RequestParam(required = false) String author is null when the query has no author. Keep lastId separate so a delete never reuses an id.",
  ),
  "4h": fresh(
    controller(src`    private final List<Map<String, Object>> items = new ArrayList<>();

    @PostMapping("/items")
    Object add(@RequestBody Map<String, Object> body) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", items.size() + 1);
        item.put("name", body.get("name"));
        items.add(item);
        return ResponseEntity.status(201).body(item);
    }

    @GetMapping("/items")
    Object page(@RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "10") int size) {
        if (page < 1) return error(400, "page must be at least 1");
        if (size < 1) return error(400, "size must be at least 1");
        int total = items.size();
        int start = Math.min((page - 1) * size, total);
        int end = Math.min(start + size, total);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("items", items.subList(start, end));
        answer.put("page", page);
        answer.put("size", size);
        answer.put("total", total);
        answer.put("pages", (total + size - 1) / size);
        return answer;
    }
`),
    "subList(start, end) needs both ends inside the list, so cut them with Math.min first. (total + size - 1) / size rounds up.",
  ),
  "5e": fresh(
    controller(
      src`    private final Map<String, String> passwords = Map.of("asha", "pass123", "admin", "admin123");
    private final java.security.SecureRandom random = new java.security.SecureRandom();

    @PostMapping("/login")
    Object login(@RequestBody Map<String, Object> body) {
        Object username = body.get("username");
        Object password = body.get("password");
        if (!(username instanceof String u) || !(password instanceof String p) || u.isEmpty() || p.isEmpty())
            return error(400, "username and password are required");
        if (!p.equals(passwords.get(u))) return error(401, "wrong username or password");
        byte[] raw = new byte[16];
        random.nextBytes(raw);
        return Map.of("token", HexFormat.of().formatHex(raw));
    }
`,
    ),
    "SecureRandom fills a byte array with random bytes, and HexFormat.of().formatHex turns them into text. Check missing fields before the password.",
  ),
  "5m": fresh(
    controller(LOGIN_CORE),
    'sessions maps each token to its username. @RequestHeader(value = "Authorization", required = false) reads the header.',
  ),
  "5h": fresh(
    controller(
      LOGIN_CORE +
        src`
    @GetMapping("/admin/report")
    Object report(@RequestHeader(value = "Authorization", required = false) String auth) {
        String user = userOf(auth);
        if (user == null) return error(401, "login required");
        if (!user.equals("admin")) return error(403, "admins only");
        return Map.of("report", "ok");
    }
`,
    ),
    "Ask who is calling first (401 when nobody), then whether that user is admin (403 when not).",
  ),
  "6e": variant(
    controller(src`    private final Map<Integer, String> pets = new LinkedHashMap<>();

    @PostMapping("/pets")
    Object add(@RequestBody Map<String, Object> body) {
        if (!(body.get("name") instanceof String name) || name.isBlank()) return error(400, "name is required");
        int id = pets.size() + 1;
        pets.put(id, name);
        return ResponseEntity.status(200).body(Map.of("id", id, "name", name));
    }

    @GetMapping("/pets/{id}")
    Object one(@PathVariable int id) {
        if (!pets.containsKey(id)) return error(200, "pet not found");
        return Map.of("id", id, "name", pets.get(id));
    }
`),
    controller(src`    private final Map<Integer, String> pets = new LinkedHashMap<>();

    @PostMapping("/pets")
    Object add(@RequestBody Map<String, Object> body) {
        if (!(body.get("name") instanceof String name) || name.isBlank()) return error(400, "name is required");
        int id = pets.size() + 1;
        pets.put(id, name);
        return ResponseEntity.status(201).body(Map.of("id", id, "name", name));
    }

    @GetMapping("/pets/{id}")
    Object one(@PathVariable int id) {
        if (!pets.containsKey(id)) return error(404, "pet not found");
        return Map.of("id", id, "name", pets.get(id));
    }
`),
    "A created pet is 201 and a missing pet is 404. Two status numbers are wrong.",
  ),
  "6m": variant(
    controller(src`    @GetMapping("/range")
    Object range(@RequestParam int start, @RequestParam int end) {
        List<Integer> numbers = new ArrayList<>();
        for (int n = start; n < end; n++) numbers.add(n);
        return Map.of("numbers", numbers, "count", numbers.size());
    }
`),
    controller(src`    @GetMapping("/range")
    Object range(@RequestParam int start, @RequestParam int end) {
        if (start > end) return error(400, "start must not be after end");
        List<Integer> numbers = new ArrayList<>();
        for (int n = start; n <= end; n++) numbers.add(n);
        return Map.of("numbers", numbers, "count", numbers.size());
    }
`),
    "The loop uses < where it should use <=. And nothing refuses a start that is after the end.",
  ),
  "6h": variant(
    controller(src`    private final List<Map<String, Object>> items = new ArrayList<>();

    @PostMapping("/cart/items")
    Object add(@RequestBody Map<String, Object> body) {
        items.add(body);
        return ResponseEntity.status(201).body(body);
    }

    @GetMapping("/cart")
    Object cart() {
        int total = 0;
        for (Map<String, Object> item : items) total += (int) item.get("price");
        if (total > 1000) total -= 10;
        return Map.of("items", items, "total", total);
    }

    @DeleteMapping("/cart")
    Object clear() {
        items.clear();
        return ResponseEntity.noContent().build();
    }
`),
    controller(src`    private final List<Map<String, Object>> items = new ArrayList<>();

    @PostMapping("/cart/items")
    Object add(@RequestBody Map<String, Object> body) {
        items.add(body);
        return ResponseEntity.status(201).body(body);
    }

    @GetMapping("/cart")
    Object cart() {
        int total = 0;
        for (Map<String, Object> item : items) total += (int) item.get("price") * (int) item.get("qty");
        if (total >= 1000) total -= total / 10;
        return Map.of("items", items, "total", total);
    }

    @DeleteMapping("/cart")
    Object clear() {
        items.clear();
        return ResponseEntity.noContent().build();
    }
`),
    "Three lines: the line total needs qty, the cut-off is >= 1000, and the discount is total / 10, not 10.",
  ),
  "7e": variant(
    {
      ...controller(HELLO),
      ...FILTER_STUB("SecurityHeaders"),
    },
    {
      ...controller(HELLO),
      ...filter(
        "SecurityHeaders",
        src`        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("X-Frame-Options", "DENY");
        chain.doFilter(request, response);
`,
      ),
    },
    "A filter runs for every request, even ones no route matches. Set the two headers on the response, then call chain.doFilter(request, response).",
  ),
  "7m": fresh(
    controller(src`    private final List<Map<String, Object>> users = new ArrayList<>();
    private final java.security.SecureRandom random = new java.security.SecureRandom();

    private static String hashOf(String salt, String password) {
        try {
            byte[] sum = java.security.MessageDigest.getInstance("SHA-256")
                    .digest((salt + password).getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(sum);
        } catch (java.security.NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    /** What callers may see: never the salt or the hash. */
    private static Map<String, Object> publicView(Map<String, Object> user) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", user.get("id"));
        view.put("name", user.get("name"));
        view.put("email", user.get("email"));
        return view;
    }

    private Map<String, Object> find(int id) {
        return users.stream().filter(u -> (int) u.get("id") == id).findFirst().orElse(null);
    }

    @PostMapping("/users")
    Object add(@RequestBody Map<String, Object> body) {
        byte[] raw = new byte[8];
        random.nextBytes(raw);
        String salt = HexFormat.of().formatHex(raw);
        Map<String, Object> user = new LinkedHashMap<>();
        user.put("id", users.size() + 1);
        user.put("name", body.get("name"));
        user.put("email", body.get("email"));
        user.put("salt", salt);
        user.put("hash", hashOf(salt, String.valueOf(body.getOrDefault("password", ""))));
        users.add(user);
        return ResponseEntity.status(201).body(publicView(user));
    }

    @GetMapping("/users/{id}")
    Object one(@PathVariable int id) {
        Map<String, Object> user = find(id);
        if (user == null) return error(404, "user not found");
        return publicView(user);
    }

    @PostMapping("/users/{id}/check")
    Object check(@PathVariable int id, @RequestBody Map<String, Object> body) {
        Map<String, Object> user = find(id);
        if (user == null) return error(404, "user not found");
        String attempt = hashOf((String) user.get("salt"), String.valueOf(body.getOrDefault("password", "")));
        boolean same = java.security.MessageDigest.isEqual(attempt.getBytes(), ((String) user.get("hash")).getBytes());
        return Map.of("valid", same);
    }
`),
    "Store a random salt and SHA-256(salt + password), never the password. Build every answer with publicView so nothing secret can leak. MessageDigest.isEqual compares without leaking timing.",
  ),
  "7h": fresh(
    controller(src`    private final Map<String, String> passwords = Map.of("asha", "pass123", "ravi", "pass456");
    private final Map<String, Integer> failures = new HashMap<>();

    @PostMapping("/login")
    Object login(@RequestBody Map<String, Object> body) {
        String username = String.valueOf(body.get("username"));
        if (failures.getOrDefault(username, 0) >= 3) return error(429, "too many attempts");
        if (!String.valueOf(body.get("password")).equals(passwords.get(username))) {
            failures.merge(username, 1, Integer::sum);
            return error(401, "wrong username or password");
        }
        return Map.of("ok", true);
    }
`),
    "Look at failures.getOrDefault(username, 0) before checking the password. Add one only in the branch where the password is wrong.",
  ),
  "8e": fresh(
    controller(src`    @GetMapping("/catalog")
    Object catalog() {
        return ResponseEntity.ok()
                .header("Cache-Control", "public, max-age=60")
                .body(List.of(Map.of("id", 1, "name", "Notebook"), Map.of("id", 2, "name", "Pen")));
    }

    @GetMapping("/orders")
    Object orders() {
        return ResponseEntity.ok().header("Cache-Control", "no-store").body(List.of());
    }
`),
    'ResponseEntity.ok().header("Cache-Control", "public, max-age=60").body(...) sets a header and a body together.',
  ),
  "8m": fresh(
    controller(src`    @GetMapping("/report")
    Object report(@RequestHeader(value = "If-None-Match", required = false) String seen) {
        if ("\"v1\"".equals(seen)) return ResponseEntity.status(304).header("ETag", "\"v1\"").build();
        return ResponseEntity.ok().header("ETag", "\"v1\"").body(Map.of("total", 42));
    }
`),
    "Read the If-None-Match header. On a match, ResponseEntity.status(304).build() sends no body.",
  ),
  "8h": fresh(
    controller(src`    private final Map<Integer, Long> memo = new HashMap<>();
    private int computed = 0;
    private int hits = 0;

    private static long fib(int n) {
        long a = 0, b = 1;
        for (int i = 0; i < n; i++) {
            long next = a + b;
            a = b;
            b = next;
        }
        return a;
    }

    @GetMapping("/fib/{n}")
    Object get(@PathVariable int n) {
        if (n < 0) return error(400, "n must be 0 or more");
        if (n > 70) return error(400, "n must be 70 or less");
        if (memo.containsKey(n)) {
            hits++;
            return Map.of("value", memo.get(n), "cached", true);
        }
        long value = fib(n);
        memo.put(n, value);
        computed++;
        return Map.of("value", value, "cached", false);
    }

    @GetMapping("/stats")
    Object stats() {
        return Map.of("computed", computed, "hits", hits);
    }
`),
    "A HashMap from n to its answer is the cache. Use long, because fib(50) does not fit in an int.",
  ),
  "9e": fresh(
    controller(
      src`    private static final String VERSION = "1.0.0";

` +
        HELLO +
        src`
    @GetMapping("/health")
    Object health() {
        return Map.of("status", "ok", "version", VERSION);
    }
`,
    ),
    "The route does no work: it only answers status ok and the version constant.",
  ),
  "9m": fresh(
    controller(src`    private final java.util.concurrent.atomic.AtomicBoolean ready = new java.util.concurrent.atomic.AtomicBoolean(false);

    @GetMapping("/ready")
    Object ready() {
        if (!ready.get()) return ResponseEntity.status(503).body(Map.of("ready", false));
        return Map.of("ready", true);
    }

    @PostMapping("/warmup")
    Object warmup() {
        ready.set(true);
        return Map.of("ready", true);
    }
`),
    "An AtomicBoolean is a true/false value that is safe to share between requests. 503 means not ready yet.",
  ),
  "9h": variant(
    {
      ...controller(HELLO),
      ...FILTER_STUB("RequestCounter"),
    },
    {
      ...controller(
        HELLO +
          src`
    private final RequestCounter counter;

    ApiController(RequestCounter counter) {
        this.counter = counter;
    }

    @GetMapping("/metrics")
    Object metrics() {
        return Map.of("total", counter.total, "paths", counter.paths);
    }
`,
      ),
      "RequestCounter.java": filter(
        "RequestCounter",
        src`        if (!request.getRequestURI().equals("/metrics")) {
            total++;
            paths.merge(request.getRequestURI(), 1, Integer::sum);
        }
        chain.doFilter(request, response);
`,
        src`    int total = 0;
    final java.util.Map<String, Integer> paths = new java.util.LinkedHashMap<>();

`,
      )["RequestCounter.java"] as string,
    },
    "A filter sees every request, even a 404. Keep the counts in the filter and give the controller the filter through its constructor.",
  ),

  /* ------------------------------------------------------------------ test questions */
  ft1: fresh(
    controller(src`    @GetMapping("/version")
    Object version() {
        return Map.of("name", "witness", "version", "1.0");
    }
`),
    "",
  ),
  ft2: fresh(
    controller(src`    @GetMapping("/multiply")
    Object multiply(@RequestParam int a, @RequestParam int b) {
        return Map.of("product", a * b);
    }
`),
    "",
  ),
  ft3: fresh(
    controller(src`    private final Map<Integer, String> users = Map.of(1, "Asha", 2, "Ravi");

    @GetMapping("/users/{id}")
    Object user(@PathVariable int id) {
        if (!users.containsKey(id)) return error(404, "user not found");
        return Map.of("id", id, "name", users.get(id));
    }
`),
    "",
  ),
  ft4: fresh(
    controller(src`    @GetMapping("/shout/{word}")
    String shout(@PathVariable String word) {
        return word.toUpperCase() + "!";
    }
`),
    "",
  ),
  ft5: fresh(
    controller(src`    private int count = 0;

    @PostMapping("/comments")
    Object add(@RequestBody Map<String, Object> body) {
        if (!(body.get("text") instanceof String text) || text.isBlank()) return error(400, "text is required");
        count++;
        return ResponseEntity.status(201).body(Map.of("id", count, "text", text));
    }
`),
    "",
  ),
  ft6: fresh(
    controller(src`    private final Set<String> files = new HashSet<>(Set.of("a.txt", "b.txt"));

    @DeleteMapping("/files/{name}")
    Object delete(@PathVariable String name) {
        if (!files.remove(name)) return error(404, "file not found");
        return ResponseEntity.noContent().build();
    }
`),
    "",
  ),
  it1: fresh(
    controller(src`    private final List<Map<String, Object>> products = new ArrayList<>();

    @PostMapping("/products")
    Object add(@RequestBody Map<String, Object> body) {
        Map<String, Object> product = new LinkedHashMap<>();
        product.put("id", products.size() + 1);
        product.put("name", body.get("name"));
        product.put("price", body.get("price"));
        products.add(product);
        return ResponseEntity.status(201).body(product);
    }

    @GetMapping("/products")
    Object list(@RequestParam(required = false) Integer max) {
        List<Map<String, Object>> found = new ArrayList<>();
        for (Map<String, Object> p : products) if (max == null || (int) p.get("price") <= max) found.add(p);
        found.sort(Comparator.comparing(p -> (String) p.get("name")));
        return found;
    }
`),
    "",
  ),
  it2: fresh(
    controller(src`    private final List<String> categories = new ArrayList<>();

    @PostMapping("/things")
    Object add(@RequestBody Map<String, Object> body) {
        categories.add(String.valueOf(body.getOrDefault("category", "")).toLowerCase());
        return ResponseEntity.status(201).body(body);
    }

    @GetMapping("/things/count")
    Object count(@RequestParam(defaultValue = "") String category) {
        String want = category.toLowerCase();
        long count = categories.stream().filter(c -> want.isEmpty() || c.equals(want)).count();
        return Map.of("count", count);
    }
`),
    "",
  ),
  it3: fresh(
    controller(src`    private final Set<String> tokens = new HashSet<>();
    private final java.security.SecureRandom random = new java.security.SecureRandom();

    @PostMapping("/login")
    Object login(@RequestBody Map<String, Object> body) {
        if (!"asha".equals(body.get("username")) || !"pass123".equals(body.get("password")))
            return error(401, "wrong username or password");
        byte[] raw = new byte[16];
        random.nextBytes(raw);
        String token = HexFormat.of().formatHex(raw);
        tokens.add(token);
        return Map.of("token", token);
    }

    @GetMapping("/secret")
    Object secret(@RequestHeader(value = "Authorization", required = false) String auth) {
        if (auth == null || !auth.startsWith("Bearer ") || !tokens.contains(auth.substring(7)))
            return error(401, "login required");
        return Map.of("secret", "42");
    }
`),
    "",
  ),
  it4: fresh(
    controller(src`    private final Map<String, String> accounts = new HashMap<>();

    @PostMapping("/register")
    Object register(@RequestBody Map<String, Object> body) {
        String username = String.valueOf(body.get("username"));
        String password = String.valueOf(body.getOrDefault("password", ""));
        if (password.length() < 6) return error(400, "password too short");
        if (accounts.containsKey(username)) return error(409, "username taken");
        accounts.put(username, password);
        return ResponseEntity.status(201).body(Map.of("username", username));
    }
`),
    "",
  ),
  it5: variant(
    controller(src`    @GetMapping("/discount")
    Object discount(@RequestParam int price, @RequestParam int percent) {
        int fin = price - percent;
        return Map.of("final", fin);
    }
`),
    controller(src`    @GetMapping("/discount")
    Object discount(@RequestParam int price, @RequestParam int percent) {
        int fin = price - price * percent / 100;
        return Map.of("final", fin);
    }
`),
    "",
  ),
  it6: variant(
    controller(src`    @GetMapping("/pages")
    Object pages(@RequestParam int page, @RequestParam int size) {
        int start = page * size;
        List<Integer> items = new ArrayList<>();
        for (int n = start; n < start + size && n <= 10; n++) items.add(n);
        return Map.of("items", items, "hasMore", start + size < 10);
    }
`),
    controller(src`    @GetMapping("/pages")
    Object pages(@RequestParam int page, @RequestParam int size) {
        int first = (page - 1) * size + 1;
        List<Integer> items = new ArrayList<>();
        for (int n = first; n < first + size && n <= 10; n++) items.add(n);
        return Map.of("items", items, "hasMore", first + size - 1 < 10);
    }
`),
    "",
  ),
  at1: variant(
    { ...controller(HELLO), ...FILTER_STUB("FrameGuard") },
    {
      ...controller(HELLO),
      ...filter(
        "FrameGuard",
        src`        response.setHeader("X-Frame-Options", "DENY");
        chain.doFilter(request, response);
`,
      ),
    },
    "",
  ),
  at2: fresh(
    controller(src`    private int calls = 0;

    @GetMapping("/ping")
    Object ping() {
        calls++;
        if (calls > 3) return error(429, "too many requests");
        return Map.of("pong", true);
    }
`),
    "",
  ),
  at3: fresh(
    controller(src`    @GetMapping("/menu")
    Object menu(@RequestHeader(value = "If-None-Match", required = false) String seen) {
        if ("\"m1\"".equals(seen)) return ResponseEntity.status(304).header("ETag", "\"m1\"").build();
        return ResponseEntity.ok().header("ETag", "\"m1\"").body(List.of("tea", "coffee"));
    }
`),
    "",
  ),
  at4: fresh(
    controller(src`    private final Set<Integer> seen = new HashSet<>();

    @GetMapping("/square/{n}")
    Object square(@PathVariable int n) {
        boolean cached = !seen.add(n);
        return Map.of("value", n * n, "cached", cached);
    }
`),
    "",
  ),
  at5: fresh(
    controller(src`    private boolean warm = false;

    @GetMapping("/health")
    Object health() {
        return Map.of("status", "ok");
    }

    @GetMapping("/ready")
    Object ready() {
        if (!warm) return ResponseEntity.status(503).body(Map.of("ready", false));
        return Map.of("ready", true);
    }

    @PostMapping("/warmup")
    Object warmup() {
        warm = true;
        return Map.of("ready", true);
    }
`),
    "",
  ),
  at6: variant(
    { ...controller(HELLO), ...FILTER_STUB("VisitCounter") },
    {
      ...controller(
        HELLO +
          src`
    private final VisitCounter visits;

    ApiController(VisitCounter visits) {
        this.visits = visits;
    }

    @GetMapping("/stats")
    Object stats() {
        return Map.of("visits", visits.count);
    }
`,
      ),
      "VisitCounter.java": filter(
        "VisitCounter",
        src`        if (!request.getRequestURI().equals("/stats")) count++;
        chain.doFilter(request, response);
`,
        "    int count = 0;\n\n",
      )["VisitCounter.java"] as string,
    },
    "",
  ),
};
