"""Aplikasi Utama FastAPI Server NalarHukum ML Inference.
Menyediakan endpoint /health, /metrics, dan /predict dengan CORS penuh.
"""

import sys
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

# scikit-learn hanya dipakai untuk info versi. Mode hybrid tidak butuh,
# jadi import dibuat opsional agar deploy ringan tidak gagal.
try:
    import sklearn
    _SKLEARN_VERSION = sklearn.__version__
except Exception:  # pragma: no cover
    _SKLEARN_VERSION = "not-installed"

from config import settings
from schemas import PredictRequest, PredictResponse, HealthResponse, MetricsResponse
from model_service import model_registry
from metrics_service import metrics_service

# Konfigurasi Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("nalarhukum.main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle handler: memuat model artefak saat server dinyalakan."""
    logger.info("Memulai NalarHukum ML Inference Server...")
    try:
        model_registry.load_all()
        metrics_service.load_metrics()
        logger.info(f"Server siap. Tier aktif: {model_registry.active_tier}")
    except Exception as e:
        logger.error(f"Gagal inisialisasi model saat startup: {e}", exc_info=True)
    yield
    logger.info("Mematikan NalarHukum ML Inference Server.")

app = FastAPI(
    title="NalarHukum NLP Inference Engine",
    description="Backend Inference Service untuk Prediksi Vonis Hukuman Pidana Berbasis Model Ensemble Blending",
    version="1.0.0",
    lifespan=lifespan
)

# Konfigurasi Middleware CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/", tags=["Root"])
def root():
    """Halaman informasi dasar status API."""
    return {
        "app": "NalarHukum NLP Inference Server",
        "version": "1.0.0",
        "model_version": settings.MODEL_VERSION,
        "active_tier": model_registry.active_tier,
        "docs_url": "/docs",
        "health_url": "/health",
        "metrics_url": "/metrics"
    }

@app.get("/health", response_model=HealthResponse, tags=["Health"])
def health_check():
    """Pemeriksaan status kesehatan server, kesiapan model, dan audit artefak."""
    audit = model_registry.get_audit()
    warnings = []
    if model_registry.active_tier == "unavailable":
        warnings.append("Model tidak dapat digunakan karena artefak utama tidak ditemukan.")
    elif model_registry.active_tier == "llm_hybrid":
        providers = []
        if settings.GEMINI_API_KEY:
            providers.append(f"Gemini ({settings.GEMINI_MODEL})")
        if settings.GROQ_API_KEY:
            providers.append(f"Groq ({settings.GROQ_MODEL})")
        warnings.append(
            f"Mesin AI aktif: {' -> '.join(providers)} + Guardrail Logika Hukum RI."
        )
    elif model_registry.active_tier == "rule_hybrid_fallback":
        warnings.append(
            "Mesin berjalan dalam mode Kalibrasi Hukum Lokal (set GEMINI_API_KEY / GROQ_API_KEY di server/.env untuk mengaktifkan LLM)."
        )
    else:
        warnings.append("Mode ensemble klasik (XGBoost, LightGBM, CatBoost, ExtraTrees, Ridge, SVR) aktif.")

    models_info = {
        "engine": settings.PREDICTION_ENGINE,
        "gemini": {
            "active": bool((settings.GEMINI_API_KEY or "").strip()),
            "model": settings.GEMINI_MODEL,
            "fallback_model": settings.GEMINI_FALLBACK_MODEL,
            "role": "Primary Legal Reasoning & Sentencing AI",
        },
        "groq": {
            "active": bool((settings.GROQ_API_KEY or "").strip()),
            "model": settings.GROQ_MODEL,
            "fallback_model": settings.GROQ_FALLBACK_MODEL,
            "role": "High-Speed Auto-Fallback AI",
        },
        "legal_guardrail": {
            "active": True,
            "name": "Pasal Rules & Monotonic Calibrator (KUHP, UU Narkotika, Tipikor, ITE, PKDRT, SPPA)",
        },
        "benchmark_ml": [
            "XGBoost", "LightGBM", "CatBoost", "ExtraTrees", "Ridge Regression", "SVR"
        ],
    }

    return HealthResponse(
        status="ok" if model_registry.active_tier != "unavailable" else "degraded",
        tier=model_registry.active_tier,
        model_version=settings.MODEL_VERSION,
        sklearn_version=_SKLEARN_VERSION,
        artifacts=audit,
        warnings=warnings,
        models=models_info,
    )

@app.get("/metrics", response_model=MetricsResponse, tags=["Metrics"])
def get_metrics():
    """Mengembalikan data metrik nyata hasil pelatihan model dan leakage audit."""
    try:
        return metrics_service.load_metrics()
    except Exception as e:
        logger.error(f"Gagal mengambil metrik: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Gagal memuat telemetri evaluasi: {str(e)}"
        )

@app.post("/predict", response_model=PredictResponse, tags=["Inference"])
def predict_sentence(req: PredictRequest):
    """Menghasilkan estimasi vonis hukuman (bulan), interval kepercayaan, dan atribusi fitur."""
    if not req.text or not req.text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Naskah dokumen (text) tidak boleh kosong."
        )

    if len(req.text) > settings.MAX_TEXT_CHARS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Panjang naskah melebihi batas maksimal ({settings.MAX_TEXT_CHARS} karakter)."
        )

    if model_registry.active_tier == "unavailable":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model machine learning tidak tersedia. Pastikan berkas artefak telah terpasang."
        )

    try:
        response = model_registry.predict(req)
        return response
    except Exception as e:
        logger.error(f"Kesalahan saat inferensi model: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Terjadi kesalahan saat memproses inferensi: {str(e)}"
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG
    )
