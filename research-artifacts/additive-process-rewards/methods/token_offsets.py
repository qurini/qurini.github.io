"""Original uncentered token-offset functions used by the public paper.

Extracted without changing their function bodies. No trainer or model is loaded.
"""
from __future__ import annotations

VERDICT_VALUES = {"pass": 1.0, "fail": -1.0}

def token_line_numbers(token_ids, tok) -> list[int]:
    """1-based line number each token STARTS on, via per-token decode +
    newline counting. Pure function; tokenizer-agnostic."""
    lines = []
    cur = 1
    for tid in token_ids:
        lines.append(cur)
        piece = tok.decode([int(tid)], skip_special_tokens=False)
        cur += piece.count("\n")
    return lines


def build_token_offsets(token_ids, line_verdicts: dict, tok,
                        rho_tok: float) -> list[float]:
    """Per-token offset v(line_of(t)) for ONE completion. `line_verdicts`
    is the linter's {line_no(int or str): 'pass'|'fail'|'uncheckable'} map
    (JSON round-trips can stringify keys — normalized here)."""
    verdicts = {int(k): v for k, v in (line_verdicts or {}).items()}
    out = []
    for line in token_line_numbers(token_ids, tok):
        v = verdicts.get(line)
        if v is None:
            out.append(0.0)
        elif v == "uncheckable":
            out.append(-rho_tok)
        else:
            out.append(VERDICT_VALUES.get(v, 0.0))
    return out


def apply_aline(advantages, offsets, gamma_tok: float, completion_mask):
    """A_{i,t} = A_i + gamma_tok * offsets, masked. gamma_tok==0 returns the
    input advantages object UNCHANGED (bit-for-bit vanilla path — the parent
    loss then takes its (B,) branch)."""
    if gamma_tok == 0.0:
        return advantages
    return advantages.unsqueeze(1) + gamma_tok * offsets * completion_mask
