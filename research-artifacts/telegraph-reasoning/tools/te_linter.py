from __future__ import annotations
import re
import signal
from contextlib import contextmanager
from typing import Any
from tools.te_structural_linter import lint_structural, _classify_line, _new_issue, TAG_PATTERNS
import sympy
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application, convert_xor
ALLOWED_FUNCTIONS = {'sqrt': sympy.sqrt, 'abs': sympy.Abs, 'min': sympy.Min, 'max': sympy.Max, 'floor': sympy.floor, 'ceil': sympy.ceiling, 'gcd': sympy.gcd, 'lcm': sympy.lcm, 'mod': sympy.Mod, 'log': sympy.log, 'exp': sympy.exp, 'sin': sympy.sin, 'cos': sympy.cos, 'tan': sympy.tan, 'Sum': sympy.Sum, 'Product': sympy.Product, 'factorial': sympy.factorial, 'binomial': sympy.binomial}
ALLOWED_CONSTANTS = {'pi': sympy.pi, 'E': sympy.E, 'I': sympy.I, 'oo': sympy.oo}
SYMPY_TRANSFORMS = standard_transformations + (implicit_multiplication_application, convert_xor)
try:
    from tools.te_expr_guard import pathological_reason as _pathological_reason
except Exception:
    _pathological_reason = None
NUMERIC_TOL = 1e-06
NUMERIC_ATOL = 1e-09
SIMPLIFY_TIMEOUT_SEC = 2.0

@contextmanager
def _timeout(seconds: float):
    if hasattr(signal, 'SIGALRM'):

        def _handler(signum, frame):
            raise TimeoutError(f'timed out after {seconds}s')
        old = signal.signal(signal.SIGALRM, _handler)
        signal.setitimer(signal.ITIMER_REAL, seconds)
        try:
            yield
        finally:
            signal.setitimer(signal.ITIMER_REAL, 0)
            signal.signal(signal.SIGALRM, old)
    else:
        yield
_IDENT_RE = re.compile('\\b([a-zA-Z_]\\w*)\\b')

def _safe_parse(text: str, scope_symbols: dict) -> sympy.Expr | None:
    text = text.strip()
    if not text:
        return None
    if _pathological_reason is not None and _pathological_reason(text) is not None:
        return None
    locals_dict = {**ALLOWED_FUNCTIONS, **ALLOWED_CONSTANTS, **scope_symbols}
    for token in set(_IDENT_RE.findall(text)):
        if token in locals_dict:
            continue
        if token in ALLOWED_FUNCTIONS or token in ALLOWED_CONSTANTS:
            continue
        if token in ('True', 'False', 'None', 'and', 'or', 'not'):
            continue
        locals_dict[token] = sympy.Symbol(token)
    try:
        return parse_expr(text, local_dict=locals_dict, global_dict=None, transformations=SYMPY_TRANSFORMS, evaluate=True)
    except Exception:
        return None

def _free_symbols(expr) -> set[str]:
    if expr is None or not hasattr(expr, 'free_symbols'):
        return set()
    return {str(s) for s in expr.free_symbols}

def _build_ast(trace_text: str) -> dict:
    ast = {'given': {}, 'given_units': {}, 'goal': None, 'goal_unit': None, 'equations': {}, 'eq_lhs_names': {}, 'checks': [], 'open_ids': set(), 'resolved': set(), 'answer': None, 'answer_unit': None, 'ans_line_no': None, 'lines_classified': []}
    scope: dict[str, sympy.Symbol] = {}
    for i, raw in enumerate(trace_text.splitlines(), start=1):
        if not raw.strip():
            ast['lines_classified'].append(('BLANK', i, None))
            continue
        tag, gd = _classify_line(raw)
        ast['lines_classified'].append((tag, i, gd))
        if tag == 'GIVEN_LINE' and gd:
            name = gd.get('name')
            rhs = gd.get('rhs', '')
            unit = gd.get('unit')
            if name:
                scope[name] = sympy.Symbol(name)
                expr = _safe_parse(rhs, scope)
                ast['given'][name] = expr
                if unit:
                    ast['given_units'][name] = unit.strip()
        elif tag == 'GOAL' and gd:
            expr_text = gd.get('expr', '')
            ast['goal'] = _safe_parse(expr_text, scope)
            ast['goal_unit'] = (gd.get('unit') or '').strip() or None
        elif tag == 'EQ' and gd:
            eq_id = gd.get('id')
            lhs_text = (gd.get('lhs') or '').strip()
            rhs_text = (gd.get('rhs') or '').strip()
            unit = (gd.get('unit') or '').strip() or None
            if re.fullmatch('[a-zA-Z_]\\w*', lhs_text) and lhs_text not in scope:
                scope[lhs_text] = sympy.Symbol(lhs_text)
                ast.setdefault('eq_lhs_names', {})[eq_id] = [lhs_text]
            else:
                ast.setdefault('eq_lhs_names', {})[eq_id] = []
            lhs_expr = _safe_parse(lhs_text, scope)
            rhs_expr = _safe_parse(rhs_text, scope)
            ast['equations'][eq_id] = (lhs_expr, rhs_expr, unit, i)
        elif tag == 'CHECK' and gd:
            ast['checks'].append({'id': gd.get('id'), 'kind': gd.get('kind'), 'expr_text': gd.get('expr', ''), 'line_no': i})
        elif tag == 'OPEN' and gd:
            ast['open_ids'].add(gd.get('id'))
        elif tag == 'RESOLVE' and gd:
            ast['resolved'].add(gd.get('id'))
        elif tag == 'ANS' and gd:
            ast['answer'] = _safe_parse(gd.get('expr', ''), scope)
            ast['answer_unit'] = (gd.get('unit') or '').strip() or None
            ast['ans_line_no'] = i
    ast['scope_symbols'] = scope
    return ast

def _rule_4(ast: dict) -> list[dict]:
    issues = []
    defined: set[str] = set(ast['given'].keys())
    for name, expr in ast['given'].items():
        if expr is None or not hasattr(expr, 'free_symbols'):
            continue
        for sym in _free_symbols(expr):
            defined.add(sym)
    if ast['goal'] is not None and hasattr(ast['goal'], 'free_symbols'):
        for sym in _free_symbols(ast['goal']):
            defined.add(sym)
    ast.setdefault('eq_introduced_unknowns', {})
    for eq_id, (lhs, rhs, unit, ln) in ast['equations'].items():
        lhs_names = ast.get('eq_lhs_names', {}).get(eq_id, [])
        if not lhs_names:
            lhs_free = _free_symbols(lhs)
            for name in lhs_free:
                defined.add(name)
            ast['eq_introduced_unknowns'][eq_id] = sorted(lhs_free)
        rhs_free = _free_symbols(rhs)
        undef = rhs_free - defined
        for name in sorted(undef):
            issues.append(_new_issue('TE_E004', 4, 'error', ln, f'undefined symbol {name!r} in EQ[{eq_id}] RHS'))
        for name in lhs_names:
            defined.add(name)
    for chk in ast['checks']:
        if chk['kind'] in ('unit', 'consistency'):
            continue
        text = chk['expr_text']
        for token in re.findall('\\b([a-zA-Z_]\\w*)\\b', text):
            if token in ast['equations']:
                continue
            if token in ast.get('eq_lhs_names', {}):
                continue
            if token in ALLOWED_FUNCTIONS or token in ALLOWED_CONSTANTS:
                continue
            if token in {'value', 'lhs', 'rhs', 'unit', 'and', 'or', 'not', 'True', 'False'}:
                continue
            if token in defined:
                continue
            if token.isdigit():
                continue
            issues.append(_new_issue('TE_E004', 4, 'error', chk['line_no'], f"undefined symbol {token!r} in CHECK[{chk['id']}] expression"))
    if ast['answer'] is not None and ast['ans_line_no'] and hasattr(ast['answer'], 'free_symbols'):
        ans_free = _free_symbols(ast['answer'])
        undef = ans_free - defined
        for name in sorted(undef):
            issues.append(_new_issue('TE_E004', 4, 'error', ast['ans_line_no'], f'undefined symbol {name!r} in ANS expression'))
    return issues

def _normalize_unit(u: str) -> str:
    if u is None:
        return ''
    u = u.strip()
    u = re.sub('\\s*\\*\\s*', '*', u)
    u = re.sub('\\s*/\\s*', '/', u)
    return u

def _rule_5(ast: dict) -> list[dict]:
    issues = []
    for eq_id, (lhs, rhs, declared_unit, ln) in ast['equations'].items():
        if declared_unit is None:
            continue
        if rhs is not None:
            rhs_symbols = _free_symbols(rhs)
            sym_units = {s: ast['given_units'].get(s) for s in rhs_symbols if s in ast['given_units']}
            if sym_units and all((u for u in sym_units.values())):
                unique = set(sym_units.values())
                if len(unique) == 1:
                    pass
        if rhs is not None and getattr(rhs, 'is_Symbol', False):
            sym = str(rhs)
            if sym in ast['given_units']:
                expected = _normalize_unit(ast['given_units'][sym])
                got = _normalize_unit(declared_unit)
                if expected != got:
                    issues.append(_new_issue('TE_E005', 5, 'error', ln, f'unit mismatch in EQ[{eq_id}]: RHS symbol {sym!r} has unit {expected!r} but EQ declares {got!r}'))
    INCOMPATIBLE = {('mph', 'h'): 'mi', ('mph', 'min'): 'mi', ('count/min', 'min'): 'count', ('USD', 'count'): 'USD', ('m^2', 'm'): 'm^3', ('m', 'm'): 'm^2', ('h', 'min/h'): 'min'}
    for eq_id, (lhs, rhs, declared_unit, ln) in ast['equations'].items():
        if declared_unit is None:
            continue
        if rhs is None:
            continue
        if isinstance(rhs, sympy.Mul):
            args = rhs.as_ordered_factors()
            if len(args) == 2:
                u1 = ast['given_units'].get(str(args[0])) if args[0].is_Symbol else None
                u2 = ast['given_units'].get(str(args[1])) if args[1].is_Symbol else None
                if u1 and u2:
                    pair = (_normalize_unit(u1), _normalize_unit(u2))
                    expected = INCOMPATIBLE.get(pair) or INCOMPATIBLE.get((pair[1], pair[0]))
                    got = _normalize_unit(declared_unit)
                    if expected and expected != got:
                        already = any((i['code'] == 'TE_E005' and i['line_no'] == ln for i in issues))
                        if not already:
                            issues.append(_new_issue('TE_E005', 5, 'error', ln, f'unit mismatch in EQ[{eq_id}]: {u1!r} * {u2!r} → expected {expected!r} but EQ declares {got!r}'))
    return issues

def _resolve_value(name: str, ast: dict, depth: int=0) -> sympy.Expr | None:
    if depth > 20:
        return None
    if name in ast['given']:
        v = ast['given'][name]
        if v is None:
            return None
        free = _free_symbols(v)
        if not free:
            return v
        subs = {}
        for s in free:
            sub_val = _resolve_value(s, ast, depth + 1)
            if sub_val is None:
                return None
            subs[sympy.Symbol(s)] = sub_val
        try:
            return v.subs(subs).simplify()
        except Exception:
            return None
    for eq_id, (lhs, rhs, unit, ln) in ast['equations'].items():
        lhs_names = ast.get('eq_lhs_names', {}).get(eq_id, [])
        if name in lhs_names:
            if rhs is None:
                return None
            free = _free_symbols(rhs)
            if not free:
                return rhs
            subs = {}
            for s in free:
                if s == name:
                    continue
                sub_val = _resolve_value(s, ast, depth + 1)
                if sub_val is None:
                    return None
                subs[sympy.Symbol(s)] = sub_val
            try:
                with _timeout(SIMPLIFY_TIMEOUT_SEC):
                    return rhs.subs(subs).simplify()
            except Exception:
                return None
    return None

def _rule_6(ast: dict) -> list[dict]:
    issues = []
    bound: dict[str, sympy.Expr] = {}
    for eq_id, (lhs, rhs, unit, ln) in ast['equations'].items():
        if rhs is None:
            continue
        try:
            with _timeout(SIMPLIFY_TIMEOUT_SEC):
                rhs_subs = {sympy.Symbol(k): v for k, v in bound.items() if sympy.Symbol(k) in rhs.free_symbols}
                rhs_eval = rhs.subs(rhs_subs)
                remaining_free = _free_symbols(rhs_eval)
                for name in remaining_free:
                    if name in ast['given']:
                        gv = _resolve_value(name, ast)
                        if gv is not None:
                            rhs_eval = rhs_eval.subs(sympy.Symbol(name), gv)
                rhs_eval_simplified = rhs_eval.simplify()
        except Exception:
            continue
        lhs_names = ast.get('eq_lhs_names', {}).get(eq_id, [])
        if lhs_names and len(lhs_names) == 1:
            name = lhs_names[0]
            if name in bound:
                prev = bound[name]
                try:
                    diff = (prev - rhs_eval_simplified).simplify()
                    if diff != 0 and diff.is_number:
                        issues.append(_new_issue('TE_E006', 6, 'error', ln, f'EQ[{eq_id}] re-binds {name!r} to {rhs_eval_simplified} but a prior EQ bound it to {prev}'))
                        continue
                except Exception:
                    pass
            bound[name] = rhs_eval_simplified
        else:
            try:
                with _timeout(SIMPLIFY_TIMEOUT_SEC):
                    lhs_subs = {sympy.Symbol(k): v for k, v in bound.items() if sympy.Symbol(k) in lhs.free_symbols}
                    lhs_eval = lhs.subs(lhs_subs)
                    for name in _free_symbols(lhs_eval):
                        if name in ast['given']:
                            gv = _resolve_value(name, ast)
                            if gv is not None:
                                lhs_eval = lhs_eval.subs(sympy.Symbol(name), gv)
                    diff = (lhs_eval - rhs_eval_simplified).simplify()
                    if diff != 0:
                        if diff.is_number:
                            issues.append(_new_issue('TE_E006', 6, 'error', ln, f'EQ[{eq_id}] LHS evaluates to {lhs_eval} but RHS evaluates to {rhs_eval_simplified}'))
            except Exception:
                pass
    ast['_eq_bindings'] = bound
    return issues
ARITH_CHECK_RE = re.compile('^\\s*([a-zA-Z_]\\w*)(?:\\.(value|lhs|rhs))?\\s*(==|!=|<=|>=|<|>)\\s*(.+?)\\s*$')

def _eval_sympy_expr(expr: sympy.Expr | None, ast: dict) -> sympy.Expr | None:
    if expr is None:
        return None
    bindings = ast.get('_eq_bindings', {})
    try:
        for name, val in bindings.items():
            sym = sympy.Symbol(name)
            if sym in expr.free_symbols:
                expr = expr.subs(sym, val)
        for name in list(_free_symbols(expr)):
            gv = _resolve_value(name, ast)
            if gv is not None:
                expr = expr.subs(sympy.Symbol(name), gv)
        with _timeout(SIMPLIFY_TIMEOUT_SEC):
            return expr.simplify()
    except Exception:
        return None

def _equal_under_simplify(a: sympy.Expr, b: sympy.Expr) -> bool:
    if a is None or b is None:
        return False
    try:
        with _timeout(SIMPLIFY_TIMEOUT_SEC):
            diff = sympy.simplify(a - b)
        if diff == 0:
            return True
        if diff.is_number:
            try:
                f = float(diff)
                return abs(f) < max(NUMERIC_ATOL, NUMERIC_TOL * max(abs(float(a)), abs(float(b)), 1.0))
            except (TypeError, ValueError):
                return False
        return False
    except Exception:
        return False

def _rule_7(ast: dict) -> list[dict]:
    issues = []
    bindings: dict[str, sympy.Expr] = ast.get('_eq_bindings', {})

    def _eval_text_in_scope(text: str) -> sympy.Expr | None:
        expr = _safe_parse(text, ast['scope_symbols'])
        return _eval_sympy_expr(expr, ast)

    def _value_of(eq_id: str, field: str) -> sympy.Expr | None:
        if eq_id not in ast['equations']:
            return None
        lhs_eq, rhs_eq, _, _ = ast['equations'][eq_id]
        target = {'value': rhs_eq, 'lhs': lhs_eq, 'rhs': rhs_eq}.get(field)
        return _eval_sympy_expr(target, ast)
    for chk in ast['checks']:
        kind = chk['kind']
        text = chk['expr_text']
        ln = chk['line_no']
        cid = chk['id']
        if kind == 'arith':
            m = ARITH_CHECK_RE.match(text)
            if not m:
                continue
            ref_id, field, op, rhs_text = (m.group(1), m.group(2), m.group(3), m.group(4))
            field = field or 'value'
            if ref_id in ast['equations']:
                lhs_val = _value_of(ref_id, field)
            else:
                lhs_val = _eval_text_in_scope(ref_id)
            rhs_val = _eval_text_in_scope(rhs_text)
            if lhs_val is None or rhs_val is None:
                continue
            try:
                if op == '==':
                    holds = _equal_under_simplify(lhs_val, rhs_val)
                elif op == '!=':
                    holds = not _equal_under_simplify(lhs_val, rhs_val)
                elif op in ('<', '<=', '>', '>='):
                    with _timeout(SIMPLIFY_TIMEOUT_SEC):
                        diff_simp = sympy.simplify(lhs_val - rhs_val)
                    if not diff_simp.is_number:
                        continue
                    fdiff = float(diff_simp)
                    holds = {'<': fdiff < -NUMERIC_ATOL, '<=': fdiff <= NUMERIC_ATOL, '>': fdiff > NUMERIC_ATOL, '>=': fdiff >= -NUMERIC_ATOL}[op]
                else:
                    continue
                if not holds:
                    issues.append(_new_issue('TE_E007', 7, 'error', ln, f'CHECK[{cid}] arith claim fails: {ref_id}.{field}={lhs_val} {op} {rhs_val} is False'))
            except Exception:
                continue
        elif kind == 'consistency':
            cm = re.match('^\\s*([a-zA-Z_]\\w*)(?:\\.(value|lhs|rhs))?\\s*==\\s*([a-zA-Z_]\\w*)(?:\\.(value|lhs|rhs))?\\s*$', text)
            if not cm:
                continue
            id_a, fa = (cm.group(1), cm.group(2) or 'value')
            id_b, fb = (cm.group(3), cm.group(4) or 'value')
            va = _value_of(id_a, fa)
            vb = _value_of(id_b, fb)
            if va is None or vb is None:
                continue
            if not _equal_under_simplify(va, vb):
                issues.append(_new_issue('TE_E007', 7, 'error', ln, f'CHECK[{cid}] consistency claim fails: {id_a}.{fa}={va} != {id_b}.{fb}={vb}'))
        elif kind == 'domain':
            val = _eval_text_in_scope(text)
            if val is None:
                continue
            if val is sympy.true or val == sympy.true or val is True:
                continue
            if val is sympy.false or val == sympy.false or val is False:
                issues.append(_new_issue('TE_E007', 7, 'error', ln, f'CHECK[{cid}] domain predicate evaluates False: {text}'))
        elif kind == 'bound':
            clauses = re.split('\\s+and\\s+', text)
            for clause in clauses:
                val = _eval_text_in_scope(clause)
                if val is None:
                    continue
                if val is sympy.false or val == sympy.false or val is False:
                    issues.append(_new_issue('TE_E007', 7, 'error', ln, f'CHECK[{cid}] bound clause False: {clause}'))
                    break
        elif kind == 'unit':
            um = re.match('^\\s*([a-zA-Z_]\\w*)\\.unit\\s*==\\s*(.+?)\\s*$', text)
            if not um:
                continue
            eq_id, expected = (um.group(1), um.group(2).strip())
            if eq_id not in ast['equations']:
                continue
            _, _, declared, _ = ast['equations'][eq_id]
            if declared is None:
                issues.append(_new_issue('TE_E007', 7, 'error', ln, f'CHECK[{cid}] unit claim references EQ[{eq_id}] which has no unit'))
                continue
            if _normalize_unit(declared) != _normalize_unit(expected):
                issues.append(_new_issue('TE_E007', 7, 'error', ln, f'CHECK[{cid}] unit claim {expected!r} != EQ[{eq_id}] declared {declared!r}'))
    return issues

def _rule_11_derivable(ast: dict) -> list[dict]:
    issues = []
    if ast['answer'] is None or ast['ans_line_no'] is None:
        return issues
    ans = ast['answer']
    bindings = ast.get('_eq_bindings', {})
    if not hasattr(ans, 'free_symbols'):
        return issues
    free = _free_symbols(ans)
    if not free:
        if ast['goal'] is not None and hasattr(ast['goal'], 'free_symbols'):
            goal_free = _free_symbols(ast['goal'])
            if len(goal_free) == 1:
                g_sym = next(iter(goal_free))
                if g_sym in bindings:
                    if not _equal_under_simplify(ans, bindings[g_sym]):
                        issues.append(_new_issue('TE_E011', 11, 'error', ast['ans_line_no'], f'ANS value {ans} does not match GOAL {g_sym} bound to {bindings[g_sym]} via EQ chain'))
                elif g_sym not in ast['given']:
                    issues.append(_new_issue('TE_E011', 11, 'error', ast['ans_line_no'], f'ANS value {ans} not derivable: GOAL symbol {g_sym!r} has no EQ binding and is not in GIVEN'))
        return issues
    unbound = []
    for name in free:
        if name in bindings:
            continue
        if name in ast['given']:
            continue
        unbound.append(name)
    if unbound:
        issues.append(_new_issue('TE_E011', 11, 'error', ast['ans_line_no'], f'ANS expression has unbound free symbols: {sorted(unbound)}'))
    return issues

def lint_full(trace_text: str, strict_hedging: bool=False) -> dict:
    structural = lint_structural(trace_text, strict_hedging=strict_hedging)
    issues = list(structural['issues'])
    ast = _build_ast(trace_text)
    issues.extend(_rule_4(ast))
    issues.extend(_rule_5(ast))
    issues.extend(_rule_6(ast))
    issues.extend(_rule_7(ast))
    issues.extend(_rule_11_derivable(ast))
    valid_struct = structural['valid_structural']
    valid_sem = not any((i['severity'] == 'error' and i['rule'] in (4, 5, 6, 7, 11) for i in issues if isinstance(i.get('rule'), int)))
    return {'valid': valid_struct and valid_sem, 'valid_structural': valid_struct, 'valid_semantic': valid_sem, 'n_lines': structural['n_lines'], 'tag_counts': structural['tag_counts'], 'issues': issues, 'ast_summary': {'n_given': len(ast['given']), 'n_eq': len(ast['equations']), 'n_check': len(ast['checks']), 'n_open': len(ast['open_ids']), 'n_resolved': len(ast['resolved']), 'ans_line': ast['ans_line_no']}}

def lint_file(path: str) -> dict:
    with open(path, 'r', encoding='utf-8') as f:
        return lint_full(f.read())
if __name__ == '__main__':
    import json, sys
    if len(sys.argv) < 2:
        print('usage: python3 tools/te_linter.py <trace_file>', file=sys.stderr)
        sys.exit(1)
    r = lint_file(sys.argv[1])
    print(json.dumps(r, indent=2, default=str))
