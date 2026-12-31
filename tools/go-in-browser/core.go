package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"go/parser"
	"go/token"
	"io"
	"maps"
	"net/http"
	"net/http/httptest"
	"regexp"
	"slices"
	"sort"
	"strings"
	"time"

	"github.com/traefik/yaegi/interp"
	"witness/gorun/std"
)

type request struct {
	Method     string            `json:"method"`
	Path       string            `json:"path"`
	Headers    map[string]string `json:"headers"`
	JSON       json.RawMessage   `json:"json"`
	Text       *string           `json:"text"`
	HeadersOut []string          `json:"headers_out"`
	Save       *struct {
		Name string `json:"name"`
		From string `json:"from"`
	} `json:"save"`
}

type job struct {
	Files    map[string]string `json:"files"`
	Requests []json.RawMessage `json:"requests"`
	Stdin    string            `json:"stdin"`
}

type result struct {
	Problem string           `json:"problem"`
	Printed string           `json:"printed"`
	Answers []map[string]any `json:"answers"`
}

// run interprets the student's files, then either calls main with what is typed at the program, or
// hands each request to the handler that NewHandler returns.
func run(input string) (out result) {
	var work job
	if err := json.Unmarshal([]byte(input), &work); err != nil {
		return result{Problem: err.Error()}
	}
	printed := &bytes.Buffer{}
	defer func() {
		if failure := recover(); failure != nil {
			out.Problem = fmt.Sprintf("panic: %v", failure)
		}
		out.Printed = printed.String()
	}()
	engine := interp.New(interp.Options{Stdin: strings.NewReader(work.Stdin), Stdout: printed, Stderr: printed})
	if err := engine.Use(std.Symbols); err != nil {
		return result{Problem: err.Error()}
	}
	var names []string
	for name := range work.Files {
		if strings.HasSuffix(name, ".go") {
			names = append(names, name)
		}
	}
	sort.Strings(names)
	source, place, err := merge(names, work.Files)
	if err != nil {
		return result{Problem: err.Error()}
	}
	serving := len(work.Requests) > 0
	if _, err := engine.Eval(source); err != nil {
		return result{Problem: place(err.Error())}
	}
	if !serving {
		return result{}
	}
	made, err := engine.Eval("main.NewHandler()")
	if err != nil {
		return result{Problem: err.Error()}
	}
	handler, ok := made.Interface().(http.Handler)
	if !ok {
		return result{Problem: "NewHandler must return an http.Handler."}
	}
	saved := map[string]string{}
	for _, raw := range work.Requests {
		text := string(raw)
		for name, value := range saved {
			text = strings.ReplaceAll(text, "{{"+name+"}}", value)
		}
		var ask request
		if err := json.Unmarshal([]byte(text), &ask); err != nil {
			out.Answers = append(out.Answers, map[string]any{"ok": false, "error": "bad request"})
			continue
		}
		answer := serve(handler, ask)
		if ask.Save != nil {
			saved[ask.Save.Name] = pick(answer["value"], ask.Save.From)
		}
		out.Answers = append(out.Answers, answer)
	}
	return out
}

// merge makes one file of a package's files, since the interpreter reads them one after another and
// Go lets them use each other in any order. place turns a line of it back into the student's.
func merge(names []string, files map[string]string) (string, func(string) string, error) {
	type part struct {
		name  string
		first int // the line in the merged file where the student's line 1 would be
	}
	var parts []part
	imports, body := map[string]bool{}, &strings.Builder{}
	for _, name := range names {
		text := files[name]
		set := token.NewFileSet()
		parsed, err := parser.ParseFile(set, name, text, parser.ImportsOnly)
		if err != nil {
			return "", nil, err
		}
		end := set.Position(parsed.Name.End()).Offset
		for _, declared := range parsed.Imports {
			line := declared.Path.Value
			if declared.Name != nil {
				line = declared.Name.Name + " " + line
			}
			imports[line] = true
		}
		for _, declared := range parsed.Decls {
			end = max(end, set.Position(declared.End()).Offset)
		}
		parts = append(parts, part{name, strings.Count(body.String(), "\n") - strings.Count(text[:end], "\n")})
		body.WriteString(text[end:] + "\n")
	}
	head := &strings.Builder{}
	head.WriteString("package main\n")
	for _, line := range slices.Sorted(maps.Keys(imports)) {
		head.WriteString("import " + line + "\n")
	}
	above := strings.Count(head.String(), "\n")
	place := func(text string) string {
		return position.ReplaceAllStringFunc(text, func(found string) string {
			var line, column int
			fmt.Sscanf(found, "_.go:%d:%d:", &line, &column)
			if line == 0 {
				fmt.Sscanf(found, "%d:%d:", &line, &column)
			}
			here := parts[0]
			for _, one := range parts {
				if line-above > one.first {
					here = one
				}
			}
			return fmt.Sprintf("%s, line %d:", here.name, line-above-here.first)
		})
	}
	return head.String() + body.String(), place, nil
}

var position = regexp.MustCompile(`(?m)^(?:_\.go:)?\d+:\d+:`)

func pick(value any, path string) string {
	for _, part := range strings.Split(path, ".") {
		object, ok := value.(map[string]any)
		if !ok {
			return ""
		}
		value = object[part]
	}
	if text, ok := value.(string); ok {
		quoted, _ := json.Marshal(text)
		return string(quoted[1 : len(quoted)-1])
	}
	return fmt.Sprint(value)
}

func serve(handler http.Handler, ask request) (answer map[string]any) {
	defer func() {
		if failure := recover(); failure != nil {
			answer = map[string]any{"ok": false, "error": fmt.Sprintf("panic: %v", failure)}
		}
	}()
	if ask.Method == "" {
		ask.Method = "GET"
	}
	var body io.Reader
	if len(ask.JSON) > 0 {
		body = bytes.NewReader(ask.JSON)
	} else if ask.Text != nil {
		body = strings.NewReader(*ask.Text)
	}
	sent := httptest.NewRequest(ask.Method, ask.Path, body)
	if len(ask.JSON) > 0 {
		sent.Header.Set("Content-Type", "application/json")
	}
	for name, value := range ask.Headers {
		sent.Header.Set(name, value)
	}
	recorder := httptest.NewRecorder()
	done := make(chan any, 1)
	go func() {
		defer func() { done <- recover() }()
		handler.ServeHTTP(recorder, sent)
	}()
	select {
	case failure := <-done:
		if failure != nil {
			return map[string]any{"ok": false, "error": fmt.Sprintf("panic: %v", failure)}
		}
	case <-time.After(5 * time.Second):
		return map[string]any{"ok": false, "error": "The server took too long to answer."}
	}
	got := recorder.Result()
	raw, _ := io.ReadAll(got.Body)
	var parsed any = string(raw)
	if strings.Contains(got.Header.Get("Content-Type"), "json") && len(raw) > 0 {
		var value any
		if json.Unmarshal(raw, &value) == nil {
			parsed = value
		}
	}
	value := map[string]any{"status": got.StatusCode, "body": parsed}
	if len(ask.HeadersOut) > 0 {
		headers := map[string]any{}
		for _, name := range ask.HeadersOut {
			headers[strings.ToLower(name)] = nil
			if values := got.Header.Values(name); len(values) > 0 {
				headers[strings.ToLower(name)] = values[0]
			}
		}
		value["headers"] = headers
	}
	return map[string]any{"ok": true, "value": value}
}
