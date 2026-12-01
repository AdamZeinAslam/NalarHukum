# 🎨 Panduan Redesign UI/UX NalarHukum
## Apa yang Aman Diubah & Apa yang TIDAK BOLEH Disentuh

> **Versi Panduan:** 1.0  
> **Terakhir Diperbarui:** 30 November 2026  
> **Konteks:** Panduan ini dibuat untuk memastikan redesign UI/UX tidak merusak integrasi model Machine Learning V11_3way246.

---

## ⚠️ PERINGATAN UTAMA

Model ML yang sudah diintegrasikan **sangat sensitif terhadap kontrak antarmuka (interface contract)**. Jika kontrak ini rusak, prediksi akan jatuh ke mode **simulasi offline** (hasil tidak akurat) atau bahkan **error total**.

Panduan ini dibagi menjadi 3 bagian:
1. 🔴 **DILARANG KERAS** — Jangan ubah sama sekali
2. 🟡 **HATI-HATI** — Boleh diubah tapi ikuti aturan
3. 🟢 **BEBAS DIUBAH** — Aman untuk kreativitas penuh

---

## 🔴 BAGIAN 1: YANG TIDAK BOLEH DIUBAH

### 1.1 — `src/config.js` (Jembatan ke Backend)

```js
// JANGAN ubah nama variabel ini!
window.NALAR_CONFIG = {
    API_BASE: "http://127.0.0.1:8000",   // ← JANGAN ubah key ini
    TIMEOUT_MS: 5000,                     // ← JANGAN ubah key ini
    FORCE_OFFLINE: false                  // ← JANGAN ubah key ini
}
```

> [!CAUTION]
> Mengubah nama key (`API_BASE`, `TIMEOUT_MS`, `FORCE_OFFLINE`) akan menyebabkan `engine.js` tidak bisa menemukan konfigurasi backend. Prediksi akan selalu fallback ke simulasi offline.

**Boleh diubah:** Nilai `API_BASE` jika pindah server (misal ke domain publik), nilai `TIMEOUT_MS` jika jaringan lambat.

---

### 1.2 — `src/engine.js` (Otak Prediksi)

**Function signature yang TIDAK BOLEH diubah:**
```js
// JANGAN ubah nama fungsi, parameter, dan return contract-nya!
window.LawEngine.predictSentence = async function(text, opts = {}) {
    // ...
    return {
        months,       // ← WAJIB ADA
        low,          // ← WAJIB ADA
        high,         // ← WAJIB ADA
        margin,       // ← WAJIB ADA
        confidence,   // ← WAJIB ADA
        crimeType,    // ← WAJIB ADA
        crimeScore,   // ← WAJIB ADA
        words,        // ← WAJIB ADA
        tuntutan,     // ← WAJIB ADA
        features,     // ← WAJIB ADA
        aggravating,  // ← WAJIB ADA
        mitigating,   // ← WAJIB ADA
        highlights,   // ← WAJIB ADA
        source,       // ← WAJIB ADA ("model" atau "simulation")
        modelVersion, // ← WAJIB ADA
        tier,         // ← WAJIB ADA
        latencyMs,    // ← WAJIB ADA
        computeMs,    // ← WAJIB ADA
        warnings      // ← WAJIB ADA
    };
}
```

> [!CAUTION]
> `app.js` memanggil `window.LawEngine.predictSentence(...)` dan langsung membaca semua field di atas. Jika salah satu field hilang atau namanya berubah, komponen UI akan crash atau menampilkan `undefined`.

**Yang juga TIDAK BOLEH diubah di engine.js:**
- Logika fallback offline (blok `catch` dan `FORCE_OFFLINE`)
- Format payload ke API: `{ text, tuntutan_bulan }` (harus persis ini)
- Logika penentuan `source`: `"model"` jika dari backend, `"simulation"` jika offline

---

### 1.3 — `src/metrics.js` (Data Performa Model)

```js
// JANGAN ubah interface ini
window.NalarMetrics.getHealth()     // ← JANGAN hapus/rename
window.NalarMetrics.getMetrics()    // ← JANGAN hapus/rename
window.NalarMetrics.getCachedData() // ← JANGAN hapus/rename
```

> [!WARNING]
> `app.js` memanggil `window.NalarMetrics` untuk menampilkan status server dan metrik evaluasi. Menghapus atau mengganti nama fungsi ini akan menyebabkan dashboard metrics tidak berfungsi.

---

### 1.4 — `src/data.js` (Data Referensi Model)

**Field yang TIDAK BOLEH diubah:**
```js
window.INDO_LAW.MODEL_METRICS.indo_bert.mae  // Dipakai engine.js untuk confidence interval
window.INDO_LAW.MODEL_METRICS.indo_bert.rmse // Idem
window.INDO_LAW.MODEL_METRICS.indo_bert.r2   // Idem
window.INDO_LAW.XML_TAGS                     // 11 tag XML untuk parsing naskah hukum
window.INDO_LAW.CRIME_BASE                   // Data dasar hukuman per jenis kejahatan
```

> [!IMPORTANT]
> Nilai `mae: 6.346`, `rmse: 10.571`, `r2: 0.899` adalah hasil aktual model V11_3way246. Jangan ubah nilai ini karena dipakai untuk menghitung interval kepercayaan prediksi.

---

### 1.5 — `index.html` (Urutan Loading Script)

**Urutan `<script>` ini WAJIB dipertahankan:**
```html
<!-- URUTAN INI TIDAK BOLEH DIUBAH -->
<script src="src/config.js"></script>    <!-- 1. Harus paling awal -->
<script src="src/metrics.js"></script>   <!-- 2. Setelah config -->
<script src="src/auth.js"></script>      <!-- 3. Autentikasi -->
<script src="src/data.js"></script>      <!-- 4. Data referensi -->
<script src="src/engine.js"></script>    <!-- 5. Engine ML -->
<script src="src/app.js"></script>       <!-- 6. Harus paling akhir -->
```

> [!CAUTION]
> Mengubah urutan ini akan menyebabkan error `window.NALAR_CONFIG is not defined`, `window.LawEngine is not defined`, dll. karena setiap script bergantung pada yang di atasnya.

---

### 1.6 — Element ID di `index.html` (Dipakai `app.js`)

ID HTML berikut **TIDAK BOLEH dihapus atau diganti namanya**. Boleh diubah styling-nya, tapi atribut `id` harus tetap sama:

| Element ID | Dipakai Untuk |
|------------|---------------|
| `#text-input` | Input teks naskah hukum |
| `#run-predict` | Tombol "Analisis" |
| `#result-col` | Container hasil prediksi |
| `#view-dashboard` | Panel dashboard metrics |
| `#view-predict` | Panel prediksi |
| `#tuntutan-input` | Input tuntutan jaksa (bulan) |
| `#tuntutan-text` | Input teks tuntutan jaksa |
| `#confidence-bar` | Bar kepercayaan prediksi |
| `#source-badge` | Badge sumber (Model AI / Simulasi) |
| `#crime-type-label` | Label jenis kejahatan |
| `#months-result` | Output bulan hukuman |
| `#range-result` | Output rentang hukuman |

> [!WARNING]
> Jika Anda mengganti nama ID, `document.getElementById(...)` di `app.js` akan mengembalikan `null` dan komponen UI tidak akan diupdate setelah prediksi.

---

### 1.7 — Kontrak API Backend (Jangan Ubah Server)

**Endpoint yang dipakai frontend:**
```
GET  http://127.0.0.1:8000/health    → Status server
GET  http://127.0.0.1:8000/metrics   → Metrik evaluasi
POST http://127.0.0.1:8000/predict   → Prediksi
```

**Payload POST /predict yang TIDAK BOLEH diubah format-nya:**
```json
{
    "text": "naskah putusan...",
    "tuntutan_bulan": 12
}
```

**Response yang diharapkan (field ini dipakai langsung oleh engine.js):**
```json
{
    "months": 10.5,
    "low": 8.2,
    "high": 12.8,
    "margin": 2.3,
    "confidence": 0.87,
    "crimeType": "Narkotika",
    "source": "model",
    "tier": 1
}
```

---

## 🟡 BAGIAN 2: HATI-HATI (BOLEH DIUBAH DENGAN SYARAT)

### 2.1 — Fungsi Render di `app.js`

Fungsi-fungsi ini **menghasilkan HTML secara dinamis**. Anda boleh mengubah template HTML di dalamnya, tapi **jangan ubah logika JavaScript-nya**:

```js
renderResult(prediction)      // Boleh ubah tampilan output hasil
renderDashboard(metrics)      // Boleh ubah tampilan dashboard
renderEvaluation(metrics)     // Boleh ubah tampilan grafik evaluasi
renderFeatureList(features)   // Boleh ubah tampilan daftar fitur
```

**Yang BOLEH diubah di dalam fungsi render:**
- Template HTML string (class CSS, struktur div, ikon)
- Format tampilan angka (misal: `bulan` → `months`)
- Warna badge

**Yang TIDAK BOLEH diubah:**
- Variabel `prediction.months`, `prediction.source`, dll. (harus tetap dibaca dari object yang sama)
- Logika kondisional `if (prediction.source === "model")` / `if (prediction.source === "simulation")`

---

### 2.2 — Badge Sumber Prediksi

```js
// Logika ini WAJIB dipertahankan, hanya tampilan yang boleh diubah
if (prediction.source === "model") {
    // Tampilkan badge "🟢 Model AI" ← boleh ganti ikon/warna/teks
} else {
    // Tampilkan badge "🟡 Simulasi Offline" ← boleh ganti ikon/warna/teks
}
```

> [!IMPORTANT]
> User harus selalu tahu apakah hasil dari model nyata atau simulasi. Jangan hilangkan pembedaan visual ini, meski tampilannya boleh didesain ulang sepenuhnya.

---

### 2.3 — Menambah File Script Baru

Jika Anda menambah file JavaScript baru (misal `animations.js`, `theme.js`), pastikan:
- Ditambahkan **sebelum** `</body>` atau **setelah** `app.js`
- Tidak mendefinisikan ulang `window.LawEngine`, `window.NALAR_CONFIG`, atau `window.NalarMetrics`

---

## 🟢 BAGIAN 3: BEBAS DIUBAH (AMAN SEPENUHNYA)

### 3.1 — Semua CSS (`src/styles.css`)

**Bebas diubah tanpa batasan:**
- ✅ Warna tema (primary, secondary, accent)
- ✅ Tipografi (font-family, font-size, font-weight)
- ✅ Spacing (margin, padding, gap)
- ✅ Layout (flexbox, grid, breakpoint responsif)
- ✅ Animasi dan transisi (fade, slide, scale)
- ✅ Shadow, border-radius, gradien
- ✅ Dark mode / light mode toggle
- ✅ Komponen visual baru (card, modal, tooltip)

### 3.2 — Elemen Visual di HTML

- ✅ Navbar / topbar — desain ulang sesuka hati
- ✅ Sidebar — ubah posisi, collapse behavior, ikon
- ✅ Footer — tambah/hapus konten
- ✅ Background, hero section, ilustrasi
- ✅ Favicon (`favicon.ico`)
- ✅ Font Google / CDN font lain
- ✅ Ikon library (Material Icons, Heroicons, Phosphor, dll.)
- ✅ Komponen baru yang tidak ada di `app.js` ID list

### 3.3 — Konten Statis

- ✅ Teks label, placeholder, deskripsi UI
- ✅ Halaman login (`login.html`) — ubah sepenuhnya
- ✅ Urutan tampilan menu sidebar
- ✅ Teks tooltip dan bantuan
- ✅ Branding (logo, nama aplikasi, tagline)

### 3.4 — Halaman Tambahan

- ✅ Tambah halaman baru (`about.html`, `help.html`, dll.)
- ✅ Tambah section FAQ, panduan penggunaan
- ✅ Tambah halaman 404 custom

---

## ✅ CHECKLIST WAJIB SETELAH REDESIGN

Sebelum deploy atau demo, jalankan checklist ini:

### A. Uji Teknis Otomatis

```powershell
# 1. Uji frontend tanpa browser (Node.js headless)
node server/tools/test_frontend_headless.js
# Harus output: [PASS] semua komponen

# 2. Uji backend
cd server
.venv\Scripts\python.exe -m pytest tests/ -v
# Harus: 7/7 passed
```

### B. Uji Manual di Browser

1. **Jalankan sistem:**
   ```powershell
   .\run.ps1
   ```

2. **Buka browser:** `http://127.0.0.1:5173/login.html`

3. **Login:** `admin@nalarhukum.id` / `admin123`

4. **Lakukan prediksi** dengan naskah narkotika → verifikasi:
   - [ ] Badge **🟢 Model AI** muncul (bukan simulasi)
   - [ ] Angka hukuman muncul (bukan NaN/undefined)
   - [ ] Rentang prediksi (`low` - `high`) ditampilkan
   - [ ] Jenis kejahatan terdeteksi
   - [ ] Tidak ada error di console browser (F12)

5. **Verifikasi dashboard:**
   - [ ] Metrik `MAE: 6.346`, `R²: 0.899` tampil di dashboard
   - [ ] Status server hijau

### C. Verifikasi Interface Kritis

Buka console browser (F12) dan jalankan:
```js
// Harus mengembalikan object (bukan undefined)
console.log(window.NALAR_CONFIG)
console.log(window.LawEngine)
console.log(window.NalarMetrics)
console.log(window.INDO_LAW)

// Harus menjadi function
console.log(typeof window.LawEngine.predictSentence) // → "function"
```

---

## 📋 RINGKASAN CEPAT (TL;DR)

| Komponen | Status | Catatan |
|----------|--------|---------|
| `src/config.js` — nama variabel | 🔴 DILARANG | Ubah nilai oke, tapi bukan nama key |
| `src/engine.js` — nama fungsi & return | 🔴 DILARANG | Jangan ubah `predictSentence` atau field return-nya |
| `src/metrics.js` — interface | 🔴 DILARANG | `getHealth()`, `getMetrics()`, `getCachedData()` |
| `src/data.js` — nilai metrik & struktur | 🔴 DILARANG | MAE, RMSE, R², XML_TAGS, CRIME_BASE |
| `index.html` — urutan `<script>` | 🔴 DILARANG | config → metrics → auth → data → engine → app |
| `index.html` — element ID | 🔴 DILARANG | 12 ID yang terdaftar di Bagian 1.6 |
| Format payload `POST /predict` | 🔴 DILARANG | `{ text, tuntutan_bulan }` |
| Template HTML dalam `renderResult()` dll. | 🟡 HATI-HATI | Ubah tampilan, jangan ubah logika |
| Logika badge `source === "model"` | 🟡 HATI-HATI | Desain boleh diubah, logika tidak |
| `src/styles.css` | 🟢 BEBAS | Ubah sesuka hati |
| Layout, navigasi, branding | 🟢 BEBAS | Ubah sesuka hati |
| Halaman baru, konten statis | 🟢 BEBAS | Tambah sesuka hati |

---

## 📞 Butuh Bantuan?

Jika ragu apakah suatu perubahan aman atau tidak, tanyakan dengan format:

> *"Apakah saya boleh mengubah `[nama file/komponen]` untuk `[tujuan perubahan]`?"*

Referensi kode backend: [`server/main.py`](server/main.py) | [`server/model_service.py`](server/model_service.py) | [`server/preprocess.py`](server/preprocess.py)

Referensi kode frontend: [`Tugas Pak adri/src/engine.js`](<Tugas Pak adri/src/engine.js>) | [`Tugas Pak adri/src/app.js`](<Tugas Pak adri/src/app.js>)
