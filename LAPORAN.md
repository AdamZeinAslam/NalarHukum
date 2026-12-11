# LAPORAN PROYEK NalarHukum

**Asisten Analisis Putusan Pidana Indonesia Berbasis Penalaran Bahasa dan Guardrail Hukum**

---

## Identitas

| Item | Keterangan |
| :--- | :--- |
| Nama sistem | NalarHukum |
| Jenis | Aplikasi web untuk analisis dokumen putusan pidana Indonesia |
| Teknologi | FastAPI (Python), HTML/CSS/JavaScript, Gemini API, Groq API |
| Alamat demo | `https://nalarhukum.vercel.app` |
| API | `https://nalarhukum-backend.vercel.app` |
| Repositori | `https://github.com/AdamZeinAslam/NalarHukum` |

---

## BAB I PENDAHULUAN

### 1.1 Latar Belakang

Pengadilan di Indonesia menerima puluhan ribu perkara pidana setiap tahun. Setiap perkara menghasilkan satu naskah putusan yang panjang. Dari olah data yang dilakukan pada 21.903 dokumen putusan Pengadilan Negeri, panjang rata-rata satu naskah adalah **1.870 kata**. Satu naskah memuat identitas perkara, dakwaan, keterangan saksi, barang bukti, tuntutan jaksa, pertimbangan hukum, dan amar putusan.

Bagi praktisi hukum, pekerjaan membaca ini tidak bisa dihindari. Untuk menentukan berat ringannya pidana, hakim perlu membandingkan perkara yang sedang ditangani dengan tuntutan jaksa, batas ancaman pasal, dan putusan perkara lain yang mirip. Proses ini memakan waktu dan sangat bergantung pada pengalaman serta ingatan pembaca.

Masalah kedua adalah tidak adanya patokan angka. Ketika seseorang ingin tahu "perkara seperti ini biasanya diputus berapa bulan", jawabannya tersebar dalam ribuan dokumen dan tidak bisa dihitung dengan cepat. Alat bantu yang bisa memberi gambaran awal akan sangat menolong, terutama untuk mahasiswa hukum, peneliti, dan masyarakat umum yang ingin memahami perkara.

Perkembangan *Natural Language Processing* (NLP) membuka peluang untuk mengolah teks hukum secara otomatis. Namun teks hukum Indonesia memiliki ciri khusus: kalimatnya panjang, banyak istilah teknis, banyak singkatan pasal, dan gaya penulisannya tidak seragam antar pengadilan. Model yang bekerja baik pada teks berita atau media sosial belum tentu bekerja baik pada naskah putusan.

Dari latar belakang itu, proyek ini membangun **NalarHukum**: aplikasi web yang membaca naskah putusan, menguraikannya menjadi struktur data, lalu memberi estimasi lama pidana beserta alasannya.

### 1.2 Rumusan Masalah

1. Bagaimana mengubah naskah putusan berbahasa Indonesia yang panjang dan tidak seragam menjadi data terstruktur yang bisa diproses mesin?
2. Teknik apa yang paling sesuai untuk memperkirakan lama pidana dari teks hukum Indonesia?
3. Bagaimana menjaga angka prediksi tetap berada di dalam batas pasal dan tidak menghasilkan nilai yang mustahil?
4. Bagaimana menyajikan hasil analisis agar dapat dipahami pengguna yang bukan ahli mesin?

### 1.3 Tujuan

1. Membangun pengurai naskah putusan menjadi 11 struktur anotasi (tag XML) NalarHukum.
2. Membangun mesin prediksi lama pidana yang memanfaatkan pemahaman bahasa dan aturan hukum.
3. Membangun lapisan pengaman hukum (guardrail) yang menahan prediksi pada koridor ancaman pasal.
4. Membangun antarmuka web yang jelas, aksesibel, dan tetap nyaman dipakai di ponsel.
5. Menyediakan sistem evaluasi terbuka: pengguna dapat melihat metrik model, batasan data, dan sumber setiap prediksi.

### 1.4 Manfaat

- **Bagi peneliti dan mahasiswa:** contoh penerapan NLP pada domain hukum Indonesia, lengkap dengan data, metrik, dan catatan kegagalan.
- **Bagi praktisi:** alat bantu pemeriksaan awal yang cepat, dengan rujukan pasal yang jelas.
- **Bagi masyarakat:** gambaran umum tentang rentang pidana pada jenis perkara tertentu, tanpa harus membaca naskah puluhan halaman.

### 1.5 Batasan Masalah

Penelitian ini tidak menjadikan hasil prediksi sebagai dasar hukum. Fokusnya pada pengolahan teks, estimasi angka, dan penyajian hasil. Data yang dipakai adalah dokumen putusan yang bersifat publik.

---

## BAB II TINJAUAN PUSTAKA

### 2.1 NLP untuk Teks Hukum

Pengolahan teks hukum menghadapi tiga tantangan: panjang dokumen, kosakata khusus, dan struktur yang tidak konsisten. Pendekatan yang umum dipakai ada tiga kelompok: representasi statistik (TF-IDF), model bahasa khusus domain (seperti IndoBERT), dan model bahasa besar (LLM).

**TF-IDF (Term Frequency–Inverse Document Frequency)** menghitung seberapa penting sebuah kata dalam dokumen. Metode ini cepat dan mudah dijelaskan, tetapi hanya melihat kemunculan kata, bukan makna kalimat. Angka seperti "5 gram" dan "500 gram" diperlakukan hampir sama karena hanya menjadi potongan kata.

**Truncated SVD (Singular Value Decomposition)** memampatkan matriks TF-IDF menjadi vektor berdimensi lebih kecil. Pada proyek ini, SVD 384 dimensi hanya menangkap **26,06%** keragaman data. Artinya hampir tiga perempat informasi teks hilang sebelum masuk ke model.

**IndoBERT** adalah model bahasa Indonesia berbasis Transformer. Model ini memahami konteks kalimat jauh lebih baik daripada TF-IDF. Namun arsitektur BERT standar hanya menerima **512 token** (kurang lebih 380–450 kata). Karena naskah putusan rata-rata 1.870 kata, sekitar 80% isi terpotong. Percobaan sebelumnya menghasilkan `val_R² = −0,013` dan `val_MAE = 25,53` bulan, yang berarti model tidak lebih baik daripada selalu menebak nilai rata-rata.

**LLM (Large Language Model)** memiliki jendela konteks jauh lebih besar dan mampu mengikuti instruksi dalam bahasa alami. Model dapat diminta mengembalikan JSON dengan skema tertentu, sehingga keluarannya bisa diproses program. Kelemahannya: bisa berhalusinasi, hasil bisa berubah-ubah, dan bergantung pada layanan pihak ketiga. Karena itu LLM perlu dikawal aturan.

### 2.2 Pemidanaan di Indonesia

Beberapa asas yang dipakai sebagai dasar aturan pada sistem ini:

- **Asas legalitas.** Pidana hanya boleh dijatuhkan berdasarkan undang-undang. Setiap pasal punya ancaman minimum dan maksimum.
- **Minimum khusus.** Sebagian pasal (misalnya UU Narkotika dan UU Tipikor) menetapkan batas bawah yang tidak boleh dilanggar.
- **Jangkar tuntutan.** Dalam praktik, vonis hakim umumnya berada pada 68–85% tuntutan jaksa bila ada faktor meringankan standar, dan 85–100% bila faktor memberatkan dominan.
- **Hal memberatkan dan meringankan.** Diatur dalam Pasal 197 ayat (1) huruf f KUHAP dan wajib dipertimbangkan hakim.
- **Percobaan, pembantuan, pengulangan, dan penggabungan.** Pasal 53, 56, 486–488, dan 63–66 KUHP mengubah berat pidana.
- **Terdakwa anak.** UU SPPA membatasi pidana penjara paling banyak setengah dari orang dewasa, dan minimum khusus tidak berlaku.

Aturan-aturan ini dipakai sebagai batas angka, bukan sebagai sumber angka. Angka tetap berasal dari analisis teks.

---

## BAB III METODOLOGI

### 3.1 Jenis Penelitian

Penelitian terapan berbentuk **pengembangan sistem** (*design science*). Luaran utamanya adalah perangkat lunak yang berjalan, disertai evaluasi kuantitatif dan catatan kualitatif atas kelemahannya.

### 3.2 Tahapan Penelitian

Penelitian dijalankan dalam tujuh tahap.

**Tahap 1 — Pengumpulan dan Pemeriksaan Data**

Data awal berupa 21.903 dokumen putusan Pengadilan Negeri. Data dibagi menjadi data latih (17.522), validasi (2.196), dan uji (2.185). Pemeriksaan awal (*exploratory data analysis*) menghasilkan statistik penting: rata-rata lama pidana 43,31 bulan, median 36 bulan, rentang 0,23–240 bulan, dan rata-rata panjang naskah 1.870 kata.

**Tahap 2 — Pembangunan Model v1 (Ensemble Machine Learning)**

Pipeline v1 dibangun sebagai berikut:

1. TF-IDF 140.000 n-gram (80.000 fitur kata + 60.000 fitur karakter).
2. Peredaman dimensi dengan SVD 384 dan 512 komponen.
3. Ekstraksi 54 fitur hukum buatan tangan (pasal, nominal uang, berat narkotika, faktor pemberat/peringan).
4. Pelatihan 13 model dasar: XGBoost, LightGBM, CatBoost, ExtraTrees, Ridge, LinearSVR, termasuk varian dengan fitur tambahan dan varian dengan data tuntutan.
5. Penggabungan bertingkat: tiga meta-model Ridge (stacking v2, v4, v6), lalu blending dengan bobot 0,48 / 0,36 / 0,16.

Hasil pada data uji: **MAE 6,346 bulan**, **RMSE 10,571 bulan**, **R² 0,899**. Baseline XGBoost tunggal hanya mencapai MAE 13,888 bulan.

**Tahap 3 — Audit Kegagalan Model v1**

Langkah ini menjadi titik balik penelitian. Model diuji pada lima kasus bersih, yaitu naskah dakwaan yang tidak memuat kalimat amar putusan. Hasilnya menyimpang jauh, dengan selisih rata-rata **21,92 bulan** (lihat Tabel 4.1). Tiga penyebab ditemukan:

- **Kebocoran data (data leakage).** 33,64% dokumen latih (7.368 dokumen) memuat kata "mengadili". Model belajar mengenali kalimat vonis, bukan menilai perkara.
- **Kehilangan makna.** SVD hanya menangkap 26,06% keragaman data; angka gram dan rupiah tidak terbaca sebagai besaran.
- **Naskah terlalu panjang untuk IndoBERT.** Batas 512 token memotong sebagian besar isi.

Kesimpulan audit: menambah model atau menyetel parameter tidak akan menyelesaikan masalah, karena akar masalahnya ada pada representasi teks dan kebocoran data. Perlu pendekatan yang memahami konteks.

**Tahap 4 — Perancangan Mesin v2 (LLM + Guardrail)**

Mesin v2 dirancang dengan prinsip **"bahasa dipahami model, angka dijaga aturan"**:

1. **Ekstraksi lokal** (regex + kamus): pasal, tuntutan, gram narkotika, kerugian Rupiah, faktor memberatkan/meringankan, tag XML.
2. **Penalaran LLM**: naskah diringkas secara cerdas (mempertahankan bagian dakwaan, barang bukti, tuntutan, dan pertimbangan) lalu dikirim ke Gemini dengan `temperature = 0` dan skema JSON. Keluarannya: perkiraan awal, pasal utama, faktor, alasan, dan skor keyakinan.
3. **Cadangan Groq**: bila Gemini menolak, kena batas kuota, atau waktu habis.
4. **Guardrail hukum**: hasil LLM dikoreksi ke koridor pasal (min/max), diselaraskan dengan tuntutan jaksa, dan dipotong ke rentang 0,2–240 bulan.
5. **Cache deterministik**: hasil disimpan di memori dan SQLite, sehingga naskah yang sama memberi hasil yang sama.

**Tahap 5 — Pembangunan Backend dan Kontrak API**

Backend FastAPI menyediakan tiga endpoint utama. Kontrak I/O dibuat tetap agar antarmuka tidak perlu berubah saat mesin berganti. Mode mesin dipilih lewat variabel lingkungan `PREDICTION_ENGINE`: `llm_hybrid` (dipakai) atau `legacy_v1` (ensemble).

**Tahap 6 — Pembangunan Antarmuka**

Frontend dibangun sebagai aplikasi satu halaman tanpa proses build, memakai HTML, CSS, dan JavaScript murni. Rincian keputusan desain ada pada Bab V.

**Tahap 7 — Pengujian dan Penyebaran**

Pengujian mencakup uji unit backend (kesehatan, kontrak, paritas), uji antarmuka tanpa browser (jsdom), uji manual di beberapa ukuran layar, dan uji langsung terhadap API yang sudah disebar. Penyebaran memakai dua proyek Vercel terpisah.

### 3.3 Alur Sistem (Ringkas)

```
Naskah putusan
   │
   ├─► Parser 11 tag XML ──► dakwaan, fakta, pertimbangan, tuntutan
   │
   ├─► Ekstraksi regex ────► pasal, gram, Rupiah, faktor pemberat/peringan
   │
   ├─► Cek cache ──► hit? ──► pakai hasil lama (deterministik)
   │                  │
   │                  └─ miss ► Gemini ──► gagal? ► Groq ──► gagal? ► aturan lokal
   │
   ├─► Guardrail pasal ──► koreksi ke min/max pasal + jangkar tuntutan
   │
   └─► JSON respons ──► UI: angka, rentang, alasan, koridor UU, faktor
```

---

## BAB IV HASIL DAN PEMBAHASAN

### 4.1 Hasil Model v1

Tabel 4.1 Perbandingan model pada data uji (2.185 perkara)

| Model | MAE (bulan) | RMSE (bulan) | R² |
| :--- | :---: | :---: | :---: |
| **V11_3way246 (blend final)** | **6,346** | **10,571** | **0,899** |
| Stacking v2 (9 fitur) | 6,411 | 10,774 | 0,895 |
| XGBoost + 54 fitur hukum | 13,267 | 20,591 | 0,617 |
| XGBoost baseline | 13,888 | 21,290 | 0,609 |

Secara statistik hasil ini baik. Namun lihat Tabel 4.2.

Tabel 4.2 Uji pada lima kasus bersih (tanpa kalimat amar putusan)

| Kasus | Tuntutan JPU | Vonis riil | Prediksi v1 | Selisih |
| :--- | :---: | :---: | :---: | :---: |
| NH-001 Pencurian | 18 bln | 12 bln | 40,9 bln | +28,9 |
| NH-003 Narkotika | 72 bln | 60 bln | 77,5 bln | +17,5 |
| NH-005 Penipuan | 24 bln | 18 bln | 24,0 bln | +6,0 |
| NH-009 Korupsi | 60 bln | 48 bln | 19,1 bln | −28,9 |
| NH-010 Pembunuhan | 108 bln | 96 bln | 124,3 bln | +28,3 |
| **Rata-rata selisih absolut** | | | | **21,92 bln** |

Perbedaan antara MAE 6,346 dan selisih 21,92 bulan adalah temuan utama penelitian ini. Angka uji internal terlihat bagus karena data uji masih mengandung kebocoran yang sama dengan data latih. Pada kondisi nyata, model tidak dapat diandalkan.

**Pelajaran metodologis:** metrik uji tidak cukup. Model harus diuji pada data yang bersih dari kebocoran, dan hasilnya harus dibandingkan dengan kewajaran hukum, bukan hanya dengan angka statistik.

### 4.2 Mengapa Memilih LLM

Tabel 4.3 Perbandingan pendekatan

| Aspek | Ensemble ML (v1) | IndoBERT | LLM + Guardrail (v2) |
| :--- | :--- | :--- | :--- |
| Pemahaman konteks panjang | Lemah (SVD 26% varians) | Terbatas 512 token | Baik |
| Membaca besaran (gram, Rupiah) | Tidak | Sebagian | Ya |
| Menjelaskan alasan | Tidak | Tidak | Ya |
| Tahan kebocoran data | Tidak (MAE nyata 21,92 bln) | Tidak | Ya, karena tidak belajar pola amar |
| Kebutuhan GPU untuk latih | Tinggi | Sangat tinggi | Tidak ada |
| Risiko halusinasi | Rendah | Rendah | Ada, dikendalikan guardrail |
| Biaya operasional | Server besar | Server besar | API gratis / murah |

Alasan pemilihan LLM secara ringkas:

1. **Masalah utamanya pemahaman, bukan penghitungan.** Model v1 sudah mampu menghitung dengan baik; yang gagal adalah memahami isi naskah. LLM menutup celah itu.
2. **Konteks panjang.** Naskah 1.870 kata bisa dibaca utuh atau diringkas cerdas, tanpa terpotong seperti IndoBERT.
3. **Alasan bisa ditampilkan.** Pengguna hukum tidak menerima angka tanpa dasar. LLM dapat menyusun alasan singkat yang bisa diperiksa.
4. **Waktu pengembangan.** Tidak perlu melatih model besar. Penelitian bisa fokus pada kualitas aturan dan antarmuka.
5. **Kontrak tetap.** LLM dibungkus di balik API yang sama, sehingga antarmuka dan pengujian lama tetap berlaku.

Alasan guardrail tetap wajib:

1. **Batas hukum tidak bisa dinegosiasikan.** LLM bisa menyebut angka di bawah minimum khusus. Aturan pasal menahannya.
2. **Hasil harus dapat diaudit.** Setiap angka disertai koridor pasal, sehingga penguji bisa memeriksa kewajarannya.
3. **Ketahanan.** Bila API mati, mesin aturan lokal tetap memberi hasil. Aplikasi tidak berhenti.

### 4.3 Hasil Uji Sistem yang Disebar

Pengujian langsung terhadap backend yang sudah berjalan di Vercel:

- `GET /health` → status 200, `tier = llm_hybrid`, model aktif, guardrail aktif.
- `POST /predict` dengan naskah narkotika dan tuntutan 72 bulan → status 200, hasil **60,5 bulan** dengan rentang 52,0–69,0, jenis **Narkotika**, jalur **Gemini + Guardrail**.
- `GET /metrics` → MAE, RMSE, R², tabel perbandingan, dan audit leakage tampil di halaman evaluasi.

Angka 60,5 bulan berada di dalam koridor Pasal 114 UU Narkotika (minimal 60 bulan) dan dekat dengan vonis riil kasus uji. Ini menunjukkan guardrail bekerja: begitu model memberi angka di bawah batas, sistem mendorongnya kembali ke koridor.

### 4.4 Pembahasan

**Yang berhasil.** Sistem dapat dijalankan dari nol oleh pengguna baru, memberi hasil dalam hitungan detik, dan menjelaskan dasarnya. Tiga tingkat fallback membuat aplikasi tidak pernah benar-benar mati. Perubahan mesin dari ensemble ke LLM tidak merusak antarmuka karena kontrak API dijaga.

**Yang belum berhasil sepenuhnya.** Hasil LLM masih bervariasi antar naskah serupa bila teksnya berbeda susunan. Cache mengurangi variasi itu, tetapi tidak menghilangkannya. Kualitas ekstraksi gram dan Rupiah bergantung pada kerapian teks; naskah dengan format tidak lazim bisa salah baca. Model juga belum diuji pada jumlah perkara besar secara bebas kebocoran.

**Perbandingan dengan LLM umum.** Aplikasi chatbot umum bisa menjawab pertanyaan serupa, tetapi jawabannya tidak terikat pada tabel pasal yang tetap, tidak deterministik, dan tidak memberi koridor ancaman. Nilai tambah NalarHukum ada pada **pengikatan aturan dan keterlacakan**, bukan pada kemampuan berbahasa.

---

## BAB V PERANCANGAN ANTARMUKA (UI/UX)

### 5.1 Prinsip Desain

Lima prinsip yang dipakai:

1. **Jelas sebelum lengkap.** Satu angka utama lebih berguna daripada sepuluh angka sekaligus.
2. **Jujur soal ketidakpastian.** Setiap angka disertai rentang dan skor keyakinan.
3. **Selalu tampilkan sumber.** Pengguna tahu apakah hasil dari Gemini, Groq, atau mesin lokal.
4. **Hukum terasa, bukan teknologi.** Warna dan tipografi mengikuti nuansa lembaga hukum, bukan aplikasi startup.
5. **Satu kode untuk semua layar.** Tidak ada versi terpisah untuk ponsel; tata letak menyesuaikan.

### 5.2 Sistem Warna

| Warna | Kode | Alasan pemakaian |
| :--- | :--- | :--- |
| Navy tua | `#0B1B33` | Memberi kesan wibawa dan ketenangan, dipakai pada header dan teks utama |
| Emas | `#C6A14A` | Aksen kehormatan, dipakai pada penanda aktif dan garis penting |
| Krem | `#F7F3E9` | Latar hangat, mengurangi kelelahan mata saat membaca lama |
| Hijau | `#059669` | Status aman, model aktif, hasil dalam koridor |
| Kuning | `#D97706` | Peringatan, mode simulasi, ketidakpastian tinggi |
| Merah | `#DC2626` | Galat dan tindakan berisiko |

Kontras teks dijaga di atas standar keterbacaan, dan warna tidak dipakai sebagai satu-satunya penanda status (selalu disertai teks atau ikon).

### 5.3 Tipografi dan Tata Letak

- Satu keluarga huruf sans-serif untuk seluruh antarmuka agar konsisten dan cepat dimuat.
- Skala ukuran bertingkat: judul halaman, subjudul, isi, label kecil. Pengguna selalu tahu mana yang utama.
- Lebar baris dibatasi pada area baca agar mata tidak lelah.
- Navigasi dua lapis: menu utama (Dashboard, Analisis, Contoh Putusan) dan menu pendukung (Evaluasi, Panduan, Audit). Pengguna awam tidak dipaksa melihat menu teknis lebih dulu.

### 5.4 Alur Pengguna

1. **Masuk** → memilih akun demo atau mendaftar.
2. **Dashboard** → melihat ringkasan dan tombol mulai analisis.
3. **Analisis** → menempel naskah, memilih contoh, atau mengunggah berkas; mengisi tuntutan bila ada.
4. **Hasil** → membaca angka utama, rentang, koridor pasal, alasan, faktor, dan kutipan penting.
5. **Tindak lanjut** → membandingkan dengan contoh putusan lain (Explorer), memeriksa metrik model (Evaluasi), atau mengekspor laporan.

Alur ini sengaja pendek: dari masuk sampai hasil hanya tiga klik.

### 5.5 Keputusan Desain Penting

| Keputusan | Alasan |
| :--- | :--- |
| Satu angka besar untuk hasil | Mata pengguna langsung menangkap inti; detail menyusul |
| Rentang ditampilkan berdampingan dengan angka | Mencegah angka tunggal dianggap pasti |
| Badge sumber prediksi selalu terlihat | Pengguna tahu tingkat keandalan hasil |
| Koridor pasal dalam kartu terpisah | Memisahkan "apa kata model" dari "apa kata undang-undang" |
| Faktor memberatkan/meringankan ditampilkan sebagai daftar | Meniru cara hakim menimbang, mudah diperiksa |
| Peringatan "bukan pengganti putusan hakim" di atas konten | Etika tidak boleh tersembunyi |
| Menu teknis dipisah dari menu utama | Mengurangi beban kognitif pengguna nonteknis |
| Izin per peran menyembunyikan menu | Pengguna hanya melihat yang boleh dipakai |

### 5.6 Aksesibilitas

- Target sentuh minimal 42 piksel agar mudah ditekan di ponsel.
- Label ARIA pada navigasi, tombol ikon, dan dialog.
- Fokus keyboard terlihat jelas.
- Teks alternatif pada gambar dan ikon dekoratif ditandai `aria-hidden`.
- Status tidak hanya dibedakan lewat warna.

### 5.7 Tampilan Ponsel

Tampilan ponsel ditangani dalam satu blok aturan `@media (max-width: 640px)`. Perubahan **hanya berlaku di layar kecil**, sehingga tablet dan desktop tidak berubah.

Masalah awal: tabel data (daftar putusan, audit log, dokumentasi tag XML, kelola pengguna) terpotong di layar sempit, dan halaman bisa digeser ke samping.

Perbaikan:

- Setiap sel tabel diberi atribut `data-label` berisi nama kolomnya.
- Di layar kecil, tabel diubah menjadi **kartu bertumpuk**: setiap baris menjadi satu kartu, dan setiap nilai didahului label kolomnya. Pengguna tidak perlu menggeser tabel ke samping.
- Gulir horizontal pada halaman dimatikan.
- Tombol aksi menjadi selebar layar agar mudah ditekan.
- Kotak petunjuk (tooltip) dibatasi lebarnya agar tidak keluar layar.
- Notifikasi dibuat selebar layar.
- Jarak dalam kartu, modal, dan panel hasil dilonggarkan.

Hasil pemeriksaan di peramban pada lebar 320 px dan 390 px: tidak ada gulir horizontal di semua halaman, tabel tampil sebagai kartu, modal dan menu tetap rapi. Pada lebar 1440 px, tabel tetap tampil sebagai tabel biasa dengan lebar minimum 760 px, sama seperti sebelumnya.

### 5.8 Umpan Balik dan Penanganan Galat

- Setiap aksi memberi umpan balik: tombol berubah menjadi status memuat, lalu hasil muncul atau pesan galat tampil.
- Bila backend tidak dapat dihubungi, aplikasi memberi tahu pengguna dan beralih ke mesin lokal, bukan menampilkan layar kosong.
- Pesan galat memakai bahasa manusia, bukan kode teknis.

---

## BAB VI PENGUJIAN

### 6.1 Pengujian Backend

| Jenis uji | Isi | Hasil |
| :--- | :--- | :--- |
| Uji kesehatan | `/health` mengembalikan status dan tier | Lulus |
| Uji kontrak | Semua field respons ada dan bertipe benar | Lulus |
| Uji paritas | Prediksi dibandingkan dengan sampel data uji | Lulus dalam toleransi |
| Uji langsung produksi | `/health`, `/predict`, `/metrics` pada server Vercel | Status 200, hasil wajar |

### 6.2 Pengujian Antarmuka

Pengujian tanpa peramban (jsdom) mencakup 37 pemeriksaan: penamaan merek, autentikasi dan izin per peran, alur prediksi, ekspor, filter, dan pembatasan tampilan untuk peran Viewer.

Pengujian manual di peramban mencakup:
- Login untuk keempat peran dan pemeriksaan menu yang muncul.
- Alur prediksi dari naskah contoh dan naskah tempel.
- Pemeriksaan hasil: angka, rentang, badge sumber, koridor pasal.
- Pemeriksaan Explorer, Evaluasi, Panduan, dan Audit Log.
- Pemeriksaan tampilan pada lebar 320 px, 390 px, dan 1440 px.

### 6.3 Ringkasan Temuan Uji

- Tidak ada galat JavaScript pada alur utama.
- Tidak ada gulir horizontal pada tampilan ponsel setelah perbaikan.
- Prediksi konsisten untuk naskah yang sama (efek cache).
- Perubahan peran oleh Admin langsung berlaku pada permintaan berikutnya.
- Viewer tidak dapat membuka menu yang tidak diizinkan, termasuk lewat pemanggilan manual.

---

## BAB VII KETERBATASAN DAN ETIKA

### 7.1 Keterbatasan Teknis

1. **Ketergantungan API.** Mode utama memerlukan koneksi ke Gemini atau Groq. Tanpa keduanya, mutu turun ke mesin aturan lokal.
2. **Variasi keluaran.** LLM dapat memberi angka sedikit berbeda untuk naskah yang mirip. Cache mengurangi, bukan menghilangkan.
3. **Ekstraksi bergantung format.** Berat narkotika dan nilai kerugian dibaca lewat pola teks. Naskah dengan format tidak lazim bisa salah baca.
4. **Cakupan pasal terbatas.** Tabel pasal memuat pasal yang paling sering muncul, belum seluruh KUHP dan undang-undang khusus.
5. **Kebocoran pada data v1.** Angka MAE 6,346 berasal dari data yang memuat frasa amar putusan. Angka itu tidak boleh diklaim sebagai kemampuan prediksi pra-putusan.
6. **Belum ada validasi yudisial.** Belum ada penilaian resmi dari hakim atau ahli hukum atas kewajaran hasil.

### 7.2 Keterbatasan Antarmuka

Autentikasi masih bersifat demo dan disimpan di peramban pengguna. Data pengguna dan audit log dapat diubah lewat alat pengembang peramban. Untuk penggunaan nyata, autentikasi dan penyimpanan harus dipindahkan ke server.

### 7.3 Etika

- **Data.** Dokumen putusan berasal dari Direktori Putusan Mahkamah Agung yang bersifat publik. Data pribadi pihak perkara tidak ditampilkan di antarmuka.
- **Transparansi.** Halaman evaluasi menampilkan metrik dan catatan kebocoran data secara terbuka, termasuk hal yang merugikan sistem.
- **Batas penggunaan.** Aplikasi menyatakan dengan jelas bahwa hasil bukan keputusan hukum. Pengguna tidak boleh memakainya untuk menekan pihak lain atau menggantikan pertimbangan hakim.
- **Keadilan.** Model dapat mewarisi bias dari data putusan sebelumnya. Karena itu hasil selalu ditampilkan sebagai rentang, bukan angka tunggal.

---

## BAB VIII KESIMPULAN DAN SARAN

### 8.1 Kesimpulan

1. Naskah putusan dapat diuraikan menjadi 11 struktur anotasi dan diproses otomatis, sehingga isi penting seperti dakwaan, tuntutan, dan pertimbangan dapat diambil tanpa membaca manual.
2. Pendekatan ensemble machine learning memberi angka uji yang baik (MAE 6,346 bulan), tetapi gagal pada naskah bersih (selisih 21,92 bulan) karena kebocoran data dan hilangnya makna teks.
3. Pendekatan **LLM dengan guardrail hukum** lebih sesuai untuk domain ini: bahasa dipahami model, sedangkan batas angka dijaga aturan pasal.
4. Guardrail berhasil menahan prediksi di dalam koridor undang-undang: uji narkotika menghasilkan 60,5 bulan, tepat di atas batas minimum Pasal 114.
5. Sistem berlapis tiga (Gemini → Groq → aturan lokal) membuat aplikasi tetap memberi hasil saat layanan utama tidak tersedia.
6. Antarmuka yang menampilkan satu angka utama, rentang, alasan, dan koridor pasal terbukti dapat menjelaskan hasil teknis kepada pengguna nonteknis.
7. Perbaikan tampilan ponsel dengan pendekatan kartu bertumpuk menghilangkan gulir horizontal tanpa mengubah tampilan desktop dan tablet.

### 8.2 Saran Pengembangan Lanjutan

1. **Pembersihan data menyeluruh.** Buang seluruh kalimat amar putusan dari korpus, lalu latih ulang model pembanding bebas kebocoran untuk mendapat angka MAE yang jujur.
2. **Sistem preseden (RAG).** Tampilkan lima putusan MA paling mirip beserta nomor putusan dan vonis riilnya, agar pengguna punya pembanding konkret.
3. **Perluasan tabel pasal.** Tambahkan seluruh pasal KUHP baru (UU 1/2023) dan undang-undang khusus lainnya.
4. **Kalibrasi rentang.** Gunakan metode *conformal prediction* agar rentang bawah–atas punya dasar statistik, bukan hanya kelipatan MAE.
5. **Autentikasi produksi.** Pindahkan akun dan izin ke server dengan kata sandi ter-hash dan token aman.
6. **Validasi ahli.** Minta penilaian hakim atau akademisi hukum atas 50–100 hasil untuk mengukur kewajaran, bukan hanya selisih angka.
7. **Pemantauan mutu.** Catat hasil yang dikoreksi pengguna sebagai bahan perbaikan aturan dan prompt.

---

## LAMPIRAN

### A. Struktur Berkas

```
NalarHukum/
├── server/
│   ├── main.py              # Endpoint API
│   ├── model_service.py     # Registry model dan pemilihan tier
│   ├── llm_predictor.py     # Gemini → Groq → aturan lokal, cache
│   ├── pasal_rules.py       # Tabel pasal dan kalibrasi
│   ├── preprocess.py        # Parser 11 tag XML
│   ├── metrics_service.py   # Telemetri evaluasi
│   ├── schemas.py           # Kontrak I/O
│   ├── tests/               # Uji pytest
│   └── requirements.txt
├── Website/
│   ├── index.html           # Kerangka aplikasi
│   ├── login.html           # Halaman masuk dan daftar
│   └── src/                 # config, auth, data, engine, app, metrics, hero, styles
├── PRD.md · PRD_V2_UPGRADE.md · UIUX_REDESIGN_GUIDE.md
├── README.md
└── LAPORAN.md
```

### B. Akun Demo

| Peran | Email | Kata sandi | Hak akses |
| :--- | :--- | :--- | :--- |
| Admin | `admin@nalarhukum.id` | `admin123` | Semua modul, kelola pengguna, audit log |
| Peneliti | `peneliti@nalarhukum.id` | `riset123` | Prediksi, dataset, evaluasi, ekspor |
| QA | `qa@nalarhukum.id` | `qa12345` | Prediksi, dataset, evaluasi, verifikasi QA |
| Viewer | `viewer@nalarhukum.id` | `view123` | Hanya baca |

### C. Perintah Menjalankan

```powershell
# Cara cepat
.\run.ps1

# Manual — backend
cd server
.\.venv\Scripts\Activate.ps1
uvicorn main:app --host 127.0.0.1 --port 8000

# Manual — frontend
cd Website
python -m http.server 5173 --bind 127.0.0.1
```

Buka `http://127.0.0.1:5173/login.html`.

### D. Daftar Istilah

| Istilah | Arti |
| :--- | :--- |
| **NLP** | Pengolahan bahasa alami; cara komputer memahami teks manusia. |
| **LLM** | Model bahasa besar, seperti Gemini, yang dapat membaca dan menulis teks. |
| **Guardrail** | Batas pengaman yang mencegah keluaran keluar dari aturan. |
| **TF-IDF** | Metode memberi bobot kata berdasarkan frekuensinya. |
| **SVD** | Metode memampatkan data teks menjadi vektor lebih kecil. |
| **MAE** | Rata-rata selisih absolut antara prediksi dan nilai riil, dalam bulan. Makin kecil makin baik. |
| **RMSE** | Seperti MAE, tetapi lebih menghukum kesalahan besar. |
| **R²** | Seberapa besar variasi data yang dapat dijelaskan model. Mendekati 1 berarti baik. |
| **Leakage** | Kebocoran data; informasi jawaban ikut masuk ke data latih sehingga hasil uji terlihat lebih baik dari kenyataan. |
| **Stacking** | Penggabungan beberapa model dengan model meta. |
| **Blending** | Penggabungan hasil model dengan bobot tetap. |
| **Fallback** | Jalur cadangan saat jalur utama gagal. |
| **Cache** | Penyimpanan hasil agar permintaan sama tidak dihitung ulang. |
| **RAG** | Pencarian dokumen pendukung sebelum menjawab, agar jawaban punya rujukan. |
| **RBAC** | Pembatasan akses berdasarkan peran pengguna. |

---

*Laporan ini disusun berdasarkan kode, data evaluasi, dan pengujian langsung pada sistem NalarHukum.*
