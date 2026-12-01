/* =========================================================================
   NalarHukum — Application Controller (UI + Interaction)
   ========================================================================= */

(function () {
  "use strict";

  var ENGINE = window.LawEngine;
  var CFG = window.INDO_LAW;

  /* ============================ Icons =============================== */
  var ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
    brain: '<path d="M12 5a3 3 0 0 0-6 0 3 3 0 0 0-1.5 5.6A3 3 0 0 0 6 16.5 3 3 0 0 0 12 19z"/><path d="M12 5a3 3 0 0 1 6 0 3 3 0 0 1 1.5 5.6A3 3 0 0 1 18 16.5 3 3 0 0 1 12 19z"/><path d="M12 5v14"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    chart: '<path d="M4 19V5"/><path d="M4 19h16"/><rect x="7" y="11" width="3" height="5" rx="1"/><rect x="12" y="7" width="3" height="9" rx="1"/><rect x="17" y="13" width="3" height="3" rx="1"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h9l3 3v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M8 7h6M8 11h6M8 15h4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    upload: '<path d="M12 15V5"/><path d="M8 9l4-4 4 4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    play: '<path d="M7 5l12 7-12 7z"/>',
    download: '<path d="M12 3v12"/><path d="M8 11l4 4 4-4"/><path d="M4 19h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    alert: '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    scale: '<path d="M12 3v18"/><path d="M7 21h10"/><path d="M12 6l-6 3"/><path d="M12 6l6 3"/><path d="M3 12a3 3 0 0 0 6 0"/><path d="M15 12a3 3 0 0 0 6 0"/><path d="M6 9l-3 3M18 9l3 3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    doc: '<path d="M6 3h8l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/><path d="M3 17l9 5 9-5"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
    bars: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
    scale2: '<path d="M12 4v16M6 8h12M8 8l-3 6a3 3 0 0 0 6 0zM16 8l-3 6a3 3 0 0 0 6 0z"/>',
    speed: '<path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/><path d="M12 10V5M7 13H4M20 13h-3"/><path d="M5.6 5.6l2 2M18.4 5.6l-2 2"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14-4L4 9"/><path d="M4 5v4h4"/><path d="M4 13a8 8 0 0 0 14 4l2-2"/><path d="M20 19v-4h-4"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M17 5.2a3.4 3.4 0 0 1 0 6.6"/><path d="M18.5 14.2A6.5 6.5 0 0 1 22 20"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5"/><path d="M5 12h10"/>',
    shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9.5 12l1.8 1.8L15 10"/>',
    lock: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
  };

  function icon(name, size, cls) {
    size = size || 18;
    return '<svg class="' + (cls || "") + '" width="' + size + '" height="' + size +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || "") + "</svg>";
  }

  /* ============================ Helpers ============================= */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* Cek izin berdasarkan peran pengguna aktif (lihat auth.js → PERMS) */
  function can(permission) {
    return window.NalarAuth ? window.NalarAuth.can(permission) : false;
  }
  function fmtNum(n, dec) {
    if (n == null || isNaN(n)) return "—";
    var v = Number(n);
    return v.toLocaleString("id-ID", { minimumFractionDigits: dec || 0, maximumFractionDigits: dec == null ? 0 : dec });
  }
  function fmtDec(n, d) { return fmtNum(n, d == null ? 1 : d); }
  function pct(a, b) { if (!b) return 0; return Math.round((a / b) * 1000) / 10; }

  function toast(msg, kind) {
    var root = $("#toast-root");
    var ic = kind === "ok" ? "check" : kind === "err" ? "alert" : kind === "warn" ? "alert" : "info";
    var div = document.createElement("div");
    div.className = "toast " + (kind || "");
    div.innerHTML = icon(ic, 17) + "<span>" + msg + "</span>";
    root.appendChild(div);
    setTimeout(function () {
      div.style.transition = "opacity .3s, transform .3s";
      div.style.opacity = "0";
      div.style.transform = "translateX(20px)";
      setTimeout(function () { div.remove(); }, 320);
    }, 3200);
  }

  /* ============================= Modal ============================== */
  function openModal(cfg) {
    var root = $("#modal-root");
    var overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true">' +
        '<div class="modal-head">' +
          '<div class="card-title-icon emerald">' + icon(cfg.icon || "doc", 18) + "</div>" +
          "<div><h3>" + cfg.title + "</h3><p>" + (cfg.sub || "") + "</p></div>" +
          '<button class="modal-close" data-close>' + icon("close", 18) + "</button>" +
        "</div>" +
        '<div class="modal-body">' + cfg.body + "</div>" +
        (cfg.foot ? '<div class="modal-foot">' + cfg.foot + "</div>" : "") +
      "</div>";
    root.appendChild(overlay);
    document.body.style.overflow = "hidden";
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay || e.target.closest("[data-close]")) closeModal();
    });
    if (cfg.onMount) cfg.onMount(overlay);
    return overlay;
  }
  function closeModal() {
    var root = $("#modal-root");
    root.innerHTML = "";
    document.body.style.overflow = "";
  }

  /* ============================== Charts ============================ */
  function chartHistogram(data) {
    var W = 780, H = 300, m = { t: 18, r: 16, b: 48, l: 58 };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var max = Math.max.apply(null, data.map(function (d) { return d.count; }));
    var bw = iw / data.length;
    var bars = "", xlab = "", grid = "", ylab = "";
    for (var i = 0; i <= 4; i++) {
      var v = Math.round((max * i) / 4);
      var y = m.t + ih - (ih * i) / 4;
      grid += '<line x1="' + m.l + '" y1="' + y + '" x2="' + (W - m.r) + '" y2="' + y + '"/>';
      ylab += '<text x="' + (m.l - 8) + '" y="' + (y + 3) + '" text-anchor="end">' + fmtNum(v) + "</text>";
    }
    data.forEach(function (d, i) {
      var h = (d.count / max) * ih, x = m.l + i * bw + bw * 0.14, w = bw * 0.72, y = m.t + ih - h;
      bars += '<rect class="chart-bar" x="' + x + '" y="' + y + '" width="' + w + '" height="' + Math.max(2, h) +
        '" rx="4" fill="url(#gradEme)"><title>' + d.bin + " bulan — " + fmtNum(d.count) + " dokumen</title></rect>";
      xlab += '<text x="' + (m.l + i * bw + bw / 2) + '" y="' + (m.t + ih + 20) + '" text-anchor="middle">' + d.bin + "</text>";
    });
    return '<div class="chart"><svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Distribusi lama hukuman">' +
      '<defs><linearGradient id="gradEme" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#10B981"/><stop offset="100%" stop-color="#047857"/></linearGradient></defs>' +
      '<g class="bar-grid">' + grid + ylab + "</g>" + bars + xlab +
      '<text x="' + (m.l + iw / 2) + '" y="' + (H - 6) + '" text-anchor="middle" fill="#64748B" font-size="11">Rentang lama hukuman (bulan)</text>' +
      '<text transform="rotate(-90)" x="' + -(m.t + ih / 2) + '" y="16" text-anchor="middle" fill="#64748B" font-size="11">Jumlah putusan</text>' +
      "</svg></div>";
  }

  function chartGroupedBars(categories, series, opts) {
    opts = opts || {};
    var W = 780, H = 300, m = { t: 18, r: 16, b: 52, l: 52 };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var max = opts.max || Math.max.apply(null, series.map(function (s) { return Math.max.apply(null, s.values); })) * 1.15;
    var groupW = iw / categories.length;
    var barW = (groupW * 0.66) / series.length;
    var bars = "", xlab = "", grid = "", ylab = "", legend = "";
    for (var i = 0; i <= 4; i++) {
      var v = max * i / 4, y = m.t + ih - (ih * i) / 4;
      grid += '<line x1="' + m.l + '" y1="' + y + '" x2="' + (W - m.r) + '" y2="' + y + '"/>';
      ylab += '<text x="' + (m.l - 8) + '" y="' + (y + 3) + '" text-anchor="end">' + fmtDec(v, v < 10 ? 1 : 0) + "</text>";
    }
    categories.forEach(function (cat, ci) {
      var gx = m.l + ci * groupW + groupW * 0.17;
      series.forEach(function (s, si) {
        var val = s.values[ci];
        var h = (val / max) * ih;
        var x = gx + si * barW;
        var y = m.t + ih - h;
        bars += '<rect class="chart-bar" x="' + x + '" y="' + y + '" width="' + (barW - 6) + '" height="' + Math.max(2, h) +
          '" rx="4" fill="' + s.color + '"><title>' + s.name + " — " + cat + ": " + fmtDec(val, 2) + "</title></rect>";
        bars += '<text x="' + (x + (barW - 6) / 2) + '" y="' + (y - 5) + '" text-anchor="middle" font-size="10.5" fill="#334155">' + fmtDec(val, val < 10 ? 2 : 1) + "</text>";
      });
      xlab += '<text x="' + (m.l + ci * groupW + groupW / 2) + '" y="' + (m.t + ih + 20) + '" text-anchor="middle">' + cat + "</text>";
    });
    legend = series.map(function (s) {
      return '<span class="legend-dot"><i style="background:' + s.color + '"></i>' + s.name + "</span>";
    }).join("");
    return '<div class="chart"><svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + (opts.label || "Perbandingan model") + '">' +
      '<g class="bar-grid">' + grid + ylab + "</g>" + bars + xlab +
      (opts.unit ? '<text transform="rotate(-90)" x="' + -(m.t + ih / 2) + '" y="16" text-anchor="middle" fill="#64748B" font-size="11">' + opts.unit + "</text>" : "") +
      "</svg></div>" +
      '<div class="chart-legend">' + legend + "</div>";
  }

  function chartHBar(items) {
    // items: [{label, value, color, suffix, max}]
    var max = Math.max.apply(null, items.map(function (x) { return x.max || x.value; }));
    return '<div style="display:flex;flex-direction:column;gap:14px;margin-top:6px">' +
      items.map(function (it) {
        var w = Math.max(3, (it.value / max) * 100);
        return '<div>' +
          '<div class="row between" style="margin-bottom:5px"><span class="small" style="font-weight:600;color:var(--navy-900)">' + it.label + "</span>" +
          '<span class="small mono" style="font-weight:700;color:' + it.color + '">' + it.value + (it.suffix || "") + "</span></div>" +
          '<div class="bar-track" style="height:12px"><div class="bar-fill" style="width:' + w + "%;background:" + it.color + '"></div></div>' +
          "</div>";
      }).join("") + "</div>";
  }

  function chartScatter(points) {
    var W = 640, H = 400, m = { t: 18, r: 22, b: 52, l: 56 };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var max = Math.max.apply(null, points.map(function (p) { return Math.max(p.actual, p.predicted); }));
    max = Math.ceil((max * 1.08) / 12) * 12;
    function sx(v) { return m.l + (v / max) * iw; }
    function sy(v) { return m.t + ih - (v / max) * ih; }
    var grid = "", ticks = "";
    for (var i = 0; i <= 5; i++) {
      var v = (max * i) / 5;
      grid += '<line x1="' + m.l + '" y1="' + sy(v) + '" x2="' + (W - m.r) + '" y2="' + sy(v) + '"/>';
      ticks += '<text x="' + (m.l - 8) + '" y="' + (sy(v) + 3) + '" text-anchor="end">' + fmtNum(v) + "</text>";
      ticks += '<text x="' + sx(v) + '" y="' + (m.t + ih + 20) + '" text-anchor="middle">' + fmtNum(v) + "</text>";
    }
    var dots = points.map(function (p) {
      return '<circle cx="' + sx(p.actual) + '" cy="' + sy(p.predicted) + '" r="5" fill="#2563EB" fill-opacity="0.55" stroke="#1E293B" stroke-width="1">' +
        "<title>Riil: " + p.actual + " bln · Prediksi: " + p.predicted + " bln</title></circle>";
    }).join("");
    return '<div class="chart"><svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Sebaran actual vs predicted">' +
      '<g class="bar-grid">' + grid + ticks + "</g>" +
      '<line x1="' + sx(0) + '" y1="' + sy(0) + '" x2="' + sx(max) + '" y2="' + sy(max) + '" stroke="#059669" stroke-width="2" stroke-dasharray="7 5"/>' +
      dots +
      '<text x="' + (m.l + iw / 2) + '" y="' + (H - 8) + '" text-anchor="middle" fill="#64748B" font-size="11">Lama hukuman riil (bulan)</text>' +
      '<text transform="rotate(-90)" x="' + -(m.t + ih / 2) + '" y="16" text-anchor="middle" fill="#64748B" font-size="11">Prediksi model (bulan)</text>' +
      "</svg></div>" +
      '<div class="chart-legend"><span class="legend-dot"><i style="background:#2563EB;opacity:.6"></i>Putusan uji (n=' + points.length + ')</span>' +
      '<span class="legend-dot"><i style="background:#059669"></i>Garis ideal (y = x)</span></div>';
  }

  /* Range bar untuk interval kepercayaan prediksi */
  function rangeBar(low, mid, high) {
    var ceiling = Math.max(12, Math.ceil((high * 1.28) / 6) * 6);
    function p(v) { return Math.max(0, Math.min(100, (v / ceiling) * 100)); }
    var l = p(low), r = p(high), mk = p(mid);
    return '<div class="range-bar">' +
      '<div class="range-track"></div>' +
      '<div class="range-fill" style="left:' + l + "%;width:" + (r - l) + '%"></div>' +
      '<div class="range-marker" style="left:' + mk + '%"></div>' +
      '<div class="range-tick" style="left:' + p(0) + '%;transform:translateX(0)">0</div>' +
      '<div class="range-tick" style="left:50%">' + Math.round(ceiling / 2) + "</div>" +
      '<div class="range-tick" style="left:100%;transform:translateX(-100%)">' + ceiling + "+</div>" +
      "</div>";
  }

  /* ============================== State ============================= */
  var state = {
    view: "dashboard",
    activeDocId: null,        // doc dataset yang sedang dimuat di modul prediksi
    scenario: "full",
    lastPrediction: null,
    explorer: { q: "", crime: "", pasal: "", min: 0, max: 240, page: 1, perPage: 8 }
  };

  var VIEW_META = {
    dashboard: { title: "Dashboard", sub: "Ringkasan dataset NalarHukum & performa model" },
    predict: { title: "Prediksi Lama Hukuman (NLP)", sub: "Inferensi regresi model Ensemble Blending V11 dari naskah putusan" },
    explorer: { title: "NalarHukum Explorer", sub: "Penjelajah dokumen putusan & struktur anotasi XML" },
    evaluation: { title: "Evaluasi Model", sub: "Metrik performa, sebaran aktual vs prediksi, & ekspor riset" },
    docs: { title: "Dokumentasi Riset", sub: "Metodologi, kontrak data, & panduan lintas tim" },
    audit: { title: "Audit Log", sub: "Jejak aktivitas pengguna (khusus Admin)" }
  };

  /* ============================ Dashboard =========================== */
  function renderDashboard() {
    var M = CFG.MODEL_METRICS;
    var dist = CFG.SENTENCE_DISTRIBUTION;
    var totalDist = dist.reduce(function (a, b) { return a + b.count; }, 0);
    var maxBin = dist.reduce(function (a, b) { return b.count > a.count ? b : a; }, dist[0]);

    var html = "";

    html += '<div class="grid cols-4">' +
      statCard("Total Dokumen Dataset", fmtNum(M.dataset_total), "putusan pidana umum", "slate", icon("folder", 18)) +
      statCard("Rata-rata Lama Hukuman", fmtDec(M.avg_sentence_months, 1) + '<small>bln</small>', "≈ " + ENGINE.monthToYearMonth(M.avg_sentence_months).text, "amber", icon("clock", 18)) +
      statCard("MAE Model Fine-Tuned", fmtDec(M.indo_bert.mae, 1) + '<small>bln</small>', "vs baseline " + fmtDec(M.baseline.mae, 1) + " bln", "emerald", icon("target", 18), "delta up", "▲ 57% lebih baik") +
      statCard("R² Score", fmtDec(M.indo_bert.r2, 3), "baseline " + fmtDec(M.baseline.r2, 3), "violet", icon("chart", 18)) +
      "</div>";

    html += '<div class="grid cols-2 mt-16" style="grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)">' +
      '<div class="card">' +
        '<div class="card-head">' + iconBox("bars", "emerald") +
          "<div><h3>Distribusi Rentang Lama Hukuman</h3><p>" + fmtNum(totalDist) + " putusan pada split pelatihan &amp; pengujian</p></div>" +
          '<div class="spacer"></div><span class="tag-pill slate">' + maxBin.bin + " bln tertinggi</span>" +
        "</div>" + chartHistogram(dist) +
      "</div>" +
      '<div class="card">' +
        '<div class="card-head">' + iconBox("spark", "amber") +
          "<div><h3>Highlight Distribusi</h3><p>Insight cepat dataset NalarHukum</p></div></div>" +
        '<div class="stack">' +
          insightRow("Mayoritas hukuman", ENGINE.monthToYearMonth(maxBin.count ? CFG.MODEL_METRICS.avg_sentence_months : 0).text + " (rata-rata)", "amber") +
          insightRow("Median putusan", ENGINE.monthToYearMonth(CFG.MODEL_METRICS.median_sentence_months).text, "emerald") +
          insightRow("Rentang aman model", "±" + fmtDec(M.indo_bert.mae, 1) + " bulan (MAE)", "blue") +
          insightRow("Peningkatan vs baseline", "+" + fmtNum(pct(M.indo_bert.r2 - M.baseline.r2, M.baseline.r2), 0) + "% R²", "violet") +
        "</div>" +
        '<div class="divider"></div>' +
        '<div class="small muted" style="line-height:1.7">Dataset <strong>NalarHukum</strong> menghimpun ' +
          fmtNum(M.dataset_total) + " dokumen putusan pidana umum berbahasa Indonesia, terbagi atas " +
          fmtNum(M.train_split) + " train / " + fmtNum(M.val_split) + " validasi / " + fmtNum(M.test_split) +
          " test. Setiap berkas dianotasi ke dalam <strong>11 struktur XML</strong>.</div>" +
      "</div>" +
      "</div>";

    // Model comparison
    html += '<div class="grid cols-2 mt-16">' +
      '<div class="card">' +
        '<div class="card-head">' + iconBox("chart", "blue") +
          "<div><h3>Perbandingan Evaluasi Model</h3><p>MAE &amp; RMSE (satuan bulan) — semakin rendah semakin baik</p></div></div>" +
        chartGroupedBars(["Baseline TF-IDF+Ridge", "Stacking v2", "Ensemble Blend V11"], [
          { name: "MAE (bulan)", color: "#94A3B8", values: [M.baseline.mae, M.boosting.mae, M.indo_bert.mae] },
          { name: "RMSE (bulan)", color: "#047857", values: [M.baseline.rmse, M.boosting.rmse, M.indo_bert.rmse] }
        ], { unit: "Bulan", label: "Perbandingan MAE dan RMSE antar model" }) +
        '<div class="chart-legend" style="margin-top:6px"><span class="legend-dot"><i style="background:#D97706"></i>MAE = galat absolut rata-rata</span><span class="legend-dot"><i style="background:#334155"></i>RMSE = akar galat kuadrat rata-rata</span></div>' +
      "</div>" +
      '<div class="card">' +
        '<div class="card-head">' + iconBox("target", "emerald") +
          "<div><h3>Ringkasan Metrik Model</h3><p>Ensemble Blend V11_3way246 vs baseline</p></div>" +
          '<div class="spacer"></div><span class="tag-pill emerald">Best Model (Tier 1)</span></div>' +
        metricRow("MAE", M.indo_bert.mae, M.baseline.mae, "bulan", true) +
        metricRow("RMSE", M.indo_bert.rmse, M.baseline.rmse, "bulan", true) +
        metricRow("R²", M.indo_bert.r2, M.baseline.r2, "", false) +
        '<div class="divider"></div>' +
        '<div class="row wrap" style="justify-content:space-between">' +
          '<span class="small muted">Arsitektur: ' + M.indo_bert.name + " (" + M.indo_bert.params + ")</span>" +
          '<button class="btn btn-ghost" id="dash-to-eval">' + icon("arrow", 16) + " Detail Evaluasi</button>" +
        "</div>" +
      "</div>" +
      "</div>";

    // Quick actions
    html += '<div class="grid cols-3 mt-16">' +
      (can("view.predict") ? quickAction("brain", "Mulai Prediksi", "Tempel naskah putusan atau pilih sampel dataset, lalu jalankan inferensi NLP.", "predict", "emerald") : "") +
      quickAction("folder", "Jelajahi Dataset", "Telusuri 10 sampel anotasi 11-tag, filter jenis pidana & rentang hukuman.", "explorer", "blue") +
      quickAction("book", "Baca Dokumentasi", "Kontrak data, metodologi, rumus kalkulasi, dan panduan lintas tim.", "docs", "amber") +
      "</div>";

    return html;

    function statCard(label, value, foot, color, ic, deltaCls, deltaText) {
      return '<div class="stat ' + color + '">' +
        '<div class="row between"><div class="stat-label">' + label + "</div>" +
          '<span style="color:var(--slate-400);position:relative;z-index:1">' + ic + "</span></div>" +
        '<div class="stat-value">' + value + "</div>" +
        '<div class="stat-foot">' + (deltaCls ? '<span class="delta ' + deltaCls + '">' + deltaText + "</span>" : "") + foot + "</div>" +
        "</div>";
    }
    function insightRow(title, val, color) {
      var map = { amber: "amber", emerald: "", blue: "blue", violet: "violet" };
      return '<div class="row between" style="padding:10px 12px;background:var(--slate-100);border-radius:10px">' +
        '<span class="small" style="font-weight:600;color:var(--slate-600)">' + title + "</span>" +
        '<span class="tag-pill ' + (map[color] || "") + '">' + val + "</span></div>";
    }
    function metricRow(name, best, base, unit, lowerBetter) {
      var better = lowerBetter ? base - best : best - base;
      var w = Math.max(4, Math.min(100, (best / base) * 100));
      if (!lowerBetter) w = Math.max(4, Math.min(100, (best / 1) * 100));
      return '<div style="margin-bottom:14px">' +
        '<div class="row between"><span class="small" style="font-weight:600">' + name + "</span>" +
        '<span class="small mono" style="font-weight:700;color:var(--emerald-700)">' + fmtDec(best, name === "R²" ? 3 : 1) + " " + unit +
        ' <span class="muted" style="font-weight:500">(baseline ' + fmtDec(base, name === "R²" ? 3 : 1) + ")</span></span></div>" +
        '<div class="progress-line"><div class="pl-track"><div class="pl-fill" style="width:' + w + '%"></div></div></div>' +
        "</div>";
    }
    function quickAction(ic, title, desc, view, color) {
      return '<div class="card" style="cursor:pointer" data-goto="' + view + '">' +
        '<div class="row" style="align-items:flex-start;gap:14px">' +
          iconBox(ic, color) +
          "<div><h3 style='font-size:15px'>" + title + "</h3>" +
          '<p class="small muted" style="margin-top:4px;line-height:1.55">' + desc + "</p></div>" +
          '<span style="color:var(--slate-400)">' + icon("arrow", 18) + "</span>" +
        "</div></div>";
    }
  }

  function iconBox(ic, color) {
    return '<div class="card-title-icon ' + (color || "") + '">' + icon(ic, 18) + "</div>";
  }

  /* ============================= Predict ============================ */
  function renderPredict() {
    var dist = CFG.TEXT_SCENARIOS;
    var html = "";

    html += '<div class="pred-grid">' +
      /* ---- Kolom input ---- */
      '<div class="stack">' +
        '<div class="card">' +
          '<div class="card-head">' + iconBox("doc", "emerald") +
            "<div><h3>Input Naskah Putusan</h3><p>Tempel teks, unggah berkas XML/TXT, atau muat sampel NalarHukum</p></div></div>" +

          '<div class="grid cols-2" style="gap:12px">' +
            '<div class="field"><label>Sampel dataset NalarHukum</label>' +
              '<select class="select" id="sample-select">' +
                '<option value="">— Naskah kosong / tempel manual —</option>' +
                CFG.DATASET.map(function (d) {
                  return '<option value="' + d.id + '">' + d.id + " · " + d.criminal_type + " · PN " +
                    d.pengadilan.replace("Pengadilan Negeri ", "").replace("Pengadilan Tindak Pidana Korupsi pada ", "") + "</option>";
                }).join("") +
              "</select></div>" +
            '<div class="field"><label>Fokus narasi (skenario fitur)</label>' +
              '<select class="select" id="scenario-select">' +
                dist.map(function (s) { return '<option value="' + s.id + '">' + s.label + "</option>"; }).join("") +
              "</select></div>" +
          "</div>" +

          '<div id="scenario-tags" class="row wrap" style="margin-top:10px;gap:6px"></div>' +

          '<div class="field" style="margin-top:14px"><label>Naskah dokumen (XML 11-tag atau teks bebas)</label>' +
            '<textarea class="textarea" id="text-input" rows="12" placeholder="<kepala_putusan>…</kepala_putusan> atau tempel narasi putusan secara bebas di sini…"></textarea>' +
            '<div class="row between" style="margin-top:6px"><span class="small muted" id="word-count">0 kata · 0 karakter</span>' +
              '<button class="btn btn-subtle" id="clear-input" style="padding:6px 12px">' + icon("refresh", 15) + " Bersihkan</button></div>" +
          "</div>" +

          '<div class="dropzone" id="dropzone">' + icon("upload", 26) +
            "<div>Klik atau tarik berkas <strong>.xml / .txt</strong> ke sini</div>" +
            '<input type="file" id="file-input" accept=".xml,.txt,text/plain,application/xml" hidden /></div>' +

          '<div class="row" style="margin-top:16px;gap:10px">' +
            '<button class="btn btn-primary btn-lg" id="run-predict">' + icon("play", 17) + " Jalankan Prediksi NLP</button>" +
            '<button class="btn btn-ghost btn-lg" id="load-full">' + icon("layers", 17) + " Muat Semua Tag</button>" +
          "</div>" +
        "</div>" +

        '<div class="card" id="parser-card" style="display:none">' +
          '<div class="card-head">' + iconBox("layers", "blue") +
            "<div><h3>Ekstraksi Struktur XML (11 Tag)</h3><p>Hasil parser dokumen</p></div>" +
            '<div class="spacer"></div><span class="tag-pill" id="coverage-pill">—</span></div>' +
          '<div id="parser-output"></div>' +
        "</div>" +
      "</div>" +

      /* ---- Kolom hasil ---- */
      '<div class="stack" id="result-col">' + resultPlaceholder() + "</div>" +
      "</div>";

    return html;
  }

  function resultPlaceholder() {
    return '<div class="card center" style="padding:56px 24px">' +
      '<div style="width:72px;height:72px;border-radius:20px;margin:0 auto 18px;display:grid;place-items:center;background:var(--slate-100);color:var(--slate-400)">' +
        icon("brain", 36) + "</div>" +
      '<h3 style="font-size:16px">Belum ada prediksi</h3>' +
      '<p class="small muted" style="margin-top:6px;max-width:340px;margin-left:auto;margin-right:auto;line-height:1.6">' +
        "Pilih sampel dataset atau tempel naskah putusan, tentukan fokus narasi, lalu tekan " +
        "<strong>Jalankan Prediksi NLP</strong> untuk memperoleh estimasi lama hukuman.</p>" +
      '<div class="row" style="justify-content:center;gap:18px;margin-top:22px;color:var(--slate-500)">' +
        miniStat("file", "11", "Struktur tag") + miniStat("target", "±3.7", "MAE (bulan)") + miniStat("speed", "<3s", "Waktu inferensi") +
      "</div>" +
      '<div class="disclaimer" style="margin:24px 0 0;text-align:left">' + icon("alert", 18) +
        "<div>Estimasi sistem adalah referensi awal berbasis NLP, bukan produk hukum.</div></div>" +
      "</div>";
  }
  function miniStat(ic, val, label) {
    return '<div class="center"><div style="color:var(--emerald-600)">' + icon(ic, 20) + "</div>" +
      '<div style="font-size:16px;font-weight:800;color:var(--navy-900);margin-top:4px">' + val + "</div>" +
      '<div class="small muted">' + label + "</div></div>";
  }

  /* ---- Interaksi modul prediksi ---- */
  function initPredict() {
    var textEl = $("#text-input");
    if (!textEl) return;

    var sampleSel = $("#sample-select");
    var scenSel = $("#scenario-select");
    var dropzone = $("#dropzone");
    var fileInput = $("#file-input");
    var wc = $("#word-count");

    function updateWc() {
      var w = ENGINE.countWords(textEl.value);
      wc.textContent = fmtNum(w) + " kata · " + fmtNum(textEl.value.length) + " karakter · " +
        ENGINE.manualReadEstimate(w).lembar + " lembar (≈ " + ENGINE.formatDuration(Math.round(ENGINE.manualReadEstimate(w).minutes)) + " baca manual)";
    }
    textEl.addEventListener("input", function () { state.activeDocId = null; sampleSel.value = ""; updateWc(); });

    function renderScenarioTags() {
      var sc = CFG.TEXT_SCENARIOS.filter(function (s) { return s.id === scenSel.value; })[0];
      var wrap = $("#scenario-tags");
      if (!sc) { wrap.innerHTML = ""; return; }
      wrap.innerHTML = sc.tags.map(function (k) {
        return '<span class="chip mono on" style="cursor:default">&lt;' + k + "&gt;</span>";
      }).join("");
    }
    scenSel.addEventListener("change", function () { state.scenario = scenSel.value; renderScenarioTags(); });

    sampleSel.addEventListener("change", function () {
      var id = sampleSel.value;
      if (!id) return;
      var doc = CFG.DATASET.filter(function (d) { return d.id === id; })[0];
      if (!doc) return;
      state.activeDocId = id;
      textEl.value = serializeDocXML(doc);
      updateWc();
      parseOnly(textEl.value);
      toast("Sampel " + id + " dimuat (" + doc.criminal_type + ").", "ok");
    });

    dropzone.addEventListener("click", function () { fileInput.click(); });
    ["dragenter", "dragover"].forEach(function (ev) {
      dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.add("drag"); });
    });
    ["dragleave", "drop"].forEach(function (ev) {
      dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.remove("drag"); });
    });
    dropzone.addEventListener("drop", function (e) {
      if (e.dataTransfer.files && e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener("change", function () {
      if (fileInput.files[0]) readFile(fileInput.files[0]);
    });

    function readFile(file) {
      var reader = new FileReader();
      reader.onload = function () {
        textEl.value = String(reader.result || "");
        state.activeDocId = null; sampleSel.value = "";
        updateWc(); parseOnly(textEl.value);
        toast("Berkas \u201c" + file.name + "\u201d berhasil dimuat.", "ok");
      };
      reader.onerror = function () { toast("Gagal membaca berkas.", "err"); };
      reader.readAsText(file);
    }

    $("#clear-input").addEventListener("click", function () {
      textEl.value = ""; state.activeDocId = null; sampleSel.value = ""; updateWc();
      $("#parser-card").style.display = "none";
      $("#result-col").innerHTML = resultPlaceholder();
    });

    $("#load-full").addEventListener("click", function () {
      if (state.activeDocId) {
        var doc = CFG.DATASET.filter(function (d) { return d.id === state.activeDocId; })[0];
        textEl.value = serializeDocXML(doc);
      } else if ($("#text-input").value.trim()) {
        var parsed = ENGINE.parseDocument(textEl.value);
        if (parsed.isXML) textEl.value = serializeDocXML(parsed);
        else toast("Naskah bukan format XML — memuat teks apa adanya.", "warn");
      } else { toast("Belum ada naskah untuk dimuat.", "warn"); return; }
      updateWc(); parseOnly(textEl.value);
    });

    $("#run-predict").addEventListener("click", function () { runPrediction(); });

    renderScenarioTags();
    updateWc();

    // Auto isi contoh untuk kesan siap pakai
    if (!textEl.value) {
      sampleSel.value = "NH-001";
      sampleSel.dispatchEvent(new Event("change"));
    }
  }

  function serializeDocXML(doc) {
    var src = doc.tags || doc;
    return CFG.XML_TAGS.map(function (t) {
      return "<" + t.key + ">\n" + (src[t.key] || "") + "\n</" + t.key + ">";
    }).join("\n\n");
  }

  /* Parser preview (tanpa menjalankan model) */
  function parseOnly(rawText) {
    var parsed = ENGINE.parseDocument(rawText);
    var card = $("#parser-card");
    card.style.display = "";
    $("#coverage-pill").textContent = parsed.coverage + "% tag terdeteksi (" + parsed.found.length + "/11)";
    $("#coverage-pill").className = "tag-pill " + (parsed.coverage >= 80 ? "" : parsed.coverage >= 40 ? "amber" : "red");

    var out = '<div class="tag-output">';
    CFG.XML_TAGS.forEach(function (t) {
      var has = parsed.tags[t.key] && parsed.tags[t.key].trim().length;
      var txt = has ? ENGINE.escapeHtml(parsed.tags[t.key]) : "— (bagian tidak ditemukan pada naskah) —";
      out += '<details class="tag-block ' + (has ? "" : "missing") + '">' +
        "<summary>" + icon("file", 14) + ' <span class="tname">&lt;' + t.key + "&gt;</span> " +
        '<span class="muted" style="font-weight:500">' + t.label + "</span>" +
        '<span class="tlen">' + fmtNum(parsed.wordMap[t.key]) + " kata</span></summary>" +
        '<div class="t-inner">' + txt + "</div></details>";
    });
    out += "</div>";
    $("#parser-output").innerHTML = out;

    // Tandai tag yang digunakan skenario
    var scen = CFG.TEXT_SCENARIOS.filter(function (s) { return s.id === state.scenario; })[0];
    if (scen) {
      setTimeout(function () {
        $all("#parser-output .tag-block").forEach(function (b, i) {
          var key = CFG.XML_TAGS[i].key;
          if (scen.tags.indexOf(key) >= 0) b.style.borderColor = "var(--emerald-500)";
        });
      }, 0);
    }
    return parsed;
  }

  /* Jalankan prediksi (dengan asinkron ML server / fallback lokal) */
  async function runPrediction() {
    var textEl = $("#text-input");
    var raw = textEl.value.trim();
    if (!raw) { toast("Naskah masih kosong. Muat sampel atau tempel teks terlebih dahulu.", "warn"); return; }

    var parsed = parseOnly(raw);
    var btn = $("#run-predict");
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Menganalisis…';
    $("#result-col").innerHTML = loadingResult();

    var scen = CFG.TEXT_SCENARIOS.filter(function (s) { return s.id === state.scenario; })[0];
    var scenText = parsed.isXML ? ENGINE.buildScenarioText(parsed.tags, scen ? scen.tags : null) : raw;
    var modelText = (scenText && scenText.trim().length) ? scenText : raw;

    var doc = state.activeDocId ? CFG.DATASET.filter(function (d) { return d.id === state.activeDocId; })[0] : null;

    try {
      var t0 = Date.now();
      var pred = await ENGINE.predictSentence(modelText, { tuntutanBulan: doc ? doc.tuntutan_bulan : null });

      btn.disabled = false;
      btn.innerHTML = icon("play", 17) + " Jalankan Prediksi NLP";
      state.lastPrediction = { doc: doc, parsed: parsed, pred: pred, raw: raw, scenario: scen };
      renderResult(state.lastPrediction);

      window.NalarAuth.log("PREDICT",
        (doc ? doc.id : "naskah-manual") + " · " + fmtDec(pred.months, 1) + " bln · " +
        (scen ? scen.label : "Teks Utuh"));

      var srcTxt = pred.source === "model" ? "Model AI V11" : "Simulasi Offline";
      toast("Prediksi selesai (" + srcTxt + ") dalam " + ((Date.now() - t0) / 1000).toFixed(1) + " s.", "ok");
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = icon("play", 17) + " Jalankan Prediksi NLP";
      toast("Terjadi kesalahan: " + err.message, "err");
    }
  }

  function loadingResult() {
    return '<div class="card"><div class="skeleton" style="height:180px"></div>' +
      '<div class="skeleton" style="height:14px;width:70%;margin-top:18px"></div>' +
      '<div class="skeleton" style="height:14px;width:50%;margin-top:10px"></div>' +
      '<div class="row" style="margin-top:18px;gap:10px"><span class="spinner navy"></span>' +
      '<span class="small muted">Menjalankan inferensi Ensemble Stacking V11_3way246 (TF-IDF + SVD + XGB/LGBM/CatBoost)…</span></div></div>';
  }

  function renderResult(ctx) {
    var pred = ctx.pred, doc = ctx.doc;
    var ym = ENGINE.monthToYearMonth(pred.months);
    var manual = ENGINE.manualReadEstimate(ctx.parsed.totalWords);
    var confColor = pred.confidence >= 75 ? "" : pred.confidence >= 55 ? "amber" : "red";

    var html = "";

    /* Hero hasil */
    var badgeSource = pred.source === "model"
      ? '<span class="tag-pill emerald" title="Inferensi Model AI Nyata"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#10b981;margin-right:4px"></span>Model AI (' + (pred.modelVersion || "V11") + ')</span>'
      : '<span class="tag-pill amber" title="Inferensi Simulasi Offline"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#f59e0b;margin-right:4px"></span>Simulasi Offline</span>';

    html += '<div class="result-hero">' +
      '<div class="row between" style="position:relative;z-index:1">' +
        '<span class="rh-label">Estimasi Lama Hukuman</span>' +
        '<div class="row" style="gap:6px">' + badgeSource + '<span class="tag-pill ' + confColor + '">Keyakinan ' + pred.confidence + "%</span></div></div>" +
      '<div class="rh-value">' + fmtDec(pred.months, 1) + '<span class="unit">Bulan</span></div>' +
      '<div class="rh-conv">≈ ' + ym.text + "</div>" +
      '<div class="rh-range">Interval kepercayaan (±' + fmtDec(pred.margin, 1) + " bln, basis MAE): <b>" +
        fmtDec(pred.low, 1) + " – " + fmtDec(pred.high, 1) + " bulan</b></div>" +
      rangeBar(pred.low, pred.months, pred.high) +
      '<div class="row wrap" style="gap:8px;margin-top:12px;position:relative;z-index:1">' +
        '<span class="tag-pill blue">Jenis: ' + (pred.crimeType || "tidak terdeteksi") + "</span>" +
        '<span class="tag-pill slate">' + fmtNum(pred.words) + " kata dianalisis</span>" +
        '<span class="tag-pill slate">Fokus: ' + ENGINE.escapeHtml(ctx.scenario ? ctx.scenario.label : "Teks Utuh") + "</span>" +
        (pred.tier ? '<span class="tag-pill slate">Tier: ' + pred.tier + '</span>' : '') +
      "</div>" +
    "</div>";

    /* Banner transparansi leakage */
    if (pred.warnings && pred.warnings.length) {
      html += '<div class="card mt-16" style="border-left:4px solid #f59e0b;background:#fffbeb;padding:10px 14px;margin-bottom:0">' +
        '<div class="row" style="gap:8px;align-items:center">' +
          iconBox("shield", "amber") +
          '<div style="font-size:12px;color:#92400e;line-height:1.4">' +
            '<b>Catatan Transparansi Riset:</b> 33.64% dokumen perkara latih memuat indikator amar (kata putusan). Estimasi adalah referensi analisis berkas utuh.' +
          '</div>' +
        '</div></div>';
    }

    /* Perbandingan tuntutan / prediksi / riil */
    html += '<div class="card mt-16"><div class="card-head">' + iconBox("scale2", "amber") +
      "<div><h3>Komparasi Tuntutan · Prediksi · Putusan Riil</h3><p>" +
      (doc ? "Dokumen dataset " + doc.id : "Patokan tuntutan Penuntut Umum dari naskah") + "</p></div></div>";
    var barMax = Math.max(pred.months, doc ? doc.riil_bulan : 0, pred.tuntutan || 0, 12) * 1.1;
    html += compareBar("Tuntutan PU", pred.tuntutan, barMax, "tuntutan");
    html += compareBar("Prediksi Model", pred.months, barMax, "prediksi");
    if (doc) {
      html += compareBar("Putusan Riil", doc.riil_bulan, barMax, "riil");
      var diff = Math.round((pred.months - doc.riil_bulan) * 10) / 10;
      html += '<div class="row wrap" style="gap:10px;margin-top:12px">' +
        '<span class="tag-pill ' + (Math.abs(diff) <= pred.margin ? "" : "amber") + '">Selisih vs riil: ' + (diff > 0 ? "+" : "") + fmtDec(diff, 1) + " bln</span>" +
        '<span class="tag-pill slate">Dalam batas MAE: ' + (Math.abs(diff) <= pred.margin ? "Ya ✓" : "Tidak") + "</span>" +
        '<span class="tag-pill slate">Selisih tuntutan vs riil: ' + (doc.tuntutan_bulan - doc.riil_bulan) + " bln</span>" +
      "</div>";
    } else {
      html += '<p class="small muted" style="margin-top:12px">Muat sampel dari dataset NalarHukum untuk membandingkan dengan putusan riil.</p>';
    }
    html += "</div>";

    /* Manual vs Sistem */
    html += '<div class="card mt-16"><div class="card-head">' + iconBox("speed", "emerald") +
      "<div><h3>Estimasi Manual vs Analisis Sistem</h3><p>Efisiensi penelaahan dokumen</p></div></div>" +
      '<div class="manual-vs">' +
        '<div class="vs-card manual"><h4>Penelaahan Manual</h4>' +
          '<div class="vs-big">' + ENGINE.formatDuration(Math.round(manual.minutes)) + "</div>" +
          '<div class="vs-sub">' + fmtNum(manual.words) + " kata ≈ " + manual.lembar + " lembar × 1,5 menit/lembar</div>" +
          '<div class="vs-sub" style="margin-top:6px">Estimasi baca + ekstraksi manual oleh manusia</div></div>' +
        '<div class="vs-mid">VS</div>' +
        '<div class="vs-card system"><h4>Analisis Sistem NLP</h4>' +
          '<div class="vs-big">' + (pred.latencyMs / 1000).toFixed(1) + " detik</div>" +
          '<div class="vs-sub">Ekstraksi 11 tag + inferensi regresi</div>' +
          '<div class="vs-sub" style="margin-top:6px">≈ ' + fmtNum(Math.round((manual.minutes * 60000) / pred.latencyMs)) + "× lebih cepat</div></div>" +
      "</div>" +
      '<div class="row wrap" style="gap:8px;margin-top:14px">' +
        effChip("Waktu manual", ENGINE.formatDuration(Math.round(manual.minutes)), "amber") +
        effChip("Waktu sistem", (pred.latencyMs / 1000).toFixed(1) + " s", "") +
        effChip("Percepatan", fmtNum(Math.round((manual.minutes * 60000) / pred.latencyMs)) + "×", "blue") +
      "</div></div>";

    /* Atribusi fitur */
    html += '<div class="card mt-16"><div class="card-head">' + iconBox("spark", "violet") +
      "<div><h3>Atribusi Fitur (Explainability)</h3><p>Kontribusi relatif sinyal terhadap estimasi</p></div></div>" +
      featureList(pred) + "</div>";

    /* Highlight kalimat penting */
    if (pred.highlights && pred.highlights.length) {
      html += '<div class="card mt-16"><div class="card-head">' + iconBox("search", "amber") +
        "<div><h3>Kalimat Pertimbangan Penting</h3><p>Kutipan yang paling memengaruhi arah estimasi</p></div></div>" +
        '<div class="stack">' + pred.highlights.map(function (h) {
          return '<div style="padding:11px 13px;background:var(--slate-100);border-radius:10px;font-size:12.8px;line-height:1.6;border-left:3px solid var(--amber-500)">' +
            ENGINE.escapeHtml(h) + "</div>";
        }).join("") + "</div></div>";
    }

    /* Aksi ekspor & verifikasi */
    var canExport = can("action.export");
    var canQA = can("action.qa_verify");
    html += '<div class="card mt-16"><div class="row wrap" style="gap:10px">' +
      (canExport
        ? '<button class="btn btn-navy" id="export-json">' + icon("download", 16) + " Ekspor JSON</button>" +
          '<button class="btn btn-amber" id="export-pdf">' + icon("file", 16) + " Ekspor Laporan (PDF)</button>"
        : '<span class="tag-pill amber">' + icon("lock", 13) + " Ekspor khusus Admin/Peneliti</span>") +
      '<button class="btn btn-ghost" id="export-copy">' + icon("doc", 16) + " Salin Ringkasan</button>" +
      (canQA ? '<button class="btn btn-primary" id="qa-verify">' + icon("check", 16) + " Verifikasi QA</button>" : "") +
    "</div>" +
    '<p class="small muted" style="margin-top:10px">' + icon("alert", 13) +
      " Keluaran bersifat estimasi riset; wajib disertai disclaimer pada publikasi/QA.</p></div>";

    $("#result-col").innerHTML = html;

    if ($("#export-json")) $("#export-json").addEventListener("click", function () { exportPredictionJSON(ctx); });
    if ($("#export-pdf")) $("#export-pdf").addEventListener("click", function () { exportPredictionPDF(ctx); });
    if ($("#qa-verify")) $("#qa-verify").addEventListener("click", function () {
      var ref = (doc ? doc.id : "naskah-manual") + " · " + fmtDec(pred.months, 1) + " bln";
      window.NalarAuth.log("QA_VERIFY", ref);
      this.disabled = true;
      this.innerHTML = icon("check", 16) + " Terverifikasi";
      toast("Hasil ditandai terverifikasi QA dan tercatat di audit log.", "ok");
    });
    $("#export-copy").addEventListener("click", function () {
      var txt = "NalarHukum — Hasil Prediksi\n" +
        "Dokumen: " + (doc ? doc.id + " (" + doc.nomor + ")" : "naskah manual") + "\n" +
        "Estimasi: " + fmtDec(pred.months, 1) + " bulan (≈ " + ym.text + ")\n" +
        "Interval (MAE): " + fmtDec(pred.low, 1) + " – " + fmtDec(pred.high, 1) + " bulan\n" +
        "Jenis pidana: " + (pred.crimeType || "-") + " | Keyakinan: " + pred.confidence + "%\n" +
        "Disclaimer: estimasi NLP, bukan produk hukum.";
      copyText(txt);
    });

    function compareBar(label, val, max, cls) {
      if (val == null) return "";
      var w = Math.max(3, (val / max) * 100);
      return '<div class="compare-row"><div class="cr-label">' + label + "</div>" +
        '<div class="bar-track"><div class="bar-fill ' + cls + '" style="width:' + w + "%\">" + fmtDec(val, 1) + "</div></div>" +
        '<div class="cr-val">' + fmtDec(val, 1) + " bln</div></div>";
    }
    function effChip(label, val, color) {
      return '<div style="flex:1;min-width:150px;border:1px solid var(--slate-200);border-radius:10px;padding:11px 13px;background:#fff">' +
        '<div class="small muted">' + label + "</div>" +
        '<div style="font-size:16px;font-weight:800;color:var(--navy-900);margin-top:3px">' + val + "</div></div>";
    }
  }

  function featureList(pred) {
    var feats = pred.features.slice();
    var maxAbs = Math.max.apply(null, feats.map(function (f) { return Math.abs(f.delta); })) || 1;
    return '<div class="feature-list">' + feats.map(function (f) {
      var isPos = f.delta >= 0;
      var w = Math.max(6, (Math.abs(f.delta) / maxAbs) * 100);
      return '<div class="feat">' +
        '<div class="feat-name">' + ENGINE.escapeHtml(f.name) + "</div>" +
        '<div class="row" style="gap:8px"><div class="feat-track" style="flex:1"><div class="feat-fill ' + (isPos ? "pos" : "neg") + '" style="width:' + w + '%"></div></div>' +
        '<span class="mono small" style="font-weight:700;color:' + (isPos ? "var(--red-600)" : "var(--emerald-700)") + ';width:56px;text-align:right">' +
        (isPos ? "+" : "") + fmtDec(f.delta, 1) + "</span></div></div>";
    }).join("") + "</div>" +
    '<div class="divider"></div>' +
    '<p class="small muted">Bar <span class="mono" style="color:var(--red-600)">+</span> menaikkan estimasi (faktor pemberat), ' +
    'bar <span class="mono" style="color:var(--emerald-700)">−</span> menurunkan estimasi (faktor peringan). ' +
    "Nilai atribusi pada prototipe bersifat indikatif hasil simulasi fitur.</p>";
  }

  /* ============================ Explorer ============================ */
  function renderExplorer() {
    var html = "";
    html += '<div class="card"><div class="card-head">' + iconBox("filter", "blue") +
      "<div><h3>Filter &amp; Pencarian</h3><p>Telusuri dokumen berdasarkan pidana, pasal, dan rentang hukuman</p></div>" +
      '<div class="spacer"></div><span class="tag-pill slate">' + CFG.DATASET.length + " sampel demo</span></div>" +
      '<div class="grid cols-4" style="gap:12px">' +
        '<div class="field"><label>Kata kunci / nomor perkara</label>' +
          '<div style="position:relative"><input class="input" id="f-q" placeholder="cth: narkotika, 241/Pid…" />' +
          '<span style="position:absolute;right:11px;top:10px;color:var(--slate-400)">' + icon("search", 16) + "</span></div></div>" +
        '<div class="field"><label>Jenis tindak pidana</label><select class="select" id="f-crime">' +
          '<option value="">Semua jenis</option>' +
          CFG.CRIME_TYPES.map(function (c) { return '<option value="' + c + '">' + c + "</option>"; }).join("") +
        "</select></div>" +
        '<div class="field"><label>Pasal dilanggar</label><select class="select" id="f-pasal">' +
          '<option value="">Semua pasal</option>' +
          uniquePasals().map(function (p) { return '<option value="' + ENGINE.escapeHtml(p) + '">' + ENGINE.escapeHtml(p) + "</option>"; }).join("") +
        "</select></div>" +
        '<div class="field"><label>Rentang lama hukuman (bulan)</label>' +
          '<div class="row" style="gap:8px"><input class="input" type="number" id="f-min" value="0" min="0" style="width:80px" placeholder="min" />' +
          '<span class="muted">–</span><input class="input" type="number" id="f-max" value="240" min="0" style="width:80px" placeholder="max" /></div></div>' +
      "</div>" +
      '<div class="row wrap" style="margin-top:12px;gap:8px">' +
        '<button class="btn btn-subtle" id="f-reset">' + icon("refresh", 15) + " Reset filter</button>" +
        '<div class="spacer" style="flex:1"></div>' +
        (can("action.export")
          ? '<button class="btn btn-ghost" id="e-export">' + icon("download", 16) + " Ekspor tabel (JSON)</button>"
          : '<span class="tag-pill amber">' + icon("lock", 13) + " Ekspor khusus Admin/Peneliti</span>") +
      "</div>" +
    "</div>";

    html += '<div class="card mt-16"><div class="card-head">' + iconBox("folder", "emerald") +
      "<div><h3>Daftar Dokumen Putusan</h3><p id=\"e-count\">—</p></div></div>" +
      '<div class="table-wrap"><table class="data"><thead><tr>' +
        "<th>ID</th><th>Nomor Perkara</th><th>Jenis Pidana</th><th>Pasal</th>" +
        '<th class="right">Tuntutan</th><th class="right">Prediksi</th><th class="right">Riil</th><th class="right">Δ</th><th></th>' +
      "</tr></thead><tbody id=\"e-body\"></tbody></table></div>" +
      '<div class="pager" id="e-pager"></div>' +
    "</div>";

    return html;
  }

  function uniquePasals() {
    var set = {};
    CFG.DATASET.forEach(function (d) { d.pasal.forEach(function (p) { set[p] = 1; }); });
    return Object.keys(set).sort();
  }

  function filteredDocs() {
    var f = state.explorer;
    var q = f.q.toLowerCase().trim();
    return CFG.DATASET.filter(function (d) {
      if (q) {
        var hay = (d.id + " " + d.nomor + " " + d.criminal_type + " " + d.pengadilan + " " + d.pasal.join(" ") + " " + Object.keys(d.tags).map(function (k) { return d.tags[k]; }).join(" ")).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      if (f.crime && d.criminal_type !== f.crime) return false;
      if (f.pasal && d.pasal.indexOf(f.pasal) < 0) return false;
      if (d.riil_bulan < f.min || d.riil_bulan > f.max) return false;
      return true;
    });
  }

  function renderExplorerTable() {
    var docs = filteredDocs();
    var f = state.explorer;
    var totalPages = Math.max(1, Math.ceil(docs.length / f.perPage));
    if (f.page > totalPages) f.page = totalPages;
    var start = (f.page - 1) * f.perPage;
    var page = docs.slice(start, start + f.perPage);

    $("#e-count").textContent = docs.length + " dokumen ditemukan" + (docs.length !== CFG.DATASET.length ? " (dari " + CFG.DATASET.length + ")" : "");

    var body = $("#e-body");
    if (!page.length) {
      body.innerHTML = '<tr><td colspan="9" class="center muted" style="padding:34px">Tidak ada dokumen yang cocok dengan filter.</td></tr>';
    } else {
      body.innerHTML = page.map(function (d) {
        var diff = Math.round((d.prediksi_bulan - d.riil_bulan) * 10) / 10;
        var abs = Math.abs(diff);
        var cls = abs <= 3.7 ? "" : abs <= 8 ? "amber" : "red";
        return '<tr data-doc="' + d.id + '">' +
          '<td class="mono small cell-strong">' + d.id + "</td>" +
          '<td><div class="cell-strong">' + d.nomor + '</div><div class="cell-sub">' + d.pengadilan + "</div></td>" +
          '<td><span class="tag-pill blue">' + d.criminal_type + "</span></td>" +
          '<td class="small">' + d.pasal.map(function (p) { return ENGINE.escapeHtml(p); }).join(", ") + "</td>" +
          '<td class="right mono">' + d.tuntutan_bulan + " bln</td>" +
          '<td class="right mono" style="color:var(--emerald-700);font-weight:700">' + fmtDec(d.prediksi_bulan, 1) + " bln</td>" +
          '<td class="right mono">' + d.riil_bulan + " bln</td>" +
          '<td class="right"><span class="tag-pill ' + cls + '">' + (diff > 0 ? "+" : "") + fmtDec(diff, 1) + "</span></td>" +
          '<td class="right">' + icon("arrow", 16) + "</td>" +
        "</tr>";
      }).join("");
    }

    $all("#e-body tr[data-doc]").forEach(function (tr) {
      tr.addEventListener("click", function () { openDocModal(tr.getAttribute("data-doc")); });
    });

    // Pager
    $("#e-pager").innerHTML =
      '<span>Halaman ' + f.page + " dari " + totalPages + " · " + docs.length + " dokumen</span>" +
      '<button ' + (f.page <= 1 ? "disabled" : "") + ' id="pg-prev">‹ Sebelumnya</button>' +
      '<button ' + (f.page >= totalPages ? "disabled" : "") + ' id="pg-next">Berikutnya ›</button>';
    var prev = $("#pg-prev"), next = $("#pg-next");
    if (prev) prev.addEventListener("click", function () { f.page--; renderExplorerTable(); });
    if (next) next.addEventListener("click", function () { f.page++; renderExplorerTable(); });
  }

  function initExplorer() {
    var f = state.explorer;
    function apply() {
      f.q = $("#f-q").value;
      f.crime = $("#f-crime").value;
      f.pasal = $("#f-pasal").value;
      f.min = Number($("#f-min").value) || 0;
      f.max = $("#f-max").value === "" ? 240 : Number($("#f-max").value);
      f.page = 1;
      renderExplorerTable();
    }
    $("#f-q").addEventListener("input", debounce(apply, 220));
    $("#f-crime").addEventListener("change", apply);
    $("#f-pasal").addEventListener("change", apply);
    $("#f-min").addEventListener("input", debounce(apply, 260));
    $("#f-max").addEventListener("input", debounce(apply, 260));
    $("#f-reset").addEventListener("click", function () {
      $("#f-q").value = ""; $("#f-crime").value = ""; $("#f-pasal").value = "";
      $("#f-min").value = 0; $("#f-max").value = 240; apply();
      toast("Filter direset.", "ok");
    });
    var eexp = $("#e-export");
    if (eexp) eexp.addEventListener("click", function () {
      var docs = filteredDocs();
      downloadJSON("nalarhukum-dataset-export.json", {
        meta: { app: "NalarHukum", exported_at: new Date().toISOString(), count: docs.length },
        documents: docs
      });
      window.NalarAuth.log("EXPORT_DATASET_JSON", docs.length + " dokumen");
      toast("Ekspor " + docs.length + " dokumen (JSON).", "ok");
    });
    renderExplorerTable();
  }

  function openDocModal(id) {
    var d = CFG.DATASET.filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    var ym = ENGINE.monthToYearMonth(d.riil_bulan);
    var ymPred = ENGINE.monthToYearMonth(d.prediksi_bulan);
    var manual = ENGINE.manualReadEstimate(d.jml_kata);

    var body = "";
    body += '<div class="grid cols-4" style="margin-bottom:16px">' +
      summaryTile("Putusan Riil", d.riil_bulan + " bln", ym.text, "navy") +
      summaryTile("Prediksi Model", fmtDec(d.prediksi_bulan, 1) + " bln", ymPred.text, "emerald") +
      summaryTile("Tuntutan PU", d.tuntutan_bulan + " bln", ENGINE.monthToYearMonth(d.tuntutan_bulan).text, "amber") +
      summaryTile("Baca Manual", ENGINE.formatDuration(Math.round(manual.minutes)), manual.lembar + " lembar", "slate") +
    "</div>";

    body += '<dl class="kv" style="margin-bottom:18px">' +
      "<dt>Nomor Perkara</dt><dd>" + d.nomor + "</dd>" +
      "<dt>Pengadilan</dt><dd>" + d.pengadilan + "</dd>" +
      "<dt>Terdakwa</dt><dd>" + ENGINE.escapeHtml(d.terdakwa) + "</dd>" +
      "<dt>Jenis Tindak Pidana</dt><dd>" + d.criminal_type + "</dd>" +
      "<dt>Pasal</dt><dd>" + d.pasal.map(function (p) { return ENGINE.escapeHtml(p); }).join("; ") + "</dd>" +
      "<dt>Jumlah Kata</dt><dd>" + fmtNum(d.jml_kata) + " kata · " + d.jml_kata + " → " + manual.lembar + " lembar</dd>" +
      "</dl>";

    body += '<div class="tabs">' + CFG.XML_TAGS.map(function (t, i) {
      return '<button class="tab' + (i === 0 ? " active" : "") + '" data-tab="' + t.key + '">' + t.label + "</button>";
    }).join("") + "</div>";
    body += '<div id="doc-tab-panels">' + CFG.XML_TAGS.map(function (t, i) {
      return '<div class="doc-panel" data-panel="' + t.key + '" style="' + (i === 0 ? "" : "display:none") + '">' +
        '<div class="row between" style="margin-bottom:8px"><span class="tag-pill mono">&lt;' + t.key + "&gt;</span>" +
        '<span class="small muted">' + t.en + " · " + fmtNum(ENGINE.countWords(d.tags[t.key])) + " kata</span></div>" +
        '<div class="t-inner" style="max-height:none;border:1px solid var(--slate-200);border-radius:10px;padding:14px">' +
        ENGINE.escapeHtml(d.tags[t.key] || "—") + "</div></div>";
    }).join("") + "</div>";

    openModal({
      title: "Detail Dokumen " + d.id,
      sub: d.nomor + " · " + d.criminal_type,
      icon: "doc",
      body: body,
      foot: '<button class="btn btn-ghost" data-close>Tutup</button>' +
        '<button class="btn btn-navy" id="use-doc">' + icon("brain", 16) + " Gunakan untuk Prediksi</button>",
      onMount: function (overlay) {
        $all(".tab", overlay).forEach(function (tab) {
          tab.addEventListener("click", function () {
            $all(".tab", overlay).forEach(function (t) { t.classList.remove("active"); });
            tab.classList.add("active");
            $all(".doc-panel", overlay).forEach(function (p) {
              p.style.display = p.getAttribute("data-panel") === tab.getAttribute("data-tab") ? "" : "none";
            });
          });
        });
        $("#use-doc", overlay).addEventListener("click", function () {
          closeModal();
          goto("predict");
          setTimeout(function () {
            var sel = $("#sample-select");
            sel.value = d.id;
            sel.dispatchEvent(new Event("change"));
          }, 80);
        });
      }
    });
  }

  function summaryTile(label, big, sub, color) {
    var colors = { navy: "var(--navy-800)", emerald: "var(--emerald-700)", amber: "var(--amber-700)", slate: "var(--slate-600)" };
    return '<div style="border:1px solid var(--slate-200);border-radius:12px;padding:13px">' +
      '<div class="small muted" style="text-transform:uppercase;letter-spacing:.06em;font-weight:700;font-size:10.5px">' + label + "</div>" +
      '<div style="font-size:20px;font-weight:800;color:' + colors[color] + ';margin-top:4px">' + big + "</div>" +
      '<div class="small muted">' + sub + "</div></div>";
  }

  /* =========================== Evaluation =========================== */
  function renderEvaluation() {
    var M = CFG.MODEL_METRICS;
    var pts = CFG.EVAL_SCATTER;
    // hitung MAE/RMSE aktual dari scatter
    var mae = 0, sse = 0, meanActual = 0;
    pts.forEach(function (p) { mae += Math.abs(p.predicted - p.actual); sse += Math.pow(p.predicted - p.actual, 2); meanActual += p.actual; });
    mae = Math.round((mae / pts.length) * 100) / 100;
    var rmse = Math.round(Math.sqrt(sse / pts.length) * 100) / 100;
    meanActual /= pts.length;
    var ssTot = pts.reduce(function (a, p) { return a + Math.pow(p.actual - meanActual, 2); }, 0);
    var r2 = Math.round((1 - sse / ssTot) * 1000) / 1000;

    var html = "";
    html += '<div class="grid cols-3">' +
      metricBox("MAE — Mean Absolute Error", fmtDec(M.indo_bert.mae, 1) + " bln", "Baseline: " + fmtDec(M.baseline.mae, 1) + " bln", "Semakin kecil semakin baik. Rata-rata penyimpangan absolut prediksi.") +
      metricBox("RMSE — Root Mean Squared Error", fmtDec(M.indo_bert.rmse, 1) + " bln", "Baseline: " + fmtDec(M.baseline.rmse, 1) + " bln", "Memberi penalti lebih besar pada galat ekstrem.") +
      metricBox("R² Score", fmtDec(M.indo_bert.r2, 3), "Baseline: " + fmtDec(M.baseline.r2, 3), "Proporsi variansi lama hukuman yang dijelaskan model.") +
    "</div>";

    html += '<div class="grid cols-2 mt-16">' +
      '<div class="card"><div class="card-head">' + iconBox("chart", "blue") +
        "<div><h3>Perbandingan Model</h3><p>MAE &amp; RMSE (bulan) — lebih rendah lebih baik</p></div></div>" +
        chartGroupedBars(["Baseline Ridge", "Stacking v2", "Ensemble Blend V11"], [
          { name: "MAE", color: "#94A3B8", values: [M.baseline.mae, M.boosting.mae, M.indo_bert.mae] },
          { name: "RMSE", color: "#047857", values: [M.baseline.rmse, M.boosting.rmse, M.indo_bert.rmse] }
        ], { unit: "Bulan", label: "Perbandingan model" }) +
      "</div>" +
      '<div class="card"><div class="card-head">' + iconBox("target", "emerald") +
        "<div><h3>R² Score per Model</h3><p>Mendekati 1,0 = semakin baik</p></div></div>" +
        chartHBar([
          { label: "Ensemble Blend V11", value: M.indo_bert.r2, color: "#059669", max: 1 },
          { label: "Stacking v2", value: M.boosting.r2, color: "#D97706", max: 1 },
          { label: "Baseline Ridge", value: M.baseline.r2, color: "#94A3B8", max: 1 }
        ]) +
        '<div class="divider"></div>' +
        '<div class="grid cols-2" style="gap:10px">' +
          infoTile("Split data", fmtNum(M.train_split) + " / " + fmtNum(M.val_split) + " / " + fmtNum(M.test_split)) +
          infoTile("Pipeline features", M.indo_bert.max_len) +
          infoTile("Estimators", M.indo_bert.epochs) +
          infoTile("Model Ensemble", M.indo_bert.params) +
        "</div>" +
      "</div>" +
    "</div>";

    html += '<div class="grid cols-2 mt-16" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr)">' +
      '<div class="card"><div class="card-head">' + iconBox("target", "violet") +
        "<div><h3>Actual vs Predicted Sentences</h3><p>Sebaran " + pts.length + " putusan pada test set</p></div>" +
        '<div class="spacer"></div><span class="tag-pill slate">r = ' + fmtDec(Math.sqrt(Math.max(0, r2)), 3) + "</span></div>" +
        chartScatter(pts) +
      "</div>" +
      '<div class="card"><div class="card-head">' + iconBox("spark", "amber") +
        "<div><h3>Rangkuman Galat (Test Set)</h3><p>Dihitung langsung dari data sebaran</p></div></div>" +
        '<div class="stack">' +
          residualRow("MAE (hitungan)", fmtDec(mae, 2) + " bln") +
          residualRow("RMSE (hitungan)", fmtDec(rmse, 2) + " bln") +
          residualRow("R² (hitungan)", fmtDec(r2, 3)) +
          residualRow("Rata-rata putusan riil", fmtDec(meanActual, 1) + " bln") +
        "</div>" +
        '<div class="divider"></div>' +
        '<div class="row wrap" style="gap:8px">' +
          '<span class="tag-pill">' + pctOf(pts, function (p) { return Math.abs(p.predicted - p.actual) <= M.indo_bert.rmse; }) + "% galat ≤ RMSE</span>" +
          '<span class="tag-pill amber">' + pctOf(pts, function (p) { return Math.abs(p.predicted - p.actual) <= 6; }) + "% galat ≤ 6 bln</span>" +
          '<span class="tag-pill blue">' + pctOf(pts, function (p) { return Math.abs(p.predicted - p.actual) <= 12; }) + "% galat ≤ 12 bln</span>" +
        "</div>" +
        '<div class="divider"></div>' +
        '<p class="small muted">Metrik pada kartu atas merepresentasikan laporan pelatihan penuh; ' +
        "angka pada panel ini dihitung ulang dari <em>scatter</em> sub-sampel uji untuk keperluan QA cepat.</p>" +
      "</div>" +
    "</div>";

    html += '<div class="card mt-16" style="border-left:4px solid #f59e0b;background:#fffbeb;padding:14px 18px;">' +
      '<div class="row" style="gap:12px;align-items:flex-start;">' +
        iconBox("shield", "amber") +
        '<div><h4 style="margin:0 0 6px 0;color:#92400e;font-size:14px;">Audit Keterbatasan Data (Data Leakage Audit)</h4>' +
        '<p class="small" style="color:#78350f;margin:0;line-height:1.5;">' +
        'Berdasarkan audit otomatis terhadap dataset latih (17.522 perkara), ditemukan bahwa <b>33.64% dokumen riwayat dakwaan</b> mengandung indikator frasa amar ("mengadili" atau "menjatuhkan pidana"). ' +
        'Performa tinggi model (R² 0.899 / MAE 6.35 bulan) menunjukkan kemampuan penelaahan dokumen secara komprehensif, namun tidak boleh diklaim sebagai prediksi pra-putusan murni.' +
        '</p></div>' +
      '</div></div>';

    html += '<div class="card mt-16"><div class="row wrap" style="gap:10px;justify-content:space-between">' +
      "<div><h3 style='font-size:15px'>Export Laporan Evaluasi</h3>" +
      '<p class="small muted">Untuk keperluan QA tim ML Engineer &amp; penulisan artikel ilmiah.</p></div>' +
      (can("action.export")
        ? '<div class="row wrap" style="gap:10px">' +
            '<button class="btn btn-navy" id="ev-json">' + icon("download", 16) + " Ekspor Metrik (JSON)</button>" +
            '<button class="btn btn-amber" id="ev-pdf">' + icon("file", 16) + " Ekspor Laporan (PDF)</button>" +
          "</div>"
        : '<span class="tag-pill amber">' + icon("lock", 13) + " Ekspor khusus Admin/Peneliti</span>") +
    "</div></div>";

    return html;

    function metricBox(name, val, base, note) {
      return '<div class="metric-box"><div class="mb-name">' + name + "</div>" +
        '<div class="mb-best">' + val + "</div>" +
        '<div class="mb-base">' + base + "</div>" +
        '<div class="mb-note">' + note + "</div></div>";
    }
    function infoTile(l, v) {
      return '<div style="background:var(--slate-100);border-radius:9px;padding:10px 12px"><div class="small muted">' + l + "</div>" +
        '<div style="font-weight:700;color:var(--navy-900)">' + v + "</div></div>";
    }
    function residualRow(l, v) {
      return '<div class="row between" style="padding:11px 13px;background:var(--slate-100);border-radius:10px">' +
        '<span class="small" style="font-weight:600;color:var(--slate-600)">' + l + "</span>" +
        '<span class="mono" style="font-weight:700;color:var(--navy-900)">' + v + "</span></div>";
    }
    function pctOf(arr, fn) {
      var c = arr.filter(fn).length;
      return Math.round((c / arr.length) * 100);
    }
  }

  function initEvaluation() {
    var j = $("#ev-json");
    if (j) j.addEventListener("click", function () {
      var M = CFG.MODEL_METRICS;
      downloadJSON("nalarhukum-evaluation-report.json", {
        meta: { app: "NalarHukum", exported_at: new Date().toISOString(), enc_split: "test" },
        metrics: M,
        distribution: CFG.SENTENCE_DISTRIBUTION,
        scatter_test: CFG.EVAL_SCATTER
      });
      window.NalarAuth.log("EXPORT_EVAL_JSON", "Metrik evaluasi model");
      toast("Metrik evaluasi diekspor (JSON).", "ok");
    });

    var p = $("#ev-pdf");
    if (p) p.addEventListener("click", function () {
      window.NalarAuth.log("EXPORT_EVAL_PDF", "Laporan evaluasi model");
      exportEvaluationPDF();
    });
  }

  /* ============================== Docs ============================== */
  function renderDocs() {
    var M = CFG.MODEL_METRICS;
    var html = "";

    html += '<div class="grid cols-2">' +
      '<div class="card"><div class="card-head">' + iconBox("book", "emerald") +
        "<div><h3>Tentang Aplikasi</h3><p>NalarHukum</p></div></div>" +
        '<p class="small" style="line-height:1.75;color:var(--slate-600)">' +
        "Aplikasi ini membantu akademisi, praktisi hukum, dan peneliti menelaah dokumen putusan " +
        "perkara pidana umum Indonesia. Naskah diurai menjadi <strong>11 struktur anotasi XML</strong>, " +
        "lalu lama hukuman (bulan) diestimasi menggunakan model <strong>Ensemble Blending V11_3way246</strong> " +
        "berbasis multi-level stacking regressor.</p>" +
        '<div class="divider"></div>' +
        '<dl class="kv">' +
          "<dt>Dataset</dt><dd>NalarHukum (" + fmtNum(M.dataset_total) + " putusan)</dd>" +
          "<dt>Pipeline</dt><dd>" + M.indo_bert.name + "</dd>" +
          "<dt>Arsitektur</dt><dd>" + M.indo_bert.type + "</dd>" +
          "<dt>Strategi sekuens</dt><dd>" + M.indo_bert.seq_strategy + "</dd>" +
          "<dt>Target output</dt><dd>lama_hukuman (bulan, kontinu)</dd>" +
        "</dl></div>" +

      '<div class="card"><div class="card-head">' + iconBox("layers", "blue") +
        "<div><h3>Kontrak Data — 11 Struktur XML</h3><p>Skema anotasi NalarHukum</p></div></div>" +
        '<div class="table-wrap" style="max-height:330px;overflow:auto"><table class="data" style="min-width:auto"><thead><tr><th>#</th><th>Tag</th><th>Deskripsi</th><th>Kelompok</th></tr></thead><tbody>' +
        CFG.XML_TAGS.map(function (t, i) {
          return "<tr style='cursor:default'><td><span class='badge-num'>" + (i + 1) + "</span></td>" +
            '<td class="mono small" style="color:var(--emerald-700);font-weight:700">&lt;' + t.key + "&gt;</td>" +
            "<td>" + t.label + " <span class='cell-sub'>(" + t.en + ")</span></td>" +
            "<td><span class='tag-pill slate'>" + t.group + "</span></td></tr>";
        }).join("") +
        "</tbody></table></div></div>" +
    "</div>";

    html += '<div class="grid cols-2 mt-16">' +
      '<div class="card"><div class="card-head">' + iconBox("spark", "amber") +
        "<div><h3>Aturan Logika &amp; Rumus Kalkulasi</h3><p>Implementasi pada antarmuka prototipe</p></div></div>" +
        formulaCard(
          "Konversi Bulan → Tahun &amp; Bulan",
          "<span class='mono'>Tahun = ⌊Bulan / 12⌋</span><br>" +
          "<span class='mono'>Sisa Bulan = Bulan mod 12</span>",
          "Contoh: 30 bulan → ⌊30/12⌋ = 2 tahun, sisa 30 mod 12 = 6 → <strong>2 Tahun 6 Bulan</strong>."
        ) +
        formulaCard(
          "Estimasi Waktu Baca Manual",
          "<span class='mono'>Lembar = Jumlah Kata / 300</span><br>" +
          "<span class='mono'>Waktu Baca = Lembar × 1,5 menit</span>",
          "Contoh: naskah 9.000 kata → 30 lembar → 45 menit baca manual."
        ) +
        formulaCard(
          "Interval Kepercayaan Prediksi",
          "<span class='mono'>Rentang = ŷ ± (MAE × faktor panjang teks)</span>",
          "Faktor > 1 saat naskah pendek (informasi terbatas) sehingga interval melebar; = 1 untuk naskah lengkap."
        ) +
      "</div>" +

      '<div class="card"><div class="card-head">' + iconBox("target", "violet") +
        "<div><h3>Panduan Lintas Tim</h3><p>Serah terima &amp; pengembangan lanjutan</p></div></div>" +
        teamCard("ML Engineer", "emerald", [
          "Ganti <span class='mono'>LawEngine.predictSentence()</span> dengan endpoint inference (FastAPI + Transformers).",
          "Jaga kontrak I/O: naskah masuk, {months, low, high, features} keluar.",
          "Tambahkan kalibrasi interval dari residual validasi (conformal prediction)."
        ]) +
        teamCard("UI/UX", "blue", [
          "Komponen token (warna, radius, tipografi) terpusat di <span class='mono'>src/styles.css</span>.",
          "Perluas state view di <span class='mono'>app.js</span> tanpa mengubah struktur data.",
          "Jaga aksesibilitas kontras &amp; target sentuh ≥ 44px untuk versi mobile."
        ]) +
        teamCard("QA", "amber", [
          "Uji parser dengan dokumen XML lengkap, parsial, dan teks bebas.",
          "Verifikasi konsistensi rumus konversi bulan &amp; waktu baca manual.",
          "Validasi disclaimer tampil pada setiap keluaran yang diekspor."
        ]) +
        teamCard("Penulis Artikel", "violet", [
          "Gunakan fitur Ekspor JSON/PDF untuk lampiran data &amp; reproduksibilitas.",
          "Kutip metrik dari tab Evaluasi Model (MAE, RMSE, R²).",
          "Selalu cantumkan disclaimer pada naskah ilmiah."
        ]) +
      "</div>" +
    "</div>";

    html += '<div class="card mt-16"><div class="card-head">' + iconBox("info", "slate") +
      "<div><h3>Catatan Teknis &amp; Keterbatasan</h3><p>Transparansi metodologis</p></div></div>" +
      '<div class="stack">' +
        noteRow("Sifat keluaran", "Estimasi regresi kontinu, bukan klasifikasi &amp; bukan produk hukum.") +
        noteRow("Simulasi inferensi", "Pada prototipe ini prediksi dihasilkan oleh fungsi fitur heuristik sebagai pengganti bobot model asli.") +
        noteRow("Cakupan", "Perkara pidana umum; perkara khusus memiliki distribusi berbeda.") +
        noteRow("Bias data", "Distribusi dataset memengaruhi estimasi pada jenis pidana langka.") +
      "</div></div>";

    return html;

    function formulaCard(title, formula, note) {
      return '<div style="border:1px solid var(--slate-200);border-radius:12px;padding:14px;margin-bottom:12px">' +
        '<div style="font-weight:700;color:var(--navy-900);font-size:13.5px">' + title + "</div>" +
        '<div style="margin:9px 0;padding:10px 12px;background:var(--navy-900);color:#D1FAE5;border-radius:9px;font-size:12.5px;line-height:1.7">' + formula + "</div>" +
        '<div class="small muted">' + note + "</div></div>";
    }
    function teamCard(team, color, items) {
      return '<div style="margin-bottom:14px"><div class="row" style="margin-bottom:8px">' + iconBox("check", color) +
        '<strong style="font-size:13.5px">' + team + "</strong></div>" +
        '<ul style="margin:0;padding-left:20px;color:var(--slate-600);font-size:12.8px;line-height:1.75">' +
        items.map(function (i) { return "<li>" + i + "</li>"; }).join("") + "</ul></div>";
    }
    function noteRow(t, d) {
      return '<div class="row" style="align-items:flex-start;gap:12px;padding:11px 13px;background:var(--slate-100);border-radius:10px">' +
        '<span style="color:var(--amber-600);flex:0 0 auto">' + icon("alert", 16) + "</span>" +
        '<div><div style="font-weight:600;font-size:13px">' + t + "</div>" +
        '<div class="small muted">' + d + "</div></div></div>";
    }
  }

  /* ============================== Audit ============================= */
  function renderAudit() {
    var logs = window.NalarAuth.listAudit();

    function actionPill(a) {
      if (/FAILED|DELETE|CLEAR/.test(a)) return "red";
      if (/LOGIN|REGISTER/.test(a)) return "blue";
      if (/EXPORT/.test(a)) return "amber";
      if (/ROLE/.test(a)) return "violet";
      if (/PREDICT|QA_VERIFY/.test(a)) return "";
      return "slate";
    }
    function auditStat(label, value, foot, color, ic) {
      return '<div class="stat ' + color + '">' +
        '<div class="row between"><div class="stat-label">' + label + "</div>" +
        '<span style="color:var(--slate-400);position:relative;z-index:1">' + icon(ic, 18) + "</span></div>" +
        '<div class="stat-value">' + fmtNum(value) + "</div>" +
        '<div class="stat-foot">' + foot + "</div></div>";
    }

    var html = "";
    html += '<div class="grid cols-4">' +
      auditStat("Total Entri", logs.length, "aktivitas tercatat", "blue", "shield") +
      auditStat("Login Berhasil", logs.filter(function (l) { return l.action === "LOGIN"; }).length, "sesi pengguna", "emerald", "logout") +
      auditStat("Ekspor", logs.filter(function (l) { return /^EXPORT/.test(l.action); }).length, "unduhan hasil riset", "amber", "download") +
      auditStat("Tindakan Admin", logs.filter(function (l) { return /DELETE_USER|UPDATE_ROLE|CLEAR_AUDIT/.test(l.action); }).length, "kelola pengguna & log", "violet", "users") +
    "</div>";

    html += '<div class="card mt-16"><div class="card-head">' + iconBox("shield", "violet") +
      "<div><h3>Jejak Audit</h3><p>Maksimal 300 entri terakhir · hanya dapat diakses Admin</p></div>" +
      '<div class="spacer"></div>' +
      '<button class="btn btn-ghost" id="audit-export">' + icon("download", 16) + " Ekspor</button>" +
      '<button class="btn btn-subtle" id="audit-clear">' + icon("refresh", 16) + " Bersihkan</button>" +
      "</div>";

    if (!logs.length) {
      html += '<div class="center muted" style="padding:44px 20px">' +
        '<div style="color:var(--slate-300);margin-bottom:10px">' + icon("shield", 40) + "</div>" +
        "Belum ada aktivitas tercatat. Jejak akan muncul setelah pengguna masuk, memprediksi, atau mengekspor.</div>";
    } else {
      html += '<div class="table-wrap"><table class="data"><thead><tr>' +
        "<th>Waktu</th><th>Aktor</th><th>Peran</th><th>Aksi</th><th>Detail</th>" +
        "</tr></thead><tbody>" +
        logs.map(function (l) {
          return "<tr style='cursor:default'>" +
            '<td class="small mono">' + new Date(l.at).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "medium" }) + "</td>" +
            '<td><div class="cell-strong">' + ENGINE.escapeHtml(l.actor) + "</div>" +
            '<div class="cell-sub">' + ENGINE.escapeHtml(l.email) + "</div></td>" +
            '<td><span class="tag-pill ' + rolePill(l.role) + '">' + ENGINE.escapeHtml(l.role) + "</span></td>" +
            '<td><span class="tag-pill ' + actionPill(l.action) + '">' + ENGINE.escapeHtml(l.action) + "</span></td>" +
            '<td class="small">' + ENGINE.escapeHtml(l.detail) + "</td></tr>";
        }).join("") +
        "</tbody></table></div>";
    }
    html += "</div>";

    html += '<div class="auth-note" style="margin-top:16px;max-width:none">' +
      icon("info", 14) + " Audit log tersimpan lokal (localStorage) pada prototipe ini. " +
      "Pada produksi, kirim ke penyimpanan append-only di server agar tidak dapat diubah pengguna.</div>";

    return html;
  }

  function initAudit() {
    var ex = $("#audit-export");
    if (ex) ex.addEventListener("click", function () {
      var logs = window.NalarAuth.listAudit();
      downloadJSON("nalarhukum-audit-log.json", {
        meta: { app: "NalarHukum", exported_at: new Date().toISOString(), entries: logs.length },
        entries: logs
      });
      window.NalarAuth.log("EXPORT_AUDIT", logs.length + " entri");
      toast("Audit log diekspor (JSON).", "ok");
    });

    var cl = $("#audit-clear");
    if (cl) cl.addEventListener("click", function () {
      var proceed = true;
      try { proceed = window.confirm("Bersihkan seluruh jejak audit? Tindakan ini tidak dapat dibatalkan."); }
      catch (e) { proceed = true; }
      if (!proceed) return;
      window.NalarAuth.clearAudit();
      window.NalarAuth.log("CLEAR_AUDIT", "Seluruh entri audit dihapus");
      goto("audit");
      toast("Jejak audit dibersihkan.", "ok");
    });
  }

  /* ============================ Navigation ========================== */
  function goto(view) {
    if (!VIEW_META[view]) return;
    if (!can("view." + view)) {
      toast("Akses \u201c" + VIEW_META[view].title + "\u201d tidak tersedia untuk peran Anda.", "warn");
      return;
    }
    state.view = view;
    $all(".nav-item").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-view") === view);
    });
    $all(".view").forEach(function (v) {
      v.classList.toggle("active", v.id === "view-" + view);
    });
    $("#page-title").textContent = VIEW_META[view].title;
    $("#page-sub").textContent = VIEW_META[view].sub;

    var renderers = {
      dashboard: renderDashboard,
      predict: renderPredict,
      explorer: renderExplorer,
      evaluation: renderEvaluation,
      docs: renderDocs,
      audit: renderAudit
    };
    var container = $("#view-" + view);
    container.innerHTML = renderers[view]();

    if (view === "dashboard") {
      var b = $("#dash-to-eval");
      if (b) b.addEventListener("click", function () { goto("evaluation"); });
      bindGoto(container);
    } else if (view === "predict") {
      initPredict();
    } else if (view === "explorer") {
      initExplorer();
    } else if (view === "evaluation") {
      initEvaluation();
    } else if (view === "audit") {
      initAudit();
    }

    renderTopbarActions(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
    closeSidebar();
  }

  function bindGoto(root) {
    $all("[data-goto]", root).forEach(function (el) {
      el.addEventListener("click", function () { goto(el.getAttribute("data-goto")); });
    });
  }

  function renderTopbarActions(view) {
    var box = $("#topbar-actions");
    if (view === "dashboard") {
      box.innerHTML = '<span class="tag-pill">' + icon("check", 13) + " Model siap</span>" +
        (can("view.predict") ? '<button class="btn btn-primary" data-tb="predict">' + icon("brain", 16) + " Prediksi Baru</button>" : "");
    } else if (view === "predict") {
      box.innerHTML = '<span class="tag-pill blue">Ensemble Blend V11</span>' +
        '<span class="tag-pill slate">MAE ±' + fmtDec(CFG.MODEL_METRICS.indo_bert.mae, 1) + " bln</span>";
    } else if (view === "explorer") {
      box.innerHTML = '<span class="tag-pill">' + CFG.DATASET.length + " dokumen demo</span>" +
        '<button class="btn btn-ghost" data-tb="predict">' + icon("doc", 16) + " Uji Naskah</button>";
    } else if (view === "evaluation") {
      box.innerHTML = '<span class="tag-pill amber">QA / ML Engineer</span>' +
        '<button class="btn btn-ghost" data-tb="docs">' + icon("book", 16) + " Dokumentasi</button>";
    } else if (view === "audit") {
      box.innerHTML = '<span class="tag-pill violet">' + icon("shield", 13) + " Admin</span>" +
        '<span class="tag-pill slate">' + window.NalarAuth.listAudit().length + " entri</span>";
    } else {
      box.innerHTML = '<span class="tag-pill violet">Riset</span>' +
        (can("view.predict") ? '<button class="btn btn-ghost" data-tb="predict">' + icon("brain", 16) + " Ke Modul Prediksi</button>" : "");
    }
    $all("[data-tb]", box).forEach(function (b) {
      b.addEventListener("click", function () { goto(b.getAttribute("data-tb")); });
    });
  }

  /* ============================== Export ============================ */
  function downloadJSON(filename, obj) {
    var blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  function exportPredictionJSON(ctx) {
    if (!can("action.export")) { toast("Ekspor hanya tersedia untuk Admin/Peneliti.", "err"); return; }
    var pred = ctx.pred, doc = ctx.doc, manual = ENGINE.manualReadEstimate(ctx.parsed.totalWords);
    var report = ENGINE.buildPredictionReport({
      input: {
        document_id: doc ? doc.id : null,
        nomor_perkara: doc ? doc.nomor : null,
        scenario: ctx.scenario ? ctx.scenario.label : "Teks Utuh",
        words: ctx.parsed.totalWords,
        tags_found: ctx.parsed.found
      },
      prediction: {
        months: pred.months,
        year_month: ENGINE.monthToYearMonth(pred.months),
        interval: { low: pred.low, high: pred.high, margin_mae: pred.margin },
        confidence: pred.confidence,
        criminal_type: pred.crimeType,
        feature_attribution: pred.features
      },
      comparison: doc ? {
        tuntutan_bulan: doc.tuntutan_bulan,
        prediksi_bulan: pred.months,
        riil_bulan: doc.riil_bulan,
        selisih_prediksi_riil: Math.round((pred.months - doc.riil_bulan) * 10) / 10
      } : null,
      efficiency: {
        manual_read: { words: manual.words, lembar: manual.lembar, minutes: manual.minutes },
        system: { latency_ms: pred.latencyMs, seconds: Math.round(pred.latencyMs / 100) / 10 }
      }
    });
    downloadJSON("nalarhukum-prediksi-" + (doc ? doc.id : "manual") + ".json", report);
    window.NalarAuth.log("EXPORT_PREDICTION_JSON", doc ? doc.id : "naskah-manual");
    toast("Hasil prediksi diekspor (JSON).", "ok");
  }

  function buildPrintableReport(title, sections) {
    var css = "body{font-family:Inter,Arial,sans-serif;color:#1E293B;margin:32px;font-size:13px}" +
      "h1{color:#0F172A;font-size:20px;margin:0 0 2px}h2{color:#0F172A;font-size:14px;margin:20px 0 8px;border-bottom:1px solid #E2E8F0;padding-bottom:5px}" +
      ".muted{color:#64748B}.hero{background:#0F172A;color:#fff;padding:18px 20px;border-radius:12px}" +
      ".hero .big{font-size:38px;font-weight:800;line-height:1}.hero .unit{font-size:16px;color:#10B981}" +
      ".hero .conv{color:#F59E0B;font-weight:600;margin-top:4px}" +
      "table{width:100%;border-collapse:collapse;margin-top:8px}td,th{border:1px solid #E2E8F0;padding:7px 9px;text-align:left;font-size:12px}" +
      "th{background:#F1F5F9}.pill{display:inline-block;background:#D1FAE5;color:#065F46;border-radius:99px;padding:2px 9px;font-size:11px;font-weight:700}" +
      ".disc{background:#FFFBEB;border:1px solid #FEF3C7;color:#B45309;padding:10px 12px;border-radius:9px;font-size:11.5px;margin-top:18px}" +
      ".grid{display:flex;gap:12px;flex-wrap:wrap}.box{flex:1;min-width:150px;border:1px solid #E2E8F0;border-radius:10px;padding:12px}" +
      ".box b{display:block;font-size:20px;color:#0F172A}" +
      "pre{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;white-space:pre-wrap;font-size:11px}";
    var html = "<!DOCTYPE html><html lang='id'><head><meta charset='utf-8'><title>" + title + "</title><style>" + css + "</style></head><body>" +
      "<h1>NalarHukum</h1>" +
      "<div class='muted'>Laporan otomatis · " + new Date().toLocaleString("id-ID") + "</div>" +
      sections +
      "<div class='disc'><b>Disclaimer:</b> Hasil prediksi bersifat estimasi/referensi awal berbasis Machine Learning (Ensemble Blending V11_3way246) dan TIDAK menggantikan kewenangan atau pertimbangan hakim.</div>" +
      "<script>window.onload=function(){setTimeout(function(){window.print();},350);};<\/script>" +
      "</body></html>";
    return html;
  }

  function openPrintWindow(title, html) {
    var w = window.open("", "_blank");
    if (!w) { toast("Popup diblokir. Izinkan popup untuk ekspor PDF.", "warn"); return false; }
    w.document.open();
    w.document.write(html);
    w.document.close();
    return true;
  }

  function exportPredictionPDF(ctx) {
    if (!can("action.export")) { toast("Ekspor hanya tersedia untuk Admin/Peneliti.", "err"); return; }
    var pred = ctx.pred, doc = ctx.doc, manual = ENGINE.manualReadEstimate(ctx.parsed.totalWords);
    var ym = ENGINE.monthToYearMonth(pred.months);
    var s = "";
    s += "<div class='hero'><div class='big'>" + fmtDec(pred.months, 1) + " <span class='unit'>Bulan</span></div>" +
      "<div class='conv'>≈ " + ym.text + "</div>" +
      "<div style='margin-top:8px'>Interval (MAE): " + fmtDec(pred.low, 1) + " – " + fmtDec(pred.high, 1) + " bulan · Keyakinan " + pred.confidence + "%</div></div>";
    s += "<h2>Identitas Uji</h2><table>" +
      "<tr><th>Dokumen</th><td>" + (doc ? doc.id + " — " + doc.nomor : "Naskah manual") + "</td></tr>" +
      "<tr><th>Jenis pidana</th><td>" + (pred.crimeType || "tidak terdeteksi") + "</td></tr>" +
      "<tr><th>Skenario fokus</th><td>" + (ctx.scenario ? ctx.scenario.label : "Teks Utuh") + "</td></tr>" +
      "<tr><th>Jumlah kata</th><td>" + fmtNum(ctx.parsed.totalWords) + " kata</td></tr>" +
      "<tr><th>Tag terdeteksi</th><td>" + ctx.parsed.found.length + "/11</td></tr></table>";
    if (doc) {
      s += "<h2>Komparasi</h2><table><tr><th>Tuntutan PU</th><th>Prediksi Model</th><th>Putusan Riil</th><th>Selisih</th></tr>" +
        "<tr><td>" + doc.tuntutan_bulan + " bln</td><td>" + fmtDec(pred.months, 1) + " bln</td><td>" + doc.riil_bulan + " bln</td><td>" +
        fmtDec(Math.round((pred.months - doc.riil_bulan) * 10) / 10, 1) + " bln</td></tr></table>";
    }
    s += "<h2>Atribusi Fitur</h2><table><tr><th>Fitur</th><th>Kontribusi (bln)</th></tr>" +
      pred.features.map(function (f) {
        return "<tr><td>" + f.name + "</td><td>" + (f.delta >= 0 ? "+" : "") + fmtDec(f.delta, 1) + "</td></tr>";
      }).join("") + "</table>";
    s += "<h2>Efisiensi Analisis</h2><div class='grid'>" +
      "<div class='box'><span class='muted'>Manual</span><b>" + ENGINE.formatDuration(Math.round(manual.minutes)) + "</b>" + manual.lembar + " lembar</div>" +
      "<div class='box'><span class='muted'>Sistem NLP</span><b>" + (pred.latencyMs / 1000).toFixed(1) + " s</b>11 tag + inferensi</div>" +
      "<div class='box'><span class='muted'>Percepatan</span><b>" + fmtNum(Math.round((manual.minutes * 60000) / pred.latencyMs)) + "×</b></div></div>";
    if (pred.highlights.length) {
      s += "<h2>Kutipan Pertimbangan Penting</h2>" + pred.highlights.map(function (h) {
        return "<pre>" + ENGINE.escapeHtml(h) + "</pre>";
      }).join("");
    }
    if (openPrintWindow("NalarHukum — Laporan Prediksi", buildPrintableReport("Laporan Prediksi", s))) {
      window.NalarAuth.log("EXPORT_PREDICTION_PDF", doc ? doc.id : "naskah-manual");
      toast("Laporan PDF disiapkan. Pilih \u201cSave as PDF\u201d pada dialog cetak.", "ok");
    }
  }

  function exportEvaluationPDF() {
    if (!can("action.export")) { toast("Ekspor hanya tersedia untuk Admin/Peneliti.", "err"); return; }
    var M = CFG.MODEL_METRICS;
    var s = "<h2>Ringkasan Metrik</h2><table><tr><th>Model</th><th>MAE (bln)</th><th>RMSE (bln)</th><th>R²</th></tr>" +
      row("Ensemble Blending V11_3way246", M.indo_bert) +
      row("Stacking v2 Meta-Learner", M.boosting) +
      row("TF-IDF + Ridge (baseline)", M.baseline) + "</table>";
    s += "<h2>Konfigurasi Data</h2><table>" +
      "<tr><th>Total dokumen</th><td>" + fmtNum(M.dataset_total) + "</td></tr>" +
      "<tr><th>Train / Val / Test</th><td>" + fmtNum(M.train_split) + " / " + fmtNum(M.val_split) + " / " + fmtNum(M.test_split) + "</td></tr>" +
      "<tr><th>Pipeline Model</th><td>" + M.indo_bert.name + " (" + M.indo_bert.params + ")</td></tr>" +
      "<tr><th>Max features</th><td>" + M.indo_bert.max_len + "</td></tr>" +
      "<tr><th>Estimators / LR</th><td>" + M.indo_bert.epochs + " / " + M.indo_bert.lr + "</td></tr></table>";
    s += "<h2>Distribusi Lama Hukuman</h2><table><tr><th>Rentang (bulan)</th><th>Jumlah</th></tr>" +
      CFG.SENTENCE_DISTRIBUTION.map(function (d) { return "<tr><td>" + d.bin + "</td><td>" + fmtNum(d.count) + "</td></tr>"; }).join("") + "</table>";
    s += "<h2>Sebaran Test Set (Actual vs Predicted)</h2><table><tr><th>#</th><th>Riil (bln)</th><th>Prediksi (bln)</th><th>Galat</th></tr>" +
      CFG.EVAL_SCATTER.map(function (p, i) {
        var e = Math.round((p.predicted - p.actual) * 10) / 10;
        return "<tr><td>" + (i + 1) + "</td><td>" + p.actual + "</td><td>" + p.predicted + "</td><td>" + (e > 0 ? "+" : "") + e + "</td></tr>";
      }).join("") + "</table>";
    if (openPrintWindow("NalarHukum — Laporan Evaluasi", buildPrintableReport("Laporan Evaluasi Model", s)))
      toast("Laporan evaluasi disiapkan untuk dicetak.", "ok");

    function row(name, m) {
      return "<tr><td>" + name + "</td><td>" + m.mae + "</td><td>" + m.rmse + "</td><td>" + m.r2 + "</td></tr>";
    }
  }

  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast("Ringkasan disalin ke clipboard.", "ok"); },
        function () { toast("Gagal menyalin.", "err"); });
    } else {
      var ta = document.createElement("textarea");
      ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); toast("Ringkasan disalin.", "ok"); } catch (e) { toast("Gagal menyalin.", "err"); }
      ta.remove();
    }
  }

  /* ============================== Utils ============================= */
  function debounce(fn, wait) {
    var t;
    return function () {
      var ctx = this, args = arguments;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  }

  function closeSidebar() {
    var sb = $("#sidebar");
    if (sb) sb.classList.remove("open");
    var sc = $(".scrim");
    if (sc) sc.remove();
  }

  /* ============================== Auth UI =========================== */
  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0, 2)
      .map(function (w) { return w.charAt(0).toUpperCase(); }).join("");
  }

  function rolePill(role) {
    if (role === "Admin") return "violet";
    if (role === "QA") return "amber";
    if (role === "Viewer") return "slate";
    return "";
  }

  function doLogout() {
    if (window.NalarAuth) window.NalarAuth.logout();
    location.replace("login.html");
  }

  function initAuthUI() {
    var user = window.NalarAuth ? window.NalarAuth.current() : null;
    if (!user) { location.replace("login.html"); return null; }

    /* Kartu pengguna di sidebar */
    var su = $("#sidebar-user");
    if (su) {
      su.innerHTML =
        '<div class="avatar">' + initials(user.name) + "</div>" +
        '<div style="min-width:0;flex:1">' +
          '<div class="su-name" title="' + ENGINE.escapeHtml(user.name) + '">' + ENGINE.escapeHtml(user.name) + "</div>" +
          '<div class="su-role">' + ENGINE.escapeHtml(user.role) + "</div>" +
        "</div>" +
        '<button class="su-out" id="sidebar-logout" title="Keluar">' + icon("logout", 16) + "</button>";
      $("#sidebar-logout").addEventListener("click", doLogout);
    }

    /* Menu pengguna di topbar */
    var um = $("#user-menu");
    if (um) {
      um.innerHTML =
        '<button class="user-btn" id="user-btn" aria-haspopup="true" aria-expanded="false">' +
          '<span class="avatar">' + initials(user.name) + "</span>" +
          '<span class="u-text"><span class="u-name">' + ENGINE.escapeHtml(user.name) + "</span>" +
          '<span class="u-role">' + ENGINE.escapeHtml(user.role) + "</span></span>" +
          '<span class="chev">' + icon("chevron", 15) + "</span>" +
        "</button>" +
        '<div class="user-dropdown" id="user-dropdown" role="menu">' +
          '<div class="ud-head">' +
            '<div class="u-name">' + ENGINE.escapeHtml(user.name) + "</div>" +
            '<div class="u-mail">' + ENGINE.escapeHtml(user.email) + "</div>" +
            '<div style="margin-top:7px"><span class="tag-pill ' + rolePill(user.role) + '">' + ENGINE.escapeHtml(user.role) + "</span></div>" +
          "</div>" +
          '<button class="ud-item" id="ud-profile">' + icon("user", 16) + " Profil Saya</button>" +
          (user.role === "Admin" ? '<button class="ud-item" id="ud-audit">' + icon("shield", 16) + " Audit Log</button>" : "") +
          (user.role === "Admin" ? '<button class="ud-item" id="ud-users">' + icon("users", 16) + " Kelola Pengguna</button>" : "") +
          '<div class="ud-sep"></div>' +
          '<button class="ud-item danger" id="ud-logout">' + icon("logout", 16) + " Keluar</button>" +
        "</div>";

      var dd = $("#user-dropdown");
      $("#user-btn").addEventListener("click", function (e) {
        e.stopPropagation();
        var open = dd.classList.toggle("open");
        this.setAttribute("aria-expanded", open ? "true" : "false");
      });
      document.addEventListener("click", function (e) {
        if (!um.contains(e.target)) {
          dd.classList.remove("open");
          $("#user-btn").setAttribute("aria-expanded", "false");
        }
      });
      $("#ud-profile").addEventListener("click", function () { dd.classList.remove("open"); openProfile(user); });
      if ($("#ud-audit")) $("#ud-audit").addEventListener("click", function () { dd.classList.remove("open"); goto("audit"); });
      if ($("#ud-users")) $("#ud-users").addEventListener("click", function () { dd.classList.remove("open"); openUsersModal(user); });
      $("#ud-logout").addEventListener("click", doLogout);
    }

    /* Sembunyikan menu yang tidak diizinkan untuk peran ini */
    $all(".nav-item").forEach(function (b) {
      var v = b.getAttribute("data-view");
      b.style.display = can("view." + v) ? "" : "none";
    });

    return user;
  }

  function openProfile(user) {
    var created = null;
    try {
      var me = window.NalarAuth.listUsers().filter(function (u) { return u.email === user.email; })[0];
      if (me) created = me.created;
    } catch (e) {}
    var exp = new Date(user.expires);
    var body =
      '<div class="row" style="gap:14px;align-items:center;margin-bottom:18px">' +
        '<div class="avatar" style="width:56px;height:56px;flex:0 0 56px;border-radius:14px;font-size:19px">' + initials(user.name) + "</div>" +
        "<div><h3 style='font-size:17px'>" + ENGINE.escapeHtml(user.name) + "</h3>" +
        '<p class="small muted">' + ENGINE.escapeHtml(user.email) + "</p>" +
        '<div style="margin-top:6px"><span class="tag-pill ' + rolePill(user.role) + '">' + ENGINE.escapeHtml(user.role) + "</span></div></div>" +
      "</div>" +
      '<dl class="kv">' +
        "<dt>Nama</dt><dd>" + ENGINE.escapeHtml(user.name) + "</dd>" +
        "<dt>Email</dt><dd>" + ENGINE.escapeHtml(user.email) + "</dd>" +
        "<dt>Peran</dt><dd>" + ENGINE.escapeHtml(user.role) + "</dd>" +
        "<dt>Terdaftar</dt><dd>" + (created ? new Date(created).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "—") + "</dd>" +
        "<dt>Sesi berakhir</dt><dd>" + exp.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) + "</dd>" +
        "<dt>Metode</dt><dd>Demo lokal (localStorage)</dd>" +
      "</dl>" +
      '<div class="auth-note" style="margin-top:16px">Akun ini tersimpan lokal di perangkat ini. Untuk produksi gunakan autentikasi server.</div>';
    openModal({
      title: "Profil Saya",
      sub: "Informasi akun & sesi",
      icon: "user",
      body: body,
      foot: '<button class="btn btn-ghost" data-close>Tutup</button>' +
        '<button class="btn btn-navy" id="pf-logout">' + icon("logout", 16) + " Keluar</button>",
      onMount: function (overlay) {
        $("#pf-logout", overlay).addEventListener("click", doLogout);
      }
    });
  }

  function openUsersModal(me) {
    var users = window.NalarAuth.listUsers();

    function tableHtml() {
      return '<div class="table-wrap"><table class="data" style="min-width:auto"><thead><tr>' +
        "<th>Nama</th><th>Email</th><th>Peran</th><th>Terdaftar</th><th></th></tr></thead><tbody>" +
        users.map(function (u) {
          var self = u.email === me.email;
          var locked = u.email === "admin@nalarhukum.id" || self;
          var roleCell = locked
            ? '<span class="tag-pill ' + rolePill(u.role) + '">' + ENGINE.escapeHtml(u.role) + "</span>"
            : '<select class="select role-select" data-role="' + u.id + '">' +
                ["Admin", "Peneliti", "QA", "Viewer"].map(function (r) {
                  return '<option value="' + r + '"' + (u.role === r ? " selected" : "") + ">" + r + "</option>";
                }).join("") + "</select>";
          return "<tr style='cursor:default'>" +
            '<td class="cell-strong">' + ENGINE.escapeHtml(u.name) + (self ? ' <span class="tag-pill slate">Anda</span>' : "") + "</td>" +
            "<td class='small'>" + ENGINE.escapeHtml(u.email) + "</td>" +
            "<td>" + roleCell + "</td>" +
            '<td class="small muted">' + new Date(u.created).toLocaleDateString("id-ID") + "</td>" +
            '<td class="right">' + (locked ? '<span class="small muted">—</span>' :
              '<button class="btn btn-subtle" data-del="' + u.id + '" style="padding:5px 10px">Hapus</button>') + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }

    openModal({
      title: "Kelola Pengguna",
      sub: users.length + " akun terdaftar",
      icon: "users",
      body: '<p class="small muted" style="margin-bottom:12px">Hanya Admin yang dapat mengelola akun. Akun admin utama dan akun Anda sendiri tidak dapat dihapus.</p>' +
        '<div id="users-table">' + tableHtml() + "</div>",
      foot: '<button class="btn btn-ghost" data-close>Tutup</button>',
      onMount: function (overlay) {
        function bind() {
          $all("[data-del]", overlay).forEach(function (b) {
            b.addEventListener("click", function () {
              var res = window.NalarAuth.deleteUser(b.getAttribute("data-del"));
              if (!res.ok) { toast(res.error, "err"); return; }
              users = window.NalarAuth.listUsers();
              $("#users-table", overlay).innerHTML = tableHtml();
              bind();
              toast("Pengguna berhasil dihapus.", "ok");
            });
          });
          $all("[data-role]", overlay).forEach(function (sel) {
            sel.addEventListener("change", function () {
              var res = window.NalarAuth.updateRole(sel.getAttribute("data-role"), sel.value);
              if (!res.ok) toast(res.error, "err");
              else toast("Peran diperbarui menjadi " + sel.value + ".", "ok");
              users = window.NalarAuth.listUsers();
              $("#users-table", overlay).innerHTML = tableHtml();
              bind();
            });
          });
        }
        bind();
      }
    });
  }

  /* ============================== Init ============================== */
  function init() {
    // Autentikasi — hentikan eksekusi bila belum login (sedang redirect)
    var user = initAuthUI();
    if (!user) return;

    // Brand & icons
    $("#brand-mark").innerHTML = icon("scale2", 24, "");
    $("#disclaimer-icon").innerHTML = icon("alert", 18);
    $all(".nav-item").forEach(function (b) {
      var ic = b.getAttribute("data-icon");
      b.innerHTML = icon(ic, 19) + "<span>" + b.textContent.trim() + "</span>";
    });
    $("#menu-btn").innerHTML = icon("menu", 20);

    // Nav events
    $all(".nav-item").forEach(function (b) {
      b.addEventListener("click", function () { goto(b.getAttribute("data-view")); });
    });

    // Mobile menu
    $("#menu-btn").addEventListener("click", function () {
      var sb = $("#sidebar");
      sb.classList.add("open");
      var sc = document.createElement("div");
      sc.className = "scrim";
      sc.addEventListener("click", closeSidebar);
      document.body.appendChild(sc);
    });

    // Keyboard: Esc menutup modal
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeModal();
    });

    goto("dashboard");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
