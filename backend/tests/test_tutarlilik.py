"""Olası 1458 girdinin tamamında geçerli olması gereken tutarlılık kuralları."""

import pytest

from rules.seed import load_rules_json

KISA_AD = ("Modüler Monolitik", "Katmanlı", "Mikroservis", "Event-Driven", "CQRS", "Pipe-and-Filter")


def test_rapor_her_girdide_eksiksiz(tum_sonuclar):
    assert len(tum_sonuclar) == 1458
    for girdi, r in tum_sonuclar:
        assert len(r.candidates) == 6, girdi
        assert len(r.experts) == 4, girdi
        assert [e.step for e in r.execution_trace] == [f"STEP {i:02d}" for i in range(1, 9)], girdi
        assert r.tradeoffs and r.pros and r.cons and 1 <= len(r.design_patterns) <= 5, girdi


def test_siralama_ve_ozet_alanlari_tutarli(tum_sonuclar):
    for girdi, r in tum_sonuclar:
        skorlar = [c.score for c in r.candidates]
        assert skorlar == sorted(skorlar, reverse=True), girdi
        assert (r.recommended_architecture, r.score) == (r.candidates[0].name, skorlar[0]), girdi
        assert (r.alternative_architecture, r.alternative_score) == (r.candidates[1].name, skorlar[1]), girdi


def test_ayni_girdi_ayni_ciktiyi_verir(analiz, tum_sonuclar):
    for girdi, r in tum_sonuclar[::50]:
        assert analiz(**girdi) == r


def test_strateji_agirliklari_toplami_bir():
    for ad, agirlik in load_rules_json()["strategy_weights"].items():
        assert sum(agirlik.values()) == pytest.approx(1.0), ad


@pytest.mark.parametrize("mimari", [a["id"] for a in load_rules_json()["architectures"]])
def test_her_mimari_en_az_bir_girdide_onerilir(tum_sonuclar, mimari):
    kazandigi = sum(r.candidates[0].id == mimari for _, r in tum_sonuclar)
    assert kazandigi > 0, f"{mimari} 1458 girdinin hiçbirinde birinci olmuyor (rules.json puanları)"


def test_uzman_aciklamasi_kendi_tercihini_anar(tum_sonuclar):
    """Açıklama mimari adı veriyorsa uzmanın en yüksek puanlı tercihi de aralarında olmalı."""
    celiskiler = set()
    for _, r in tum_sonuclar:
        for u in r.experts:
            anilan = [ad for ad in KISA_AD if ad in u.verdict]
            tercih = next(ad for ad in KISA_AD if u.top_pick.startswith(ad))
            if anilan and tercih not in anilan:
                celiskiler.add(f"{u.name}: tercih {u.top_pick}, açıklamada {anilan}")
    assert not celiskiler, "\n".join(sorted(celiskiler))


def test_birinci_aday_ham_puanda_da_birincidir(tum_sonuclar):
    """Sıralama yuvarlanmış skora göre yapılırsa ham puanı düşük aday öne geçebilir."""
    agirliklar = load_rules_json()["strategy_weights"]
    hatali = 0
    for girdi, r in tum_sonuclar:
        w = agirliklar[girdi["priority"]]
        ham = [sum(getattr(c.breakdown, k) * w[k] for k in w) for c in r.candidates]
        hatali += ham[0] < max(ham) - 1e-9
    assert hatali == 0, f"{hatali} girdide ham puanı daha düşük aday birinci (controller.py sıralaması)"
