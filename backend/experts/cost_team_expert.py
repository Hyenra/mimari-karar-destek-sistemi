"""Cost & Team Knowledge Source (KS_COST_TEAM)."""

from __future__ import annotations

from core.visitor import BudgetNode, TeamSizeNode
from experts.base_expert import BaseExpert


class CostTeamExpert(BaseExpert):
    """Evaluates candidate architectures against budget and engineering team size."""

    expert_key = "cost_team"

    def visit_budget(self, node: BudgetNode) -> None:
        self._apply_rule_deltas("budget", node.value)

    def visit_team_size(self, node: TeamSizeNode) -> None:
        self._apply_rule_deltas("team_size", node.value)
