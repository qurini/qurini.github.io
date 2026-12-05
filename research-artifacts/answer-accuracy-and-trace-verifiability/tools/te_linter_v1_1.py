from __future__ import annotations
import re
from typing import Any
import sympy
from tools import te_linter as _v1
from tools.te_linter import _safe_parse, NUMERIC_TOL, NUMERIC_ATOL
VERIFIED = 'VERIFIED'
PARTIAL = 'PARTIAL'
INVALID = 'INVALID'
_FN_DEF = re.compile('^\\s+(?P<name>[a-zA-Z_]\\w*)\\s*\\((?P<args>[^)]*)\\)\\s*:=\\s*(?P<rhs>.+?)\\s*$')
_RESOLVE_MULTI = re.compile('^\\s*RESOLVE\\[(?P<id>[a-zA-Z_]\\w*)\\]:\\s*by\\s+(?P<refs>[a-zA-Z_]\\w*(?:\\s*,\\s*[a-zA-Z_]\\w*)*)\\s*$')
_RESOLVE_PROSE = re.compile('^\\s*RESOLVE\\[(?P<id>[a-zA-Z_]\\w*)\\]:\\s*by\\s+(?P<text>.+?)\\s*$')
_EQ_REL = re.compile('^\\s*EQ\\[(?P<id>[a-zA-Z_]\\w*)\\]:\\s*(?P<body>.+?)\\s*$')
_REL_OPS = ['<=', '>=', '!=', '==', '<', '>']
_REL_SPLIT = re.compile('(<=|>=|!=|==|<|>)')
_IMPLICATION = re.compile('=+>|<=+>|<-|->|⇒|⟹|→')

def _issue(code, rule, sev, ln, msg, **d):
    return {'code': code, 'rule': rule, 'severity': sev, 'line_no': ln, 'message': msg, 'details': d}

def _is_expr(x) -> bool:
    return isinstance(x, sympy.Basic)

def _free_syms(x) -> set:
    return {str(s) for s in x.free_symbols} if _is_expr(x) else set()
_TAG_HEAD = re.compile('^\\s*(GIVEN:|GOAL:|STEP\\[|EQ\\[|CHECK\\[|OPEN\\[|RESOLVE\\[|ANS:)')
_EMPTY_TAG = re.compile('^(?P<indent>\\s*)(?P<tag>STEP\\[[^\\]]*\\]:|EQ\\[[^\\]]*\\]:|CHECK\\[[^\\]]*\\]:|OPEN\\[[^\\]]*\\]:)\\s*$')

def _indent(s: str) -> int:
    return len(s) - len(s.lstrip())

def preprocess_join(trace_text: str) -> tuple[str, int]:
    lines = trace_text.splitlines()
    out: list[str] = []
    n = 0
    i = 0
    while i < len(lines):
        cur = lines[i]
        m = _EMPTY_TAG.match(cur)
        if m and i + 1 < len(lines):
            nxt = lines[i + 1]
            if nxt.strip() and _indent(nxt) > _indent(cur) and (not _TAG_HEAD.match(nxt)):
                out.append(f'{cur.rstrip()} {nxt.strip()}')
                n += 1
                i += 2
                continue
        out.append(cur)
        i += 1
    return ('\n'.join(out), n)
_STEP_BIND = re.compile('^\\s*STEP\\[[^\\]]*\\]:\\s*(?:let\\s+|Let\\s+)?(?P<name>[a-zA-Z_]\\w*)\\s*(?::=|=)\\s*(?P<rhs>.+?)\\s*$')

def _collect_bindings(lines: list[str], ast: dict) -> tuple[set[str], dict]:
    declared: set[str] = set(ast.get('given', {}))
    bindings: dict[str, Any] = {}
    ground: dict = {sympy.Symbol(nm): e for nm, e in ast.get('given', {}).items() if _is_expr(e) and (not e.free_symbols)}
    for nm, e in ast.get('given', {}).items():
        bindings[nm] = e if _is_expr(e) else None
    for raw in lines:
        m = _STEP_BIND.match(raw)
        if m:
            nm = m.group('name')
            declared.add(nm)
            bindings[nm] = _safe_parse(m.group('rhs'), {})
    for eid, names in ast.get('eq_lhs_names', {}).items():
        if names and len(names) == 1:
            nm = names[0]
            declared.add(nm)
            lhs, rhs, unit, ln = ast['equations'].get(eid, (None, None, None, 0))
            if nm not in bindings or bindings[nm] is None:
                bindings[nm] = rhs
    for _ in range(10):
        changed = False
        for nm, rhs in bindings.items():
            sym = sympy.Symbol(nm)
            if sym in ground or not _is_expr(rhs):
                continue
            try:
                with _v1._timeout(_v1.SIMPLIFY_TIMEOUT_SEC):
                    val = rhs.subs(ground).simplify()
            except Exception:
                continue
            if _is_expr(val) and (not val.free_symbols) and val.is_finite and val.is_real:
                ground[sym] = val
                changed = True
        if not changed:
            break
    return (declared, ground)

def _eval_ground(expr, scope_vals: dict) -> sympy.Expr | None:
    if not _is_expr(expr):
        return None
    try:
        with _v1._timeout(_v1.SIMPLIFY_TIMEOUT_SEC):
            e = expr.subs(scope_vals) if scope_vals else expr
            e = e.simplify()
    except Exception:
        return None
    if not _is_expr(e) or e.free_symbols:
        return None
    if not e.is_finite:
        return None
    if e.is_real is False:
        return None
    if e.is_real is None:
        return None
    return e

def check_relation(body: str, scope_syms: dict, scope_vals: dict) -> tuple[str, str]:
    parts = _REL_SPLIT.split(body)
    if len(parts) < 3:
        return ('notrel', 'no relational operator')
    operands = [p.strip() for p in parts[0::2]]
    ops = [p.strip() for p in parts[1::2]]
    if '!=' in ops and len(ops) > 1:
        return (INVALID, 'chained != not permitted (single binary only)')

    def _dir(op):
        if op in ('<', '<='):
            return 'lt'
        if op in ('>', '>='):
            return 'gt'
        return op
    dirs = {_dir(o) for o in ops if o in ('<', '<=', '>', '>=')}
    if 'lt' in dirs and 'gt' in dirs:
        return (INVALID, 'direction-changing chain (e.g. a<b>c) not permitted')
    exprs = []
    for od in operands:
        e = _safe_parse(od, scope_syms)
        if not _is_expr(e):
            return (INVALID, f'unparseable operand {od!r}')
        undeclared = _free_syms(e) - set(scope_syms)
        if undeclared:
            return (INVALID, f'undeclared variable(s) {sorted(undeclared)} (INVALID, not UNCHECKABLE)')
        exprs.append(e)
    saw_uncheckable = False
    for k, op in enumerate(ops):
        lhs = _eval_ground(exprs[k], scope_vals)
        rhs = _eval_ground(exprs[k + 1], scope_vals)
        if lhs is None or rhs is None:
            saw_uncheckable = True
            continue
        rel = {'<': sympy.Lt, '<=': sympy.Le, '>': sympy.Gt, '>=': sympy.Ge, '!=': sympy.Ne, '==': sympy.Eq}[op]
        try:
            with _v1._timeout(_v1.SIMPLIFY_TIMEOUT_SEC):
                if lhs.is_rational and rhs.is_rational:
                    truth = bool(rel(lhs, rhs))
                else:
                    fl, fr = (float(lhs), float(rhs))
                    if op in ('==',):
                        truth = abs(fl - fr) <= NUMERIC_ATOL + NUMERIC_TOL * abs(fr)
                    elif op in ('!=',):
                        truth = abs(fl - fr) > NUMERIC_ATOL + NUMERIC_TOL * abs(fr)
                    else:
                        truth = bool(rel(sympy.Float(fl), sympy.Float(fr)))
        except Exception:
            saw_uncheckable = True
            continue
        if truth is False:
            return (INVALID, f'relation false: {exprs[k]} {op} {exprs[k + 1]}')
    if saw_uncheckable:
        return (UNCHECKABLE, 'declared-but-non-ground / singular / complex / indeterminate')
    return ('checked', 'all conjuncts definitely true')
UNCHECKABLE = 'UNCHECKABLE'

def _classify_check(chk: dict, ast: dict) -> str:
    text = chk.get('expr_text', '')
    kind = chk.get('kind')
    if kind not in ('arith', 'consistency'):
        return UNCHECKABLE
    m = _v1.ARITH_CHECK_RE.match(text)
    if not m:
        return UNCHECKABLE
    ref_id, field, op, rhs_text = (m.group(1), m.group(2) or 'value', m.group(3), m.group(4))

    def _value_of(eid, fld):
        if eid not in ast.get('equations', {}):
            return _v1._eval_sympy_expr(_safe_parse(eid, ast.get('scope_symbols', {})), ast)
        lhs_eq, rhs_eq, _, _ = ast['equations'][eid]
        target = {'value': rhs_eq, 'lhs': lhs_eq, 'rhs': rhs_eq}.get(fld)
        return _v1._eval_sympy_expr(target, ast)
    lhs_val = _value_of(ref_id, field)
    rhs_val = _v1._eval_sympy_expr(_safe_parse(rhs_text, ast.get('scope_symbols', {})), ast)

    def _ground(v):
        return _is_expr(v) and (not v.free_symbols) and v.is_finite and v.is_real
    if not (_ground(lhs_val) and _ground(rhs_val)):
        return UNCHECKABLE
    try:
        if op == '==':
            holds = _v1._equal_under_simplify(lhs_val, rhs_val)
        elif op == '!=':
            holds = not _v1._equal_under_simplify(lhs_val, rhs_val)
        else:
            with _v1._timeout(_v1.SIMPLIFY_TIMEOUT_SEC):
                d = float(sympy.simplify(lhs_val - rhs_val))
            holds = {'<': d < -_v1.NUMERIC_ATOL, '<=': d <= _v1.NUMERIC_ATOL, '>': d > _v1.NUMERIC_ATOL, '>=': d >= -_v1.NUMERIC_ATOL}[op]
    except Exception:
        return UNCHECKABLE
    return 'checked' if holds else 'failed'

def _classify_equation(eid: str, ast: dict) -> str:
    lhs, rhs, unit, ln = ast['equations'].get(eid, (None, None, None, 0))
    if not _is_expr(rhs):
        return UNCHECKABLE
    rv = _v1._eval_sympy_expr(rhs, ast)
    if not (_is_expr(rv) and (not rv.free_symbols) and rv.is_finite and rv.is_real):
        return UNCHECKABLE
    return 'checked'

def _collect_fn_defs(lines: list[str]) -> tuple[dict, list[dict]]:
    defs: dict[str, tuple[list[str], str]] = {}
    issues: list[dict] = []
    for i, raw in enumerate(lines, start=1):
        m = _FN_DEF.match(raw)
        if not m:
            continue
        name = m.group('name')
        args = [a.strip() for a in m.group('args').split(',') if a.strip()]
        rhs = m.group('rhs').strip()
        if not args:
            issues.append(_issue('TE_E014', 1, 'error', i, f'fn-def {name} has zero args'))
            continue
        e = _safe_parse(rhs, {a: sympy.Symbol(a) for a in args})
        if not _is_expr(e):
            issues.append(_issue('TE_E014', 1, 'error', i, f'fn-def {name} RHS unparseable'))
            continue
        free = _free_syms(e)
        if name in free:
            issues.append(_issue('TE_E015', 1, 'error', i, f'fn-def {name} is directly recursive'))
            continue
        defs[name] = (args, rhs)

    def _cycle(start, seen):
        _, rhs = defs[start]
        e = _safe_parse(rhs, {})
        refs = _free_syms(e) & set(defs)
        for r in refs:
            if r in seen or _cycle(r, seen | {r}):
                return True
        return False
    for nm in list(defs):
        if _cycle(nm, {nm}):
            issues.append(_issue('TE_E015', 1, 'error', 0, f'fn-def {nm} is indirectly recursive'))
            del defs[nm]
    return (defs, issues)

def _is_relational(body: str) -> bool:
    if _IMPLICATION.search(body):
        return False
    return bool(_REL_SPLIT.search(body))

def lint_v1_1(trace_text: str) -> dict[str, Any]:
    from tools.te_structural_linter import TAG_PATTERNS as TP
    joined, n_joins = preprocess_join(trace_text)
    lines = joined.splitlines()
    issues: list[dict] = []
    n_checked = n_uncheckable = n_failed = 0
    fn_defs, fn_issues = _collect_fn_defs(lines)
    issues.extend(fn_issues)
    ast = _v1._build_ast(joined)
    declared, given_vals = _collect_bindings(lines, ast)
    scope_syms = {nm: sympy.Symbol(nm) for nm in declared}
    for _, (args, _) in fn_defs.items():
        scope_syms.update({a: sympy.Symbol(a) for a in args})
    given_names = set(ast.get('given', {}))
    for nm, (args, rhs) in list(fn_defs.items()):
        e = _safe_parse(rhs, {a: sympy.Symbol(a) for a in args})
        free = _free_syms(e)
        bad = free - set(args) - given_names
        if bad:
            issues.append(_issue('TE_E014', 1, 'error', 0, f'fn-def {nm} RHS uses out-of-scope {sorted(bad)}'))
    open_ids: set[str] = set()
    resolved_ok: set[str] = set()
    defined_ids: set[str] = set()
    ext_lines: set[int] = set()
    for i, raw in enumerate(lines, start=1):
        if not raw.strip():
            continue
        if _FN_DEF.match(raw):
            defined_ids.add(_FN_DEF.match(raw).group('name'))
            ext_lines.add(i)
            continue
        tag = next((t for t, p in TP.items() if p.match(raw)), None)
        if tag == 'OPEN':
            oid = TP['OPEN'].match(raw).group('id')
            open_ids.add(oid)
            defined_ids.add(oid)
            continue
        mm, mpr = (_RESOLVE_MULTI.match(raw), _RESOLVE_PROSE.match(raw))
        if mm or mpr:
            ext_lines.add(i)
            rid = (mm or mpr).group('id')
            if rid not in open_ids:
                issues.append(_issue('TE_E013', 8, 'error', i, f'RESOLVE[{rid}] has no matching OPEN[{rid}]'))
                continue
            if mm:
                refs = [r.strip() for r in mm.group('refs').split(',')]
                dangling = [r for r in refs if r not in defined_ids and r not in ast.get('equations', {})]
                if dangling:
                    issues.append(_issue('TE_E013', 8, 'error', i, f'RESOLVE[{rid}] dangling ref(s) {dangling}'))
                else:
                    resolved_ok.add(rid)
            else:
                resolved_ok.add(rid)
                n_uncheckable += 1
            continue
        meq = _EQ_REL.match(raw)
        if meq:
            body = meq.group('body')
            if meq.group('id'):
                defined_ids.add(meq.group('id'))
            if _is_relational(body):
                ext_lines.add(i)
                verdict, reason = check_relation(body, scope_syms, given_vals)
                if verdict == INVALID:
                    issues.append(_issue('TE_E016', 6, 'error', i, f'relation INVALID: {reason}'))
                    n_failed += 1
                elif verdict == UNCHECKABLE:
                    n_uncheckable += 1
                else:
                    n_checked += 1
                continue
        if tag is not None:
            gd = TP[tag].match(raw).groupdict()
            if gd.get('id'):
                defined_ids.add(gd['id'])
            continue
        issues.append(_issue('TE_E010', 10, 'error', i, f'untagged line in body: {raw.strip()[:80]!r}'))
        n_failed += 1
    unresolved = open_ids - resolved_ok
    if unresolved:
        issues.append(_issue('TE_E008', 8, 'error', 0, f'unresolved OPEN ids: {sorted(unresolved)}'))
    v1_report = _v1.lint_full(joined)
    ast = _v1._build_ast(joined)
    _v1._rule_4(ast)
    _v1._rule_5(ast)
    _v1._rule_6(ast)
    _v1._rule_7(ast)
    v1_err_lines = set()
    for it in v1_report['issues']:
        if it.get('severity') != 'error':
            continue
        code = it.get('code', '')
        if code == 'TE_E010' and it.get('line_no') in ext_lines:
            continue
        if code == 'TE_E008':
            continue
        issues.append({**it, 'source': 'v1'})
        v1_err_lines.add(it.get('line_no'))
    for chk in ast.get('checks', []):
        cls = _classify_check(chk, ast)
        if cls == 'checked':
            n_checked += 1
        elif cls == 'failed':
            n_failed += 1
        else:
            n_uncheckable += 1
    for eid, (l, r, u, ln) in ast.get('equations', {}).items():
        if ln in v1_err_lines:
            n_failed += 1
            continue
        cls = _classify_equation(eid, ast)
        if cls == 'checked':
            n_checked += 1
        else:
            n_uncheckable += 1
    n_claims = n_checked + n_uncheckable + n_failed
    has_claims = n_claims > 0
    if any((it['severity'] == 'error' for it in issues)) or n_failed > 0:
        verdict = INVALID
    elif not has_claims:
        verdict = PARTIAL
    elif n_uncheckable > 0:
        verdict = PARTIAL
    else:
        verdict = VERIFIED
    denom = n_checked + n_uncheckable
    checked_claim_fraction = round(n_checked / denom, 4) if denom else 0.0
    return {'verdict': verdict, 'has_claims': has_claims, 'checked_claim_fraction': checked_claim_fraction, 'has_uncheckable': n_uncheckable > 0, 'n_claims': n_claims, 'n_checked': n_checked, 'n_uncheckable': n_uncheckable, 'n_failed': n_failed, 'n_joins': n_joins, 'issues': issues}
