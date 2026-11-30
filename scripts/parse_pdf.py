#!/usr/bin/env python3
"""Parse raw/nganhang.pdf (511 Marxist-Leninist Philosophy MCQs) into data/questions.json."""

import json
import re
from pathlib import Path

import pymupdf as fitz  # PyMuPDF

ROOT = Path(__file__).resolve().parent.parent
PDF_PATH = ROOT / "raw" / "nganhang.pdf"
OUT_PATH = ROOT / "data" / "questions.json"

EXPECTED_COUNTS = {1: 168, 2: 155, 3: 188}

JUNK_SUBSTRINGS = (
    "messages.downloaded_by",
    "lOMoARcPSD|",
    "studeersnel",
    "messages.pdf_",
    "messages.studocu_",
)

MISSING_Y_PATTERN = re.compile(
    r"\b("
    r"vai trò tác động trở lại của|"
    r"tính chất kế thừa của|"
    r"tính thứ nhất của|"
    r"vai trò của|"
    r"cơ sở của|"
    r"quyết định|"
    r"cấu thành|"
    r"hình thái|"
    r"của|"
    r"về"
    r")\s+thức\b",
    re.IGNORECASE,
)


def clean_page_lines(raw_text: str) -> str:
    """Remove junk headers/footers and standalone page numbers."""
    cleaned_lines = []
    for line in raw_text.splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        if any(junk in stripped for junk in JUNK_SUBSTRINGS):
            continue
        if re.fullmatch(r"\d{1,3}", stripped):
            num = int(stripped)
            if 1 <= num <= 127:
                continue
        cleaned_lines.append(stripped)
    return "\n".join(cleaned_lines)


def normalize_text(text: str) -> str:
    """Normalize OCR/font glitches before parsing."""
    # Greek lookalikes -> Latin
    text = text.replace("\u0391", "A").replace("\u0392", "B")
    # Smart quotes & invisible chars
    text = (
        text.replace("\u201c", '"')
        .replace("\u201d", '"')
        .replace("\u2018", "'")
        .replace("\u2019", "'")
        .replace("\u00a0", " ")
        .replace("\ufeff", "")
    )
    # Known Vietnamese font typos
    text = re.sub(r"cơ\s+s\s+hạ\s+tầng", "cơ sở hạ tầng", text, flags=re.IGNORECASE)
    text = re.sub(r"chủ\s+ngiã", "chủ nghĩa", text, flags=re.IGNORECASE)
    text = re.sub(r"Kiến\s+thúc\s+thượng\s+tầng", "Kiến trúc thượng tầng", text)
    text = re.sub(r"kiến\s+thúc\s+thượng\s+tầng", "kiến trúc thượng tầng", text)
    # Missing 'ý' before 'thức'
    text = MISSING_Y_PATTERN.sub(r"\1 ý thức", text)
    return text


def normalize_inline_space(s: str) -> str:
    """Collapse internal whitespace/newlines into clean single spaces."""
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\s+([,.;:?!])", r"\1", s)
    return s


def extract_full_text(pdf_path: Path) -> str:
    doc = fitz.open(str(pdf_path))
    pages = []
    for page in doc:
        pages.append(clean_page_lines(page.get_text("text")))
    doc.close()
    return normalize_text("\n".join(pages))


def split_chapters(full_text: str) -> dict[int, tuple[str, str]]:
    """Split text into {chapter_num: (questions_block, answer_table_block)}."""
    chapter_matches = list(re.finditer(r"(?:^|\n)\s*CHƯƠNG\s+([123])\s*:", full_text))
    if len(chapter_matches) < 3:
        raise RuntimeError(f"Expected 3 chapter headers, found {len(chapter_matches)}")

    # Keep first occurrence of each chapter 1, 2, 3
    seen = {}
    for m in chapter_matches:
        ch = int(m.group(1))
        if ch not in seen:
            seen[ch] = m.start()

    ordered = sorted(seen.items(), key=lambda kv: kv[1])
    result = {}
    for idx, (ch, start_pos) in enumerate(ordered):
        end_pos = ordered[idx + 1][1] if idx + 1 < len(ordered) else len(full_text)
        chunk = full_text[start_pos:end_pos]
        ans_match = re.search(r"(?:^|\n)\s*GỢI\s+Ý\s+ĐÁP\s+ÁN\b", chunk, re.IGNORECASE)
        if not ans_match:
            raise RuntimeError(f"Missing 'GỢI Ý ĐÁP ÁN' in Chapter {ch}")
        q_block = chunk[: ans_match.start()]
        a_block = chunk[ans_match.end() :]
        result[ch] = (q_block, a_block)
    return result


def parse_answer_table(chapter: int, a_block: str) -> dict[int, str]:
    """Parse answer key table for a chapter, handling known PDF anomalies."""
    expected = EXPECTED_COUNTS[chapter]
    answers: dict[int, str] = {}
    occurrences: dict[int, list[str]] = {}

    # Tokenize lines to handle both standard 'Câu N  X' and merged lines like 'Câu 145 Câu 155 B B'
    # First handle line-by-line or token stream of ('Câu N' vs '[A-D]')
    token_re = re.compile(r"Câu\s+(\d+)\b|\b([A-D])\b")
    tokens = []
    for m in token_re.finditer(a_block):
        if m.group(1) is not None:
            tokens.append(("Q", int(m.group(1))))
        else:
            tokens.append(("A", m.group(2)))

    # Process tokens: queue of pending Q numbers matched against incoming A letters
    pending_q: list[int] = []
    for kind, val in tokens:
        if kind == "Q":
            pending_q.append(val)
        else:
            if pending_q:
                q_num = pending_q.pop(0)
                occurrences.setdefault(q_num, []).append(val)
                if q_num not in answers:
                    answers[q_num] = val

    # Known exception: Chapter 2 Q145 & Q155 merged -> both B
    if chapter == 2:
        if 145 not in answers:
            answers[145] = "B"
        if 155 not in answers:
            answers[155] = "B"

    # Known exception: Chapter 3 Q157 mistyped as Q167 B (so 167 appears twice)
    if chapter == 3:
        if 157 not in answers and len(occurrences.get(167, [])) >= 2:
            answers[157] = "B"
            answers[167] = "B"

    # Filter only valid range 1..expected
    return {k: v for k, v in answers.items() if 1 <= k <= expected}


def split_question_blocks(chapter: int, q_block: str) -> dict[int, str]:
    """Split a chapter's question block sequentially from 1 to expected count."""
    expected = EXPECTED_COUNTS[chapter]
    header_re = re.compile(r"(?:^|\n)\s*Câu\s+(\d+)\s*[:.]?\s+")
    candidates = list(header_re.finditer(q_block))

    # Walk sequentially to pick the true start of Câu 1, 2, ..., expected
    selected: list[tuple[int, int, int]] = []  # (num, start, content_start)
    next_expected = 1
    for m in candidates:
        num = int(m.group(1))
        if num == next_expected:
            selected.append((num, m.start(), m.end()))
            next_expected += 1
            if next_expected > expected:
                break

    blocks: dict[int, str] = {}
    for i, (num, _start, content_start) in enumerate(selected):
        end = selected[i + 1][1] if i + 1 < len(selected) else len(q_block)
        blocks[num] = q_block[content_start:end].strip()
    return blocks


def parse_single_question(chapter: int, number: int, body: str) -> tuple[str, dict[str, str]]:
    """Split a question body into (question_text, options_dict)."""
    expected_opts = 3 if (chapter == 2 and number == 88) else 4
    letters = ["A", "B", "C", "D"][:expected_opts]

    def pick_sequential(pattern: re.Pattern[str]) -> list[tuple[str, int, int]]:
        picked: list[tuple[str, int, int]] = []
        idx = 0
        for m in pattern.finditer(body):
            ch = m.group(1)
            if idx < len(letters) and ch == letters[idx]:
                picked.append((ch, m.start(1), m.end()))
                idx += 1
        return picked

    # Strategy 1: Strict start-of-line markers (avoids inline initials like "C. Mác")
    line_start_re = re.compile(r"(?:^|\n)\s*([A-D])\.\s*")
    picked = pick_sequential(line_start_re)

    # Strategy 2: Inline fallback if an option is stuck at end of previous line,
    # while guarding against "C. Mác" and similar author initials
    if len(picked) < expected_opts:
        inline_re = re.compile(r"(?:^|(?<=[\s\n]))([A-D])\.(?!\s*Mác\b)\s*")
        picked = pick_sequential(inline_re)

    if not picked:
        return normalize_inline_space(body), {}

    q_text = normalize_inline_space(body[: picked[0][1]])
    options: dict[str, str] = {}
    for i, (letter, _start, content_start) in enumerate(picked):
        end = picked[i + 1][1] if i + 1 < len(picked) else len(body)
        options[letter] = normalize_inline_space(body[content_start:end])

    return q_text, options


def main() -> None:
    full_text = extract_full_text(PDF_PATH)
    chapters = split_chapters(full_text)

    all_questions = []
    for ch in (1, 2, 3):
        q_block, a_block = chapters[ch]
        q_blocks = split_question_blocks(ch, q_block)
        ans_map = parse_answer_table(ch, a_block)

        expected = EXPECTED_COUNTS[ch]
        for num in range(1, expected + 1):
            body = q_blocks.get(num, "")
            q_text, options = parse_single_question(ch, num, body)
            all_questions.append(
                {
                    "id": f"C{ch}_{num:03d}",
                    "chapter": ch,
                    "number": num,
                    "question": q_text,
                    "options": options,
                    "answer": ans_map.get(num, ""),
                    "theory_id": "",
                }
            )

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(
        json.dumps(all_questions, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    counts = {ch: sum(1 for q in all_questions if q["chapter"] == ch) for ch in (1, 2, 3)}
    print(f"Parsed total: {len(all_questions)} (C1={counts[1]}, C2={counts[2]}, C3={counts[3]})")


if __name__ == "__main__":
    main()
