"""Unit & Contract Test Cepat untuk Backend Server NalarHukum.
"""

import sys
import os
from pathlib import Path

# Tambahkan direktori server ke sys.path
SERVER_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SERVER_DIR))

from fastapi.testclient import TestClient
from main import app

def test_all():
    print("=== Menjalankan Verifikasi Backend Server ===")
    with TestClient(app) as client:
        # 1. Root
        r = client.get("/")
        assert r.status_code == 200
        d = r.json()
        print("  [PASS] GET / -> Tier Aktif:", d["active_tier"])
        assert d["active_tier"] in ("full_stacking", "llm_hybrid", "rule_hybrid_fallback")

        # 2. Health
        r = client.get("/health")
        assert r.status_code == 200
        d = r.json()
        print("  [PASS] GET /health -> Status:", d["status"], "| Tier:", d["tier"], "| Found:", d["artifacts"]["total_found"])
        assert d["status"] == "ok"
        assert d["tier"] in ("full_stacking", "llm_hybrid", "rule_hybrid_fallback")

        # 3. Metrics
        r = client.get("/metrics")
        assert r.status_code == 200
        d = r.json()
        print("  [PASS] GET /metrics -> MAE:", d["test_metrics"]["mae_bulan"], "| R2:", d["test_metrics"]["r2"])
        assert d["best_model"] == "V11_3way246"

        # 4. Predict Sample
        sample_text = (
            "Menimbang, bahwa Terdakwa diajukan ke persidangan karena telah mengambil "
            "1 (satu) unit sepeda motor milik saksi korban tanpa izin dengan merusak kunci kontak. "
            "Perbuatan Terdakwa diatur dan diancam pidana dalam Pasal 363 ayat (1) ke-5 KUHP. "
            "Terdakwa mengakui perbuatannya secara terus terang dan belum pernah dihukum."
        )
        payload = {
            "text": sample_text,
            "tuntutan_bulan": 18.0
        }
        r = client.post("/predict", json=payload)
        assert r.status_code == 200
        d = r.json()
        print("  [PASS] POST /predict -> Prediksi:", d["months"], "bulan (Rentang:", d["low"], "-", d["high"], ")")
        print("         Jenis Pidana:", d["crimeType"], "| Sumber:", d["source"], "| Tier:", d["tier"])
        print("         Compute:", d["computeMs"], "ms | Latency:", d["latencyMs"], "ms")
        assert d["months"] > 0
        assert d["source"] == "model"
        assert d["tier"] in ("full_stacking", "llm_hybrid", "rule_hybrid_fallback")

if __name__ == "__main__":
    test_all()
    print("=== Seluruh Pengujian Lulus! ===")
