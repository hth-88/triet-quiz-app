#!/usr/bin/env python3
"""Populate concise distractor explanations (`wrong_why`) for all questions in data/explanations.json."""

import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QUESTIONS_PATH = ROOT / "data" / "questions.json"
EXPLANATIONS_PATH = ROOT / "data" / "explanations.json"
THEORY_PATH = ROOT / "data" / "theory_cards.json"

ALL_OF_RE = re.compile(
    r"^(cả\s+[a-d,\s&và]+|tất cả(\s+các)?\s+(đáp án|phương án|ý)(\s+trên)?(\s+đều)?\s+(đúng|sai)|cả\s+hai|a\s+và\s+b|b\s+và\s+c|a\s+và\s+c|không có (đáp án|phương án) đúng)\.?$",
    re.I,
)
NONE_WRONG_RE = re.compile(r"tất cả(\s+các)?\s+(đáp án|phương án)(\s+trên)?\s+đều\s+sai|không có (đáp án|phương án) đúng", re.I)
NEGATIVE_Q_RE = re.compile(r"(chọn\s+(đáp án|phương án|câu)\s+sai|không\s+(thuộc|phải|đúng|bao gồm|nằm trong|có)|ngoại trừ|sai\s+lầm)", re.I)


def norm(s: str) -> str:
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", str(s or "")).strip())


def short_opt(text: str, limit: int = 58) -> str:
    t = norm(text).rstrip(".")
    if len(t) <= limit:
        return t
    return t[: limit - 1].rsplit(" ", 1)[0] + "…"


def fmt_keys(keys: list[str]) -> str:
    if not keys:
        return ""
    if len(keys) == 1:
        return keys[0]
    return ", ".join(keys[:-1]) + " và " + keys[-1]


def classify_distractor_reason(q_text: str, ans_text: str, wrong_opts: list[tuple[str, str]], card: dict | None, warn: str) -> str:
    q_low = q_text.lower()
    ans_low = ans_text.lower()
    wrong_keys = [k for k, _ in wrong_opts]
    non_meta_wrongs = [(k, v) for k, v in wrong_opts if not ALL_OF_RE.match(norm(v))]
    meta_wrongs = [(k, v) for k, v in wrong_opts if ALL_OF_RE.match(norm(v))]

    # 1. Negative question ("Chọn phương án SAI", "KHÔNG phải...")
    if NEGATIVE_Q_RE.search(q_low):
        kept = fmt_keys([k for k, _ in non_meta_wrongs] or wrong_keys)
        return (
            f"Các phương án {kept} đều là nhận định đúng với nội dung giáo trình nên bị loại khi đề yêu cầu tìm phát biểu sai / ngoại trừ."
        )

    # 2. Answer is "Cả A, B, C" / "Tất cả đều đúng"
    if re.search(r"cả\s+[a-d]|tất cả.*đều\s+đúng", ans_low):
        parts = fmt_keys([k for k, _ in non_meta_wrongs] or wrong_keys)
        return (
            f"Các phương án {parts} mới chỉ nêu từng khía cạnh riêng lẻ, chưa bao quát đủ các yếu tố cấu thành mà giáo trình quy định."
        )

    # 3. Answer is "Tất cả đều sai" / "Không có phương án đúng"
    if NONE_WRONG_RE.search(ans_low):
        parts = fmt_keys([k for k, _ in non_meta_wrongs] or wrong_keys)
        return (
            f"Các phương án {parts} đều mắc lỗi sai phạm trù hoặc đảo ngược quan hệ nhân – quả / vai trò quyết định so với chuẩn giáo trình."
        )

    # 4. Pairwise / order-swap fill-in-the-blank ("... / ..." or "... … ...")
    if "/" in ans_text or "…" in ans_text or "..." in ans_text:
        if len(non_meta_wrongs) >= 2:
            examples = "; ".join(f"{k} ({short_opt(v, 36)})" for k, v in non_meta_wrongs[:2])
            return (
                f"Các phương án nhiễu như {examples} mắc bẫy đảo vị trí các cặp phạm trù hoặc thay sai vế so với trật tự nguyên văn giáo trình."
            )

    # 5. Specific philosophical category / trap detection
    trap_hints: list[str] = []
    if warn and not re.search(r"lệch giáo trình|lệch đáp án|lệch nguyên văn|lưu ý bộ đề|lưu ý đề thi", warn, re.I):
        trap_hints.append(warn.rstrip("."))

    wrong_blob = " ".join(v.lower() for _, v in non_meta_wrongs)
    cat_reason = ""
    if any(w in wrong_blob for w in ("duy tâm", "duy vật", "nhị nguyên")):
        cat_reason = "nhầm lẫn lập trường thế giới quan (giữa duy vật tự phát / siêu hình / biện chứng hoặc duy tâm chủ quan / khách quan)"
    elif any(w in wrong_blob for w in ("lực lượng sản xuất", "quan hệ sản xuất", "cơ sở hạ tầng", "kiến trúc thượng tầng")):
        cat_reason = "bẫy đảo chiều quyết định hoặc nhầm phạm trù giữa LLSX – QHSX và CSHT – KTTT"
    elif any(w in wrong_blob for w in ("tồn tại xã hội", "ý thức xã hội")):
        cat_reason = "đảo ngược vai trò quyết định của tồn tại xã hội với tính độc lập tương đối của ý thức xã hội"
    elif any(w in wrong_blob for w in ("chất", "lượng", "mâu thuẫn", "phủ định")):
        cat_reason = "nhầm lẫn nội dung hoặc vị trí của các quy luật cơ bản trong phép biện chứng duy vật"
    elif any(w in wrong_blob for w in ("cảm giác", "tri giác", "biểu tượng", "khái niệm", "phán đoán", "suy lý")):
        cat_reason = "nhầm giai đoạn nhận thức cảm tính với nhận thức lý tính"
    elif any(w in wrong_blob for w in ("nguyên nhân", "kết quả", "tất nhiên", "ngẫu nhiên", "nội dung", "hình thức", "bản chất", "hiện tượng", "khả năng", "hiện thực")):
        cat_reason = "đánh tráo vai trò giữa hai mặt trong các cặp phạm trù của phép biện chứng duy vật"
    elif re.search(r"\b18\d{2}\b|\b19\d{2}\b", ans_low):
        cat_reason = "sai mốc thời gian hoặc nhầm giai đoạn lịch sử hình thành, phát triển học thuyết"

    shown = non_meta_wrongs[:2]
    examples_str = "; ".join(f"{k} ({short_opt(v, 40)})" for k, v in shown)
    meta_note = f"; phương án {fmt_keys([k for k, _ in meta_wrongs])} là bẫy gộp sai" if meta_wrongs else ""

    if cat_reason and examples_str:
        base = f"Các đáp án nhiễu như {examples_str} sai do {cat_reason}{meta_note}."
    elif examples_str and card and card.get("trap"):
        trap_text = norm(card["trap"]).rstrip(".")
        q_words = set(re.findall(r"\w{3,}", q_low + " " + wrong_blob + " " + ans_low))
        trap_words = set(re.findall(r"\w{4,}", trap_text.lower()))
        if len(q_words & trap_words) >= 3:
            base = f"Các phương án còn lại ({examples_str}) sai do vướng bẫy: {trap_text[0].lower() + trap_text[1:]}{meta_note}."
        else:
            base = f"Các phương án nhiễu như {examples_str} sai phạm trù hoặc mô tả lệch nội dung chuẩn giáo trình{meta_note}."
    elif examples_str:
        base = f"Các phương án nhiễu như {examples_str} sai phạm trù hoặc mô tả lệch nội dung chuẩn giáo trình{meta_note}."
    else:
        base = f"Các phương án {fmt_keys(wrong_keys)} đều sai phạm trù hoặc không đầy đủ theo chuẩn giáo trình."

    if trap_hints:
        hint0 = trap_hints[0]
        if hint0.lower() not in base.lower():
            base = f"{base} ({hint0})."
    return base


def main() -> int:
    questions = json.loads(QUESTIONS_PATH.read_text(encoding="utf-8"))
    explanations = json.loads(EXPLANATIONS_PATH.read_text(encoding="utf-8"))
    cards = {c["id"]: c for c in json.loads(THEORY_PATH.read_text(encoding="utf-8"))}

    updated = 0
    for q in questions:
        qid = q["id"]
        exp = explanations.get(qid)
        if not exp:
            continue
        ans = q["answer"]
        opts = q.get("options", {})
        wrong_opts = [(k, v) for k, v in opts.items() if k != ans]
        card = cards.get(q.get("theory_id", ""))
        exp["wrong_why"] = classify_distractor_reason(
            q.get("question", ""),
            opts.get(ans, ""),
            wrong_opts,
            card,
            exp.get("warn", ""),
        )
        updated += 1

    EXPLANATIONS_PATH.write_text(
        json.dumps(explanations, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Updated wrong_why for {updated}/{len(questions)} questions.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
