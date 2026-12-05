"""Original paired bootstrap calculation for the public paper's probe analysis.

Input d contains one treatment-minus-baseline difference per aligned problem,
after averaging the selected checkpoints within each condition. This function
does not perform multiple-comparison adjustment or a seed-level bootstrap.
"""
from __future__ import annotations

import numpy as np

N_BOOT = 10_000

def paired_stats(d: np.ndarray, rng, alphas=(0.05,)) -> dict:
    idx = rng.integers(0, len(d), size=(N_BOOT, len(d)))
    means = d[idx].mean(axis=1)
    p = 2 * min(float(np.mean(means <= 0)), float(np.mean(means >= 0)))
    out = {"mean_pp": round(100 * float(d.mean()), 3),
           "p_boot": round(min(p, 1.0), 5)}
    for a in alphas:
        out[f"ci{int((1-a)*1000)/10}_pp"] = [
            round(100 * float(np.quantile(means, q)), 3)
            for q in (a / 2, 1 - a / 2)]
    return out
