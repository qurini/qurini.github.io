"""Exercise synthetic examples of the study scorer's distinguishing semantics."""
from math import isclose
from pathlib import Path
import json
import subprocess
import sys
import tempfile
from score_answers import normalize_answer, answer_f1, answer_em, score_prediction, best_f1

assert normalize_answer('  The Amber-Lab!  ') == 'amberlab'
assert answer_f1('North Harbor', 'north harbor') == 1.0
assert answer_f1('red', 'blue') == 0.0
assert isclose(answer_f1('alpha alpha', 'alpha'), 2 / 3)
assert answer_f1('alpha alpha', 'alpha alpha') == 0.5
assert answer_f1('', '') == 1.0
assert answer_em('The bay.', 'bay') == 1.0
assert score_prediction('North Harbor', ['South Harbor', 'north harbor'])['f1'] == 1.0
assert score_prediction('red', ['blue'])['f1_ge_0_5'] == 0.0
assert best_f1(None, ['answer']) == 0.0
assert best_f1('', ['']) == 0.0
assert best_f1('answer', []) is None
for invalid in ([], [1]):
    try:
        score_prediction('answer', invalid)
    except ValueError:
        pass
    else:
        raise AssertionError('Invalid gold must be rejected')
with tempfile.TemporaryDirectory(prefix='answer-scoring-check-') as directory:
    sample = Path(directory) / 'invalid.jsonl'
    for record, message in [({'prediction': 'ab', 'gold_answers': 'ab'}, 'gold_answers must be a list'),
                            (['not', 'an', 'object'], 'each record must be a JSON object')]:
        sample.write_text(json.dumps(record) + '\n', encoding='utf-8')
        result = subprocess.run([sys.executable, '-B', str(Path(__file__).with_name('score_answers.py')), str(sample)],
                                capture_output=True, text=True, encoding='utf-8')
        assert result.returncode != 0 and message in result.stderr
        assert not result.stdout
print('PASS: 14 synthetic scoring checks and 2 invalid-input CLI checks; no study records or model calls.')
