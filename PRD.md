# Product Requirement Document (PRD)
## Integrasi Model Machine Learning ke Website NalarHukum

- **Versi Dokumen:** 1.0.0
- **Status:** Menunggu Persetujuan (Ready for Execution)
- **Target Sistem:** NalarHukum Web (`Tugas Pak adri/`) & Machine Learning Engine
- **Model Target:** Ensemble Blending Stacking `V11_3way246` (MAE 6.35 bulan, R² 0.899)
- **Tanggal:** 30 November 2026

---

## 1. Ringkasan Eksekutif & Latar Belakang

### 1.1 Latar Belakang
Aplikasi **NalarHukum** saat ini merupakan antarmuka web statis (*Single Page Application*) yang mengurai dokumen perkara pidana ke 11 tag XML dan mengestimasi vonis masa tahanan. Namun, logika inferensi di berkas `src/engine.js` saat ini masih menggunakan fungsi heuristik berbasis aturan (*heuristic mock/simulation*), dan angka evaluasi di `src/data.js` masih berupa angka rekaan (*mock telemetry Indo-LegalBERT FT*).

Di sisi lain, telah tersedia pipeline machine learning nyata yang telah dilatih secara ekstensif pada **21.903 data putusan perkara pidana Indonesia** dengan 41 berkas artefak lengkap di `nalarhukum_artifacts/artifacts/`. Pipeline ini menggunakan kombinasi ekstraksi teks TF-IDF, dekomposisi SVD, 54 fitur linguistik hukum, model berbasis pohon (XGBoost, LightGBM, CatBoost, ExtraTrees), model linier (Ridge, SVR), hingga *multi-level stacking* dan *blending* (`V11_3way246`) yang mencapai **MAE 6.346 bulan** dan **R² 0.899**.

### 1.2 Tujuan Proyek
1. **Mengintegrasikan Model Nyata:** Membangun *inference server* ringan berbasis **FastAPI** (`server/`) yang memuat pipeline model ensemble nyata dan menyajikan endpoint prediksi `/predict`.
2. **Koneksi Frontend-Backend:** Memodifikasi frontend `NalarHukum` (`Tugas Pak adri/`) agar secara asinkron memanggil API backend, menampilkan hasil prediksi model asli, dan secara otomatis melakukan *graceful fallback* ke simulasi lokal jika server backend tidak aktif.
3. **Pembaruan Telemetri & Metrik Nyata:** Mengganti data evaluasi dummy dengan metrik performa aktual dari berkas `metrics.json` dan tabel perbandingan riil.
4. **Transparansi & Etika AI:** Menampilkan peringatan keterbatasan data (*data leakage audit*) secara transparan di UI, di mana 33.64% dokumen memuat frasa amar putusan, sehingga hasil prediksi adalah referensi analisis putusan utuh dan bukan vonis pra-putusan.

---

## 2. Profil Artefak & Arsitektur Model

### 2.1 Ringkasan Artefak Model (`nalarhukum_artifacts/artifacts/`)
Total terdapat **41 berkas artefak** (ukuran gabungan >1.2 GB), terdiri atas:
- **Feature Extractors & Transformers:**
  - `tfidf_word.joblib` (TF-IDF kosakata dakwaan)
  - `tfidf_char.joblib` (TF-IDF karakter)
  - `svd.joblib` (TruncatedSVD 384 komponen)
  - `svd2_512.joblib` (TruncatedSVD 512 komponen tambahan)
  - `tfidf_tuntutan.joblib` & `svd_tuntutan.joblib` (Pemrosesan riwayat tuntutan)
- **Base Learners (Model Tingkat Pertama):**
  - `xgboost_best.joblib`, `lightgbm_best.joblib`, `catboost_best.joblib`, `extratrees_best.joblib`, `ridge_best.joblib`
  - `xgb_feateng_v2.joblib` (XGBoost dengan 54 fitur linguistik hukum)
  - `xgb_optuna_v2.joblib` (XGBoost hasil tuning Optuna)
  - `xgb_svd768_v2.joblib`, `lgb_svd768_v2.joblib`
  - `ridge_tuntutan.joblib`, `xgb_tuntutan.joblib`
  - `ridge_combined_v4.joblib`, `svr_combined_v4.joblib`
- **Stacking Meta-Learners:**
  - `stacking_v2_final.joblib` (Ridge $\alpha=30$, 5 input dasar)
  - `stacking_v4_final.joblib` (Ridge $\alpha=100$, 13 input model)
  - `stacking_v6.joblib` (Ridge $\alpha=100$, varian SVR)
- **Final Blend Config:**
  - `best_blend_config.joblib` $\rightarrow$ Model `V11_3way246`:
    $$\hat{y}_{\text{final}} = 0.48 \times \hat{y}_{v2} + 0.36 \times \hat{y}_{v4} + 0.16 \times \hat{y}_{v6}$$
- **Data Uji & Ground Truth Parity:**
  - `test_predictions.csv` (2.185 baris data uji untuk validasi numerik)

### 2.2 Diagram Alur Inferensi (Pipeline Inference)

```mermaid
flowchart TD
    subgraph Input["Input Dokumen Putusan"]
        Doc["Naskah Lengkap / Riwayat Dakwaan / Tuntutan"]
    end

    subgraph Preprocessing["Tahap 1: Ekstraksi Fitur"]
        Doc --> TFIDF_W["TF-IDF Word & Char"]
        Doc --> FE54["54 Handcrafted Legal Features"]
        Doc --> TuntutanProc["TF-IDF & SVD Tuntutan"]
        TFIDF_W --> SVD384["SVD 384"]
        TFIDF_W --> SVD512["SVD 512"]
    end

    subgraph BaseLearners["Tahap 2: 13 Base Model Predictions"]
        SVD384 --> Base5["XGB, LGBM, CatBoost, ExtraTrees, Ridge"]
        SVD512 --> SVDModels["XGB_SVD768, LGB_SVD768"]
        FE54 --> FEModels["XGB_FeatEng, XGB_Optuna"]
        TuntutanProc --> TuntutanModels["Ridge_Tuntutan, XGB_Tuntutan, Combined"]
    end

    subgraph MetaEnsemble["Tahap 3: Stacking & Blending"]
        Base5 --> StackV2["Stacking v2 (5 Fitur)"]
        Base5 & SVDModels & FEModels & TuntutanModels --> StackV4["Stacking v4 (13 Fitur)"]
        Base5 & SVDModels & FEModels & TuntutanModels --> StackV6["Stacking v6 (Varian SVR)"]
        
        StackV2 -- "Bobot 0.48" --> Blend["V11_3way246 Blend"]
        StackV4 -- "Bobot 0.36" --> Blend
        StackV6 -- "Bobot 0.16" --> Blend
    end

    subgraph Output["Tahap 4: Post-Processing & API Contract"]
        Blend --> PostProc["Clip (0.2 - 240 Bulan) + Confidence Interval"]
        PostProc --> JSONOut["REST Response (JSON)"]
    end
```

### 2.3 Arsitektur Bertingkat (Tiered Model Fallback)
Untuk memastikan efisiensi memori RAM dan ketahanan server, backend mengimplementasikan **4 Tingkatan (Tier) Pemuatan Model**:

| Tier | Nama Mode | Syarat & Komponen | Latensi / RAM | Penggunaan |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1** | `full_stacking` | Memuat seluruh 20 artefak lengkap (V11_3way246 blend) | ~500-1200ms / ~1.2 GB | Akurasi tertinggi (MAE 6.35 bulan) |
| **Tier 2** | `stacking_v2` | Memuat TF-IDF, SVD384, 5 Base Models, dan Stacking v2 | ~200-400ms / ~500 MB | Fallback cepat jika RAM terbatas |
| **Tier 3** | `single_model` | Memuat TF-IDF, SVD384, dan XGBoost/LightGBM terbaik | ~80-150ms / ~250 MB | Inferensi kilat |
| **Tier 4** | `offline_sim` | Backend tidak aktif $\rightarrow$ Frontend beralih ke simulasi lokal | 0ms / Browser | Graceful degradation di sisi klien |

---

## 3. Desain Arsitektur & Spesifikasi Komponen

### 3.1 Struktur Direktori Proyek
```
NalarHukum/
├── artifacts/                  # Artefak esensial atau symlink / env referensi
│   ├── model_meta.json         # Metadata urutan fitur, koefisien, dan versi (baru)
│   └── parity_sample.csv       # 20-50 sampel data uji untuk verifikasi (baru)
├── server/                     # Backend Inference Service (FastAPI) (baru)
│   ├── .env.example            # Konfigurasi port, host, ARTIFACTS_DIR
│   ├── config.py               # Settings (Pydantic / python-dotenv)
│   ├── main.py                 # FastAPI app, CORS, lifespans, router
│   ├── schemas.py              # Pydantic schemas (PredictRequest, Response, Health, Metrics)
│   ├── preprocess.py           # Pembersihan teks, 54 legal features, pembentukan matriks fitur
│   ├── model_service.py        # ModelRegistry, tiered loader, run_inference()
│   ├── metrics_service.py      # Pengurai metrics.json dan comparison CSV
│   ├── requirements.txt        # Dependensi ter-pin (scikit-learn==1.6.1, xgboost, dll.)
│   ├── run.ps1                 # Script start backend lokal Windows
│   ├── tests/                  # Unit test & parity test
│   │   ├── test_health.py      # Tes endpoint kesehatan
│   │   ├── test_contract.py    # Tes kesesuaian schema input/output
│   │   └── test_parity.py      # Tes deviasi MAE vs test_predictions.csv (toleransi <= 1 bulan)
│   └── tools/                  # Script helper/audit
│       ├── inspect_artifacts.py# Verifikasi koefisien dan input feature dimension
│       └── make_model_meta.py  # Ekstraksi metadata model ke model_meta.json
├── Tugas Pak adri/             # Web Client (SPA)
│   ├── index.html              # Penambahan skrip config & metrics, banner leakage
│   ├── login.html              # Halaman masuk & autentikasi
│   ├── src/
│   │   ├── config.js           # Konfigurasi endpoint API & mode offline (baru)
│   │   ├── metrics.js          # Fetching metrik nyata dari server + caching (baru)
│   │   ├── engine.js           # Modifikasi predictSentence() menjadi async fetch + fallback
│   │   ├── app.js              # Penyesuaian await hasil prediksi & badge status server
│   │   ├── data.js             # Pembaruan metrik evaluasi model sesuai performa nyata
│   │   └── styles.css          # Styling tambahan badge "Model AI" vs "Simulasi"
└── README.md                   # Petunjuk instalasi dan operasional terpadu
```

### 3.2 Strategi Ukuran Berkas & Git
- Berkas artefak berukuran besar (`extratrees_best.joblib` 398 MB, `svd2_512.joblib` 287 MB, `svd.joblib` 215 MB) **tidak akan di-commit ke Git biasa**.
- Backend menggunakan variabel lingkungan `ARTIFACTS_DIR` yang secara default mengarah ke lokasi lokal pengguna:
  `C:\Users\Asus ExpertBook\Downloads\nalarhukum_artifacts\artifacts`
- Berkas `.gitignore` akan ditambahkan untuk mengabaikan `*.joblib`, `*.npz`, `server/.venv/`, dan `__pycache__/`.

---

## 4. Spesifikasi Kontrak Antarmuka (API Contract)

### 4.1 `GET /health`
Mengembalikan status kesiapan server, tier aktif, dan deteksi keberadaan berkas artefak.
- **Respons (200 OK):**
```json
{
  "status": "ok",
  "tier": "full_stacking",
  "model_version": "V11_3way246",
  "sklearn_version": "1.6.1",
  "artifacts": {
    "total_found": 20,
    "total_missing": 0,
    "missing_files": []
  },
  "warnings": [
    "Model dilatih dengan riwayat_dakwaan yang memuat 33.64% frasa amar putusan (leakage warning)."
  ]
}
```

### 4.2 `GET /metrics`
Mengembalikan data telemetri nyata untuk ditampilkan di halaman Evaluasi Model & Dashboard.
- **Respons (200 OK):**
```json
{
  "best_model": "V11_3way246",
  "test_metrics": {
    "mae_bulan": 6.346,
    "rmse_bulan": 10.571,
    "r2": 0.899
  },
  "comparison_table": [
    { "model": "V11_3way246", "mae": 6.346, "rmse": 10.571, "r2": 0.899, "type": "Ensemble Blend" },
    { "model": "Stacking_v2_FINAL", "mae": 6.411, "rmse": 10.774, "r2": 0.895, "type": "Stacking" },
    { "model": "XGBoost_Baseline", "mae": 13.888, "rmse": 21.290, "r2": 0.609, "type": "Single Model" }
  ],
  "leakage_audit": {
    "suspect_documents_pct": 33.64,
    "warning": "Gunakan sebagai estimasi berbasis dokumen utuh."
  }
}
```

### 4.3 `POST /predict`
Endpoint utama inferensi vonis hukuman pidana.
- **Request Body:**
```json
{
  "text": "Menyatakan Terdakwa terbukti secara sah dan meyakinkan bersalah melakukan tindak pidana pencurian dalam keadaan memberatkan...",
  "tuntutan_bulan": 18,
  "options": {
    "explain": true
  }
}
```
- **Respons (200 OK):**
```json
{
  "months": 14.5,
  "low": 10.8,
  "high": 18.2,
  "margin": 3.7,
  "confidence": 89,
  "crimeType": "Pencurian",
  "crimeScore": 2,
  "words": 420,
  "tuntutan": 18,
  "features": [
    { "name": "Baseline jenis pidana — Pencurian", "delta": 12.0, "kind": "base" },
    { "name": "Faktor memberatkan (2 indikator)", "delta": 3.1, "kind": "agg" },
    { "name": "Faktor meringankan (2 indikator)", "delta": -2.2, "kind": "mit" },
    { "name": "Model Ensemble Meta-Learner Adjustment", "delta": 1.6, "kind": "ensemble" }
  ],
  "aggravating": ["meresahkan", "berulang"],
  "mitigating": ["sopan", "mengakui"],
  "highlights": [
    "Terdakwa mengambil barang milik korban tanpa izin",
    "Terdakwa bersikap sopan selama persidangan"
  ],
  "source": "model",
  "modelVersion": "V11_3way246",
  "tier": "full_stacking",
  "latencyMs": 312,
  "computeMs": 28.4
}
```

---

## 5. Rencana Perubahan Frontend (`Tugas Pak adri/`)

1. **`src/config.js` (Berkas Baru):**
   - Mendefinisikan `window.NALAR_CONFIG = { API_BASE: "http://localhost:8000", TIMEOUT_MS: 5000, FORCE_OFFLINE: false }`.
2. **`src/engine.js` (Modifikasi Asinkron):**
   - Mengubah `predictSentence(text, opts)` menjadi fungsi `async`.
   - Menggunakan `fetch()` dengan `AbortController` (timeout 4 detik).
   - Jika fetch berhasil dan valid $\rightarrow$ kembalikan respon dengan `source: "model"`.
   - Jika server mati/gagal/timeout $\rightarrow$ lakukan fallback ke simulasi heuristik lokal dengan `source: "simulation"`.
3. **`src/app.js` (Modifikasi Penanganan UI):**
   - Menggunakan `await LawEngine.predictSentence(...)`.
   - Menambahkan badge status di kartu hasil prediksi:
     - 🟢 **Model AI Aktif (V11_3way246)** jika `source === "model"`.
     - 🟡 **Simulasi Offline (Aturan Heuristik)** jika `source === "simulation"`.
   - Menambahkan catatan peringatan data leakage di modal/panel info evaluasi.
4. **`src/data.js` & `src/metrics.js`:**
   - Memperbarui tabel metrik evaluasi model di tab Evaluasi & Laporan agar menampilkan data nyata V11_3way246 vs Stacking vs Baseline.
5. **`index.html`:**
   - Menyisipkan `<script src="src/config.js"></script>` dan `<script src="src/metrics.js"></script>`.

---

## 6. Rencana Pengujian & Kriteria Keberhasilan (Acceptance Criteria)

### 6.1 Kriteria Pengujian (Quality Assurance)
1. **Parity Testing (`server/tests/test_parity.py`):**
   - Menguji prediksi model server terhadap 20 baris dari `test_predictions.csv`.
   - Deviasi prediksi harus konsisten dalam batas toleransi MAE $\le 1.0$ bulan.
2. **Contract Testing (`server/tests/test_contract.py`):**
   - Memastikan seluruh field yang diharapkan UI (`months`, `low`, `high`, `features`, `highlights`, dll.) tersedia dan bertipe data benar.
3. **Graceful Fallback Testing:**
   - Jalankan frontend tanpa menjalankan server $\rightarrow$ aplikasi tetap harus dapat memprediksi naskah dalam mode simulasi tanpa error layar putih/freeze.
   - Nyalakan server backend $\rightarrow$ aplikasi otomatis beralih menggunakan prediksi model nyata.
4. **10 Dokumen Sampel Uji (`NH-001` s/d `NH-010`):**
   - Verifikasi prediksi untuk semua sampel bawaan berjalan lancar dan menghasilkan durasi hukuman yang masuk akal.

### 6.2 Checklist Selesai (Definition of Done)
- [ ] Backend FastAPI berjalan di `http://localhost:8000` dengan endpoint `/health`, `/metrics`, dan `/predict`.
- [ ] Model berhasil dimuat (minimal Tier 2, ideal Tier 1) menggunakan Python 3.13 venv.
- [ ] Uji parity lulus terhadap data uji sebenarnya.
- [ ] Frontend berhasil terhubung ke backend dan menampilkan badge sumber prediksi yang sesuai.
- [ ] Metrik evaluasi riil (MAE 6.35, RMSE 10.57, R² 0.899) tampil di halaman evaluasi.
- [ ] Peringatan data leakage (33.64% dokumen) ditampilkan di UI demi integritas akademis.
- [ ] Skrip peluncuran `run.ps1` berfungsi satu kali klik untuk menjalankan server dan frontend.
- [ ] Tidak ada file artefak raksasa (>100 MB) yang ter-commit ke repositori git tanpa LFS.

---

## 7. Rencana Eksekusi Bertahap (Execution Plan)

- **Tahap 1: Setup Lingkungan & Analisis Artefak**
  - Membuat virtual environment Python 3.13 di `server/.venv`.
  - Menginstal dependensi `requirements.txt` (`scikit-learn==1.6.1`, `xgboost`, `lightgbm`, `catboost`, `fastapi`, `uvicorn`, dll.).
  - Menjalankan script inspeksi artefak untuk memvalidasi urutan fitur stacking.
- **Tahap 2: Pembangunan Backend Server**
  - Membuat `config.py`, `schemas.py`, `preprocess.py`, `model_service.py`, `metrics_service.py`, dan `main.py`.
  - Mengimplementasikan loader bertingkat (Tier 1 hingga Tier 3).
- **Tahap 3: Validasi & Pengujian Backend**
  - Menjalankan unit test dan parity test menggunakan `pytest`.
- **Tahap 4: Integrasi Frontend**
  - Membuat `config.js` dan `metrics.js`.
  - Mengadaptasi `engine.js`, `app.js`, `data.js`, dan `index.html`.
  - Menguji alur UI online maupun mode fallback offline.
- **Tahap 5: Dokumentasi & Skrip Otomasi**
  - Menyediakan `server/run.ps1` dan memperbarui `README.md`.
