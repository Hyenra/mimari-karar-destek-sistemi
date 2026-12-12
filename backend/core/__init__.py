"""Core architectural patterns (Blackboard, Visitor, Strategy, Builder, Controller)."""

from .blackboard import ArchitectureRecord, Blackboard
from .builder import ReportBuilder
from .controller import BlackboardController
from .strategy import (
    BalancedStrategy,
    CostFocusedStrategy,
    SpeedFocusedStrategy,
    StrategyFactory,
    WeightStrategy,
)
from .visitor import (
    BudgetNode,
    ExpertVisitor,
    RealtimeNode,
    RequirementNode,
    ScalabilityNode,
    SecurityNode,
    TeamSizeNode,
    TrafficNode,
    build_requirement_nodes,
)

__all__ = [
    "ArchitectureRecord",
    "Blackboard",
    "BlackboardController",
    "ReportBuilder",
    "WeightStrategy",
    "BalancedStrategy",
    "CostFocusedStrategy",
    "SpeedFocusedStrategy",
    "StrategyFactory",
    "RequirementNode",
    "BudgetNode",
    "TeamSizeNode",
    "TrafficNode",
    "SecurityNode",
    "ScalabilityNode",
    "RealtimeNode",
    "ExpertVisitor",
    "build_requirement_nodes",
]
