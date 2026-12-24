"""Works out the right answer of every call in the workbook by running its solution.

Reads [{"slug", "code", "calls": [[call, close]]}] on stdin and writes {"slug": {call: answer}}.
A solution that fails, answers something that can't be written down, or answers differently the
second time stops the run with its name."""
import ast, contextlib, io, json, math, sys


def plain(value):
    """The value as Python would write it, with arrays as lists and numpy numbers as numbers."""
    if hasattr(value, "tolist"):
        value = value.tolist()
    if isinstance(value, dict):
        return {plain(k): plain(v) for k, v in value.items()}
    if isinstance(value, (list, tuple, set, frozenset)):
        return type(value)(plain(v) for v in value)
    return value


def rounded(value):
    if isinstance(value, bool) or value is None:
        return value
    if isinstance(value, float):
        return round(value, 6)
    if isinstance(value, dict):
        return {k: rounded(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return type(value)(rounded(v) for v in value)
    return value


def finite(value):
    if isinstance(value, float):
        return math.isfinite(value)
    if isinstance(value, dict):
        return all(finite(v) for v in value.values())
    if isinstance(value, (list, tuple, set, frozenset)):
        return all(finite(v) for v in value)
    return True


def numbers(value):
    """True when expect_close can compare it: a number, or lists of numbers all the way down."""
    if isinstance(value, bool):
        return False
    if isinstance(value, (list, tuple)):
        return len(value) > 0 and all(numbers(v) for v in value)
    return isinstance(value, (int, float))


out, bad = {}, []
for item in json.load(sys.stdin):
    slug, answers = item["slug"], {}
    try:
        for call, close in item["calls"]:
            seen = []
            for _ in range(2):
                space = {"__name__": "main"}
                with contextlib.redirect_stdout(io.StringIO()):
                    exec(item["code"], space)
                    seen.append(plain(eval(call, space)))
            if seen[0] != seen[1]:
                raise ValueError(f"{call} answers {seen[0]!r}, then {seen[1]!r}")
            answer = rounded(seen[0]) if close else seen[0]
            if answer is None:
                raise ValueError(f"{call} answers None, which the starter answers too")
            if not finite(answer):
                raise ValueError(f"{call} answers {answer!r}")
            if close and not numbers(answer):
                raise ValueError(f"{call} is marked ~ but answers {answer!r}")
            text = repr(answer)
            if ast.literal_eval(text) != answer:
                raise ValueError(f"{call} answers {text}, which can't be written down")
            if not close and isinstance(answer, float) and answer != round(answer, 9):
                raise ValueError(f"{call} answers {text}: mark it ~")
            answers[call] = text
        values = set(answers.values())
        if len(values) < 2:
            raise ValueError(f"every call answers {values.pop()}: one line would pass")
        out[slug] = answers
    except Exception as error:
        bad.append(f"{slug}: {type(error).__name__}: {error}")
print(json.dumps(out))
if bad:
    print("\n".join(bad), file=sys.stderr)
    sys.exit(1)
