"""Blackboard shared memory holding intermediate and final decision state."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from core.visitor import RequirementNode, build_requirement_nodes
from models.schemas import (
    AnalyzeRequest,
    CandidateResult,
    DesignPatternItem,
    ExecutionTraceEntry,
    ExpertEvaluationItem,
    TradeoffItem,
)


@dataclass
class ArchitectureRecord:
    """In-memory snapshot of an ArchitectureRule row loaded from PostgreSQL."""

    id: str
    name: str
    summary: str
    base_scores: dict[str, int]
    scoring_rules: dict[str, Any]
    pros: list[str]
    cons: list[str]
    design_patterns: list[dict[str, str]]


@dataclass
class Blackboard:
    """
    Central shared workspace for the Blackboard architectural pattern.

    Knowledge Sources (experts) read requirements and architecture rules from
    the Blackboard and post their local scores, verdicts, and trace entries back
    without coupling to one another.
    """

    requirements: AnalyzeRequest
    architectures: dict[str, ArchitectureRecord]
    knowledge_base: dict[str, Any]
    requirement_nodes: list[RequirementNode] = field(init=False)

    # Shared mutable state written by Strategy, Experts, and Controller
    strategy_weights: dict[str, float] = field(default_factory=dict)
    expert_scores: dict[str, dict[str, int]] = field(default_factory=dict)
    expert_evaluations: list[ExpertEvaluationItem] = field(default_factory=list)
    candidate_results: list[CandidateResult] = field(default_factory=list)
    tradeoffs: list[TradeoffItem] = field(default_factory=list)
    design_patterns: list[DesignPatternItem] = field(default_factory=list)
    pros: list[str] = field(default_factory=list)
    cons: list[str] = field(default_factory=list)
    execution_trace: list[ExecutionTraceEntry] = field(default_factory=list)

    def __post_init__(self) -> None:
        self.requirement_nodes = build_requirement_nodes(self.requirements)

    def requirement_context(self, winner_id: str | None = None) -> dict[str, Any]:
        """Return a flat dictionary of requirements (plus optional winner_id) for declarative rule matching."""
        ctx = self.requirements.model_dump()
        if winner_id is not None:
            ctx["winner_id"] = winner_id
        return ctx

    def record_expert_result(
        self,
        expert_key: str,
        scores: dict[str, int],
        evaluation: ExpertEvaluationItem,
    ) -> None:
        """Persist a Knowledge Source's local scores and verdict onto the Blackboard."""
        self.expert_scores[expert_key] = scores
        self.expert_evaluations.append(evaluation)

    def add_trace(self, actor: str, message: str) -> None:
        """Append a numbered, deterministic execution trace entry."""
        step_num = len(self.execution_trace) + 1
        self.execution_trace.append(
            ExecutionTraceEntry(
                step=f"STEP {step_num:02d}",
                actor=actor,
                message=message,
            )
        )
