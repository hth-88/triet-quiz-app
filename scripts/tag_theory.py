#!/usr/bin/env python3
"""Auto-tag each question in data/questions.json with the best matching theory_id from data/theory_cards.json."""

import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QUESTIONS_PATH = ROOT / "data" / "questions.json"
THEORY_PATH = ROOT / "data" / "theory_cards.json"

CHAPTER_FALLBACK = {
    1: "c1_01",
    2: "c2_01",
    3: "c3_01",
}


def score_card(text_lower: str, card: dict) -> int:
    score = 0
    for term in card.get("match_terms", []):
        t = term.lower().strip()
        if t and t in text_lower:
            # Longer, more specific phrases get higher weight
            score += max(2, len(t.split()) * 2)
    return score


def main() -> None:
    questions = json.loads(QUESTIONS_PATH.read_text(encoding="utf-8"))
    cards = json.loads(THEORY_PATH.read_text(encoding="utf-8"))

    cards_by_chapter: dict[int, list[dict]] = {1: [], 2: [], 3: []}
    for c in cards:
        cards_by_chapter[c["chapter"]].append(c)

    fallback_count = 0
    dist: Counter[str] = Counter()

    for q in questions:
        ch = q["chapter"]
        ans_key = q.get("answer", "")
        ans_text = q.get("options", {}).get(ans_key, "")
        # Match against question + correct answer (weighted)
        haystack = f"{q.get('question', '')} {ans_text}".lower()

        best_id = CHAPTER_FALLBACK[ch]
        best_score = 0
        for card in cards_by_chapter[ch]:
            sc = score_card(haystack, card)
            if sc > best_score:
                best_score = sc
                best_id = card["id"]

        if best_score == 0:
            # Secondary pass: include all options to catch context if answer is "Cả A, B, C"
            all_opts = " ".join(q.get("options", {}).values()).lower()
            full_haystack = f"{q.get('question', '')} {all_opts}".lower()
            for card in cards_by_chapter[ch]:
                sc = score_card(full_haystack, card)
                if sc > best_score:
                    best_score = sc
                    best_id = card["id"]

        if best_score == 0:
            fallback_count += 1

        q["theory_id"] = best_id
        dist[best_id] += 1

    QUESTIONS_PATH.write_text(
        json.dumps(questions, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    print(f"Tagged {len(questions)} questions across {len(cards)} theory cards.")
    print(f"Fallback (score=0): {fallback_count}/{len(questions)}")
    for ch in (1, 2, 3):
        ch_cards = [c["id"] for c in cards_by_chapter[ch]]
        summary = ", ".join(f"{cid}:{dist[cid]}" for cid in ch_cards)
        print(f"  C{ch}: {summary}")


if __name__ == "__main__":
    main()
