"""Split the public answer from intake even when a delimiter straddles stream chunks."""
import json
import re
from pathlib import Path

from app.schemas.intake import IntakeSchema

SYSTEM_PROMPT = Path(__file__).with_name("prompt.txt").read_text(encoding="utf-8")
DELIMITER = "<<<INTAKE>>>"


class ReplySplitter:
    def __init__(self):
        self.pending = ""
        self.intake = ""
        self.found = False

    def feed(self, chunk: str) -> str:
        if self.found:
            self.intake += chunk
            return ""
        self.pending += chunk
        if DELIMITER in self.pending:
            visible, self.intake = self.pending.split(DELIMITER, 1)
            self.pending = ""
            self.found = True
            return visible
        # Keep only a suffix that could be the beginning of the delimiter.
        keep = 0
        for size in range(1, len(DELIMITER)):
            if self.pending.endswith(DELIMITER[:size]):
                keep = size
        visible = self.pending[:-keep] if keep else self.pending
        self.pending = self.pending[-keep:] if keep else ""
        return visible

    def finish(self) -> str:
        # A partial delimiter at EOF must never be shown to a citizen.
        result = self.pending if not DELIMITER.startswith(self.pending) else ""
        self.pending = ""
        return result


def parse_intake(raw: str, language: str) -> IntakeSchema:
    text = raw.strip()
    if DELIMITER in text:
        text = text.split(DELIMITER, 1)[1].strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[1].rsplit("```", 1)[0].strip()
    value = IntakeSchema.model_validate(json.loads(text))
    # The requested locale, not the model's guess, drives directory handoff.
    return value.model_copy(update={"language": language, "facts_missing": value.facts_missing[:2]})


class ReplyLimit:
    """Bound visible output without changing the hidden intake stream or cutting a streamed word in half."""
    def __init__(self, words=180):
        self.words = words
        self.buffer = ""
        self.emitted = 0
        self.closed = False

    def feed(self, text: str, final=False) -> str:
        if self.closed:
            return ""
        self.buffer += text
        # Buffer the incomplete final word until more text (or EOF) arrives.
        matches = list(re.finditer(r"\S+\s+|\S+$", self.buffer))
        ready = len(matches) if final or self.buffer[-1:].isspace() else max(0, len(matches) - 1)
        count = min(ready, self.words - self.emitted)
        end = matches[count - 1].end() if count else 0
        visible, self.buffer = self.buffer[:end], self.buffer[end:]
        self.emitted += count
        if self.emitted >= self.words:
            self.buffer, self.closed = "", True
        return visible
