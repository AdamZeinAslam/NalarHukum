"""Modul Aturan Koridor Undang-Undang & Kalibrasi Hukum Indonesia.
Menyediakan basis pengetahuan statis ancaman pidana (KUHP, UU Narkotika,
UU Tipikor, UU Khusus), ekstraktor kuantitatif (gram narkotika, kerugian Rp),
serta guardrail dan kalibrasi monotonik untuk prediksi vonis.
"""

import re
from typing import Dict, Any, List, Optional, Tuple

Y_MIN = 0.2
Y_MAX = 240.0

# Struktur tiap entri:
# (min_bulan, max_bulan, is_minimum_khusus, typical_tuntutan_ratio, default_base_months, crime_label, uu_name)
PASAL_RULES: Dict[str, Tuple[float, float, bool, float, float, str, str]] = {
    # --- KUHP ---
    "362": (0.2, 60.0, False, 0.72, 10.0, "Pencurian", "Pasal 362 KUHP (Pencurian Biasa, maks 5 thn)"),
    "363": (0.2, 84.0, False, 0.73, 14.0, "Pencurian", "Pasal 363 KUHP (Pencurian Pemberatan, maks 7 thn)"),
    "365": (6.0, 144.0, False, 0.78, 36.0, "Pencurian", "Pasal 365 KUHP (Pencurian dgn Kekerasan, maks 9-12 thn)"),
    "351": (0.2, 32.0, False, 0.72, 8.0, "Penganiayaan", "Pasal 351 KUHP (Penganiayaan Biasa, maks 2 thn 8 bln)"),
    "353": (0.2, 144.0, False, 0.76, 24.0, "Penganiayaan", "Pasal 353 KUHP (Penganiayaan Berencana)"),
    "354": (3.0, 96.0, False, 0.78, 36.0, "Penganiayaan", "Pasal 354 KUHP (Penganiayaan Berat, maks 8 thn)"),
    "355": (6.0, 144.0, False, 0.80, 60.0, "Penganiayaan", "Pasal 355 KUHP (Penganiayaan Berat Berencana, maks 12 thn)"),
    "359": (0.2, 60.0, False, 0.74, 14.0, "Penganiayaan", "Pasal 359 KUHP (Kealpaan Mengakibatkan Mati, maks 5 thn)"),
    "360": (0.2, 60.0, False, 0.72, 10.0, "Penganiayaan", "Pasal 360 KUHP (Kealpaan Luka Berat, maks 5 thn)"),
    "170": (0.2, 84.0, False, 0.74, 16.0, "Penganiayaan", "Pasal 170 KUHP (Pengeroyokan/Kekerasan Bersama, maks 5-7 thn)"),
    "338": (12.0, 180.0, False, 0.85, 96.0, "Pembunuhan", "Pasal 338 KUHP (Pembunuhan, maks 15 thn)"),
    "340": (144.0, 240.0, False, 0.90, 180.0, "Pembunuhan", "Pasal 340 KUHP (Pembunuhan Berencana)"),
    "372": (0.2, 48.0, False, 0.74, 14.0, "Penggelapan", "Pasal 372 KUHP (Penggelapan, maks 4 thn)"),
    "374": (0.2, 60.0, False, 0.75, 18.0, "Penggelapan", "Pasal 374 KUHP (Penggelapan dlm Jabatan, maks 5 thn)"),
    "378": (0.2, 48.0, False, 0.74, 15.0, "Penipuan", "Pasal 378 KUHP (Penipuan, maks 4 thn)"),
    "263": (0.2, 72.0, False, 0.74, 16.0, "Penipuan", "Pasal 263 KUHP (Pemalsuan Surat, maks 6 thn)"),
    "480": (0.2, 48.0, False, 0.72, 10.0, "Pencurian", "Pasal 480 KUHP (Penadahan, maks 4 thn)"),
    "406": (0.2, 32.0, False, 0.70, 6.0, "Ancaman Kekerasan / Pengancaman", "Pasal 406 KUHP (Pengrusakan Barang, maks 2 thn 8 bln)"),
    "303": (0.2, 120.0, False, 0.70, 8.0, "Perjudian", "Pasal 303 KUHP (Perjudian, maks 10 thn)"),
    "310": (0.2, 9.0, False, 0.68, 4.0, "Pencemaran Nama Baik", "Pasal 310 KUHP (Pencemaran Nama Baik, maks 9 bln)"),
    "311": (0.2, 48.0, False, 0.70, 8.0, "Pencemaran Nama Baik", "Pasal 311 KUHP (Fitnah, maks 4 thn)"),
    "335": (0.2, 12.0, False, 0.70, 5.0, "Ancaman Kekerasan / Pengancaman", "Pasal 335 KUHP (Pengancaman, maks 1 thn)"),
    "368": (0.2, 108.0, False, 0.75, 18.0, "Ancaman Kekerasan / Pengancaman", "Pasal 368 KUHP (Pemerasan, maks 9 thn)"),
    "369": (0.2, 48.0, False, 0.72, 10.0, "Ancaman Kekerasan / Pengancaman", "Pasal 369 KUHP (Pengancaman Pencemaran, maks 4 thn)"),
    "285": (12.0, 144.0, False, 0.82, 60.0, "Kekerasan Seksual", "Pasal 285 KUHP (Perkosaan, maks 12 thn)"),
    "289": (6.0, 108.0, False, 0.80, 36.0, "Kekerasan Seksual", "Pasal 289 KUHP (Perbuatan Cabul dgn Kekerasan, maks 9 thn)"),

    # --- UU Narkotika No. 35 Tahun 2009 ---
    "111": (48.0, 144.0, True, 0.82, 54.0, "Narkotika", "Pasal 111 UU 35/2009 (Narkotika Tanaman, min 4 thn)"),
    "112": (48.0, 144.0, True, 0.82, 54.0, "Narkotika", "Pasal 112 UU 35/2009 (Menguasai Narkotika, min 4 thn)"),
    "113": (60.0, 180.0, True, 0.84, 72.0, "Narkotika", "Pasal 113 UU 35/2009 (Produksi Narkotika, min 5 thn)"),
    "114": (60.0, 240.0, True, 0.83, 72.0, "Narkotika", "Pasal 114 UU 35/2009 (Peredaran Narkotika, min 5 thn)"),
    "115": (48.0, 144.0, True, 0.82, 54.0, "Narkotika", "Pasal 115 UU 35/2009 (Membawa/Mengirim Narkotika, min 4 thn)"),
    "127": (0.2, 48.0, False, 0.70, 8.0, "Narkotika", "Pasal 127 UU 35/2009 (Penyalahguna / Rehabilitasi, maks 4 thn)"),

    # --- UU Tipikor No. 31 Tahun 1999 jo. 20 Tahun 2001 ---
    "tipikor_2": (48.0, 240.0, True, 0.80, 54.0, "Korupsi", "Pasal 2 UU Tipikor (Kerugian Negara, min 4 thn)"),
    "tipikor_3": (12.0, 240.0, True, 0.78, 24.0, "Korupsi", "Pasal 3 UU Tipikor (Penyalahgunaan Wewenang, min 1 thn)"),
    "tipikor_5": (12.0, 60.0, True, 0.78, 24.0, "Korupsi", "Pasal 5 UU Tipikor (Suap, 1-5 thn)"),
    "tipikor_11": (12.0, 60.0, True, 0.78, 24.0, "Korupsi", "Pasal 11 UU Tipikor (Gratifikasi/Suap, 1-5 thn)"),
    "tipikor_12": (48.0, 240.0, True, 0.80, 54.0, "Korupsi", "Pasal 12 UU Tipikor (Suap Pegawai Negeri, min 4 thn)"),

    # --- UU Khusus Lain ---
    "pkdrt_44": (0.2, 60.0, False, 0.70, 10.0, "Kekerasan Dalam Rumah Tangga", "Pasal 44 UU PKDRT (maks 5 thn)"),
    "ite_27": (0.2, 72.0, False, 0.72, 12.0, "Pencemaran Nama Baik", "Pasal 27 UU ITE (maks 4-6 thn)"),
    "ite_28": (0.2, 72.0, False, 0.72, 14.0, "Pencemaran Nama Baik", "Pasal 28 UU ITE (maks 6 thn)"),
    "anak_81": (60.0, 180.0, True, 0.83, 72.0, "Perlindungan Anak", "Pasal 81 UU Perlindungan Anak (min 5 thn)"),
    "anak_82": (60.0, 180.0, True, 0.83, 72.0, "Perlindungan Anak", "Pasal 82 UU Perlindungan Anak (min 5 thn)"),
    "tpks_6": (6.0, 144.0, False, 0.80, 48.0, "Kekerasan Seksual", "Pasal 6 UU TPKS 12/2022 (Kekerasan Seksual Fisik, maks 12 thn)"),
    "llaj_310": (0.2, 72.0, False, 0.74, 18.0, "Kelalaian Lalu Lintas", "Pasal 310 UU LLAJ 22/2009 (Kecelakaan Lalu Lintas, maks 6 thn)"),
    "darurat_2": (0.2, 120.0, False, 0.72, 10.0, "Penyalahgunaan Senjata", "Pasal 2 UU Darurat 12/1951 (Senjata Tajam, maks 10 thn)"),
}

PASAL_NUM_RE = re.compile(
    r"pasal\s+(\d{1,4})(?:\s*(?:ayat|ay\.?)?\s*\(?\s*(\d+)?\s*\)?)?",
    re.IGNORECASE,
)

DRUG_RE = re.compile(
    r"(\d+(?:[.,]\d+)?)\s*(gram|gr|g\b|kg|kilogram|ons|miligram|mg)\b",
    re.IGNORECASE,
)

MONEY_RE = re.compile(
    r"rp\.?\s*(\d+(?:[.,]\d{3})*(?:[.,]\d+)?)(?:\s*(juta|jt|miliar|milyar|m\b|triliun|ribu|rb))?",
    re.IGNORECASE,
)
MONEY_WORDS_RE = re.compile(
    r"(\d+(?:[.,]\d+)?)\s*(juta|miliar|milyar|triliun)\s*(?:rupiah)?",
    re.IGNORECASE,
)
MONEY_MULTIPLIERS = {
    "ribu": 1e3, "rb": 1e3,
    "juta": 1e6, "jt": 1e6,
    "miliar": 1e9, "milyar": 1e9, "m": 1e9,
    "triliun": 1e12,
}


def extract_drug_grams(text: str) -> float:
    """Ekstrak berat narkotika terbesar dalam satuan gram."""
    if not text:
        return 0.0
    best = 0.0
    for m in DRUG_RE.finditer(text):
        num_s = m.group(1).replace(",", ".")
        unit = m.group(2).lower()
        try:
            val = float(num_s)
        except ValueError:
            continue
        if unit in ("kg", "kilogram"):
            val *= 1000.0
        elif unit == "ons":
            val *= 100.0
        elif unit in ("miligram", "mg"):
            val /= 1000.0
        if val > best:
            best = val
    return round(best, 4)


def extract_money_rp(text: str) -> float:
    """Ekstrak nilai nominal uang/kerugian terbesar dalam Rupiah."""
    if not text:
        return 0.0
    best = 0.0
    for m in MONEY_RE.finditer(text):
        raw_num = m.group(1)
        mult_word = (m.group(2) or "").lower()
        mult = MONEY_MULTIPLIERS.get(mult_word, 1.0)
        if mult > 1.0:
            clean = raw_num.replace(",", ".")
            if clean.count(".") > 1:
                clean = clean.replace(".", "")
        else:
            # Format Rp 45.000.000,00 -> buang desimal ,00 lalu hilangkan titik ribuan
            clean = raw_num.split(",")[0].replace(".", "")
        try:
            val = float(clean) * mult
            if val > best:
                best = val
        except ValueError:
            continue

    for m in MONEY_WORDS_RE.finditer(text):
        raw_num = m.group(1).replace(",", ".")
        mult = MONEY_MULTIPLIERS.get(m.group(2).lower(), 1.0)
        try:
            val = float(raw_num) * mult
            if val > best:
                best = val
        except ValueError:
            continue
    return best


def _resolve_rule_key(num: str, lower_text: str) -> Optional[str]:
    """Petakan nomor pasal ke kunci PASAL_RULES dengan memperhatikan konteks UU."""
    if num in ("2", "3", "5", "11", "12"):
        if any(k in lower_text for k in ("tipikor", "korupsi", "31 tahun 1999", "20 tahun 2001", "keuangan negara", "gratifikasi", "suap")):
            return f"tipikor_{num}"
        if num == "2" and any(k in lower_text for k in ("darurat", "12 tahun 1951", "senjata tajam", "senjata api")):
            return "darurat_2"
        return None
    if num == "6" and any(k in lower_text for k in ("tpks", "tindak pidana kekerasan seksual", "12 tahun 2022")):
        return "tpks_6"
    if num == "310" and any(k in lower_text for k in ("lalu lintas", "llaj", "22 tahun 2009", "kecelakaan", "menabrak", "pengemudi")):
        return "llaj_310"
    if num == "44" and any(k in lower_text for k in ("kdrt", "pkdrt", "kekerasan dalam rumah tangga", "23 tahun 2004")):
        return "pkdrt_44"
    if num in ("27", "28") and any(k in lower_text for k in ("ite", "informasi dan transaksi elektronik", "11 tahun 2008", "19 tahun 2016")):
        return f"ite_{num}"
    if num in ("81", "82") and any(k in lower_text for k in ("perlindungan anak", "anak", "35 tahun 2014", "23 tahun 2002")):
        return f"anak_{num}"
    if num in PASAL_RULES:
        return num
    return None


def extract_pasal_corridor(text: str, hint_pasal: Optional[str] = None) -> Dict[str, Any]:
    """Ekstrak pasal utama beserta koridor ancaman UU (min/max bulan)."""
    lower = (text or "").lower()
    candidates: List[Tuple[str, str]] = []  # (raw_num, rule_key)

    for m in PASAL_NUM_RE.finditer(lower):
        num = m.group(1)
        rkey = _resolve_rule_key(num, lower)
        if rkey and all(rk != rkey for _, rk in candidates):
            candidates.append((num, rkey))

    # Fallback jika LLM memberikan hint_pasal
    if not candidates and hint_pasal:
        m = re.search(r"(\d{1,4})", str(hint_pasal))
        if m:
            num = m.group(1)
            rkey = _resolve_rule_key(num, lower)
            if rkey:
                candidates.append((num, rkey))

    if not candidates:
        return {
            "pasal": None,
            "ruleKey": None,
            "uuLabel": None,
            "minMonths": Y_MIN,
            "maxMonths": Y_MAX,
            "isMinimumKhusus": False,
            "typicalRatio": 0.76,
            "defaultBase": 18.0,
            "crimeLabel": None,
            "note": "Pasal spesifik tidak terdeteksi; menggunakan koridor umum [0.2, 240] bulan.",
        }

    # Prioritaskan pasal dengan ancaman spesifik/pemberat lebih tinggi (kecuali 127 pemakai jika dominan)
    best_num, best_key = candidates[0]
    best_score = -1.0
    for raw_num, rkey in candidates:
        mn, mx, mink, _, base, _, _ = PASAL_RULES[rkey]
        score = (1000.0 if mink else 0.0) + mx + mn + base
        # Jika Pasal 127 disebut eksplisit bersama 112/114 tanpa kata jual/edar dan gram < 1gr
        if rkey == "127" and not any(w in lower for w in ("menjual", "mengedarkan", "perantara", "membeli", "menyerahkan")):
            score += 2000.0
        if score > best_score:
            best_score = score
            best_num, best_key = raw_num, rkey

    mn, mx, mink, ratio, base, crime_lbl, uu_label = PASAL_RULES[best_key]
    legal_notes: List[str] = []

    # Penyesuaian ayat spesifik KUHP & UU Narkotika
    drug_grams = extract_drug_grams(text)
    if best_key == "114" and (drug_grams > 5.0 or re.search(r"114\s*(?:ayat|ay\.?)?\s*\(?2\)?", lower)):
        mn = max(mn, 72.0)  # Pasal 114(2): min 6 thn
        mx = 240.0
        uu_label = "Pasal 114 ayat (2) UU 35/2009 (Peredaran >5gr, min 6 thn)"
        legal_notes.append("Koridor ayat (2) Narkotika diterapkan (min 72 bln)")
    elif best_key in ("111", "112") and (drug_grams > 5.0 or re.search(rf"{best_key}\s*(?:ayat|ay\.?)?\s*\(?2\)?", lower)):
        mn = max(mn, 60.0)  # Pasal 111(2)/112(2): min 5 thn
        mx = 240.0
        uu_label = f"Pasal {best_key} ayat (2) UU 35/2009 (Berat >5gr/1kg, min 5 thn)"
        legal_notes.append("Koridor ayat (2) Narkotika diterapkan (min 60 bln)")

    if best_key == "351":
        if re.search(r"351\s*(?:ayat|ay\.?)?\s*\(?3\)?", lower) or "mengakibatkan mati" in lower or "meninggal dunia" in lower:
            mx = 84.0
            uu_label = "Pasal 351 ayat (3) KUHP (Penganiayaan Mengakibatkan Mati, maks 7 thn)"
        elif re.search(r"351\s*(?:ayat|ay\.?)?\s*\(?2\)?", lower) or "luka berat" in lower:
            mx = 60.0
            uu_label = "Pasal 351 ayat (2) KUHP (Penganiayaan Luka Berat, maks 5 thn)"

    # Penyesuaian Percobaan / Pembantuan (Pasal 53 / Pasal 56 KUHP: maks dikurangi 1/3)
    if re.search(r"(?:pasal\s*53|pasal\s*56|percobaan\s+melakukan|turut\s+membantu)", lower):
        mx = max(mn, round(mx * (2.0 / 3.0), 1))
        legal_notes.append("Pasal 53/56 KUHP (Percobaan/Pembantuan): batas maks dikurangi 1/3")

    # Penyesuaian Residivis / Pengulangan Tindak Pidana (Pasal 486-488 KUHP: +1/3 maks)
    if any(k in lower for k in ("residivis", "pasal 486", "pasal 487", "pengulangan tindak pidana")):
        mx = min(Y_MAX, round(mx * (4.0 / 3.0), 1))
        base = min(mx, round(base * 1.25, 1))
        legal_notes.append("Pemberatan Residivis (Pasal 486 KUHP): ancaman & baseline ditingkatkan")

    # Penyesuaian UU SPPA No. 11/2012 (Terdakwa Anak: maks 1/2 dewasa, min khusus tidak berlaku)
    is_child_offender = any(k in lower for k in ("uu sppa", "11 tahun 2012", "anak yang berkonflik dengan hukum", "terdakwa anak", "anak berhadapan dengan hukum"))
    if is_child_offender:
        mx = max(Y_MIN, round(mx * 0.5, 1))
        mn = Y_MIN
        mink = False
        base = min(mx, round(base * 0.5, 1))
        legal_notes.append("UU SPPA 11/2012 (Terdakwa Anak): ancaman maks 1/2 & minimum khusus dikecualikan")

    return {
        "pasal": best_num,
        "ruleKey": best_key,
        "uuLabel": uu_label,
        "minMonths": float(mn),
        "maxMonths": float(mx),
        "isMinimumKhusus": bool(mink),
        "typicalRatio": float(ratio),
        "defaultBase": float(base),
        "crimeLabel": crime_lbl,
        "legalNotes": legal_notes,
        "note": "; ".join(legal_notes) if legal_notes else uu_label,
    }


def compute_rule_baseline(
    corridor: Dict[str, Any],
    tuntutan_bulan: Optional[float],
    drug_grams: float,
    money_rp: float,
    n_agg: int,
    n_mit: int,
    crime_type: Optional[str] = None,
) -> float:
    """Hitung baseline deterministik berbasis aturan hukum Indonesia & empiris tuntutan."""
    mn = corridor["minMonths"]
    mx = corridor["maxMonths"]
    ratio = corridor["typicalRatio"]
    base = corridor["defaultBase"]

    if corridor["pasal"] is None and crime_type:
        crime_defaults = {
            "Narkotika": 54.0,
            "Korupsi": 36.0,
            "Pembunuhan": 96.0,
            "Pencurian": 14.0,
            "Penganiayaan": 10.0,
            "Penggelapan": 14.0,
            "Penipuan": 15.0,
            "Perjudian": 8.0,
            "Pencemaran Nama Baik": 6.0,
            "Kekerasan Dalam Rumah Tangga": 10.0,
            "Ancaman Kekerasan / Pengancaman": 8.0,
            "Penyalahgunaan Senjata": 10.0,
        }
        base = crime_defaults.get(crime_type, 18.0)

    # Skala tambahan dari barang bukti saat tidak ada tuntutan atau sebagai penyesuaian
    if drug_grams > 0:
        if drug_grams >= 100.0:
            base = max(base, 120.0)
        elif drug_grams >= 10.0:
            base = max(base, 84.0)
        elif drug_grams >= 5.0:
            base = max(base, 72.0)
        elif drug_grams >= 1.0:
            base = max(base, 60.0)

    if money_rp >= 1e9:
        # Korupsi/penipuan >= 1 Miliar
        base = max(base, 48.0 if corridor.get("crimeLabel") == "Korupsi" else 24.0)
    elif money_rp >= 1e8:
        base = max(base, 24.0 if corridor.get("crimeLabel") == "Korupsi" else 18.0)

    if tuntutan_bulan is not None and tuntutan_bulan > 0:
        # Di pengadilan RI, vonis umum sekitar 72%-85% tuntutan JPU
        est = tuntutan_bulan * ratio
    else:
        est = base

    # Penyesuaian monotonik eksplisit dari faktor pemberat & peringan
    adj_factor = 1.0 + min(0.28, n_agg * 0.055) - min(0.22, n_mit * 0.045)
    est = est * adj_factor

    # Guardrail batas UU (tetap izinkan kenaikan monotonik di atas batas bawah jika ada pemberat)
    if est < mn:
        est = mn
    if est > mx:
        est = mx
    return float(max(Y_MIN, min(Y_MAX, est)))


def calibrate_and_guardrail(
    llm_months: Optional[float],
    corridor: Dict[str, Any],
    tuntutan_bulan: Optional[float],
    drug_grams: float,
    money_rp: float,
    n_agg: int,
    n_mit: int,
    crime_type: Optional[str] = None,
) -> Tuple[float, float, str]:
    """
    Gabungkan estimasi LLM (jika ada) dengan baseline aturan & guardrail UU,
    lalu terapkan penyesuaian monotonik agar faktor memberatkan selalu menaikkan
    dan faktor meringankan selalu menurunkan prediksi.
    Mengembalikan: (final_months, rule_baseline_months, calibration_note).
    """
    rule_base = compute_rule_baseline(
        corridor=corridor,
        tuntutan_bulan=tuntutan_bulan,
        drug_grams=drug_grams,
        money_rp=money_rp,
        n_agg=n_agg,
        n_mit=n_mit,
        crime_type=crime_type,
    )
    mn = corridor["minMonths"]
    mx = corridor["maxMonths"]

    if llm_months is None or llm_months <= 0:
        return round(rule_base, 1), round(rule_base, 1), "rule_calibrated"

    # Clamp LLM estimate ke rentang wajar terhadap tuntutan & batas UU
    llm_clamped = float(max(mn, min(mx, llm_months)))
    if tuntutan_bulan is not None and tuntutan_bulan > 0:
        # Di praktik peradilan RI, vonis di atas tuntutan sangat jarang kecuali kasus ekstrem
        upper_soft = max(mn, tuntutan_bulan * 1.15)
        lower_soft = max(mn, min(tuntutan_bulan * 0.45, mx))
        llm_clamped = max(lower_soft, min(upper_soft, llm_clamped))
        # Blend 70% LLM (sudah paham konteks) + 30% Rule Empirical Anchor
        blended = 0.70 * llm_clamped + 0.30 * rule_base
        note = "llm_tuntutan_calibrated"
    else:
        blended = 0.75 * llm_clamped + 0.25 * rule_base
        note = "llm_statutory_calibrated"

    # Penjaminan monotonisitas eksplisit pasca-blending:
    # Tambahan faktor pemberat mendorong naik; peringan mendorong turun.
    # Untuk kasus di batas bawah (mn), pemberat tetap menggeser naik di atas mn.
    mono_shift = (n_agg * 1.5) - (n_mit * 1.2)
    if blended <= mn + 0.5 and mono_shift > 0:
        final = mn + min(18.0, mono_shift)
    else:
        final = blended + (mono_shift * 0.65)

    final = max(mn, min(mx, final))
    final = max(Y_MIN, min(Y_MAX, final))
    return round(float(final), 1), round(rule_base, 1), note
