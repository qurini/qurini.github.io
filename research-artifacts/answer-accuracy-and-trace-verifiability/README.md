# Measuring Answer Accuracy and Trace Verifiability in Mathematical Reasoning

[Paper](https://telegrapher.ai/papers/answer-accuracy-and-trace-verifiability/answer-accuracy-and-trace-verifiability.pdf) · [Project](https://telegrapher.ai/research/answer-accuracy-and-trace-verifiability/)

This artifact contains the original v1 and v1.1 trace-checking algorithms, two small synthetic examples, and saved aggregate measurements for the paper's joint-outcome, paired-interface, checkpoint and equal-byte analyses.

## Inspect a trace

Use Python 3.11 or newer. From this directory:

```sh
python -m pip install -r requirements-checker.txt
python check_trace.py examples/arithmetic.trace --version v1.1
python check_trace.py examples/self_assertion.trace --version v1.1
python check_trace.py examples/arithmetic.trace --version v1
```

The examples are constructed fixtures. In the second, the trace asserts its answer and checks that same assertion. Its checker report illustrates why local acceptance is separate from answer correctness. `check_trace.py` reports checker output; it does not independently grade the mathematical answer.

The original parser uses SymPy expression evaluation. Run it on trusted local fixtures in an isolated process, not as an exposed service for arbitrary uploaded text.

## Saved experimental results

- `results/checker_migration.json`: the published v1-to-v1.1 aggregate comparison.
- `figures/figure_data.json`: joint counts, paired differences, all 15 saved checkpoints for six pairs, checkpoint association/separation summaries, and equal-byte curve points/intervals. Values retain their original precision. `te` identifies the trace interface and `ff` free-form reasoning; pair labels A–F follow the paper.
- `figures/make_*.py`: render Figures 2–6 from those measurements. `figE1_bytegap` is Figure 6 in the public PDF.

## Render the saved figures

```sh
python -m pip install -r requirements-figures.txt
python render_figures.py
```

The renderer writes PDF, SVG and a caption/source-field manifest beside each script. It uses Times New Roman and Consolas from the Windows font directory. On another platform, set `PAPER_FONT_DIR` to a directory containing licensed `times.ttf`, `timesbd.ttf` and `consola.ttf`; fonts are not distributed here. Captions follow the public paper.

This is a checker and saved-results artifact. It does not include model weights, training states or full training/inference replay. The figure scripts display existing estimates rather than rerunning the statistical analyses.

## Source and reuse

Checker logic is preserved from the study source. Development-only comments/docstrings and an unused answer-scoring adapter were omitted; plotting wrappers were adapted to these local inputs. No new redistribution license is assigned. Dependencies retain their own licenses.
