"""Compare the paper's exact-code and self-consistent-mistranslation examples."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'methods'))
from affine_oracle import compare, parse_equations, parse_te_obligations

fixtures = json.loads((ROOT / 'data/oracle/oracle_fixtures.json').read_text(encoding='utf8'))['fixtures']
for fixture in fixtures:
    if fixture['fixture_id'] not in ('exact_core', 'self_consistent_mistranslation'):
        continue
    scores = compare(parse_equations(fixture['reference_equations']), parse_te_obligations(fixture['code']['text']))
    print(fixture['fixture_id'])
    print('  Reference equations:', '; '.join(fixture['reference_equations']))
    print('  Decoded closure:', '; '.join(scores['code_closure']))
    print('  Closure Jaccard:', scores['closure']['jaccard'])
