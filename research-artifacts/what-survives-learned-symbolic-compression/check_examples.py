"""Check the bundled affine fixtures and one constructed codec example offline."""
from fractions import Fraction
import json
import math
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'methods'))
from affine_oracle import compare, parse_equations, parse_te_obligations
from codec_scorecard import decode
from controlled_worlds import construct_world, render_world
from training_targets import select_target


def main():
    fixtures = json.loads((ROOT / 'data/oracle/oracle_fixtures.json').read_text(encoding='utf8'))['fixtures']
    assertions = 0
    linter_fields_not_rerun = 0
    for fixture in fixtures:
        payload = fixture['code']
        ref = parse_equations(fixture['reference_equations'])
        code = parse_te_obligations(payload['text']) if payload['format'] == 'te' else parse_equations(payload['equations'])
        measured = compare(ref, code)
        for name, expected in fixture['expected'].items():
            if name == 'full_linter_valid':
                linter_fields_not_rerun += 1
                continue
            if name == 'code_diagnostic_contains':
                assert any(expected in item for item in measured['code_parse_diagnostics']), fixture['fixture_id']
            elif name == 'reference_closure':
                assert list(measured[name]) == expected, (fixture['fixture_id'], name)
            elif name == 'code_closure_status':
                assert measured[name] == expected, (fixture['fixture_id'], name)
            else:
                if name.startswith('closure_'):
                    value = measured['closure'][name.removeprefix('closure_')]
                elif name.startswith('explicit_'):
                    value = measured['explicit'][name.removeprefix('explicit_')]
                else:
                    value = measured[name]
                assert math.isclose(value, float(Fraction(str(expected))), rel_tol=1e-12, abs_tol=1e-12), (fixture['fixture_id'], name)
            assertions += 1
    # This is an authored software check, not an extra reported experiment.
    world = construct_world('public-example-1')
    assert render_world('public-example-1') == render_world('public-example-1')
    assertions += 1
    for output_format in ('te', 'canonical_json', 'ccl_core', 'ccl_min', 'structured_prose'):
        target = select_target(world, output_format, budget_axis='bytes', budget_limit=4096)
        assert target['output_bytes'] <= 4096
        assert not decode(output_format, target['text']).diagnostics
        assertions += 2
    print(json.dumps({'fixture_cases': len(fixtures), 'assertions_passed': assertions,
                      'full_linter_fields_not_rerun': linter_fields_not_rerun,
                      'scope': 'Affine closure fixtures, deterministic world construction, and five codec-target parsers; no model calls or new reported estimates.'}, indent=2))


if __name__ == '__main__':
    main()
