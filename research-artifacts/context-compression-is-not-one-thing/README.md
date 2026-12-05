# Context Compression Is Not One Thing

[Paper](https://arxiv.org/abs/2606.14875v1) · [Project](https://telegrapher.ai/research/context-compression-is-not-one-thing/)

Saved measurements, original Figure 2 rendering code and research prompts for **Readable Symbolic Re-expression vs. Coherent Summary at Matched Budget**. This release corresponds to the original public paper, arXiv:2606.14875v1.

## Read and reproduce the figures

The three figure PDFs are byte-identical to those in the public arXiv source package. Figure 2 also includes its original plotting code and per-hop aggregate data:

```sh
python -m pip install -r requirements-figures.txt
python figures/gen_fig2_per_hop_null.py
```

The command writes `figures/fig2_per_hop_null.pdf`. Plot positions and intervals come directly from `per_hop_f1.json`; PDF serialization and font appearance may vary across machines. The style uses Times when available, then DejaVu Serif. Fonts are not bundled. Figures 1 and 3 are supplied as the public vector PDFs; their complete original input files were not recovered in this release.

## Saved measurements

- `figures/per_hop_f1.json`: counts, mean answer F1 and bootstrap intervals by dataset, representation and hop count. Values are in percentage points; `meta` records the resampling count and random seed.
- `results/oracle_encoder_pilot.json`: the Appendix L MuSiQue pilot's condition means, hop breakdowns and paired-bootstrap intervals. This pilot uses oracle bridge-entity conditioning and a different realized token budget; it is distinct from the main matched-budget comparisons. Its metadata preserves these scientific qualifications.

These files contain aggregates, not benchmark passages, questions, individual model responses or training data. The figure command displays saved estimates; it does not rerun the statistical analysis or inference experiments.

## Research prompts

`prompts/consumer.txt` contains the default consumer prompt printed in Appendix B. `te_encoder_system.txt` contains the system prompt extracted from the original translation launcher. `coherent_prose_v1.txt` and `coherent_prose_musique_v2.txt` contain the original coherent-prose template bodies, with `{target_words}` and `{target_qwen_tokens}` placeholders respectively. Source text follows the `source_text:` marker. The MuSiQue template uses the study's 1.3× generation headroom before downstream truncation to the TE budget; generation length alone is not the realized budget match.

The prompt files are research templates. Provider configuration, token-budget preparation, model inference, truncation and scoring must be supplied separately for an end-to-end experiment.

## Source and reuse

Original plotting logic and numerical values are preserved. Internal preparation headers and machine/job paths were removed. The manifest binds every included file. No new code redistribution license is assigned; dependencies retain their own licenses.
