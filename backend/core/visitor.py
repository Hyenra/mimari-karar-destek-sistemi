"""Visitor design pattern: RequirementNode hierarchy and ExpertVisitor interface."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass

from models.schemas import AnalyzeRequest


class RequirementNode(ABC):
    """Abstract element in the Visitor pattern representing a single project requirement."""

    @abstractmethod
    def accept(self, visitor: ExpertVisitor) -> None:
        """Dispatch this requirement node to the given ExpertVisitor."""


@dataclass(frozen=True)
class BudgetNode(RequirementNode):
    """Budget constraint node (low | medium | high)."""

    value: str

    def accept(self, visitor: ExpertVisitor) -> None:
        visitor.visit_budget(self)


@dataclass(frozen=True)
class TeamSizeNode(RequirementNode):
    """Engineering team size node (small | medium | large)."""

    value: str

    def accept(self, visitor: ExpertVisitor) -> None:
        visitor.visit_team_size(self)


@dataclass(frozen=True)
class TrafficNode(RequirementNode):
    """Expected daily traffic volume node (low | medium | high)."""

    value: str

    def accept(self, visitor: ExpertVisitor) -> None:
        visitor.visit_traffic(self)


@dataclass(frozen=True)
class SecurityNode(RequirementNode):
    """Security & compliance sensitivity node (low | medium | high)."""

    value: str

    def accept(self, visitor: ExpertVisitor) -> None:
        visitor.visit_security(self)


@dataclass(frozen=True)
class ScalabilityNode(RequirementNode):
    """Horizontal scalability requirement node (low | medium | high)."""

    value: str

    def accept(self, visitor: ExpertVisitor) -> None:
        visitor.visit_scalability(self)


@dataclass(frozen=True)
class RealtimeNode(RequirementNode):
    """Real-time / low-latency processing requirement node (bool)."""

    value: bool

    def accept(self, visitor: ExpertVisitor) -> None:
        visitor.visit_realtime(self)


class ExpertVisitor(ABC):
    """
    Visitor interface implemented by Knowledge Source experts.

    Concrete experts override only the visit methods relevant to their domain,
    keeping each expert focused and adhering to Interface Segregation & Open-Closed principles.
    """

    def visit_budget(self, node: BudgetNode) -> None:
        """Evaluate budget constraint."""

    def visit_team_size(self, node: TeamSizeNode) -> None:
        """Evaluate team size constraint."""

    def visit_traffic(self, node: TrafficNode) -> None:
        """Evaluate expected traffic constraint."""

    def visit_security(self, node: SecurityNode) -> None:
        """Evaluate security sensitivity constraint."""

    def visit_scalability(self, node: ScalabilityNode) -> None:
        """Evaluate scalability constraint."""

    def visit_realtime(self, node: RealtimeNode) -> None:
        """Evaluate real-time processing constraint."""


def build_requirement_nodes(requirements: AnalyzeRequest) -> list[RequirementNode]:
    """Convert an AnalyzeRequest into an ordered list of visitable RequirementNode objects."""
    return [
        BudgetNode(value=requirements.budget),
        TeamSizeNode(value=requirements.team_size),
        TrafficNode(value=requirements.traffic),
        SecurityNode(value=requirements.security),
        ScalabilityNode(value=requirements.scalability),
        RealtimeNode(value=requirements.realtime),
    ]
