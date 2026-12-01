/* =========================================================================
   NalarHukum — Metrics & Model Telemetry Client
   Mengambil data evaluasi riil dari backend dengan caching dan fallback.
   ========================================================================= */

(function () {
  "use strict";

  var cachedMetrics = null;

  async function checkHealth() {
    var cfg = window.NALAR_CONFIG || { API_BASE: "http://127.0.0.1:8000", TIMEOUT_MS: 3000 };
    if (cfg.FORCE_OFFLINE) {
      cfg.isOnline = false;
      return { online: false, reason: "forced_offline" };
    }

    try {
      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, cfg.TIMEOUT_MS || 3000);

      var resp = await fetch(cfg.API_BASE + "/health", {
        method: "GET",
        signal: controller.signal
      });
      clearTimeout(timer);

      if (resp.ok) {
        var data = await resp.json();
        cfg.isOnline = data.status === "ok";
        return { online: true, data: data };
      } else {
        cfg.isOnline = false;
        return { online: false, status: resp.status };
      }
    } catch (err) {
      cfg.isOnline = false;
      return { online: false, error: err.message };
    }
  }

  async function getMetrics(forceRefresh) {
    if (cachedMetrics && !forceRefresh) {
      return cachedMetrics;
    }

    var cfg = window.NALAR_CONFIG || { API_BASE: "http://127.0.0.1:8000", TIMEOUT_MS: 3000 };
    if (!cfg.FORCE_OFFLINE) {
      try {
        var controller = new AbortController();
        var timer = setTimeout(function () { controller.abort(); }, cfg.TIMEOUT_MS || 3000);

        var resp = await fetch(cfg.API_BASE + "/metrics", {
          method: "GET",
          signal: controller.signal
        });
        clearTimeout(timer);

        if (resp.ok) {
          cachedMetrics = await resp.json();
          cfg.isOnline = true;
          return cachedMetrics;
        }
      } catch (e) {
        console.warn("[NalarMetrics] Gagal mengambil metrik dari server, beralih ke data lokal:", e.message);
      }
    }

    // Fallback data lokal jika server offline
    var localCfg = window.INDO_LAW || {};
    var fallback = {
      best_model: "V11_3way246",
      test_metrics: {
        mae_bulan: 6.346,
        rmse_bulan: 10.571,
        r2: 0.899,
        dataset_rows: 21903,
        train_samples: 17522,
        val_samples: 2196,
        test_samples: 2185
      },
      comparison_table: [
        { model: "V11_3way246", test_mae: 6.346, test_rmse: 10.571, test_r2: 0.899, type: "Ensemble Blending (Final)" },
        { model: "Stacking_v4_FINAL", test_mae: 6.485, test_rmse: 10.480, test_r2: 0.901, type: "Stacking (13 Fitur)" },
        { model: "Stacking_v2_FINAL", test_mae: 6.411, test_rmse: 10.774, test_r2: 0.895, type: "Stacking (9 Fitur)" },
        { model: "XGBoost_Optuna", test_mae: 13.380, test_rmse: 20.687, test_r2: 0.614, type: "Hyperparameter Tuned" },
        { model: "XGBoost_FeatEng", test_mae: 13.267, test_rmse: 20.591, test_r2: 0.617, type: "54 Fitur Hukum" },
        { model: "Baseline_v1", test_mae: 13.888, test_rmse: 21.290, test_r2: 0.609, type: "Baseline XGBoost" }
      ],
      leakage_audit: {
        suspect_documents_pct: 33.64,
        warning: "Sebanyak 33.64% dokumen putusan dalam data latih memuat indikator frasa amar ('mengadili')."
      }
    };
    cachedMetrics = fallback;
    return fallback;
  }

  window.NalarMetrics = {
    checkHealth: checkHealth,
    getMetrics: getMetrics
  };
})();
