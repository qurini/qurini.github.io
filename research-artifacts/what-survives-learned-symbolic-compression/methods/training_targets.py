#!/usr/bin/env python3
"""Budget-aware deterministic training targets for Track H adapters."""
from __future__ import annotations

import json
import math
from collections.abc import Callable
from typing import Any

from controlled_worlds import (
    World,
    construct_world,
    expression_text,
    fraction_text,
    render_world,
)

DETERMINISTIC_FORMATS = {
    "te",
    "canonical_json",
    "ccl_core",
    "ccl_min",
    "structured_prose",
    "semanticzip_style",
}
EXTERNAL_TEACHER_FORMATS = {"unconstrained_prose"}
RATE_POINTS = (0.30, 0.45, 0.60, 0.80)


class TargetError(ValueError):
    """Raised when a frozen training target cannot be constructed."""


def _te_candidates(world: World) -> list[tuple[int, str]]:
    values = world.value_map
    root = world.entity_ids[0]
    candidates = []
    for relation_count in range(len(world.relations) + 1):
        included = world.relations[:relation_count]
        goal = included[-1].child if included else root
        lines = [
            "GIVEN:",
            f"  {root} := {fraction_text(values[root])}",
            f"GOAL: {goal}",
        ]
        for index, relation in enumerate(included, 1):
            lines.append(
                f"EQ[e{index}]: "
                + expression_text(
                    relation.child,
                    relation.parent,
                    relation.multiplier,
                    relation.offset,
                )
            )
        lines.append(f"ANS: {fraction_text(values[goal])}")
        candidates.append((relation_count + 1, "\n".join(lines) + "\n"))
    return candidates


def _render_equations(output_format: str, equations: list[str]) -> str:
    if output_format == "canonical_json":
        return json.dumps(
            {
                "equations": equations,
                "schema_version": "trackH-affine-json-v1",
            },
            ensure_ascii=True,
            separators=(",", ":"),
            sort_keys=True,
        )
    if output_format == "ccl_core":
        return (
            "@CCL/1\nTYPE=affine-rational-v1\n"
            + "".join(f"EQ={value}\n" for value in equations)
        )
    if output_format == "ccl_min":
        return "@CCL/1m E=" + "|".join(equations)
    if output_format == "structured_prose":
        return "\n".join(
            f"Equality {index}: {value}."
            for index, value in enumerate(equations, 1)
        ) + "\n"
    if output_format == "semanticzip_style":
        return (
            "@SAFE{AFF=" + "|".join(equations) + "}\n"
            "@SZIP{REDUNDANT=derive}\n"
        )
    raise TargetError(f"unsupported deterministic format: {output_format}")


def target_candidates(world: World, output_format: str) -> list[tuple[int, str]]:
    if output_format == "te":
        return _te_candidates(world)
    if output_format not in DETERMINISTIC_FORMATS:
        if output_format in EXTERNAL_TEACHER_FORMATS:
            raise TargetError("unconstrained prose requires a verified teacher corpus")
        raise TargetError(f"unknown target format: {output_format}")
    equations = [value.to_text() for value in world.core_equations]
    return [
        (count, _render_equations(output_format, equations[:count]))
        for count in range(1, len(equations) + 1)
    ]


def select_target(
    world: World,
    output_format: str,
    *,
    budget_axis: str,
    budget_limit: int,
    token_counter: Callable[[str], int] | None = None,
) -> dict[str, Any]:
    if budget_axis not in {"bytes", "tokens"}:
        raise TargetError("budget axis must be bytes or tokens")
    if isinstance(budget_limit, bool) or budget_limit <= 0:
        raise TargetError("budget limit must be positive")
    if budget_axis == "tokens" and token_counter is None:
        raise TargetError("token cells require the frozen tokenizer counter")

    measured = []
    for obligation_count, text in target_candidates(world, output_format):
        byte_count = len(text.encode("utf-8"))
        token_count = token_counter(text) if token_counter is not None else None
        realized = byte_count if budget_axis == "bytes" else token_count
        if isinstance(realized, bool) or not isinstance(realized, int) or realized < 0:
            raise TargetError("target measurement must be a nonnegative integer")
        measured.append(
            {
                "obligation_count": obligation_count,
                "text": text,
                "output_bytes": byte_count,
                "output_tokens": token_count,
                "realized_size": realized,
            }
        )
    compliant = [value for value in measured if value["realized_size"] <= budget_limit]
    if not compliant:
        raise TargetError("minimum deterministic target exceeds the frozen budget")
    selected = max(
        compliant,
        key=lambda value: (value["obligation_count"], value["realized_size"]),
    )
    return {
        **selected,
        "format": output_format,
        "budget_axis": budget_axis,
        "budget_limit": budget_limit,
        "budget_compliant": True,
    }


def build_training_example(
    assignment: dict[str, Any],
    *,
    output_format: str,
    prompt_template: str,
    token_counter: Callable[[str], int],
) -> dict[str, Any]:
    world_id = assignment.get("world_id")
    stratum = assignment.get("redundancy_stratum")
    axis = assignment.get("rate_axis")
    rate = assignment.get("rate_point")
    if not isinstance(world_id, str) or stratum not in {"R0", "R1", "R2", "R3"}:
        raise TargetError("training assignment identity is malformed")
    if axis not in {"bytes", "tokens"} or rate not in RATE_POINTS:
        raise TargetError("training assignment rate cell is malformed")
    variants = {value["redundancy_stratum"]: value for value in render_world(world_id)}
    source = variants[stratum]["source_text"]
    r0_source = variants["R0"]["source_text"]
    if axis == "bytes":
        budget = max(128, math.floor(rate * len(r0_source.encode("utf-8"))))
    else:
        budget = max(48, math.floor(rate * token_counter(r0_source)))
    target = select_target(
        construct_world(world_id),
        output_format,
        budget_axis=axis,
        budget_limit=budget,
        token_counter=token_counter,
    )
    prompt = prompt_template.format(
        format=output_format,
        budget_axis=axis,
        budget_limit=budget,
        source_text=source,
    )
    return {
        "world_id": world_id,
        "redundancy_stratum": stratum,
        "rate_axis": axis,
        "rate_point": rate,
        "budget_limit": budget,
        "prompt": prompt,
        "target": target["text"],
        "target_obligation_count": target["obligation_count"],
        "target_output_bytes": target["output_bytes"],
        "target_output_tokens": target["output_tokens"],
        "budget_compliant": True,
    }
