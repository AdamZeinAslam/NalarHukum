"""Modul Preprocessing dan Feature Extraction untuk NalarHukum ML Server.
"""

import re
import math
# numpy & scipy hanya dipakai jalur legacy_v1 (fitur ML).
# Mode hybrid memakai regex saja, jadi import dibuat opsional.
try:
    import numpy as np
    import scipy.sparse as sp
except Exception:  # pragma: no cover
    np = None
    sp = None
from typing import Dict, Any, Tuple, List, Optional

# 19 Terms untuk ekstraksi fitur pada xgb_feateng_v2
FEATENG_TERMS = [
    'pasal', 'denda', 'penjara', 'seumur hidup', 'mati', 'narkoba',
    'korupsi', 'pembunuhan', 'penganiayaan', 'pencurian', 'penipuan',
    'perkosaan', 'asusila', 'terorisme', 'pencucian uang', 'jaksa',
    'hakim', 'terdakwa', 'saksi'
]

CRIME_KEYWORDS = {
    "Narkotika": ["narkotika", "sabu", "narkoba", "psikotropika", "ganja", "shabu", "pasal 114", "pasal 111", "pasal 112", "pasal 127"],
    "Korupsi": ["korupsi", "tipikor", "keuangan negara", "gratifikasi", "suap", "penyalahgunaan kewenangan"],
    "Pembunuhan": ["pembunuhan", "menghilangkan nyawa", "membunuh", "pasal 338", "pasal 340", "otopsi"],
    "Pencurian": ["pencurian", "mencuri", "pasal 362", "pasal 363", "mengambil"],
    "Penganiayaan": ["penganiayaan", "penganiaya", "pasal 351", "pasal 353", "memukul", "visum"],
    "Penggelapan": ["penggelapan", "menggelapkan", "pasal 372", "pasal 374"],
    "Penipuan": ["penipuan", "menipu", "pasal 378", "tipu muslihat", "keterangan palsu"],
    "Perjudian": ["perjudian", "judi", "togel", "pasal 303", "taruhan"],
    "Pencemaran Nama Baik": ["pencemaran nama baik", "pasal 310", "pasal 311", "fitnah", "menghina"],
    "Kekerasan Dalam Rumah Tangga": ["kdrt", "kekerasan dalam rumah tangga", "pkdrt", "pasal 44", "istri", "suami"],
    "Ancaman Kekerasan / Pengancaman": ["pengancaman", "ancaman", "pasal 335", "pasal 369"],
    "Penyalahgunaan Senjata": ["senjata", "senjata tajam", "senjata api", "pasal 2 ayat (1) uu darurat"],
    "Kekerasan Seksual": ["kekerasan seksual", "pencabulan", "perkosaan", "pasal 285", "pasal 289", "tpks", "perlindungan anak"],
    "Kelalaian Lalu Lintas": ["kecelakaan lalu lintas", "kelalaian mengemudi", "pasal 310", "llaj", "menabrak"]
}

AGGRAVATING = [
    "meresahkan", "mengakibatkan kerugian", "berulang", "terencana", "sistematis",
    "residivis", "pernah dihukum", "merugikan keuangan negara", "menghilangkan nyawa",
    "kekerasan", "senjata tajam", "anak", "korban", "merusak", "melawan hukum",
    "menyalahgunakan", "besar", "luas", "berlanjut"
]

MITIGATING = [
    "mengakui", "menyesali", "menyesal", "berjanji", "belum pernah dihukum",
    "sopan", "kooperatif", "tulang punggung", "tanggungan keluarga", "meminta maaf",
    "terus terang", "menghidupi", "berlaku sopan", "mengakui perbuatannya"
]

BULAN_WORDS = {
    "satu": 1, "dua": 2, "tiga": 3, "empat": 4, "lima": 5, "enam": 6,
    "tujuh": 7, "delapan": 8, "sembilan": 9, "sepuluh": 10, "sebelas": 11,
    "dua belas": 12, "tiga belas": 13, "empat belas": 14, "lima belas": 15,
    "enam belas": 16, "tujuh belas": 17, "delapan belas": 18,
    "sembilan belas": 19, "dua puluh": 20,
}

def extract_xml_section(raw_text: str, tag: str) -> Optional[str]:
    """Mengambil isi dari tag XML jika dokumen berupa XML anotasi."""
    pattern = rf"<{tag}[^>]*>([\s\S]*?)<\/{tag}>"
    match = re.search(pattern, raw_text, re.IGNORECASE)
    if match:
        content = match.group(1).strip()
        # Bersihkan tag bersarang
        return re.sub(r"<[^>]+>", " ", content).strip()
    return None

def extract_primary_text(raw_text: str) -> Tuple[str, Optional[str]]:
    """
    Mengekstrak naskah dakwaan utama dan tuntutan dari dokumen.
    Jika berupa XML NalarHukum, prioritaskan tag riwayat_dakwaan dan riwayat_tuntutan.
    """
    text = str(raw_text or "").strip()
    dakwaan = extract_xml_section(text, "riwayat_dakwaan")
    tuntutan = extract_xml_section(text, "riwayat_tuntutan")
    
    # Jika tidak ada tag riwayat_dakwaan, coba cari fakta atau gunakan teks utuh
    if not dakwaan:
        dakwaan = extract_xml_section(text, "fakta") or text
        
    return dakwaan, tuntutan

def clean_text(text: str) -> str:
    """Pembersihan teks dasar: normalisasi spasi dan karakter khusus."""
    if not text:
        return ""
    # Ganti newline dan tab dengan spasi
    cleaned = re.sub(r"\s+", " ", text)
    return cleaned.strip()

def extract_duration_months(text: str) -> Optional[float]:
    """Mendeteksi durasi waktu hukuman 'X tahun Y bulan' atau '1,5 tahun' dari teks."""
    if not text:
        return None
    t = text.lower()

    # Format desimal seperti "1,5 tahun" atau "1.5 tahun"
    m_dec = re.search(r"(\d+[.,]\d+)\s*tahun", t, re.IGNORECASE)
    if m_dec:
        try:
            years = float(m_dec.group(1).replace(",", "."))
            return round(years * 12.0, 1)
        except ValueError:
            pass

    # Regex X tahun Y bulan
    num_pat = (
        r"(\d+|satu|dua\s+puluh|sembilan\s+belas|delapan\s+belas|tujuh\s+belas|"
        r"enam\s+belas|lima\s+belas|empat\s+belas|tiga\s+belas|dua\s+belas|"
        r"sebelas|sepuluh|sembilan|delapan|tujuh|enam|lima|empat|tiga|dua)"
    )
    re_ty = rf"{num_pat}\s*(?:\([^)]*\)\s*)?tahun(?:\s*(?:dan\s*)?{num_pat}\s*(?:\([^)]*\)\s*)?bulan)?"
    m = re.search(re_ty, t, re.IGNORECASE)
    if m:
        y_val = re.sub(r"\s+", " ", m.group(1).lower().strip())
        y = BULAN_WORDS.get(y_val, None)
        if y is None and y_val.isdigit():
            y = int(y_val)
        y = y or 0
        b = 0
        if m.group(2):
            b_val = re.sub(r"\s+", " ", m.group(2).lower().strip())
            b_parsed = BULAN_WORDS.get(b_val, None)
            if b_parsed is None and b_val.isdigit():
                b_parsed = int(b_val)
            b = b_parsed or 0
        return float(y * 12 + b)

    # Regex X bulan
    re_b = rf"{num_pat}\s*(?:\([^)]*\)\s*)?bulan"
    mb = re.search(re_b, t, re.IGNORECASE)
    if mb:
        b_val = re.sub(r"\s+", " ", mb.group(1).lower().strip())
        b_parsed = BULAN_WORDS.get(b_val, None)
        if b_parsed is None and b_val.isdigit():
            b_parsed = int(b_val)
        if b_parsed is not None:
            return float(b_parsed)

    return None

def detect_crime_type(text: str) -> Tuple[Optional[str], int]:
    """Mendeteksi klasifikasi jenis pidana dominan berdasarkan kata kunci hukum."""
    lower = (text or "").lower()
    best_crime = None
    best_score = 0
    for crime, kws in CRIME_KEYWORDS.items():
        score = sum(1 for kw in kws if kw in lower)
        if score > best_score:
            best_score = score
            best_crime = crime
    return best_crime, best_score

def find_keywords(text: str, kws: List[str]) -> List[str]:
    """Mencari kemunculan kata kunci unik di dalam teks."""
    lower = (text or "").lower()
    return [kw for kw in kws if kw in lower]

def extract_highlights(text: str, terms: List[str], max_count: int = 5) -> List[str]:
    """Mengambil kutipan kalimat penting yang memuat istilah kunci."""
    if not text:
        return []
    sentences = re.split(r"[.;]\s+", text)
    low_terms = [t.lower() for t in terms if t]
    results = []
    for s in sentences:
        s_clean = s.strip()
        if len(s_clean) < 25:
            continue
        s_low = s_clean.lower()
        if any(term in s_low for term in low_terms):
            results.append(s_clean)
            if len(results) >= max_count:
                break
    return results

def compute_24_features(text: str) -> "np.ndarray":
    """
    Menghitung 24 fitur teks untuk xgb_feateng_v2:
    - 5 statistik dasar (char_len, word_len, log10_words, sentences, words_per_sent)
    - 19 frekuensi istilah hukum FEATENG_TERMS
    """
    clean_t = clean_text(text)
    words = clean_t.split()
    word_count = float(len(words))
    char_len = float(len(clean_t))
    sentences = re.split(r"[.!?]+", clean_t)
    sentence_count = float(max(1, len([s for s in sentences if s.strip()])))
    
    # Statistik 0-4
    f0 = char_len
    f1 = word_count
    f2 = math.log10(max(1.0, word_count))
    f3 = sentence_count
    f4 = word_count / sentence_count
    
    # Frekuensi 19 istilah
    lower_t = clean_t.lower()
    term_counts = [float(lower_t.count(term)) for term in FEATENG_TERMS]
    
    vec = [f0, f1, f2, f3, f4] + term_counts
    return np.array(vec, dtype=np.float64)

def build_feature_dict(
    text: str,
    tuntutan_text: Optional[str],
    tuntutan_bulan: Optional[float],
    transformers: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Membangun seluruh representasi fitur (TF-IDF 140k, SVD 384, SVD 512, 
    Handcrafted 408, Tuntutan SVD 200, Combined 170k) yang dibutuhkan oleh seluruh tier.
    """
    dakwaan_text = clean_text(text)
    
    # 1. TF-IDF Kosakata Dakwaan (Word 80k + Char 60k -> 140k)
    tfidf_word = transformers.get("tfidf_word")
    tfidf_char = transformers.get("tfidf_char")
    
    X_word = tfidf_word.transform([dakwaan_text]) if tfidf_word else sp.csr_matrix((1, 80000))
    X_char = tfidf_char.transform([dakwaan_text]) if tfidf_char else sp.csr_matrix((1, 60000))
    X_140k = sp.hstack([X_word, X_char], format="csr")
    
    # 2. SVD Features
    svd384 = transformers.get("svd")
    X_svd384 = svd384.transform(X_140k) if svd384 else np.zeros((1, 384))
    
    svd512 = transformers.get("svd2_512")
    X_svd512 = svd512.transform(X_140k) if svd512 else np.zeros((1, 512))
    
    # 3. Handcrafted Feature Engineering (408 fitur)
    feateng_scaler = transformers.get("feateng_scaler")
    raw_24 = compute_24_features(dakwaan_text)
    scaled_24 = feateng_scaler.transform([raw_24]) if feateng_scaler else np.zeros((1, 24))
    X_feateng408 = np.hstack([X_svd384, scaled_24])
    
    # 4. Tuntutan Features
    # Buat representasi teks tuntutan jika ada atau dari tuntutan_bulan
    tun_str = ""
    if tuntutan_text and tuntutan_text.strip():
        tun_str = clean_text(tuntutan_text)
    elif tuntutan_bulan and tuntutan_bulan > 0:
        tun_str = f"menuntut menjatuhkan pidana penjara selama {int(tuntutan_bulan)} bulan"
    
    tfidf_tun = transformers.get("tfidf_tuntutan")
    svd_tun = transformers.get("svd_tuntutan")
    
    if tfidf_tun and tun_str:
        X_tun_30k = tfidf_tun.transform([tun_str])
        X_tun_svd200 = svd_tun.transform(X_tun_30k) if svd_tun else np.zeros((1, 200))
    else:
        X_tun_30k = sp.csr_matrix((1, 30000))
        X_tun_svd200 = np.zeros((1, 200))
        
    X_combined_170k = sp.hstack([X_140k, X_tun_30k], format="csr")
    
    return {
        "text": dakwaan_text,
        "words": len(dakwaan_text.split()),
        "X_140k": X_140k,
        "X_svd384": X_svd384,
        "X_svd512": X_svd512,
        "X_feateng408": X_feateng408,
        "X_tun_30k": X_tun_30k,
        "X_tun_svd200": X_tun_svd200,
        "X_combined_170k": X_combined_170k
    }
