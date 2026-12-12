"""Pydantic request and response schemas matching the MKDS frontend API contract."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

LevelType = Literal["low", "medium", "high"]
TeamSizeType = Literal["small", "medium", "large"]
PriorityType = Literal["balanced", "cost", "speed"]
SeverityType = Literal["high", "medium", "info"]


class AnalyzeRequest(BaseModel):
    """Input requirements submitted to POST /api/analyze."""

    project_name: str = Field(..., min_length=1, max_length=200, description="Analiz edilecek proje adı")
    budget: LevelType = Field(default="medium", description="Bütçe düzeyi")
    team_size: TeamSizeType = Field(default="medium", description="Ekip büyüklüğü")
    traffic: LevelType = Field(default="medium", description="Beklenen trafik düzeyi")
    security: LevelType = Field(default="medium", description="Güvenlik hassasiyeti")
    scalability: LevelType = Field(default="medium", description="Ölçeklenebilirlik ihtiyacı")
    realtime: bool = Field(default=False, description="Gerçek zamanlılık kritik mi?")
    priority: PriorityType = Field(default="balanced", description="Öncelik strateji profili")

    @field_validator("project_name")
    @classmethod
    def strip_project_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Proje adı boş olamaz.")
        return cleaned


class CandidateBreakdown(BaseModel):
    """Per-expert unweighted scores for a candidate architecture."""

    cost_team: int = Field(..., ge=0, le=100)
    performance: int = Field(..., ge=0, le=100)
    security: int = Field(..., ge=0, le=100)
    scalability: int = Field(..., ge=0, le=100)


class CandidateResult(BaseModel):
    """Weighted score and breakdown for one candidate architecture."""

    id: str
    name: str
    summary: str
    score: int = Field(..., ge=0, le=100)
    breakdown: CandidateBreakdown


class ExpertEvaluationItem(BaseModel):
    """Evaluation summary produced by a single Knowledge Source expert."""

    name: str
    weight: int = Field(..., ge=0, le=100)
    top_pick: str
    verdict: str


class DesignPatternItem(BaseModel):
    """Recommended software design pattern."""

    name: str
    category: str
    reason: str


class TradeoffItem(BaseModel):
    """Detected architectural trade-off or requirement conflict."""

    title: str
    severity: SeverityType
    description: str
    mitigation: str


class ExecutionTraceEntry(BaseModel):
    """Single deterministic step in the Blackboard execution trace."""

    step: str
    actor: str
    message: str


class AnalyzeResponse(BaseModel):
    """Complete architectural decision report returned by POST /api/analyze."""

    project_name: str
    priority: PriorityType
    recommended_architecture: str
    score: int = Field(..., ge=0, le=100)
    summary: str
    alternative_architecture: str
    alternative_score: int = Field(..., ge=0, le=100)
    pros: list[str]
    cons: list[str]
    candidates: list[CandidateResult]
    experts: list[ExpertEvaluationItem]
    design_patterns: list[DesignPatternItem]
    tradeoffs: list[TradeoffItem]
    execution_trace: list[ExecutionTraceEntry]


class AnalysisHistoryItem(BaseModel):
    """Summary item for GET /api/history."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    project_name: str
    priority: str
    recommended_architecture: str
    score: int
    created_at: datetime
