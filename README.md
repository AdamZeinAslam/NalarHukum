# NalarHukum — Asisten Penelaahan Putusan Pidana Berbasis Machine Learning Ensemble

Aplikasi penelaahan dokumen perkara pidana umum Indonesia berbasis NLP dan Machine Learning. Mengurai naskah putusan ke **11 struktur anotasi XML (NalarHukum)** dan mengestimasi **lama hukuman penjara (bulan)** menggunakan model **Ensemble Blending Stacking `V11_3way246`** yang dilatih pada 21.903 dokumen putusan Pengadilan Negeri se-Indonesia.

> **Disclaimer:** Hasil prediksi bersifat estimasi/referensi penelaahan putusan dan **tidak menggantikan** kewenangan maupun pertimbangan hakim.

---

## 1. Arsitektur & Performa Model

Pipeline inferensi menggunakan pendekatan multi-level ensemble dengan metrik evaluasi aktual (*hold-out test set* 2.185 perkara):

- **Model Terbaik:** `V11_3way246` (Blend Stacking v2, v4, v6)
- **MAE:** **6.346 bulan** (Peningkatan drastis vs Baseline 13.888 bulan)
- **RMSE:** **10.571 bulan** (vs Baseline 21.290 bulan)
- **R² Score:** **0.899** (vs Baseline 0.609)
- **Pipeline Fitur:**
  - 140.000 n-gram TF-IDF (80k kata + 60k karakter)
  - Dekomposisi TruncatedSVD (384 & 512 komponen)
  - 54 Handcrafted Legal Features (pasal, uang, gram narkotika, pemberat/peringan)
  - 13 Base Model (XGBoost, LightGBM, CatBoost, ExtraTrees, Ridge, LinearSVR)
  - Meta-Learners Ridge ($\alpha=30$ dan $\alpha=100$)

> **Catatan Transparansi Riset:** Sebanyak 33.64% dokumen perkara dalam data latih memuat indikator frasa amar ("mengadili" / "menjatuhkan pidana"). Model ini bekerja optimal untuk penelaahan dokumen utuh, bukan estimasi murni pra-putusan.

---

## 2. Cara Menjalankan Aplikasi

### Opsi A — Jalankan Sekaligus (Satu Perintah)
Buka PowerShell dari direktori utama dan jalankan:
```powershell
.\run.ps1
```
Skrip otomatis menyalakan:
- Backend FastAPI di `http://127.0.0.1:8000`
- Web Dashboard di `http://127.0.0.1:5173/login.html`

---

### Opsi B — Jalankan Manual

#### 1. Menjalankan Backend Server (FastAPI)
```powershell
# Aktifkan virtual environment
.\server\.venv\Scripts\Activate.ps1

# Jalankan server
cd server
uvicorn main:app --host 127.0.0.1 --port 8000
```
- API Health: `http://127.0.0.1:8000/health`
- API Metrics: `http://127.0.0.1:8000/metrics`
- Swagger Docs: `http://127.0.0.1:8000/docs`

#### 2. Menjalankan Web Client (Frontend)
Buka terminal baru:
```powershell
cd "Tugas Pak adri"
python -m http.server 5173
```
Buka browser di `http://localhost:5173/login.html`.

---

## 3. Akun Pengguna Demo

| Peran | Email | Kata Sandi | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@nalarhukum.id` | `admin123` | Seluruh fitur + kelola user + audit log |
| **Peneliti** | `peneliti@nalarhukum.id` | `riset123` | Prediksi, dataset explorer, evaluasi, ekspor |
| **QA** | `qa@nalarhukum.id` | `qa12345` | Prediksi, dataset, evaluasi (tanpa ekspor) |
| **Viewer** | `viewer@nalarhukum.id` | `view123` | Hanya baca: dashboard, dataset, dokumentasi |

---

## 4. Struktur Direktori Proyek

```
NalarHukum/
├── server/                     # Backend Machine Learning Service (FastAPI)
│   ├── .venv/                  # Virtual environment Python 3.13
│   ├── config.py               # Konfigurasi runtime & CORS
│   ├── schemas.py              # Skema kontrak data Pydantic
│   ├── preprocess.py           # Ekstraksi fitur teks & matriks 13 komponen
│   ├── model_service.py        # ModelRegistry dengan Loader Bertingkat (Tier 1-3)
│   ├── metrics_service.py      # Pengurai telemetri nyata (metrics.json)
│   ├── main.py                 # Endpoint /health, /metrics, /predict
│   ├── requirements.txt        # Dependensi ter-pin (scikit-learn 1.6.1, xgboost 2.1.4, dll.)
│   ├── tests/                  # Pengujian otomatis (Pytest)
│   └── tools/                  # Script audit artefak & generator metadata
├── Tugas Pak adri/             # Web Client (Vanilla JS SPA)
│   ├── login.html              # Halaman autentikasi demo
│   ├── index.html              # Antarmuka utama dashboard & penelaahan
│   └── src/
│       ├── config.js           # Konfigurasi koneksi API backend & fallback
│       ├── metrics.js          # Client telemetri evaluasi model
│       ├── engine.js           # NLP parser + async REST predictor + auto-fallback
│       ├── app.js              # State manager, visualisasi grafik, router
│       ├── data.js             # 10 data perkara demo & baseline metrik
│       └── styles.css          # Desain sistem Legal Tech
├── PRD.md                      # Dokumen Kebutuhan Produk (PRD)
├── run.ps1                     # Skrip peluncuran otomatis Windows
└── README.md                   # Dokumentasi proyek
```

---

## 5. Fitur Ketahanan & Fallback Bertingkat
1. **Tier 1 (`full_stacking`)**: Model ensemble blend lengkap `V11_3way246` (MAE 6.35 bln).
2. **Tier 2 (`stacking_v2`)**: Fallback hemat memori jika SVD2/Tuntutan tidak tersedia (MAE 6.41 bln).
3. **Tier 3 (`single_model`)**: Inferensi cepat single LightGBM / XGBoost.
4. **Graceful Offline Fallback**: Jika server backend dimatikan, web otomatis beralih menggunakan mesin simulasi aturan lokal tanpa menghentikan pengalaman pengguna (badge UI otomatis berubah menjadi *Simulasi Offline*).
