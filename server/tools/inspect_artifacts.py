"""Script Audit dan Inspeksi Artefak Model NalarHukum

Memeriksa struktur, n_features_in_, koefisien, bobot, dan validitas
dari 41 berkas artefak model di folder nalarhukum_artifacts/artifacts.
"""

import os
import sys
import json
import joblib
import numpy as np

ARTIFACTS_DIR = os.environ.get(
    "ARTIFACTS_DIR",
    r"C:\Users\Asus ExpertBook\Downloads\nalarhukum_artifacts\artifacts"
)

def inspect():
    print(f"=== Memeriksa Direktori Artefak: {ARTIFACTS_DIR} ===")
    if not os.path.isdir(ARTIFACTS_DIR):
        print(f"ERROR: Direktori tidak ditemukan: {ARTIFACTS_DIR}")
        sys.exit(1)

    files = sorted(os.listdir(ARTIFACTS_DIR))
    print(f"Total berkas ditemukan: {len(files)}\n")

    summary = {
        "transformers": {},
        "base_models": {},
        "stacking_models": {},
        "blend_config": {},
        "errors": []
    }

    # 1. Inspect Transformers
    transformer_keys = [
        "tfidf_word.joblib", "tfidf_char.joblib",
        "svd.joblib", "svd2_512.joblib",
        "tfidf_tuntutan.joblib", "svd_tuntutan.joblib"
    ]
    print("--- 1. Transformers & Feature Extractors ---")
    for fname in transformer_keys:
        fpath = os.path.join(ARTIFACTS_DIR, fname)
        if not os.path.exists(fpath):
            print(f"  [MISSING] {fname}")
            summary["errors"].append(f"Missing {fname}")
            continue
        try:
            obj = joblib.load(fpath)
            size_mb = os.path.getsize(fpath) / (1024 * 1024)
            info = {
                "type": type(obj).__name__,
                "size_mb": round(size_mb, 2)
            }
            if hasattr(obj, "vocabulary_"):
                info["vocab_size"] = len(obj.vocabulary_)
            if hasattr(obj, "n_components"):
                info["n_components"] = obj.n_components
            if hasattr(obj, "n_features_in_"):
                info["n_features_in_"] = obj.n_features_in_
            print(f"  [OK] {fname:25s} | Type: {info['type']:20s} | Size: {info['size_mb']:6.1f}MB | Info: {info}")
            summary["transformers"][fname] = info
        except Exception as e:
            print(f"  [FAIL] {fname}: {e}")
            summary["errors"].append(f"{fname}: {str(e)}")

    # 2. Inspect Base Models
    base_model_keys = [
        "xgboost_best.joblib", "lightgbm_best.joblib", "catboost_best.joblib",
        "extratrees_best.joblib", "ridge_best.joblib",
        "xgb_feateng_v2.joblib", "xgb_optuna_v2.joblib",
        "xgb_svd768_v2.joblib", "lgb_svd768_v2.joblib",
        "ridge_tuntutan.joblib", "xgb_tuntutan.joblib",
        "ridge_combined_v4.joblib", "svr_combined_v4.joblib"
    ]
    print("\n--- 2. Base Models ---")
    for fname in base_model_keys:
        fpath = os.path.join(ARTIFACTS_DIR, fname)
        if not os.path.exists(fpath):
            print(f"  [MISSING] {fname}")
            summary["errors"].append(f"Missing {fname}")
            continue
        try:
            obj = joblib.load(fpath)
            size_mb = os.path.getsize(fpath) / (1024 * 1024)
            n_feat = getattr(obj, "n_features_in_", None)
            info = {
                "type": type(obj).__name__,
                "size_mb": round(size_mb, 2),
                "n_features_in_": n_feat
            }
            print(f"  [OK] {fname:25s} | Type: {info['type']:22s} | Size: {info['size_mb']:6.1f}MB | n_features_in: {n_feat}")
            summary["base_models"][fname] = info
        except Exception as e:
            print(f"  [FAIL] {fname}: {e}")
            summary["errors"].append(f"{fname}: {str(e)}")

    # 3. Inspect Stacking Models
    stacking_keys = [
        "stacking_v2_final.joblib", "stacking_v4_final.joblib",
        "stacking_v5.joblib", "stacking_v6.joblib"
    ]
    print("\n--- 3. Stacking Models (Meta-Learners) ---")
    for fname in stacking_keys:
        fpath = os.path.join(ARTIFACTS_DIR, fname)
        if not os.path.exists(fpath):
            print(f"  [MISSING] {fname}")
            summary["errors"].append(f"Missing {fname}")
            continue
        try:
            raw_obj = joblib.load(fpath)
            obj = raw_obj.get("meta", raw_obj) if isinstance(raw_obj, dict) else raw_obj
            size_kb = os.path.getsize(fpath) / 1024
            n_feat = getattr(obj, "n_features_in_", None)
            coef = getattr(obj, "coef_", None)
            intercept = getattr(obj, "intercept_", None)
            
            coef_list = [round(float(c), 4) for c in coef] if coef is not None else []
            info = {
                "type": type(obj).__name__,
                "meta_name": raw_obj.get("name") if isinstance(raw_obj, dict) else None,
                "size_kb": round(size_kb, 2),
                "n_features_in_": n_feat,
                "intercept": round(float(intercept), 4) if intercept is not None else None,
                "coef_count": len(coef_list),
                "coefs": coef_list
            }
            print(f"  [OK] {fname:25s} | Type: {info['type']:10s} | n_features: {n_feat} | Intercept: {info['intercept']}")
            print(f"       Koefisien: {coef_list}")
            summary["stacking_models"][fname] = info
        except Exception as e:
            print(f"  [FAIL] {fname}: {e}")
            summary["errors"].append(f"{fname}: {str(e)}")

    # 4. Inspect Blend Config
    blend_path = os.path.join(ARTIFACTS_DIR, "best_blend_config.joblib")
    print("\n--- 4. Best Blend Config ---")
    if os.path.exists(blend_path):
        try:
            blend_obj = joblib.load(blend_path)
            print(f"  [OK] best_blend_config.joblib:")
            print(f"       Konten: {blend_obj}")
            summary["blend_config"] = {
                k: (float(v) if isinstance(v, (np.floating, float)) else v)
                for k, v in blend_obj.items()
            }
        except Exception as e:
            print(f"  [FAIL] best_blend_config.joblib: {e}")
            summary["errors"].append(f"blend_config: {str(e)}")
    else:
        print("  [MISSING] best_blend_config.joblib")

    print("\n=== Ringkasan Hasil ===")
    print(f"Transformers termuat: {len(summary['transformers'])}")
    print(f"Base Models termuat : {len(summary['base_models'])}")
    print(f"Stacking termuat    : {len(summary['stack_models'] if 'stack_models' in summary else summary['stacking_models'])}")
    print(f"Total Errors        : {len(summary['errors'])}")

    # Simpan hasil audit ringkas ke server/tools/audit_result.json
    out_path = os.path.join(os.path.dirname(__file__), "audit_result.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    print(f"\nHasil audit tersimpan di: {out_path}")

if __name__ == "__main__":
    inspect()
