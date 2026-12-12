# MKDS — Mimari Karar Destek Sistemi

Yazılım projelerinin kalite özniteliklerine (bütçe, ekip büyüklüğü, beklenen trafik, güvenlik hassasiyeti, ölçeklenebilirlik ve gerçek zamanlılık) göre deterministik ve açıklanabilir mimari önerileri üreten kural tabanlı uzman sistem.

## Mimari ve Tasarım Desenleri

Sistem herhangi bir LLM/yapay zekâ API'si kullanmadan, tamamen deterministik kurallarla çalışır:

* **Blackboard (Kara Tahta) Mimarisi (`backend/core/blackboard.py`, `controller.py`):** Proje gereksinimleri, uzman puanları, değerlendirmeler ve adım adım karar izi (`execution_trace`) ortak bellek üzerinde yönetilir.
* **Strategy Deseni (`backend/core/strategy.py`):** Seçilen öncelik profiline (*Dengeli*, *Maliyet Odaklı*, *Performans Odaklı*) göre uzman ağırlıkları çalışma zamanında değiştirilir.
* **Visitor Deseni (`backend/core/visitor.py`, `backend/experts/`):** 4 bağımsız uzman sınıfı (*Maliyet/Ekip*, *Performans*, *Güvenlik*, *Ölçeklenebilirlik*), gereksinim düğümlerini ziyaret ederek 6 aday mimariyi puanlar.
* **Builder Deseni (`backend/core/builder.py`):** Birincil öneri, güçlü alternatif, artı/eksi analizi, önerilen tasarım desenleri, trade-off uyarıları ve karar izi adım adım nihai rapora derlenir.

## Klasör Yapısı

```text
mimari-karar-destek-sistemi/
├── backend/
│   ├── core/          # Blackboard, Controller, Strategy, Visitor, Builder
│   ├── experts/       # 4 bağımsız uzman sınıfı (Knowledge Sources)
│   ├── models/        # SQLAlchemy veritabanı modelleri ve Pydantic şemaları
│   ├── rules/         # rules.json kural tabanı ve PostgreSQL seed otomasyonu
│   ├── database.py    # SQLAlchemy engine ve oturum yönetimi
│   ├── main.py        # FastAPI uygulaması ve REST endpoint'leri
│   ├── .env.example   # Örnek ortam değişkeni şablonu
│   └── requirements.txt
└── frontend/          # HTML, CSS, Vanilla JS kullanıcı arayüzü