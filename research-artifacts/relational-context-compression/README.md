# Relational context compression: public figure and scoring artifacts

These materials accompany **Evaluating Relational Context Compression at Realized Token Budgets**. Read the [public paper](https://telegrapher.ai/papers/relational-context-compression/relational-context-compression.pdf) for the study design and interpretation.

## What you can use

- `figures/source_data/` contains the saved requested-length summaries, 24 pooled frontier points, 72 dataset-specific points, and compiler accuracy curves used by Figures 1–3. Values retain their exported precision.
- `figures/build_figures.py` rebuilds PDF and editable SVG versions of those figures. Captions match the public 19-page paper.
- `score_answers.py` exposes the study's normalized-answer, modified F1, exact-match and best-alias scoring functions. The JSONL example uses invented strings; it contains no study records.
- `PUBLIC_PROVENANCE.json`, the source-data manifest and `MANIFEST.json` identify this package's scope and distributed files.

## Score your own answer pairs

Python 3.10 or newer is sufficient; the scorer uses only the standard library.

```sh
python score_answers.py examples/scoring.jsonl
python verify_scoring.py
```

Each input line has `prediction` (a string), `gold_answers` (a nonempty list of strings), and an optional `id`. The command prints one score record per line and makes no network calls.

The F1 numerator counts the **set intersection** of normalized tokens; its precision and recall denominators count the original token lists. Repeated tokens therefore behave differently from common multiset F1 implementations. The functions are the study scorer, not a replacement labeled as an official benchmark scorer. `score_prediction` rejects an empty gold list; the separate `best_f1` helper returns `None` for missing gold and zero for an empty prediction, matching the terminal-scoring convention. The command does not implement the original model-run state machine.

## Rebuild the figures

Install the two pinned plotting dependencies once, then rebuilding works offline:

```sh
python -m pip install -r requirements.txt
python figures/build_figures.py
python verify_artifacts.py
```

The PDFs use standard PDF Times/Courier base fonts, and the SVGs have generic font fallbacks. No font files or credentials are required. Typography differs from the manuscript's locally installed fonts; the figure data, geometry, axis meanings and captions are retained. Prebuilt PDF/SVG figures can be read without Python.

Figure 1 describes parsed outputs on the Qwen token ruler; the closure count uses all requested cells. Figure 2 retains the supplied dataset-balanced means, including zero-score construction failures at their requested ratios. Figure 3 uses requested ratios for both curves; it does not establish equal achieved lengths. The CSV and JSON exports preserve these distinctions.

This is a reusable figure-data and scoring release. It does not include model weights, original prompts, source-corpus text, row-level predictions or answer keys. It therefore does not reproduce training, bootstrap estimates or the original model experiments. The displayed estimates are saved study outputs, not results computed from the synthetic scoring examples.

No new redistribution license is assigned here. Existing rights and third-party dependency licenses remain applicable.
