"""Security Knowledge Source (KS_SECURITY)."""

from __future__ import annotations

from core.visitor import SecurityNode
from experts.base_expert import BaseExpert


class SecurityExpert(BaseExpert):
    """Evaluates candidate architectures against security sensitivity and isolation requirements."""

    expert_key = "security"

    def visit_security(self, node: SecurityNode) -> None:
        self._apply_rule_deltas("security", node.value)
