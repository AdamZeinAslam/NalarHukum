/* =========================================================================
   NalarHukum — NLP Engine (Parser + Inference Simulator)
   -------------------------------------------------------------------------
   CATATAN ARSITEKTUR
   Prototipe front-end ini menyimulasikan keluaran "Indo-LegalBERT Fine-Tuned
   (Regression Head)" melalui fungsi heuristik fitur -> bulan. Pada implementasi
   produksi, fungsi `predictSentence()` digantikan oleh panggilan REST/gRPC ke
   inference server (FastAPI + PyTorch/HuggingFace Transformers) yang memuat
   bobot model asli. Kontrak I/O tetap identik agar mudah dipindahkan oleh
   tim ML Engineer.
   ========================================================================= */

(function () {
  "use strict";

  var CFG = window.INDO_LAW;
  var XML_TAGS = CFG.XML_TAGS;

  /* ======================= Utilitas Dasar ============================ */

  function countWords(text) {
    if (!text) return 0;
    return text.split(/\s+/).filter(Boolean).length;
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  /* Konversi bulan -> { years, months, text } */
  function monthToYearMonth(months) {
    months = Math.max(0, Number(months) || 0);
    var whole = Math.round(months);
    var years = Math.floor(whole / 12);
    var rest = whole % 12;
    var parts = [];
    if (years > 0) parts.push(years + " Tahun");
    if (rest > 0) parts.push(rest + " Bulan");
    if (parts.length === 0) parts.push("0 Bulan");
    return {
      years: years,
      months: rest,
      totalMonths: whole,
      text: parts.join(" ")
    };
  }

  var BULAN_ID = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh",
    "Delapan", "Sembilan", "Sepuluh", "Sebelas", "Dua Belas"];

  function bulanKeKata(n) {
    n = Math.round(n);
    if (n <= 12) return BULAN_ID[n] || (n + " Bulan");
    var y = Math.floor(n / 12), r = n % 12;
    var out = BULAN_ID[y] + " Tahun";
    if (r > 0) out += " " + BULAN_ID[r] + " Bulan";
    return out;
  }

  /* Estimasi waktu baca manual.
     Aturan (sesuai proposal): 1 lembar = 300 kata; 1 lembar dibaca = 1.5 menit. */
  function manualReadEstimate(wordCount) {
    var lembar = wordCount / 300;
    var minutes = lembar * 1.5;
    return {
      words: wordCount,
      lembar: Math.round(lembar * 10) / 10,
      minutes: Math.round(minutes * 10) / 10,
      hours: Math.round((minutes / 60) * 10) / 10,
      text: formatDuration(Math.round(minutes))
    };
  }

  function formatDuration(totalMinutes) {
    if (totalMinutes < 60) return "~" + totalMinutes + " menit";
    var h = Math.floor(totalMinutes / 60);
    var m = totalMinutes % 60;
    return "~" + h + " jam" + (m > 0 ? " " + m + " menit" : "");
  }

  /* ================== Parser struktur XML NalarHukum ==================== */

  /* Menjalankan parsing terhadap naskah mentah. Mendukung:
     - Dokumen XML lengkap dengan tag <fakta>...</fakta> dsb.
     - Naskah teks biasa (fallback: seluruh teks -> tag 'fakta'). */
  function parseDocument(rawText) {
    var text = String(rawText || "");
    var result = { tags: {}, found: [], missing: [], coverage: 0, isXML: false, wordMap: {} };

    XML_TAGS.forEach(function (t) {
      var re = new RegExp("<" + escapeRegex(t.key) + "[^>]*>([\\s\\S]*?)<\\/" + escapeRegex(t.key) + ">", "i");
      var m = text.match(re);
      if (m) {
        // Bersihkan tag bersarang & normalize whitespace berlebih
        var inner = m[1].replace(/<[^>]+>/g, "").trim();
        result.tags[t.key] = inner;
        result.found.push(t.key);
        result.isXML = true;
      } else {
        result.tags[t.key] = "";
        result.missing.push(t.key);
      }
    });

    if (!result.isXML) {
      // Mode teks bebas: seluruh narasi dianggap bagian fakta/pertimbangan.
      result.tags.fakta = text.trim();
      result.found = ["fakta"];
      result.missing = XML_TAGS.map(function (t) { return t.key; })
        .filter(function (k) { return k !== "fakta"; });
    }

    XML_TAGS.forEach(function (t) {
      result.wordMap[t.key] = countWords(result.tags[t.key]);
    });

    result.coverage = Math.round((result.found.length / XML_TAGS.length) * 100);
    result.totalWords = countWords(Object.keys(result.tags).map(function (k) { return result.tags[k]; }).join(" "));
    return result;
  }

  /* Menggabungkan teks sesuai skenario tags yang dipilih user */
  function buildScenarioText(parsedTags, selectedKeys) {
    var keys = selectedKeys && selectedKeys.length ? selectedKeys
      : XML_TAGS.map(function (t) { return t.key; });
    return keys.map(function (k) { return parsedTags[k] || ""; })
      .filter(function (v) { return v && v.trim().length; })
      .join("\n\n");
  }

  /* ============== Ekstraksi durasi & angka dari teks ================= */

  var NUM_WORDS = {
    satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7,
    delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11, "dua belas": 12
  };

  function wordToNum(w) {
    if (!w) return NaN;
    w = String(w).toLowerCase().trim();
    if (/^\d+$/.test(w)) return parseInt(w, 10);
    return NUM_WORDS[w] != null ? NUM_WORDS[w] : NaN;
  }

  /* Mencari durasi "X tahun Y bulan" / "X bulan" dari sebuah teks.
     Mengembalikan jumlah bulan atau null. */
  function extractDurationMonths(text) {
    if (!text) return null;
    var t = text.toLowerCase();
    var numPat = "(\\d+|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|dua belas)";
    // X tahun (Y bulan)
    var reTY = new RegExp(numPat + "\\s*(?:\\((?:[^)]*)\\)\\s*)?tahun(?:\\s*" + numPat + "\\s*(?:\\([^)]*\\)\\s*)?bulan)?", "i");
    var m = t.match(reTY);
    if (m) {
      var y = wordToNum(m[1]);
      var b = m[2] ? wordToNum(m[2]) : 0;
      if (!isNaN(y)) return y * 12 + (isNaN(b) ? 0 : b);
    }
    var reB = new RegExp(numPat + "\\s*(?:\\([^)]*\\)\\s*)?bulan", "i");
    var mb = t.match(reB);
    if (mb) {
      var bb = wordToNum(mb[1]);
      if (!isNaN(bb)) return bb;
    }
    return null;
  }

  /* Ekstraksi nominal rupiah (Rp ...) -> angka terbesar yang ditemukan.
     Mendukung format Indonesia (titik ribuan, koma desimal). */
  function extractMaxRupiah(text) {
    if (!text) return 0;
    var re = /rp\s*([\d][\d.,]*)/gi, m, max = 0;
    while ((m = re.exec(text)) !== null) {
      var raw = m[1].replace(/[^\d.,]/g, "");
      // Buang bagian desimal (setelah koma terakhir) lalu hilangkan titik ribuan
      var intPart = raw.split(",")[0];
      var val = parseInt(intPart.replace(/\./g, ""), 10);
      if (!isNaN(val) && val > max) max = val;
    }
    return max;
  }

  /* ================ Deteksi fitur linguistik ========================= */

  var CRIME_KEYWORDS = {
    "Narkotika": ["narkotika", "sabu", "narkoba", "psikotropika", "ganja", "shabu", "pasal 114", "pasal 111", "pasal 112", "pasal 127"],
    "Korupsi": ["korupsi", "tipikor", "keuangan negara", "gratifikasi", "suap", "penyalahgunaan kewenangan"],
    "Pembunuhan": ["pembunuhan", "menghilangkan nyawa", "membunuh", "pasal 338", "pasal 340", "otopsi"],
    "Pencurian": ["pencurian", "mencuri", "pasal 362", "pasal 363", " mengambil"],
    "Penganiayaan": ["penganiayaan", "penganiaya", "pasal 351", "pasal 353", "memukul", "visum"],
    "Penggelapan": ["penggelapan", "menggelapkan", "pasal 372", "pasal 374"],
    "Penipuan": ["penipuan", "menipu", "pasal 378", "tipu muslihat", "keterangan palsu"],
    "Perjudian": ["perjudian", "judi", "togel", "pasal 303", "taruhan"],
    "Pencemaran Nama Baik": ["pencemaran nama baik", "pasal 310", "pasal 311", "fitnah", "menghina"],
    "Kekerasan Dalam Rumah Tangga": ["kdrt", "kekerasan dalam rumah tangga", "pkdrt", "pasal 44", "istri", "suami"],
    "Ancaman Kekerasan / Pengancaman": ["pengancaman", "ancaman", "pasal 335", "pasal 369"],
    "Penyalahgunaan Senjata": ["senjata", "senjata tajam", "senjata api", "pasal 2 ayat (1) uu darurat"]
  };

  var AGGRAVATING = [
    "meresahkan", "mengakibatkan kerugian", "berulang", "terencana", "sistematis",
    "residivis", "pernah dihukum", "merugikan keuangan negara", "menghilangkan nyawa",
    "kekerasan", "senjata tajam", "anak", "korban", "merusak", "melawan hukum",
    "menyalahgunakan", "besar", "luas", "berlanjut"
  ];

  var MITIGATING = [
    "mengakui", "menyesali", "menyesal", "berjanji", "belum pernah dihukum",
    "sopan", "kooperatif", "tulang punggung", "tanggungan keluarga", "meminta maaf",
    "terus terang", "menghidupi", "berlaku sopan", "mengakui perbuatannya"
  ];

  function detectCrimeType(text) {
    var lower = (text || "").toLowerCase();
    var best = null, bestScore = 0;
    Object.keys(CRIME_KEYWORDS).forEach(function (crime) {
      var score = 0;
      CRIME_KEYWORDS[crime].forEach(function (kw) {
        if (lower.indexOf(kw) >= 0) score += 1;
      });
      if (score > bestScore) { bestScore = score; best = crime; }
    });
    return bestScore > 0 ? { crime: best, score: bestScore } : { crime: null, score: 0 };
  }

  function countKeywords(text, list) {
    var lower = (text || "").toLowerCase();
    var hits = [];
    list.forEach(function (kw) {
      if (lower.indexOf(kw) >= 0) hits.push(kw);
    });
    return hits;
  }

  /* =================== Simulasi Inference Lokal (Fallback) ============= */

  /* Menghasilkan estimasi bulan + interval + atribusi fitur secara heuristik lokal. */
  function predictSentenceLocal(text, opts) {
    opts = opts || {};
    var t0 = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();

    var fullText = text || "";
    var words = countWords(fullText);
    var crime = detectCrimeType(fullText);
    var crimeType = crime.crime;
    var base = crimeType && CFG.CRIME_BASE[crimeType] ? CFG.CRIME_BASE[crimeType] : 18;

    var features = [];
    features.push({
      name: "Baseline jenis pidana" + (crimeType ? " \u2014 " + crimeType : " \u2014 tidak terdeteksi"),
      delta: base, kind: "base"
    });

    // Faktor memberatkan / meringankan
    var agg = countKeywords(fullText, AGGRAVATING);
    var mit = countKeywords(fullText, MITIGATING);
    var aggDelta = Math.min(agg.length, 8) * base * 0.06 + agg.length * 0.8;
    var mitDelta = Math.min(mit.length, 8) * base * 0.05 + mit.length * 1.0;
    features.push({ name: "Faktor memberatkan (" + agg.length + " indikator)", delta: aggDelta, kind: "agg" });
    features.push({ name: "Faktor meringankan (" + mit.length + " indikator)", delta: -mitDelta, kind: "mit" });

    // Berat ringan narasi (proxy jumlah kata)
    var lengthAdj = 0;
    if (words > 0) {
      if (words < 80) lengthAdj = -base * 0.08;
      else if (words > 600) lengthAdj = base * 0.05;
      if (lengthAdj !== 0) features.push({ name: "Kompleksitas narasi (" + words + " kata)", delta: lengthAdj, kind: "len" });
    }

    var raw = base + aggDelta - mitDelta + lengthAdj;

    // Deteksi angka tuntutan
    var tuntutan = opts.tuntutanBulan != null ? opts.tuntutanBulan : extractDurationMonths(fullText);
    var tuntutanUsed = null;
    if (tuntutan && tuntutan > 0) {
      tuntutanUsed = tuntutan;
      var target = tuntutan * (0.78 + Math.min(0.12, mit.length * 0.02));
      var blended = raw * 0.35 + target * 0.65;
      features.push({ name: "Sinyal tuntutan Penuntut Umum (" + tuntutan + " bln)", delta: blended - raw, kind: "tuntutan" });
      raw = blended;
    }

    // Jitter deterministik
    var h = 0;
    for (var i = 0; i < fullText.length; i++) { h = (h * 31 + fullText.charCodeAt(i)) % 100000; }
    var jitter = ((h % 100) / 100 - 0.5) * 1.6;
    raw += jitter;

    var months = Math.max(1, Math.min(240, raw));
    months = Math.round(months * 10) / 10;

    var mae = (CFG.MODEL_METRICS && CFG.MODEL_METRICS.indo_bert) ? CFG.MODEL_METRICS.indo_bert.mae : 6.35;
    var covFactor = words < 60 ? 1.8 : words < 200 ? 1.25 : 1.0;
    var margin = mae * covFactor;
    var low = Math.max(1, Math.round((months - margin) * 10) / 10);
    var high = Math.round((months + margin) * 10) / 10;

    var conf = 100 - Math.min(60, (margin / Math.max(6, months)) * 100);
    if (words < 60) conf -= 12;
    if (crime.score >= 2) conf += 6;
    conf = Math.max(35, Math.min(96, Math.round(conf)));

    var highlights = extractHighlights(fullText, [crimeType].concat(attributionTerms(agg, mit)));
    var t1 = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();

    return {
      months: months,
      low: low,
      high: high,
      margin: Math.round(margin * 10) / 10,
      confidence: conf,
      crimeType: crimeType,
      crimeScore: crime.score,
      words: words,
      tuntutan: tuntutanUsed,
      features: features,
      aggravating: agg,
      mitigating: mit,
      highlights: highlights,
      source: "simulation",
      modelVersion: "Simulasi Heuristik (Offline)",
      tier: "offline_sim",
      latencyMs: Math.max(180, Math.round(240 + Math.random() * 260 + words * 0.35)),
      computeMs: Math.max(0.6, Math.round((t1 - t0 + 0.4) * 10) / 10),
      warnings: ["Server backend tidak aktif. Hasil dihasilkan oleh mesin simulasi aturan lokal."]
    };
  }

  /* =================== Inferensi Utama (Asinkron REST / Fallback) ====== */

  /* Memanggil FastAPI backend /predict secara asinkron.
     Bila backend offline atau timeout, otomatis beralih ke simulasi lokal. */
  async function predictSentence(text, opts) {
    opts = opts || {};
    var cfg = window.NALAR_CONFIG || {
      API_BASE: "https://nalarhukum-backend.vercel.app",
      TIMEOUT_MS: 5000,
      FORCE_OFFLINE: false
    };

    if (!cfg.FORCE_OFFLINE) {
      var timer = null;
      try {
        var controller = new AbortController();
        timer = setTimeout(function () { controller.abort(); }, cfg.TIMEOUT_MS || 20000);

        var payload = {
          text: text,
          tuntutan_bulan: opts.tuntutanBulan != null ? Number(opts.tuntutanBulan) : null
        };

        var resp = await fetch(cfg.API_BASE + "/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        clearTimeout(timer);

        if (resp.ok) {
          var data = await resp.json();
          cfg.isOnline = true;
          return data;
        } else {
          console.warn("[NalarEngine] Backend HTTP Error:", resp.status);
          cfg.isOnline = false;
        }
      } catch (err) {
        if (timer) clearTimeout(timer);
        console.warn("[NalarEngine] Backend offline/timeout, beralih ke simulasi lokal:", err.message);
        cfg.isOnline = false;
      }
    }

    // Fallback ke simulasi lokal jika server tidak dapat diakses
    return predictSentenceLocal(text, opts);
  }

  function attributionTerms(agg, mit) {
    return agg.slice(0, 4).concat(mit.slice(0, 3));
  }

  /* Mengambil kalimat yang memuat kata kunci penting untuk di-highlight */
  function extractHighlights(text, terms) {
    if (!text) return [];
    var sentences = text.replace(/\n+/g, " ").replace(/([.;])\s+/g, "$1\u0001").split("\u0001");
    var out = [];
    var lowerTerms = (terms || []).filter(Boolean).map(function (x) { return String(x).toLowerCase(); });
    for (var i = 0; i < sentences.length && out.length < 6; i++) {
      var s = sentences[i].trim();
      if (s.length < 25) continue;
      var low = s.toLowerCase();
      for (var j = 0; j < lowerTerms.length; j++) {
        if (low.indexOf(lowerTerms[j]) >= 0) { out.push(s); break; }
      }
    }
    return out;
  }

  /* ====================== Export hasil (JSON) ======================== */

  function buildPredictionReport(payload) {
    return {
      meta: {
        app: "NalarHukum",
        engine: (payload.prediction && payload.prediction.modelVersion) || "NalarHukum AI (Gemini 3.5 Flash / Groq GPT-OSS 120B + Guardrail Hukum)",
        generated_at: new Date().toISOString(),
        disclaimer:
          "Hasil prediksi bersifat estimasi/referensi awal berbasis AI & logika hukum Indonesia dan TIDAK " +
          "menggantikan kewenangan atau pertimbangan hakim."
      },
      model: CFG.MODEL_METRICS.indo_bert,
      input: payload.input,
      prediction: payload.prediction,
      comparison: payload.comparison,
      efficiency: payload.efficiency
    };
  }

  /* ======================== Ekspos API =============================== */
  window.LawEngine = {
    parseDocument: parseDocument,
    buildScenarioText: buildScenarioText,
    predictSentence: predictSentence,
    predictSentenceLocal: predictSentenceLocal,
    monthToYearMonth: monthToYearMonth,
    bulanKeKata: bulanKeKata,
    manualReadEstimate: manualReadEstimate,
    formatDuration: formatDuration,
    countWords: countWords,
    extractDurationMonths: extractDurationMonths,
    extractMaxRupiah: extractMaxRupiah,
    detectCrimeType: detectCrimeType,
    buildPredictionReport: buildPredictionReport,
    escapeHtml: escapeHtml
  };
})();
