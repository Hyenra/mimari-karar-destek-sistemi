"""Test ortamı: Docker/PostgreSQL gerektirmeden geçici bir SQLite veritabanı kullanır."""

import os
import sys
import tempfile
from pathlib import Path

# database.py import edilmeden ÖNCE ayarlanmalı; böylece .env içindeki gerçek veritabanına dokunulmaz.
_TMP = tempfile.mkdtemp(prefix="mkds_test_")
os.environ["DATABASE_URL"] = "sqlite:///" + (Path(_TMP) / "test.db").as_posix()
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest
from fastapi.testclient import TestClient

from core.controller import BlackboardController
from database import Base, SessionLocal, engine
from models.schemas import AnalyzeRequest
from rules.seed import seed_database
from senaryolar import tum_girdiler


@pytest.fixture(scope="session")
def analiz():
    """Gereksinimleri alıp AnalyzeResponse döndüren fonksiyon."""
    Base.metadata.create_all(engine)
    db = SessionLocal()
    seed_database(db)
    controller = BlackboardController()
    yield lambda **g: controller.analyze(AnalyzeRequest(**{"project_name": "Test", **g}), db)
    db.close()


@pytest.fixture(scope="session")
def tum_sonuclar(analiz):
    """Olası 1458 girdinin tamamının (girdi, rapor) listesi."""
    return [(g, analiz(**g)) for g in tum_girdiler()]


@pytest.fixture(scope="session")
def client():
    from main import app

    with TestClient(app) as c:
        yield c
