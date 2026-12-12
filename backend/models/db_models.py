"""SQLAlchemy ORM models for storing architecture rules and analysis history."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class ArchitectureRule(Base):
    """Stores declarative scoring rules, metadata, pros/cons, and patterns per architecture."""

    __tablename__ = "architecture_rules"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    base_scores: Mapped[dict] = mapped_column(JSON, nullable=False)
    scoring_rules: Mapped[dict] = mapped_column(JSON, nullable=False)
    pros: Mapped[list] = mapped_column(JSON, nullable=False)
    cons: Mapped[list] = mapped_column(JSON, nullable=False)
    design_patterns: Mapped[list] = mapped_column(JSON, nullable=False)


class AnalysisHistory(Base):
    """Persists completed architectural decision analyses for auditing and history."""

    __tablename__ = "analysis_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True, index=True)
    project_name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    priority: Mapped[str] = mapped_column(String(32), nullable=False)
    recommended_architecture: Mapped[str] = mapped_column(String(128), nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    request_payload: Mapped[dict] = mapped_column(JSON, nullable=False)
    response_payload: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
