#!/usr/bin/env python3
"""Frozen deterministic codec decoders and Track H item scorecard."""
from __future__ import annotations

import json
import re
from typing import Any, Callable

from affine_oracle import AffineError, Equation, ParseResult, compare, parse_equations, parse_te_obligations

SCHEMA_VERSION = "1.0"
TOKENIZER_ID = "Qwen/Qwen3.8-27B"
TOKENIZER_REVISION = "1d4bf0f2ff6012fd82039f2fa52739d0dd7c60c0"
DETERMINISTIC_CODECS = {"te", "canonical_json", "ccl_core", "ccl_min", "structured_prose"}
TASK_ONLY_CODECS = {"source", "llmlingua2", "semanticzip_style", "unconstrained_prose"}
STRUCTURED_RE = re.compile(r"^Equality ([1-9][0-9]*): ([^\r\n]+)\.$")


class ScorecardError(ValueError):
    """Raised when a scorecard request violates the frozen protocol."""


def failed_parse(message: str, semantic_count: int = 1) -> ParseResult:
    return ParseResult(frozenset(), (message,), semantic_count, 0, 0)


def with_diagnostics(parsed: ParseResult, diagnostics: list[str], semantic_extra: int = 0) -> ParseResult:
    return ParseResult(parsed.obligations, tuple(diagnostics) + parsed.diagnostics, parsed.semantic_line_count + semantic_extra, parsed.supported_line_count, parsed.duplicate_count)


def decode_json(text: str) -> ParseResult:
    try:
        value = json.loads(text)
    except json.JSONDecodeError as exc:
        return failed_parse(f"json: {exc.msg}")
    if not isinstance(value, dict) or set(value) != {"schema_version", "equations"}:
        return failed_parse("json: exact top-level schema required")
    if value["schema_version"] != "trackH-affine-json-v1" or not isinstance(value["equations"], list):
        return failed_parse("json: schema version or equations type mismatch")
    if not value["equations"]:
        return failed_parse("json: equations must be nonempty", 0)
    if any(not isinstance(item, str) for item in value["equations"]):
        return failed_parse("json: every equation must be a string", len(value["equations"]))
    return parse_equations(value["equations"])


def decode_ccl_core(text: str) -> ParseResult:
    lines = text.splitlines()
    diagnostics = []
    if len(lines) < 3 or lines[:2] != ["@CCL/1", "TYPE=affine-rational-v1"]:
        diagnostics.append("ccl_core: exact two-line header required")
    payload = lines[2:] if len(lines) >= 2 else []
    equations, invalid = [], 0
    for line_number, line in enumerate(payload, 3):
        if not line.startswith("EQ=") or len(line) == 3:
            diagnostics.append(f"ccl_core line {line_number}: expected EQ=<equation>")
            invalid += 1
        else:
            equations.append(line[3:])
    if not equations:
        diagnostics.append("ccl_core: at least one EQ record required")
    return with_diagnostics(parse_equations(equations), diagnostics, invalid)


def decode_ccl_min(text: str) -> ParseResult:
    lines = text.splitlines()
    if len(lines) != 1 or not lines[0].startswith("@CCL/1m E="):
        return failed_parse("ccl_min: exact single-line header required")
    payload = lines[0][len("@CCL/1m E="):]
    if not payload:
        return failed_parse("ccl_min: equation list is empty", 0)
    values = payload.split("|")
    if any(not value for value in values):
        return failed_parse("ccl_min: empty equation field", len(values))
    return parse_equations(values)


def decode_structured_prose(text: str) -> ParseResult:
    lines = text.splitlines()
    diagnostics, equations = [], []
    for expected_index, line in enumerate(lines, 1):
        match = STRUCTURED_RE.fullmatch(line)
        if not match or int(match.group(1)) != expected_index:
            diagnostics.append(f"structured_prose line {expected_index}: exact sequential template required")
            continue
        equations.append(match.group(2))
    if not equations:
        diagnostics.append("structured_prose: at least one equality required")
    return with_diagnostics(parse_equations(equations), diagnostics, len(lines) - len(equations))


def decode(codec: str, text: str) -> ParseResult:
    if codec == "te":
        return parse_te_obligations(text)
    if codec == "canonical_json":
        return decode_json(text)
    if codec == "ccl_core":
        return decode_ccl_core(text)
    if codec == "ccl_min":
        return decode_ccl_min(text)
    if codec == "structured_prose":
        return decode_structured_prose(text)
    raise ScorecardError(f"codec has no deterministic decoder: {codec}")


def parse_status(parsed: ParseResult) -> str:
    if not parsed.diagnostics:
        return "OK"
    return "PARTIAL" if parsed.obligations else "FAIL"


def te_internal_metrics(text: str, parsed: ParseResult, structural_report: dict[str, Any], full_report: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(structural_report, dict) or not isinstance(full_report, dict):
        raise ScorecardError("TE requires structural and full linter reports")
    unrecognized = sum("unrecognized TE line" in value for value in parsed.diagnostics)
    claim_candidates = parsed.semantic_line_count + unrecognized
    tag_counts = full_report.get("tag_counts", {})
    ast_summary = full_report.get("ast_summary", {})
    return {
        "structural_linter_pass": bool(structural_report.get("valid")),
        "full_linter_pass": bool(full_report.get("valid")),
        "given_count": int(ast_summary.get("n_given", tag_counts.get("GIVEN_LINE", 0))),
        "eq_count": int(ast_summary.get("n_eq", tag_counts.get("EQ", 0))),
        "check_count": int(ast_summary.get("n_check", tag_counts.get("CHECK", 0))),
        "unsupported_or_unrecognized_line_count": len(parsed.diagnostics),
        "determinate_internal_check_fraction": parsed.supported_fraction,
        "supported_fragment_claim_coverage": parsed.supported_line_count / claim_candidates if claim_candidates else 0.0,
        "coverage_is_descriptive_only": True,
    }


def zero_matched_metrics(raw: dict[str, Any]) -> dict[str, Any]:
    explicit = dict(raw["explicit"])
    closure = dict(raw["closure"])
    for key in ("precision", "recall", "f1", "jaccard"):
        explicit[key] = 0.0
        closure[key] = 0.0
    closure["distortion"] = 1.0
    return {"explicit": explicit, "closure": closure, "budget_penalty_applied": True}


def score_item(
    *,
    codec: str,
    source_text: str,
    output_text: str,
    reference_equations: list[str],
    source_tokens: int,
    output_tokens: int,
    budget_axis: str,
    budget_limit: int,
    structural_linter_report: dict[str, Any] | None = None,
    full_linter_report: dict[str, Any] | None = None,
    consumer_task_scores: dict[str, Any] | None = None,
) -> dict[str, Any]:
    if codec not in DETERMINISTIC_CODECS | TASK_ONLY_CODECS:
        raise ScorecardError(f"unknown codec: {codec}")
    if budget_axis not in {"bytes", "tokens"} or isinstance(budget_limit, bool) or budget_limit <= 0:
        raise ScorecardError("invalid budget axis or limit")
    if source_tokens <= 0 or output_tokens < 0:
        raise ScorecardError("token counts must be exact nonnegative integers")
    source_bytes = len(source_text.encode("utf-8"))
    output_bytes = len(output_text.encode("utf-8"))
    if source_bytes == 0:
        raise ScorecardError("source text must be nonempty")
    realized = output_bytes if budget_axis == "bytes" else output_tokens
    compliant = realized <= budget_limit
    rate = {"source_bytes": source_bytes, "output_bytes": output_bytes, "source_reference_tokens": source_tokens, "output_reference_tokens": output_tokens, "byte_rate": output_bytes / source_bytes, "token_rate": output_tokens / source_tokens, "budget_axis": budget_axis, "budget_limit": budget_limit, "budget_compliant": compliant, "tokenizer_id": TOKENIZER_ID, "tokenizer_revision": TOKENIZER_REVISION, "add_special_tokens": False}
    result: dict[str, Any] = {"schema_version": SCHEMA_VERSION, "codec": codec, "rate": rate, "consumer_task_scores": consumer_task_scores or {}, "composite_score": None}
    if codec in TASK_ONLY_CODECS:
        result.update({"decoder_status": "NOT_APPLICABLE", "raw_fidelity": None, "matched_budget_fidelity": None, "te_internal_validity": None})
        return result
    reference = parse_equations(reference_equations)
    if reference.diagnostics or not reference.obligations:
        raise ScorecardError("reference equations must be nonempty and valid")
    parsed = decode(codec, output_text)
    raw = compare(reference, parsed)
    result.update({"decoder_status": parse_status(parsed), "decoder_diagnostics": list(parsed.diagnostics), "consistency_status": raw["code_closure_status"], "raw_fidelity": {"explicit": raw["explicit"], "closure": raw["closure"]}, "matched_budget_fidelity": {"explicit": raw["explicit"], "closure": raw["closure"], "budget_penalty_applied": False} if compliant else zero_matched_metrics(raw), "te_internal_validity": None})
    if codec == "te":
        if structural_linter_report is None or full_linter_report is None:
            raise ScorecardError("TE score requires both linter reports")
        result["te_internal_validity"] = te_internal_metrics(output_text, parsed, structural_linter_report, full_linter_report)
    return result
