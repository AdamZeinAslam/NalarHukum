/* =========================================================================
   NalarHukum — Global API & Runtime Configuration
   ========================================================================= */

(function () {
  "use strict";

  window.NALAR_CONFIG = {
    // URL dasar backend FastAPI server
    API_BASE: "http://127.0.0.1:8000",
    
    // Batas waktu tunggu request (ms) sebelum beralih ke simulasi lokal
    TIMEOUT_MS: 5000,
    
    // Opsi paksa offline untuk demonstrasi fallback
    FORCE_OFFLINE: false,
    
    // Versi model yang diintegrasikan
    MODEL_VERSION: "V11_3way246",
    
    // Status konektivitas terakhir
    isOnline: false
  };
})();
