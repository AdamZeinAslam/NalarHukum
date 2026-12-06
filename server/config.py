"""Konfigurasi Backend NalarHukum ML Inference Service.
"""

import os
from pathlib import Path
from typing import List
from dotenv import load_dotenv

# Muat berkas .env jika ada
load_dotenv()

BASE_DIR = Path(__file__).resolve().parent

class Settings:
    # Lokasi artefak model (default: folder nalarhukum_artifacts lokal)
    ARTIFACTS_DIR: str = os.getenv(
        "ARTIFACTS_DIR",
        r"C:\Users\Asus ExpertBook\Downloads\nalarhukum_artifacts\artifacts"
    )

    # Server Network Settings
    HOST: str = os.getenv("HOST", "127.0.0.1")
    PORT: int = int(os.getenv("PORT", "8000"))
    DEBUG: bool = os.getenv("DEBUG", "false").lower() in ("true", "1", "yes")

    # CORS Settings (Mendukung live frontend di port 5173 & testing)
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "null",
        "*"
    ]

    # Prediction Engine Mode: "llm_hybrid" (Gemini -> Groq -> Rule Fallback) | "legacy_v1"
    PREDICTION_ENGINE: str = os.getenv("PREDICTION_ENGINE", "llm_hybrid")

    # Free LLM API Providers (opsional, fallback otomatis ke rule-based lokal jika kosong)
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")
    GEMINI_FALLBACK_MODEL: str = os.getenv("GEMINI_FALLBACK_MODEL", "gemini-3.5-flash-lite")
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    GROQ_MODEL: str = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
    GROQ_FALLBACK_MODEL: str = os.getenv("GROQ_FALLBACK_MODEL", "openai/gpt-oss-20b")
    LLM_TIMEOUT_SEC: float = float(os.getenv("LLM_TIMEOUT_SEC", "20.0"))

    # Model & Pipeline Defaults
    MODEL_VERSION: str = "NH-v2-Hybrid" if PREDICTION_ENGINE == "llm_hybrid" else "V11_3way246"
    DEFAULT_TIER: str = os.getenv("MODEL_TIER", "full_stacking")
    TARGET_CLIP_MIN: float = 0.2
    TARGET_CLIP_MAX: float = 240.0
    MAE_TEST_SET: float = 6.346
    MAX_TEXT_CHARS: int = 250_000

settings = Settings()
