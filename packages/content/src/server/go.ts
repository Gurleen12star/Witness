import type { LangKit } from "./kit.js";

const src = String.raw;

const HEAD = src`package main

import (
	"encoding/json"
	"net/http"
)

// writeJSON sends v as JSON with a status code. It is given to you.
func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

`;

const stub = (note = "// Your routes go here.") => src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	${note}
	return mux
}
`;

const START = HEAD + stub();
const file = (code: string) => ({ "main.go": code });
const hello = src`	mux.HandleFunc("GET /hello", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]any{"message": "Hello, Witness"})
	})
`;
const helloOnly = (extra = "") =>
  HEAD +
  src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
${hello}${extra}	return mux
}
`;

/** Go: every task's starting file, answer and last hint. */
export const goKit: LangKit = {
  "1e": {
    starter: file(START),
    solution: file(helloOnly()),
    hint: 'mux.HandleFunc("GET /hello", func(w http.ResponseWriter, r *http.Request) { writeJSON(w, 200, map[string]any{"message": "Hello, Witness"}) })',
  },
  "1m": {
    starter: file(START),
    solution: file(
      HEAD +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /greet/{name}", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]any{"greeting": "Namaste, " + r.PathValue("name")})
	})
	return mux
}
`,
    ),
    hint: 'The pattern "GET /greet/{name}" gives you r.PathValue("name").',
  },
  "1h": {
    starter: file(START),
    solution: file(
      HEAD +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /ping", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Write([]byte("pong"))
	})
	mux.HandleFunc("GET /about", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]any{"app": "witness-api", "version": "1.0"})
	})
	return mux
}
`,
    ),
    hint: 'For text, set the header yourself: w.Header().Set("Content-Type", "text/plain; charset=utf-8"), then w.Write([]byte("pong")).',
  },
  "2e": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /add", func(w http.ResponseWriter, r *http.Request) {
		a, _ := strconv.Atoi(r.URL.Query().Get("a"))
		b, _ := strconv.Atoi(r.URL.Query().Get("b"))
		writeJSON(w, 200, map[string]any{"sum": a + b})
	})
	return mux
}
`,
    ),
    hint: 'r.URL.Query().Get("a") is text. strconv.Atoi turns it into an int and an error you can ignore for now.',
  },
  "2m": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strings"') +
        src`type note struct {
	ID    int    ` +
        '`json:"id"`' +
        src`
	Title string ` +
        '`json:"title"`' +
        src`
}

var notes = []note{}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /notes", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		title, _ := in["title"].(string)
		if strings.TrimSpace(title) == "" {
			writeJSON(w, 400, map[string]any{"error": "title is required"})
			return
		}
		n := note{ID: len(notes) + 1, Title: title}
		notes = append(notes, n)
		writeJSON(w, 201, n)
	})
	mux.HandleFunc("GET /notes", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, notes)
	})
	return mux
}
`,
    ),
    hint: "Keep `var notes []note` outside NewHandler. The next id is len(notes)+1. Decode the body into a map[string]any and read the title with a type assertion.",
  },
  "2h": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strings"') +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /signup", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		name, _ := in["name"].(string)
		email, _ := in["email"].(string)
		age, ok := in["age"].(float64)
		problems := []string{}
		if strings.TrimSpace(name) == "" {
			problems = append(problems, "name is required")
		}
		at := strings.Index(email, "@")
		if at < 0 || !strings.Contains(email[at:], ".") {
			problems = append(problems, "email is not valid")
		}
		if !ok || age != float64(int(age)) || age < 13 || age > 120 {
			problems = append(problems, "age must be between 13 and 120")
		}
		if len(problems) > 0 {
			writeJSON(w, 400, map[string]any{"errors": problems})
			return
		}
		writeJSON(w, 201, map[string]any{"ok": true, "name": name})
	})
	return mux
}
`,
    ),
    hint: 'Decode into map[string]any. A type assertion with the second value (age, ok := in["age"].(float64)) tells you whether the field was a number.',
  },
  "3e": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`var books = map[int]string{1: "Malgudi Days", 2: "Train to Pakistan", 3: "The White Tiger"}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /books/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, _ := strconv.Atoi(r.PathValue("id"))
		title, found := books[id]
		if !found {
			writeJSON(w, 404, map[string]any{"error": "book not found"})
			return
		}
		writeJSON(w, 200, map[string]any{"id": id, "title": title})
	})
	return mux
}
`,
    ),
    hint: "A map lookup returns a second value: title, found := books[id]. If found is false, answer 404.",
  },
  "3m": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"\n\t"strings"\n\t"sync"') +
        src`type task struct {
	ID    int    ` +
        '`json:"id"`' +
        src`
	Title string ` +
        '`json:"title"`' +
        src`
	Done  bool   ` +
        '`json:"done"`' +
        src`
}

var (
	mu     sync.Mutex
	tasks  = []task{}
	nextID = 1
)

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /tasks", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		title, _ := in["title"].(string)
		if strings.TrimSpace(title) == "" {
			writeJSON(w, 400, map[string]any{"error": "title is required"})
			return
		}
		mu.Lock()
		defer mu.Unlock()
		t := task{ID: nextID, Title: title}
		nextID++
		tasks = append(tasks, t)
		writeJSON(w, 201, t)
	})
	mux.HandleFunc("GET /tasks", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		writeJSON(w, 200, tasks)
	})
	mux.HandleFunc("DELETE /tasks/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, _ := strconv.Atoi(r.PathValue("id"))
		mu.Lock()
		defer mu.Unlock()
		for i, t := range tasks {
			if t.ID == id {
				tasks = append(tasks[:i], tasks[i+1:]...)
				w.WriteHeader(204)
				return
			}
		}
		writeJSON(w, 404, map[string]any{"error": "task not found"})
	})
	return mux
}
`,
    ),
    hint: "Guard the shared slice with a sync.Mutex: mu.Lock() then defer mu.Unlock(). For 204, call w.WriteHeader(204) and write nothing.",
  },
  "3h": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"\n\t"strings"\n\t"sync"') +
        src`type task struct {
	ID    int    ` +
        '`json:"id"`' +
        src`
	Title string ` +
        '`json:"title"`' +
        src`
	Done  bool   ` +
        '`json:"done"`' +
        src`
}

var (
	mu     sync.Mutex
	tasks  = []task{}
	nextID = 1
)

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /tasks", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		title, _ := in["title"].(string)
		if strings.TrimSpace(title) == "" {
			writeJSON(w, 400, map[string]any{"error": "title is required"})
			return
		}
		mu.Lock()
		defer mu.Unlock()
		for _, t := range tasks {
			if strings.EqualFold(t.Title, title) {
				writeJSON(w, 409, map[string]any{"error": "task already exists"})
				return
			}
		}
		t := task{ID: nextID, Title: title}
		nextID++
		tasks = append(tasks, t)
		writeJSON(w, 201, t)
	})
	mux.HandleFunc("GET /tasks", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		writeJSON(w, 200, tasks)
	})
	mux.HandleFunc("PUT /tasks/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, err := strconv.Atoi(r.PathValue("id"))
		if err != nil {
			writeJSON(w, 400, map[string]any{"error": "id must be a number"})
			return
		}
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		done, _ := in["done"].(bool)
		mu.Lock()
		defer mu.Unlock()
		for i := range tasks {
			if tasks[i].ID == id {
				tasks[i].Done = done
				writeJSON(w, 200, tasks[i])
				return
			}
		}
		writeJSON(w, 404, map[string]any{"error": "task not found"})
	})
	return mux
}
`,
    ),
    hint: "strings.EqualFold compares ignoring case. Check the error from strconv.Atoi for the 400, then search the slice for the 404.",
  },
  "4e": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"sort"\n\t"strconv"\n\t"sync"') +
        src`type book struct {
	ID     int    ` +
        '`json:"id"`' +
        src`
	Title  string ` +
        '`json:"title"`' +
        src`
	Author string ` +
        '`json:"author"`' +
        src`
}

// repo holds the books. The routes below never touch its fields directly.
type repo struct {
	mu    sync.Mutex
	books []book
}

func (r *repo) add(title, author string) book {
	r.mu.Lock()
	defer r.mu.Unlock()
	b := book{ID: len(r.books) + 1, Title: title, Author: author}
	r.books = append(r.books, b)
	return b
}

func (r *repo) all() []book {
	r.mu.Lock()
	defer r.mu.Unlock()
	out := append([]book{}, r.books...)
	sort.Slice(out, func(i, j int) bool { return out[i].Title < out[j].Title })
	return out
}

func (r *repo) find(id int) (book, bool) {
	r.mu.Lock()
	defer r.mu.Unlock()
	for _, b := range r.books {
		if b.ID == id {
			return b, true
		}
	}
	return book{}, false
}

func NewHandler() http.Handler {
	store := &repo{}
	mux := http.NewServeMux()
	mux.HandleFunc("POST /library", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		title, _ := in["title"].(string)
		author, _ := in["author"].(string)
		writeJSON(w, 201, store.add(title, author))
	})
	mux.HandleFunc("GET /library", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, store.all())
	})
	mux.HandleFunc("GET /library/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, _ := strconv.Atoi(r.PathValue("id"))
		b, found := store.find(id)
		if !found {
			writeJSON(w, 404, map[string]any{"error": "book not found"})
			return
		}
		writeJSON(w, 200, b)
	})
	return mux
}
`,
    ),
    hint: "Make a small type with add, all and find methods, create one in NewHandler, and let each route call it. sort.Slice sorts a copy by title.",
  },
  "4m": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"sort"\n\t"strconv"\n\t"strings"\n\t"sync"') +
        src`type book struct {
	ID     int    ` +
        '`json:"id"`' +
        src`
	Title  string ` +
        '`json:"title"`' +
        src`
	Author string ` +
        '`json:"author"`' +
        src`
}

type repo struct {
	mu     sync.Mutex
	books  []book
	nextID int
}

func (r *repo) add(title, author string) book {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.nextID++
	b := book{ID: r.nextID, Title: title, Author: author}
	r.books = append(r.books, b)
	return b
}

func (r *repo) list(author string) []book {
	r.mu.Lock()
	defer r.mu.Unlock()
	out := []book{}
	for _, b := range r.books {
		if author == "" || strings.EqualFold(b.Author, author) {
			out = append(out, b)
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Title < out[j].Title })
	return out
}

func (r *repo) find(id int) (book, bool) {
	r.mu.Lock()
	defer r.mu.Unlock()
	for _, b := range r.books {
		if b.ID == id {
			return b, true
		}
	}
	return book{}, false
}

func (r *repo) remove(id int) bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	for i, b := range r.books {
		if b.ID == id {
			r.books = append(r.books[:i], r.books[i+1:]...)
			return true
		}
	}
	return false
}

func NewHandler() http.Handler {
	store := &repo{}
	mux := http.NewServeMux()
	mux.HandleFunc("POST /library", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		title, _ := in["title"].(string)
		author, _ := in["author"].(string)
		writeJSON(w, 201, store.add(title, author))
	})
	mux.HandleFunc("GET /library", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, store.list(r.URL.Query().Get("author")))
	})
	mux.HandleFunc("GET /library/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, _ := strconv.Atoi(r.PathValue("id"))
		b, found := store.find(id)
		if !found {
			writeJSON(w, 404, map[string]any{"error": "book not found"})
			return
		}
		writeJSON(w, 200, b)
	})
	mux.HandleFunc("DELETE /library/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, _ := strconv.Atoi(r.PathValue("id"))
		if !store.remove(id) {
			writeJSON(w, 404, map[string]any{"error": "book not found"})
			return
		}
		w.WriteHeader(204)
	})
	return mux
}
`,
    ),
    hint: "Give the repository a list(author) method. An empty author means everything. Compare with strings.EqualFold. Keep a separate nextID so a delete never reuses an id.",
  },
  "4h": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`type item struct {
	ID   int    ` +
        '`json:"id"`' +
        src`
	Name string ` +
        '`json:"name"`' +
        src`
}

var items = []item{}

func number(raw string, fallback int) int {
	if raw == "" {
		return fallback
	}
	n, err := strconv.Atoi(raw)
	if err != nil {
		return -1
	}
	return n
}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /items", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		name, _ := in["name"].(string)
		it := item{ID: len(items) + 1, Name: name}
		items = append(items, it)
		writeJSON(w, 201, it)
	})
	mux.HandleFunc("GET /items", func(w http.ResponseWriter, r *http.Request) {
		page := number(r.URL.Query().Get("page"), 1)
		size := number(r.URL.Query().Get("size"), 10)
		if page < 1 {
			writeJSON(w, 400, map[string]any{"error": "page must be at least 1"})
			return
		}
		if size < 1 {
			writeJSON(w, 400, map[string]any{"error": "size must be at least 1"})
			return
		}
		total := len(items)
		start := (page - 1) * size
		end := start + size
		if start > total {
			start = total
		}
		if end > total {
			end = total
		}
		writeJSON(w, 200, map[string]any{
			"items": items[start:end],
			"page":  page,
			"size":  size,
			"total": total,
			"pages": (total + size - 1) / size,
		})
	})
	return mux
}
`,
    ),
    hint: "start := (page-1)*size and end := start+size, then cut both back to the length of the slice. Pages are (total+size-1)/size.",
  },
  "5e": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"crypto/rand"\n\t"encoding/hex"\n\t"net/http"') +
        src`var passwords = map[string]string{"asha": "pass123", "admin": "admin123"}

func newToken() string {
	raw := make([]byte, 16)
	rand.Read(raw)
	return hex.EncodeToString(raw)
}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /login", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		username, _ := in["username"].(string)
		password, _ := in["password"].(string)
		if username == "" || password == "" {
			writeJSON(w, 400, map[string]any{"error": "username and password are required"})
			return
		}
		if want, found := passwords[username]; !found || want != password {
			writeJSON(w, 401, map[string]any{"error": "wrong username or password"})
			return
		}
		writeJSON(w, 200, map[string]any{"token": newToken()})
	})
	return mux
}
`,
    ),
    hint: "crypto/rand.Read fills a byte slice with random bytes, and hex.EncodeToString makes them text. Check for missing fields before comparing.",
  },
  "5m": {
    starter: file(START),
    solution: file(
      HEAD.replace(
        '"net/http"',
        '"crypto/rand"\n\t"encoding/hex"\n\t"net/http"\n\t"strings"\n\t"sync"',
      ) +
        src`var passwords = map[string]string{"asha": "pass123", "admin": "admin123"}

var (
	mu       sync.Mutex
	sessions = map[string]string{}
)

func newToken() string {
	raw := make([]byte, 16)
	rand.Read(raw)
	return hex.EncodeToString(raw)
}

// userOf finds who a request belongs to, from its Authorization header.
func userOf(r *http.Request) (string, bool) {
	token, found := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
	if !found {
		return "", false
	}
	mu.Lock()
	defer mu.Unlock()
	name, ok := sessions[token]
	return name, ok
}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /login", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		username, _ := in["username"].(string)
		password, _ := in["password"].(string)
		if username == "" || password == "" {
			writeJSON(w, 400, map[string]any{"error": "username and password are required"})
			return
		}
		if want, found := passwords[username]; !found || want != password {
			writeJSON(w, 401, map[string]any{"error": "wrong username or password"})
			return
		}
		token := newToken()
		mu.Lock()
		sessions[token] = username
		mu.Unlock()
		writeJSON(w, 200, map[string]any{"token": token})
	})
	mux.HandleFunc("GET /me", func(w http.ResponseWriter, r *http.Request) {
		name, ok := userOf(r)
		if !ok {
			writeJSON(w, 401, map[string]any{"error": "login required"})
			return
		}
		writeJSON(w, 200, map[string]any{"username": name})
	})
	return mux
}
`,
    ),
    hint: 'Keep sessions map[string]string from token to username. strings.CutPrefix removes "Bearer " and tells you whether it was there.',
  },
  "5h": {
    starter: file(START),
    solution: file(
      HEAD.replace(
        '"net/http"',
        '"crypto/rand"\n\t"encoding/hex"\n\t"net/http"\n\t"strings"\n\t"sync"',
      ) +
        src`var passwords = map[string]string{"asha": "pass123", "admin": "admin123"}

var (
	mu       sync.Mutex
	sessions = map[string]string{}
)

func newToken() string {
	raw := make([]byte, 16)
	rand.Read(raw)
	return hex.EncodeToString(raw)
}

func userOf(r *http.Request) (string, bool) {
	token, found := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
	if !found {
		return "", false
	}
	mu.Lock()
	defer mu.Unlock()
	name, ok := sessions[token]
	return name, ok
}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /login", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		username, _ := in["username"].(string)
		password, _ := in["password"].(string)
		if username == "" || password == "" {
			writeJSON(w, 400, map[string]any{"error": "username and password are required"})
			return
		}
		if want, found := passwords[username]; !found || want != password {
			writeJSON(w, 401, map[string]any{"error": "wrong username or password"})
			return
		}
		token := newToken()
		mu.Lock()
		sessions[token] = username
		mu.Unlock()
		writeJSON(w, 200, map[string]any{"token": token})
	})
	mux.HandleFunc("GET /me", func(w http.ResponseWriter, r *http.Request) {
		name, ok := userOf(r)
		if !ok {
			writeJSON(w, 401, map[string]any{"error": "login required"})
			return
		}
		writeJSON(w, 200, map[string]any{"username": name})
	})
	mux.HandleFunc("GET /admin/report", func(w http.ResponseWriter, r *http.Request) {
		name, ok := userOf(r)
		if !ok {
			writeJSON(w, 401, map[string]any{"error": "login required"})
			return
		}
		if name != "admin" {
			writeJSON(w, 403, map[string]any{"error": "admins only"})
			return
		}
		writeJSON(w, 200, map[string]any{"report": "ok"})
	})
	return mux
}
`,
    ),
    hint: "First: who is calling? No user means 401. Then: is the user admin? If not, 403. The order matters.",
  },
  "6e": {
    starter: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"\n\t"strings"') +
        src`var pets = map[int]string{}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /pets", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		name, _ := in["name"].(string)
		if strings.TrimSpace(name) == "" {
			writeJSON(w, 400, map[string]any{"error": "name is required"})
			return
		}
		id := len(pets) + 1
		pets[id] = name
		writeJSON(w, 200, map[string]any{"id": id, "name": name})
	})
	mux.HandleFunc("GET /pets/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, _ := strconv.Atoi(r.PathValue("id"))
		name, found := pets[id]
		if !found {
			writeJSON(w, 200, map[string]any{"error": "pet not found"})
			return
		}
		writeJSON(w, 200, map[string]any{"id": id, "name": name})
	})
	return mux
}
`,
    ),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"\n\t"strings"') +
        src`var pets = map[int]string{}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /pets", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		name, _ := in["name"].(string)
		if strings.TrimSpace(name) == "" {
			writeJSON(w, 400, map[string]any{"error": "name is required"})
			return
		}
		id := len(pets) + 1
		pets[id] = name
		writeJSON(w, 201, map[string]any{"id": id, "name": name})
	})
	mux.HandleFunc("GET /pets/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, _ := strconv.Atoi(r.PathValue("id"))
		name, found := pets[id]
		if !found {
			writeJSON(w, 404, map[string]any{"error": "pet not found"})
			return
		}
		writeJSON(w, 200, map[string]any{"id": id, "name": name})
	})
	return mux
}
`,
    ),
    hint: "A created pet is 201, and a missing pet is 404. Change the number in the two writeJSON calls that are wrong.",
  },
  "6m": {
    starter: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /range", func(w http.ResponseWriter, r *http.Request) {
		start, _ := strconv.Atoi(r.URL.Query().Get("start"))
		end, _ := strconv.Atoi(r.URL.Query().Get("end"))
		numbers := []int{}
		for n := start; n < end; n++ {
			numbers = append(numbers, n)
		}
		writeJSON(w, 200, map[string]any{"numbers": numbers, "count": len(numbers)})
	})
	return mux
}
`,
    ),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /range", func(w http.ResponseWriter, r *http.Request) {
		start, _ := strconv.Atoi(r.URL.Query().Get("start"))
		end, _ := strconv.Atoi(r.URL.Query().Get("end"))
		if start > end {
			writeJSON(w, 400, map[string]any{"error": "start must not be after end"})
			return
		}
		numbers := []int{}
		for n := start; n <= end; n++ {
			numbers = append(numbers, n)
		}
		writeJSON(w, 200, map[string]any{"numbers": numbers, "count": len(numbers)})
	})
	return mux
}
`,
    ),
    hint: "The loop uses < where it should use <=. And nothing refuses a start that is after the end.",
  },
  "6h": {
    starter: file(
      HEAD +
        src`var items = []map[string]any{}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /cart/items", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		items = append(items, in)
		writeJSON(w, 201, in)
	})
	mux.HandleFunc("GET /cart", func(w http.ResponseWriter, r *http.Request) {
		total := 0
		for _, it := range items {
			total += int(it["price"].(float64))
		}
		if total > 1000 {
			total -= 10
		}
		writeJSON(w, 200, map[string]any{"items": items, "total": total})
	})
	mux.HandleFunc("DELETE /cart", func(w http.ResponseWriter, r *http.Request) {
		items = []map[string]any{}
		w.WriteHeader(204)
	})
	return mux
}
`,
    ),
    solution: file(
      HEAD +
        src`var items = []map[string]any{}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /cart/items", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		items = append(items, in)
		writeJSON(w, 201, in)
	})
	mux.HandleFunc("GET /cart", func(w http.ResponseWriter, r *http.Request) {
		total := 0
		for _, it := range items {
			total += int(it["price"].(float64)) * int(it["qty"].(float64))
		}
		if total >= 1000 {
			total -= total / 10
		}
		writeJSON(w, 200, map[string]any{"items": items, "total": total})
	})
	mux.HandleFunc("DELETE /cart", func(w http.ResponseWriter, r *http.Request) {
		items = []map[string]any{}
		w.WriteHeader(204)
	})
	return mux
}
`,
    ),
    hint: "Three lines: the line total needs qty, the cut-off is >= 1000, and the discount is total/10, not 10.",
  },
  "7e": {
    starter: file(
      HEAD +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
` +
        hello +
        src`	return mux
}
`,
    ),
    solution: file(
      HEAD +
        src`// secure wraps a handler so that every response passes through it.
func secure(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		next.ServeHTTP(w, r)
	})
}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
` +
        hello +
        src`	return secure(mux)
}
`,
    ),
    hint: "Write a function that takes a http.Handler, sets the headers, then calls next.ServeHTTP(w, r). Return secure(mux) from NewHandler.",
  },
  "7m": {
    starter: file(START),
    solution: file(
      HEAD.replace(
        '"net/http"',
        '"crypto/rand"\n\t"crypto/sha256"\n\t"crypto/subtle"\n\t"encoding/hex"\n\t"net/http"\n\t"strconv"',
      ) +
        src`type user struct {
	ID    int
	Name  string
	Email string
	Salt  string
	Hash  string
}

var users = []user{}

func hashOf(salt, password string) string {
	sum := sha256.Sum256([]byte(salt + password))
	return hex.EncodeToString(sum[:])
}

// publicView is what callers may see: never the salt or the hash.
func publicView(u user) map[string]any {
	return map[string]any{"id": u.ID, "name": u.Name, "email": u.Email}
}

func find(raw string) (user, bool) {
	id, _ := strconv.Atoi(raw)
	for _, u := range users {
		if u.ID == id {
			return u, true
		}
	}
	return user{}, false
}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /users", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		name, _ := in["name"].(string)
		email, _ := in["email"].(string)
		password, _ := in["password"].(string)
		raw := make([]byte, 8)
		rand.Read(raw)
		salt := hex.EncodeToString(raw)
		u := user{ID: len(users) + 1, Name: name, Email: email, Salt: salt, Hash: hashOf(salt, password)}
		users = append(users, u)
		writeJSON(w, 201, publicView(u))
	})
	mux.HandleFunc("GET /users/{id}", func(w http.ResponseWriter, r *http.Request) {
		u, found := find(r.PathValue("id"))
		if !found {
			writeJSON(w, 404, map[string]any{"error": "user not found"})
			return
		}
		writeJSON(w, 200, publicView(u))
	})
	mux.HandleFunc("POST /users/{id}/check", func(w http.ResponseWriter, r *http.Request) {
		u, found := find(r.PathValue("id"))
		if !found {
			writeJSON(w, 404, map[string]any{"error": "user not found"})
			return
		}
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		attempt, _ := in["password"].(string)
		same := subtle.ConstantTimeCompare([]byte(hashOf(u.Salt, attempt)), []byte(u.Hash)) == 1
		writeJSON(w, 200, map[string]any{"valid": same})
	})
	return mux
}
`,
    ),
    hint: "Store a random salt and sha256(salt+password) as hex, never the password. Build every answer with publicView so the secret fields cannot leak. subtle.ConstantTimeCompare compares without leaking timing.",
  },
  "7h": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"sync"') +
        src`var passwords = map[string]string{"asha": "pass123", "ravi": "pass456"}

var (
	mu       sync.Mutex
	failures = map[string]int{}
)

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /login", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		username, _ := in["username"].(string)
		password, _ := in["password"].(string)
		mu.Lock()
		defer mu.Unlock()
		if failures[username] >= 3 {
			writeJSON(w, 429, map[string]any{"error": "too many attempts"})
			return
		}
		if want, found := passwords[username]; !found || want != password {
			failures[username]++
			writeJSON(w, 401, map[string]any{"error": "wrong username or password"})
			return
		}
		writeJSON(w, 200, map[string]any{"ok": true})
	})
	return mux
}
`,
    ),
    hint: "Look at failures[username] before checking the password. Add one only in the branch where the password is wrong.",
  },
  "8e": {
    starter: file(START),
    solution: file(
      HEAD +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /catalog", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "public, max-age=60")
		writeJSON(w, 200, []map[string]any{{"id": 1, "name": "Notebook"}, {"id": 2, "name": "Pen"}})
	})
	mux.HandleFunc("GET /orders", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		writeJSON(w, 200, []any{})
	})
	return mux
}
`,
    ),
    hint: 'Set the header before writeJSON, because writeJSON sends the status line. w.Header().Set("Cache-Control", "public, max-age=60").',
  },
  "8m": {
    starter: file(START),
    solution: file(
      HEAD +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /report", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("ETag", ` +
        '`"v1"`' +
        src`)
		if r.Header.Get("If-None-Match") == ` +
        '`"v1"`' +
        src` {
			w.WriteHeader(304)
			return
		}
		writeJSON(w, 200, map[string]any{"total": 42})
	})
	return mux
}
`,
    ),
    hint: 'Compare r.Header.Get("If-None-Match") with the current ETag. On a match, call w.WriteHeader(304) and return before writing anything.',
  },
  "8h": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"\n\t"sync"') +
        src`var (
	mu       sync.Mutex
	memo     = map[int]int64{}
	computed = 0
	hits     = 0
)

func fib(n int) int64 {
	a, b := int64(0), int64(1)
	for i := 0; i < n; i++ {
		a, b = b, a+b
	}
	return a
}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /fib/{n}", func(w http.ResponseWriter, r *http.Request) {
		n, err := strconv.Atoi(r.PathValue("n"))
		if err != nil || n < 0 {
			writeJSON(w, 400, map[string]any{"error": "n must be 0 or more"})
			return
		}
		if n > 70 {
			writeJSON(w, 400, map[string]any{"error": "n must be 70 or less"})
			return
		}
		mu.Lock()
		defer mu.Unlock()
		if value, found := memo[n]; found {
			hits++
			writeJSON(w, 200, map[string]any{"value": value, "cached": true})
			return
		}
		value := fib(n)
		memo[n] = value
		computed++
		writeJSON(w, 200, map[string]any{"value": value, "cached": false})
	})
	mux.HandleFunc("GET /stats", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		writeJSON(w, 200, map[string]any{"computed": computed, "hits": hits})
	})
	return mux
}
`,
    ),
    hint: "Check the map first. On a hit add to hits and answer cached true. On a miss compute, store, add to computed, and answer cached false.",
  },
  "9e": {
    starter: file(START),
    solution: file(
      HEAD +
        src`const version = "1.0.0"

func NewHandler() http.Handler {
	mux := http.NewServeMux()
` +
        hello +
        src`	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]any{"status": "ok", "version": version})
	})
	return mux
}
`,
    ),
    hint: "The route does no work at all: it only answers status ok and the version constant.",
  },
  "9m": {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"sync/atomic"') +
        src`var ready atomic.Bool

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /ready", func(w http.ResponseWriter, r *http.Request) {
		if !ready.Load() {
			writeJSON(w, 503, map[string]any{"ready": false})
			return
		}
		writeJSON(w, 200, map[string]any{"ready": true})
	})
	mux.HandleFunc("POST /warmup", func(w http.ResponseWriter, r *http.Request) {
		ready.Store(true)
		writeJSON(w, 200, map[string]any{"ready": true})
	})
	return mux
}
`,
    ),
    hint: "sync/atomic.Bool is a true/false value that is safe to share between requests. 503 means not ready yet.",
  },
  "9h": {
    starter: file(
      HEAD +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
` +
        hello +
        src`	return mux
}
`,
    ),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"sync"') +
        src`var (
	mu    sync.Mutex
	total = 0
	paths = map[string]int{}
)

// counted wraps a handler: every request, even a 404, passes through here first.
func counted(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/metrics" {
			mu.Lock()
			total++
			paths[r.URL.Path]++
			mu.Unlock()
		}
		next.ServeHTTP(w, r)
	})
}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
` +
        hello +
        src`	mux.HandleFunc("GET /metrics", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		writeJSON(w, 200, map[string]any{"total": total, "paths": paths})
	})
	return counted(mux)
}
`,
    ),
    hint: "Wrap the mux. r.URL.Path has no query string. Skip the count when the path is /metrics.",
  },

  /* ------------------------------------------------------------------ test questions */
  ft1: {
    starter: file(START),
    solution: file(
      HEAD +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /version", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]any{"name": "witness", "version": "1.0"})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  ft2: {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /multiply", func(w http.ResponseWriter, r *http.Request) {
		a, _ := strconv.Atoi(r.URL.Query().Get("a"))
		b, _ := strconv.Atoi(r.URL.Query().Get("b"))
		writeJSON(w, 200, map[string]any{"product": a * b})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  ft3: {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`var users = map[int]string{1: "Asha", 2: "Ravi"}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /users/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, _ := strconv.Atoi(r.PathValue("id"))
		name, found := users[id]
		if !found {
			writeJSON(w, 404, map[string]any{"error": "user not found"})
			return
		}
		writeJSON(w, 200, map[string]any{"id": id, "name": name})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  ft4: {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strings"') +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /shout/{word}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Write([]byte(strings.ToUpper(r.PathValue("word")) + "!"))
	})
	return mux
}
`,
    ),
    hint: "",
  },
  ft5: {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strings"') +
        src`var count = 0

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /comments", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		text, _ := in["text"].(string)
		if strings.TrimSpace(text) == "" {
			writeJSON(w, 400, map[string]any{"error": "text is required"})
			return
		}
		count++
		writeJSON(w, 201, map[string]any{"id": count, "text": text})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  ft6: {
    starter: file(START),
    solution: file(
      HEAD +
        src`var files = map[string]bool{"a.txt": true, "b.txt": true}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("DELETE /files/{name}", func(w http.ResponseWriter, r *http.Request) {
		name := r.PathValue("name")
		if !files[name] {
			writeJSON(w, 404, map[string]any{"error": "file not found"})
			return
		}
		delete(files, name)
		w.WriteHeader(204)
	})
	return mux
}
`,
    ),
    hint: "",
  },
  it1: {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"sort"\n\t"strconv"') +
        src`type product struct {
	ID    int    ` +
        '`json:"id"`' +
        src`
	Name  string ` +
        '`json:"name"`' +
        src`
	Price int    ` +
        '`json:"price"`' +
        src`
}

var products = []product{}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /products", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		name, _ := in["name"].(string)
		price, _ := in["price"].(float64)
		p := product{ID: len(products) + 1, Name: name, Price: int(price)}
		products = append(products, p)
		writeJSON(w, 201, p)
	})
	mux.HandleFunc("GET /products", func(w http.ResponseWriter, r *http.Request) {
		max, err := strconv.Atoi(r.URL.Query().Get("max"))
		out := []product{}
		for _, p := range products {
			if err != nil || p.Price <= max {
				out = append(out, p)
			}
		}
		sort.Slice(out, func(i, j int) bool { return out[i].Name < out[j].Name })
		writeJSON(w, 200, out)
	})
	return mux
}
`,
    ),
    hint: "",
  },
  it2: {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strings"') +
        src`var categories = []string{}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /things", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		category, _ := in["category"].(string)
		categories = append(categories, strings.ToLower(category))
		writeJSON(w, 201, in)
	})
	mux.HandleFunc("GET /things/count", func(w http.ResponseWriter, r *http.Request) {
		want := strings.ToLower(r.URL.Query().Get("category"))
		count := 0
		for _, c := range categories {
			if want == "" || c == want {
				count++
			}
		}
		writeJSON(w, 200, map[string]any{"count": count})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  it3: {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"crypto/rand"\n\t"encoding/hex"\n\t"net/http"\n\t"strings"') +
        src`var tokens = map[string]bool{}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /login", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		if in["username"] != "asha" || in["password"] != "pass123" {
			writeJSON(w, 401, map[string]any{"error": "wrong username or password"})
			return
		}
		raw := make([]byte, 16)
		rand.Read(raw)
		token := hex.EncodeToString(raw)
		tokens[token] = true
		writeJSON(w, 200, map[string]any{"token": token})
	})
	mux.HandleFunc("GET /secret", func(w http.ResponseWriter, r *http.Request) {
		token, _ := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if token == "" || !tokens[token] {
			writeJSON(w, 401, map[string]any{"error": "login required"})
			return
		}
		writeJSON(w, 200, map[string]any{"secret": "42"})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  it4: {
    starter: file(START),
    solution: file(
      HEAD +
        src`var accounts = map[string]string{}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /register", func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		json.NewDecoder(r.Body).Decode(&in)
		username, _ := in["username"].(string)
		password, _ := in["password"].(string)
		if len(password) < 6 {
			writeJSON(w, 400, map[string]any{"error": "password too short"})
			return
		}
		if _, taken := accounts[username]; taken {
			writeJSON(w, 409, map[string]any{"error": "username taken"})
			return
		}
		accounts[username] = password
		writeJSON(w, 201, map[string]any{"username": username})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  it5: {
    starter: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /discount", func(w http.ResponseWriter, r *http.Request) {
		price, _ := strconv.Atoi(r.URL.Query().Get("price"))
		percent, _ := strconv.Atoi(r.URL.Query().Get("percent"))
		final := price - percent
		writeJSON(w, 200, map[string]any{"final": final})
	})
	return mux
}
`,
    ),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /discount", func(w http.ResponseWriter, r *http.Request) {
		price, _ := strconv.Atoi(r.URL.Query().Get("price"))
		percent, _ := strconv.Atoi(r.URL.Query().Get("percent"))
		final := price - price*percent/100
		writeJSON(w, 200, map[string]any{"final": final})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  it6: {
    starter: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /pages", func(w http.ResponseWriter, r *http.Request) {
		page, _ := strconv.Atoi(r.URL.Query().Get("page"))
		size, _ := strconv.Atoi(r.URL.Query().Get("size"))
		items := []int{}
		for n := page * size; n < page*size+size && n <= 10; n++ {
			items = append(items, n)
		}
		writeJSON(w, 200, map[string]any{"items": items, "hasMore": page*size+size < 10})
	})
	return mux
}
`,
    ),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /pages", func(w http.ResponseWriter, r *http.Request) {
		page, _ := strconv.Atoi(r.URL.Query().Get("page"))
		size, _ := strconv.Atoi(r.URL.Query().Get("size"))
		first := (page-1)*size + 1
		items := []int{}
		for n := first; n < first+size && n <= 10; n++ {
			items = append(items, n)
		}
		writeJSON(w, 200, map[string]any{"items": items, "hasMore": first+size-1 < 10})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  at1: {
    starter: file(START),
    solution: file(
      HEAD +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
` +
        hello +
        src`	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Frame-Options", "DENY")
		mux.ServeHTTP(w, r)
	})
}
`,
    ),
    hint: "",
  },
  at2: {
    starter: file(START),
    solution: file(
      HEAD +
        src`var calls = 0

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /ping", func(w http.ResponseWriter, r *http.Request) {
		calls++
		if calls > 3 {
			writeJSON(w, 429, map[string]any{"error": "too many requests"})
			return
		}
		writeJSON(w, 200, map[string]any{"pong": true})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  at3: {
    starter: file(START),
    solution: file(
      HEAD +
        src`func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /menu", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("ETag", ` +
        '`"m1"`' +
        src`)
		if r.Header.Get("If-None-Match") == ` +
        '`"m1"`' +
        src` {
			w.WriteHeader(304)
			return
		}
		writeJSON(w, 200, []string{"tea", "coffee"})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  at4: {
    starter: file(START),
    solution: file(
      HEAD.replace('"net/http"', '"net/http"\n\t"strconv"') +
        src`var seen = map[int]bool{}

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /square/{n}", func(w http.ResponseWriter, r *http.Request) {
		n, _ := strconv.Atoi(r.PathValue("n"))
		cached := seen[n]
		seen[n] = true
		writeJSON(w, 200, map[string]any{"value": n * n, "cached": cached})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  at5: {
    starter: file(START),
    solution: file(
      HEAD +
        src`var warm = false

func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]any{"status": "ok"})
	})
	mux.HandleFunc("GET /ready", func(w http.ResponseWriter, r *http.Request) {
		if !warm {
			writeJSON(w, 503, map[string]any{"ready": false})
			return
		}
		writeJSON(w, 200, map[string]any{"ready": true})
	})
	mux.HandleFunc("POST /warmup", func(w http.ResponseWriter, r *http.Request) {
		warm = true
		writeJSON(w, 200, map[string]any{"ready": true})
	})
	return mux
}
`,
    ),
    hint: "",
  },
  at6: {
    starter: file(START),
    solution: file(
      HEAD +
        src`var visits = 0

func NewHandler() http.Handler {
	mux := http.NewServeMux()
` +
        hello +
        src`	mux.HandleFunc("GET /stats", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]any{"visits": visits})
	})
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/stats" {
			visits++
		}
		mux.ServeHTTP(w, r)
	})
}
`,
    ),
    hint: "",
  },
};
