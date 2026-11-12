"""
Table Organizer Service
=======================
Operates IN-PLACE on a table-format MCQ .docx (one MCQ = one <w:tbl> with rows
Question / Type / Option x N / Answer / Solution / Positive Marks / Negative Marks).

Design rule: table content is NEVER rebuilt. Whole <w:tbl> elements are moved
between their existing "slots" in the document body, so:
  * every Answer stays with its own Question (they live in the same table),
  * fonts / bold / equations / images / nested tables stay byte-for-byte same,
  * separators and page breaks between tables stay where they were.

Phase 1: question shuffle ('random' | 'smart' anti-streak ordering).
"""

import random
import re

from docx.oxml.ns import qn
from lxml import etree

ANSWER_LETTERS = "ABCDEFGH"
MAX_CONSECUTIVE = 2  # no 3 same answers in a row


# ───────────────────────────────────────────────────────────────
#  Parsing helpers
# ───────────────────────────────────────────────────────────────


def should_freeze_question(options_texts):
    freeze_keywords = [
        "all of the above", "none of the above", "all of these", "none of these", 
        "उपरोक्त सभी", "इनमें से कोई नहीं", "सभी विकल्प", "कोई भी नहीं", "all options", 
        "all the above", "none of the", "all of the", "none of them", "all of them", 
        "all are true", "none are true",
        "both a", "both b", "both c", "a and b", "a & b", "b and c", "b & c", 
        "a and c", "a & c", "a और b", "b और c", "a तथा b", "only a", "only b", 
        "only c", "केवल a", "केवल b", "both 1", "1 and 2", "i and ii", "ii and iii"
    ]
    for text in options_texts:
        text_lower = text.lower()
        for kw in freeze_keywords:
            if kw in text_lower:
                return True
    return False

def _el_text(el, max_chars=500):
    """All visible text inside an element (w:t + math m:t).
    
    max_chars limits extraction for speed during analysis (default 500).
    Pass max_chars=None for full text extraction.
    """
    parts = []
    total = 0
    for node in el.iter(qn("w:t"), qn("m:t")):
        if node.text:
            parts.append(node.text)
            total += len(node.text)
            if max_chars and total >= max_chars:
                break
    return "".join(parts)


def _parse_answer(text, num_options):
    """Return 0-based answer index from '1'..'N' or 'A'..'H' style text, else None."""
    if text is None:
        return None
    t = text.strip()
    if not t:
        return None
    digits = re.findall(r"\d+", t)
    if digits:
        idx = int(digits[0]) - 1
        return idx if 0 <= idx < max(num_options, 1) else None
    cleaned = re.sub(r"(?i)\b(option|ans(wer)?)\b", "", t)
    cleaned = re.sub(r"[^A-Za-z]", "", cleaned)
    if len(cleaned) == 1 and cleaned.upper() in ANSWER_LETTERS:
        idx = ANSWER_LETTERS.index(cleaned.upper())
        return idx if idx < max(num_options, 1) else None
    return None


_CORRECT_MARKERS = {"correct", "correct answer", "right", "true", "સાચું", "सही"}
_INCORRECT_MARKERS = {"incorrect", "wrong", "false", "ખોટું", "गलत"}


def _is_correct_marker(text):
    """True if a ClassPlus marker cell says this option is the correct one."""
    t = (text or "").strip().lower()
    if not t:
        return False
    if t in _INCORRECT_MARKERS:
        return False
    return t in _CORRECT_MARKERS or t.startswith("correct")


def _marks_kind(key):
    """Classify a row label as 'pos' / 'neg' marks row, else None."""
    k = re.sub(r"[^a-z+\-]", " ", key.lower()).strip()
    k = re.sub(r"\s+", " ", k)
    if "mark" not in k:
        return None
    if "negative" in k or "-ve" in k or "wrong" in k or "penalty" in k:
        return "neg"
    if "positive" in k or "+ve" in k or "correct" in k or k in ("marks", "mark"):
        return "pos"
    return None


def _parse_mcq_table(tbl, max_chars=500):
    """Return MCQ info dict for a <w:tbl>, or None if it isn't an MCQ table.

    Supports BOTH table formats end-to-end:
      - APPX: 2-col rows, answer comes from an "Answer" row (1/2/3/4 or A/B/C/D).
      - ClassPlus: 3-col rows, answer comes from a "Correct"/"Incorrect" marker
        in the 3rd cell of each Option row. No "Answer" row exists.

    max_chars limits text extraction per cell for speed during analysis.
    """
    info = {
        "tbl": tbl,
        "format": None,           # 'appx' | 'classplus'
        "question_text": "",
        "option_texts": [],
        "option_rows": [],
        "answer_text": None,
        "answer_cell": None,
        "answer_idx": None,
        "frozen": False,
        "correct_marker_count": 0,
        "pos_cell": None,
        "pos_text": None,
        "neg_cell": None,
        "neg_text": None,
    }
    has_question = False
    option_markers = []  # parallel to option_rows: cell[2] marker text (ClassPlus)

    for tr in tbl.findall(qn("w:tr")):
        cells = tr.findall(qn("w:tc"))
        if len(cells) < 2:
            continue
        key = _el_text(cells[0], max_chars=50).strip().lower()  # Labels are short
        val = _el_text(cells[1], max_chars=max_chars).strip()
        if key == "question":
            has_question = True
            info["question_text"] = val
        elif key == "option":
            info["option_texts"].append(val)
            info["option_rows"].append(tr)
            # ClassPlus: 3rd cell holds Correct/Incorrect marker
            if len(cells) >= 3:
                option_markers.append(_el_text(cells[2], max_chars=60).strip())
            else:
                option_markers.append("")
        elif key == "answer":
            info["answer_text"] = val
            info["answer_cell"] = cells[1]
        else:
            kind = _marks_kind(key)
            if kind == "pos" and info["pos_cell"] is None:
                info["pos_cell"] = cells[1]
                info["pos_text"] = val
                # ClassPlus: ONE combined "Marks" row -> [Marks | positive | negative]
                if key in ("marks", "mark") and len(cells) >= 3 and info["neg_cell"] is None:
                    info["neg_cell"] = cells[2]
                    info["neg_text"] = _el_text(cells[2], max_chars=max_chars).strip()
            elif kind == "neg" and info["neg_cell"] is None:
                info["neg_cell"] = cells[1]
                info["neg_text"] = val

    if not has_question or len(info["option_texts"]) < 2:
        return None

    # ── Format detection + answer resolution ──────────────────
    if info["answer_cell"] is not None and info["answer_text"] is not None:
        # APPX: answer text exists in an "Answer" row
        info["format"] = "appx"
        info["answer_idx"] = _parse_answer(info["answer_text"], len(info["option_texts"]))
    else:
        # ClassPlus: find the Option row whose 3rd cell says "Correct"
        info["format"] = "classplus"
        correct_hits = 0
        for i, marker in enumerate(option_markers):
            if _is_correct_marker(marker):
                if info["answer_idx"] is None:
                    info["answer_idx"] = i
                correct_hits += 1
        info["correct_marker_count"] = correct_hits
        # answer_text for report/fingerprint context = the correct option's text
        if info["answer_idx"] is not None:
            info["answer_text"] = info["option_texts"][info["answer_idx"]]
        # No separate answer cell to rewrite — the marker travels with its row.

    info["frozen"] = should_freeze_question(info["option_texts"])
    return info


def load_mcq_tables(doc, max_chars=500):
    """All MCQ tables in document order (top-level and inside content controls).
    
    max_chars limits text extraction per cell for speed during analysis.
    Pass max_chars=None for full text (needed for shuffle operations).
    """
    body = doc.element.body
    mcqs = []
    for tbl in body.iter(qn("w:tbl")):
        # Skip tables nested inside another table (e.g. a table inside a question cell)
        parent = tbl.getparent()
        nested = False
        while parent is not None and parent is not body:
            if parent.tag == qn("w:tbl"):
                nested = True
                break
            parent = parent.getparent()
        if nested:
            continue
        info = _parse_mcq_table(tbl, max_chars=max_chars)
        if info is not None:
            mcqs.append(info)
    return mcqs


def _fingerprint(info):
    """Question + its correct option text — must be identical before/after shuffle.

    Uses frozenset for option_texts so that shuffled order doesn't trigger false mismatch.
    Works for BOTH formats:
      - APPX: correct option text = option_texts[answer_idx]
      - ClassPlus: correct option text = option_texts[answer_idx] (marker already moved with row)
    """
    idx = info["answer_idx"]
    if idx is not None:
        correct = info["option_texts"][idx]
    else:
        correct = f"?{info['answer_text']}"
    return (info["question_text"], frozenset(info["option_texts"]), correct)


# ───────────────────────────────────────────────────────────────
#  Report
# ───────────────────────────────────────────────────────────────

def _answer_label(idx):
    return ANSWER_LETTERS[idx] if idx is not None and idx < len(ANSWER_LETTERS) else "?"


def answer_report(mcqs):
    answers = [m["answer_idx"] for m in mcqs]
    labels = [_answer_label(a) for a in answers]
    distribution = {}
    for lab in labels:
        distribution[lab] = distribution.get(lab, 0) + 1

    max_streak, run, violations = 0, 0, 0
    prev = object()
    for a in answers:
        if a is not None and a == prev:
            run += 1
        else:
            run = 1 if a is not None else 0
        prev = a
        max_streak = max(max_streak, run)
        if run > MAX_CONSECUTIVE:
            violations += 1

    return {
        "total": len(mcqs),
        "answer_key": "".join(labels),
        "distribution": dict(sorted(distribution.items())),
        "max_streak": max_streak,
        "streak_violations": violations,
        "unknown_answers": sum(1 for a in answers if a is None),
    }


# ───────────────────────────────────────────────────────────────
#  Ordering algorithms
# ───────────────────────────────────────────────────────────────

def _count_violations(seq):
    run, prev, bad = 0, object(), 0
    for a in seq:
        if a is not None and a == prev:
            run += 1
        else:
            run = 1
        prev = a
        if a is not None and run > MAX_CONSECUTIVE:
            bad += 1
    return bad


def _has_repeating_pattern(seq, tail_len):
    """True if the last 2*tail_len answers are the same block repeated (e.g. ABCD ABCD)."""
    if len(seq) < tail_len * 2:
        return False
    a = seq[-tail_len * 2:-tail_len]
    b = seq[-tail_len:]
    return a == b and len(set(a)) > 1


def smart_question_order(answers, rng, attempts=300):
    """
    Return a permutation of indices so the answer key has no run of 3+ same
    answers and avoids obvious ABCD-ABCD blocks. Options are NOT touched —
    only the order of questions changes.
    """
    n = len(answers)
    best_order, best_score = None, None

    for _ in range(attempts):
        buckets = {}
        for i, a in enumerate(answers):
            # Unknown answers get a unique key so they never form a streak
            key = a if a is not None else ("unknown", i)
            buckets.setdefault(key, []).append(i)
        for lst in buckets.values():
            rng.shuffle(lst)

        order, seq, violations = [], [], 0
        for _step in range(n):
            live = [k for k, v in buckets.items() if v]
            blocked = None
            if len(seq) >= MAX_CONSECUTIVE and len(set(seq[-MAX_CONSECUTIVE:])) == 1:
                blocked = seq[-1]
            allowed = [k for k in live if k != blocked]

            # Prefer keys that don't create an ABCD-ABCD style repeat
            non_pattern = [k for k in allowed
                           if not any(_has_repeating_pattern(seq + [k], L) for L in (3, 4))]
            pool = non_pattern or allowed
            if not pool:
                pool = live
                violations += 1

            # Bias toward the largest remaining bucket so we don't get stuck at the end
            weights = [len(buckets[k]) ** 2 for k in pool]
            key = rng.choices(pool, weights=weights, k=1)[0]
            idx = buckets[key].pop()
            order.append(idx)
            seq.append(key)

        score = _count_violations([answers[i] for i in order])
        if best_score is None or score < best_score:
            best_order, best_score = order, score
            if score == 0:
                break

    return best_order


# ───────────────────────────────────────────────────────────────
#  In-place operations
# ───────────────────────────────────────────────────────────────

def _reorder_tables(mcqs, order):
    """Place mcqs[order[i]]'s table into slot i (slot = original table position)."""
    markers = []
    for info in mcqs:
        tbl = info["tbl"]
        marker = etree.Element("organizer_slot_marker")
        tbl.getparent().replace(tbl, marker)
        markers.append(marker)
    for slot, src in zip(markers, order):
        slot.getparent().replace(slot, mcqs[src]["tbl"])


def shuffle_questions(doc, mode="smart", seed=None):
    """
    Shuffle question tables of `doc` in place.
    mode: 'smart' (anti-streak) | 'random'
    Returns (before_report, after_report).
    """
    rng = random.Random(seed)
    mcqs = load_mcq_tables(doc)
    before = answer_report(mcqs)
    if len(mcqs) < 2:
        return before, before

    before_prints = sorted(_fingerprint(m) for m in mcqs)

    if mode == "random":
        order = list(range(len(mcqs)))
        rng.shuffle(order)
    else:
        order = smart_question_order([m["answer_idx"] for m in mcqs], rng)

    _reorder_tables(mcqs, order)

    after_mcqs = load_mcq_tables(doc)
    after_prints = sorted(_fingerprint(m) for m in after_mcqs)
    if len(after_mcqs) != len(mcqs) or after_prints != before_prints:
        raise RuntimeError("Safety check failed: question/answer mapping changed during shuffle.")

    after = answer_report(after_mcqs)
    return before, after



def shuffle_options(doc, mode="smart", seed=None):
    """
    Shuffle option rows inside each MCQ table in-place.
    mode: 'smart' (balanced distribution) | 'random'
    Returns (before_report, after_report).
    """
    rng = random.Random(seed)
    mcqs = load_mcq_tables(doc)
    before = answer_report(mcqs)
    
    target_iter = None
    if mode == "smart":
        unfrozen = [m for m in mcqs if not m["frozen"] and m["answer_idx"] is not None and len(m["option_texts"]) == 4]
        n_unfrozen = len(unfrozen)
        if n_unfrozen > 0:
            base = n_unfrozen // 4
            rem = n_unfrozen % 4
            counts = {0: base, 1: base, 2: base, 3: base}
            for i in rng.sample(range(4), rem):
                counts[i] += 1
                
            pool = []
            for ans, c in counts.items():
                pool.extend([ans] * c)
            rng.shuffle(pool)
            
            best_order = smart_question_order(pool, rng)
            pool = [pool[i] for i in best_order]
            target_iter = iter(pool)
            
    for m in mcqs:
        if m["frozen"] or m["answer_idx"] is None:
            continue
            
        n_opts = len(m["option_texts"])
        if mode == "smart" and n_opts == 4 and target_iter is not None:
            try:
                target_idx = next(target_iter)
            except StopIteration:
                target_idx = rng.randrange(n_opts)
        else:
            target_idx = rng.randrange(n_opts)
            
        correct_row = m["option_rows"][m["answer_idx"]]
        wrong_rows = [row for i, row in enumerate(m["option_rows"]) if i != m["answer_idx"]]
        rng.shuffle(wrong_rows)
        
        new_rows = []
        for i in range(n_opts):
            if i == target_idx:
                new_rows.append(correct_row)
            else:
                new_rows.append(wrong_rows.pop(0))
                
        # Apply the new order to the XML
        first_opt_idx = m["tbl"].index(m["option_rows"][0])
        for i, row in enumerate(new_rows):
            row.getparent().remove(row)
            m["tbl"].insert(first_opt_idx + i, row)

        # Update answer cell text — APPX ONLY.
        # In APPX the answer is a number/letter in a separate "Answer" row, so it
        # must be rewritten to the correct option's NEW position.
        # In ClassPlus the "Correct"/"Incorrect" marker lives INSIDE the option row,
        # so it already moved with its row — no text update needed.
        if m.get("format") == "appx" and m["answer_cell"] is not None:
            tc = m["answer_cell"]
            texts = list(tc.iter(qn("w:t"), qn("m:t")))
            if texts:
                texts[0].text = str(target_idx + 1)
                for t in texts[1:]:
                    t.text = ""
            else:
                p = etree.Element(qn("w:p"))
                r = etree.Element(qn("w:r"))
                t = etree.Element(qn("w:t"))
                t.text = str(target_idx + 1)
                r.append(t)
                p.append(r)
                tc.append(p)

    after_mcqs = load_mcq_tables(doc)
    after_prints = sorted(_fingerprint(m) for m in after_mcqs)
    before_prints = sorted(_fingerprint(m) for m in mcqs)
    
    if len(after_mcqs) != len(mcqs) or after_prints != before_prints:
        raise RuntimeError("Safety check failed: question/answer mapping changed during option shuffle.")
        
    after = answer_report(after_mcqs)
    return before, after


def _normalize_marks(value):
    """Validate a user-typed marks value. Returns clean string, or None if blank.
    Raises ValueError for non-numeric input."""
    if value is None:
        return None
    s = str(value).strip().replace(",", ".")
    if s == "":
        return None
    try:
        float(s)
    except ValueError:
        raise ValueError(f"Invalid marks value: '{value}' (use a number like 1, 4 or 0.25)")
    return s


def _write_cell_text(tc, text):
    """Replace a cell's text in place, keeping the first run's formatting."""
    texts = list(tc.iter(qn("w:t")))
    if texts:
        texts[0].text = text
        for t in texts[1:]:
            t.text = ""
        return
    p = tc.find(qn("w:p"))
    if p is None:
        p = etree.SubElement(tc, qn("w:p"))
    r = etree.SubElement(p, qn("w:r"))
    t = etree.SubElement(r, qn("w:t"))
    t.text = text


def marks_report(mcqs):
    """Distribution of positive / negative marks currently in the tables."""
    pos, neg, no_pos, no_neg = {}, {}, 0, 0
    for m in mcqs:
        if m["pos_cell"] is None:
            no_pos += 1
        else:
            k = (m["pos_text"] or "").strip() or "(blank)"
            pos[k] = pos.get(k, 0) + 1
        if m["neg_cell"] is None:
            no_neg += 1
        else:
            k = (m["neg_text"] or "").strip() or "(blank)"
            neg[k] = neg.get(k, 0) + 1
    return {"positive": pos, "negative": neg,
            "missing_positive_rows": no_pos, "missing_negative_rows": no_neg}


def set_marks(doc, positive=None, negative=None):
    """Overwrite Positive / Negative Marks cell of EVERY MCQ table with the given
    values (either may be None/blank = leave that one unchanged).
    Only those cells change; question/options/answer are never touched.
    Returns (before_marks_report, after_marks_report)."""
    pos = _normalize_marks(positive)
    neg = _normalize_marks(negative)
    mcqs = load_mcq_tables(doc, max_chars=None)
    before = marks_report(mcqs)
    for m in mcqs:
        if pos is not None and m["pos_cell"] is not None:
            _write_cell_text(m["pos_cell"], pos)
        if neg is not None and m["neg_cell"] is not None:
            _write_cell_text(m["neg_cell"], neg)
    after = marks_report(load_mcq_tables(doc, max_chars=None))
    return before, after


def organize_document(doc, options):
    """
    Apply all selected organizer operations to `doc` in place.
    options: {'question_shuffle': bool, 'qs_mode': 'smart'|'random',
              'option_shuffle': bool, 'os_mode': 'smart'|'random',
              'seed': int|None}
    Returns dict with 'before' and 'after' reports.
    """
    before = answer_report(load_mcq_tables(doc))
    after = before
    
    if options.get("question_shuffle"):
        _, after = shuffle_questions(doc, mode=options.get("qs_mode", "smart"),
                                     seed=options.get("seed"))
                                     
    if options.get("option_shuffle"):
        _, after = shuffle_options(doc, mode=options.get("os_mode", "smart"),
                                   seed=options.get("seed"))
                                   
    result = {"before": before, "after": after}

    if options.get("marks_edit"):
        mb, ma = set_marks(doc, options.get("pos_marks"), options.get("neg_marks"))
        result["marks_before"] = mb
        result["marks_after"] = ma

    return result
