# What Survives Learned Symbolic Compression?

Reference methods, saved measurements, and figure code for the [public paper](https://telegrapher.ai/papers/what-survives-learned-symbolic-compression/what-survives-learned-symbolic-compression.pdf).

Start with a small example: the source says `y = x + 3`, while a self-consistent compressed trace changes it to `y = x + 4`. The affine closure comparison distinguishes those representations even when each solves its own equations consistently.

## Try the example

Python 3.10 or later is sufficient. These commands use only Python's standard library:

```sh
python example.py
python check_examples.py
python verify_integrity.py
```

The first command prints closure Jaccard `1.0` for the exact-code fixture and `0.16666666666666666` for the changed-source fixture. The second checks the bundled affine fixtures, deterministic world construction, and parsing of five constructed codec targets. It does not rerun the separate full trace linter. The third checks the distributed file hashes.

## What is included

| Directory | Contents |
|---|---|
| `methods/` | Original affine parser and finite closure, deterministic codec decoders and scorecard, controlled-world generator, and budget-aware target construction. |
| `data/oracle/` | Constructed fixtures and their saved fixture results. |
| `data/analysis/` | Saved rate–distortion summaries and model-scale comparisons. |
| `display_reproduction/` | The paper's three figures, their numerical inputs, standalone rendering code, and dependency pins. |

`example.py` and `check_examples.py` are small entry points added for this release. The four method modules and copied numerical files preserve the supplied bytes. The generated world in the software check is an illustration, not an additional reported experiment.

## Rebuild the figures

Install the display dependencies, then run the figure builder from this directory:

```sh
python -m pip install -r display_reproduction/requirements.txt
python display_reproduction/figures/build_figures.py
```

The renderer uses `times.ttf`, `timesbd.ttf`, and `consola.ttf` from the Windows font directory. On another system, set `PAPER_FONT_DIR` to a directory containing your own licensed copies. Font files are not distributed here. The included PDF and SVG figures can be viewed without installing dependencies or fonts.

These commands reproduce the displays from saved measurements. They do not train models, run hosted inference, or re-estimate the reported experiment statistics. Model weights, the full training/evaluation records, and the original full-linter environment are outside this package. Token-budget target construction also requires the caller to supply the study tokenizer's counter; the bundled example uses byte budgets.

## Version and source

This release accompanies the 22-page public paper whose PDF SHA-256 is `1aa4582c838dc77e099f116f667090aea06507d18a7109f8fe12238635c145f1`. Figure captions were checked against that public copy. The original frozen method modules are provided separately from their later host-specific launch scripts. The package contains no model-service configuration or credentials.

The local source material supplied no repository-wide redistribution license, so this package does not assign one. Third-party dependencies retain their own licenses.
