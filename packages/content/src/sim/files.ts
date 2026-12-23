/**
 * Files many rounds share. `llm.py` holds the practice model: a stand-in for a language model
 * that answers from a script, bad answers included. The same code therefore gets the same marks
 * every time, with no key and no cost. A live model has the same `decide` method.
 */
export const LLM_PY = `
"""The practice model.

A real model answers differently each time, which would make testing unfair. This one follows a
script, so the same agent always gets the same replies. A live model has the same method, decide(),
so your agent works with either.
"""
from dataclasses import dataclass, field


@dataclass
class Reply:
    """What the model said: either an answer in words, or a tool it wants to use."""

    text: str = ""
    tool: str | None = None
    args: dict = field(default_factory=dict)

    @property
    def is_final(self) -> bool:
        return self.tool is None


class PracticeModel:
    """Gives the replies of a script, one per call. The last one repeats for ever."""

    def __init__(self, script):
        self.script = list(script)
        self.calls = 0
        self.seen = []  # the history it was shown at each call

    def decide(self, history, tools):
        self.calls += 1
        self.seen.append([dict(message) for message in history])
        step = self.script[min(self.calls - 1, len(self.script) - 1)]
        return step(history) if callable(step) else step


def say(text):
    return Reply(text=text)


def use(tool, **args):
    return Reply(tool=tool, args=args)
`;
