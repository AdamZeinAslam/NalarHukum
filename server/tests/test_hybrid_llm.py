"""Unit test alur Gemini -> Groq -> Rule-Based Fallback & Cache Deterministik."""

import sys
from pathlib import Path

SERVER_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SERVER_DIR))

import llm_predictor
from config import settings
from schemas import PredictRequest


def test_gemini_to_groq_fallback_and_cache(tmp_path, monkeypatch):
    # Gunakan DB cache terisolasi agar tidak mencemari cache produksi
    temp_cache = llm_predictor.DeterministicCache(db_path=tmp_path / "test_cache.sqlite")
    monkeypatch.setattr(llm_predictor, "_CACHE", temp_cache)
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "dummy-gemini-key")
    monkeypatch.setattr(settings, "GROQ_API_KEY", "dummy-groq-key")

    calls = {"gemini": 0, "groq": 0}

    def fake_gemini_fail(_prompt):
        calls["gemini"] += 1
        return None  # Simulasi Gemini limit / gagal

    def fake_groq_ok(_prompt):
        calls["groq"] += 1
        return {
            "crime_type": "Pencurian",
            "pasal_utama": "363",
            "extracted_tuntutan_bulan": 18.0,
            "aggravating_factors": [],
            "mitigating_factors": ["mengakui perbuatannya", "belum pernah dihukum"],
            "base_estimate_months": 13.0,
            "confidence": 88,
            "reasoning": "Pencurian motor Ps 363 KUHP dengan tuntutan 18 bulan.",
            "highlights": ["mengambil 1 unit sepeda motor"],
            "_model_name": "llama-3.3-70b-versatile",
        }

    monkeypatch.setattr(llm_predictor, "_call_gemini", fake_gemini_fail)
    monkeypatch.setattr(llm_predictor, "_call_groq", fake_groq_ok)

    req = PredictRequest(
        text="Terdakwa mencuri sepeda motor Pasal 363 KUHP dan mengakui perbuatannya serta belum pernah dihukum.",
        tuntutan_bulan=18.0,
    )
    res1 = llm_predictor.predict_hybrid(req)
    assert res1.providerUsed == "groq"
    assert res1.tier == "llm_hybrid"
    assert res1.statutoryBounds["pasal"] == "363"
    assert res1.statutoryBounds["maxMonths"] == 84.0
    assert calls["gemini"] == 1
    assert calls["groq"] == 1

    # Panggilan kedua harus kena cache (tanpa panggil API lagi) dan persis sama
    res2 = llm_predictor.predict_hybrid(req)
    assert res2.months == res1.months
    assert res2.providerUsed == "groq"
    assert calls["gemini"] == 1
    assert calls["groq"] == 1


def test_rule_fallback_respects_statutory_bounds(tmp_path, monkeypatch):
    temp_cache = llm_predictor.DeterministicCache(db_path=tmp_path / "test_cache2.sqlite")
    monkeypatch.setattr(llm_predictor, "_CACHE", temp_cache)
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    monkeypatch.setattr(settings, "GROQ_API_KEY", "")

    # Kasus Tipikor Pasal 2 (min 48 bulan) -> tidak boleh turun di bawah 48 bulan
    req = PredictRequest(
        text="Terdakwa korupsi merugikan keuangan negara Rp2.000.000.000 melanggar Pasal 2 ayat (1) UU Tipikor. Terdakwa sopan dan menyesal.",
        tuntutan_bulan=54.0,
    )
    res = llm_predictor.predict_hybrid(req)
    assert res.providerUsed == "rule_fallback"
    assert res.tier == "rule_hybrid_fallback"
    assert res.months >= 48.0
    assert res.statutoryBounds["minMonths"] == 48.0


def test_indonesian_legal_logic_modifiers(tmp_path, monkeypatch):
    import pasal_rules
    temp_cache = llm_predictor.DeterministicCache(db_path=tmp_path / "test_cache3.sqlite")
    monkeypatch.setattr(llm_predictor, "_CACHE", temp_cache)
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    monkeypatch.setattr(settings, "GROQ_API_KEY", "")

    # 1. Pasal 351(1) KUHP -> maksimal 32 bulan (2 tahun 8 bulan)
    c_351 = pasal_rules.extract_pasal_corridor("Terdakwa melakukan penganiayaan ringan Pasal 351 ayat (1) KUHP.")
    assert c_351["maxMonths"] == 32.0

    # 2. Pasal 114(2) Narkotika (>5 gram) -> minimal 72 bulan (6 tahun)
    c_114_2 = pasal_rules.extract_pasal_corridor("Terdakwa mengedarkan sabu seberat 12 gram melanggar Pasal 114 ayat (2) UU Narkotika.")
    assert c_114_2["minMonths"] == 72.0

    # 3. UU SPPA 11/2012 (Terdakwa Anak) -> batas maks 1/2 & minimum khusus dikecualikan
    c_anak = pasal_rules.extract_pasal_corridor(
        "Terdakwa anak berhadapan dengan hukum sesuai UU SPPA No. 11 Tahun 2012 didakwa Pasal 112 ayat (1) UU Narkotika."
    )
    assert c_anak["isMinimumKhusus"] is False
    assert c_anak["maxMonths"] == 72.0  # 1/2 dari 144 bulan

    # 4. Normalisasi confidence 0-1 dari LLM (misal Groq 0.88 -> 88)
    monkeypatch.setattr(settings, "GROQ_API_KEY", "dummy-groq")
    monkeypatch.setattr(llm_predictor, "_call_groq", lambda _p: {
        "crime_type": "Penganiayaan",
        "pasal_utama": "351",
        "aggravating_factors": [],
        "mitigating_factors": ["meminta maaf"],
        "base_estimate_months": 10.0,
        "confidence": 0.88,
        "reasoning": "Penganiayaan Pasal 351(1) KUHP.",
        "_model_name": "openai/gpt-oss-120b",
    })
    res = llm_predictor.predict_hybrid(PredictRequest(text="Penganiayaan Pasal 351 ayat (1) KUHP, terdakwa meminta maaf."))
    assert res.confidence == 88
    assert "openai/gpt-oss-120b" in res.modelVersion
