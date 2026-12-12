"""Idempotent database seeder and JSON rule loader for MKDS."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from models.db_models import ArchitectureRule

RULES_JSON_PATH = Path(__file__).resolve().parent / "rules.json"


@lru_cache(maxsize=1)
def load_rules_json() -> dict[str, Any]:
    """Load and cache the declarative rules.json knowledge base."""
    with RULES_JSON_PATH.open("r", encoding="utf-8") as file:
        return json.load(file)


def seed_database(db: Session) -> int:
    """
    Populate the architecture_rules table from rules.json if empty or missing entries.

    Idempotent: existing architecture records are left intact.
    Returns the number of newly inserted records.
    """
    data = load_rules_json()
    architectures = data.get("architectures", [])

    existing_ids = {
        row[0] for row in db.query(ArchitectureRule.id).all()
    }

    inserted = 0
    for arch in architectures:
        if arch["id"] in existing_ids:
            continue

        rule = ArchitectureRule(
            id=arch["id"],
            name=arch["name"],
            summary=arch["summary"],
            base_scores=arch["base_scores"],
            scoring_rules=arch["scoring_rules"],
            pros=arch["pros"],
            cons=arch["cons"],
            design_patterns=arch["design_patterns"],
        )
        db.add(rule)
        inserted += 1

    if inserted > 0:
        db.commit()

    return inserted


def evaluate_rule_conditions(
    context: dict[str, Any],
    conditions: dict[str, Any] | None = None,
    any_of: list[dict[str, Any]] | None = None,
) -> bool:
    """
    Declaratively evaluate a rule's condition map against a runtime context.

    Supports:
    - Exact equality: {"budget": "low"}
    - Set membership: {"winner_in": ["microservices", "event_driven"]}
    - Set exclusion:  {"winner_not_in": ["event_driven"]}
    - Disjunction:    any_of=[{"traffic": "high"}, {"scalability": "high"}]
    """
    if conditions:
        for key, expected in conditions.items():
            if key == "winner_in":
                if context.get("winner_id") not in expected:
                    return False
            elif key == "winner_not_in":
                if context.get("winner_id") in expected:
                    return False
            else:
                if context.get(key) != expected:
                    return False

    if any_of:
        matched_any = any(
            all(context.get(k) == v for k, v in group.items())
            for group in any_of
        )
        if not matched_any:
            return False

    return True
