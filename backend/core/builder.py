"""Builder design pattern: Step-by-step assembly of the final AnalyzeResponse report."""

from __future__ import annotations

from models.schemas import (
    AnalyzeResponse,
    CandidateResult,
    DesignPatternItem,
    ExecutionTraceEntry,
    ExpertEvaluationItem,
    PriorityType,
    TradeoffItem,
)


class ReportBuilder:
    """Fluent Builder that incrementally constructs a validated AnalyzeResponse."""

    def __init__(self) -> None:
        self.reset()

    def reset(self) -> ReportBuilder:
        """Clear builder state for a fresh report."""
        self._project_name: str = ""
        self._priority: PriorityType = "balanced"
        self._recommended_architecture: str = ""
        self._score: int = 0
        self._summary: str = ""
        self._alternative_architecture: str = ""
        self._alternative_score: int = 0
        self._pros: list[str] = []
        self._cons: list[str] = []
        self._candidates: list[CandidateResult] = []
        self._experts: list[ExpertEvaluationItem] = []
        self._design_patterns: list[DesignPatternItem] = []
        self._tradeoffs: list[TradeoffItem] = []
        self._execution_trace: list[ExecutionTraceEntry] = []
        return self

    def set_metadata(self, project_name: str, priority: PriorityType) -> ReportBuilder:
        self._project_name = project_name
        self._priority = priority
        return self

    def set_primary_and_alternative(
        self,
        winner: CandidateResult,
        runner_up: CandidateResult,
    ) -> ReportBuilder:
        self._recommended_architecture = winner.name
        self._score = winner.score
        self._summary = winner.summary
        self._alternative_architecture = runner_up.name
        self._alternative_score = runner_up.score
        return self

    def set_pros_and_cons(self, pros: list[str], cons: list[str]) -> ReportBuilder:
        self._pros = list(pros)
        self._cons = list(cons)
        return self

    def set_candidates(self, candidates: list[CandidateResult]) -> ReportBuilder:
        self._candidates = list(candidates)
        return self

    def set_experts(self, experts: list[ExpertEvaluationItem]) -> ReportBuilder:
        self._experts = list(experts)
        return self

    def set_design_patterns(self, patterns: list[DesignPatternItem]) -> ReportBuilder:
        self._design_patterns = list(patterns)
        return self

    def set_tradeoffs(self, tradeoffs: list[TradeoffItem]) -> ReportBuilder:
        self._tradeoffs = list(tradeoffs)
        return self

    def set_execution_trace(self, trace: list[ExecutionTraceEntry]) -> ReportBuilder:
        self._execution_trace = list(trace)
        return self

    def build(self) -> AnalyzeResponse:
        """Validate and return the final immutable AnalyzeResponse object."""
        return AnalyzeResponse(
            project_name=self._project_name,
            priority=self._priority,
            recommended_architecture=self._recommended_architecture,
            score=self._score,
            summary=self._summary,
            alternative_architecture=self._alternative_architecture,
            alternative_score=self._alternative_score,
            pros=self._pros,
            cons=self._cons,
            candidates=self._candidates,
            experts=self._experts,
            design_patterns=self._design_patterns,
            tradeoffs=self._tradeoffs,
            execution_trace=self._execution_trace,
        )
