"""Split the public answer from intake even when a delimiter straddles stream chunks."""
import json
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
    return value.model_copy(update={"language": language})
