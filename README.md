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
│   ├── core/                # Blackboard, Controller, Strategy, Visitor, Builder
│   ├── experts/             # 4 bağımsız uzman sınıfı (Knowledge Sources)
│   ├── models/              # SQLAlchemy veritabanı modelleri ve Pydantic şemaları
│   ├── rules/               # rules.json kural tabanı ve PostgreSQL seed otomasyonu
│   ├── tests/               # Senaryo, tutarlılık (1458 kombinasyon) ve REST API testleri
│   ├── database.py          # SQLAlchemy engine ve oturum yönetimi
│   ├── main.py              # FastAPI uygulaması ve REST endpoint'leri
│   ├── .env.example         # Örnek ortam değişkeni şablonu
│   ├── requirements.txt     # Çalışma zamanı bağımlılıkları
│   └── requirements-dev.txt # Test ve geliştirme bağımlılıkları (pytest, httpx)
├── docs/
│   ├── uml/                 # UML Sınıf Diyagramları (Karar Motoru & Veri Modelleri)
│   ├── MKDS_Sunum.pdf       # Proje sunum dosyası
│   ├── use_case_diagram.md  # UML Use Case Diyagramı ve kullanım senaryoları
│   ├── use_case_diagram.puml
│   └── use_case_diagram.svg
└── frontend/                # HTML, CSS, Vanilla JS kullanıcı arayüzü
```

## Kurulum ve Çalıştırma (İlk Kurulum)

### 1. Veritabanı (Docker + PostgreSQL)
Docker Desktop açıkken terminalde proje için izole bir PostgreSQL konteyneri oluşturun:

```powershell
docker run -d --name mkds-postgres -e POSTGRES_USER=mkds -e POSTGRES_PASSWORD=mkds2026 -e POSTGRES_DB=mkds_db -p 5433:5432 postgres:16
```

### 2. Backend Ortamı ve Sunucu
`backend` klasörüne geçip `.env` dosyasını oluşturun, bağımlılıkları kurun ve sunucuyu başlatın:

```powershell
cd backend
Set-Content -Path .env -Value "DATABASE_URL=postgresql+psycopg2://mkds:mkds2026@localhost:5433/mkds_db" -Encoding ascii
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Sunucu ayağa kalktığında tablolar otomatik oluşturulur ve `rules.json` verileri PostgreSQL'e aktarılır.

### 3. Frontend
VS Code üzerinden `frontend/index.html` dosyasına sağ tıklayıp **Open with Live Server** ile tarayıcıda açın. Sağ üstte **Canlı API • 127.0.0.1:8000** göstergesi yeşile döndüğünde sistem kullanıma hazırdır.

## Sonraki Çalıştırmalar (Sunum / Hızlı Başlatma)

1. `docker start mkds-postgres`
2. `cd backend` -> `.\.venv\Scripts\uvicorn main:app --host 127.0.0.1 --port 8000 --reload`
3. `frontend/index.html` -> **Open with Live Server**

*(Veritabanını kapatmak için: `docker stop mkds-postgres`)*

## API Endpoint'leri

* `POST /api/analyze` — Gereksinimleri analiz eder, mimari raporunu döner ve sonucu veritabanına kaydeder.
* `GET /api/history` — Kaydedilmiş geçmiş analizleri listeler.
* `GET /api/architectures` — Kural tabanındaki 6 aday mimariyi döner.
* `GET /api/health` — Servis durumunu kontrol eder.

## Testler

Test paketi Docker/PostgreSQL gerektirmeden geçici bir SQLite veritabanı üzerinde çalışır ve toplam **32 test** içerir (10 gerçekçi proje senaryosu, olası **1458 gereksinim kombinasyonunun** tamamında tutarlılık kontrolleri ve REST API doğrulama/geçmiş kaydı testleri):

```powershell
cd backend
.\.venv\Scripts\pip install -r requirements-dev.txt
.\.venv\Scripts\pytest tests -v
```

## UML Diyagramları ve Sunum

* **Proje Sunumu (PDF):** [`docs/MKDS_Sunum.pdf`](docs/MKDS_Sunum.pdf)
* **Use Case Diyagramı ve Senaryoları:** [`docs/use_case_diagram.md`](docs/use_case_diagram.md) (`docs/use_case_diagram.svg`, `docs/use_case_diagram.puml`)
* **Sınıf Diyagramı 1 — Karar Motoru:** [`docs/uml/class_diagram_1_karar_motoru.svg`](docs/uml/class_diagram_1_karar_motoru.svg) (`.png`)
* **Sınıf Diyagramı 2 — Veri Modelleri:** [`docs/uml/class_diagram_2_veri_modelleri.svg`](docs/uml/class_diagram_2_veri_modelleri.svg) (`.png`)

## Ekip ve Sorumluluklar

* **Ahmet Ali Yılmaz:** Backend Geliştirme (Mimari, Tasarım Desenleri, Tasarım İlkeleri, API/DB) & Dokümantasyon / Sunum
* **Alperen Göral:** Frontend Geliştirme & API Entegrasyonu
* **Ali Emir Kürklü:** UML Use Case Diyagramı, Kural Tabanı (`rules.json`) Dengeleme & Uzman Açıklamaları
* **Sena Ay:** UML Sınıf Diyagramları (Karar Motoru & Veri Modelleri) & Senaryo / Tutarlılık / API Testleri