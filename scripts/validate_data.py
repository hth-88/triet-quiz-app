#!/usr/bin/env python3
"""Validate data/questions.json (and theory_id against data/theory_cards.json if present)."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QUESTIONS_PATH = ROOT / "data" / "questions.json"
THEORY_PATH = ROOT / "data" / "theory_cards.json"
EXPLANATIONS_PATH = ROOT / "data" / "explanations.json"

EXPECTED_COUNTS = {1: 160, 2: 151, 3: 173}


def main() -> int:
    if not QUESTIONS_PATH.exists():
        print("FAIL: data/questions.json not found.")
        return 1

    questions = json.loads(QUESTIONS_PATH.read_text(encoding="utf-8"))
    errors: list[str] = []

    counts = {1: 0, 2: 0, 3: 0}
    seen_ids: set[str] = set()
    chapter_nums: dict[int, list[int]] = {1: [], 2: [], 3: []}

    theory_ids: set[str] | None = None
    if THEORY_PATH.exists():
        cards = json.loads(THEORY_PATH.read_text(encoding="utf-8"))
        theory_ids = {c["id"] for c in cards}

    for q in questions:
        qid = q.get("id", "<missing>")
        ch = q.get("chapter")
        num = q.get("number")
        text = q.get("question", "")
        opts = q.get("options", {})
        ans = q.get("answer", "")
        tid = q.get("theory_id", "")

        if qid in seen_ids:
            errors.append(f"{qid}: duplicate id")
        seen_ids.add(qid)

        if ch in counts:
            counts[ch] += 1
            chapter_nums[ch].append(num)
        else:
            errors.append(f"{qid}: invalid chapter {ch}")

        if not isinstance(text, str) or len(text.strip()) <= 10:
            errors.append(f"{qid}: question too short ({len(text.strip())} chars)")

        expected_opt_count = 3 if qid == "C2_088" else 4
        if len(opts) != expected_opt_count:
            errors.append(f"{qid}: expected {expected_opt_count} options, got {len(opts)} ({list(opts.keys())})")
        else:
            for k, v in opts.items():
                if not isinstance(v, str) or not v.strip():
                    errors.append(f"{qid}: empty option {k}")

        if ans not in opts:
            errors.append(f"{qid}: answer '{ans}' not in options {list(opts.keys())}")

        bank_ans = q.get("bank_answer")
        if bank_ans is not None:
            if bank_ans not in opts:
                errors.append(f"{qid}: bank_answer '{bank_ans}' not in options {list(opts.keys())}")
            elif bank_ans == ans:
                errors.append(f"{qid}: bank_answer '{bank_ans}' equals answer '{ans}'")

        raw_blob = text + " " + " ".join(opts.values())
        for bad in ("studeersnel", "lOMoARcPSD", "messages.", "\u0391", "\u0392"):
            if bad in raw_blob:
                errors.append(f"{qid}: contains leftover junk/OCR char '{bad}'")

        if theory_ids is not None:
            if not tid or tid not in theory_ids:
                errors.append(f"{qid}: invalid or missing theory_id '{tid}'")

    by_id = {q.get("id"): q for q in questions}
    for qid, expected_ans in (("C2_145", "B"), ("C2_155", "B"), ("C3_157", "B"), ("C3_167", "B")):
        if qid in by_id and by_id[qid].get("answer") != expected_ans:
            errors.append(f"{qid}: expected answer '{expected_ans}', got '{by_id[qid].get('answer')}'")

    for ch, exp in EXPECTED_COUNTS.items():
        if counts[ch] != exp:
            errors.append(f"Chapter {ch}: expected {exp} questions, got {counts[ch]}")
        nums = chapter_nums[ch]
        if nums != sorted(nums) or len(nums) != len(set(nums)):
            errors.append(f"Chapter {ch}: question numbers are not strictly increasing")

    total = len(questions)
    print(f"Stats: Total={total} | C1={counts[1]}/{EXPECTED_COUNTS[1]} | C2={counts[2]}/{EXPECTED_COUNTS[2]} | C3={counts[3]}/{EXPECTED_COUNTS[3]}")
    if theory_ids is not None:
        tagged = sum(1 for q in questions if q.get("theory_id") in theory_ids)
        print(f"Theory tags: {tagged}/{total} valid (cards={len(theory_ids)})")

    if EXPLANATIONS_PATH.exists():
        exps = json.loads(EXPLANATIONS_PATH.read_text(encoding="utf-8"))
        exp_valid = 0
        exp_warns = 0
        for qid in seen_ids:
            entry = exps.get(qid)
            if not isinstance(entry, dict):
                errors.append(f"explanations.json: missing {qid}")
                continue
            for field in ("hint", "why", "wrong_why", "tip"):
                if not isinstance(entry.get(field), str) or not entry[field].strip():
                    errors.append(f"explanations.json: {qid} empty '{field}'")
            if not isinstance(entry.get("warn", ""), str):
                errors.append(f"explanations.json: {qid} invalid 'warn'")
            else:
                if entry.get("warn", "").strip():
                    exp_warns += 1
            exp_valid += 1
        extra_ids = sorted(set(exps.keys()) - seen_ids)
        if extra_ids:
            errors.append(f"explanations.json: unexpected extra IDs {extra_ids[:5]}")
        print(f"Explanations: {exp_valid}/{total} valid | Warnings flagged: {exp_warns}")

    if errors:
        print(f"FAIL: {len(errors)} error(s) found (showing up to 15):")
        for err in errors[:15]:
            print(f"  - {err}")
        return 1

    print(f"PASS: {total}/484 questions validated cleanly!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
