#!/usr/bin/env python3
"""Deterministic controlled affine worlds for the Track H smoke."""
from __future__ import annotations

import hashlib
import json
import math
import random
from dataclasses import dataclass
from fractions import Fraction
from typing import Any

from affine_oracle import Equation, compute_closure, parse_equations

SCHEMA_VERSION = "1.0"
GENERATOR_VERSION = "trackH-controlled-affine-v1"
MULTIPLIERS = (-3, -2, -1, 1, 2, 3)
OFFSETS = tuple(range(-12, 13))
REDUNDANCY_COUNTS = {
    "R0": lambda n: 0,
    "R1": lambda n: math.ceil(n / 2),
    "R2": lambda n: n,
    "R3": lambda n: 2 * n,
}


class ConstructionError(ValueError):
    """Raised when deterministic world construction violates the contract."""


def sha256_text(value: str) -> str:
    return hashlib.sha256(value.encode("ascii")).hexdigest().upper()


def canonical_json(value: object) -> str:
    return json.dumps(
        value, ensure_ascii=True, sort_keys=True, separators=(",", ":")
    )


def fraction_text(value: Fraction) -> str:
    if value.denominator == 1:
        return str(value.numerator)
    return f"{value.numerator}/{value.denominator}"


def expression_text(
    child: str,
    parent: str,
    multiplier: int,
    offset: int,
) -> str:
    if multiplier == 1:
        rhs = parent
    elif multiplier == -1:
        rhs = f"-{parent}"
    else:
        rhs = f"{multiplier}*{parent}"
    if offset > 0:
        rhs += f"+{offset}"
    elif offset < 0:
        rhs += str(offset)
    return f"{child}={rhs}"


@dataclass(frozen=True)
class Relation:
    child: str
    parent: str
    multiplier: int
    offset: int
    equation: Equation


@dataclass(frozen=True)
class World:
    world_id: str
    entity_ids: tuple[str, ...]
    anchor_value: int
    relations: tuple[Relation, ...]
    values: tuple[tuple[str, Fraction], ...]
    core_equations: tuple[Equation, ...]
    closure: tuple[Equation, ...]

    @property
    def value_map(self) -> dict[str, Fraction]:
        return dict(self.values)


@dataclass(frozen=True)
class Sentence:
    text: str
    equation: Equation
    label: str
    stable_key: str


def _world_rng(world_id: str, attempt: int) -> random.Random:
    digest = hashlib.sha256(
        f"{GENERATOR_VERSION}|{world_id}|{attempt}".encode("ascii")
    ).digest()
    return random.Random(int.from_bytes(digest, "big"))


def _entity_ids(world_id: str, count: int) -> tuple[str, ...]:
    nonce = sha256_text(f"entity|{world_id}")[:8].lower()
    return tuple(f"v{nonce}_{index}" for index in range(count))


def construct_world(world_id: str) -> World:
    if not world_id.isascii() or not world_id:
        raise ConstructionError("world ID must be nonempty ASCII")
    for attempt in range(100):
        rng = _world_rng(world_id, attempt)
        count = rng.randint(6, 10)
        names = _entity_ids(world_id, count)
        anchor = rng.randint(-20, 20)
        values: dict[str, Fraction] = {names[0]: Fraction(anchor)}
        relations: list[Relation] = []
        core = [Equation.parse(f"{names[0]}={anchor}")]
        valid = True
        for index in range(1, count):
            parent_index = rng.randrange(index)
            parent = names[parent_index]
            child = names[index]
            multiplier = rng.choice(MULTIPLIERS)
            offset = rng.choice(OFFSETS)
            child_value = multiplier * values[parent] + offset
            if (
                abs(child_value.numerator) > 10000
                or child_value.denominator > 120
            ):
                valid = False
                break
            equation = Equation.parse(
                expression_text(
                    child,
                    parent,
                    multiplier,
                    offset,
                )
            )
            values[child] = child_value
            relations.append(
                Relation(
                    child=child,
                    parent=parent,
                    multiplier=multiplier,
                    offset=offset,
                    equation=equation,
                )
            )
            core.append(equation)
        if not valid:
            continue
        parsed = parse_equations(value.to_text() for value in core)
        if parsed.diagnostics or len(parsed.obligations) != count:
            continue
        closure = compute_closure(parsed.obligations, names)
        if closure.status != "CONSISTENT":
            continue
        result = World(
            world_id=world_id,
            entity_ids=names,
            anchor_value=anchor,
            relations=tuple(relations),
            values=tuple((name, values[name]) for name in names),
            core_equations=tuple(core),
            closure=tuple(sorted(closure.equations, key=lambda item: item.to_text())),
        )
        _validate_world(result)
        return result
    raise ConstructionError(f"failed to construct bounded world: {world_id}")


def _validate_world(world: World) -> None:
    count = len(world.entity_ids)
    if not 6 <= count <= 10:
        raise ConstructionError("entity count is outside the frozen range")
    if len(world.relations) != count - 1:
        raise ConstructionError("world is not a connected tree")
    if not -20 <= world.anchor_value <= 20:
        raise ConstructionError("anchor is outside the frozen range")
    seen = {world.entity_ids[0]}
    for relation in world.relations:
        if relation.parent not in seen or relation.child in seen:
            raise ConstructionError("relation ordering is not acyclic")
        if relation.multiplier not in MULTIPLIERS:
            raise ConstructionError("relation multiplier is outside contract")
        if relation.offset not in OFFSETS:
            raise ConstructionError("relation offset is outside contract")
        seen.add(relation.child)
    if seen != set(world.entity_ids):
        raise ConstructionError("world is disconnected")
    for _, value in world.values:
        if abs(value.numerator) > 10000 or value.denominator > 120:
            raise ConstructionError("derived value is outside contract")


def _core_sentences(world: World) -> list[Sentence]:
    root = world.entity_ids[0]
    sentences = [
        Sentence(
            text=(
                f"Entity {root} contains exactly "
                f"{fraction_text(world.value_map[root])} units."
            ),
            equation=world.core_equations[0],
            label="OBLIGATION",
            stable_key=sha256_text(f"{world.world_id}|core|0"),
        )
    ]
    for index, relation in enumerate(world.relations, 1):
        if relation.offset > 0:
            adjustment = f", plus {relation.offset} units"
        elif relation.offset < 0:
            adjustment = f", minus {abs(relation.offset)} units"
        else:
            adjustment = ""
        sentences.append(
            Sentence(
                text=(
                    f"Entity {relation.child} has exactly "
                    f"{relation.multiplier} times the count of entity "
                    f"{relation.parent}{adjustment}."
                ),
                equation=relation.equation,
                label="OBLIGATION",
                stable_key=sha256_text(
                    f"{world.world_id}|core|{index}"
                ),
            )
        )
    return sentences


def _redundant_pool(world: World) -> list[Equation]:
    core = set(world.core_equations)
    candidates = []
    for equation in world.closure:
        if equation in core:
            continue
        coefficients = dict(equation.coefficients)
        if len(coefficients) == 1 and set(coefficients.values()) == {1}:
            candidates.append(equation)
        elif len(coefficients) == 2 and set(coefficients.values()) == {-1, 1}:
            candidates.append(equation)
    candidates.sort(
        key=lambda equation: sha256_text(
            f"{world.world_id}|redundant|{equation.to_text()}"
        )
    )
    if len(candidates) < 2 * len(world.entity_ids):
        raise ConstructionError("insufficient redundant closure facts")
    return candidates


def _redundant_sentence(world: World, equation: Equation) -> Sentence:
    coefficients = dict(equation.coefficients)
    if len(coefficients) == 1:
        name = next(iter(coefficients))
        value = Fraction(equation.constant, coefficients[name])
        text = (
            f"As an exact cross-check, entity {name} contains "
            f"{fraction_text(value)} units."
        )
    else:
        positive = next(
            name for name, coefficient in coefficients.items() if coefficient == 1
        )
        negative = next(
            name
            for name, coefficient in coefficients.items()
            if coefficient == -1
        )
        text = (
            f"As an exact cross-check, the count of entity {positive} "
            f"minus the count of entity {negative} is "
            f"{equation.constant} units."
        )
    return Sentence(
        text=text,
        equation=equation,
        label="DUPLICATE_OR_REDUNDANT",
        stable_key=sha256_text(
            f"{world.world_id}|sentence|{equation.to_text()}"
        ),
    )


def render_variant(world: World, stratum: str) -> dict[str, Any]:
    if stratum not in REDUNDANCY_COUNTS:
        raise ConstructionError(f"unknown redundancy stratum: {stratum}")
    addition_count = REDUNDANCY_COUNTS[stratum](len(world.entity_ids))
    additions = [
        _redundant_sentence(world, value)
        for value in _redundant_pool(world)[:addition_count]
    ]
    sentences = [*_core_sentences(world), *additions]
    sentences.sort(key=lambda value: value.stable_key)
    parts: list[str] = []
    obligations: list[dict[str, Any]] = []
    cursor = 0
    for sentence in sentences:
        if parts:
            parts.append("\n")
            cursor += 1
        start = cursor
        parts.append(sentence.text)
        cursor += len(sentence.text.encode("utf-8"))
        obligations.append(
            {
                "equation": sentence.equation.to_text(),
                "start_byte": start,
                "end_byte": cursor,
                "sentence_label": sentence.label,
            }
        )
    source = "".join(parts)
    parsed = parse_equations(value["equation"] for value in obligations)
    closure = compute_closure(parsed.obligations, world.entity_ids)
    expected = tuple(value.to_text() for value in world.closure)
    if closure.status != "CONSISTENT" or closure.serialized() != expected:
        raise ConstructionError("rendered redundancy changed world closure")
    return {
        "schema_version": SCHEMA_VERSION,
        "generator_version": GENERATOR_VERSION,
        "item_id": f"{world.world_id}-{stratum}",
        "world_id": world.world_id,
        "redundancy_stratum": stratum,
        "added_obligation_count": addition_count,
        "entity_ids": list(world.entity_ids),
        "answer_map": {
            name: fraction_text(value) for name, value in world.values
        },
        "source_text": source,
        "source_sha256": hashlib.sha256(
            source.encode("utf-8")
        ).hexdigest().upper(),
        "obligations": obligations,
        "core_equations": [
            value.to_text() for value in world.core_equations
        ],
        "closure": list(expected),
        "closure_sha256": hashlib.sha256(
            (canonical_json(list(expected)) + "\n").encode("ascii")
        ).hexdigest().upper(),
    }


def render_world(world_id: str) -> list[dict[str, Any]]:
    world = construct_world(world_id)
    variants = [
        render_variant(world, stratum)
        for stratum in ("R0", "R1", "R2", "R3")
    ]
    if len({value["closure_sha256"] for value in variants}) != 1:
        raise ConstructionError("variant closure hashes differ")
    return variants


def te_target(world: World, byte_budget: int) -> str:
    if byte_budget <= 0:
        raise ConstructionError("byte budget must be positive")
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
            equation = expression_text(
                relation.child,
                relation.parent,
                relation.multiplier,
                relation.offset,
            )
            lines.append(f"EQ[e{index}]: {equation}")
        lines.append(f"ANS: {fraction_text(values[goal])}")
        candidate = "\n".join(lines) + "\n"
        if len(candidate.encode("utf-8")) <= byte_budget:
            candidates.append(candidate)
    if not candidates:
        raise ConstructionError("minimum valid TE target exceeds budget")
    return candidates[-1]


def canonical_json_control(world: World) -> str:
    return canonical_json(
        {
            "schema_version": "trackH-affine-json-v1",
            "equations": [
                value.to_text() for value in world.core_equations
            ],
        }
    )


def translator_prompt(source_text: str, byte_budget: int) -> str:
    return (
        "Translate the source into raw TE. Preserve exact affine facts. "
        "Return TE only, with no code fence or explanation. "
        f"The UTF-8 output limit is {byte_budget} bytes.\n"
        "SOURCE:\n"
        f"{source_text}\n"
        "TE:\n"
    )


def world_manifest(world: World) -> dict[str, Any]:
    return {
        "world_id": world.world_id,
        "entity_ids": list(world.entity_ids),
        "answer_map": {
            name: fraction_text(value) for name, value in world.values
        },
        "core_equations": [
            value.to_text() for value in world.core_equations
        ],
        "closure": [value.to_text() for value in world.closure],
    }

