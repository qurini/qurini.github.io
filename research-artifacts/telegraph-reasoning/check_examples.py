"""Check the three constructed method examples and deterministic conversion."""
from pathlib import Path
from tools.te_linter import lint_full
from tools.np_format_converter import convert_te_to_np,map_np_step_to_te_line

HERE=Path(__file__).resolve().parent
checks=0
for name,expected in [('arithmetic.trace',None),('check_mismatch.trace','TE_E007'),('undefined_variable.trace','TE_E004')]:
    trace=(HERE/'examples'/name).read_text(encoding='utf-8')
    report=lint_full(trace)
    codes={issue['code'] for issue in report['issues']}
    assert (report['valid'] and not codes) if expected is None else expected in codes,(name,report)
    assert report==lint_full(trace)
    checks+=2
trace=(HERE/'examples/arithmetic.trace').read_text(encoding='utf-8')
text,mapping=convert_te_to_np(trace)
assert text=='Given:\n  a = 3\nGoal: find R\nStep 1: compute R = a + a\nVerify: e1.value equals 6\nFinal answer: 6'
assert mapping=={'e1':1,'c1':1}
assert map_np_step_to_te_line(1,trace,mapping)==4
print(f'{checks+3} constructed-example checks passed.')
