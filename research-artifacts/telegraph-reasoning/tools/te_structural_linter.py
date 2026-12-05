from __future__ import annotations
import re
from typing import Any
TAG_PATTERNS: dict[str, re.Pattern] = {'GIVEN_HEADER': re.compile('^\\s*GIVEN:\\s*$'), 'GIVEN_LINE': re.compile('^\\s+(?P<name>[a-zA-Z_][\\w]*)\\s*:=\\s*(?P<rhs>.+?)(?:\\s*\\[(?P<unit>[^\\]]+)\\])?\\s*$'), 'GOAL': re.compile('^\\s*GOAL:\\s*(?P<expr>.+?)(?:\\s*\\[(?P<unit>[^\\]]+)\\])?\\s*$'), 'STEP': re.compile('^\\s*STEP\\[(?P<id>[a-zA-Z_][\\w]*)\\]:\\s*(?P<payload>.+)(?:\\s+from\\s+(?P<refs>[a-zA-Z_][\\w]*(?:\\s*,\\s*[a-zA-Z_][\\w]*)*))?\\s*$'), 'EQ': re.compile('^\\s*EQ\\[(?P<id>[a-zA-Z_][\\w]*)\\]:\\s*(?P<lhs>.+?)\\s*=\\s*(?P<rhs>.+?)(?:\\s*\\[(?P<unit>[^\\]]+)\\])?\\s*$'), 'CHECK': re.compile('^\\s*CHECK\\[(?P<id>[a-zA-Z_][\\w]*)\\]:\\s*(?P<kind>arith|unit|domain|consistency|bound)\\s*:\\s*(?P<expr>.+?)\\s*$'), 'OPEN': re.compile('^\\s*OPEN\\[(?P<id>[a-zA-Z_][\\w]*)\\]:\\s*(?P<subgoal>.+?)\\s*$'), 'RESOLVE': re.compile('^\\s*RESOLVE\\[(?P<id>[a-zA-Z_][\\w]*)\\]:\\s*by\\s+(?P<by>[a-zA-Z_][\\w\\.]*)\\s*$'), 'ANS': re.compile('^\\s*ANS:\\s*(?P<expr>.+?)(?:\\s*\\[(?P<unit>[^\\]]+)\\])?\\s*$')}
ID_REF_RE = re.compile('\\b([a-zA-Z_][\\w]*)(?:\\.(lhs|rhs|value|unit))?\\b')
BANNED_HEDGING = ['i think', 'i believe', 'maybe', 'let me reconsider', 'actually,', 'wait,', 'hmm', "i'm not sure", 'perhaps', 'presumably']

def _new_issue(code: str, rule: int, severity: str, line_no: int, message: str, **details) -> dict[str, Any]:
    return {'code': code, 'rule': rule, 'severity': severity, 'line_no': line_no, 'message': message, 'details': details}

def _classify_line(line: str) -> tuple[str | None, dict | None]:
    for tag, pat in TAG_PATTERNS.items():
        m = pat.match(line)
        if m:
            return (tag, m.groupdict())
    return (None, None)

def lint_structural(trace_text: str, strict_hedging: bool=False) -> dict[str, Any]:
    lines = trace_text.splitlines()
    issues: list[dict] = []
    classified: list[tuple[str | None, dict | None]] = []
    for i, raw in enumerate(lines, start=1):
        if not raw.strip():
            classified.append(('BLANK', None))
            continue
        tag, gd = _classify_line(raw)
        if tag is None:
            issues.append(_new_issue('TE_E010', 10, 'error', i, f'untagged line in body: {raw[:80]!r}'))
            classified.append((None, None))
        else:
            classified.append((tag, gd))
    given_header_lines = [i + 1 for i, (t, _) in enumerate(classified) if t == 'GIVEN_HEADER']
    given_lines = [i + 1 for i, (t, _) in enumerate(classified) if t == 'GIVEN_LINE']
    goal_lines = [i + 1 for i, (t, _) in enumerate(classified) if t == 'GOAL']
    ans_lines = [i + 1 for i, (t, _) in enumerate(classified) if t == 'ANS']
    if not given_header_lines:
        issues.append(_new_issue('TE_E001a', 1, 'error', 1, 'missing GIVEN: header'))
    elif len(given_header_lines) > 1:
        issues.append(_new_issue('TE_E001c', 1, 'error', given_header_lines[1], f'multiple GIVEN: headers at lines {given_header_lines}'))
    if not given_lines:
        issues.append(_new_issue('TE_E001a', 1, 'error', given_header_lines[0] if given_header_lines else 1, 'GIVEN block has no entries'))
    if len(goal_lines) != 1:
        issues.append(_new_issue('TE_E001c', 1, 'error', goal_lines[0] if goal_lines else 1, f'expected exactly 1 GOAL line; got {len(goal_lines)}'))
    if len(ans_lines) != 1:
        issues.append(_new_issue('TE_E001c', 1, 'error', ans_lines[-1] if ans_lines else len(lines), f'expected exactly 1 ANS line; got {len(ans_lines)}'))
    elif ans_lines:
        ans_no = ans_lines[0]
        for i in range(ans_no, len(classified)):
            t = classified[i][0]
            if t and t != 'BLANK':
                issues.append(_new_issue('TE_E001d', 1, 'error', i + 1, 'ANS is not the last non-blank line'))
                break
    if given_header_lines and goal_lines:
        if goal_lines[0] < given_header_lines[0]:
            issues.append(_new_issue('TE_E001b', 1, 'error', goal_lines[0], 'GOAL appears before GIVEN'))
        if given_lines and goal_lines[0] < max(given_lines):
            issues.append(_new_issue('TE_E001b', 1, 'error', goal_lines[0], 'GOAL appears before end of GIVEN block'))
    if goal_lines and ans_lines and (ans_lines[0] < goal_lines[0]):
        issues.append(_new_issue('TE_E001b', 1, 'error', ans_lines[0], 'ANS appears before GOAL'))
    seen_ids: dict[str, int] = {}
    for i, (tag, gd) in enumerate(classified):
        if tag in ('STEP', 'EQ', 'CHECK', 'OPEN') and gd:
            iid = gd.get('id')
            if iid:
                if iid in seen_ids:
                    issues.append(_new_issue('TE_E002', 2, 'error', i + 1, f'duplicate ID {iid!r} (first seen on line {seen_ids[iid]})'))
                else:
                    seen_ids[iid] = i + 1
        if tag == 'GIVEN_LINE' and gd:
            name = gd.get('name')
            if name:
                if name in seen_ids:
                    issues.append(_new_issue('TE_E002', 2, 'error', i + 1, f'duplicate ID {name!r} (first seen on line {seen_ids[name]})'))
                else:
                    seen_ids[name] = i + 1
    defined_ids: set[str] = set()
    for i, (tag, gd) in enumerate(classified):
        if tag == 'GIVEN_LINE' and gd:
            name = gd.get('name')
            if name:
                defined_ids.add(name)
    DOTTED_REF_RE = re.compile('\\b([a-zA-Z_][\\w]*)\\.(lhs|rhs|value|unit)\\b')
    PLAIN_ID_LIST_RE = re.compile('\\b([a-zA-Z_][\\w]*)\\b')
    for i, (tag, gd) in enumerate(classified):
        if not tag or tag == 'BLANK' or (not gd):
            continue
        ref_sources: list[tuple[str, str, str]] = []
        if tag == 'STEP' and gd.get('refs'):
            ref_sources.append(('from', gd['refs'], 'plain_id_list'))
        if tag == 'CHECK' and gd.get('expr'):
            ref_sources.append(('expr', gd['expr'], 'dotted_only'))
        if tag == 'RESOLVE' and gd.get('by'):
            ref_sources.append(('by', gd['by'], 'plain_id_list'))
        for field, text, mode in ref_sources:
            if mode == 'dotted_only':
                refs_to_check = [m.group(1) for m in DOTTED_REF_RE.finditer(text)]
            else:
                refs_to_check = [m.group(1).strip() for m in PLAIN_ID_LIST_RE.finditer(text)]
                refs_to_check = [r for r in refs_to_check if r not in {'value', 'lhs', 'rhs', 'unit'}]
            for ref_id in refs_to_check:
                if re.fullmatch('\\d+(\\.\\d+)?([eE][+-]?\\d+)?', ref_id):
                    continue
                if ref_id in defined_ids:
                    continue
                issues.append(_new_issue('TE_E003', 3, 'error', i + 1, f'reference to undefined or forward ID {ref_id!r} in {field} of {tag}'))
        if tag in ('STEP', 'EQ', 'CHECK', 'OPEN') and gd.get('id'):
            defined_ids.add(gd['id'])
        if tag == 'EQ' and gd.get('lhs'):
            lhs = gd['lhs'].strip()
            if re.fullmatch('[a-zA-Z_][\\w]*', lhs):
                defined_ids.add(lhs)
    open_ids: set[str] = set()
    resolved_open: set[str] = set()
    for tag, gd in classified:
        if tag == 'OPEN' and gd:
            open_ids.add(gd['id'])
        if tag == 'RESOLVE' and gd:
            resolved_open.add(gd['id'])
    unresolved = open_ids - resolved_open
    if unresolved and ans_lines:
        issues.append(_new_issue('TE_E008', 8, 'error', ans_lines[0], f'unresolved OPEN ids at ANS: {sorted(unresolved)}'))
    if ans_lines:
        ans_idx = ans_lines[0] - 1
        ans_match = classified[ans_idx][1]
        if not ans_match or not ans_match.get('expr') or (not ans_match['expr'].strip()):
            issues.append(_new_issue('TE_E011', 11, 'error', ans_lines[0], 'ANS expression is empty'))
    text_lower = trace_text.lower()
    severity = 'error' if strict_hedging else 'warn'
    code = 'TE_E012' if strict_hedging else 'TE_W012'
    for token in BANNED_HEDGING:
        if token in text_lower:
            for i, raw in enumerate(lines, start=1):
                if token in raw.lower():
                    issues.append(_new_issue(code, 12, severity, i, f'banned hedging token {token!r}'))
                    break
    tag_counts: dict[str, int] = {}
    for tag, _ in classified:
        if tag and tag != 'BLANK':
            tag_counts[tag] = tag_counts.get(tag, 0) + 1
    valid_structural = not any((it['severity'] == 'error' for it in issues))
    return {'valid_structural': valid_structural, 'n_lines': len(lines), 'tag_counts': tag_counts, 'issues': issues}

def lint_file(path: str) -> dict:
    with open(path, 'r', encoding='utf-8') as f:
        return lint_structural(f.read())
if __name__ == '__main__':
    import json
    import sys
    if len(sys.argv) < 2:
        print('usage: python3 tools/te_structural_linter.py <trace_file>', file=sys.stderr)
        sys.exit(1)
    result = lint_file(sys.argv[1])
    print(json.dumps(result, indent=2))
