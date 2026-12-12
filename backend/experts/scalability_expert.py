"""Scalability Knowledge Source (KS_SCALABILITY)."""

from __future__ import annotations

from core.visitor import ScalabilityNode
from experts.base_expert import BaseExpert


class ScalabilityExpert(BaseExpert):
    """Evaluates candidate architectures against horizontal/vertical scaling demands."""

    expert_key = "scalability"

    def visit_scalability(self, node: ScalabilityNode) -> None:
        self._apply_rule_deltas("scalability", node.value)
