"""Test senaryolarının tanımları."""

from itertools import product

ALANLAR = ("budget", "team_size", "traffic", "security", "scalability", "realtime", "priority")
MM, LAY, MS, ED, CQ, PF = (
    "modular_monolith", "layered", "microservices", "event_driven", "cqrs", "pipe_and_filter",
)


def _s(ad, degerler, beklenen, gerekce):
    return {"ad": ad, "girdi": dict(zip(ALANLAR, degerler)), "beklenen": beklenen, "gerekce": gerekce}


# İlk üçü arayüzdeki "Hızlı Senaryo" düğmeleriyle aynı girdileri kullanır.
# "beklenen": mimari bilgisine göre kabul edilebilir öneriler kümesi.
SENARYOLAR = [
    _s("E-Ticaret MVP", ("low", "small", "high", "medium", "high", False, "balanced"), {MM},
       "Küçük ekip ve düşük bütçe dağıtık sistemi kaldıramaz."),
    _s("Kurumsal Fintech", ("high", "large", "high", "high", "high", False, "balanced"), {MS, CQ},
       "Geniş kaynak; izolasyon ve denetim izi ihtiyacı."),
    _s("Gerçek Zamanlı IoT", ("medium", "medium", "high", "medium", "high", True, "speed"), {ED, PF},
       "Sürekli veri akışı asenkron işleme gerektirir."),
    _s("Kişisel Blog", ("low", "small", "low", "low", "low", False, "cost"), {LAY, MM},
       "En basit ve ucuz yapı yeterlidir."),
    _s("Üniversite Öğrenci Sistemi", ("medium", "medium", "medium", "medium", "medium", False, "balanced"), {MM, LAY},
       "Orta ölçekte tek dağıtım birimi dengelidir."),
    _s("Video Akış Platformu", ("high", "large", "high", "medium", "high", False, "balanced"), {MS, ED},
       "Servislerin bağımsız ölçeklenmesi gerekir."),
    _s("Canlı Sohbet Uygulaması", ("medium", "small", "high", "low", "high", True, "speed"), {ED},
       "Anlık mesaj dağıtımı Pub-Sub yapısına uyar."),
    _s("Hastane Randevu Sistemi", ("medium", "medium", "medium", "high", "medium", False, "balanced"), {MM, CQ},
       "Merkezi denetim ve küçük saldırı yüzeyi önemlidir."),
    _s("Yoğun Raporlama Sistemi", ("medium", "medium", "high", "high", "high", False, "speed"), {CQ},
       "Okuma yükü yazmadan ayrılmalıdır."),
    _s("Startup Doğrulama Ürünü", ("low", "small", "low", "medium", "medium", False, "cost"), {MM, LAY},
       "Hızlı çıkış ve düşük işletim maliyeti esastır."),
]


def tum_girdiler():
    """3^5 x 2 x 3 = 1458 olası gereksinim kombinasyonu."""
    seviye = ("low", "medium", "high")
    for d in product(seviye, ("small", "medium", "large"), seviye, seviye, seviye,
                     (False, True), ("balanced", "cost", "speed")):
        yield dict(zip(ALANLAR, d))
