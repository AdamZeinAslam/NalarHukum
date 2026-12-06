/* =========================================================================
   NalarHukum — Global API & Runtime Configuration
   ========================================================================= */

(function () {
  "use strict";

  window.NALAR_CONFIG = {
    // URL dasar backend FastAPI server
    API_BASE: "http://127.0.0.1:8000",
    
    // Batas waktu tunggu request (ms) sebelum beralih ke simulasi lokal (20s untuk LLM API)
    TIMEOUT_MS: 20000,
    
    // Opsi paksa offline untuk demonstrasi fallback
    FORCE_OFFLINE: false,
    
    // Versi model yang diintegrasikan
    MODEL_VERSION: "NH-v2-Hybrid",
    
    // Status konektivitas terakhir
    isOnline: false
  };
})();
