/**
 * Python's recorder: runs a program with a trace function and writes down every line, in the same
 * shape as this package's own engine. The content build runs it with CPython, and the browser with
 * Pyodide. `record(code, typed, call, limit)` returns {"steps", "out", "error", "cut"}.
 */
export const PYTHON_TRACER = String.raw`
import ast, builtins, collections, heapq, io, sys

_MANY = 40


def _shown(value, seen, depth=0):
    if value is None or isinstance(value, bool):
        return value
    if isinstance(value, int):
        return value if abs(value) < 2 ** 53 else {"k": "word", "w": str(value)}
    if isinstance(value, float):
        if value != value or value in (float("inf"), float("-inf")):
            return {"k": "word", "w": str(value)}
        return float("%.10g" % value)
    if isinstance(value, str):
        return value if len(value) <= 120 else value[:119] + "…"
    if id(value) in seen or depth > 6:
        return {"k": "ref", "id": seen.get(id(value), 0)}
    if isinstance(value, (list, tuple, set, frozenset, collections.deque)):
        number = _ids.setdefault(id(value), len(_ids) + 1)
        _alive.append(value)
        seen[id(value)] = number
        kind = "tuple" if isinstance(value, tuple) else "set" if isinstance(value, (set, frozenset)) else "queue" if isinstance(value, collections.deque) else "array"
        items = list(value)
        if kind == "set":
            try:
                items = sorted(items)
            except TypeError:
                pass
        out = {"k": kind, "v": [_shown(x, seen, depth + 1) for x in items[:_MANY]], "id": number}
        if len(items) > _MANY:
            out["more"] = len(items) - _MANY
        if hasattr(value, "_fields"):
            return {"k": "obj", "c": type(value).__name__, "f": [[k, _shown(getattr(value, k), seen, depth + 1)] for k in value._fields], "id": number}
        return out
    if isinstance(value, dict):
        number = _ids.setdefault(id(value), len(_ids) + 1)
        _alive.append(value)
        seen[id(value)] = number
        items = list(value.items())
        out = {"k": "map", "e": [[_shown(k, seen, depth + 1), _shown(v, seen, depth + 1)] for k, v in items[:_MANY]], "id": number}
        if len(items) > _MANY:
            out["more"] = len(items) - _MANY
        return out
    if type(value).__name__ == "ndarray" or (type(value).__name__ == "Series" and hasattr(value, "tolist")):
        number = _ids.setdefault(id(value), len(_ids) + 1)
        _alive.append(value)
        seen[id(value)] = number
        size = int(getattr(value, "size", 0))
        if getattr(value, "ndim", 1) > 2 or size > 400:
            return {"k": "word", "w": "%s %s" % (type(value).__name__, tuple(value.shape))}
        out = _shown(value.tolist(), seen, depth)
        out["id"] = number
        return out
    if type(value).__name__ == "DataFrame" and hasattr(value, "columns"):
        head = value.head(8)
        rows = [[_shown(x, {}, 5) for x in row] for row in head.values.tolist()]
        out = {"k": "table", "cols": [str(c) for c in value.columns][:10], "rows": [r[:10] for r in rows]}
        if len(value) > 8:
            out["more"] = len(value) - 8
        return out
    if hasattr(value, "item") and hasattr(value, "dtype"):
        try:
            return _shown(value.item(), seen, depth)
        except Exception:
            pass
    kind = type(value)
    if kind.__module__ in ("__main__", "main") and not isinstance(value, type):
        number = _ids.setdefault(id(value), len(_ids) + 1)
        _alive.append(value)
        seen[id(value)] = number
        if isinstance(value, BaseException):
            return {"k": "word", "w": "%s(%s)" % (kind.__name__, value)}
        fields = list(getattr(value, "__dict__", {}).items())
        for name in getattr(kind, "__slots__", ()) or ():
            if hasattr(value, name):
                fields.append((name, getattr(value, name)))
        if hasattr(value, "name") and hasattr(value, "value") and "Enum" in [b.__name__ for b in kind.__mro__]:
            return {"k": "word", "w": str(value)}
        return {"k": "obj", "c": kind.__name__, "f": [[k, _shown(v, seen, depth + 1)] for k, v in fields[:12]], "id": number}
    if callable(value):
        return {"k": "word", "w": getattr(value, "__name__", "function") + "()"}
    text = repr(value)
    return {"k": "word", "w": text if len(text) < 60 else text[:59] + "…"}


_ids, _alive = {}, []


def _brief(v):
    s = repr(v)
    return s if len(s) <= 40 else s[:39] + "…"


def record(code, typed="", call=None, limit=1500, given=""):
    """Runs main.py's code line by line. "given" runs before it and "call" after it, not recorded themselves."""
    _ids.clear()
    _alive.clear()
    steps, state = [], {"cut": False}
    out = io.StringIO()
    tree = ast.parse(code)
    heads = {}
    for node in ast.walk(tree):
        if isinstance(node, (ast.If, ast.While)):
            heads[node.lineno] = (type(node).__name__, node.body[0].lineno, node)
        elif isinstance(node, ast.For):
            heads[node.lineno] = ("For", node.body[0].lineno, node)
    skip = set()
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.ClassDef, ast.Import, ast.ImportFrom)):
            skip.add(node.lineno)
            for d in getattr(node, "decorator_list", []):
                skip.add(d.lineno)
    space = {"__name__": "__main__"}
    names, hidden = [], set()
    pending = {}
    stack = []

    def variables(frame):
        seen, vars_ = {}, []
        local = frame.f_locals
        for k, v in list(local.items()):
            if k.startswith("__") or k in hidden or k.startswith("."):
                continue
            if frame.f_globals is local and (isinstance(v, type(sys)) or isinstance(v, type) or (callable(v) and getattr(v, "__module__", "") in ("__main__", None, "builtins", "collections", "heapq", "functools", "math", "itertools", "bisect", "typing", "dataclasses"))):
                continue
            if isinstance(v, type(sys)):
                continue
            vars_.append([k, _shown(v, seen)])
        return vars_

    def push(line, vars_, note, test=None):
        if len(steps) >= limit:
            state["cut"] = True
            return
        step = {"l": line, "v": vars_, "o": len(out.getvalue()), "n": note, "s": list(stack)}
        if test is not None:
            step["t"] = test
        steps.append(step)

    def settle(frame, now):
        """The line that ran last in this frame is over: write it down with what it left behind."""
        kept = pending.pop(id(frame), None)
        if kept is None:
            return
        line = kept
        head = heads.get(line)
        note, test = "", None
        if head:
            test = now is not None and (now == head[1] or (head[1] == line and now != line))
            if head[0] == "For" and not test:
                note = "Nothing is left, so the loop ends."
        if line in skip and frame.f_code.co_name == "<module>":
            return
        push(line, variables(frame), note, test)

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != "main.py":
            return None
        name = frame.f_code.co_name
        if name in ("<listcomp>", "<setcomp>", "<dictcomp>", "<genexpr>", "<lambda>") or frame.f_code.co_filename != "main.py":
            return None
        if name != "<module>" and not frame.f_code.co_flags & 1:
            return None  # a class's own body
        if event == "call":
            if name != "<module>":
                caller = frame.f_back
                if caller is not None and id(caller) in pending and caller.f_code.co_filename == "main.py":
                    line = pending[id(caller)]
                    if line is not None and not (line in skip and caller.f_code.co_name == "<module>"):
                        count = frame.f_code.co_argcount
                        given = [(k, frame.f_locals.get(k)) for k in frame.f_code.co_varnames[:count] if k != "self"]
                        push(line, variables(caller), "This line calls %s(%s)." % (name, ", ".join(_brief(v) for _, v in given)))
                count = frame.f_code.co_argcount
                given = [(k, frame.f_locals.get(k)) for k in frame.f_code.co_varnames[:count]]
                plain = [(k, v) for k, v in given if k != "self"]
                shown = "%s(%s)" % (name, ", ".join(_brief(v) for _, v in plain))
                stack.append(shown)
                push(frame.f_lineno, variables(frame), "%s starts with %s." % (name, ", ".join("%s = %s" % (k, _brief(v)) for k, v in plain)) if plain else "%s starts." % name)
            else:
                stack.append("main")
            return tracer
        if event == "line":
            settle(frame, frame.f_lineno)
            pending[id(frame)] = frame.f_lineno
        elif event == "return":
            line = pending.pop(id(frame), None)
            if name == "<module>":
                if line is not None and line not in skip:
                    head = heads.get(line)
                    push(line, variables(frame), "Nothing is left, so the loop ends." if head and head[0] == "For" else "", False if head else None)
            elif line is not None:
                if state.get("error") is not frame:
                    push(line, variables(frame), "%s returns %s." % (name, _brief(arg)) if arg is not None or _returns(line) else "%s ends here." % name)
            if stack:
                stack.pop()
        elif event == "exception":
            pass
        return tracer

    returning = {n.lineno for n in ast.walk(tree) if isinstance(n, ast.Return)}

    def _returns(line):
        return line in returning

    keep = sys.stdin, sys.stdout, builtins.input
    sys.stdin, sys.stdout = io.StringIO(typed), out

    def _input(prompt=""):
        out.write(str(prompt))
        line = sys.stdin.readline()
        if not line:
            raise EOFError("EOF when reading a line")
        return line.rstrip("\n")

    builtins.input = _input
    error = None
    depth = sys.getrecursionlimit()
    sys.setrecursionlimit(600)
    try:
        if given:
            exec(compile(given, "given.py", "exec"), space)
            hidden.update(space)
        compiled = compile(tree, "main.py", "exec")
        if call:
            exec(compiled, space)
            hidden.update(space)
            sys.settrace(tracer)
            exec(compile(call, "call.py", "exec"), space)
        else:
            sys.settrace(tracer)
            exec(compiled, space)
    except SystemExit:
        pass
    except BaseException as caught:
        sys.settrace(None)
        line = 0
        tb = caught.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == "main.py":
                line = tb.tb_lineno
            tb = tb.tb_next
        if isinstance(caught, SyntaxError):
            line = caught.lineno or 1
        error = {"kind": "syntax" if isinstance(caught, SyntaxError) else "runtime", "message": "%s: %s" % (type(caught).__name__, getattr(caught, "msg", None) or caught), "line": line}
    finally:
        sys.settrace(None)
        sys.setrecursionlimit(depth)
        sys.stdin, sys.stdout, builtins.input = keep
    done = {"steps": steps, "out": out.getvalue(), "error": error, "cut": state["cut"]}
    if call:
        done["answer"] = space.get("_answer")
    return done
`;
