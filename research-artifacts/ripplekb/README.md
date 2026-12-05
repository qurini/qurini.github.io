# RippleKB: Finding What an Edit Changes Across Linked Documents

[Paper](https://telegrapher.ai/papers/ripplekb/ripplekb.pdf) · [Project](https://telegrapher.ai/research/ripplekb/)

This artifact provides saved aggregate results and the code that renders the paper's three figures.

## Contents

- `figures/figure_data.json`: construction-control recovery/recall pairs, thresholds and composition summaries.
- `figures/results_numbers.json`: primary results for 14 systems, their per-split aggregates, and saved source-cluster intervals.
- `results/secondary_numbers.json`: seven-family results after the paper's specified fence-removal transformation, kept separate from the primary response contract.
- `figures/specs/figure_1_task.json`: the paper's constructed explanatory example, not a benchmark item.
- `figures/make_*.py`: the task diagram, control comparison and primary-result display.

## Render the figures

Use Python 3.11 or newer. From this directory:

```sh
python -m pip install -r requirements-figures.txt
python render_figures.py
```

The command writes PDF, SVG and caption/source-field manifests beside the scripts. Scientific values retain their saved precision; the command does not resample intervals or make model calls. Captions follow the public paper.

The renderer uses Times New Roman and Consolas from the Windows font directory. On another platform, set `PAPER_FONT_DIR` to a directory containing licensed `times.ttf`, `timesbd.ttf` and `consola.ttf`; fonts are not distributed here.

The release supports inspection and figure reconstruction from aggregate exports. It does not contain the source-text corpus, benchmark constructor, exact response scorer, raw model responses or model weights, and therefore is not a full benchmark replay.

## Source and reuse

The numeric exports and plotting calculations derive from the study materials. Packaging retains the public-paper results while removing development metadata and adapting input references to the included files. No new redistribution license is assigned. Dependencies retain their own licenses.
