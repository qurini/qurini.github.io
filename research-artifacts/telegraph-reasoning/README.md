# Telegraph Reasoning: Lintable Traces for Mechanically Verified Chain-of-Thought

[Paper](https://telegrapher.ai/papers/telegraph-reasoning/telegraph-reasoning.pdf) · [Project](https://telegrapher.ai/research/telegraph-reasoning/)

The v1 trace checker, deterministic Natural Program converter and two verification prompt templates used by the paper's method family. The checker has eleven active rules with `TE_E009` reserved, matching the v1 interface in Appendix C. It uses the function whitelist and numeric tolerances described in Appendix B. These same v1 methods are shared with the later answer-accuracy/trace-verifiability study.

## Check a trace

Use Python 3.11 or newer, from this directory:

```sh
python -m pip install -r requirements.txt
python check_trace.py examples/arithmetic.trace
python check_trace.py examples/check_mismatch.trace
python check_examples.py
```

The examples are constructed fixtures. The first derives and checks a small arithmetic result; the second deliberately asserts a different value; the third uses an undeclared variable. Checker reports contain stable issue codes and line numbers. The examples test the methods, not the paper's reported experimental detection rates.

The original parser evaluates SymPy expressions and is intended here for trusted local fixtures in an isolated process. It is not an exposed service for arbitrary uploaded text. This copy retains the study source's expression-size/resource guard; it does not include the later v1.1 checker migration. Checking consistency within a trace does not independently validate its premises or final answer against an external answer key.

## Inspect the self-verification comparison

```sh
python tools/np_format_converter.py examples/arithmetic.trace
```

The converter deterministically translates TE tags into numbered Natural Program steps and records the ID-to-step mapping. `prompts/natural_program_verify.txt` is the E5 M3 prompt body for the converted text; `prompts/llm_judge.txt` is the E5 M4 prompt body for a raw TE trace. Their `{problem_text}`, `{np_text}` and `{trace_text}` fields are filled by the experiment runner. No model calls are made by these commands.

The paper's E5 protocol repeats the language-model baselines three times per trace at temperature zero and uses majority vote. This package provides the checker/converter and prompt templates; it does not contain the 266-trace experimental corpus, stored model judgments, the original corpus perturbation generator or a full benchmark replay. Later corpus expansions and training experiments are not included.

## Source and reuse

The v1 checker implementation and converter logic are preserved from the study source. Development-only comments, private paths and internal preparation headers were removed during curation; a tiny CLI and synthetic fixtures make the methods inspectable offline. No new redistribution license is assigned. Dependencies retain their own licenses.
