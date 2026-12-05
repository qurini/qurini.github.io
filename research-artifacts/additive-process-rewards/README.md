# Why Additive Process Rewards Wash Out in Group-Normalized Reinforcement Learning — and What It Takes to Measure It

Original analysis methods and published result displays for the [public eight-page paper](https://telegrapher.ai/papers/additive-process-rewards/additive-process-rewards.pdf).

## Start here

- `methods/token_offsets.py`: the original token-to-line mapping, verdict-to-offset conversion and uncentered offset application used in Section 6. A token belongs to the line where it starts. Pass/fail/uncheckable verdicts give offsets of +1, -1 and -rho; other lines get zero. Applying the offset requires a PyTorch tensor. These functions do not load a model or tokenizer.
- `methods/paired_bootstrap.py`: the original 10,000-resample paired bootstrap used by the probe analysis in Section 6. Its input is an aligned per-problem treatment-minus-baseline vector after averaging checkpoints within each condition. It reports a percentage-point mean, percentile intervals and the original bootstrap tail statistic. Multiple-comparison adjustment is a separate step in the study and is not performed by this function. The calculation conditions on the selected checkpoints; it does not resample training seeds.
- `results/published_table_2.csv`: the exact displayed values from Table 2, including reported standard deviations and paired confidence intervals. These are rounded published summaries, not per-problem observations. Empty fields mark the baseline's undefined self-contrast.
- `figures/published_figure_1.pdf`: the original vector display for Figure 1. It shows measured process-induced advantage shares and the specified bands; it is a saved display, not a figure-regeneration script.

The four method functions are extracted unchanged from the original study code. Small examples and checks supplied here use constructed inputs. The full training runner, model weights, original per-problem evaluations and raw reward-call records are not included.

## Run the examples

Python 3.12 was used for the checks. Install NumPy for the paired-bootstrap example:

```sh
python -m pip install -r requirements.txt
python example.py
```

To check the tensor offset path as well, install the additional PyTorch requirement:

```sh
python -m pip install -r requirements-token-example.txt
python check_examples.py
python verify_integrity.py
```

The example prints the score contrast for eight constructed problem-level observations and token offsets for a short constructed trace. Its output is not a result from the paper. The checks exercise line boundaries, verdict handling, masked offsets, the zero-coefficient identity path, and paired-bootstrap edge cases. They make no model or network calls.

## Source and interpretation

This package is bound to the public paper above, SHA-256 `651ec5cd8c8ded638f10977a5faed76896637d146d2fc17678261f23d363418b`. The token-offset functions map to Section 6's uncentered verifier-line token-offset intervention; the bootstrap maps to its paired probe analysis. Later centered/gated variants and separate-channel normalization implementations are outside this release. No result from a newer manuscript is added.

The study's bootstrap function accepts a nonempty, finite one-dimensional NumPy array. Pairing must already be correct; it cannot infer matching examples from unordered data. Passing non-finite values or an empty vector is outside that function's input contract.

No overall redistribution license has been assigned in this copy. Third-party dependencies remain governed by their own licenses.
