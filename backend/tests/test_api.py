"""REST uç noktaları: doğrulama ve geçmiş kaydı."""

import pytest


def test_analiz_yapilir_ve_gecmise_kaydedilir(client):
    yanit = client.post("/api/analyze", json={"project_name": "  API Testi  ", "budget": "low"})
    assert yanit.status_code == 200
    assert yanit.json()["project_name"] == "API Testi"
    assert client.get("/api/history").json()[0]["project_name"] == "API Testi"


@pytest.mark.parametrize("govde", [
    {},
    {"project_name": "   "},
    {"project_name": "X", "budget": "cok"},
    {"project_name": "X", "team_size": "high"},
    {"project_name": "X" * 201},
], ids=["bos-govde", "bos-ad", "gecersiz-butce", "gecersiz-ekip", "uzun-ad"])
def test_gecersiz_girdi_reddedilir(client, govde):
    assert client.post("/api/analyze", json=govde).status_code == 422


def test_alti_mimari_listelenir(client):
    assert len(client.get("/api/architectures").json()) == 6
    assert client.get("/api/health").json()["status"] == "ok"
