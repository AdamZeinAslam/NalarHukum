# NalarHukum

**Asisten analisis putusan pidana Indonesia.** NalarHukum membaca naskah putusan, mengenali pasal dan unsur hukumnya, lalu memberi **estimasi lama pidana (bulan)** dengan batas bawah/atas, alasan singkat, dan **koridor ancaman pasal** dari undang-undang.

> **Penting:** NalarHukum hanya alat bantu penelaahan. Hasilnya estimasi, **bukan** pengganti pertimbangan atau putusan hakim.

**Demo:** frontend `https://nalarhukum.vercel.app` · backend `https://nalarhukum-backend.vercel.app/docs`

---

## 1. Latar Belakang

Hakim dan jaksa di Indonesia menangani ribuan perkara setiap tahun. Sebelum menjatuhkan putusan, mereka harus membaca satu naskah putusan yang panjang (rata-rata **1.870 kata** per dokumen) dan membandingkannya dengan tuntutan jaksa serta putusan perkara lain yang mirip.

Dua masalah muncul dari proses ini:

1. **Waktu baca besar.** Membaca dan membandingkan setiap naskah secara manual memakan waktu.
2. **Tidak ada patokan angka.** Tidak ada alat bantu yang menunjukkan "kasus seperti ini biasanya diputus berapa bulan, dan pasalnya membolehkan berapa lama".

NalarHukum dibuat untuk dua hal itu: **meringkas isi naskah** dan **memberi patokan angka yang bisa dipertanggungjawabkan**, lengkap dengan dasar pasalnya. Penelitian ini juga adalah tugas akademik, sehingga setiap angka dan batasan ditulis terbuka, termasuk kelemahannya.

**Rumusan masalah**

- Bagaimana mengubah naskah putusan berbahasa Indonesia yang panjang dan tidak beraturan menjadi data terstruktur?
- Teknik apa yang paling tepat untuk memperkirakan lama pidana dari teks hukum berbahasa Indonesia?
- Bagaimana menjaga agar angka prediksi tetap masuk akal dan tidak melanggar batas pasal?
- Bagaimana menyajikan hasil itu agar mudah dipahami orang yang bukan ahli mesin?

---

## 2. Keputusan Teknis Utama (dan Alasannya)

### 2.1 Model: LLM + Guardrail Hukum, dengan ensemble ML sebagai pembanding

Ini keputusan yang paling sering ditanyakan, jadi ditulis lengkap.

**Pendekatan pertama (v1): ensemble machine learning klasik.**

Pipeline v1 memakai TF-IDF 140.000 n-gram, dekomposisi SVD 384/512 dimensi, 54 fitur hukum buatan tangan, lalu **13 model dasar** (XGBoost, LightGBM, CatBoost, ExtraTrees, Ridge, SVR) yang digabung lagi oleh tiga meta-model (stacking v2, v4, v6). Hasil akhirnya adalah rata-rata berbobot:

```
ŷ = 0,48 · ŷ_v2 + 0,36 · ŷ_v4 + 0,16 · ŷ_v6
```

Di data uji (2.185 perkara) hasilnya bagus:

| Metrik | V11_3way246 (ensemble) | Baseline XGBoost |
| :--- | :---: | :---: |
| MAE (bulan) | **6,346** | 13,888 |
| RMSE (bulan) | **10,571** | 21,290 |
| R² | **0,899** | 0,609 |

**Kenapa v1 akhirnya diganti.** Saat diuji pada 5 kasus bersih (teks dakwaan tanpa kalimat amar putusan), selisih rata-ratanya melonjak menjadi **21,92 bulan**:

| Kasus | Tuntutan JPU | Vonis riil | Prediksi v1 | Selisih |
| :--- | :---: | :---: | :---: | :---: |
| NH-001 Pencurian | 18 bln | 12 bln | 40,9 bln | +28,9 |
| NH-003 Narkotika | 72 bln | 60 bln | 77,5 bln | +17,5 |
| NH-005 Penipuan | 24 bln | 18 bln | 24,0 bln | +6,0 |
| NH-009 Korupsi | 60 bln | 48 bln | 19,1 bln | −28,9 |
| NH-010 Pembunuhan | 108 bln | 96 bln | 124,3 bln | +28,3 |

Penyebabnya tiga:

1. **Data bocor (leakage).** **33,64%** dokumen latih (7.368 dokumen) memuat frasa amar seperti *"mengadili"* dan *"menjatuhkan pidana"*. Model jadi belajar membaca kalimat vonis, bukan menilai perkara. Saat kalimat itu tidak ada, model salah.
2. **Makna teks hilang.** TF-IDF + SVD hanya menangkap **26,06%** varians data. Model tidak tahu bedanya "5 gram sabu" dan "500 gram sabu", atau "kerugian Rp 50 juta" dan "Rp 50 miliar", karena angka-angka itu hanya jadi potongan kata.
3. **IndoBERT tidak cukup.** Rata-rata naskah 1.870 kata, sedangkan batas IndoBERT 512 token. Sekitar 80% naskah terpotong. Hasil latihannya `val_R² = −0,013`, artinya tidak lebih baik daripada menebak rata-rata.

**Pendekatan kedua (v2, dipakai sekarang): penalaran bahasa + aturan hukum.**

Model tidak lagi menebak angka dari pola kata. Alurnya:

1. Sistem mengekstrak entitas hukum secara lokal: pasal, tuntutan jaksa, berat narkotika (gram), kerugian (Rupiah), faktor memberatkan/meringankan.
2. **LLM** (Gemini, `temperature = 0`, output JSON sesuai skema) membaca naskah dan memberi estimasi awal **beserta alasan hukumnya**. LLM dipilih karena bisa memahami konteks panjang dan kalimat hukum yang tidak baku, hal yang gagal dilakukan TF-IDF maupun IndoBERT.
3. Hasil LLM **tidak dipakai mentah**. Modul aturan pasal mengoreksinya ke koridor undang-undang: minimal dan maksimal pidana per pasal, rasio lazim vonis terhadap tuntutan (68–85%), batas minimum khusus, dan clip 0,2–240 bulan.

**Alasan memakai LLM:**

- Naskah putusan panjang dan berbahasa hukum. Model statistik berbasis frekuensi kata kehilangan makna; LLM tidak.
- LLM bisa **menjelaskan** dasar angkanya, bukan hanya memberi angka.
- Perlu waktu pengembangan singkat tanpa melatih ulang model besar di GPU.
- Bisa diganti penyedia (Gemini → Groq) tanpa mengubah kontrak API.

**Alasan tetap memakai guardrail aturan:**

- LLM bisa berhalusinasi pasal atau memberi angka di luar batas UU. Aturan pasal menahannya.
- Hasilnya jadi dapat diaudit: setiap angka punya batas bawah dan atas dari pasal.
- Bila kedua API mati, sistem tetap jalan dengan mesin kalibrasi lokal. Tidak ada layar kosong.

**Kenapa tidak sekadar memakai ChatGPT?** NalarHukum menambatkan jawaban pada tabel pasal yang eksplisit, menyimpan cache agar hasil deterministik, dan memberi batas angka yang bisa diperiksa. Jawaban LLM lepas tidak punya tiga hal itu.

### 2.2 Tiga tingkat ketahanan (fallback)

| Tingkat | Mesin | Kapan aktif | Sifat |
| :--- | :--- | :--- | :--- |
| 1 | **Gemini** (`gemini-3.5-flash`, fallback `-lite`) | Kunci API tersedia | Penalaran utama, JSON terstruktur |
| 2 | **Groq** (`openai/gpt-oss-120b`, fallback `-20b`) | Gemini gagal, kena limit, atau timeout | Jalur cepat pengganti |
| 3 | **Kalibrasi hukum lokal** | Kedua API mati / kunci kosong | Tetap memberi estimasi dari aturan pasal |

Ada juga **cache deterministik** (memori + SQLite). Naskah yang sama selalu menghasilkan angka yang sama, dan kuota API tidak terbuang.

### 2.3 Guardrail pasal

`server/pasal_rules.py` memuat tabel pasal yang dipakai sehari-hari:

- **KUHP:** 362, 363, 365 (pencurian), 351/353/354 (penganiayaan), 338/340 (pembunuhan), 372/374 (penggelapan), 378/263 (penipuan), 170, 303, 310, 311, 335, 368, 285, 289, dan lain-lain.
- **UU Narkotika 35/2009:** 111, 112, 113, 114, 115, 127 (dengan aturan ambang gram).
- **UU Tipikor 31/1999 jo. 20/2001:** Pasal 2, 3, 5, 11, 12.
- **UU khusus:** PKDRT 44, ITE 27/28, Perlindungan Anak 81/82, TPKS 6, LLAJ 310, Darurat 12/1951.

Setiap entri berisi `min_bulan`, `max_bulan`, penanda *minimum khusus*, rasio lazim terhadap tuntutan, dan dasar estimasi. Angka akhir selalu dipotong ke rentang 0,2–240 bulan.

---

## 3. Arsitektur

```
┌──────────────────────────────┐        ┌────────────────────────────────────┐
│  Website/  (SPA, vanilla JS) │  HTTPS │  server/  (FastAPI)                │
│  login → dashboard → analisis│ ─────► │  /health  /metrics  /predict       │
│  explorer · evaluasi · audit │ ◄───── │                                    │
└──────────────────────────────┘  JSON  └───────────────┬────────────────────┘
                                                        │
                              ┌─────────────────────────┼──────────────────────┐
                              ▼                         ▼                      ▼
                      Gemini API (utama)        Groq API (cadangan)   Aturan pasal lokal
                                                                      (guardrail + fallback)
```

**Alur satu prediksi:**

1. Pengguna menempel naskah atau memilih contoh putusan.
2. Frontend kirim `POST /predict` berisi teks dan tuntutan (opsional).
3. Backend membersihkan teks, mengambil bagian dakwaan/fakta/pertimbangan dari tag XML bila ada.
4. Regex mengekstrak pasal, gram narkotika, kerugian Rupiah, tuntutan, faktor memberatkan/meringankan.
5. Cache dicek. Bila belum ada, Gemini dipanggil, lalu Groq bila perlu.
6. Guardrail mengoreksi angka ke koridor pasal dan jangkar tuntutan.
7. Backend mengembalikan angka, rentang, keyakinan, alasan, fitur penyumbang, koridor UU, dan penyedia yang dipakai.
8. UI menampilkan hasil; badge menunjukkan mesin mana yang menjawab.

**Struktur folder**

```
NalarHukum/
├── server/                 # Backend FastAPI
│   ├── main.py             # Endpoint /health, /metrics, /predict
│   ├── model_service.py    # Registry model + pemilihan tier
│   ├── llm_predictor.py    # Gemini → Groq → aturan lokal, cache, guardrail
│   ├── pasal_rules.py      # Tabel pasal, ekstraksi gram/Rupiah, kalibrasi
│   ├── preprocess.py       # Parser 11 tag XML, pembersihan teks
│   ├── metrics_service.py  # Telemetri evaluasi dari metrics.json
│   ├── schemas.py          # Kontrak I/O (Pydantic)
│   ├── tests/              # pytest: health, kontrak, paritas
│   └── requirements.txt
├── Website/                # Frontend statis, tanpa build step
│   ├── index.html · login.html
│   └── src/                # config, auth, data, engine, app, metrics, hero, styles
├── PRD.md · PRD_V2_UPGRADE.md · UIUX_REDESIGN_GUIDE.md
├── LAPORAN.md              # Laporan lengkap untuk dosen
└── README.md
```

---

## 4. Fitur

| Modul | Isi |
| :--- | :--- |
| **Masuk & peran** | Login, daftar akun, sesi "ingat saya", 4 peran (Admin, Peneliti, QA, Viewer) dengan menu dan tombol yang disaring sesuai izin. |
| **Dashboard** | Kartu metrik, distribusi lama hukuman, perbandingan model, langkah cepat. |
| **Analisis & Prediksi** | Tempel naskah atau unggah `.txt`/`.xml`, pilih contoh putusan, isi tuntutan, jalankan prediksi. |
| **Hasil** | Angka bulan + konversi tahun/bulan, rentang, bar keyakinan, koridor pasal UU, alasan, faktor memberatkan/meringankan, kutipan kalimat penting, perbandingan dengan tuntutan. |
| **Contoh Putusan** | Tabel interaktif 10 perkara, filter, modal detail 11 tag XML. |
| **Evaluasi & Model** | MAE/RMSE/R², tabel perbandingan model, scatter aktual vs prediksi, catatan audit leakage. |
| **Panduan & Metodologi** | Penjelasan 11 tag XML, alur mesin, batasan. |
| **Audit Log** | Catatan login, prediksi, ekspor, ubah peran (khusus Admin, maks 300 entri). |
| **Ekspor** | Unduh hasil analisis dan laporan sebagai JSON/PDF (Admin & Peneliti). |

**Akun demo**

| Peran | Email | Kata sandi |
| :--- | :--- | :--- |
| Admin | `admin@nalarhukum.id` | `admin123` |
| Peneliti | `peneliti@nalarhukum.id` | `riset123` |
| QA | `qa@nalarhukum.id` | `qa12345` |
| Viewer | `viewer@nalarhukum.id` | `view123` |

> Autentikasi ini **demo sisi klien** (localStorage). Untuk produksi, ganti dengan backend + `bcrypt`/`argon2` dan token `HttpOnly`. Validasi izin wajib diulang di server.

---

## 5. Desain UI/UX

Tujuannya satu: **pengguna bukan programmer harus paham hasilnya dalam beberapa detik.**

- **Warna.** Navy tua (`#0B1B33`) untuk kesan wibawa hukum, emas (`#C6A14A`) sebagai aksen kehormatan, krem (`#F7F3E9`) sebagai latar agar nyaman dibaca lama. Hijau untuk aman/aktif, kuning untuk peringatan/simulasi, merah untuk galat.
- **Susunan.** Navigasi dua lapis: menu utama (Dashboard, Analisis, Contoh Putusan) dan menu pendukung (Evaluasi, Panduan, Audit). Pengguna awam tidak dipaksa melihat menu teknis lebih dulu.
- **Satu angka utama.** Hasil prediksi menampilkan **satu angka besar** (bulan) dan konversi tahun/bulan, bukan tabel penuh. Angka pendukung muncul setelahnya.
- **Transparansi sumber.** Badge selalu menyebut mesin yang menjawab: Gemini, Groq, atau mesin lokal. Pengguna tahu tingkat keandalan hasil.
- **Kejujuran batas.** Setiap hasil menyertakan rentang, skor keyakinan, dan koridor pasal. Tidak ada angka tanpa ketidakpastian.
- **Peringatan tetap terlihat.** Catatan "bukan pengganti putusan hakim" ditempatkan di atas konten, bukan disembunyikan di footer.
- **Aksesibilitas.** Kontras tinggi, target sentuh minimal 42 px, label ARIA pada navigasi dan tombol ikon, fokus keyboard terlihat.
- **Tampilan ponsel.** Di layar ≤ 640 px tabel diubah menjadi **kartu bertumpuk** dengan label per kolom (lewat atribut `data-label`), tombol aksi menjadi selebar layar, dan tidak ada gulir horizontal. Aturan ini berada di satu blok media query, sehingga tablet dan desktop tidak berubah.
- **Tanpa build step.** HTML + CSS + JavaScript biasa. Situs cepat dimuat dan mudah diperiksa dosen atau penguji.

---

## 6. Menjalankan Proyek

### Cara cepat (Windows)

```powershell
.\run.ps1
```

Skrip menyalakan backend `http://127.0.0.1:8000` dan membuka frontend `http://127.0.0.1:5173/login.html`.

### Manual

```powershell
# 1. Backend
cd server
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000

# 2. Frontend (terminal lain)
cd Website
python -m http.server 5173 --bind 127.0.0.1
```

Buka `http://127.0.0.1:5173/login.html`. Gunakan server lokal, bukan `file://`, karena autentikasi memakai `localStorage`.

### Kunci API (opsional)

Salin `server/.env.example` menjadi `server/.env`, lalu isi bila ingin memakai LLM:

```
GEMINI_API_KEY=...
GROQ_API_KEY=...
```

Tanpa kunci, sistem tetap berjalan memakai mesin kalibrasi hukum lokal. **Jangan commit berkas `.env`.**

---

## 7. API

| Endpoint | Fungsi |
| :--- | :--- |
| `GET /health` | Status server, tier aktif, penyedia AI yang hidup, audit artefak |
| `GET /metrics` | MAE, RMSE, R², tabel perbandingan, audit leakage |
| `POST /predict` | Estimasi lama pidana |

```http
POST /predict
Content-Type: application/json

{ "text": "Naskah putusan ...", "tuntutan_bulan": 18 }
```

```json
{
  "months": 60.5,
  "low": 52.0,
  "high": 69.0,
  "margin": 8.5,
  "confidence": 84,
  "crimeType": "Narkotika",
  "tuntutan": 72,
  "reasoning": "Estimasi mengacu pada Pasal 114 UU 35/2009 ...",
  "statutoryBounds": { "pasal": "114", "minMonths": 60, "maxMonths": 240 },
  "features": [{ "name": "Jangkar Tuntutan JPU", "delta": 4.2, "kind": "tuntutan" }],
  "aggravating": ["..."],
  "mitigating": ["..."],
  "source": "model",
  "providerUsed": "gemini",
  "tier": "llm_hybrid",
  "latencyMs": 1830.4
}
```

Dokumentasi interaktif: `/docs`.

---

## 8. Deployment

Dua proyek Vercel terpisah:

| Proyek | Root Directory | Preset | Catatan |
| :--- | :--- | :--- | :--- |
| `nalarhukum-backend` | `server` | FastAPI | Tambah env `GEMINI_API_KEY`, `GROQ_API_KEY` |
| `nalarhukum` | `Website` | Other | Tanpa build command, tanpa env |

`Website/src/config.js` menyimpan `API_BASE` yang menunjuk ke domain backend. Artefak model besar tidak ikut di-deploy; mode hybrid tidak membutuhkannya.

---

## 9. Batasan

- Prediksi adalah estimasi statistik, bukan putusan.
- Sebagian data latih v1 memuat frasa amar putusan (33,64%). Karena itu angka MAE 6,346 hanya berlaku untuk **naskah putusan utuh**, bukan vonis pra-putusan.
- Mode hybrid bergantung pada API eksternal. Ada fallback lokal, tetapi mutunya lebih rendah.
- Autentikasi demo menyimpan data di browser, belum aman untuk produksi.
- Belum ada putusan pengadilan yang menjadi acuan hukum atas hasil ini.

**Etika.** Data putusan berasal dari Direktori Putusan Mahkamah Agung yang bersifat publik. Data pribadi pihak perkara tidak ditampilkan di antarmuka. Aplikasi wajib menampilkan peringatan bahwa hasil bukan keputusan hukum.

---

## 10. Pengujian

```powershell
cd server
.\.venv\Scripts\python.exe -m pytest tests/ -v
```

Mencakup kesehatan server, kesesuaian skema input/output, dan paritas prediksi terhadap sampel data uji. Pengujian antarmuka dilakukan dengan jsdom (37 pemeriksaan: branding, autentikasi & izin, alur prediksi, ekspor, filter).

---

## 11. Dokumentasi Lain

- [`LAPORAN.md`](LAPORAN.md) — laporan lengkap untuk dosen: latar belakang, metodologi, alasan pemilihan model, desain UI/UX, hasil, dan kesimpulan.
- [`PRD.md`](PRD.md) — kebutuhan produk integrasi model ML.
- [`PRD_V2_UPGRADE.md`](PRD_V2_UPGRADE.md) — rencana peningkatan v2.
- [`UIUX_REDESIGN_GUIDE.md`](UIUX_REDESIGN_GUIDE.md) — batas aman perubahan antarmuka.

---

*NalarHukum · Prototipe riset NLP hukum Indonesia · 2026*
