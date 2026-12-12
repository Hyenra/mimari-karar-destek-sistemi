"""MKDS — Mimari Karar Destek Sistemi FastAPI Backend Entry Point."""

from __future__ import annotations

import logging
import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

# Ensure backend directory is importable whether invoked from project root or backend/
_BACKEND_DIR = str(Path(__file__).resolve().parent)
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from core.controller import BlackboardController
from database import Base, SessionLocal, engine, get_db
from models.db_models import AnalysisHistory, ArchitectureRule
from models.schemas import AnalysisHistoryItem, AnalyzeRequest, AnalyzeResponse
from rules.seed import seed_database

logger = logging.getLogger("mkds.backend")

controller = BlackboardController()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Create database tables and idempotently seed rules.json on startup."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        inserted = seed_database(db)
        if inserted:
            logger.info("Seeded %d architecture rules into database.", inserted)
        else:
            logger.info("Architecture rules already present; startup seed skipped.")
    finally:
        db.close()
    yield


app = FastAPI(
    title="MKDS — Mimari Karar Destek Sistemi API",
    description=(
        "Blackboard mimarisi, Strategy, Visitor ve Builder tasarım desenleri üzerine kurulu "
        "deterministik kural tabanlı yazılım mimarisi karar destek motoru."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["System"])
def root() -> dict[str, str]:
    """Basic service metadata endpoint."""
    return {
        "service": "MKDS — Mimari Karar Destek Sistemi",
        "architecture": "Blackboard + Strategy + Visitor + Builder",
        "analyze_endpoint": "POST /api/analyze",
    }


@app.get("/api/health", tags=["System"])
def health_check(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Verify API and database health along with seeded rule count."""
    rule_count = db.query(ArchitectureRule).count()
    history_count = db.query(AnalysisHistory).count()
    return {
        "status": "ok",
        "seeded_architectures": rule_count,
        "total_analyses": history_count,
    }


@app.get("/api/architectures", tags=["Knowledge Base"])
def list_architectures(db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    """List all candidate architectures stored in the database."""
    rows = db.query(ArchitectureRule).all()
    return [
        {
            "id": row.id,
            "name": row.name,
            "summary": row.summary,
            "base_scores": row.base_scores,
            "pros": row.pros,
            "cons": row.cons,
            "design_patterns": row.design_patterns,
        }
        for row in rows
    ]


@app.post("/api/analyze", response_model=AnalyzeResponse, tags=["Decision Engine"])
def analyze_architecture(
    request: AnalyzeRequest,
    db: Session = Depends(get_db),
) -> AnalyzeResponse:
    """Run the deterministic Blackboard inference engine and persist the analysis history."""
    try:
        report = controller.analyze(request=request, db=db)
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    history_entry = AnalysisHistory(
        project_name=report.project_name,
        priority=report.priority,
        recommended_architecture=report.recommended_architecture,
        score=report.score,
        request_payload=request.model_dump(),
        response_payload=report.model_dump(),
    )
    db.add(history_entry)
    db.commit()

    return report


@app.get("/api/history", response_model=list[AnalysisHistoryItem], tags=["History"])
def get_analysis_history(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> list[AnalysisHistory]:
    """Return the most recent architectural analysis records."""
    return (
        db.query(AnalysisHistory)
        .order_by(AnalysisHistory.created_at.desc())
        .limit(limit)
        .all()
    )
