#!/usr/bin/env python3
"""Exact affine-obligation parsing and finite closure for Track H."""

from __future__ import annotations

import ast
import json
import math
import re
from dataclasses import dataclass
from fractions import Fraction
from functools import reduce
from typing import Iterable, Sequence


VARIABLE_RE = re.compile(r"^[a-z][a-z0-9_]{0,31}$")
GIVEN_RE = re.compile(
    r"^\s+(?P<name>[a-z][a-z0-9_]{0,31})\s*:=\s*(?P<rhs>.+?)\s*$"
)
EQ_RE = re.compile(
    r"^\s*EQ\[(?P<id>[A-Za-z_][A-Za-z0-9_]*)\]:\s*"
    r"(?P<lhs>.+?)\s*=\s*(?P<rhs>.+?)\s*$"
)
IGNORED_TE_RE = re.compile(
    r"^\s*(?:GIVEN:|GOAL:|CHECK\[|OPEN\[|RESOLVE\[|ANS:)"
)
SEMANTIC_TE_RE = re.compile(r"^\s*(?:STEP\[|EQ\[)")


class AffineError(ValueError):
    """Raised when input is outside the frozen affine contract."""


def _lcm(a: int, b: int) -> int:
    return abs(a * b) // math.gcd(a, b) if a and b else 0


def _lcm_many(values: Iterable[int]) -> int:
    values = list(values)
    return reduce(_lcm, values, 1)


def _gcd_many(values: Iterable[int]) -> int:
    nonzero = [abs(value) for value in values if value]
    return reduce(math.gcd, nonzero) if nonzero else 1


def parse_fraction(text: str) -> Fraction:
    value = text.strip()
    if not value:
        raise AffineError("empty rational")
    if re.fullmatch(r"[+-]?\d+", value):
        return Fraction(int(value), 1)
    if re.fullmatch(r"[+-]?\d+\s*/\s*[+-]?\d+", value):
        numerator, denominator = value.split("/", 1)
        denominator_int = int(denominator.strip())
        if denominator_int == 0:
            raise AffineError("zero denominator")
        return Fraction(int(numerator.strip()), denominator_int)
    raise AffineError(f"unsupported rational: {text!r}")


@dataclass(frozen=True)
class LinearExpr:
    coefficients: tuple[tuple[str, Fraction], ...]
    constant: Fraction

    @classmethod
    def build(
        cls,
        coefficients: dict[str, Fraction] | None = None,
        constant: Fraction = Fraction(0),
    ) -> "LinearExpr":
        clean: list[tuple[str, Fraction]] = []
        for name, value in sorted((coefficients or {}).items()):
            if not VARIABLE_RE.fullmatch(name):
                raise AffineError(f"invalid variable: {name!r}")
            if value:
                clean.append((name, Fraction(value)))
        return cls(tuple(clean), Fraction(constant))

    def as_dict(self) -> dict[str, Fraction]:
        return dict(self.coefficients)

    def add(self, other: "LinearExpr") -> "LinearExpr":
        values = self.as_dict()
        for name, value in other.coefficients:
            values[name] = values.get(name, Fraction(0)) + value
        return LinearExpr.build(values, self.constant + other.constant)

    def subtract(self, other: "LinearExpr") -> "LinearExpr":
        return self.add(other.scale(Fraction(-1)))

    def scale(self, factor: Fraction) -> "LinearExpr":
        return LinearExpr.build(
            {name: value * factor for name, value in self.coefficients},
            self.constant * factor,
        )

    @property
    def is_constant(self) -> bool:
        return not self.coefficients


def _parse_ast(node: ast.AST) -> LinearExpr:
    if isinstance(node, ast.Expression):
        return _parse_ast(node.body)
    if isinstance(node, ast.Name):
        if not VARIABLE_RE.fullmatch(node.id):
            raise AffineError(f"invalid variable: {node.id!r}")
        return LinearExpr.build({node.id: Fraction(1)})
    if isinstance(node, ast.Constant):
        if isinstance(node.value, bool) or not isinstance(node.value, int):
            raise AffineError("only integer literals are supported")
        return LinearExpr.build(constant=Fraction(node.value))
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
        value = _parse_ast(node.operand)
        return value if isinstance(node.op, ast.UAdd) else value.scale(Fraction(-1))
    if isinstance(node, ast.BinOp):
        left = _parse_ast(node.left)
        right = _parse_ast(node.right)
        if isinstance(node.op, ast.Add):
            return left.add(right)
        if isinstance(node.op, ast.Sub):
            return left.subtract(right)
        if isinstance(node.op, ast.Mult):
            if left.is_constant:
                return right.scale(left.constant)
            if right.is_constant:
                return left.scale(right.constant)
            raise AffineError("nonlinear multiplication")
        if isinstance(node.op, ast.Div):
            if not right.is_constant or right.constant == 0:
                raise AffineError("division requires a nonzero rational constant")
            return left.scale(Fraction(1, 1) / right.constant)
    raise AffineError(f"unsupported expression node: {type(node).__name__}")


def parse_linear_expr(text: str) -> LinearExpr:
    source = text.strip().replace("^", "**")
    if "**" in source:
        raise AffineError("powers are outside affine-v1")
    try:
        tree = ast.parse(source, mode="eval")
    except SyntaxError as exc:
        raise AffineError(f"invalid expression: {text!r}") from exc
    return _parse_ast(tree)


@dataclass(frozen=True)
class Equation:
    """Canonical integer affine equality sum(coeff_i * var_i) = constant."""

    coefficients: tuple[tuple[str, int], ...]
    constant: int

    @classmethod
    def from_sides(cls, lhs: LinearExpr, rhs: LinearExpr) -> "Equation":
        difference = lhs.subtract(rhs)
        if not difference.coefficients:
            raise AffineError("equation has no variable coefficient")
        fractional = dict(difference.coefficients)
        target = -difference.constant
        denominators = [value.denominator for value in fractional.values()]
        denominators.append(target.denominator)
        multiplier = _lcm_many(denominators)
        integer_coefficients = {
            name: int(value * multiplier)
            for name, value in fractional.items()
        }
        integer_constant = int(target * multiplier)
        divisor = _gcd_many([*integer_coefficients.values(), integer_constant])
        integer_coefficients = {
            name: value // divisor for name, value in integer_coefficients.items()
        }
        integer_constant //= divisor
        ordered = [(name, value) for name, value in sorted(integer_coefficients.items()) if value]
        if not ordered:
            raise AffineError("equation canonicalized to a constant")
        if ordered[0][1] < 0:
            ordered = [(name, -value) for name, value in ordered]
            integer_constant = -integer_constant
        return cls(tuple(ordered), integer_constant)

    @classmethod
    def parse(cls, text: str) -> "Equation":
        if text.count("=") != 1:
            raise AffineError("equation must contain exactly one equals sign")
        lhs_text, rhs_text = text.split("=", 1)
        return cls.from_sides(
            parse_linear_expr(lhs_text),
            parse_linear_expr(rhs_text),
        )

    @property
    def variables(self) -> tuple[str, ...]:
        return tuple(name for name, _ in self.coefficients)

    def as_fraction_row(self, variables: Sequence[str]) -> list[Fraction]:
        values = dict(self.coefficients)
        return [Fraction(values.get(name, 0)) for name in variables] + [
            Fraction(self.constant)
        ]

    def to_text(self) -> str:
        parts: list[str] = []
        for index, (name, coefficient) in enumerate(self.coefficients):
            magnitude = abs(coefficient)
            body = name if magnitude == 1 else f"{magnitude}*{name}"
            if index == 0:
                parts.append(body if coefficient > 0 else f"-{body}")
            else:
                parts.append(("+" if coefficient > 0 else "-") + body)
        return "".join(parts) + f"={self.constant}"


@dataclass(frozen=True)
class ParseResult:
    obligations: frozenset[Equation]
    diagnostics: tuple[str, ...]
    semantic_line_count: int
    supported_line_count: int
    duplicate_count: int

    @property
    def supported_fraction(self) -> float:
        if self.semantic_line_count == 0:
            return 0.0
        return self.supported_line_count / self.semantic_line_count


def parse_equations(values: Iterable[str]) -> ParseResult:
    obligations: set[Equation] = set()
    diagnostics: list[str] = []
    duplicates = 0
    semantic_count = 0
    supported_count = 0
    for index, value in enumerate(values, start=1):
        semantic_count += 1
        try:
            equation = Equation.parse(value)
        except AffineError as exc:
            diagnostics.append(f"equation[{index}]: {exc}")
            continue
        if equation in obligations:
            duplicates += 1
        obligations.add(equation)
        supported_count += 1
    return ParseResult(
        frozenset(obligations),
        tuple(diagnostics),
        semantic_count,
        supported_count,
        duplicates,
    )


def parse_te_obligations(trace_text: str) -> ParseResult:
    obligations: set[Equation] = set()
    diagnostics: list[str] = []
    duplicates = 0
    semantic_count = 0
    supported_count = 0
    in_given = False

    for line_number, raw in enumerate(trace_text.splitlines(), start=1):
        if re.fullmatch(r"\s*GIVEN:\s*", raw):
            in_given = True
            continue
        given_match = GIVEN_RE.fullmatch(raw) if in_given else None
        if given_match:
            semantic_count += 1
            try:
                rhs = parse_linear_expr(given_match.group("rhs"))
                if not rhs.is_constant:
                    raise AffineError("GIVEN RHS must be an exact rational")
                equation = Equation.from_sides(
                    LinearExpr.build({given_match.group("name"): Fraction(1)}),
                    rhs,
                )
            except AffineError as exc:
                diagnostics.append(f"line {line_number}: {exc}")
                continue
            if equation in obligations:
                duplicates += 1
            obligations.add(equation)
            supported_count += 1
            continue

        if in_given and raw.strip() and not raw.startswith((" ", "\t")):
            in_given = False

        eq_match = EQ_RE.fullmatch(raw)
        if eq_match:
            semantic_count += 1
            try:
                equation = Equation.from_sides(
                    parse_linear_expr(eq_match.group("lhs")),
                    parse_linear_expr(eq_match.group("rhs")),
                )
            except AffineError as exc:
                diagnostics.append(f"line {line_number}: {exc}")
                continue
            if equation in obligations:
                duplicates += 1
            obligations.add(equation)
            supported_count += 1
            continue

        if SEMANTIC_TE_RE.match(raw):
            semantic_count += 1
            diagnostics.append(f"line {line_number}: unsupported semantic TE line")
            continue
        if raw.strip() and not IGNORED_TE_RE.match(raw):
            diagnostics.append(f"line {line_number}: unrecognized TE line")

    return ParseResult(
        frozenset(obligations),
        tuple(diagnostics),
        semantic_count,
        supported_count,
        duplicates,
    )


@dataclass(frozen=True)
class RrefResult:
    rows: tuple[tuple[Fraction, ...], ...]
    pivot_columns: tuple[int, ...]
    inconsistent: bool


def rref(rows: Iterable[Sequence[Fraction]], variable_count: int) -> RrefResult:
    matrix = [
        [Fraction(value) for value in row]
        for row in rows
    ]
    if any(len(row) != variable_count + 1 for row in matrix):
        raise AffineError("matrix row width mismatch")
    pivot_columns: list[int] = []
    pivot_row = 0
    for column in range(variable_count):
        candidate = next(
            (
                index
                for index in range(pivot_row, len(matrix))
                if matrix[index][column] != 0
            ),
            None,
        )
        if candidate is None:
            continue
        matrix[pivot_row], matrix[candidate] = matrix[candidate], matrix[pivot_row]
        scale = matrix[pivot_row][column]
        matrix[pivot_row] = [value / scale for value in matrix[pivot_row]]
        for index in range(len(matrix)):
            if index == pivot_row:
                continue
            factor = matrix[index][column]
            if factor:
                matrix[index] = [
                    current - factor * pivot
                    for current, pivot in zip(matrix[index], matrix[pivot_row])
                ]
        pivot_columns.append(column)
        pivot_row += 1
        if pivot_row == len(matrix):
            break

    matrix.sort(
        key=lambda row: next(
            (index for index, value in enumerate(row[:-1]) if value),
            variable_count,
        )
    )
    inconsistent = any(
        all(value == 0 for value in row[:-1]) and row[-1] != 0
        for row in matrix
    )
    return RrefResult(
        tuple(tuple(value for value in row) for row in matrix),
        tuple(pivot_columns),
        inconsistent,
    )


def entailed_value(
    result: RrefResult,
    coefficients: Sequence[Fraction],
) -> Fraction | None:
    if result.inconsistent:
        return None
    remainder = [Fraction(value) for value in coefficients]
    if not result.rows:
        return None
    constant = Fraction(0)
    for row in result.rows:
        pivot = next(
            (index for index, value in enumerate(row[:-1]) if value),
            None,
        )
        if pivot is None:
            continue
        factor = remainder[pivot]
        if factor:
            remainder = [
                value - factor * row_value
                for value, row_value in zip(remainder, row[:-1])
            ]
            constant += factor * row[-1]
    if any(remainder):
        return None
    return constant


@dataclass(frozen=True)
class ClosureResult:
    status: str
    equations: frozenset[Equation]
    variables: tuple[str, ...]

    def serialized(self) -> tuple[str, ...]:
        return tuple(sorted(equation.to_text() for equation in self.equations))


def compute_closure(
    obligations: Iterable[Equation],
    domain: Iterable[str] | None = None,
) -> ClosureResult:
    obligation_set = frozenset(obligations)
    variables = set(domain or ())
    for equation in obligation_set:
        variables.update(equation.variables)
    ordered_variables = tuple(sorted(variables))
    rows = [
        equation.as_fraction_row(ordered_variables)
        for equation in sorted(obligation_set, key=Equation.to_text)
    ]
    reduced = rref(rows, len(ordered_variables))
    if reduced.inconsistent:
        return ClosureResult("INCONSISTENT", frozenset(), ordered_variables)

    closure = set(obligation_set)
    for index, name in enumerate(ordered_variables):
        query = [Fraction(0)] * len(ordered_variables)
        query[index] = Fraction(1)
        value = entailed_value(reduced, query)
        if value is not None:
            closure.add(
                Equation.from_sides(
                    LinearExpr.build({name: Fraction(1)}),
                    LinearExpr.build(constant=value),
                )
            )

    for left_index, left_name in enumerate(ordered_variables):
        for right_index in range(left_index + 1, len(ordered_variables)):
            right_name = ordered_variables[right_index]
            query = [Fraction(0)] * len(ordered_variables)
            query[left_index] = Fraction(1)
            query[right_index] = Fraction(-1)
            value = entailed_value(reduced, query)
            if value is not None:
                closure.add(
                    Equation.from_sides(
                        LinearExpr.build(
                            {
                                left_name: Fraction(1),
                                right_name: Fraction(-1),
                            }
                        ),
                        LinearExpr.build(constant=value),
                    )
                )
    return ClosureResult("CONSISTENT", frozenset(closure), ordered_variables)


def _set_scores(reference: frozenset[Equation], code: frozenset[Equation]) -> dict[str, float]:
    intersection = len(reference & code)
    union = len(reference | code)
    precision = intersection / len(code) if code else 0.0
    recall = intersection / len(reference) if reference else 0.0
    f1 = (
        2 * precision * recall / (precision + recall)
        if precision + recall
        else 0.0
    )
    return {
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "jaccard": intersection / union if union else 1.0,
        "intersection_count": intersection,
        "reference_count": len(reference),
        "code_count": len(code),
        "union_count": union,
    }


def compare(
    reference: ParseResult,
    code: ParseResult,
) -> dict[str, object]:
    domain: set[str] = set()
    for equation in reference.obligations | code.obligations:
        domain.update(equation.variables)
    reference_closure = compute_closure(reference.obligations, domain)
    code_closure = compute_closure(code.obligations, domain)
    explicit = _set_scores(reference.obligations, code.obligations)
    if (
        reference_closure.status != "CONSISTENT"
        or code_closure.status != "CONSISTENT"
    ):
        closure = {
            "precision": 0.0,
            "recall": 0.0,
            "f1": 0.0,
            "jaccard": 0.0,
            "intersection_count": 0,
            "reference_count": len(reference_closure.equations),
            "code_count": len(code_closure.equations),
            "union_count": len(
                reference_closure.equations | code_closure.equations
            ),
        }
    else:
        closure = _set_scores(
            reference_closure.equations,
            code_closure.equations,
        )
    closure["distortion"] = 1.0 - float(closure["jaccard"])
    return {
        "explicit": explicit,
        "closure": closure,
        "reference_closure_status": reference_closure.status,
        "code_closure_status": code_closure.status,
        "reference_closure": reference_closure.serialized(),
        "code_closure": code_closure.serialized(),
        "reference_parse_diagnostics": reference.diagnostics,
        "code_parse_diagnostics": code.diagnostics,
        "code_supported_fraction": code.supported_fraction,
    }


def canonical_json(value: object) -> str:
    return json.dumps(
        value,
        ensure_ascii=True,
        sort_keys=True,
        separators=(",", ":"),
    )
