from __future__ import annotations
import re
ANSWER_MAX_LEN = 200
EXPR_MAX_LEN = 400
_TOWER_RE = re.compile('\\*\\*\\s*[({\\[]*\\s*[\\w.]+\\s*[)}\\]]*\\s*\\*\\*')
_HUGE_EXP_RE = re.compile('\\*\\*\\s*[({\\[]*\\s*[+-]?\\s*\\d{5,}')
_FACT_EXP_RE = re.compile('\\*\\*\\s*[({\\[]*\\s*(?:[\\w.]+\\s*!|factorial\\s*\\()')
_BIG_FACT_RE = re.compile('(?:factorial\\s*\\(\\s*\\d{7,}|\\d{7,}\\s*!)')
_DIGIT_RUN_RE = re.compile('\\d{31,}')

def pathological_reason(text: str, max_len: int=EXPR_MAX_LEN) -> str | None:
    if text is None:
        return None
    if len(text) > max_len:
        return f'len {len(text)} > {max_len}'
    t = text.replace('^', '**')
    if _TOWER_RE.search(t):
        return 'power tower (a**b**c)'
    if _HUGE_EXP_RE.search(t):
        return 'huge literal exponent (**NNNNN+)'
    if _FACT_EXP_RE.search(t):
        return 'factorial in exponent'
    if _BIG_FACT_RE.search(t):
        return 'factorial of 7+ digit argument'
    if _DIGIT_RUN_RE.search(t):
        return '31+ digit literal'
    return None
