"""Unit test untuk endpoint /health dan /metrics NalarHukum ML Server.
"""

import sys
from pathlib import Path
SERVER_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SERVER_DIR))

from fastapi.testclient import TestClient
from main import app

def test_health_endpoint():
    with TestClient(app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert data["tier"] in ("full_stacking", "llm_hybrid", "rule_hybrid_fallback")
        assert data["model_version"] in ("V11_3way246", "NH-v2-Hybrid")
        assert data["artifacts"]["total_found"] + data["artifacts"]["total_missing"] >= 20
        assert len(data["warnings"]) > 0

def test_metrics_endpoint():
    with TestClient(app) as client:
        response = client.get("/metrics")
        assert response.status_code == 200
        data = response.json()
        assert data["best_model"] == "V11_3way246"
        assert data["test_metrics"]["mae_bulan"] == 6.346
        assert data["test_metrics"]["r2"] == 0.899
        assert len(data["comparison_table"]) >= 3
        assert data["leakage_audit"]["suspect_documents_pct"] == 33.64
