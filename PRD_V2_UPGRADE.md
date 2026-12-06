# Product Requirement Document (PRD)
## NalarHukum v2.0 — Upgrade Akurasi Prediksi & Sistem Preseden Putusan (RAG)

- **Versi Dokumen:** 2.0.0
- **Status:** Draft / Ready for Review
- **Target Sistem:** `server/` (FastAPI ML Engine) & `Website/` (Frontend Web)
- **Baseline Saat Ini:** Model `V11_3way246` (TF-IDF + SVD + Stacking)
- **Tanggal:** 4 Desember 2026

---

## 1. Latar Belakang & Diagnosis Masalah

Berdasarkan hasil audit kode, artefak pelatihan, dan pengujian langsung terhadap 5 kasus uji bersih (`server/tests/test_parity.py`), sistem prediksi v1 (`V11_3way246`) memiliki deviasi rata-rata **21,92 bulan** pada kasus nyata meskipun metrik uji internal melaporkan MAE **6,346 bulan** (`R² = 0,899`):

| Kasus Uji | Tuntutan JPU | Vonis Riil | Prediksi v1 | Selisih |
| :--- | :---: | :---: | :---: | :---: |
| **NH-001 (Pencurian)** | 18,0 bln | 12,0 bln | **40,9 bln** | +28,9 bln |
| **NH-003 (Narkotika)** | 72,0 bln | 60,0 bln | **77,5 bln** | +17,5 bln |
| **NH-005 (Penipuan)** | 24,0 bln | 18,0 bln | **24,0 bln** | +6,0 bln |
| **NH-009 (Korupsi)** | 60,0 bln | 48,0 bln | **19,1 bln** | -28,9 bln |
| **NH-010 (Pembunuhan)** | 108,0 bln | 96,0 bln | **124,3 bln** | +28,3 bln |

### Akar Masalah Teknis Terverifikasi
1. **Representasi Teks Dangkal (Bag-of-Words):** Pipeline saat ini memakai TF-IDF + TruncatedSVD 384 dimensi yang hanya menangkap **26,06% varians** (`metrics.json`). Model tidak memahami konteks hukum seperti bobot barang bukti (gram sabu), nilai kerugian (Rp), maupun perbedaan jenis pasal.
2. **Data Leakage pada Korpus Latih (33,64%):** Sebanyak **7.368 dokumen** (`33,64%`) di kolom `riwayat_dakwaan` mengandung indikator amar putusan seperti `"mengadili"` dan `"menjatuhkan pidana"` (`leakage_audit.csv`). Model menjadi rapuh saat diuji pada dakwaan bersih tanpa bocoran amar.
3. **Kegagalan IndoBERT Sebelumnya (Limit 512 Token):** Rata-rata dokumen latih memiliki **1.870 kata** (`eda_summary.json`), sehingga IndoBERT standar (maksimal 512 token) memotong ~80% isi naskah dan hanya mencapai `val_R2 = -0,013` dengan `val_MAE = 25,53` bulan (`training_history.json`).
4. **Bug Format Input & Ketidakseimbangan Naskah Pendek:**
   - `server/preprocess.py` mengonversi `tuntutan_bulan = 18` menjadi teks `"18 bulan"`, padahal korpus asli memakai format `"1 tahun 6 bulan"`. Pengujian menunjukkan `Ridge_tuntutan` memprediksi **132,32 bulan** untuk `"18 bulan"` vs **33,05 bulan** untuk `"1 tahun 6 bulan"`.
   - Saat pengguna mengetik kasus manual di UI (`Website/src/app.js`), parameter `tuntutanBulan` tidak dikirim kecuali memilih dokumen preset.
   - Pada input naskah singkat (<150 kata), seluruh model XGBoost (`XGB_base`, `XGB_SVD768`, `XGB_Optuna`, `XGB_FE`, `XGB_tuntutan`) memprediksi nilai negatif (`-11,8` s/d `-24,8`).

---

## 2. Visi Produk & Diferensiasi dari Google / ChatGPT

Agar **NalarHukum** tidak sekadar menjadi "kalkulator tebak angka" yang kalah dari LLM umum (ChatGPT/Gemini), NalarHukum v2.0 memposisikan diri sebagai **Sistem Analisis Putusan Berbasis Data Empiris Pengadilan RI** dengan 3 keunggulan yang tidak dimiliki LLM generik:
1. **Berbasis Data Riil 22.630 Putusan MA:** Bukan opini generik atau halusinasi nomor putusan, melainkan statistik empiris putusan berkekuatan hukum tetap.
2. **Transparansi Preseden Kembar (RAG):** Setiap prediksi disertai **Top-5 Putusan PN/MA serupa** lengkap dengan nomor putusan, tuntutan, dan vonis riilnya.
3. **Kepatuhan Koridor Hukum (Legal Guardrails):** Prediksi dikalibrasi terhadap batas ancaman pidana minimum/maksimum per Pasal (KUHP, UU Narkotika, UU Tipikor, dll.).

---

## 3. Arsitektur Solusi NalarHukum v2.0

```mermaid
flowchart TD
    UI["Input User: Teks Kasus + Opsional (Pasal, Tuntutan Bulan, Barang Bukti)"]
    
    subgraph Phase1["Ekstraksi Entitas & Fitur Hukum"]
        P1["Regex / LLM Extractor (Pasal, Gram, Rp Kerugian, Tuntutan, Residivis)"]
        P2["Tabel Aturan UU (Min/Max Pidana per Pasal)"]
    end
    
    subgraph Phase2["Representasi Semantik Panjang"]
        E1["Long-Context Embedding (BAAI/bge-m3, maks 8.192 token)"]
    end
    
    subgraph Phase3["Dual Prediction Engine"]
        M1["Model Tabular v2 (LightGBM + CatBoost, Target log1p, Loss Huber/MAE)"]
        R1["RAG Preseden FAISS (Top-5 Putusan MA Serupa + Kuantil Empiris)"]
    end
    
    G["Kalibrasi & Guardrail Pasal + Conformal Interval"]
    OUT["Output UI: Estimasi Vonis + Koridor UU + Top-5 Putusan Serupa"]
    
    UI --> P1
    UI --> E1
    P1 --> P2
    P1 --> M1
    P2 --> M1
    E1 --> M1
    E1 --> R1
    P1 --> R1
    M1 --> G
    R1 --> G
    P2 --> G
    G --> OUT
```

---

## 4. Rencana Implementasi Bertahap (3 Fase)

### Fase 1 — Quick Fix Lokal & Guardrail Hukum (Tanpa Retrain)
*Target: Menghentikan prediksi menyimpang pada input pendek/manual menggunakan kode dan lingkungan lokal yang sudah ada.*

1. **Perbaikan `preprocess.py` (`months_to_indo_duration`):**
   - Ubah konversi `tuntutan_bulan` menjadi format alami korpus MA (`18` → `"1 tahun 6 bulan"`).
   - Ekstrak otomatis angka tuntutan dari teks bebas (termasuk variasi `"1,5 tahun"`, `"satu tahun enam bulan"`).
2. **Modul Aturan Pasal (`server/pasal_rules.py`):**
   - Bangun basis pengetahuan statis JSON/Python untuk pasal pidana paling dominan:
     - **Narkotika (UU 35/2009):** Pasal 111, 112, 114, 127 (+ aturan ambang gram SEMA 4/2010).
     - **Korupsi (UU 31/1999 jo. 20/2001):** Pasal 2, Pasal 3, Pasal 5, Pasal 11, Pasal 12.
     - **KUHP Umum:** Pasal 362/363/365 (Pencurian), 351 (Penganiayaan), 372 (Penggelapan), 378 (Penipuan), 338/340 (Pembunuhan), 303 (Perjudian), KDRT (UU 23/2004).
   - Simpan `min_bulan`, `max_bulan`, serta estimasi rasio empiris terhadap tuntutan.
3. **Kalibrasi Input Pendek & Guardrail di `model_service.py`:**
   - Deteksi teks pendek (`< 150 kata`) atau tanpa `riwayat_dakwaan` lengkap; kurangi bobot sub-model tree yang menghasilkan nilai negatif/ekstrem dan lakukan *anchoring* ke koridor ancaman UU + sinyal tuntutan JPU (jika tersedia).
4. **Pembaruan UI Backward-Compatible (`Website/`):**
   - Tambahkan field input terstruktur **opsional** di form analisis (Pasal yang didakwakan, Tuntutan JPU dalam bulan, Status residivis/kooperatif) **tanpa menghapus atau mengganti ID elemen kritis** di `UIUX_REDESIGN_GUIDE.md`.
   - Tampilkan kartu **"Koridor Ancaman Undang-Undang"** di panel hasil.

---

### Fase 2 — Retraining Model v2 Bebas Leakage & Long-Context (Kaggle GPU)
*Target: Mengganti pipeline TF-IDF/SVD yang bocor menjadi model semantik panjang + fitur terstruktur.*

1. **Pembersihan Dataset (Leak-Free Pipeline):**
   - Hapus/masking seluruh kalimat yang mengandung pola amar putusan (`mengadili`, `menjatuhkan pidana`, `menyatakan terdakwa terbukti`, `memerintahkan terdakwa tetap ditahan`) dari teks input sebelum pelatihan.
   - Pastikan pemisahan Train/Val/Test tetap menggunakan *GroupShuffleSplit* bebas duplikasi.
2. **Ekstraksi Fitur Hukum Terstruktur (Tabular Features):**
   - `pasal_kategori` & `ancaman_min_bulan` / `ancaman_max_bulan` (dari parser Pasal).
   - `tuntutan_bulan` sebagai fitur **numerik murni** (beserta `has_tuntutan` flag dan skenario model tanpa tuntutan untuk simulasi pra-tuntutan).
   - `drug_gram_log1p` (ekstraksi berat sabu/ganja/ekstasi dalam gram).
   - `money_log1p` (nilai kerugian negara/korban dalam Rupiah).
   - Indikator kuantitatif: `is_residivis`, `is_kooperatif`, `is_tulang_punggung`, `ada_perdamaian`, `jumlah_saksi`, `jumlah_korban`.
3. **Long-Context Embedding (`BAAI/bge-m3`):**
   - Ganti fitur TF-IDF + SVD (atau jadikan pelengkap sekunder) dengan **dense embedding 1024-dim** dari `BAAI/bge-m3` (mendukung hingga 8.192 token—cukup untuk memuat seluruh dakwaan + fakta + pertimbangan tanpa pemotongan).
4. **Pelatihan Model Tabular & Conformal Calibration:**
   - Latih **LightGBM + CatBoost + Ridge** menggunakan target transform `log1p(lama_hukuman_bulan)` dengan fungsi loss **MAE / Huber** (menghilangkan bias prediksi negatif dan meredam outlier hukuman panjang).
   - Sediakan **2 mode model** atau **missing-feature robustness** (via *feature dropout* saat training):
     - Mode A: Dakwaan/Fakta saja (Pra-Tuntutan).
     - Mode B: Dakwaan/Fakta + Tuntutan JPU.
   - Terapkan **Split Conformal Prediction** untuk rentang prediksi (`low` – `high`) berbasis error residual aktual per segmen panjang hukuman.

---

### Fase 3 — Sistem RAG Preseden Putusan & Ekstraktor LLM
*Target: Menghadirkan nilai pembeda mutlak yang tidak bisa ditiru oleh pencarian Google atau ChatGPT.*

1. **Indeks Vector Preseden Putusan (FAISS / Qdrant):**
   - Indeks seluruh 21.903–22.630 dokumen putusan MA yang sudah dibersihkan menggunakan embedding `BAAI/bge-m3`.
   - Simpan metadata tiap putusan: `id`, `nomor_putusan`, `pengadilan`, `tahun`, `pasal`, `sub_klasifikasi`, `tuntutan_bulan`, `lama_hukuman_bulan`, `url` (link Direktori Putusan MA), serta ringkasan kronologi singkat.
2. **Hybrid Search & Empirical Benchmark:**
   - Saat prediksi dijalankan, ambil **Top-5 putusan paling mirip** (prioritas kesamaan Pasal + kemiripan vektor fakta).
   - Hitung statistik empiris dari 10–20 putusan kembar terdekat: **Kuartil 25% (Q1), Median (Q2), Kuartil 75% (Q3)** sebagai pembanding langsung terhadap hasil prediksi regresi.
3. **Ekstraktor Narasi Awam (Opsional via LLM API / Qwen2.5):**
   - Jika pengguna memasukkan cerita kasus dalam bahasa sehari-hari (bukan format putusan pengadilan), modul LLM ekstraktor merangkum dan memetakan teks ke JSON fitur hukum (`pasal_dugaan`, `berat_gram`, `kerugian_rp`, `faktor_pemberat`, `faktor_peringan`) sebelum masuk ke pipeline Tabular + RAG.
4. **Pembaruan Kontrak API (`POST /predict`) — Backward Compatible:**
   - Pertahankan seluruh 18 field eksisting (`months`, `low`, `high`, `margin`, `confidence`, `source`, dll.).
   - Tambahkan field baru opsional:
     - `statutoryBounds`: `{ pasal, minMonths, maxMonths, note }`
     - `precedents`: Array Top-5 putusan MA serupa (`nomorPutusan`, `pengadilan`, `tuntutanBulan`, `vonisBulan`, `similarityScore`, `url`)
     - `empiricalStats`: `{ count, q25, median, q75 }`
     - `extractedFacts`: `{ pasal, barangBukti, kerugianRp, tuntutanBulan }`

---

## 5. Kriteria Keberhasilan (Success Metrics)

| Metrik | Baseline v1 | Target Fase 1 | Target Fase 2 & 3 |
| :--- | :---: | :---: | :---: |
| **MAE pada 5 Benchmark Bersih (`test_parity.py`)** | 21,92 bulan | ≤ 10,0 bulan | **≤ 6,0 bulan** |
| **Prediksi Negatif / Keluar Batas UU** | Ya (XGBoost negatif) | **0 kasus** | **0 kasus** |
| **MAE Test Set Bebas Leakage (2.185 data)** | Belum diukur leak-free | — | **≤ 8,0 bulan (tanpa leakage)** |
| **Cakupan Token Dokumen** | 26% varians SVD / 512 token BERT | — | **8.192 token penuh (`bge-m3`)** |
| **Keterlacakan Sumber (Preseden Putusan)** | Tidak ada | Koridor Pasal UU | **Top-5 Putusan MA Riil + URL** |
| **Kompatibilitas UI Redesign** | — | 100% lulus `test_frontend_headless.js` | 100% lulus + backward compatible |

---

## 6. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
| :--- | :--- | :--- |
| **Ukuran RAM/Disk Indeks FAISS + BGE-M3** | Laptop RAM kecil melambat saat startup | Gunakan `bge-m3` terkuantisasi (ONNX/FP16 ~570 MB–1,1 GB) atau `intfloat/multilingual-e5-small` + FAISS IVF/FlatFP16. |
| **Ketergantungan API LLM Berbayar** | Aplikasi gagal jika kuota API habis | Jadikan LLM extractor opsional; fallback ke parser Regex + form terstruktur di UI. |
| **Konflik Kode dengan Tim UI/UX** | Redesign CSS/HTML merusak elemen baru | Patuhi ketat `UIUX_REDESIGN_GUIDE.md`, kerjakan backend & UI upgrade di branch terpisah (`upgrade-v2-engine`), lalu review via PR. |
| **Salah Tafsir Hukum oleh Pengguna** | Angka dianggap vonis pasti | Wajib tampilkan disclaimer, rentang ancaman UU, serta bukti preseden putusan terdahulu yang bervariasi. |

---

## 7. Keputusan yang Perlu Disepakati Sebelum Eksekusi

1. **Urutan Eksekusi:** Mulai dari Fase 1 di repo lokal sambil menyiapkan notebook Kaggle untuk Fase 2?
2. **Arsitektur Lokal vs API:** Berjalan 100% lokal (`bge-m3` + FAISS + LightGBM/CatBoost) atau memakai API eksternal (misal Gemini API) untuk ekstraksi narasi awam?
3. **Target Deployment:** Hanya lokal/demo tugas atau di-deploy ke server cloud?
