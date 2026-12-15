"""Gerçekçi proje senaryoları: öneri, mimari açıdan beklenen kümede mi?"""

import pytest

from senaryolar import SENARYOLAR


@pytest.mark.parametrize("s", SENARYOLAR, ids=lambda s: s["ad"])
def test_senaryo_beklenen_mimariyi_onerir(analiz, s):
    rapor = analiz(**s["girdi"])
    assert rapor.candidates[0].id in s["beklenen"], s["gerekce"]


def test_celiskili_gereksinimler_odunlesim_uretir(analiz):
    rapor = analiz(budget="low", team_size="small", scalability="high", security="high", realtime=True)
    metin = " | ".join(t.title for t in rapor.tradeoffs)
    assert "Düşük Bütçe" in metin
    assert "Küçük Ekip" in metin
    assert "Gerçek Zamanlılık" in metin


def test_celiski_yoksa_varsayilan_odunlesim_doner(analiz):
    assert [t.severity for t in analiz().tradeoffs] == ["info"]


def test_oncelik_profili_sonucu_degistirir(analiz):
    """Strategy deseni: aynı girdi, farklı ağırlık profili, farklı öneri."""
    girdi = dict(budget="low", team_size="small", traffic="low", scalability="medium", realtime=True)
    assert analiz(**girdi, priority="cost").candidates[0].id == "modular_monolith"
    assert analiz(**girdi, priority="speed").candidates[0].id == "event_driven"
