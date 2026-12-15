# MKDS — UML Use Case Diyagramı

Bu doküman, `frontend/index.html` kullanıcı arayüzü ve `backend/main.py` FastAPI REST servisleri temel alınarak hazırlanmış **Mimari Karar Destek Sistemi (MKDS)** UML Use Case diyagramını ve kullanım senaryolarını içerir.

- **Görsel SVG Diyagram:** [`use_case_diagram.svg`](./use_case_diagram.svg)
- **PlantUML Kaynağı:** [`use_case_diagram.puml`](./use_case_diagram.puml)

![MKDS UML Use Case Diyagramı](./use_case_diagram.svg)

---

## Mermaid Akış Diyagramı (GitHub Önizleme)

```mermaid
flowchart LR
  User["Kullanıcı (Yazılım Mimarı)"]
  ApiClient["Harici API İstemcisi (REST / Swagger)"]
  DB[("PostgreSQL Veritabanı")]

  subgraph MKDS["MKDS — Mimari Karar Destek Sistemi"]
    subgraph FE["Web Arayüzü (frontend/index.html)"]
      UC01(["UC-01: Proje Gereksinimlerini Girme"])
      UC02(["UC-02: Strateji Ağırlıklarını Görüntüleme"])
      UC03(["UC-03: Hızlı Senaryo Preset Yükleme"])
      UC04(["UC-04: Alan Açıklaması Tooltip Görüntüleme"])
      UC05(["UC-05: Formu Sıfırlama"])
      UC06(["UC-06: Mimari Analizi Başlatma"])
      UC07(["UC-07: Demo / Fallback Motorunu Çalıştırma"])
      UC08(["UC-08: Analiz Raporunu Görüntüleme"])
      UC10(["UC-10: JSON Yükünü İnceleme ve Kopyalama"])
      UC11(["UC-11: Raporu Yazdırma / PDF Dışa Aktarma"])
      UC12(["UC-12: Tema ve Demo Modu Ayarlama"])
    end

    subgraph BE["Backend REST API (backend/main.py)"]
      UC09(["UC-09: Blackboard Analizini Çalıştırma — POST /api/analyze"])
      UC13(["UC-13: Analiz Geçmişini Veritabanına Kaydetme"])
      UC14(["UC-14: Geçmiş Analizleri Listeleme — GET /api/history"])
      UC15(["UC-15: Aday Mimarileri Listeleme — GET /api/architectures"])
      UC16(["UC-16: Sistem Sağlığını Kontrol Etme — GET /api/health & GET /"])
    end
  end

  User --- UC01
  User --- UC06
  User --- UC08
  User --- UC12

  ApiClient --- UC09
  ApiClient --- UC14
  ApiClient --- UC15
  ApiClient --- UC16

  UC09 --- DB
  UC13 --- DB
  UC14 --- DB
  UC15 --- DB
  UC16 --- DB

  UC01 -. "<<include>>" .-> UC02
  UC06 -. "<<include>>" .-> UC01
  UC06 -. "<<include>>" .-> UC09
  UC06 -. "<<include>>" .-> UC08
  UC09 -. "<<include>>" .-> UC13

  UC03 -. "<<extend>>" .-> UC01
  UC04 -. "<<extend>>" .-> UC01
  UC05 -. "<<extend>>" .-> UC01
  UC07 -. "<<extend>>" .-> UC06
  UC10 -. "<<extend>>" .-> UC08
  UC11 -. "<<extend>>" .-> UC08
```

---

## Aktörler

| Aktör | Tip | Açıklama |
| --- | --- | --- |
| **Kullanıcı (Yazılım Mimarı)** | Birincil Aktör | `frontend/index.html` üzerinden proje kısıtlarını girer, analiz başlatır, raporu ve karar izini inceler. |
| **Harici API İstemcisi** | Birincil Aktör | `backend/main.py` tarafından sunulan REST endpoint'lerini (`/api/analyze`, `/api/history`, `/api/architectures`, `/api/health`) doğrudan çağırır. |
| **PostgreSQL Veritabanı** | İkincil Aktör | `architecture_rules` tablosunda kural tabanını barındırır; `analysis_history` tablosunda tamamlanan analiz kayıtlarını saklar. |

---

## Use Case Tanımları

| ID | Use Case | Kaynak Bileşen | Açıklama |
| --- | --- | --- | --- |
| **UC-01** | Proje Gereksinimlerini Girme & Doğrulama | `index.html` (`#requirements-form`) | Proje adı, bütçe, ekip büyüklüğü, trafik, güvenlik, ölçeklenebilirlik, öncelik profili ve gerçek zamanlılık alanlarının girilmesi ve zorunlu proje adı kontrolü. |
| **UC-02** | Strateji Ağırlıklarını Görüntüleme | `index.html` (`#strategy-preview`) | Seçilen öncelik profiline (`balanced`, `cost`, `speed`) göre 4 uzmanın yüzde ağırlıklarının canlı önizlenmesi. |
| **UC-03** | Hızlı Senaryo (Preset) Yükleme | `index.html` (`.preset-btn`) | *E-Ticaret MVP*, *Kurumsal Fintech* veya *Gerçek Zamanlı IoT* hazır senaryolarının tek tıkla forma doldurulması. |
| **UC-04** | Alan Açıklaması (Tooltip) Görüntüleme | `index.html` (`.info-tooltip-btn`) | Form alanlarındaki `?` bilgi düğmeleri üzerinden teknik açıklamaların görüntülenmesi. |
| **UC-05** | Formu Sıfırlama | `index.html` (`#reset-btn`) | Form girdilerinin ve açık rapor panelinin başlangıç durumuna döndürülmesi. |
| **UC-06** | Mimari Analizi Başlatma | `index.html` (`#analyze-btn`) | Gereksinimlerin doğrulanıp analiz sürecinin tetiklenmesi (canlı API veya yerel fallback). |
| **UC-07** | Demo / Fallback Motorunu Çalıştırma | `index.html` (`#demo-mode-toggle`, `#fallback-banner`) | Demo/Mock modu açıkken veya `127.0.0.1:8000` API'sine erişilemediğinde yerel deterministik motorun devreye girmesi. |
| **UC-08** | Analiz Raporunu Görüntüleme | `index.html` (`#state-report`) | Önerilen birincil mimari, alternatif mimari, skor halkası, artı/eksi analizi, 6 aday sıralaması, 4 uzman görüşü, tasarım desenleri, trade-off analizi ve adım adım karar izinin görüntülenmesi. |
| **UC-09** | Blackboard Analizini Çalıştırma | `main.py` (`POST /api/analyze`) | `BlackboardController.analyze()` ile PostgreSQL'deki kuralları okuyup deterministik uzman çıkarım raporunu üretme. |
| **UC-10** | JSON Yükünü İnceleme ve Kopyalama | `index.html` (`#toggle-json-btn`, `#copy-json-btn`) | Request/Response JSON payload'larının açılıp incelenmesi ve panoya kopyalanması. |
| **UC-11** | Raporu Yazdırma / PDF Dışa Aktarma | `index.html` (`#print-report-btn`) | Üretilen mimari karar raporunun tarayıcı yazdırma/PDF görünümüyle dışa aktarılması. |
| **UC-12** | Tema ve Demo Modu Ayarlama | `index.html` (`#theme-toggle-btn`, `#demo-mode-toggle`) | Koyu/Aydınlık tema ve Demo/Mock çalışma modu tercihlerinin değiştirilmesi. |
| **UC-13** | Analiz Geçmişini Veritabanına Kaydetme | `main.py` (`AnalysisHistory`) | `POST /api/analyze` sonucu oluşan rapor ve girdi payload'ının `analysis_history` tablosuna yazılması. |
| **UC-14** | Geçmiş Analizleri Listeleme | `main.py` (`GET /api/history`) | Kaydedilmiş son analiz kayıtlarının `limit` (1–100) parametresiyle tarihe göre azalan sırada sorgulanması. |
| **UC-15** | Aday Mimarileri Listeleme | `main.py` (`GET /api/architectures`) | Veritabanındaki 6 aday mimarinin temel puan, özet, artı/eksi ve tasarım deseni bilgilerinin dönülmesi. |
| **UC-16** | Sistem Sağlığını Kontrol Etme | `main.py` (`GET /api/health`, `GET /`) | API durumu, seeded kural sayısı ve toplam analiz sayısının sorgulanması. |

---

## İlişki Özeti (`<<include>>` ve `<<extend>>`)

- **`UC-01` `<<include>>` `UC-02`:** Gereksinim formunda öncelik profili her zaman aktif uzman ağırlıklarını günceller.
- **`UC-06` `<<include>>` `UC-01`, `UC-09`, `UC-08`:** Analiz başlatma akışı form doğrulamasını, canlı API analizini ve raporun görüntülenmesini kapsar.
- **`UC-09` `<<include>>` `UC-13`:** Her başarılı `POST /api/analyze` çağrısı analiz kaydını `analysis_history` tablosuna yazar.
- **`UC-03`, `UC-04`, `UC-05` `<<extend>>` `UC-01`:** Hazır senaryo yükleme, tooltip yardımı ve form sıfırlama isteğe bağlı form etkileşimleridir.
- **`UC-07` `<<extend>>` `UC-06`:** Demo/Mock modu aktifse veya backend erişilemiyorsa yerel fallback motoru devreye girer.
- **`UC-10`, `UC-11` `<<extend>>` `UC-08`:** JSON inceleme/kopyalama ve yazdırma/PDF alma, rapor görüntülendikten sonra isteğe bağlı kullanılır.
