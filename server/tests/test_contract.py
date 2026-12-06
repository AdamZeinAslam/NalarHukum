"""Contract & Edge Case testing untuk endpoint /predict.
"""

import sys
from pathlib import Path
SERVER_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SERVER_DIR))

from fastapi.testclient import TestClient
from main import app

def test_predict_contract_full():
    with TestClient(app) as client:
        payload = {
            "text": "Terdakwa mencuri sebuah telepon genggam di dalam rumah korban pada malam hari.",
            "tuntutan_bulan": 12.0
        }
        res = client.post("/predict", json=payload)
        assert res.status_code == 200
        d = res.json()
        
        # Validasi struktur field sesuai kontrak
        expected_fields = [
            "months", "low", "high", "margin", "confidence", "crimeType",
            "crimeScore", "words", "tuntutan", "features", "aggravating",
            "mitigating", "highlights", "source", "modelVersion", "tier",
            "latencyMs", "computeMs", "warnings"
        ]
        for f in expected_fields:
            assert f in d, f"Field {f} tidak ditemukan pada respons predict!"
            
        assert d["source"] == "model"
        assert d["tier"] in ("full_stacking", "llm_hybrid", "rule_hybrid_fallback")
        assert d["months"] > 0
        assert d["low"] <= d["months"] <= d["high"]
        assert 0 <= d["confidence"] <= 100

def test_predict_empty_text():
    with TestClient(app) as client:
        res = client.post("/predict", json={"text": "   "})
        assert res.status_code == 400

def test_predict_xml_document():
    with TestClient(app) as client:
        xml_text = (
            "<kepala_putusan>PUTUSAN Nomor 123/Pid.B/2021/PN.Jkt</kepala_putusan>"
            "<riwayat_dakwaan>Bahwa Terdakwa tanpa hak telah menyalahgunakan narkotika golongan I "
            "jenis sabu-sabu seberat 0.5 gram sebagaimana diatur dalam Pasal 112 ayat (1) UU Narkotika.</riwayat_dakwaan>"
            "<riwayat_tuntutan>Menuntut pidana penjara selama 5 tahun.</riwayat_tuntutan>"
        )
        res = client.post("/predict", json={"text": xml_text})
        assert res.status_code == 200
        d = res.json()
        assert d["crimeType"] == "Narkotika"
        assert d["tuntutan"] == 60.0  # 5 tahun = 60 bulan
        assert d["months"] > 0
