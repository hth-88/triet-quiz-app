#!/usr/bin/env python3
"""Local Mini-RAG: chunk raw/giaotrinh.pdf, index with BM25 (unigram + bigram), and export 6 compact batch context files."""

import json
import math
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
TEXTBOOK_PDF = ROOT / "raw" / "giaotrinh.pdf"
QUESTIONS_JSON = ROOT / "data" / "questions.json"
SCRIPTS_DIR = ROOT / "scripts"

STOPWORDS = {
    "của", "và", "là", "các", "trong", "có", "được", "cho", "với", "không",
    "một", "những", "từ", "để", "về", "nào", "chọn", "phương", "án", "đúng",
    "nhất", "câu", "trả", "lời", "sau", "đây", "theo", "quan", "điểm", "khi",
    "đó", "này", "như", "thì", "mà", "cũng", "đã", "đang", "sẽ", "vào", "ra",
    "lên", "xuống", "bởi", "vì", "do", "tại", "hay", "hoặc", "nhưng", "tuy",
    "rất", "cả", "đều", "chỉ", "mọi", "tất", "bằng", "gì", "ai", "đâu",
    "hãy", "điền", "khuyết", "thiếu", "dưới", "trên", "nêu", "gọi", "thế",
}

GENERIC_ANSWERS = (
    "cả a, b, c",
    "cả a, b và c",
    "cả a và b",
    "cả ba",
    "tất cả",
    "cả 3",
    "đều đúng",
    "đều sai",
)


def norm_nfc(text: str) -> str:
    return unicodedata.normalize("NFC", text)


def clean_field(text: str) -> str:
    text = norm_nfc(text or "")
    text = text.replace("|", "/").replace("\r", " ").replace("\n", " ")
    return re.sub(r"\s+", " ", text).strip()


def extract_textbook_paragraphs(pdf_path: Path) -> list[str]:
    doc = pymupdf.open(str(pdf_path))
    raw_pages = []
    line_freq: Counter[str] = Counter()

    for page in doc:
        txt = norm_nfc(page.get_text("text"))
        lines = [ln.strip() for ln in txt.splitlines() if ln.strip()]
        raw_pages.append(lines)
        for ln in set(lines):
            if len(ln) <= 90:
                line_freq[ln] += 1
    doc.close()

    # Running headers/footers appear on >= 10 pages
    repeated_headers = {ln for ln, cnt in line_freq.items() if cnt >= 10}

    cleaned_lines: list[str] = []
    for lines in raw_pages:
        for ln in lines:
            if ln in repeated_headers:
                continue
            if re.fullmatch(r"[-–—]?\s*\d{1,3}\s*[-–—]?", ln):
                continue
            cleaned_lines.append(ln)

    # Reconstruct paragraphs: merge broken PDF lines while keeping sentence/section breaks
    paragraphs: list[str] = []
    buf: list[str] = []
    for ln in cleaned_lines:
        is_heading = bool(
            re.match(r"^(CHƯƠNG|Chương|I+\.|[1-9]\.|[a-z]\)|-\s|\*\s|•\s)", ln)
        )
        if is_heading and buf:
            paragraphs.append(" ".join(buf))
            buf = [ln]
            continue

        buf.append(ln)
        if ln.endswith((".", "?", "!", ":")) and sum(len(x) for x in buf) >= 180:
            paragraphs.append(" ".join(buf))
            buf = []

    if buf:
        paragraphs.append(" ".join(buf))

    return [re.sub(r"\s+", " ", p).strip() for p in paragraphs if len(p.strip()) >= 35]


def chunk_paragraphs(paragraphs: list[str], target_min: int = 300, target_max: int = 450, overlap: int = 60) -> list[str]:
    """Split textbook paragraphs into ~300-450 char overlapping chunks at sentence boundaries."""
    chunks: list[str] = []
    sent_split_re = re.compile(r"(?<=[.!?;])\s+")

    current = ""
    for para in paragraphs:
        sentences = sent_split_re.split(para)
        for sent in sentences:
            sent = sent.strip()
            if not sent:
                continue
            if not current:
                current = sent
            elif len(current) + 1 + len(sent) <= target_max:
                current = f"{current} {sent}"
            else:
                if len(current) >= 60:
                    chunks.append(current)
                tail = current[-overlap:].strip() if overlap > 0 and len(current) > overlap else ""
                # Start tail on a clean word boundary
                if " " in tail:
                    tail = tail.split(" ", 1)[1]
                current = f"{tail} {sent}".strip() if tail and len(tail) + len(sent) <= target_max else sent

            if len(current) >= target_max:
                # Hard wrap very long sentences cleanly
                while len(current) > target_max:
                    cut = current.rfind(" ", target_min, target_max)
                    if cut == -1:
                        cut = target_max
                    chunks.append(current[:cut].strip())
                    current = current[max(0, cut - overlap) :].strip()

    if len(current) >= 50:
        chunks.append(current)

    return chunks


TOKEN_RE = re.compile(r"[a-zà-ỹ0-9]+", re.IGNORECASE)


def tokenize_vi(text: str) -> list[str]:
    words = [w for w in TOKEN_RE.findall(norm_nfc(text).lower()) if len(w) >= 2 and w not in STOPWORDS]
    tokens = list(words)
    # Add Vietnamese bigrams for compound philosophical terms
    for i in range(len(words) - 1):
        tokens.append(f"{words[i]}_{words[i + 1]}")
    return tokens


class BM25Index:
    def __init__(self, docs: list[str], k1: float = 1.5, b: float = 0.75) -> None:
        self.docs = docs
        self.k1 = k1
        self.b = b
        self.n_docs = len(docs)
        self.doc_lens: list[int] = []
        self.doc_tfs: list[Counter[str]] = []
        self.postings: dict[str, list[int]] = defaultdict(list)

        for idx, doc in enumerate(docs):
            toks = tokenize_vi(doc)
            self.doc_lens.append(len(toks))
            tf = Counter(toks)
            self.doc_tfs.append(tf)
            for term in tf:
                self.postings[term].append(idx)

        self.avgdl = sum(self.doc_lens) / max(1, self.n_docs)
        self.idf: dict[str, float] = {}
        for term, doc_ids in self.postings.items():
            df = len(doc_ids)
            self.idf[term] = math.log((self.n_docs - df + 0.5) / (df + 0.5) + 1.0)

    def search(self, query: str, top_k: int = 2) -> list[tuple[int, float]]:
        q_toks = tokenize_vi(query)
        scores: dict[int, float] = defaultdict(float)
        for term in set(q_toks):
            if term not in self.idf:
                continue
            idf = self.idf[term]
            # Slight weight boost for bigrams (compound philosophical concepts)
            boost = 1.35 if "_" in term else 1.0
            for doc_idx in self.postings[term]:
                tf = self.doc_tfs[doc_idx][term]
                dl = self.doc_lens[doc_idx]
                denom = tf + self.k1 * (1.0 - self.b + self.b * dl / self.avgdl)
                scores[doc_idx] += boost * idf * (tf * (self.k1 + 1.0)) / denom

        ranked = sorted(scores.items(), key=lambda kv: kv[1], reverse=True)
        return ranked[:top_k]


def build_compact_ctx(index: BM25Index, q: dict, max_chars: int = 320) -> str:
    ans_key = q.get("answer", "")
    opts = q.get("options", {})
    ans_text = opts.get(ans_key, "")

    query_parts = [q.get("question", ""), ans_text]
    if any(g in ans_text.lower() for g in GENERIC_ANSWERS):
        query_parts.extend(opts.values())
    query = " ".join(query_parts)

    hits = index.search(query, top_k=2)
    if not hits:
        return ""

    pieces = []
    for doc_idx, _score in hits:
        pieces.append(clean_field(index.docs[doc_idx]))

    merged = " // ".join(pieces)
    if len(merged) <= max_chars:
        return merged
    cut = merged.rfind(" ", 0, max_chars)
    return (merged[: cut if cut > 200 else max_chars]).rstrip(" ,;:/-") + "..."


def format_line(q: dict, ctx: str) -> str:
    opts = q.get("options", {})
    parts = [
        q["id"],
        f"Q:{clean_field(q.get('question', ''))}",
        f"A:{clean_field(opts.get('A', ''))}",
        f"B:{clean_field(opts.get('B', ''))}",
        f"C:{clean_field(opts.get('C', ''))}",
    ]
    if "D" in opts:
        parts.append(f"D:{clean_field(opts.get('D', ''))}")
    parts.append(f"ANS:{q.get('answer', '')}")
    parts.append(f"CTX:{ctx}")
    return "|".join(parts)


def main() -> None:
    paragraphs = extract_textbook_paragraphs(TEXTBOOK_PDF)
    chunks = chunk_paragraphs(paragraphs)
    index = BM25Index(chunks)

    questions = json.loads(QUESTIONS_JSON.read_text(encoding="utf-8"))
    by_ch: dict[int, list[dict]] = {1: [], 2: [], 3: []}
    for q in questions:
        by_ch[q["chapter"]].append(q)

    batches = [
        ("_rag_c1_a.txt", by_ch[1][:84]),
        ("_rag_c1_b.txt", by_ch[1][84:]),
        ("_rag_c2_a.txt", by_ch[2][:78]),
        ("_rag_c2_b.txt", by_ch[2][78:]),
        ("_rag_c3_a.txt", by_ch[3][:94]),
        ("_rag_c3_b.txt", by_ch[3][94:]),
    ]

    empty_ctx = 0
    total_written = 0
    print(f"Textbook chunks: {len(chunks)} (avg {sum(len(c) for c in chunks)//max(1,len(chunks))} chars)")
    for fname, q_list in batches:
        lines = []
        for q in q_list:
            ctx = build_compact_ctx(index, q, max_chars=320)
            if not ctx:
                empty_ctx += 1
            lines.append(format_line(q, ctx))
        out_path = SCRIPTS_DIR / fname
        out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        total_written += len(lines)
        print(f"  {fname}: {len(lines)} questions ({out_path.stat().st_size // 1024} KB)")

    print(f"Total RAG lines written: {total_written}/511 | Empty CTX: {empty_ctx}")


if __name__ == "__main__":
    main()

