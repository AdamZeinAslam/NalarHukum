"""Model Service & Registry untuk NalarHukum ML Server.
Mengelola pemuatan berjenjang (Tier 1 s/d Tier 3), inferensi ensemble,
atribusi fitur, dan kalkulasi interval kepercayaan.
"""

import os
import time
import logging
# joblib & numpy hanya dipakai jalur legacy_v1. Mode hybrid tidak butuh.
try:
    import joblib
    import numpy as np
except Exception:  # pragma: no cover
    joblib = None
    np = None
from typing import Dict, Any, List, Optional, Tuple

from config import settings
from schemas import PredictRequest, PredictResponse, FeatureAttribution, ArtifactAuditItem
import preprocess

logger = logging.getLogger("nalarhukum.model_service")

# Daftar artefak lengkap yang diharapkan
REQUIRED_ARTIFACTS = [
    # Transformers
    "tfidf_word.joblib", "tfidf_char.joblib",
    "svd.joblib", "svd2_512.joblib",
    "tfidf_tuntutan.joblib", "svd_tuntutan.joblib",
    # Base Models
    "xgboost_best.joblib", "lightgbm_best.joblib", "catboost_best.joblib",
    "extratrees_best.joblib", "ridge_best.joblib",
    "xgb_feateng_v2.joblib", "xgb_optuna_v2.joblib",
    "xgb_svd768_v2.joblib", "lgb_svd768_v2.joblib",
    "ridge_tuntutan.joblib", "xgb_tuntutan.joblib",
    "ridge_combined_v4.joblib", "svr_combined_v4.joblib",
    # Stacking & Blend
    "stacking_v2_final.joblib", "stacking_v4_final.joblib",
    "stacking_v6.joblib", "best_blend_config.joblib"
]

class ModelRegistry:
    def __init__(self, artifacts_dir: Optional[str] = None):
        self.artifacts_dir = artifacts_dir or settings.ARTIFACTS_DIR
        self.artifacts: Dict[str, Any] = {}
        self.transformers: Dict[str, Any] = {}
        self.base_models: Dict[str, Any] = {}
        self.stacking_models: Dict[str, Any] = {}
        self.blend_config: Dict[str, Any] = {}
        self.active_tier: str = "unavailable"
        self.found_files: List[str] = []
        self.missing_files: List[str] = []
        self.is_initialized: bool = False

    def load_all(self):
        """Memuat konfigurasi/artefak dan menentukan tier yang aktif."""
        t0 = time.time()
        self.found_files = []
        self.missing_files = []

        if settings.PREDICTION_ENGINE == "llm_hybrid":
            # Mode Hybrid v2: tidak memuat 22 file joblib v1 yang lambat; cukup audit keberadaan berkas
            if os.path.isdir(self.artifacts_dir):
                for fname in REQUIRED_ARTIFACTS:
                    fpath = os.path.join(self.artifacts_dir, fname)
                    if os.path.exists(fpath):
                        self.found_files.append(fname)
                    else:
                        self.missing_files.append(fname)
            else:
                self.missing_files = list(REQUIRED_ARTIFACTS)

            has_api = bool((settings.GEMINI_API_KEY or "").strip() or (settings.GROQ_API_KEY or "").strip())
            self.active_tier = "llm_hybrid" if has_api else "rule_hybrid_fallback"
            self.is_initialized = True
            elapsed = round((time.time() - t0) * 1000, 1)
            logger.info(f"ModelRegistry initialized (Hybrid v2). Active Tier: {self.active_tier} ({elapsed}ms)")
            return

        logger.info(f"Memuat artefak dari: {self.artifacts_dir}")

        if not os.path.isdir(self.artifacts_dir):
            logger.error(f"Direktori artefak tidak ditemukan: {self.artifacts_dir}")
            self.missing_files = list(REQUIRED_ARTIFACTS)
            self.active_tier = "unavailable"
            return

        for fname in REQUIRED_ARTIFACTS:
            fpath = os.path.join(self.artifacts_dir, fname)
            if os.path.exists(fpath):
                self.found_files.append(fname)
                try:
                    obj = joblib.load(fpath)
                    self.artifacts[fname] = obj
                except Exception as e:
                    logger.warning(f"Gagal memuat {fname}: {e}")
                    self.missing_files.append(fname)
            else:
                self.missing_files.append(fname)

        # 1. Ekstrak Transformers
        self.transformers = {
            "tfidf_word": self.artifacts.get("tfidf_word.joblib"),
            "tfidf_char": self.artifacts.get("tfidf_char.joblib"),
            "svd": self.artifacts.get("svd.joblib"),
            "svd2_512": self.artifacts.get("svd2_512.joblib"),
            "tfidf_tuntutan": self.artifacts.get("tfidf_tuntutan.joblib"),
            "svd_tuntutan": self.artifacts.get("svd_tuntutan.joblib")
        }

        # Ekstrak scaler dari xgb_feateng_v2 jika ada
        feateng_raw = self.artifacts.get("xgb_feateng_v2.joblib")
        if isinstance(feateng_raw, dict) and "scaler" in feateng_raw:
            self.transformers["feateng_scaler"] = feateng_raw["scaler"]

        # 2. Ekstrak Base Models
        self.base_models = {
            "XGB_base": self.artifacts.get("xgboost_best.joblib"),
            "LGB_base": self.artifacts.get("lightgbm_best.joblib"),
            "EXT_base": self.artifacts.get("extratrees_best.joblib"),
            "CAT_base": self.artifacts.get("catboost_best.joblib"),
            "RDG_base": self.artifacts.get("ridge_best.joblib"),
            "XGB_SVD768": self.artifacts.get("xgb_svd768_v2.joblib"),
            "LGB_SVD768": self.artifacts.get("lgb_svd768_v2.joblib"),
            "XGB_Optuna": self.artifacts.get("xgb_optuna_v2.joblib")["model"] if isinstance(self.artifacts.get("xgb_optuna_v2.joblib"), dict) else self.artifacts.get("xgb_optuna_v2.joblib"),
            "XGB_FE": feateng_raw["model"] if isinstance(feateng_raw, dict) and "model" in feateng_raw else feateng_raw,
            "Ridge_tuntutan": self.artifacts.get("ridge_tuntutan.joblib"),
            "XGB_tuntutan": self.artifacts.get("xgb_tuntutan.joblib"),
            "Ridge_combined": self.artifacts.get("ridge_combined_v4.joblib"),
            "SVR_combined": self.artifacts.get("svr_combined_v4.joblib")
        }

        # 3. Ekstrak Stacking Meta-Learners
        for sname, joblib_name in [
            ("v2", "stacking_v2_final.joblib"),
            ("v4", "stacking_v4_final.joblib"),
            ("v6", "stacking_v6.joblib")
        ]:
            raw = self.artifacts.get(joblib_name)
            if isinstance(raw, dict) and "meta" in raw:
                self.stacking_models[sname] = raw["meta"]
            elif raw is not None:
                self.stacking_models[sname] = raw

        # 4. Ekstrak Blend Config
        self.blend_config = self.artifacts.get("best_blend_config.joblib", {
            "best_model": "V11_3way246",
            "components": {"v2": 0.48, "v4": 0.36, "v6": 0.16}
        })

        # 5. Tentukan Tier Aktif
        has_tfidf = self.transformers.get("tfidf_word") is not None
        has_svd = self.transformers.get("svd") is not None
        has_base5 = all(self.base_models.get(k) is not None for k in ["XGB_base", "LGB_base", "EXT_base", "CAT_base", "RDG_base"])
        has_base9 = has_base5 and all(self.base_models.get(k) is not None for k in ["XGB_SVD768", "LGB_SVD768", "XGB_Optuna", "XGB_FE"])
        has_all13 = has_base9 and all(self.base_models.get(k) is not None for k in ["Ridge_tuntutan", "XGB_tuntutan", "Ridge_combined", "SVR_combined"])

        if has_tfidf and has_svd and has_all13 and "v4" in self.stacking_models and "v2" in self.stacking_models:
            self.active_tier = "full_stacking"
        elif has_tfidf and has_svd and has_base9 and "v2" in self.stacking_models:
            self.active_tier = "stacking_v2"
        elif has_tfidf and has_svd and (self.base_models.get("LGB_base") or self.base_models.get("XGB_base")):
            self.active_tier = "single_model"
        else:
            self.active_tier = "unavailable"

        self.is_initialized = True
        elapsed = round((time.time() - t0) * 1000, 1)
        logger.info(f"ModelRegistry initialized. Active Tier: {self.active_tier} ({elapsed}ms)")

    def get_audit(self) -> ArtifactAuditItem:
        return ArtifactAuditItem(
            total_found=len(self.found_files),
            total_missing=len(self.missing_files),
            found_files=self.found_files,
            missing_files=self.missing_files
        )

    def _predict_base_models(self, feat_dict: Dict[str, Any]) -> Dict[str, float]:
        """Menjalankan inferensi untuk seluruh base model yang diperlukan."""
        preds: Dict[str, float] = {}

        # 1. Base 5 (Input: SVD 384 atau TF-IDF 140k)
        if self.base_models.get("XGB_base") is not None:
            preds["XGB_base"] = float(self.base_models["XGB_base"].predict(feat_dict["X_svd384"])[0])
        if self.base_models.get("LGB_base") is not None:
            preds["LGB_base"] = float(self.base_models["LGB_base"].predict(feat_dict["X_svd384"])[0])
        if self.base_models.get("EXT_base") is not None:
            preds["EXT_base"] = float(self.base_models["EXT_base"].predict(feat_dict["X_svd384"])[0])
        if self.base_models.get("CAT_base") is not None:
            preds["CAT_base"] = float(self.base_models["CAT_base"].predict(feat_dict["X_svd384"])[0])
        if self.base_models.get("RDG_base") is not None:
            preds["RDG_base"] = float(self.base_models["RDG_base"].predict(feat_dict["X_140k"])[0])

        # 2. SVD 512 & Feature Engineering
        if self.base_models.get("XGB_SVD768") is not None:
            preds["XGB_SVD768"] = float(self.base_models["XGB_SVD768"].predict(feat_dict["X_svd512"])[0])
        if self.base_models.get("LGB_SVD768") is not None:
            preds["LGB_SVD768"] = float(self.base_models["LGB_SVD768"].predict(feat_dict["X_svd512"])[0])
        if self.base_models.get("XGB_Optuna") is not None:
            preds["XGB_Optuna"] = float(self.base_models["XGB_Optuna"].predict(feat_dict["X_svd512"])[0])
        if self.base_models.get("XGB_FE") is not None:
            preds["XGB_FE"] = float(self.base_models["XGB_FE"].predict(feat_dict["X_feateng408"])[0])

        # 3. Tuntutan & Combined
        if self.base_models.get("Ridge_tuntutan") is not None:
            preds["Ridge_tuntutan"] = float(self.base_models["Ridge_tuntutan"].predict(feat_dict["X_tun_30k"])[0])
        if self.base_models.get("XGB_tuntutan") is not None:
            preds["XGB_tuntutan"] = float(self.base_models["XGB_tuntutan"].predict(feat_dict["X_tun_svd200"])[0])
        if self.base_models.get("Ridge_combined") is not None:
            preds["Ridge_combined"] = float(self.base_models["Ridge_combined"].predict(feat_dict["X_combined_170k"])[0])
        if self.base_models.get("SVR_combined") is not None:
            preds["SVR_combined"] = float(self.base_models["SVR_combined"].predict(feat_dict["X_combined_170k"])[0])

        return preds

    def predict(self, req: PredictRequest) -> PredictResponse:
        t0 = time.time()
        if not self.is_initialized:
            self.load_all()

        if settings.PREDICTION_ENGINE == "llm_hybrid":
            import llm_predictor
            return llm_predictor.predict_hybrid(req)

        if self.active_tier == "unavailable":
            raise RuntimeError("Model belum siap atau artefak penting tidak ditemukan.")

        # 1. Ekstrak naskah & tuntutan
        dakwaan_text, xml_tuntutan = preprocess.extract_primary_text(req.text)
        tuntutan_text = req.tuntutan_text or xml_tuntutan
        tuntutan_bulan = req.tuntutan_bulan
        if tuntutan_bulan is None and tuntutan_text:
            tuntutan_bulan = preprocess.extract_duration_months(tuntutan_text)

        # 2. Bangun representasi fitur
        feat_dict = preprocess.build_feature_dict(
            dakwaan_text,
            tuntutan_text,
            tuntutan_bulan,
            self.transformers
        )

        words = feat_dict["words"]
        crime_type, crime_score = preprocess.detect_crime_type(dakwaan_text)
        agg = preprocess.find_keywords(dakwaan_text, preprocess.AGGRAVATING)
        mit = preprocess.find_keywords(dakwaan_text, preprocess.MITIGATING)
        highlights = preprocess.extract_highlights(
            dakwaan_text,
            [crime_type] + agg[:3] + mit[:3] if crime_type else agg[:3] + mit[:3]
        )

        # 3. Jalankan Inferensi Berdasarkan Tier
        t_ml_start = time.time()
        base_preds = self._predict_base_models(feat_dict)
        final_months = 18.0

        if self.active_tier == "full_stacking":
            # 13 Fitur untuk Stacking v4
            v4_names = [
                "XGB_base", "LGB_base", "EXT_base", "CAT_base", "RDG_base",
                "XGB_SVD768", "LGB_SVD768", "XGB_Optuna", "XGB_FE",
                "Ridge_tuntutan", "XGB_tuntutan", "Ridge_combined", "SVR_combined"
            ]
            v2_names = [
                "XGB_base", "LGB_base", "EXT_base", "CAT_base", "RDG_base",
                "XGB_SVD768", "LGB_SVD768", "XGB_Optuna", "XGB_FE"
            ]

            X_v4 = np.array([[base_preds.get(name, 18.0) for name in v4_names]])
            X_v2 = np.array([[base_preds.get(name, 18.0) for name in v2_names]])

            pred_v4 = float(self.stacking_models["v4"].predict(X_v4)[0])
            pred_v2 = float(self.stacking_models["v2"].predict(X_v2)[0])
            pred_v6 = float(self.stacking_models["v6"].predict(X_v2)[0]) if "v6" in self.stacking_models else pred_v2

            # Blend weights: 0.48 * v2 + 0.36 * v4 + 0.16 * v6
            final_months = 0.48 * pred_v2 + 0.36 * pred_v4 + 0.16 * pred_v6

        elif self.active_tier == "stacking_v2":
            v2_names = [
                "XGB_base", "LGB_base", "EXT_base", "CAT_base", "RDG_base",
                "XGB_SVD768", "LGB_SVD768", "XGB_Optuna", "XGB_FE"
            ]
            X_v2 = np.array([[base_preds.get(name, 18.0) for name in v2_names]])
            final_months = float(self.stacking_models["v2"].predict(X_v2)[0])

        elif self.active_tier == "single_model":
            final_months = base_preds.get("LGB_base") or base_preds.get("XGB_base") or 18.0

        t_ml_end = time.time()

        # 4. Post-Processing & Clipping
        clamped = float(np.clip(final_months, settings.TARGET_CLIP_MIN, settings.TARGET_CLIP_MAX))
        rounded_months = round(clamped, 1)

        # Confidence Interval basis MAE (6.35 bulan) disesuaikan panjang teks
        mae = settings.MAE_TEST_SET
        cov_factor = 1.8 if words < 60 else (1.25 if words < 200 else 1.0)
        margin = round(mae * cov_factor, 1)
        low = max(0.2, round(rounded_months - margin, 1))
        high = round(rounded_months + margin, 1)

        # Confidence score (0-100)
        conf = 100.0 - min(60.0, (margin / max(6.0, rounded_months)) * 100.0)
        if words < 60:
            conf -= 12
        if crime_score >= 2:
            conf += 6
        confidence = max(35, min(96, int(round(conf))))

        # 5. Atribusi Fitur (Explainability)
        features: List[FeatureAttribution] = []
        base_crime_val = 18.0
        if crime_type:
            features.append(FeatureAttribution(
                name=f"Baseline jenis pidana — {crime_type}",
                delta=round(base_preds.get("LGB_base", 18.0) * 0.4, 1),
                kind="base"
            ))
        if agg:
            features.append(FeatureAttribution(
                name=f"Faktor memberatkan ({len(agg)} indikator)",
                delta=round(min(len(agg) * 1.5, 12.0), 1),
                kind="agg"
            ))
        if mit:
            features.append(FeatureAttribution(
                name=f"Faktor meringankan ({len(mit)} indikator)",
                delta=round(-min(len(mit) * 1.2, 10.0), 1),
                kind="mit"
            ))
        if tuntutan_bulan:
            features.append(FeatureAttribution(
                name=f"Sinyal tuntutan Penuntut Umum ({tuntutan_bulan} bln)",
                delta=round((tuntutan_bulan * 0.75) - rounded_months, 1),
                kind="tuntutan"
            ))
        features.append(FeatureAttribution(
            name=f"Penyesuaian Ensemble Meta-Learner ({self.active_tier})",
            delta=round(rounded_months - (base_preds.get("LGB_base", rounded_months)), 1),
            kind="ensemble"
        ))

        t_total_end = time.time()
        compute_ms = round((t_ml_end - t_ml_start) * 1000, 1)
        latency_ms = round((t_total_end - t0) * 1000, 1)

        warnings = []

        return PredictResponse(
            months=rounded_months,
            low=low,
            high=high,
            margin=margin,
            confidence=confidence,
            crimeType=crime_type,
            crimeScore=crime_score,
            words=words,
            tuntutan=tuntutan_bulan,
            features=features,
            aggravating=agg,
            mitigating=mit,
            highlights=highlights,
            source="model",
            modelVersion=settings.MODEL_VERSION,
            tier=self.active_tier,
            latencyMs=latency_ms,
            computeMs=compute_ms,
            warnings=warnings
        )

# Instance singleton model registry
model_registry = ModelRegistry()
