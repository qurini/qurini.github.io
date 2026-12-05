"""Modified answer scoring from the study, with a small JSONL command-line wrapper.

Function bodies are unchanged from the supplied study implementation. The F1
numerator uses token SET intersection, while denominators use token LIST lengths.
This is not the official benchmark scorer. See README.md for empty-gold semantics.
"""
from __future__ import annotations
import argparse
import json
import re
from pathlib import Path

def normalize_answer(value: str) -> str:
    normalized = value.lower().strip()
    normalized = re.sub(r"\b(a|an|the)\b", " ", normalized)
    normalized = re.sub(r"[^\w\s]", "", normalized)
    return re.sub(r"\s+", " ", normalized).strip()

def answer_f1(prediction: str, gold: str) -> float:
    predicted = normalize_answer(prediction).split()
    expected = normalize_answer(gold).split()
    if not expected:
        return 1.0 if not predicted else 0.0
    if not predicted:
        return 0.0
    common = set(predicted) & set(expected)
    if not common:
        return 0.0
    precision = len(common) / len(predicted)
    recall = len(common) / len(expected)
    return 2 * precision * recall / (precision + recall)

def answer_em(prediction: str, gold: str) -> float:
    return float(normalize_answer(prediction) == normalize_answer(gold))

def score_prediction(prediction: str, gold_answers: list[str]) -> dict[str, float]:
    if not gold_answers or any(not isinstance(value, str) for value in gold_answers):
        raise ValueError("gold_answers must be a nonempty string list")
    f1 = max(answer_f1(prediction, gold) for gold in gold_answers)
    em = max(answer_em(prediction, gold) for gold in gold_answers)
    return {"f1": f1, "em": em, "f1_ge_0_5": float(f1 >= 0.5)}

def best_f1(prediction: str | None, golds: list[str]) -> float | None:
    if not golds:
        return None   # gold_unavailable: excluded and counted (terminal gold file has no answers for this row)
    if not prediction:
        return 0.0
    return max(answer_f1(prediction, g) for g in golds)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path, help='UTF-8 JSONL with prediction and nonempty gold_answers list')
    args = parser.parse_args()
    with args.input.open(encoding='utf-8') as handle:
        for line_number, line in enumerate(handle, 1):
            if not line.strip():
                continue
            row = json.loads(line)
            if not isinstance(row, dict):
                raise ValueError(f'line {line_number}: each record must be a JSON object')
            if not isinstance(row.get('prediction'), str):
                raise ValueError(f'line {line_number}: prediction must be a string')
            gold_answers = row.get('gold_answers')
            if not isinstance(gold_answers, list):
                raise ValueError(f'line {line_number}: gold_answers must be a list')
            result = score_prediction(row['prediction'], gold_answers)
            print(json.dumps({'id': row.get('id', line_number), **result}, ensure_ascii=False))

if __name__ == '__main__':
    main()
