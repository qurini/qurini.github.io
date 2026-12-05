"""Deterministic Telegraph Reasoning to Natural Program conversion.

Converts tagged trace lines and retains a map from trace IDs to numbered
Natural Program steps for localization.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT))

from tools.te_structural_linter import _classify_line


def _format_unit(unit: str | None) -> str:
    """Render a unit annotation as a parenthetical NP suffix."""
    if not unit:
        return ""
    return f" ({unit.strip()})"


def convert_te_to_np(trace_text: str) -> tuple[str, dict[str, int]]:
    """Convert a TE trace to Natural Program format. Returns
    (np_text, id_to_step_number_map)."""
    lines = trace_text.splitlines()
    out_lines: list[str] = []
    id_to_step: dict[str, int] = {}
    step_counter = 0
    in_given = False

    for raw in lines:
        if not raw.strip():
            out_lines.append("")
            continue
        tag, gd = _classify_line(raw)
        if tag == "GIVEN_HEADER":
            out_lines.append("Given:")
            in_given = True
            continue
        if tag == "GIVEN_LINE" and gd:
            name = gd.get("name", "")
            rhs = gd.get("rhs", "")
            unit = gd.get("unit")
            out_lines.append(f"  {name} = {rhs}{_format_unit(unit)}")
            continue
        if tag == "GOAL" and gd:
            in_given = False
            expr = gd.get("expr", "")
            unit = gd.get("unit")
            out_lines.append(f"Goal: find {expr}{_format_unit(unit)}")
            continue
        if tag == "STEP" and gd:
            step_counter += 1
            sid = gd.get("id", "")
            id_to_step[sid] = step_counter
            payload = (gd.get("payload") or "").strip()
            refs = (gd.get("refs") or "").strip()
            line = f"Step {step_counter}: {payload}"
            if refs:
                line += f" [using {refs}]"
            out_lines.append(line)
            continue
        if tag == "EQ" and gd:
            step_counter += 1
            eid = gd.get("id", "")
            id_to_step[eid] = step_counter
            lhs = gd.get("lhs", "").strip()
            rhs = gd.get("rhs", "").strip()
            unit = gd.get("unit")
            out_lines.append(f"Step {step_counter}: compute {lhs} = {rhs}{_format_unit(unit)}")
            continue
        if tag == "CHECK" and gd:
            kind = gd.get("kind", "")
            cid = gd.get("id", "")
            id_to_step[cid] = step_counter  # CHECKs anchor to the most recent step
            expr = gd.get("expr", "").strip()
            if kind == "arith":
                # Replace `==` with `equals`, `!=` with `does not equal`
                expr_text = re.sub(r"\s*==\s*", " equals ", expr)
                expr_text = re.sub(r"\s*!=\s*", " does not equal ", expr_text)
                out_lines.append(f"Verify: {expr_text}")
            elif kind == "unit":
                m = re.match(r"^\s*([a-zA-Z_]\w*)\.unit\s*==\s*(.+?)\s*$", expr)
                if m:
                    out_lines.append(f"Verify: {m.group(1)} has unit {m.group(2)}")
                else:
                    out_lines.append(f"Verify: {expr}")
            elif kind == "domain":
                out_lines.append(f"Verify: {expr} (domain check)")
            elif kind == "consistency":
                out_lines.append(f"Verify: {expr} (consistency)")
            elif kind == "bound":
                out_lines.append(f"Verify: {expr}")
            else:
                out_lines.append(f"Verify: {expr}")
            continue
        if tag == "OPEN" and gd:
            oid = gd.get("id", "")
            id_to_step[oid] = step_counter
            out_lines.append(f"Subgoal: {gd.get('subgoal', '')}")
            continue
        if tag == "RESOLVE" and gd:
            ref = (gd.get("by") or "").strip()
            ref_step = id_to_step.get(ref, "?")
            out_lines.append(f"Resolve subgoal by step {ref_step}")
            continue
        if tag == "ANS" and gd:
            expr = gd.get("expr", "").strip()
            unit = gd.get("unit")
            out_lines.append(f"Final answer: {expr}{_format_unit(unit)}")
            continue
        # Untagged or unrecognized — preserve as-is (rule-10 violations)
        out_lines.append(raw)

    return "\n".join(out_lines), id_to_step


def map_np_step_to_te_line(step_num: int, te_trace: str, id_to_step: dict[str, int]) -> int | None:
    """Reverse-map an NP step number back to the TE trace's 1-indexed line.
    Used for E5 localization metric — when M3 says "Step 7 has an error",
    we need to know which TE line that corresponds to."""
    # Find which TE id maps to this step
    for tid, sn in id_to_step.items():
        if sn == step_num:
            # Find that id's line in the trace
            pat = re.compile(rf"^\s*(?:STEP|EQ|CHECK|OPEN|RESOLVE)\[{re.escape(tid)}\]")
            for i, raw in enumerate(te_trace.splitlines(), start=1):
                if pat.match(raw):
                    return i
    return None


if __name__ == "__main__":
    import json
    if len(sys.argv) < 2:
        print("usage: python3 tools/np_format_converter.py <trace_file>", file=sys.stderr)
        sys.exit(1)
    with open(sys.argv[1]) as f:
        text = f.read()
    np_text, id_to_step = convert_te_to_np(text)
    print(np_text)
    print()
    print("# id_to_step:", json.dumps(id_to_step, indent=2))
