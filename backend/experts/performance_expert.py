"""Performance Knowledge Source (KS_PERFORMANCE)."""

from __future__ import annotations

from core.visitor import RealtimeNode, TrafficNode
from experts.base_expert import BaseExpert


class PerformanceExpert(BaseExpert):
    """Evaluates candidate architectures against traffic load and real-time latency constraints."""

    expert_key = "performance"

    def visit_traffic(self, node: TrafficNode) -> None:
        self._apply_rule_deltas("traffic", node.value)

    def visit_realtime(self, node: RealtimeNode) -> None:
        self._apply_rule_deltas("realtime", "true" if node.value else "false")
