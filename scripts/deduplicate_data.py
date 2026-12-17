#!/usr/bin/env python3
"""Remove 100% duplicate questions from data/questions.json and data/explanations.json."""

import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QUESTIONS_PATH = ROOT / "data" / "questions.json"
EXPLANATIONS_PATH = ROOT / "data" / "explanations.json"


def norm(text: str) -> str:
    s = unicodedata.normalize("NFC", str(text or "")).lower()
    s = re.sub(r"[^\w\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def signature(q: dict) -> str:
    opts = "|".join(sorted(norm(v) for v in (q.get("options") or {}).values()))
    return f"{norm(q.get('question', ''))}||{opts}"


def main() -> int:
    questions = json.loads(QUESTIONS_PATH.read_text(encoding="utf-8"))
    explanations = json.loads(EXPLANATIONS_PATH.read_text(encoding="utf-8"))

    seen: dict[str, str] = {}
    kept_questions: list[dict] = []
    removed_ids: list[str] = []

    for q in questions:
        sig = signature(q)
        if sig in seen:
            removed_ids.append(q["id"])
        else:
            seen[sig] = q["id"]
            kept_questions.append(q)

    kept_ids = {q["id"] for q in kept_questions}
    kept_explanations = {qid: exp for qid, exp in explanations.items() if qid in kept_ids}

    QUESTIONS_PATH.write_text(
        json.dumps(kept_questions, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    EXPLANATIONS_PATH.write_text(
        json.dumps(kept_explanations, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    counts = {1: 0, 2: 0, 3: 0}
    for q in kept_questions:
        counts[q["chapter"]] += 1

    print(f"Removed {len(removed_ids)} duplicate questions: {', '.join(removed_ids)}")
    print(f"Remaining: {len(kept_questions)} (C1={counts[1]}, C2={counts[2]}, C3={counts[3]})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
