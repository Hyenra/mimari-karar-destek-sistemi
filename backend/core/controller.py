"""Blackboard Controller: Orchestrates Strategy, Experts, Trade-off Detection, and ReportBuilder."""

from __future__ import annotations

from collections.abc import Sequence

from sqlalchemy.orm import Session

from core.blackboard import ArchitectureRecord, Blackboard
from core.builder import ReportBuilder
from core.strategy import StrategyFactory
from experts.base_expert import BaseExpert
from experts.cost_team_expert import CostTeamExpert
from experts.performance_expert import PerformanceExpert
from experts.scalability_expert import ScalabilityExpert
from experts.security_expert import SecurityExpert
from models.db_models import ArchitectureRule
from models.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    CandidateBreakdown,
    CandidateResult,
    DesignPatternItem,
    TradeoffItem,
)
from rules.seed import evaluate_rule_conditions, load_rules_json


class BlackboardController:
    """
    Coordinates the Blackboard architectural workflow:
    1. Loads architecture rules from PostgreSQL into the Blackboard.
    2. Selects a WeightStrategy based on the user's priority profile.
    3. Executes all registered KnowledgeSource experts (Visitors).
    4. Merges weighted candidate scores and detects requirement trade-offs.
    5. Selects design patterns and pros/cons declaratively.
    6. Compiles the final AnalyzeResponse using ReportBuilder.
    """

    def __init__(
        self,
        experts: Sequence[BaseExpert] | None = None,
        builder: ReportBuilder | None = None,
    ) -> None:
        self._experts: list[BaseExpert] = list(
            experts
            if experts is not None
            else [
                CostTeamExpert(),
                PerformanceExpert(),
                SecurityExpert(),
                ScalabilityExpert(),
            ]
        )
        self._builder = builder if builder is not None else ReportBuilder()

    def analyze(self, request: AnalyzeRequest, db: Session) -> AnalyzeResponse:
        """Execute a full deterministic Blackboard inference pass and return the report."""
        knowledge_base = load_rules_json()
        architectures = self._load_architectures(db)

        if len(architectures) < 2:
            raise RuntimeError(
                "Veritabanında yeterli mimari kural kaydı bulunamadı. Lütfen seed işlemini kontrol edin."
            )

        blackboard = Blackboard(
            requirements=request,
            architectures=architectures,
            knowledge_base=knowledge_base,
        )

        # STEP 01: Initialize Blackboard
        self._log_init_trace(blackboard)

        # STEP 02: Select Strategy
        strategy = StrategyFactory.create(request.priority)
        weights = strategy.get_weights()
        blackboard.strategy_weights = weights
        blackboard.add_trace(
            actor="STRATEGY_SELECT",
            message=(
                f'Öncelik profili "{strategy.label}" seçildi → Ağırlıklar: '
                f"Maliyet/Ekip %{round(weights['cost_team'] * 100)}, "
                f"Performans %{round(weights['performance'] * 100)}, "
                f"Güvenlik %{round(weights['security'] * 100)}, "
                f"Ölçek %{round(weights['scalability'] * 100)}."
            ),
        )

        # STEP 03–06: Run Knowledge Source Experts (Visitor Pattern)
        for expert in self._experts:
            expert.evaluate(blackboard)

        # STEP 07: Merge weighted scores & detect trade-offs
        candidates = self._merge_candidate_scores(blackboard)
        blackboard.candidate_results = candidates
        winner = candidates[0]
        runner_up = candidates[1]

        tradeoffs = self._detect_tradeoffs(blackboard, winner.id)
        blackboard.tradeoffs = tradeoffs

        blackboard.add_trace(
            actor="CONTROLLER_MERGE",
            message=(
                f"Controller ağırlıklı puanları birleştirdi: "
                f"1. {winner.name} ({winner.score}/100), "
                f"2. {runner_up.name} ({runner_up.score}/100). "
                f"{len(tradeoffs)} trade-off kaydı işaretlendi."
            ),
        )

        # Select design patterns and pros/cons declaratively
        design_patterns = self._select_design_patterns(blackboard, winner.id)
        pros, cons = self._collect_pros_and_cons(blackboard, winner.id)
        blackboard.design_patterns = design_patterns
        blackboard.pros = pros
        blackboard.cons = cons

        # STEP 08: Build final report via ReportBuilder
        blackboard.add_trace(
            actor="BUILDER_REPORT",
            message=(
                f"Builder deseni ile {len(design_patterns)} tasarım deseni, "
                f"ödünleşim analizi ve karar izi nihai rapora derlendi."
            ),
        )

        return (
            self._builder.reset()
            .set_metadata(request.project_name, request.priority)
            .set_primary_and_alternative(winner, runner_up)
            .set_pros_and_cons(pros, cons)
            .set_candidates(candidates)
            .set_experts(blackboard.expert_evaluations)
            .set_design_patterns(design_patterns)
            .set_tradeoffs(tradeoffs)
            .set_execution_trace(blackboard.execution_trace)
            .build()
        )

    @staticmethod
    def _load_architectures(db: Session) -> dict[str, ArchitectureRecord]:
        """Load all ArchitectureRule rows from PostgreSQL in deterministic order."""
        rows = db.query(ArchitectureRule).all()
        order_map = {
            arch["id"]: idx
            for idx, arch in enumerate(load_rules_json().get("architectures", []))
        }
        rows.sort(key=lambda r: order_map.get(r.id, 999))

        return {
            row.id: ArchitectureRecord(
                id=row.id,
                name=row.name,
                summary=row.summary,
                base_scores=dict(row.base_scores),
                scoring_rules=dict(row.scoring_rules),
                pros=list(row.pros),
                cons=list(row.cons),
                design_patterns=list(row.design_patterns),
            )
            for row in rows
        }

    @staticmethod
    def _log_init_trace(blackboard: Blackboard) -> None:
        req = blackboard.requirements
        labels = blackboard.knowledge_base["labels"]
        blackboard.add_trace(
            actor="BLACKBOARD_INIT",
            message=(
                f'"{req.project_name}" gereksinimleri ortak belleğe yazıldı '
                f"(Bütçe: {labels['level'][req.budget]}, "
                f"Ekip: {labels['team'][req.team_size]}, "
                f"Trafik: {labels['level'][req.traffic]}, "
                f"Güvenlik: {labels['level'][req.security]}, "
                f"Ölçek: {labels['level'][req.scalability]}, "
                f"Gerçek Zamanlılık: {'Evet' if req.realtime else 'Hayır'})."
            ),
        )

    @staticmethod
    def _merge_candidate_scores(blackboard: Blackboard) -> list[CandidateResult]:
        weights = blackboard.strategy_weights
        cost_scores = blackboard.expert_scores["cost_team"]
        perf_scores = blackboard.expert_scores["performance"]
        sec_scores = blackboard.expert_scores["security"]
        scale_scores = blackboard.expert_scores["scalability"]

        scored_results: list[tuple[float, CandidateResult]] = []
        for arch_id, arch in blackboard.architectures.items():
            c_val = cost_scores[arch_id]
            p_val = perf_scores[arch_id]
            s_val = sec_scores[arch_id]
            sc_val = scale_scores[arch_id]

            weighted_score = (
                c_val * weights["cost_team"]
                + p_val * weights["performance"]
                + s_val * weights["security"]
                + sc_val * weights["scalability"]
            )

            scored_results.append(
                (
                    weighted_score,
                    CandidateResult(
                        id=arch.id,
                        name=arch.name,
                        summary=arch.summary,
                        score=int(round(weighted_score)),
                        breakdown=CandidateBreakdown(
                            cost_team=c_val,
                            performance=p_val,
                            security=s_val,
                            scalability=sc_val,
                        ),
                    ),
                )
            )

        scored_results.sort(key=lambda pair: pair[0], reverse=True)
        return [candidate for _, candidate in scored_results]

    @staticmethod
    def _detect_tradeoffs(blackboard: Blackboard, winner_id: str) -> list[TradeoffItem]:
        ctx = blackboard.requirement_context(winner_id=winner_id)
        templates = blackboard.knowledge_base.get("tradeoff_templates", [])

        detected: list[TradeoffItem] = []
        for tpl in templates:
            if evaluate_rule_conditions(
                ctx,
                conditions=tpl.get("conditions"),
                any_of=tpl.get("any_of"),
            ):
                detected.append(
                    TradeoffItem(
                        title=tpl["title"],
                        severity=tpl["severity"],
                        description=tpl["description"],
                        mitigation=tpl["mitigation"],
                    )
                )

        if not detected:
            default_tf = blackboard.knowledge_base["default_tradeoff"]
            detected.append(
                TradeoffItem(
                    title=default_tf["title"],
                    severity=default_tf["severity"],
                    description=default_tf["description"],
                    mitigation=default_tf["mitigation"],
                )
            )

        return detected

    @staticmethod
    def _select_design_patterns(
        blackboard: Blackboard,
        winner_id: str,
    ) -> list[DesignPatternItem]:
        winner_arch = blackboard.architectures[winner_id]
        patterns = [
            DesignPatternItem(**pat) for pat in winner_arch.design_patterns
        ]

        ctx = blackboard.requirement_context(winner_id=winner_id)
        for entry in blackboard.knowledge_base.get("contextual_patterns", []):
            if evaluate_rule_conditions(ctx, conditions=entry.get("conditions")):
                patterns.append(DesignPatternItem(**entry["pattern"]))

        return patterns[:5]

    @staticmethod
    def _collect_pros_and_cons(
        blackboard: Blackboard,
        winner_id: str,
    ) -> tuple[list[str], list[str]]:
        winner_arch = blackboard.architectures[winner_id]
        pros = list(winner_arch.pros)
        cons = list(winner_arch.cons)

        ctx = blackboard.requirement_context(winner_id=winner_id)
        contextual = blackboard.knowledge_base.get("contextual_pros_cons", {})

        for rule in contextual.get("pros", []):
            if evaluate_rule_conditions(ctx, conditions=rule.get("conditions")):
                pros.append(rule["text"])

        for rule in contextual.get("cons", []):
            if evaluate_rule_conditions(ctx, conditions=rule.get("conditions")):
                cons.append(rule["text"])

        return pros, cons
