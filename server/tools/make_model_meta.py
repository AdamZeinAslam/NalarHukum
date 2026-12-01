"""Script Generator model_meta.json dan Ekstraksi parity_sample.csv

Mengekstrak urutan fitur stacking, bobot blend, konfigurasi target,
dan sampel uji parity dari checkpoint zip ke file metadata.
"""

import os
import sys
import json
import zipfile
import csv

ARTIFACTS_DIR = os.environ.get(
    "ARTIFACTS_DIR",
    r"C:\Users\Asus ExpertBook\Downloads\nalarhukum_artifacts\artifacts"
)
CHECKPOINT_ZIP = r"C:\Users\Asus ExpertBook\Downloads\nalarhukum_checkpoint.zip"
OUTPUT_META_PATH = os.path.join(ARTIFACTS_DIR, "model_meta.json")
OUTPUT_PARITY_PATH = os.path.join(ARTIFACTS_DIR, "parity_sample.csv")

# 54 Hand-crafted legal features (dari legal_features_summary.json)
LEGAL_FEATURES = [
    "ct_narkotika", "ct_psikotropika", "ct_pencurian", "ct_penipuan",
    "ct_penggelapan", "ct_penganiayaan", "ct_pembunuhan", "ct_perkosaan",
    "ct_pencabulan", "ct_korupsi", "ct_suap", "ct_gratifikasi",
    "ct_tppu", "ct_tppo", "ct_terorisme", "ct_makar", "ct_judi",
    "ct_kekerasan", "ct_pemerasan", "ct_perusakan", "ct_senjata_api",
    "ct_senjata_tajam", "ct_illegal_logging", "ct_cyber", "ct_hak_cipta",
    "ct_perlindungan_anak", "ct_kekerasan_seksual", "ct_curanmor",
    "ct_illegal_mining", "ct_pinjol", "ct_weapon", "ct_violence",
    "ct_organized", "ct_official", "ct_recidivist", "ct_cooperation",
    "ct_restitution", "ct_remorse", "n_pasal", "n_korban",
    "n_terdakwa_mentah", "n_saksi", "n_bukti", "money_log1p",
    "drug_gram_log1p", "has_money", "has_drug", "char_len_log",
    "word_len_log", "melawan_hukum", "merugikan", "n_crime_types",
    "n_aggravating", "n_mitigating"
]

# 13 Urutan fitur untuk stacking_v4_final
STACKING_V4_FEATURES = [
    "XGB_base", "LGB_base", "EXT_base", "CAT_base", "RDG_base",
    "XGB_SVD768", "LGB_SVD768", "XGB_Optuna", "XGB_FE",
    "Ridge_tuntutan", "XGB_tuntutan", "Ridge_combined", "SVR_combined"
]

# 9 Urutan fitur untuk stacking_v2_final
STACKING_V2_FEATURES = [
    "XGB_base", "LGB_base", "EXT_base", "CAT_base", "RDG_base",
    "XGB_SVD768", "LGB_SVD768", "XGB_Optuna", "XGB_FE"
]

def make_metadata():
    print("=== Membuat model_meta.json ===")
    meta = {
        "model_version": "V11_3way246",
        "library_versions": {
            "scikit_learn": "1.6.1",
            "seed": 2026
        },
        "target": {
            "column": "lama_hukuman_bulan",
            "clip_min": 0.2,
            "clip_max": 240.0,
            "implausible_threshold": 360.0
        },
        "blend_weights": {
            "v2": 0.48,
            "v4": 0.36,
            "v6": 0.16
        },
        "stacking_v4": {
            "n_features": 13,
            "features": STACKING_V4_FEATURES
        },
        "stacking_v2": {
            "n_features": 5,
            "features": STACKING_V2_FEATURES
        },
        "legal_features": {
            "n_features": len(LEGAL_FEATURES),
            "features": LEGAL_FEATURES
        },
        "pipeline": {
            "svd_components": 384,
            "svd2_components": 512,
            "text_column": "riwayat_dakwaan"
        },
        "leakage_warning": {
            "suspect_doc_percentage": 33.64,
            "note": "33.64% dokumen memuat indikator amar (mengadili, dll). Model adalah penelaah dokumen utuh."
        }
    }

    # Tulis ke ARTIFACTS_DIR
    os.makedirs(os.path.dirname(OUTPUT_META_PATH), exist_ok=True)
    with open(OUTPUT_META_PATH, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)
    print(f"  [OK] Tersimpan di: {OUTPUT_META_PATH}")

    # Salin juga ke server/
    server_meta = os.path.join(os.path.dirname(os.path.dirname(__file__)), "model_meta.json")
    with open(server_meta, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)
    print(f"  [OK] Tersimpan di: {server_meta}")

def extract_parity_sample(n_rows=50):
    print("\n=== Mengekstrak Parity Sample dari checkpoint.zip ===")
    if not os.path.exists(CHECKPOINT_ZIP):
        print(f"  [SKIP] {CHECKPOINT_ZIP} tidak ditemukan.")
        return

    try:
        with zipfile.ZipFile(CHECKPOINT_ZIP) as z:
            with z.open("nalarhukum_outputs/test_predictions.csv") as f_in:
                lines = [line.decode("utf-8").strip() for line in f_in.readlines()]
                header = lines[0]
                sample_lines = lines[1:n_rows+1]
                
                # Tulis ke OUTPUT_PARITY_PATH
                with open(OUTPUT_PARITY_PATH, "w", encoding="utf-8") as f_out:
                    f_out.write(header + "\n")
                    for l in sample_lines:
                        f_out.write(l + "\n")
                print(f"  [OK] {len(sample_lines)} baris diekstrak ke: {OUTPUT_PARITY_PATH}")

                # Salin ke server/
                server_parity = os.path.join(os.path.dirname(os.path.dirname(__file__)), "parity_sample.csv")
                with open(server_parity, "w", encoding="utf-8") as f_out:
                    f_out.write(header + "\n")
                    for l in sample_lines:
                        f_out.write(l + "\n")
                print(f"  [OK] Salinan tersimpan di: {server_parity}")
    except Exception as e:
        print(f"  [ERROR] Gagal mengekstrak parity sample: {e}")

if __name__ == "__main__":
    make_metadata()
    extract_parity_sample(50)
