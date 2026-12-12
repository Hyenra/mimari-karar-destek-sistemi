"""Strategy design pattern: Dynamic expert weighting profiles."""

from __future__ import annotations

from abc import ABC, abstractmethod

from rules.seed import load_rules_json


class WeightStrategy(ABC):
    """Abstract strategy defining expert score weights for a priority profile."""

    strategy_key: str

    @property
    @abstractmethod
    def label(self) -> str:
        """Human-readable Turkish label for this strategy."""

    def get_weights(self) -> dict[str, float]:
        """Return expert weights loaded declaratively from rules.json."""
        rules = load_rules_json()
        return dict(rules["strategy_weights"][self.strategy_key])


class BalancedStrategy(WeightStrategy):
    """Equal weight distribution across all four experts (25/25/25/25)."""

    strategy_key = "balanced"

    @property
    def label(self) -> str:
        return load_rules_json()["labels"]["priority"]["balanced"]


class CostFocusedStrategy(WeightStrategy):
    """Prioritizes cost and team operational sustainability (45/15/20/20)."""

    strategy_key = "cost"

    @property
    def label(self) -> str:
        return load_rules_json()["labels"]["priority"]["cost"]


class SpeedFocusedStrategy(WeightStrategy):
    """Prioritizes runtime performance and horizontal scalability (10/40/15/35)."""

    strategy_key = "speed"

    @property
    def label(self) -> str:
        return load_rules_json()["labels"]["priority"]["speed"]


class StrategyFactory:
    """Registry-based factory resolving priority keys to WeightStrategy instances."""

    _REGISTRY: dict[str, type[WeightStrategy]] = {
        "balanced": BalancedStrategy,
        "cost": CostFocusedStrategy,
        "speed": SpeedFocusedStrategy,
    }

    @classmethod
    def create(cls, priority: str) -> WeightStrategy:
        """Instantiate the WeightStrategy registered for the given priority key."""
        strategy_cls = cls._REGISTRY.get(priority, BalancedStrategy)
        return strategy_cls()
