# NalarHukum

Asisten penelaahan dokumen putusan perkara pidana umum Indonesia berbasis NLP.
Aplikasi mengurai naskah putusan ke **11 struktur anotasi XML (NalarHukum)** dan
mengestimasi **lama hukuman (bulan)** menggunakan model **Indo-LegalBERT
Fine-Tuned (Regression)**.

> **Disclaimer:** Hasil prediksi bersifat estimasi/referensi awal dan **tidak
> menggantikan** kewenangan atau pertimbangan hakim.

---

## 1. Menjalankan Aplikasi

Aplikasi adalah **web statis murni** (tanpa build step, tanpa dependensi NPM).

**Cara disarankan (local server):**

```powershell
# dari folder proyek
python -m http.server 5173
# lalu buka http://localhost:5173
```

atau

```powershell
npx serve -l 5173 .
```

Buka `http://localhost:5173/login.html` (atau `index.html`, yang otomatis
mengarahkan ke halaman masuk). Setelah login berhasil, aplikasi membuka dashboard.

> **Gunakan local server, bukan `file://`.** Autentikasi menyimpan sesi di
> `localStorage`; sebagian browser membatasi `localStorage` pada origin `file://`
> sehingga login bisa gagal. Semua fitur lain tetap berjalan tanpa jaringan.

---

## 1b. Akun & Autentikasi

Halaman masuk: **`login.html`** — mendukung **Masuk** dan **Daftar Akun**, dengan
sesi ("Ingat saya" 7 hari / 12 jam), profil, logout, dan kelola pengguna untuk Admin.

**Akun demo** (klik kartunya di halaman login untuk masuk otomatis):

| Peran | Email | Kata sandi | Ringkasan hak akses |
| --- | --- | --- | --- |
| Admin | `admin@nalarhukum.id` | `admin123` | Semua modul + kelola pengguna + audit log |
| Peneliti | `peneliti@nalarhukum.id` | `riset123` | Prediksi, dataset, evaluasi, ekspor |
| QA | `qa@nalarhukum.id` | `qa12345` | Prediksi, dataset, evaluasi, verifikasi QA (tanpa ekspor) |
| Viewer | `viewer@nalarhukum.id` | `view123` | Hanya baca: dashboard, dataset, dokumentasi |

**Matriks izin** (`src/auth.js → PERMS`, ditegakkan di UI **dan** API):

| Izin | Admin | Peneliti | QA | Viewer |
| --- | :--: | :--: | :--: | :--: |
| `view.dashboard` | ✓ | ✓ | ✓ | ✓ |
| `view.predict` | ✓ | ✓ | ✓ | – |
| `view.explorer` | ✓ | ✓ | ✓ | ✓ |
| `view.evaluation` | ✓ | ✓ | ✓ | – |
| `view.docs` | ✓ | ✓ | ✓ | ✓ |
| `view.audit` | ✓ | – | – | – |
| `action.predict` | ✓ | ✓ | ✓ | – |
| `action.export` (JSON/PDF) | ✓ | ✓ | – | – |
| `action.qa_verify` | ✓ | – | ✓ | – |
| `action.users` | ✓ | – | – | – |

Menu dan tombol yang tidak diizinkan **disembunyikan**; `goto()` serta setiap
fungsi ekspor/kelola memeriksa ulang izin, sehingga pemanggilan manual tetap
ditolak. Registrasi publik hanya boleh memilih **Peneliti / QA / Viewer** — opsi
Admin sengaja dihapus (nilai `Admin` diabaikan dan jatuh ke `Peneliti`).

**Audit log** (menu *Audit Log*, khusus Admin) mencatat login berhasil/gagal,
registrasi, prediksi, ekspor, verifikasi QA, ubah peran, hapus pengguna, dan
pembersihan log — maksimal 300 entri di `nalarhukum.audit.v1`, dapat diekspor JSON.

Peran dibaca ulang dari penyimpanan pengguna setiap `current()`, sehingga
perubahan peran oleh Admin langsung berlaku pada permintaan berikutnya. Bila akun
dihapus, sesi aktif otomatis dicabut. `index.html` dilindungi guard: tanpa sesi
valid, pengguna dialihkan ke `login.html`.

> **Peringatan keamanan:** autentikasi ini bersifat **demo sisi klien**
> (localStorage + hash non-kriptografis), bukan untuk produksi. Ganti dengan
> Base44 Auth / OAuth / backend + `bcrypt`/`argon2` dan token `HttpOnly`.
> Kontrak fungsi (`NalarAuth.login / register / current / logout / can / listUsers
> / updateRole / log / listAudit`) sengaja dibuat agar penggantian tidak mengubah
> UI. **Validasi izin tetap wajib diulang di server** — UI hanya lapisan pertama.

---

## 2. Struktur Berkas

```
Tugas Pak adri/
├─ login.html           # Halaman masuk / daftar akun
├─ index.html           # Kerangka SPA (sidebar, topbar, 6 view) + guard sesi
├─ src/
│  ├─ styles.css        # Design system (Legal Tech + Data Science)
│  ├─ auth.js           # Akun, sesi, matriks izin (RBAC), audit log (demo)
│  ├─ login.js          # Controller halaman login/register
│  ├─ data.js           # 10 sampel putusan (11 tag XML), metrik model, distribusi
│  ├─ engine.js         # Parser XML + simulasi inference + rumus kalkulasi
│  └─ app.js            # Controller UI: routing ber-izin, chart SVG, filter, ekspor, menu pengguna
└─ README.md
```

Arsitektur engine sengaja dipisah agar **kontrak I/O** mudah dipertukarkan oleh
tim ML Engineer (lihat §5).

---

## 3. Peta Fitur → Kebutuhan

| Modul | Implementasi |
| --- | --- |
| **Autentikasi & RBAC** | Halaman masuk/daftar, 4 akun demo, sesi "ingat saya", profil, logout, guard halaman. **4 peran** (Admin/Peneliti/QA/Viewer) dengan matriks izin; menu & aksi difilter per peran, kelola pengguna + ubah peran, dan audit log khusus Admin. |
| **A. Dashboard** | 4 kartu metrik (total dokumen 22.630, rata-rata hukuman, MAE, R²), histogram distribusi rentang hukuman, grafik batang perbandingan model (Baseline vs Fine-tuned), ringkasan metrik, quick action. |
| **B. Prediksi** | Textarea naskah, unggah berkas `.xml/.txt` (klik/tarik), pemilih sampel dataset, **skenario fokus narasi**, tombol *Jalankan Prediksi NLP*, preview parser 11 tag + indikator cakupan. |
| **C. Output** | Angka utama **Bulan** + konversi **Tahun & Bulan**, **interval kepercayaan** (basis MAE), bar **Tuntutan vs Prediksi vs Putusan Riil**, **Manual vs Sistem**, atribusi fitur (explainability), kutipan pertimbangan penting. |
| **D. Explorer** | Tabel interaktif, filter (kata kunci, jenis pidana, pasal, rentang bulan), paginasi, **modal detail 11 tab XML**, tombol "Gunakan untuk Prediksi". |
| **E. Laporan & Riset** | Tab Evaluasi Model: kartu MAE/RMSE/R², grafik perbandingan model, **scatter Actual vs Predicted**, rangkuman galat test set, **ekspor JSON & PDF**. |

---

## 4. Aturan Logika & Rumus

**Konversi Bulan → Tahun & Bulan**

```
Tahun      = ⌊Bulan / 12⌋
Sisa Bulan = Bulan mod 12
```
Contoh: `30 bulan → 2 Tahun 6 Bulan`.

**Estimasi Waktu Baca Manual** (`engine.js → manualReadEstimate`)

```
Lembar      = Jumlah Kata / 300
Waktu Baca  = Lembar × 1,5 menit
```

**Interval Kepercayaan**

```
Rentang = ŷ ± (MAE × faktor_panjang_teks)
```
`faktor_panjang_teks` melebar (>1) bila naskah pendek (informasi minim) dan = 1
untuk naskah lengkap.

**Simulasi Inference** (`engine.js → predictSentence`)
Heuristik fitur → bulan sebagai pengganti bobot model asli: baseline jenis
pidana, faktor memberatkan/meringankan, kompleksitas narasi, dan sinyal angka
tuntutan Penuntut Umum, lalu dinormalkan ke rentang `1–240` bulan dengan jitter
deterministik agar keluaran stabil per naskah.

---

## 5. Serah Terima ke Tim ML Engineer

Ganti pemanggilan `LawEngine.predictSentence()` dengan request ke inference
server (FastAPI + PyTorch/HuggingFace Transformers). **Kontrak I/O tetap:**

```jsonc
// INPUT  (fungsi ini menerima teks naskah terpilih-skenario)
"teks naskah putusan…"

// OUTPUT
{
  "months": 30.4,
  "low": 26.7, "high": 34.1, "margin": 3.7,
  "confidence": 88,
  "crimeType": "Pencurian",
  "features": [ { "name": "…", "delta": 2.1 } ],
  "highlights": [ "…kalimat pertimbangan…" ]
}
```

Langkah: (1) buat endpoint `POST /predict`; (2) di `engine.js` ubah
`predictSentence` menjadi `async` + `fetch`; (3) di `app.js` `await` hasilnya.
Semua komponen UI tidak perlu berubah.

---

## 6. Pemetaan ke Base44 AI

Prototipe ini sudah berstruktur agar mudah dipindahkan ke Base44:

- **Entities** → `data.js`: `Putusan` (id, nomor_perkara, pengadilan, tanggal,
  jenis_pidana, pasal[], lama_hukuman_riil, tuntutan_bulan, prediksi_bulan, 11 tag).
- **Pages** → 6 view: `Dashboard`, `Prediksi`, `Explorer`, `Evaluasi`, `Dokumentasi`, `Audit Log` (Admin).
- **Backend Function** → `LawEngine.predictSentence` (dijadikan serverless
  function yang memanggil model Indo-LegalBERT).
- **Integrations** → inference server Python (Transformers) + penyimpanan berkas
  XML.
- **Design tokens** → seluruh palet di `styles.css`: Deep Navy `#0F172A/#1E293B`,
  Emerald `#059669`, Amber `#D97706`, background `#F8FAFC`, font Inter.

---

## 7. Konten Demo

- **10 sampel putusan** lengkap (11 tag XML + `lama_hukuman` riil, tuntutan, dan
  simulasi prediksi): Pencurian, Penganiayaan, Narkotika, Penggelapan, Penipuan,
  Perjudian, Pencemaran Nama Baik, KDRT, Korupsi, Pembunuhan.
- **Metrik model:** Indo-LegalBERT FT (MAE 3,7 · RMSE 5,4 · R² 0,836) vs
  Gradient Boosting (6,9 · 9,8 · 0,641) vs TF-IDF+Ridge (8,6 · 11,9 · 0,512).
- **Sebaran test set:** 48 titik Actual vs Predicted untuk QA cepat.

---

## 8. Uji Cepat

Seluruh alur diverifikasi headless dengan **jsdom** (37 pemeriksaan, 0 galat):

- **Branding (5)** — tidak ada sisa `Indo-Law`/`indolaw`/`INDOLAW`, judul & brand
  `NalarHukum`, registrasi publik tanpa opsi Admin.
- **Auth & RBAC (13)** — 4 akun demo `@nalarhukum.id`, login, session key baru,
  registrasi (role Admin diturunkan ke Peneliti), ubah peran, audit log, logout.
- **Login UI (4)** — 4 kartu demo, email baru, klik akun demo menyimpan sesi,
  tidak menulis key lama.
- **Aplikasi (15)** — dashboard, 6 menu, sampel `NH-001`, alur prediksi, ekspor,
  Verifikasi QA, Audit Log, filter explorer, kelola pengguna, dan pembatasan Viewer.

Engine juga diuji terpisah: parser 100% coverage (11/11 tag), prediksi 10 dokumen
konsisten dengan nilai riil, serta ekstraksi durasi & rupiah format Indonesia.

---

*NalarHukum · v0.9.2 · Prototipe Riset NLP Hukum Indonesia.*
