"""Abstract KnowledgeSource + ExpertVisitor base class for Blackboard experts."""

from __future__ import annotations

from abc import ABC
from typing import Any

from core.blackboard import Blackboard
from core.visitor import ExpertVisitor
from models.schemas import ExpertEvaluationItem
from rules.seed import evaluate_rule_conditions


class BaseExpert(ExpertVisitor, ABC):
    """
    Base class combining the Blackboard KnowledgeSource role with the Visitor pattern.

    Subclasses declare `expert_key` and override only the `visit_*` methods
    belonging to their domain. All scoring deltas and verdict rules are read
    declaratively from the Blackboard's PostgreSQL-backed architecture rules.
    """

    expert_key: str

    def __init__(self) -> None:
        self._blackboard: Blackboard | None = None
        self._scores: dict[str, int] = {}

    def evaluate(self, blackboard: Blackboard) -> None:
        """Template Method executing one KnowledgeSource cycle on the Blackboard."""
        self._blackboard = blackboard
        expert_cfg: dict[str, Any] = blackboard.knowledge_base["expert_config"][self.expert_key]

        # 1. Seed scores from each architecture's base_scores in PostgreSQL
        self._scores = {
            arch_id: int(arch.base_scores.get(self.expert_key, 50))
            for arch_id, arch in blackboard.architectures.items()
        }

        # 2. Double-dispatch every RequirementNode to this Visitor
        for node in blackboard.requirement_nodes:
            node.accept(self)

        # 3. Apply declarative compound rules (e.g., security=high + team_size=small)
        ctx = blackboard.requirement_context()
        for arch_id, arch in blackboard.architectures.items():
            compound_rules = arch.scoring_rules.get(self.expert_key, {}).get("compound", [])
            for rule in compound_rules:
                if evaluate_rule_conditions(ctx, conditions=rule.get("conditions")):
                    self._scores[arch_id] += int(rule.get("delta", 0))

        # 4. Clamp scores to configured bounds
        min_score, max_score = expert_cfg.get("clamp", [0, 100])
        clamped_scores = {
            arch_id: max(min_score, min(max_score, score))
            for arch_id, score in self._scores.items()
        }

        # 5. Identify local top pick & resolve declarative verdict
        top_pick = self._resolve_top_pick(blackboard, clamped_scores)
        verdict = self._resolve_verdict(ctx, expert_cfg)
        weight_pct = round(blackboard.strategy_weights.get(self.expert_key, 0.25) * 100)

        evaluation = ExpertEvaluationItem(
            name=expert_cfg["name"],
            weight=weight_pct,
            top_pick=top_pick,
            verdict=verdict,
        )

        # 6. Publish results and execution trace back to the Blackboard
        blackboard.record_expert_result(self.expert_key, clamped_scores, evaluation)
        trace_message = expert_cfg["trace_template"].format(top_pick=top_pick)
        blackboard.add_trace(actor=expert_cfg["actor"], message=trace_message)

        self._blackboard = None
        self._scores = {}

    def _apply_rule_deltas(self, rule_category: str, value_key: str) -> None:
        """Apply declarative score deltas for a single visited RequirementNode."""
        if self._blackboard is None:
            return

        for arch_id, arch in self._blackboard.architectures.items():
            expert_rules = arch.scoring_rules.get(self.expert_key, {})
            category_map = expert_rules.get(rule_category, {})
            delta = category_map.get(value_key, 0)
            self._scores[arch_id] += int(delta)

    @staticmethod
    def _resolve_top_pick(blackboard: Blackboard, scores: dict[str, int]) -> str:
        """Return formatted 'Architecture Name (Score)' for the highest-scoring candidate."""
        best_arch_id = max(scores, key=lambda arch_id: scores[arch_id])
        best_arch = blackboard.architectures[best_arch_id]
        return f"{best_arch.name} ({scores[best_arch_id]})"

    @staticmethod
    def _resolve_verdict(ctx: dict[str, Any], expert_cfg: dict[str, Any]) -> str:
        """Evaluate declarative verdict rules in priority order and return the first match."""
        for rule in expert_cfg.get("verdict_rules", []):
            if evaluate_rule_conditions(
                ctx,
                conditions=rule.get("all_of"),
                any_of=rule.get("any_of"),
            ):
                return rule["verdict"]
        return expert_cfg["default_verdict"]
