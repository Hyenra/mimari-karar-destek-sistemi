/**
 * MKDS — Mimari Karar Destek Sistemi (Frontend Application)
 * Pure Vanilla JavaScript (ES6+) — No external frameworks.
 *
 * API Contract:
 *   POST http://127.0.0.1:8000/api/analyze
 *   Body: {
 *     project_name: string,
 *     budget: "low" | "medium" | "high",
 *     team_size: "small" | "medium" | "large",
 *     traffic: "low" | "medium" | "high",
 *     security: "low" | "medium" | "high",
 *     scalability: "low" | "medium" | "high",
 *     realtime: boolean,
 *     priority: "balanced" | "cost" | "speed"
 *   }
 */

(() => {
  "use strict";

  const API_URL = "http://127.0.0.1:8000/api/analyze";
  const API_TIMEOUT_MS = 3500;

  // =========================================================================
  // LABELS & STRATEGY PROFILES
  // =========================================================================

  const LABELS = {
    level: { low: "Düşük", medium: "Orta", high: "Yüksek" },
    team: {
      small: "Küçük (1-3 kişi)",
      medium: "Orta (4-8 kişi)",
      large: "Büyük (9+ kişi)",
    },
    priority: {
      balanced: "Dengeli",
      cost: "Maliyet Odaklı",
      speed: "Performans Odaklı",
    },
  };

  const STRATEGY_WEIGHTS = {
    balanced: {
      cost_team: 0.25,
      performance: 0.25,
      security: 0.25,
      scalability: 0.25,
    },
    cost: {
      cost_team: 0.45,
      performance: 0.15,
      security: 0.2,
      scalability: 0.2,
    },
    speed: {
      cost_team: 0.1,
      performance: 0.4,
      security: 0.15,
      scalability: 0.35,
    },
  };

  const PRESETS = {
    ecommerce: {
      project_name: "E-Ticaret Platformu MVP",
      budget: "low",
      team_size: "small",
      traffic: "high",
      security: "medium",
      scalability: "high",
      realtime: false,
      priority: "balanced",
    },
    fintech: {
      project_name: "Kurumsal Ödeme & Fintech Sistemi",
      budget: "high",
      team_size: "large",
      traffic: "high",
      security: "high",
      scalability: "high",
      realtime: false,
      priority: "balanced",
    },
    iot: {
      project_name: "Gerçek Zamanlı IoT Telemetri Platformu",
      budget: "medium",
      team_size: "medium",
      traffic: "high",
      security: "medium",
      scalability: "high",
      realtime: true,
      priority: "speed",
    },
  };

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================

  const dom = {
    form: document.getElementById("requirements-form"),
    projectName: document.getElementById("project_name"),
    projectNameError: document.getElementById("project-name-error"),
    budget: document.getElementById("budget"),
    teamSize: document.getElementById("team_size"),
    traffic: document.getElementById("traffic"),
    security: document.getElementById("security"),
    scalability: document.getElementById("scalability"),
    priority: document.getElementById("priority"),
    realtime: document.getElementById("realtime"),
    analyzeBtn: document.getElementById("analyze-btn"),
    resetBtn: document.getElementById("reset-btn"),
    weightChips: document.getElementById("weight-chips"),

    demoModeToggle: document.getElementById("demo-mode-toggle"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    statusPill: document.getElementById("engine-status-pill"),
    statusText: document.getElementById("engine-status-text"),

    stateEmpty: document.getElementById("state-empty"),
    stateLoading: document.getElementById("state-loading"),
    stateReport: document.getElementById("state-report"),
    loadingStageText: document.getElementById("loading-stage-text"),
    loadingSteps: document.querySelectorAll(".loading-step"),

    fallbackBanner: document.getElementById("fallback-banner"),
    fallbackBannerText: document.getElementById("fallback-banner-text"),
    reportProjectName: document.getElementById("report-project-name"),
    reportSourceBadge: document.getElementById("report-source-badge"),
    reportTimestamp: document.getElementById("report-timestamp"),

    toggleJsonBtn: document.getElementById("toggle-json-btn"),
    printReportBtn: document.getElementById("print-report-btn"),
    jsonInspector: document.getElementById("json-inspector"),
    copyJsonBtn: document.getElementById("copy-json-btn"),
    jsonRequestPre: document.getElementById("json-request-pre"),
    jsonResponsePre: document.getElementById("json-response-pre"),

    heroStrategyBadge: document.getElementById("hero-strategy-badge"),
    heroArchName: document.getElementById("hero-arch-name"),
    heroArchSummary: document.getElementById("hero-arch-summary"),
    heroAlternativeName: document.getElementById("hero-alternative-name"),
    heroAlternativeScore: document.getElementById("hero-alternative-score"),
    heroScoreVal: document.getElementById("hero-score-val"),
    scoreRingProgress: document.getElementById("score-ring-progress"),

    prosList: document.getElementById("pros-list"),
    consList: document.getElementById("cons-list"),
    candidatesChart: document.getElementById("candidates-chart"),
    expertsGrid: document.getElementById("experts-grid"),
    patternsList: document.getElementById("patterns-list"),
    tradeoffsList: document.getElementById("tradeoffs-list"),
    traceCountBadge: document.getElementById("trace-count-badge"),
    executionTrace: document.getElementById("execution-trace"),
    floatingTooltip: document.getElementById("floating-tooltip"),

    workspaceGrid: document.getElementById("workspace-grid"),
    mobileTabForm: document.getElementById("tab-form"),
    mobileTabReport: document.getElementById("tab-report"),
    mobileTabReportBadge: document.getElementById("mobile-tab-report-badge"),
  };

  let lastRequestPayload = null;
  let lastResponsePayload = null;

  // =========================================================================
  // UTILITIES
  // =========================================================================

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clamp(num, min, max) {
    return Math.max(min, Math.min(max, num));
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function formatTime(date = new Date()) {
    return date.toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  // =========================================================================
  // STRATEGY PREVIEW & PRESETS
  // =========================================================================

  function renderStrategyWeights(priorityKey) {
    const w = STRATEGY_WEIGHTS[priorityKey] || STRATEGY_WEIGHTS.balanced;
    const items = [
      { label: "Maliyet / Ekip", pct: Math.round(w.cost_team * 100) },
      { label: "Performans", pct: Math.round(w.performance * 100) },
      { label: "Güvenlik", pct: Math.round(w.security * 100) },
      { label: "Ölçeklenebilirlik", pct: Math.round(w.scalability * 100) },
    ];

    dom.weightChips.innerHTML = items
      .map(
        (item) => `
          <div class="weight-chip">
            <span>${escapeHtml(item.label)}</span>
            <strong>%${item.pct}</strong>
          </div>
        `
      )
      .join("");
  }

  function applyPreset(presetKey) {
    const preset = PRESETS[presetKey];
    if (!preset) return;

    dom.projectName.value = preset.project_name;
    dom.budget.value = preset.budget;
    dom.teamSize.value = preset.team_size;
    dom.traffic.value = preset.traffic;
    dom.security.value = preset.security;
    dom.scalability.value = preset.scalability;
    dom.priority.value = preset.priority;
    dom.realtime.checked = preset.realtime;

    clearValidationError();
    renderStrategyWeights(preset.priority);
  }

  // =========================================================================
  // FORM VALIDATION & PAYLOAD COLLECTION
  // =========================================================================

  function clearValidationError() {
    dom.projectName.classList.remove("input-invalid");
    dom.projectNameError.textContent = "";
  }

  function collectPayload() {
    const projectName = dom.projectName.value.trim();
    if (!projectName) {
      dom.projectName.classList.add("input-invalid");
      dom.projectNameError.textContent = "Lütfen analiz edilecek proje adını girin.";
      dom.projectName.focus();
      return null;
    }

    clearValidationError();

    return {
      project_name: projectName,
      budget: dom.budget.value,
      team_size: dom.teamSize.value,
      traffic: dom.traffic.value,
      security: dom.security.value,
      scalability: dom.scalability.value,
      realtime: Boolean(dom.realtime.checked),
      priority: dom.priority.value,
    };
  }

  // =========================================================================
  // LOADING UI & ENGINE STATUS
  // =========================================================================

  function setStatus(mode, text) {
    dom.statusPill.classList.remove("status-idle", "status-live", "status-demo");
    dom.statusPill.classList.add(`status-${mode}`);
    dom.statusText.textContent = text;
  }

  function setLoadingState(isLoading) {
    dom.analyzeBtn.disabled = isLoading;
    dom.analyzeBtn.classList.toggle("is-loading", isLoading);
    dom.analyzeBtn.querySelector(".btn-text").textContent = isLoading
      ? "Analiz Ediliyor..."
      : "Mimariyi Analiz Et";

    if (isLoading) {
      dom.stateEmpty.classList.add("hidden");
      dom.stateReport.classList.add("hidden");
      dom.stateLoading.classList.remove("hidden");
      updateLoadingStage(0);
    }
  }

  function updateLoadingStage(activeIndex) {
    const stageMessages = [
      "Gereksinimler Blackboard ortak belleğine yazılıyor...",
      "Uzman sınıflar (Visitor) aday mimarileri puanlıyor...",
      "Controller seçili Strategy profiliyle ağırlıklandırma yapıyor...",
      "Builder deseniyle nihai rapor ve karar izi derleniyor...",
    ];

    dom.loadingStageText.textContent =
      stageMessages[activeIndex] || stageMessages[0];

    dom.loadingSteps.forEach((stepEl, idx) => {
      stepEl.classList.remove("active", "done");
      if (idx < activeIndex) stepEl.classList.add("done");
      else if (idx === activeIndex) stepEl.classList.add("active");
    });
  }

  // =========================================================================
  // API CLIENT WITH GRACEFUL FALLBACK
  // =========================================================================

  async function requestAnalysis(payload) {
    if (dom.demoModeToggle && dom.demoModeToggle.checked) {
      const demoResult = runLocalBlackboardEngine(payload);
      return {
        source: "mock",
        raw: demoResult,
        report: demoResult,
      };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        source: "live",
        raw: data,
        report: normalizeApiResponse(data, payload),
      };
    } catch (_err) {
      clearTimeout(timeoutId);
      const demoResult = runLocalBlackboardEngine(payload);
      return {
        source: "demo",
        raw: demoResult,
        report: demoResult,
      };
    }
  }

  /**
   * Normalizes backend responses so the UI works smoothly even if backend
   * field names evolve slightly during FastAPI implementation.
   */
  function normalizeApiResponse(data, payload) {
    if (!data || typeof data !== "object") {
      return runLocalBlackboardEngine(payload);
    }

    const fallback = runLocalBlackboardEngine(payload);

    const recommendedName =
      data.recommended_architecture ||
      data.primary_architecture ||
      data.architecture ||
      fallback.recommended_architecture;

    const score =
      typeof data.score === "number"
        ? data.score
        : typeof data.confidence_score === "number"
        ? data.confidence_score
        : fallback.score;

    const candidates = Array.isArray(data.candidates)
      ? data.candidates
      : Array.isArray(data.candidate_scores)
      ? data.candidate_scores
      : fallback.candidates;

    const experts = Array.isArray(data.experts)
      ? data.experts
      : Array.isArray(data.expert_evaluations)
      ? data.expert_evaluations
      : fallback.experts;

    const designPatterns = Array.isArray(data.design_patterns)
      ? data.design_patterns
      : Array.isArray(data.patterns)
      ? data.patterns
      : fallback.design_patterns;

    const tradeoffs = Array.isArray(data.tradeoffs)
      ? data.tradeoffs
      : Array.isArray(data.trade_offs)
      ? data.trade_offs
      : fallback.tradeoffs;

    const pros = Array.isArray(data.pros) ? data.pros : fallback.pros;
    const cons = Array.isArray(data.cons) ? data.cons : fallback.cons;

    const trace = Array.isArray(data.execution_trace)
      ? data.execution_trace
      : Array.isArray(data.trace)
      ? data.trace
      : fallback.execution_trace;

    return {
      project_name: data.project_name || payload.project_name,
      priority: data.priority || payload.priority,
      recommended_architecture: recommendedName,
      score: Math.round(clamp(score, 0, 100)),
      summary: data.summary || data.rationale || fallback.summary,
      alternative_architecture:
        data.alternative_architecture ||
        (candidates[1] ? candidates[1].name : fallback.alternative_architecture),
      alternative_score:
        typeof data.alternative_score === "number"
          ? Math.round(data.alternative_score)
          : candidates[1]
          ? Math.round(candidates[1].score)
          : fallback.alternative_score,
      pros,
      cons,
      candidates,
      experts,
      design_patterns: designPatterns,
      tradeoffs,
      execution_trace: trace,
    };
  }

  // =========================================================================
  // LOCAL DETERMINISTIC BLACKBOARD EXPERT SYSTEM (FALLBACK ENGINE)
  // =========================================================================

  const CANDIDATE_DEFS = [
    {
      id: "modular_monolith",
      name: "Modüler Monolitik Mimari",
      summary:
        "İş alanlarını (domain) sıkı sınırlarla ayrılmış modüller halinde tek bir dağıtım biriminde toplar. Düşük operasyonel maliyetle yüksek bakım kolaylığı ve ileride mikroservise temiz geçiş imkânı sunar.",
    },
    {
      id: "layered",
      name: "Katmanlı Mimari",
      summary:
        "Sunum, iş mantığı ve veri erişim katmanlarını net biçimde ayırır. Küçük ekipler, sınırlı bütçeler ve hızlı geliştirme gerektiren standart kurumsal uygulamalar için öngörülebilir bir temel sağlar.",
    },
    {
      id: "microservices",
      name: "Mikroservis Mimarisi",
      summary:
        "Sistemi bağımsız dağıtılabilen, kendi veritabanına sahip küçük servislere böler. Büyük ekipler, yüksek trafik, bağımsız ölçekleme ve sıkı servis izolasyonu gerektiren projelerde üstünlük sağlar.",
    },
    {
      id: "event_driven",
      name: "Event-Driven Mimari",
      summary:
        "Bileşenler arası iletişimi asenkron olay akışları (message broker / event bus) üzerinden yürütür. Gerçek zamanlılık, yüksek trafik dalgalanmaları ve gevşek bağlılık için idealdir.",
    },
    {
      id: "cqrs",
      name: "CQRS Mimarisi",
      summary:
        "Okuma (Query) ve yazma (Command) modellerini fiziksel veya mantıksal olarak ayırır. Yüksek okuma/yazma asimetrisi, yoğun trafik ve karmaşık iş kurallarında performansı optimize eder.",
    },
    {
      id: "pipe_and_filter",
      name: "Pipe-and-Filter Mimarisi",
      summary:
        "Veriyi bağımsız işleme adımlarından (filtrelerden) boru hatları boyunca geçirir. Akış tabanlı veri dönüştürme, telemetri işleme ve adım adım doğrulama senaryolarında güçlüdür.",
    },
  ];

  function evaluateCostTeamExpert(req) {
    const scores = {
      modular_monolith: 80,
      layered: 88,
      microservices: 35,
      event_driven: 52,
      cqrs: 50,
      pipe_and_filter: 64,
    };

    if (req.budget === "low") {
      scores.layered += 10;
      scores.modular_monolith += 8;
      scores.pipe_and_filter += 6;
      scores.microservices -= 22;
      scores.event_driven -= 12;
      scores.cqrs -= 10;
    } else if (req.budget === "high") {
      scores.microservices += 34;
      scores.event_driven += 22;
      scores.cqrs += 20;
      scores.layered -= 10;
      scores.pipe_and_filter -= 4;
    } else {
      scores.modular_monolith += 6;
      scores.microservices += 10;
      scores.event_driven += 8;
      scores.pipe_and_filter += 4;
    }

    if (req.team_size === "small") {
      scores.layered += 10;
      scores.modular_monolith += 6;
      scores.pipe_and_filter += 6;
      scores.microservices -= 20;
      scores.cqrs -= 10;
      scores.event_driven -= 6;
    } else if (req.team_size === "large") {
      scores.microservices += 32;
      scores.event_driven += 18;
      scores.cqrs += 16;
      scores.layered -= 20;
      scores.modular_monolith -= 6;
      scores.pipe_and_filter -= 6;
    } else {
      scores.modular_monolith += 6;
      scores.event_driven += 8;
      scores.cqrs += 6;
      scores.microservices += 8;
      scores.pipe_and_filter += 4;
    }

    Object.keys(scores).forEach((k) => {
      scores[k] = clamp(scores[k], 15, 98);
    });

    let verdict = "";
    if (req.budget === "low" || req.team_size === "small") {
      verdict =
        "Sınırlı bütçe ve/veya küçük ekip profili nedeniyle dağıtık sistemlerin DevOps yükü yüksek risk oluşturuyor; tek dağıtım birimli Modüler Monolitik veya Katmanlı yaklaşımlar öne çıkıyor.";
    } else if (req.budget === "high" && req.team_size === "large") {
      verdict =
        "Geniş ekip ve yüksek bütçe, bağımsız servis geliştirme ve orkestrasyon maliyetlerini karşılayabilir; Mikroservis ve Event-Driven seçenekleri sürdürülebilir.";
    } else {
      verdict =
        "Orta ölçekli bütçe ve ekip kapasitesi dengeli bir karmaşıklık bütçesi sunuyor; Modüler Monolitik ve kontrollü Event-Driven desenleri verimli çalışır.";
    }

    return { scores, verdict };
  }

  function evaluatePerformanceExpert(req) {
    const scores = {
      modular_monolith: 74,
      layered: 64,
      microservices: 68,
      event_driven: 78,
      cqrs: 80,
      pipe_and_filter: 74,
    };

    if (req.traffic === "high") {
      scores.cqrs += 14;
      scores.event_driven += 12;
      scores.microservices += 14;
      scores.pipe_and_filter += 10;
      scores.layered -= 22;
      scores.modular_monolith -= 4;
    } else if (req.traffic === "low") {
      scores.layered += 20;
      scores.modular_monolith += 12;
      scores.microservices -= 6;
      scores.pipe_and_filter -= 4;
    } else {
      scores.modular_monolith += 6;
      scores.cqrs += 6;
      scores.event_driven += 4;
      scores.layered += 2;
      scores.pipe_and_filter += 6;
    }

    if (req.realtime) {
      scores.event_driven += 16;
      scores.pipe_and_filter += 20;
      scores.cqrs += 6;
      scores.layered -= 20;
      scores.modular_monolith -= 10;
    } else {
      scores.modular_monolith += 6;
      scores.layered += 6;
      scores.pipe_and_filter -= 18;
    }

    Object.keys(scores).forEach((k) => {
      scores[k] = clamp(scores[k], 18, 98);
    });

    let verdict = "";
    if (req.realtime && req.traffic === "high") {
      verdict =
        "Yüksek trafik altında gerçek zamanlı işleme gereksinimi senkron çağrı zincirlerini darboğaza sokar; asenkron Event-Driven ve akış tabanlı Pipe-and-Filter yüksek verimlilik sağlar.";
    } else if (req.realtime) {
      verdict =
        "Gerçek zamanlılık kritik olduğundan olay güdümlü (Event-Driven) ve boru hattı (Pipe-and-Filter) yapıları düşük gecikme hedefini destekler.";
    } else if (req.traffic === "high") {
      verdict =
        "Yoğun eşzamanlı trafik için okuma/yazma ayrımı yapan CQRS ve yatay ölçeklenebilir servis mimarileri gecikme riskini azaltır.";
    } else {
      verdict =
        "Ağ atlaması (network hop) içermeyen süreç içi iletişim sayesinde Modüler Monolitik mimari bu trafik profilinde son derece düşük gecikme sunar.";
    }

    return { scores, verdict };
  }

  function evaluateSecurityExpert(req) {
    const scores = {
      modular_monolith: 78,
      layered: 76,
      microservices: 74,
      event_driven: 64,
      cqrs: 74,
      pipe_and_filter: 66,
    };

    if (req.security === "high") {
      scores.microservices += 18; // Strong boundary & blast-radius isolation with zero-trust
      scores.modular_monolith += 6; // Smaller attack surface, centralized auth
      scores.cqrs += 14; // Explicit command auditing
      scores.layered += 2;
      scores.event_driven -= 4; // Event payload & broker security complexity
      scores.pipe_and_filter -= 6;
    } else if (req.security === "medium") {
      scores.modular_monolith += 6;
      scores.layered += 4;
      scores.microservices += 4;
      scores.pipe_and_filter += 2;
    } else {
      scores.layered += 10;
      scores.modular_monolith += 6;
      scores.event_driven += 6;
      scores.pipe_and_filter += 6;
    }

    if (req.security === "high" && req.team_size === "small") {
      // Small teams struggle to secure distributed zero-trust meshes properly
      scores.microservices -= 14;
      scores.modular_monolith += 10;
    }

    Object.keys(scores).forEach((k) => {
      scores[k] = clamp(scores[k], 20, 98);
    });

    let verdict = "";
    if (req.security === "high") {
      verdict =
        req.team_size === "small"
          ? "Yüksek güvenlik hassasiyetinde saldırı yüzeyini daraltmak kritiktir; küçük ekipte dağıtık servis güvenliği riskli olduğundan merkezi denetimli Modüler Monolitik veya CQRS avantajlıdır."
          : "Yüksek güvenlik gereksinimi için katı sınır izolasyonu, denetim izi (audit log) ve Zero-Trust politikaları destekleyen Mikroservis veya CQRS yapıları öne çıkar.";
    } else {
      verdict =
        "Standart kimlik doğrulama ve rol tabanlı yetkilendirme (RBAC) tüm ana mimarilerde güvenle uygulanabilir; merkezi güvenlik kapısı yeterlidir.";
    }

    return { scores, verdict };
  }

  function evaluateScalabilityExpert(req) {
    const scores = {
      modular_monolith: 68,
      layered: 54,
      microservices: 90,
      event_driven: 86,
      cqrs: 82,
      pipe_and_filter: 74,
    };

    if (req.scalability === "high") {
      scores.microservices += 8;
      scores.event_driven += 10;
      scores.cqrs += 10;
      scores.pipe_and_filter += 4;
      scores.layered -= 22;
      scores.modular_monolith -= 2;
    } else if (req.scalability === "low") {
      scores.layered += 34;
      scores.modular_monolith += 16;
      scores.microservices -= 22;
      scores.event_driven -= 18;
      scores.cqrs -= 16;
      scores.pipe_and_filter -= 6;
    } else {
      scores.modular_monolith += 20;
      scores.layered += 10;
      scores.microservices -= 6;
      scores.event_driven -= 4;
      scores.cqrs -= 2;
      scores.pipe_and_filter += 4;
    }

    if (req.realtime && req.scalability === "high") {
      scores.event_driven += 6;
      scores.pipe_and_filter += 12;
    }

    Object.keys(scores).forEach((k) => {
      scores[k] = clamp(scores[k], 18, 98);
    });

    let verdict = "";
    if (req.scalability === "high") {
      verdict =
        "Yüksek ölçeklenebilirlik ihtiyacı bileşenlerin bağımsız yatay ölçeklenmesini gerektirir; Mikroservis, Event-Driven ve CQRS en yüksek esnekliği sağlar.";
    } else if (req.scalability === "low") {
      verdict =
        "Düşük ölçekleme ihtiyacında dikey ölçekleme ve basit yatay kopyalama yeterlidir; aşırı dağıtık mimariler gereksiz karmaşıklık (over-engineering) yaratır.";
    } else {
      verdict =
        "Orta seviye büyüme beklentisi için temiz modül sınırlarına sahip Modüler Monolitik mimari, gerektiğinde kritik modülleri ayırma esnekliği sunar.";
    }

    return { scores, verdict };
  }

  function detectTradeoffs(req, winnerId) {
    const tradeoffs = [];

    if (req.budget === "low" && req.scalability === "high") {
      tradeoffs.push({
        title: "Düşük Bütçe ↔ Yüksek Ölçeklenebilirlik Çelişkisi",
        severity: "high",
        description:
          "Tam dağıtık mikroservis altyapısı yüksek ölçeklenebilirlik sunsa da düşük bütçe kısıtıyla çelişir.",
        mitigation:
          "Modüler Monolitik mimari ile başlayıp darboğaz oluşan modülleri Strangler Fig yaklaşımıyla aşamalı olarak ayırın.",
      });
    }

    if (req.team_size === "small" && (req.traffic === "high" || req.scalability === "high")) {
      tradeoffs.push({
        title: "Küçük Ekip ↔ Yüksek Trafik / Ölçek Yükü",
        severity: "high",
        description:
          "1-3 kişilik bir ekibin çok sayıda dağıtık servisi, CI/CD hattını ve gözlemlenebilirlik altyapısını yönetmesi operasyonel darboğaz yaratır.",
        mitigation:
          "Yönetilen bulut servisleri (Managed DB, Redis Cache, CDN) ve tek dağıtım birimli modüler yapı ile bilişsel yükü düşük tutun.",
      });
    }

    if (req.realtime && req.security === "high") {
      tradeoffs.push({
        title: "Gerçek Zamanlılık ↔ Yüksek Güvenlik Denetimi",
        severity: "medium",
        description:
          "Şifreleme, detaylı yetkilendirme ve denetim kayıtları gerçek zamanlı veri akışında milisaniye düzeyinde ek gecikme oluşturabilir.",
        mitigation:
          "Token doğrulamayı bellek içi önbellekle (stateless JWT) hızlandırın ve denetim loglarını asenkron kuyruğa aktarın.",
      });
    }

    if (winnerId === "microservices" || winnerId === "event_driven") {
      tradeoffs.push({
        title: "Dağıtık Veri Tutarlılığı (Eventual Consistency)",
        severity: "medium",
        description:
          "Servisler arası asenkron iletişim yüksek ölçeklenebilirlik sağlarken anlık ACID tutarlılığından ödün verir.",
        mitigation:
          "Kritik iş akışlarında Saga ve Transactional Outbox desenlerini kullanarak veri bütünlüğünü güvence altına alın.",
      });
    }

    if (tradeoffs.length === 0) {
      tradeoffs.push({
        title: "Dengeli Gereksinim Profili",
        severity: "info",
        description:
          "Girilen bütçe, ekip, trafik ve güvenlik kısıtları arasında kritik bir mimari çelişki tespit edilmedi.",
        mitigation:
          "Mimari karar kayıtlarını (ADR) tutarak gelecekteki trafik artışlarına karşı izleme metriklerini baştan tanımlayın.",
      });
    }

    return tradeoffs;
  }

  function selectDesignPatterns(req, winnerId) {
    const patterns = [];

    const archPatterns = {
      modular_monolith: [
        {
          name: "Facade & Module Boundary",
          category: "Structural",
          reason: "Modüller arası doğrudan bağımlılığı engelleyerek tek giriş noktası üzerinden kontrollü iletişim sağlar.",
        },
        {
          name: "Repository & Unit of Work",
          category: "Architectural",
          reason: "Veri erişim mantığını iş kurallarından soyutlar ve işlem bütünlüğünü (transaction) yönetir.",
        },
      ],
      layered: [
        {
          name: "Repository Pattern",
          category: "Architectural",
          reason: "Veri erişim katmanını iş mantığından ayırarak test edilebilirliği ve bakım kolaylığını artırır.",
        },
        {
          name: "Dependency Injection",
          category: "Creational",
          reason: "Katmanlar arasındaki sıkı bağımlılıkları azaltır ve bileşenlerin kolayca değiştirilmesini sağlar.",
        },
      ],
      microservices: [
        {
          name: "API Gateway",
          category: "Architectural",
          reason: "İstemci isteklerini tek noktadan yönlendirir, kimlik doğrulama ve hız sınırlama (rate limiting) uygular.",
        },
        {
          name: "Circuit Breaker",
          category: "Resilience",
          reason: "Bir servisteki arızanın zincirleme şekilde tüm sisteme yayılmasını önler.",
        },
        {
          name: "Saga Pattern",
          category: "Distributed",
          reason: "Çoklu servislere yayılan dağıtık işlemleri telafi edici (compensating) adımlarla yönetir.",
        },
      ],
      event_driven: [
        {
          name: "Observer / Pub-Sub",
          category: "Behavioral",
          reason: "Üretici ve tüketicileri gevşek bağlı kılarak olayların gerçek zamanlı dağıtılmasını sağlar.",
        },
        {
          name: "Transactional Outbox",
          category: "Distributed",
          reason: "Veritabanı yazma işlemi ile olay yayınlama arasında mesaj kaybı yaşanmamasını garanti eder.",
        },
      ],
      cqrs: [
        {
          name: "Mediator Pattern",
          category: "Behavioral",
          reason: "Command ve Query işleyicilerini merkezi bir aracı üzerinden yönlendirerek kod karmaşıklığını azaltır.",
        },
        {
          name: "Projection / Read Model",
          category: "Architectural",
          reason: "Yoğun okuma sorgularını optimize edilmiş özel görünüm tablolarından yüksek hızla yanıtlar.",
        },
      ],
      pipe_and_filter: [
        {
          name: "Chain of Responsibility",
          category: "Behavioral",
          reason: "Veri akışındaki her dönüştürme veya doğrulama adımını bağımsız, yeniden kullanılabilir filtreler olarak uygular.",
        },
        {
          name: "Strategy Pattern",
          category: "Behavioral",
          reason: "Boru hattındaki işlem adımlarının çalışma zamanında dinamik olarak değiştirilmesini sağlar.",
        },
      ],
    };

    patterns.push(...(archPatterns[winnerId] || archPatterns.modular_monolith));

    if (req.security === "high") {
      patterns.push({
        name: "Protection Proxy & RBAC",
        category: "Security",
        reason: "Yüksek güvenlik hassasiyeti nedeniyle hassas kaynaklara erişim öncesi katı rol ve politika denetimi uygular.",
      });
    }

    if (req.traffic === "high") {
      patterns.push({
        name: "Cache-Aside",
        category: "Performance",
        reason: "Yüksek trafik altında sık erişilen verileri önbellekten sunarak veritabanı yükünü ciddi oranda azaltır.",
      });
    }

    if (req.realtime && winnerId !== "event_driven") {
      patterns.push({
        name: "Observer / WebSocket Push",
        category: "Behavioral",
        reason: "Gerçek zamanlılık ihtiyacı için istemcilere anlık durum güncellemeleri iletir.",
      });
    }

    return patterns.slice(0, 5);
  }

  function generateProsAndCons(req, winnerId) {
    const base = {
      modular_monolith: {
        pros: [
          "Tek dağıtım birimi sayesinde düşük DevOps maliyeti, kolay hata ayıklama ve hızlı canlıya alma.",
          "Süreç içi (in-process) modül iletişimi ile düşük ağ gecikmesi ve güçlü ACID işlem bütünlüğü.",
          "İyi tanımlanmış modül sınırları sayesinde ileride darboğaz oluşan alanları mikroservise ayırma esnekliği.",
        ],
        cons: [
          "Tüm modüller aynı süreçte çalıştığı için bağımsız teknoloji yığını (polyglot) veya kısmi ölçekleme sınırlıdır.",
          "Ekip büyüdükçe modül sınırlarının disiplinle korunmaması halinde 'Big Ball of Mud' riski doğabilir.",
          "Tek bir bileşendeki kritik bellek/CPU sızıntısı uygulamanın tamamını etkileyebilir.",
        ],
      },
      layered: {
        pros: [
          "Geliştiriciler tarafından yaygın olarak bilinen, öğrenme eğrisi en düşük ve kurulumu en hızlı mimari yapı.",
          "Düşük bütçe ve küçük ekiplerde öngörülebilir bakım ve test maliyeti sağlar.",
          "Merkezi veritabanı ve tekil uygulama katmanı sayesinde tutarlılık yönetimi basittir.",
        ],
        cons: [
          "Yüksek trafik ve yoğun eşzamanlı isteklerde yatay ölçekleme verimliliği düşüktür.",
          "Değişiklikler çoğu zaman tüm katmanlara yayılır; büyük ekiplerde kod çakışmaları artar.",
          "Gerçek zamanlı olay akışı veya karmaşık alan kurallarında katmanlar arası sıkı bağımlılık oluşabilir.",
        ],
      },
      microservices: {
        pros: [
          "Her servisin kendi trafik ve kaynak ihtiyacına göre bağımsız ölçeklenebilmesi ve dağıtılabilmesi.",
          "Hata izolasyonu (blast radius) sayesinde bir servisteki kesintinin tüm sistemi çökertmemesi.",
          "Büyük ekiplerin birbirini engellemeden paralel ve özerk biçimde geliştirme yapabilmesi.",
        ],
        cons: [
          "Dağıtık sistem karmaşıklığı, ağ gecikmesi, servis keşfi ve orkestrasyon (Kubernetes vb.) maliyeti yüksektir.",
          "Servisler arası veri tutarlılığı (Eventual Consistency) ve dağıtık izleme (Observability) ek efor gerektirir.",
          "Küçük ekipler veya kısıtlı bütçelerde operasyonel yük geliştirme hızını ciddi şekilde düşürebilir.",
        ],
      },
      event_driven: {
        pros: [
          "Asenkron olay akışı sayesinde yüksek trafik dalgalanmalarını (spike) tamponlayarak sistemi korur.",
          "Üretici ve tüketiciler arasındaki gevşek bağlılık (loose coupling) yeni özellik eklemeyi kolaylaştırır.",
          "Gerçek zamanlı veri işleme, anlık bildirim ve canlı telemetri senaryolarında yüksek verimlilik sunar.",
        ],
        cons: [
          "Asenkron akışların uçtan uca izlenmesi, hata ayıklanması ve test edilmesi senkron yapılara göre zordur.",
          "Mesaj sırası, mükerrer teslimat (idempotency) ve zehirli mesaj (DLQ) yönetimi zorunlu hale gelir.",
          "Message broker (Kafka/RabbitMQ) altyapısı ek işletim ve güvenlik yönetimi gerektirir.",
        ],
      },
      cqrs: {
        pros: [
          "Okuma ve yazma yüklerinin bağımsız optimize edilmesiyle yüksek trafik altında üstün sorgu performansı.",
          "Komut (Command) tabanlı açık iş kuralları sayesinde yüksek güvenlikli sistemlerde güçlü denetim izi (audit).",
          "Okuma tarafında denormalize edilmiş hızlı görünümlerle karmaşık raporlama sorgularını hızlandırır.",
        ],
        cons: [
          "İki ayrı modelin senkronizasyonu nedeniyle okuma tarafında nihai tutarlılık (eventual consistency) gecikmesi oluşur.",
          "Kod tabanı ve mimari karmaşıklık standart CRUD yaklaşımlarına göre belirgin biçimde artar.",
          "Basit iş kurallarına sahip küçük projelerde aşırı mühendislik (over-engineering) riski taşır.",
        ],
      },
      pipe_and_filter: {
        pros: [
          "Her veri işleme adımının bağımsız filtre olarak yeniden kullanılabilmesi ve kolayca test edilebilmesi.",
          "Akış tabanlı (streaming) ve yüksek hacimli veri dönüştürme işlerinde doğal paralellik sağlar.",
          "İşlem hattına yeni doğrulama veya dönüştürme adımları eklemek mevcut bileşenleri etkilemez.",
        ],
        cons: [
          "Etkileşimli kullanıcı arayüzü ve karmaşık durum (state) yönetimi gerektiren iş uygulamalarına tek başına uygun değildir.",
          "Filtreler arası veri serileştirme/aktarım maliyeti boru hattı uzadıkça gecikme yaratabilir.",
          "Hata durumunda kısmen işlenmiş verinin geri alınması (rollback) ek tasarım gerektirir.",
        ],
      },
    };

    const selected = base[winnerId] || base.modular_monolith;
    const pros = [...selected.pros];
    const cons = [...selected.cons];

    if (req.security === "high") {
      pros.push(
        "Yüksek güvenlik gereksinimine uygun merkezi politika, RBAC ve denetim katmanı entegrasyonunu destekler."
      );
    }
    if (req.budget === "low" && (winnerId === "microservices" || winnerId === "event_driven")) {
      cons.push(
        "Düşük bütçe kısıtı altında bulut altyapısı ve gözlemlenebilirlik araçları yakından kontrol edilmelidir."
      );
    }

    return { pros, cons };
  }

  function pickBestArchName(scoresMap) {
    let bestId = CANDIDATE_DEFS[0].id;
    let bestVal = -1;
    for (const def of CANDIDATE_DEFS) {
      if (scoresMap[def.id] > bestVal) {
        bestVal = scoresMap[def.id];
        bestId = def.id;
      }
    }
    const found = CANDIDATE_DEFS.find((c) => c.id === bestId);
    return `${found.name} (${bestVal})`;
  }

  function runLocalBlackboardEngine(req) {
    const weights = STRATEGY_WEIGHTS[req.priority] || STRATEGY_WEIGHTS.balanced;

    const costEval = evaluateCostTeamExpert(req);
    const perfEval = evaluatePerformanceExpert(req);
    const secEval = evaluateSecurityExpert(req);
    const scaleEval = evaluateScalabilityExpert(req);

    const candidates = CANDIDATE_DEFS.map((def) => {
      const cScore = costEval.scores[def.id];
      const pScore = perfEval.scores[def.id];
      const sScore = secEval.scores[def.id];
      const scScore = scaleEval.scores[def.id];

      const weighted =
        cScore * weights.cost_team +
        pScore * weights.performance +
        sScore * weights.security +
        scScore * weights.scalability;

      return {
        id: def.id,
        name: def.name,
        summary: def.summary,
        score: Math.round(weighted),
        breakdown: {
          cost_team: cScore,
          performance: pScore,
          security: sScore,
          scalability: scScore,
        },
      };
    }).sort((a, b) => b.score - a.score);

    const winner = candidates[0];
    const runnerUp = candidates[1];

    const experts = [
      {
        name: "Maliyet & Ekip Uzmanı",
        weight: Math.round(weights.cost_team * 100),
        top_pick: pickBestArchName(costEval.scores),
        verdict: costEval.verdict,
      },
      {
        name: "Performans Uzmanı",
        weight: Math.round(weights.performance * 100),
        top_pick: pickBestArchName(perfEval.scores),
        verdict: perfEval.verdict,
      },
      {
        name: "Güvenlik Uzmanı",
        weight: Math.round(weights.security * 100),
        top_pick: pickBestArchName(secEval.scores),
        verdict: secEval.verdict,
      },
      {
        name: "Ölçeklenebilirlik Uzmanı",
        weight: Math.round(weights.scalability * 100),
        top_pick: pickBestArchName(scaleEval.scores),
        verdict: scaleEval.verdict,
      },
    ];

    const tradeoffs = detectTradeoffs(req, winner.id);
    const designPatterns = selectDesignPatterns(req, winner.id);
    const { pros, cons } = generateProsAndCons(req, winner.id);

    const executionTrace = [
      {
        step: "STEP 01",
        actor: "BLACKBOARD_INIT",
        message: `"${req.project_name}" gereksinimleri ortak belleğe yazıldı (Bütçe: ${LABELS.level[req.budget]}, Ekip: ${LABELS.team[req.team_size]}, Trafik: ${LABELS.level[req.traffic]}, Güvenlik: ${LABELS.level[req.security]}, Ölçek: ${LABELS.level[req.scalability]}, Gerçek Zamanlılık: ${req.realtime ? "Evet" : "Hayır"}).`,
      },
      {
        step: "STEP 02",
        actor: "STRATEGY_SELECT",
        message: `Öncelik profili "${LABELS.priority[req.priority]}" seçildi → Ağırlıklar: Maliyet/Ekip %${Math.round(weights.cost_team * 100)}, Performans %${Math.round(weights.performance * 100)}, Güvenlik %${Math.round(weights.security * 100)}, Ölçek %${Math.round(weights.scalability * 100)}.`,
      },
      {
        step: "STEP 03",
        actor: "KS_COST_TEAM",
        message: `Maliyet & Ekip Uzmanı (Visitor) 6 adayı puanladı. En yüksek yerel tercih: ${pickBestArchName(costEval.scores)}.`,
      },
      {
        step: "STEP 04",
        actor: "KS_PERFORMANCE",
        message: `Performans Uzmanı (Visitor) trafik ve gerçek zamanlılık kurallarını işletti. En yüksek yerel tercih: ${pickBestArchName(perfEval.scores)}.`,
      },
      {
        step: "STEP 05",
        actor: "KS_SECURITY",
        message: `Güvenlik Uzmanı (Visitor) saldırı yüzeyi ve izolasyon kurallarını değerlendirdi. En yüksek yerel tercih: ${pickBestArchName(secEval.scores)}.`,
      },
      {
        step: "STEP 06",
        actor: "KS_SCALABILITY",
        message: `Ölçeklenebilirlik Uzmanı (Visitor) yatay/dikey büyüme kabiliyetini puanladı. En yüksek yerel tercih: ${pickBestArchName(scaleEval.scores)}.`,
      },
      {
        step: "STEP 07",
        actor: "CONTROLLER_MERGE",
        message: `Controller ağırlıklı puanları birleştirdi: 1. ${winner.name} (${winner.score}/100), 2. ${runnerUp.name} (${runnerUp.score}/100). ${tradeoffs.length} trade-off kaydı işaretlendi.`,
      },
      {
        step: "STEP 08",
        actor: "BUILDER_REPORT",
        message: `Builder deseni ile ${designPatterns.length} tasarım deseni, ödünleşim analizi ve karar izi nihai rapora derlendi.`,
      },
    ];

    return {
      project_name: req.project_name,
      priority: req.priority,
      recommended_architecture: winner.name,
      score: winner.score,
      summary: winner.summary,
      alternative_architecture: runnerUp.name,
      alternative_score: runnerUp.score,
      pros,
      cons,
      candidates,
      experts,
      design_patterns: designPatterns,
      tradeoffs,
      execution_trace: executionTrace,
    };
  }

  // =========================================================================
  // REPORT RENDERER
  // =========================================================================

  function renderReport(report, source, rawRequest, rawResponse) {
    lastRequestPayload = rawRequest;
    lastResponsePayload = rawResponse;

    const isLive = source === "live";
    const isMock = source === "mock";

    // Header & Toolbar Status
    if (isLive) {
      setStatus("live", "Canlı API • 127.0.0.1:8000");
      dom.fallbackBanner.classList.add("hidden");
      dom.reportSourceBadge.textContent = "Canlı FastAPI";
      dom.reportSourceBadge.className = "source-badge is-live";
    } else if (isMock) {
      setStatus("demo", "Demo / Mock Modu • Aktif");
      dom.fallbackBannerText.innerHTML =
        "<strong>Demo / Mock Modu Aktif:</strong> Analiz, arayüzdeki Demo / Mock Modu seçeneği açık olduğu için yerel deterministik Blackboard motoru ile anında üretildi.";
      dom.fallbackBanner.classList.remove("hidden");
      dom.reportSourceBadge.textContent = "Demo / Mock";
      dom.reportSourceBadge.className = "source-badge is-demo";
    } else {
      setStatus("demo", "Fallback Modu • Yerel Motor");
      dom.fallbackBannerText.innerHTML =
        "<strong>Demo / Fallback Modu Aktif:</strong> Backend API (<code>http://127.0.0.1:8000/api/analyze</code>) erişilemediği için analiz yerel deterministik Blackboard motoru ile üretildi.";
      dom.fallbackBanner.classList.remove("hidden");
      dom.reportSourceBadge.textContent = "Demo / Fallback";
      dom.reportSourceBadge.className = "source-badge is-demo";
    }

    dom.reportProjectName.textContent = report.project_name;
    dom.reportTimestamp.textContent = `Analiz: ${formatTime()}`;

    // JSON Inspector Content
    dom.jsonRequestPre.textContent = JSON.stringify(rawRequest, null, 2);
    dom.jsonResponsePre.textContent = JSON.stringify(rawResponse, null, 2);

    // 1. Hero Card
    const strategyLabel = LABELS.priority[report.priority] || report.priority;
    dom.heroStrategyBadge.textContent = `Strateji: ${strategyLabel}`;
    dom.heroArchName.textContent = report.recommended_architecture;
    dom.heroArchSummary.textContent = report.summary;
    dom.heroAlternativeName.textContent = report.alternative_architecture || "—";
    dom.heroAlternativeScore.textContent =
      typeof report.alternative_score === "number"
        ? `(${report.alternative_score}/100)`
        : "";

    // Animate SVG Score Ring (circumference = 2 * PI * 50 = 314.16)
    const circumference = 314.16;
    const score = clamp(Number(report.score) || 0, 0, 100);
    dom.heroScoreVal.textContent = score;
    dom.scoreRingProgress.style.strokeDashoffset = circumference;
    requestAnimationFrame(() => {
      const offset = circumference - (score / 100) * circumference;
      dom.scoreRingProgress.style.strokeDashoffset = offset;
    });

    // 2. Pros & Cons Analysis
    dom.prosList.innerHTML = (report.pros || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");
    dom.consList.innerHTML = (report.cons || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");

    // 3. Candidate Scores Chart
    dom.candidatesChart.innerHTML = report.candidates
      .map((cand, index) => {
        const isWinner = index === 0;
        const pct = clamp(Math.round(cand.score), 0, 100);
        const bd = cand.breakdown;
        const breakdownHtml = bd
          ? `
            <div class="candidate-breakdown">
              <span>Maliyet/Ekip: ${bd.cost_team}</span>
              <span>Performans: ${bd.performance}</span>
              <span>Güvenlik: ${bd.security}</span>
              <span>Ölçek: ${bd.scalability}</span>
            </div>
          `
          : "";

        return `
          <div class="candidate-row ${isWinner ? "is-winner" : ""}">
            <div class="candidate-row-top">
              <div class="candidate-name-wrap">
                <span class="candidate-rank">#${index + 1}</span>
                <span class="candidate-name">${escapeHtml(cand.name)}</span>
                ${isWinner ? '<span class="badge badge-cyan">Önerilen</span>' : ""}
              </div>
              <span class="candidate-score-num">${pct} / 100</span>
            </div>
            <div class="candidate-bar-track">
              <div class="candidate-bar-fill" style="width: ${pct}%"></div>
            </div>
            ${breakdownHtml}
          </div>
        `;
      })
      .join("");

    // 3. Expert Evaluations
    dom.expertsGrid.innerHTML = report.experts
      .map(
        (exp) => `
          <div class="expert-card">
            <div class="expert-card-top">
              <span class="expert-title">${escapeHtml(exp.name)}</span>
              ${
                exp.weight !== undefined
                  ? `<span class="expert-weight">Ağırlık %${escapeHtml(exp.weight)}</span>`
                  : ""
              }
            </div>
            ${
              exp.top_pick
                ? `<div class="expert-pick">Favori: ${escapeHtml(exp.top_pick)}</div>`
                : ""
            }
            <p class="expert-verdict">${escapeHtml(exp.verdict)}</p>
          </div>
        `
      )
      .join("");

    // 4. Design Patterns
    dom.patternsList.innerHTML = report.design_patterns
      .map(
        (pat) => `
          <div class="pattern-item">
            <div class="pattern-item-top">
              <span class="pattern-name">${escapeHtml(pat.name)}</span>
              ${
                pat.category
                  ? `<span class="pattern-cat">${escapeHtml(pat.category)}</span>`
                  : ""
              }
            </div>
            <p class="pattern-reason">${escapeHtml(pat.reason)}</p>
          </div>
        `
      )
      .join("");

    // 5. Trade-offs
    const severityLabels = {
      high: "Yüksek Çelişki",
      medium: "Denge Noktası",
      info: "Uyumlu",
    };

    dom.tradeoffsList.innerHTML = report.tradeoffs
      .map((tf) => {
        const sev = tf.severity || "medium";
        return `
          <div class="tradeoff-item severity-${escapeHtml(sev)}">
            <div class="tradeoff-top">
              <span class="tradeoff-title">${escapeHtml(tf.title)}</span>
              <span class="tradeoff-severity">${escapeHtml(severityLabels[sev] || "Analiz")}</span>
            </div>
            <p class="tradeoff-desc">${escapeHtml(tf.description)}</p>
            ${
              tf.mitigation
                ? `<p class="tradeoff-mitigation"><strong>Çözüm Önerisi:</strong> ${escapeHtml(tf.mitigation)}</p>`
                : ""
            }
          </div>
        `;
      })
      .join("");

    // 6. Execution Trace
    dom.traceCountBadge.textContent = `${report.execution_trace.length} Adım`;
    dom.executionTrace.innerHTML = report.execution_trace
      .map((entry, i) => {
        const stepLabel = entry.step || `STEP ${String(i + 1).padStart(2, "0")}`;
        const actor = entry.actor || "ENGINE";
        const msg = typeof entry === "string" ? entry : entry.message;
        return `
          <li class="trace-step">
            <span class="trace-index">[${escapeHtml(stepLabel)}]</span>
            <span class="trace-actor">${escapeHtml(actor)}</span>
            <span class="trace-message">${escapeHtml(msg)}</span>
          </li>
        `;
      })
      .join("");

    // Show Report Panel
    dom.stateEmpty.classList.add("hidden");
    dom.stateLoading.classList.add("hidden");
    dom.stateReport.classList.remove("hidden");

    // Update mobile report tab score badge and auto-switch on <= 900px
    if (dom.mobileTabReportBadge) {
      dom.mobileTabReportBadge.textContent = `${score}/100`;
      dom.mobileTabReportBadge.classList.remove("hidden");
    }

    if (window.innerWidth <= 900) {
      setMobileTab("report", true);
    }
  }

  // =========================================================================
  // THEME MANAGER (DARK DEFAULT / HIGH-CONTRAST LIGHT + LOCALSTORAGE)
  // =========================================================================

  const THEME_STORAGE_KEY = "mkds_theme";

  function applyTheme(theme) {
    const isLight = theme === "light";
    if (isLight) {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }

    if (dom.themeToggleBtn) {
      const label = isLight ? "Koyu Temaya Geç" : "Aydınlık Temaya Geç";
      dom.themeToggleBtn.setAttribute("title", label);
      dom.themeToggleBtn.setAttribute("aria-label", label);
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, isLight ? "light" : "dark");
    } catch (_err) {
      // Ignore storage errors (e.g. private browsing / restricted file://)
    }
  }

  function initTheme() {
    let savedTheme = "dark";
    try {
      if (localStorage.getItem(THEME_STORAGE_KEY) === "light") {
        savedTheme = "light";
      }
    } catch (_err) {
      savedTheme = "dark";
    }

    applyTheme(savedTheme);

    if (dom.themeToggleBtn) {
      dom.themeToggleBtn.addEventListener("click", () => {
        const currentIsLight =
          document.documentElement.getAttribute("data-theme") === "light";
        applyTheme(currentIsLight ? "dark" : "light");
      });
    }
  }

  // =========================================================================
  // MOBILE TAB NAVIGATION (<= 900px ONLY)
  // =========================================================================

  function setMobileTab(tabName, shouldScrollTop = false) {
    if (!dom.workspaceGrid) return;
    const target = tabName === "report" ? "report" : "form";
    dom.workspaceGrid.setAttribute("data-mobile-tab", target);

    if (dom.mobileTabForm && dom.mobileTabReport) {
      const isForm = target === "form";
      dom.mobileTabForm.classList.toggle("is-active", isForm);
      dom.mobileTabForm.setAttribute("aria-selected", String(isForm));

      dom.mobileTabReport.classList.toggle("is-active", !isForm);
      dom.mobileTabReport.setAttribute("aria-selected", String(!isForm));
    }

    if (shouldScrollTop && window.innerWidth <= 900) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  // =========================================================================
  // FLOATING TOOLTIP MANAGER (DESKTOP HOVER + MOBILE CLICK, NO CLIPPING)
  // =========================================================================

  function initTooltips() {
    const tooltipEl = dom.floatingTooltip;
    if (!tooltipEl) return;

    const triggerBtns = document.querySelectorAll(".info-tooltip-btn");
    let activeBtn = null;
    let pinnedBtn = null;

    function positionTooltip(btn) {
      const rect = btn.getBoundingClientRect();
      const margin = 10;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      tooltipEl.classList.remove("hidden");
      tooltipEl.style.left = "0px";
      tooltipEl.style.top = "0px";

      const tipRect = tooltipEl.getBoundingClientRect();

      let left = rect.left + rect.width / 2 - tipRect.width / 2;
      left = clamp(left, margin, Math.max(margin, vw - tipRect.width - margin));

      let top = rect.top - tipRect.height - 8;
      if (top < margin) {
        top = rect.bottom + 8;
      }
      if (top + tipRect.height > vh - margin) {
        top = Math.max(margin, vh - tipRect.height - margin);
      }

      tooltipEl.style.left = `${Math.round(left)}px`;
      tooltipEl.style.top = `${Math.round(top)}px`;
    }

    function showTooltip(btn) {
      const text = btn.getAttribute("data-tooltip");
      if (!text) return;

      if (activeBtn && activeBtn !== btn) {
        activeBtn.classList.remove("is-active");
      }

      activeBtn = btn;
      btn.classList.add("is-active");
      tooltipEl.textContent = text;
      tooltipEl.setAttribute("aria-hidden", "false");
      positionTooltip(btn);
      requestAnimationFrame(() => {
        tooltipEl.classList.add("is-visible");
      });
    }

    function hideTooltip() {
      if (activeBtn) {
        activeBtn.classList.remove("is-active");
      }
      activeBtn = null;
      pinnedBtn = null;
      tooltipEl.classList.remove("is-visible");
      tooltipEl.classList.add("hidden");
      tooltipEl.setAttribute("aria-hidden", "true");
    }

    triggerBtns.forEach((btn) => {
      btn.addEventListener("mouseenter", () => {
        if (!pinnedBtn) showTooltip(btn);
      });

      btn.addEventListener("mouseleave", () => {
        if (pinnedBtn !== btn) hideTooltip();
      });

      btn.addEventListener("focus", () => {
        showTooltip(btn);
      });

      btn.addEventListener("blur", () => {
        if (pinnedBtn !== btn) hideTooltip();
      });

      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (pinnedBtn === btn) {
          hideTooltip();
        } else {
          pinnedBtn = btn;
          showTooltip(btn);
        }
      });
    });

    document.addEventListener("click", (e) => {
      if (activeBtn && !e.target.closest(".info-tooltip-btn")) {
        hideTooltip();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && activeBtn) {
        hideTooltip();
      }
    });

    window.addEventListener("scroll", () => {
      if (activeBtn) hideTooltip();
    }, true);

    window.addEventListener("resize", () => {
      if (activeBtn) hideTooltip();
    });
  }

  // =========================================================================
  // EVENT HANDLERS & INITIALIZATION
  // =========================================================================

  async function handleFormSubmit(event) {
    event.preventDefault();
    const payload = collectPayload();
    if (!payload) return;

    setLoadingState(true);

    // Run API request while animating Blackboard pipeline stages smoothly
    const requestPromise = requestAnalysis(payload);

    await sleep(180);
    updateLoadingStage(1);
    await sleep(200);
    updateLoadingStage(2);

    const result = await requestPromise;

    updateLoadingStage(3);
    await sleep(160);

    setLoadingState(false);
    renderReport(result.report, result.source, payload, result.raw);
  }

  function resetForm() {
    dom.projectName.value = "";
    dom.budget.value = "medium";
    dom.teamSize.value = "medium";
    dom.traffic.value = "medium";
    dom.security.value = "medium";
    dom.scalability.value = "medium";
    dom.priority.value = "balanced";
    dom.realtime.checked = false;

    clearValidationError();
    renderStrategyWeights("balanced");

    lastRequestPayload = null;
    lastResponsePayload = null;
    dom.jsonInspector.classList.add("hidden");
    dom.toggleJsonBtn.textContent = "JSON İncele";

    dom.stateLoading.classList.add("hidden");
    dom.stateReport.classList.add("hidden");
    dom.stateEmpty.classList.remove("hidden");

    if (dom.mobileTabReportBadge) {
      dom.mobileTabReportBadge.textContent = "";
      dom.mobileTabReportBadge.classList.add("hidden");
    }
    setMobileTab("form", false);

    if (dom.demoModeToggle && dom.demoModeToggle.checked) {
      setStatus("demo", "Demo / Mock Modu • Hazır");
    } else {
      setStatus("idle", "Hazır • API Bekleniyor");
    }

    dom.projectName.focus();
  }

  function init() {
    initTheme();
    renderStrategyWeights(dom.priority.value);
    initTooltips();

    dom.priority.addEventListener("change", (e) => {
      renderStrategyWeights(e.target.value);
    });

    if (dom.demoModeToggle) {
      dom.demoModeToggle.addEventListener("change", (e) => {
        if (e.target.checked) {
          setStatus("demo", "Demo / Mock Modu • Aktif");
        } else {
          setStatus("idle", "Hazır • API Bekleniyor");
        }
      });
    }

    if (dom.resetBtn) {
      dom.resetBtn.addEventListener("click", resetForm);
    }

    if (dom.mobileTabForm) {
      dom.mobileTabForm.addEventListener("click", () => {
        setMobileTab("form", true);
      });
    }

    if (dom.mobileTabReport) {
      dom.mobileTabReport.addEventListener("click", () => {
        setMobileTab("report", true);
      });
    }

    dom.projectName.addEventListener("input", () => {
      if (dom.projectName.value.trim()) clearValidationError();
    });

    document.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyPreset(btn.dataset.preset);
      });
    });

    dom.form.addEventListener("submit", handleFormSubmit);

    dom.toggleJsonBtn.addEventListener("click", () => {
      const isHidden = dom.jsonInspector.classList.toggle("hidden");
      dom.toggleJsonBtn.textContent = isHidden ? "JSON İncele" : "JSON Gizle";
    });

    dom.copyJsonBtn.addEventListener("click", async () => {
      if (!lastResponsePayload) return;
      const bundle = JSON.stringify(
        { request: lastRequestPayload, response: lastResponsePayload },
        null,
        2
      );
      try {
        await navigator.clipboard.writeText(bundle);
        dom.copyJsonBtn.textContent = "Kopyalandı ✓";
        setTimeout(() => {
          dom.copyJsonBtn.textContent = "JSON Kopyala";
        }, 1600);
      } catch (_err) {
        dom.copyJsonBtn.textContent = "Kopyalanamadı";
      }
    });

    dom.printReportBtn.addEventListener("click", () => {
      window.print();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
