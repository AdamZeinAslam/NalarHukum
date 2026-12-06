"""Mesin Inferensi Hybrid NalarHukum v2 (Gemini Free -> Groq Free -> Rule-Based Lokal).
Menghasilkan prediksi lama hukuman pidana Indonesia tanpa melatih ulang model ML:
1. Ekstraksi entitas hukum (Pasal, Tuntutan JPU, gram narkotika, kerugian Rp, pemberat/peringan).
2. Inferensi Structured JSON via Google Gemini API (temperature=0).
3. Auto-fallback ke Groq API (Llama-3.3-70B) jika Gemini gagal / rate-limit / belum dikonfigurasi.
4. Auto-fallback ke Rule-Based Terkalibrasi jika kedua API offline.
5. Cache deterministik (SQLite + Memory) & Guardrail Koridor UU.
"""

import os
import re
import json
import time
import hashlib
import sqlite3
import logging
import threading
from collections import OrderedDict
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple

import httpx

from config import settings
from schemas import PredictRequest, PredictResponse, FeatureAttribution
import preprocess
import pasal_rules

logger = logging.getLogger("nalarhukum.llm_predictor")

CACHE_DIR = Path(__file__).resolve().parent / ".cache"
CACHE_DB_PATH = CACHE_DIR / "llm_cache.sqlite"

SYSTEM_PROMPT = """Anda adalah Analis Sentensing Hukum Pidana Indonesia (NalarHukum v2) yang menguasai KUHP, KUHAP, UU Narkotika, UU Tipikor, UU ITE, UU PKDRT, UU Perlindungan Anak, dan UU SPPA, serta praktik pemidanaan (strafmaat) Pengadilan Negeri hingga Mahkamah Agung RI.

PRINSIP & LOGIKA HUKUM PIDANA INDONESIA (WAJIB DIPATUHI):
1. Asas Legalitas & Koridor Ancaman UU:
   - KUHP: Ps 362 Pencurian (maks 60 bln), Ps 363 Curat (maks 84 bln; kasus motor/barang umum 8-24 bln), Ps 365 Curas (6-144 bln), Ps 351(1) Penganiayaan biasa (maks 32 bln / 2 thn 8 bln), Ps 351(2) luka berat (maks 60 bln), Ps 351(3) mati (maks 84 bln), Ps 378 Penipuan & Ps 372 Penggelapan (maks 48 bln), Ps 374 Penggelapan jabatan (maks 60 bln), Ps 263 Pemalsuan surat (maks 72 bln), Ps 338 Pembunuhan (12-180 bln), Ps 340 Pembunuhan berencana (144-240 bln), Ps 170 Pengeroyokan (maks 66-144 bln).
   - UU Narkotika 35/2009: Ps 114(1) min 60 bln; Ps 114(2) >5gr min 72 bln; Ps 112(1) min 48 bln; Ps 112(2) >5gr min 60 bln; Ps 111(1) min 48 bln; Ps 127 (pemakai/pecandu, rujukan SEMA 4/2010 & SEMA 3/2015) umumnya 3-12 bln atau rehabilitasi.
   - UU Tipikor 31/1999 jo 20/2001: Ps 2(1) min 48 bln (kerugian negara); Ps 3 min 12 bln (penyalahgunaan wewenang); Ps 5/11 min 12 bln maks 60 bln.
2. Modifikasi Pemidanaan Berdasarkan Kualifikasi Hukum:
   - Percobaan (Ps 53 KUHP) atau Pembantuan (Ps 56 KUHP): ancaman maks dikurangi 1/3.
   - Residivis / Pengulangan (Ps 486-488 KUHP): pidana dapat diperberat +1/3 dan mendekati/melampaui tuntutan JPU.
   - Gabungan Tindak Pidana / Concursus (Ps 63-66 KUHP): ancaman terberat ditambah hingga 1/3 (absorpsi dipertajam).
   - Terdakwa Anak (UU SPPA No. 11/2012 Ps 79-81): pidana penjara maks 1/2 dari orang dewasa dan minimum khusus TIDAK berlaku.
3. Jangkar Tuntutan JPU & Hal Memberatkan/Meringankan (Ps 197(1)(f) KUHAP):
   - Jika terdapat Tuntutan JPU (tuntutan_bulan), vonis hakim di Indonesia lazimnya 68%-85% tuntutan JPU bila ada faktor meringankan standar (mengakui terus terang, sopan, menyesal, belum pernah dihukum, tulang punggung, perdamaian/restitusi).
   - Jika faktor memberatkan dominan (residivis, berbelit-belit, kerugian besar/korban jiwa, meresahkan masyarakat), vonis berkisar 85%-100% tuntutan JPU.
4. Batasan Output:
   - Jangan pernah memprediksi <= 0. Minimal 0.2 bulan, maksimal 240 bulan.
   - confidence HARUS bilangan bulat antara 40 dan 95 (bukan desimal 0-1).
   - reasoning harus 2-3 kalimat Bahasa Indonesia yang jelas, ramah dibaca, menjelaskan dasar pasal, kaitan barang bukti/tuntutan, dan hal memberatkan/meringankan.
   - Kembalikan HANYA JSON valid sesuai skema tanpa teks tambahan."""

GEMINI_RESPONSE_SCHEMA = {
    "type": "OBJECT",
    "properties": {
        "crime_type": {"type": "STRING"},
        "pasal_utama": {"type": "STRING"},
        "extracted_tuntutan_bulan": {"type": "NUMBER", "nullable": True},
        "drug_grams": {"type": "NUMBER", "nullable": True},
        "money_rp": {"type": "NUMBER", "nullable": True},
        "aggravating_factors": {"type": "ARRAY", "items": {"type": "STRING"}},
        "mitigating_factors": {"type": "ARRAY", "items": {"type": "STRING"}},
        "base_estimate_months": {"type": "NUMBER"},
        "confidence": {"type": "INTEGER"},
        "reasoning": {"type": "STRING"},
        "highlights": {"type": "ARRAY", "items": {"type": "STRING"}},
    },
    "required": [
        "crime_type",
        "aggravating_factors",
        "mitigating_factors",
        "base_estimate_months",
        "confidence",
        "reasoning",
    ],
}


class DeterministicCache:
    """Cache disk (SQLite) + memori agar hasil LLM deterministik dan hemat kuota."""

    def __init__(self, db_path: Path = CACHE_DB_PATH, max_mem: int = 512):
        self.db_path = db_path
        self.max_mem = max_mem
        self._mem: OrderedDict[str, Dict[str, Any]] = OrderedDict()
        self._lock = threading.Lock()
        self._init_db()

    def _init_db(self) -> None:
        try:
            self.db_path.parent.mkdir(parents=True, exist_ok=True)
            with sqlite3.connect(str(self.db_path), timeout=5.0) as conn:
                conn.execute(
                    """
                    CREATE TABLE IF NOT EXISTS llm_predictions (
                        cache_key TEXT PRIMARY KEY,
                        provider TEXT NOT NULL,
                        payload_json TEXT NOT NULL,
                        created_at REAL NOT NULL
                    )
                    """
                )
                conn.commit()
        except Exception as e:
            logger.warning(f"Gagal inisialisasi SQLite cache: {e}")

    @staticmethod
    def make_key(text: str, tuntutan_bulan: Optional[float], provider_scope: str) -> str:
        norm_text = re.sub(r"\s+", " ", (text or "").strip().lower())
        tun_str = f"{float(tuntutan_bulan):.2f}" if tuntutan_bulan is not None else "none"
        raw = f"{provider_scope}|{tun_str}|{norm_text}"
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    def get(self, key: str) -> Optional[Tuple[str, Dict[str, Any]]]:
        with self._lock:
            if key in self._mem:
                self._mem.move_to_end(key)
                item = self._mem[key]
                return item["provider"], item["payload"]
            try:
                with sqlite3.connect(str(self.db_path), timeout=5.0) as conn:
                    row = conn.execute(
                        "SELECT provider, payload_json FROM llm_predictions WHERE cache_key = ?",
                        (key,),
                    ).fetchone()
                    if row:
                        payload = json.loads(row[1])
                        self._mem[key] = {"provider": row[0], "payload": payload}
                        if len(self._mem) > self.max_mem:
                            self._mem.popitem(last=False)
                        return row[0], payload
            except Exception as e:
                logger.debug(f"Cache read error: {e}")
        return None

    def set(self, key: str, provider: str, payload: Dict[str, Any]) -> None:
        with self._lock:
            self._mem[key] = {"provider": provider, "payload": payload}
            if len(self._mem) > self.max_mem:
                self._mem.popitem(last=False)
            try:
                with sqlite3.connect(str(self.db_path), timeout=5.0) as conn:
                    conn.execute(
                        """
                        INSERT OR REPLACE INTO llm_predictions (cache_key, provider, payload_json, created_at)
                        VALUES (?, ?, ?, ?)
                        """,
                        (key, provider, json.dumps(payload, ensure_ascii=False), time.time()),
                    )
                    conn.commit()
            except Exception as e:
                logger.debug(f"Cache write error: {e}")


_CACHE = DeterministicCache()

# Kata kunci agar potongan dokumen panjang tetap memuat informasi inti
_RELEVANT_SENT_RE = re.compile(
    r"(pasal\s+\d+|menuntut|tuntutan|pidana\s+penjara|memberatkan|meringankan|"
    r"residivis|mengakui|menyesal|sopan|kooperatif|kerugian|rp\.?\s*\d|"
    r"\d+\s*(?:gram|kg|kilogram|tahun|bulan))",
    re.IGNORECASE,
)


def _compact_case_text(text: str, max_chars: int = 7500) -> str:
    """Ringkas naskah panjang tanpa kehilangan dakwaan, barang bukti, dan hal memberatkan/meringankan."""
    clean = preprocess.clean_text(text)
    if len(clean) <= max_chars:
        return clean

    head = clean[:3000]
    tail = clean[-1800:]
    middle = clean[3000:-1800]
    relevant_parts: List[str] = []
    budget = max_chars - len(head) - len(tail) - 100
    for sent in re.split(r"(?<=[.;])\s+", middle):
        if _RELEVANT_SENT_RE.search(sent):
            if budget - len(sent) <= 0:
                break
            relevant_parts.append(sent)
            budget -= len(sent) + 2

    mid_str = " ".join(relevant_parts)
    if mid_str:
        return f"{head}\n...\n{mid_str}\n...\n{tail}"
    return f"{head}\n...\n{tail}"


def _build_user_prompt(
    case_text: str,
    tuntutan_bulan: Optional[float],
    corridor: Dict[str, Any],
    drug_grams: float,
    money_rp: float,
) -> str:
    compact = _compact_case_text(case_text)
    tun_info = f"{tuntutan_bulan} bulan" if tuntutan_bulan is not None else "Tidak disebutkan eksplisit (ekstrak dari teks jika ada, atau estimasi dari dakwaan)"
    pasal_info = corridor.get("uuLabel") or "Belum teridentifikasi"
    return (
        f"ANALISIS KASUS PIDANA BERIKUT DAN KELUARKAN JSON:\n\n"
        f"[METADATA PRA-EKSTRAKSI]\n"
        f"- Tuntutan JPU: {tun_info}\n"
        f"- Koridor Pasal Terdeteksi: {pasal_info} (min={corridor['minMonths']} bln, max={corridor['maxMonths']} bln)\n"
        f"- Berat Narkotika Terdeteksi: {drug_grams} gram\n"
        f"- Nilai Nominal/Kerugian Terdeteksi: Rp {money_rp:,.0f}\n\n"
        f"[NASKAH KASUS]\n{compact}\n\n"
        f"Keluarkan JSON dengan field: crime_type, pasal_utama, extracted_tuntutan_bulan, "
        f"drug_grams, money_rp, aggravating_factors, mitigating_factors, "
        f"base_estimate_months (angka float bulan), confidence (40-95), reasoning (1-2 kalimat ringkas), highlights."
    )


def _extract_json_object(raw_text: str) -> Dict[str, Any]:
    """Parse JSON dari respons LLM dengan toleransi markdown code fence."""
    s = (raw_text or "").strip()
    if s.startswith("```"):
        s = re.sub(r"^```(?:json)?\s*", "", s)
        s = re.sub(r"\s*```$", "", s).strip()
    try:
        return json.loads(s)
    except json.JSONDecodeError:
        m = re.search(r"\{[\s\S]*\}", s)
        if m:
            return json.loads(m.group(0))
        raise


def _call_gemini(user_prompt: str) -> Optional[Dict[str, Any]]:
    """Panggil Google Gemini API secara sinkron dengan fallback model aktif."""
    api_key = (settings.GEMINI_API_KEY or "").strip()
    if not api_key:
        return None

    models_to_try = [settings.GEMINI_MODEL]
    fb_model = getattr(settings, "GEMINI_FALLBACK_MODEL", "gemini-3.5-flash-lite")
    if fb_model and fb_model not in models_to_try:
        models_to_try.append(fb_model)

    payload = {
        "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        "generationConfig": {
            "temperature": 0.0,
            "maxOutputTokens": 2048,
            "responseMimeType": "application/json",
            "responseSchema": GEMINI_RESPONSE_SCHEMA,
        },
    }

    with httpx.Client(timeout=settings.LLM_TIMEOUT_SEC) as client:
        for model_name in models_to_try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
            try:
                resp = client.post(url, params={"key": api_key}, json=payload)
                if resp.status_code == 200:
                    data = resp.json()
                    cands = data.get("candidates") or []
                    if not cands:
                        continue
                    parts = (cands[0].get("content") or {}).get("parts") or []
                    text_out = "".join(p.get("text", "") for p in parts)
                    parsed = _extract_json_object(text_out)
                    parsed["_model_name"] = model_name
                    return parsed
                elif resp.status_code in (400, 404, 429, 503):
                    logger.warning(f"Gemini model {model_name} HTTP {resp.status_code}: {resp.text[:160]}; mencoba model fallback.")
                    continue
                else:
                    logger.warning(f"Gemini HTTP {resp.status_code}: {resp.text[:200]}")
                    return None
            except Exception as e:
                logger.warning(f"Gemini request error ({model_name}): {e}")
                continue
    return None


def _call_groq(user_prompt: str) -> Optional[Dict[str, Any]]:
    """Panggil Groq API (OpenAI-compatible) sebagai auto-fallback dengan model aktif."""
    api_key = (settings.GROQ_API_KEY or "").strip()
    if not api_key:
        return None

    models_to_try = [settings.GROQ_MODEL]
    fb_model = getattr(settings, "GROQ_FALLBACK_MODEL", "openai/gpt-oss-20b")
    if fb_model and fb_model not in models_to_try:
        models_to_try.append(fb_model)

    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    with httpx.Client(timeout=settings.LLM_TIMEOUT_SEC) as client:
        for model_name in models_to_try:
            payload = {
                "model": model_name,
                "temperature": 0.0,
                "max_tokens": 2048,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt},
                ],
            }
            try:
                resp = client.post(url, headers=headers, json=payload)
                if resp.status_code == 200:
                    data = resp.json()
                    choices = data.get("choices") or []
                    if choices:
                        content = (choices[0].get("message") or {}).get("content", "")
                        parsed = _extract_json_object(content)
                        parsed["_model_name"] = model_name
                        return parsed
                elif resp.status_code in (400, 404, 429, 503):
                    logger.warning(f"Groq model {model_name} HTTP {resp.status_code}: {resp.text[:160]}; mencoba model fallback.")
                    continue
                else:
                    logger.warning(f"Groq HTTP {resp.status_code}: {resp.text[:200]}")
                    return None
            except Exception as e:
                logger.warning(f"Groq request error ({model_name}): {e}")
                continue
    return None


def _merge_unique_factors(regex_factors: List[str], llm_factors: List[str], limit: int = 8) -> List[str]:
    """Gabungkan faktor dari regex dan LLM tanpa duplikasi makna."""
    merged: List[str] = []
    seen_low: List[str] = []
    for item in list(regex_factors) + list(llm_factors or []):
        clean = str(item or "").strip()
        if not clean:
            continue
        low = clean.lower()
        if any((low in existing or existing in low) for existing in seen_low):
            continue
        seen_low.append(low)
        merged.append(clean)
        if len(merged) >= limit:
            break
    return merged


def _normalize_crime_type(llm_crime: Optional[str], regex_crime: Optional[str], corridor: Dict[str, Any]) -> Optional[str]:
    """Prioritaskan label standar NalarHukum agar cocok dengan UI dan benchmark."""
    if corridor.get("crimeLabel"):
        return corridor["crimeLabel"]
    if regex_crime:
        return regex_crime
    return llm_crime


def predict_hybrid(req: PredictRequest) -> PredictResponse:
    """
    Pipeline utama Hybrid AI:
    Gemini Free -> Groq Free -> Calibrated Rule-Based Fallback.
    Dilengkapi cache deterministik dan guardrail koridor UU.
    """
    t0 = time.time()

    # 1. Ekstraksi teks utama & faktor lokal
    dakwaan_text, xml_tuntutan = preprocess.extract_primary_text(req.text)
    fakta_xml = preprocess.extract_xml_section(req.text, "fakta") or ""
    pertimbangan_xml = preprocess.extract_xml_section(req.text, "pertimbangan_hukum") or ""
    combined_for_extract = " ".join(filter(None, [dakwaan_text, fakta_xml, pertimbangan_xml])) or req.text

    tuntutan_text = req.tuntutan_text or xml_tuntutan
    tuntutan_bulan = req.tuntutan_bulan
    if tuntutan_bulan is None and tuntutan_text:
        tuntutan_bulan = preprocess.extract_duration_months(tuntutan_text)
    if tuntutan_bulan is None:
        tuntutan_bulan = preprocess.extract_duration_months(combined_for_extract)

    words = len(preprocess.clean_text(dakwaan_text).split())
    regex_crime, crime_score = preprocess.detect_crime_type(combined_for_extract)
    regex_agg = preprocess.find_keywords(combined_for_extract, preprocess.AGGRAVATING)
    regex_mit = preprocess.find_keywords(combined_for_extract, preprocess.MITIGATING)
    drug_grams = pasal_rules.extract_drug_grams(combined_for_extract)
    money_rp = pasal_rules.extract_money_rp(combined_for_extract)
    corridor = pasal_rules.extract_pasal_corridor(combined_for_extract)

    # 2. Cek Cache LLM / Panggil Gemini -> Groq
    t_infer_start = time.time()
    llm_payload: Optional[Dict[str, Any]] = None
    provider_used = "rule_fallback"

    has_gemini = bool((settings.GEMINI_API_KEY or "").strip())
    has_groq = bool((settings.GROQ_API_KEY or "").strip())
    use_llm = has_gemini or has_groq

    if use_llm:
        cache_scope = f"v2.2|g:{int(has_gemini)}:{settings.GEMINI_MODEL}|q:{int(has_groq)}:{settings.GROQ_MODEL}"
        cache_key = _CACHE.make_key(combined_for_extract, tuntutan_bulan, cache_scope)
        cached = _CACHE.get(cache_key)
        if cached is not None:
            provider_used, llm_payload = cached
        else:
            user_prompt = _build_user_prompt(
                case_text=combined_for_extract,
                tuntutan_bulan=tuntutan_bulan,
                corridor=corridor,
                drug_grams=drug_grams,
                money_rp=money_rp,
            )
            if has_gemini:
                llm_payload = _call_gemini(user_prompt)
                if llm_payload is not None:
                    provider_used = "gemini"
            if llm_payload is None and has_groq:
                llm_payload = _call_groq(user_prompt)
                if llm_payload is not None:
                    provider_used = "groq"
            if llm_payload is not None:
                _CACHE.set(cache_key, provider_used, llm_payload)

    # 3. Gabungkan sinyal LLM + Aturan Hukum + Guardrail Monotonik
    llm_months: Optional[float] = None
    llm_agg: List[str] = []
    llm_mit: List[str] = []
    llm_highlights: List[str] = []
    reasoning: Optional[str] = None
    llm_conf: Optional[int] = None

    if llm_payload is not None:
        try:
            raw_m = llm_payload.get("base_estimate_months")
            if raw_m is not None:
                llm_months = float(raw_m)
        except (TypeError, ValueError):
            llm_months = None

        if tuntutan_bulan is None and llm_payload.get("extracted_tuntutan_bulan"):
            try:
                ext_t = float(llm_payload["extracted_tuntutan_bulan"])
                if 0.2 <= ext_t <= 240.0:
                    tuntutan_bulan = ext_t
            except (TypeError, ValueError):
                pass

        if corridor.get("pasal") is None and llm_payload.get("pasal_utama"):
            corridor = pasal_rules.extract_pasal_corridor(
                combined_for_extract, hint_pasal=str(llm_payload.get("pasal_utama"))
            )

        if drug_grams == 0.0 and llm_payload.get("drug_grams"):
            try:
                drug_grams = max(0.0, float(llm_payload["drug_grams"]))
            except (TypeError, ValueError):
                pass
        if money_rp == 0.0 and llm_payload.get("money_rp"):
            try:
                money_rp = max(0.0, float(llm_payload["money_rp"]))
            except (TypeError, ValueError):
                pass

        llm_agg = [str(x) for x in (llm_payload.get("aggravating_factors") or [])]
        llm_mit = [str(x) for x in (llm_payload.get("mitigating_factors") or [])]
        llm_highlights = [str(x) for x in (llm_payload.get("highlights") or []) if str(x).strip()]
        reasoning = llm_payload.get("reasoning")
        if llm_payload.get("confidence") is not None:
            try:
                raw_conf = float(llm_payload["confidence"])
                if 0.0 < raw_conf <= 1.0:
                    raw_conf *= 100.0
                llm_conf = int(round(raw_conf))
            except (TypeError, ValueError):
                llm_conf = None

    crime_type = _normalize_crime_type(
        llm_payload.get("crime_type") if llm_payload else None,
        regex_crime,
        corridor,
    )
    if crime_type and crime_score == 0:
        crime_score = 1

    merged_agg = _merge_unique_factors(regex_agg, llm_agg)
    merged_mit = _merge_unique_factors(regex_mit, llm_mit)

    final_months, rule_base, cal_note = pasal_rules.calibrate_and_guardrail(
        llm_months=llm_months,
        corridor=corridor,
        tuntutan_bulan=tuntutan_bulan,
        drug_grams=drug_grams,
        money_rp=money_rp,
        n_agg=len(merged_agg),
        n_mit=len(merged_mit),
        crime_type=crime_type,
    )
    t_infer_end = time.time()

    # 4. Interval Kepercayaan & Skor Keyakinan
    base_margin = 4.5 if provider_used in ("gemini", "groq") else 6.0
    if tuntutan_bulan is None:
        base_margin *= 1.45
    if final_months >= 60.0:
        base_margin = max(base_margin, round(final_months * 0.14, 1))
    margin = round(max(2.0, min(36.0, base_margin)), 1)
    low = round(max(pasal_rules.Y_MIN, final_months - margin), 1)
    high = round(min(pasal_rules.Y_MAX, final_months + margin), 1)

    if llm_conf is not None:
        conf = llm_conf
    else:
        conf = 84 if tuntutan_bulan is not None else 68
        if corridor.get("pasal"):
            conf += 4
        if words < 40:
            conf -= 8
    confidence = max(40, min(95, int(conf)))

    # 5. Atribusi Fitur (Explainability)
    features: List[FeatureAttribution] = [
        FeatureAttribution(
            name=f"Baseline Koridor Hukum ({corridor.get('pasal') or crime_type or 'Umum'})",
            delta=round(corridor["defaultBase"], 1),
            kind="base",
        )
    ]
    if tuntutan_bulan is not None:
        features.append(
            FeatureAttribution(
                name=f"Jangkar Tuntutan JPU ({tuntutan_bulan:.1f} bln)",
                delta=round((tuntutan_bulan * corridor["typicalRatio"]) - corridor["defaultBase"], 1),
                kind="tuntutan",
            )
        )
    if merged_agg:
        features.append(
            FeatureAttribution(
                name=f"Faktor memberatkan ({len(merged_agg)} indikator)",
                delta=round(min(18.0, len(merged_agg) * 1.5), 1),
                kind="agg",
            )
        )
    if merged_mit:
        features.append(
            FeatureAttribution(
                name=f"Faktor meringankan ({len(merged_mit)} indikator)",
                delta=round(-min(14.0, len(merged_mit) * 1.2), 1),
                kind="mit",
            )
        )
    if llm_months is not None:
        features.append(
            FeatureAttribution(
                name=f"Penyesuaian AI ({provider_used.upper()} + Guardrail)",
                delta=round(final_months - rule_base, 1),
                kind="ensemble",
            )
        )

    highlights = llm_highlights or preprocess.extract_highlights(
        combined_for_extract,
        ([crime_type] if crime_type else []) + merged_agg[:3] + merged_mit[:3],
    )

    if not reasoning:
        reasoning = (
            f"Estimasi {final_months:.1f} bulan berdasarkan "
            f"{corridor.get('uuLabel') or ('tindak pidana ' + (crime_type or 'umum'))}"
            + (f" dan tuntutan JPU {tuntutan_bulan:.1f} bulan" if tuntutan_bulan else "")
            + f" ({len(merged_agg)} faktor memberatkan, {len(merged_mit)} meringankan)."
        )

    warnings: List[str] = []
    if provider_used == "rule_fallback":
        warnings.append(
            "API LLM (Gemini/Groq) belum aktif atau sedang offline; prediksi dihitung dengan mesin kalibrasi hukum lokal."
        )

    t_end = time.time()
    latency_ms = round((t_end - t0) * 1000, 1)
    compute_ms = round((t_infer_end - t_infer_start) * 1000, 1)

    model_label_map = {
        "gemini": f"Gemini ({(llm_payload or {}).get('_model_name', settings.GEMINI_MODEL)}) + Guardrail Hukum",
        "groq": f"Groq ({(llm_payload or {}).get('_model_name', settings.GROQ_MODEL)}) + Guardrail Hukum",
        "rule_fallback": "Mesin Aturan & Kalibrasi Hukum Lokal",
    }

    return PredictResponse(
        months=final_months,
        low=low,
        high=high,
        margin=margin,
        confidence=confidence,
        crimeType=crime_type,
        crimeScore=crime_score,
        words=words,
        tuntutan=tuntutan_bulan,
        features=features,
        aggravating=merged_agg,
        mitigating=merged_mit,
        highlights=highlights,
        source="model",
        modelVersion=model_label_map[provider_used],
        tier="llm_hybrid" if provider_used in ("gemini", "groq") else "rule_hybrid_fallback",
        latencyMs=latency_ms,
        computeMs=compute_ms,
        warnings=warnings,
        statutoryBounds={
            "pasal": corridor.get("pasal"),
            "uuLabel": corridor.get("uuLabel"),
            "minMonths": corridor["minMonths"],
            "maxMonths": corridor["maxMonths"],
            "isMinimumKhusus": corridor["isMinimumKhusus"],
            "legalNotes": corridor.get("legalNotes") or [],
        },
        reasoning=reasoning,
        providerUsed=provider_used,
    )
