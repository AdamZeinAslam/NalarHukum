/* =========================================================================
   NalarHukum — Mock Dataset & Model Telemetry
   Dataset referensi : NalarHukum (22.630 dokumen putusan pidana umum)
   Model target      : Indo-LegalBERT Fine-Tuned (Regression)
   ========================================================================= */

(function () {
  "use strict";

  /* ---------- 11 struktur anotasi XML NalarHukum ------------------------- */
  const XML_TAGS = [
    { key: "kepala_putusan",      label: "Kepala Putusan",       en: "Document Opener",       group: "pembuka" },
    { key: "identitas",           label: "Identitas Terdakwa",   en: "Defendant's Identity",  group: "pembuka" },
    { key: "riwayat_penahanan",   label: "Riwayat Penahanan",    en: "Detention History",     group: "prosesual" },
    { key: "riwayat_perkara",     label: "Riwayat Perkara",      en: "Case History",          group: "prosesual" },
    { key: "riwayat_tuntutan",    label: "Riwayat Tuntutan",     en: "Prosecution History",   group: "prosesual" },
    { key: "riwayat_dakwaan",     label: "Riwayat Dakwaan",      en: "Indictment History",    group: "prosesual" },
    { key: "fakta",               label: "Fakta Persidangan",    en: "Facts",                 group: "pembuktian" },
    { key: "fakta_hukum",         label: "Fakta Hukum",          en: "Legal Facts",           group: "pembuktian" },
    { key: "pertimbangan_hukum",  label: "Pertimbangan Hukum",   en: "Legal Considerations",  group: "pembuktian" },
    { key: "amar_putusan",        label: "Amar Putusan",         en: "Verdict",               group: "penutup" },
    { key: "penutup",             label: "Penutup",              en: "Closing",               group: "penutup" }
  ];

  const TAG_LABELS = {};
  XML_TAGS.forEach(function (t) { TAG_LABELS[t.key] = t.label; });

  /* ---------- Bobot keparahan menurut jenis tindak pidana (bulan) ------ */
  const CRIME_BASE = {
    "Pencurian": 12,
    "Penganiayaan": 9,
    "Narkotika": 54,
    "Penggelapan": 16,
    "Penipuan": 20,
    "Perjudian": 9,
    "Pencemaran Nama Baik": 6,
    "Kekerasan Dalam Rumah Tangga": 15,
    "Korupsi": 48,
    "Pembunuhan": 96,
    "Ancaman Kekerasan / Pengancaman": 10,
    "Penyalahgunaan Senjata": 18
  };

  /* ---------- Builder dokumen (menyusun 11 tag XML) -------------------- */
  function buildDocument(p) {
    const tags = {
      kepala_putusan:
        "P U T U S A N\n" +
        "Nomor " + p.nomor + "\n\n" +
        "DEMI KEADILAN BERDASARKAN KETUHANAN YANG MAHA ESA\n\n" +
        p.pengadilan + " yang memeriksa dan mengadili perkara pidana dengan acara " +
        "pemeriksaan " + (p.acara || "biasa") + " dalam tingkat pertama, telah menjatuhkan " +
        "putusan sebagai berikut dalam perkara Terdakwa:",

      identitas:
        "Nama lengkap         : " + p.terdakwa + "\n" +
        "Tempat lahir         : " + p.lahir + "\n" +
        "Umur / Tanggal lahir : " + p.umur + " tahun\n" +
        "Jenis kelamin        : " + p.jk + "\n" +
        "Kebangsaan           : Indonesia\n" +
        "Tempat tinggal       : " + p.alamat + "\n" +
        "Agama                : " + p.agama + "\n" +
        "Pekerjaan            : " + p.kerja,

      riwayat_penahanan:
        "Terdakwa ditangkap pada tanggal " + p.tangkap + " dan sejak tanggal tersebut " +
        "dilakukan penahanan oleh Penyidik Kepolisian. Penahanan tersebut kemudian " +
        "diperpanjang oleh Penuntut Umum dan selanjutnya oleh Hakim sesuai ketentuan " +
        "hukum acara pidana. Terdakwa berada dalam tahanan Rumah Tahanan Negara sejak " +
        p.tangkap + " hingga diajukan ke persidangan. Selama masa penahanan, Terdakwa " +
        "tidak pernah mengajukan permohonan penangguhan penahanan.",

      riwayat_perkara:
        "\u2014 Berdasarkan Surat Dakwaan Penuntut Umum Nomor " + p.spdp + ", Terdakwa " +
        "diajukan ke persidangan.\n" +
        "\u2014 Setelah beberapa kali persidangan dengan agenda pembacaan dakwaan, " +
        "pemeriksaan saksi-saksi, pemeriksaan ahli, pembacaan surat, pemeriksaan " +
        "Terdakwa, serta tuntutan pidana, maka persidangan dilanjutkan dengan " +
        "pembacaan putusan.\n" +
        "\u2014 Perkara ini diperiksa oleh Majelis Hakim " + p.pengadilan + " dengan " +
        "Panitera Pengganti dan dihadiri Penuntut Umum serta Penasihat Hukum Terdakwa.",

      riwayat_tuntutan:
        "Penuntut Umum dalam tuntutannya pada pokoknya menuntut agar Majelis Hakim " +
        "menyatakan Terdakwa terbukti secara sah dan meyakinkan bersalah melakukan " +
        "tindak pidana " + p.tuntutan_dasar + ", dan menjatuhkan pidana penjara " +
        "terhadap Terdakwa selama " + p.tuntutan_teks + ", dengan perintah agar " +
        "Terdakwa tetap ditahan serta menetapkan barang bukti sesuai ketentuan hukum.",

      riwayat_dakwaan:
        "Bahwa Terdakwa dihadapkan ke persidangan dengan dakwaan yang disusun secara " +
        (p.dakwaan_bentuk || "tunggal") + ", yaitu melanggar " + p.pasal.join("; ") +
        ". Bahwa berdasarkan surat dakwaan tersebut, Penuntut Umum mendalilkan " +
        "Terdakwa telah melakukan perbuatan sebagaimana diuraikan dalam dakwaan, " +
        "dengan uraian kejadian sebagaimana diuraikan dalam bagian fakta persidangan.",

      fakta:
        "Menimbang, bahwa untuk membuktikan dakwaannya Penuntut Umum telah mengajukan " +
        p.jml_saksi + " orang saksi dan " + (p.jml_ahli || 0) + " orang ahli serta " +
        "barang bukti berupa " + p.bukti + ". Berdasarkan keterangan saksi-saksi yang " +
        "saling bersesuaian dan dihubungkan dengan keterangan Terdakwa serta barang " +
        "bukti, diperoleh fakta hukum sebagai berikut:\n\n" +
        p.kronologi,

      fakta_hukum:
        "Berdasarkan hasil pemeriksaan di persidangan, Majelis Hakim berpendapat " +
        "bahwa fakta-fakta hukum yang terungkap telah memenuhi seluruh unsur dari " +
        "pasal yang didakwakan, yaitu " + p.pasal.join("; ") + ". Unsur perbuatan " +
        "melawan hukum, unsur kesalahan, serta unsur akibat yang ditimbulkan " +
        "seluruhnya terpenuhi. Terdakwa mengetahui dan menyadari bahwa perbuatannya " +
        "bertentangan dengan hukum yang berlaku.",

      pertimbangan_hukum:
        "Menimbang, bahwa dalam pertimbangan hukumnya Majelis Hakim memperhatikan " +
        "hal-hal yang memberatkan dan hal-hal yang meringankan sebagai berikut:\n\n" +
        "Hal-hal yang memberatkan:\n" +
        p.memberatkan.map(function (x, i) { return (i + 1) + ". " + x; }).join("\n") + "\n\n" +
        "Hal-hal yang meringankan:\n" +
        p.meringankan.map(function (x, i) { return (i + 1) + ". " + x; }).join("\n") + "\n\n" +
        "Menimbang, bahwa tujuan pemidanaan bukan semata-mata pembalasan, melainkan " +
        "juga untuk mendidik dan memperbaiki diri Terdakwa serta memberikan rasa aman " +
        "kepada masyarakat. Dengan memperhatikan rasa keadilan dan kepatutan, Majelis " +
        "Hakim berpendapat bahwa pidana yang dijatuhkan kepada Terdakwa sebagaimana " +
        "dalam amar putusan di bawah ini telah tepat dan adil.",

      amar_putusan:
        "M E N G A D I L I :\n\n" +
        "1. Menyatakan Terdakwa " + p.terdakwa + " terbukti secara sah dan meyakinkan " +
        "bersalah melakukan tindak pidana " + p.amar_dasar + ";\n" +
        "2. Menjatuhkan pidana kepada Terdakwa oleh karena itu dengan pidana penjara " +
        "selama " + p.amar_teks + ";\n" +
        "3. Menetapkan masa penahanan yang telah dijalani Terdakwa dikurangkan " +
        "seluruhnya dari pidana yang dijatuhkan;\n" +
        "4. Menetapkan Terdakwa tetap berada dalam tahanan;\n" +
        "5. Menetapkan barang bukti sesuai dengan ketentuan yang berlaku;\n" +
        "6. Membebankan kepada Terdakwa membayar biaya perkara sejumlah " + p.biaya + ".",

      penutup:
        "Demikianlah diputuskan dalam rapat permusyawaratan Majelis Hakim " + p.pengadilan +
        " pada hari " + p.hari + ", tanggal " + p.tanggal_putusan + ", oleh " +
        p.majelis + ", Hakim Ketua Majelis, dengan dibantu oleh " +
        "Panitera Pengganti, diucapkan dalam persidangan terbuka untuk umum pada " +
        "hari dan tanggal yang sama oleh Majelis Hakim tersebut, dengan dihadiri " +
        "oleh Penuntut Umum dan Terdakwa didampingi Penasihat Hukum."
    };

    return {
      id: p.id,
      nomor: p.nomor,
      pengadilan: p.pengadilan,
      tanggal: p.tanggal,
      criminal_type: p.criminal_type,
      pasal: p.pasal.slice(),
      terdakwa: p.terdakwa,
      jml_kata: 0,
      tuntutan_bulan: p.tuntutan_bulan,
      riil_bulan: p.riil_bulan,
      prediksi_bulan: p.prediksi_bulan,
      tags: tags
    };
  }

  /* ---------- 10 sampel dokumen putusan -------------------------------- */
  const RAW = [
    {
      id: "NH-001",
      nomor: "241/Pid.B/2022/PN.Jkt.Sel",
      pengadilan: "Pengadilan Negeri Jakarta Selatan",
      tanggal: "2022-04-12",
      criminal_type: "Pencurian",
      pasal: ["Pasal 362 KUHP"],
      terdakwa: "Andi Saputra bin Rahman",
      lahir: "Jakarta", umur: 27, jk: "Laki-laki",
      alamat: "Jl. Kebagusan Raya No. 12, Jakarta Selatan",
      agama: "Islam", kerja: "Buruh Harian Lepas",
      tangkap: "3 November 2021",
      spdp: "SPDP/1102/XI/2021", acara: "biasa",
      jml_saksi: 4, jml_ahli: 0,
      bukti: "1 (satu) unit telepon genggam dan 1 (satu) buah tas",
      dakwaan_bentuk: "tunggal",
      tuntutan_dasar: "Pencurian sebagaimana diatur dalam Pasal 362 KUHP",
      tuntutan_teks: "1 (satu) tahun 6 (enam) bulan",
      amar_dasar: "Pencurian",
      amar_teks: "1 (satu) tahun penjara",
      biaya: "Rp2.000,00 (dua ribu rupiah)",
      hari: "Selasa", tanggal_putusan: "12 April 2022",
      majelis: "Hakim Ketua Majelis beserta dua Hakim Anggota",
      kronologi:
        "Bahwa pada hari Minggu, tanggal 31 Oktober 2021, sekitar pukul 14.30 WIB, " +
        "bertempat di sebuah minimarket di Jl. Cipete Raya, Terdakwa mengambil sebuah " +
        "tas milik saksi korban yang sedang diletakkan di meja kasir tanpa izin. " +
        "Perbuatan tersebut diketahui oleh petugas keamanan melalui rekaman CCTV dan " +
        "Terdakwa berhasil diamankan tidak jauh dari lokasi. Barang hasil kejahatan " +
        "sebagian telah dijual dan uangnya digunakan untuk keperluan sehari-hari.",
      memberatkan: ["Perbuatan Terdakwa meresahkan masyarakat.", "Terdakwa pernah dihukum sebelumnya."],
      meringankan: ["Terdakwa mengakui perbuatannya dan berjanji tidak mengulangi.", "Terdakwa bersikap sopan selama persidangan."],
      tuntutan_bulan: 18, riil_bulan: 12, prediksi_bulan: 13.4
    },
    {
      id: "NH-002",
      nomor: "88/Pid.B/2021/PN.Sby",
      pengadilan: "Pengadilan Negeri Surabaya",
      tanggal: "2021-09-27",
      criminal_type: "Penganiayaan",
      pasal: ["Pasal 351 ayat (1) KUHP"],
      terdakwa: "Budi Santoso bin Hartono",
      lahir: "Surabaya", umur: 34, jk: "Laki-laki",
      alamat: "Jl. Rungkut Asri No. 45, Surabaya",
      agama: "Kristen", kerja: "Karyawan Swasta",
      tangkap: "10 Mei 2021",
      spdp: "SPDP/0455/V/2021", acara: "biasa",
      jml_saksi: 5, jml_ahli: 1,
      bukti: "1 (satu) lembar visum et repertum",
      dakwaan_bentuk: "tunggal",
      tuntutan_dasar: "Penganiayaan sebagaimana diatur dalam Pasal 351 ayat (1) KUHP",
      tuntutan_teks: "10 (sepuluh) bulan",
      amar_dasar: "Penganiayaan",
      amar_teks: "8 (delapan) bulan",
      biaya: "Rp2.000,00 (dua ribu rupiah)",
      hari: "Senin", tanggal_putusan: "27 September 2021",
      majelis: "Hakim Ketua Majelis beserta dua Hakim Anggota",
      kronologi:
        "Bahwa pada hari Sabtu, tanggal 8 Mei 2021, sekitar pukul 22.00 WIB di depan " +
        "sebuah rumah makan, terjadi perselisihan antara Terdakwa dengan saksi korban " +
        "yang dipicu oleh kesalahpahaman. Dalam keadaan emosi, Terdakwa memukul wajah " +
        "saksi korban sebanyak dua kali sehingga mengakibatkan luka memar dan robek " +
        "pada bagian bibir sesuai hasil visum et repertum berupa luka ringan.",
      memberatkan: ["Terdakwa melakukan pemukulan di tempat umum."],
      meringankan: ["Terdakwa menyesali perbuatannya dan telah meminta maaf.", "Terdakwa belum pernah dihukum.", "Terdakwa merupakan tulang punggung keluarga."],
      tuntutan_bulan: 10, riil_bulan: 8, prediksi_bulan: 8.9
    },
    {
      id: "NH-003",
      nomor: "512/Pid.Sus/2022/PN.Mdn",
      pengadilan: "Pengadilan Negeri Medan",
      tanggal: "2022-08-03",
      criminal_type: "Narkotika",
      pasal: ["Pasal 114 ayat (2) UU No. 35 Tahun 2009 tentang Narkotika"],
      terdakwa: "Candra Wijaya bin Syafril",
      lahir: "Medan", umur: 31, jk: "Laki-laki",
      alamat: "Jl. Gatot Subroto No. 88, Medan",
      agama: "Islam", kerja: "Wiraswasta",
      tangkap: "14 Januari 2022",
      spdp: "SPDP/0777/I/2022", acara: "biasa",
      jml_saksi: 4, jml_ahli: 1,
      bukti: "5 (lima) paket narkotika jenis sabu dan 1 unit timbangan digital",
      dakwaan_bentuk: "subsidair",
      tuntutan_dasar: "tindak pidana narkotika sebagaimana diatur dalam Pasal 114 ayat (2) " +
        "jo. Pasal 132 ayat (1) UU Narkotika",
      tuntutan_teks: "6 (enam) tahun penjara",
      amar_dasar: "tindak pidana Narkotika",
      amar_teks: "5 (lima) tahun penjara",
      biaya: "Rp2.000,00 (dua ribu rupiah)",
      hari: "Rabu", tanggal_putusan: "3 Agustus 2022",
      majelis: "Hakim Ketua Majelis beserta dua Hakim Anggota",
      kronologi:
        "Bahwa pada hari Jumat, tanggal 14 Januari 2022, sekitar pukul 19.00 WIB di " +
        "sebuah warung kopi, Terdakwa ditangkap oleh petugas Badan Narkotika setelah " +
        "melakukan transaksi sabu kepada seorang pembeli. Dari tangan Terdakwa " +
        "disita 5 (lima) paket sabu dengan berat total 3,2 gram beserta timbangan " +
        "digital. Terdakwa mengaku memperoleh barang tersebut dari seseorang untuk " +
        "diedarkan kembali. Tidak ditemukan bukti Terdakwa sebagai pengedar besar.",
      memberatkan: ["Perbuatan Terdakwa sangat meresahkan masyarakat.", "Terdakwa mengedarkan narkotika kepada orang lain."],
      meringankan: ["Terdakwa mengakui perbuatannya secara terus terang.", "Terdakwa belum pernah dihukum."],
      tuntutan_bulan: 72, riil_bulan: 60, prediksi_bulan: 63.5
    },
    {
      id: "NH-004",
      nomor: "305/Pid.B/2020/PN.Bdg",
      pengadilan: "Pengadilan Negeri Bandung",
      tanggal: "2020-11-18",
      criminal_type: "Penggelapan",
      pasal: ["Pasal 372 KUHP"],
      terdakwa: "Dewi Lestari binti Sumarno",
      lahir: "Bandung", umur: 29, jk: "Perempuan",
      alamat: "Jl. Buah Batu No. 210, Bandung",
      agama: "Islam", kerja: "Karyawan Toko",
      tangkap: "20 Juli 2020",
      spdp: "SPDP/0633/VII/2020", acara: "biasa",
      jml_saksi: 3, jml_ahli: 0,
      bukti: "1 (satu) lembar kuitansi dan 1 (satu) unit mesin kasir",
      dakwaan_bentuk: "tunggal",
      tuntutan_dasar: "Penggelapan sebagaimana diatur dalam Pasal 372 KUHP",
      tuntutan_teks: "2 (dua) tahun penjara",
      amar_dasar: "Penggelapan",
      amar_teks: "1 (satu) tahun 6 (enam) bulan penjara",
      biaya: "Rp2.000,00 (dua ribu rupiah)",
      hari: "Rabu", tanggal_putusan: "18 November 2020",
      majelis: "Hakim Ketua Majelis beserta dua Hakim Anggota",
      kronologi:
        "Bahwa Terdakwa yang bekerja sebagai kasir pada sebuah toko elektronik telah " +
        "menguasai uang setoran penjualan milik pemilik toko sebesar Rp48.000.000,00 " +
        "untuk kepentingan pribadi. Perbuatan tersebut dilakukan secara bertahap " +
        "selama kurang lebih 4 (empat) bulan dan baru diketahui ketika dilakukan " +
        "audit internal. Terdakwa mengakui telah menggunakan uang tersebut untuk " +
        "membayar utang pribadi.",
      memberatkan: ["Perbuatan Terdakwa dilakukan secara berulang dan terencana.", "Terdakwa menikmati hasil kejahatan."],
      meringankan: ["Terdakwa mengakui perbuatannya.", "Terdakwa belum pernah dihukum.", "Terdakwa berjanji mengembalikan kerugian."],
      tuntutan_bulan: 24, riil_bulan: 18, prediksi_bulan: 19.8
    },
    {
      id: "NH-005",
      nomor: "167/Pid.B/2022/PN.Smg",
      pengadilan: "Pengadilan Negeri Semarang",
      tanggal: "2022-06-21",
      criminal_type: "Penipuan",
      pasal: ["Pasal 378 KUHP"],
      terdakwa: "Eko Prasetyo bin Waluyo",
      lahir: "Semarang", umur: 41, jk: "Laki-laki",
      alamat: "Jl. Majapahit No. 77, Semarang",
      agama: "Islam", kerja: "Karyawan Swasta",
      tangkap: "2 Maret 2022",
      spdp: "SPDP/0301/III/2022", acara: "biasa",
      jml_saksi: 5, jml_ahli: 0,
      bukti: "1 (satu) lembar perjanjian jual beli dan slip transfer",
      dakwaan_bentuk: "tunggal",
      tuntutan_dasar: "Penipuan sebagaimana diatur dalam Pasal 378 KUHP",
      tuntutan_teks: "2 (dua) tahun 6 (enam) bulan penjara",
      amar_dasar: "Penipuan",
      amar_teks: "2 (dua) tahun penjara",
      biaya: "Rp2.000,00 (dua ribu rupiah)",
      hari: "Selasa", tanggal_putusan: "21 Juni 2022",
      majelis: "Hakim Ketua Majelis beserta dua Hakim Anggota",
      kronologi:
        "Bahwa Terdakwa menawarkan sebuah mobil kepada saksi korban dengan dalih " +
        "kendaraan tersebut miliknya sendiri dan tidak dalam status jaminan. Saksi " +
        "korban kemudian membayar uang muka sebesar Rp75.000.000,00. Setelah " +
        "pembayaran, Terdakwa tidak menyerahkan kendaraan dan diketahui bahwa mobil " +
        "tersebut bukan milik Terdakwa serta digunakan untuk menipu korban lain.",
      memberatkan: ["Perbuatan Terdakwa mengakibatkan kerugian materiil yang besar.", "Terdakwa melakukan tipu muslihat yang terencana."],
      meringankan: ["Terdakwa bersikap sopan di persidangan.", "Terdakwa menyesali perbuatannya."],
      tuntutan_bulan: 30, riil_bulan: 24, prediksi_bulan: 24.7
    },
    {
      id: "NH-006",
      nomor: "411/Pid.B/2021/PN.Plg",
      pengadilan: "Pengadilan Negeri Palembang",
      tanggal: "2021-12-06",
      criminal_type: "Perjudian",
      pasal: ["Pasal 303 ayat (1) ke-2 KUHP"],
      terdakwa: "Fajar Ramadhan bin Idris",
      lahir: "Palembang", umur: 38, jk: "Laki-laki",
      alamat: "Jl. Sudirman No. 33, Palembang",
      agama: "Islam", kerja: "Pedagang",
      tangkap: "18 September 2021",
      spdp: "SPDP/0899/IX/2021", acara: "biasa",
      jml_saksi: 3, jml_ahli: 0,
      bukti: "uang tunai Rp1.500.000,00 dan 1 (satu) unit telepon genggam",
      dakwaan_bentuk: "tunggal",
      tuntutan_dasar: "perjudian sebagaimana diatur dalam Pasal 303 ayat (1) ke-2 KUHP",
      tuntutan_teks: "1 (satu) tahun penjara",
      amar_dasar: "Perjudian",
      amar_teks: "10 (sepuluh) bulan penjara",
      biaya: "Rp2.000,00 (dua ribu rupiah)",
      hari: "Senin", tanggal_putusan: "6 Desember 2021",
      majelis: "Hakim Ketua Majelis beserta dua Hakim Anggota",
      kronologi:
        "Bahwa pada hari Sabtu, tanggal 18 September 2021, sekitar pukul 23.00 WIB " +
        "di sebuah rumah, Terdakwa menyelenggarakan permainan judi jenis togel dan " +
        "menerima taruhan dari beberapa orang. Petugas kepolisian yang mendapat " +
        "informasi melakukan penggerebekan dan mengamankan Terdakwa beserta barang " +
        "bukti uang hasil taruhan. Terdakwa mengaku baru menjalankan usaha tersebut " +
        "beberapa minggu.",
      memberatkan: ["Perbuatan Terdakwa bertentangan dengan norma agama dan sosial."],
      meringankan: ["Terdakwa mengakui perbuatannya secara terus terang.", "Terdakwa belum pernah dihukum.", "Terdakwa menghidupi keluarganya."],
      tuntutan_bulan: 12, riil_bulan: 10, prediksi_bulan: 10.2
    },
    {
      id: "NH-007",
      nomor: "98/Pid.B/2020/PN.Mks",
      pengadilan: "Pengadilan Negeri Makassar",
      tanggal: "2020-05-14",
      criminal_type: "Pencemaran Nama Baik",
      pasal: ["Pasal 310 ayat (1) KUHP"],
      terdakwa: "Gita Anjani binti Taufik",
      lahir: "Makassar", umur: 33, jk: "Perempuan",
      alamat: "Jl. Perintis Kemerdekaan No. 56, Makassar",
      agama: "Islam", kerja: "Karyawan Swasta",
      tangkap: "1 Februari 2020",
      spdp: "SPDP/0155/II/2020", acara: "biasa",
      jml_saksi: 4, jml_ahli: 1,
      bukti: "1 (satu) tangkapan layar unggahan media sosial",
      dakwaan_bentuk: "tunggal",
      tuntutan_dasar: "pencemaran nama baik sebagaimana diatur dalam Pasal 310 ayat (1) KUHP",
      tuntutan_teks: "8 (delapan) bulan penjara",
      amar_dasar: "Pencemaran Nama Baik",
      amar_teks: "6 (enam) bulan penjara",
      biaya: "Rp2.000,00 (dua ribu rupiah)",
      hari: "Kamis", tanggal_putusan: "14 Mei 2020",
      majelis: "Hakim Ketua Majelis beserta dua Hakim Anggota",
      kronologi:
        "Bahwa Terdakwa mengunggah tulisan di media sosial yang berisi tuduhan " +
        "bahwa saksi korban melakukan perbuatan tercela tanpa dapat membuktikan " +
        "kebenarannya. Unggahan tersebut menyebar luas dan menimbulkan kerugian " +
        "reputasi bagi saksi korban. Terdakwa mengakui mengunggah tulisan karena " +
        "dilatarbelakangi permasalahan pribadi.",
      memberatkan: ["Unggahan Terdakwa menyebar luas dan merusak reputasi korban."],
      meringankan: ["Terdakwa telah menghapus unggahan dan meminta maaf.", "Terdakwa belum pernah dihukum."],
      tuntutan_bulan: 8, riil_bulan: 6, prediksi_bulan: 6.6
    },
    {
      id: "NH-008",
      nomor: "233/Pid.Sus/2021/PN.Dps",
      pengadilan: "Pengadilan Negeri Denpasar",
      tanggal: "2021-07-30",
      criminal_type: "Kekerasan Dalam Rumah Tangga",
      pasal: ["Pasal 44 ayat (1) UU No. 23 Tahun 2004 tentang PKDRT"],
      terdakwa: "Hendra Gunawan bin Suryadi",
      lahir: "Denpasar", umur: 36, jk: "Laki-laki",
      alamat: "Jl. Teuku Umar No. 145, Denpasar",
      agama: "Hindu", kerja: "Sopir",
      tangkap: "12 April 2021",
      spdp: "SPDP/0512/IV/2021", acara: "biasa",
      jml_saksi: 5, jml_ahli: 1,
      bukti: "1 (satu) lembar visum et repertum dan foto hasil kekerasan",
      dakwaan_bentuk: "tunggal",
      tuntutan_dasar: "kekerasan fisik dalam lingkup rumah tangga sebagaimana diatur dalam " +
        "Pasal 44 ayat (1) UU PKDRT",
      tuntutan_teks: "1 (satu) tahun 6 (enam) bulan penjara",
      amar_dasar: "Kekerasan Dalam Rumah Tangga",
      amar_teks: "1 (satu) tahun 4 (empat) bulan penjara",
      biaya: "Rp2.000,00 (dua ribu rupiah)",
      hari: "Jumat", tanggal_putusan: "30 Juli 2021",
      majelis: "Hakim Ketua Majelis beserta dua Hakim Anggota",
      kronologi:
        "Bahwa Terdakwa melakukan kekerasan fisik terhadap istrinya (saksi korban) " +
        "berupa pemukulan dan penjambakan yang mengakibatkan luka memar pada lengan " +
        "dan punggung sesuai visum et repertum. Perbuatan tersebut dilakukan " +
        "berulang dan dipicu oleh pertengkaran rumah tangga. Terdakwa mengakui " +
        "perbuatannya dan menyatakan menyesal.",
      memberatkan: ["Perbuatan Terdakwa dilakukan berulang terhadap korban.", "Korban adalah istri Terdakwa sendiri."],
      meringankan: ["Terdakwa menyesali perbuatannya dan berjanji tidak mengulangi.", "Terdakwa belum pernah dihukum."],
      tuntutan_bulan: 18, riil_bulan: 16, prediksi_bulan: 16.3
    },
    {
      id: "NH-009",
      nomor: "77/Pid.Sus-TPK/2022/PN.Jkt.Pst",
      pengadilan: "Pengadilan Tindak Pidana Korupsi pada PN Jakarta Pusat",
      tanggal: "2022-10-11",
      criminal_type: "Korupsi",
      pasal: ["Pasal 2 ayat (1) UU No. 31 Tahun 1999 jo. UU No. 20 Tahun 2001 tentang Tipikor"],
      terdakwa: "Ir. Bambang Setiawan, M.M.",
      lahir: "Yogyakarta", umur: 52, jk: "Laki-laki",
      alamat: "Jl. Menteng Raya No. 21, Jakarta Pusat",
      agama: "Islam", kerja: "Pegawai Negeri Sipil",
      tangkap: "5 Mei 2022",
      spdp: "SPDP/0333/V/2022", acara: "khusus",
      jml_saksi: 8, jml_ahli: 3,
      bukti: "dokumen proyek pengadaan dan rekening bank terkait",
      dakwaan_bentuk: "subsidair",
      tuntutan_dasar: "tindak pidana korupsi sebagaimana diatur dalam Pasal 2 ayat (1) " +
        "jo. Pasal 18 UU Tipikor",
      tuntutan_teks: "5 (lima) tahun penjara dan pidana denda",
      amar_dasar: "tindak pidana Korupsi",
      amar_teks: "4 (empat) tahun penjara dan denda Rp200.000.000,00",
      biaya: "Rp5.000,00 (lima ribu rupiah)",
      hari: "Selasa", tanggal_putusan: "11 Oktober 2022",
      majelis: "Hakim Ketua Majelis beserta dua Hakim Anggota",
      kronologi:
        "Bahwa Terdakwa selaku pejabat pembuat komitmen pada sebuah instansi " +
        "pemerintah menyalahgunakan kewenangannya dalam proyek pengadaan barang " +
        "sehingga menguntungkan diri sendiri dan orang lain serta merugikan keuangan " +
        "negara sebesar kurang lebih Rp1.800.000.000,00. Perbuatan tersebut " +
        "dilakukan secara sistematis dengan menggunakan dokumen yang tidak sesuai " +
        "kebutuhan riil.",
      memberatkan: ["Perbuatan Terdakwa merugikan keuangan negara dalam jumlah besar.", "Terdakwa tidak mendukung program pemberantasan korupsi."],
      meringankan: ["Terdakwa bersikap kooperatif selama pemeriksaan.", "Terdakwa memiliki tanggungan keluarga."],
      tuntutan_bulan: 60, riil_bulan: 48, prediksi_bulan: 50.9
    },
    {
      id: "NH-010",
      nomor: "154/Pid.B/2021/PN.Jkt.Ut",
      pengadilan: "Pengadilan Negeri Jakarta Utara",
      tanggal: "2021-03-09",
      criminal_type: "Pembunuhan",
      pasal: ["Pasal 338 KUHP"],
      terdakwa: "Iwan Kurniawan bin Dedi",
      lahir: "Bekasi", umur: 30, jk: "Laki-laki",
      alamat: "Jl. Pluit Raya No. 90, Jakarta Utara",
      agama: "Islam", kerja: "Karyawan Swasta",
      tangkap: "21 November 2020",
      spdp: "SPDP/0901/XI/2020", acara: "biasa",
      jml_saksi: 6, jml_ahli: 2,
      bukti: "1 (satu) bilah senjata tajam dan hasil otopsi",
      dakwaan_bentuk: "tunggal",
      tuntutan_dasar: "pembunuhan sebagaimana diatur dalam Pasal 338 KUHP",
      tuntutan_teks: "9 (sembilan) tahun penjara",
      amar_dasar: "Pembunuhan",
      amar_teks: "8 (delapan) tahun penjara",
      biaya: "Rp2.000,00 (dua ribu rupiah)",
      hari: "Selasa", tanggal_putusan: "9 Maret 2021",
      majelis: "Hakim Ketua Majelis beserta dua Hakim Anggota",
      kronologi:
        "Bahwa pada hari Jumat, tanggal 20 November 2020, sekitar pukul 23.30 WIB, " +
        "terjadi perkelahian antara Terdakwa dengan saksi korban. Dalam perkelahian " +
        "tersebut Terdakwa menusukkan senjata tajam ke arah tubuh saksi korban " +
        "sehingga mengakibatkan korban meninggal dunia sesuai hasil otopsi. " +
        "Terdakwa mengakui perbuatannya dan menyatakan tidak ada niat membunuh " +
        "sebelumnya.",
      memberatkan: ["Perbuatan Terdakwa menghilangkan nyawa orang lain.", "Perbuatan dilakukan dengan menggunakan senjata tajam."],
      meringankan: ["Terdakwa menyesali perbuatannya.", "Terdakwa belum pernah dihukum.", "Terdakwa berlaku sopan di persidangan."],
      tuntutan_bulan: 108, riil_bulan: 96, prediksi_bulan: 101.2
    }
  ];

  const INDO_LAW_DATASET = RAW.map(buildDocument);

  /* Hitung jumlah kata tiap dokumen */
  INDO_LAW_DATASET.forEach(function (doc) {
    var total = 0;
    XML_TAGS.forEach(function (t) {
      total += (doc.tags[t.key] || "").split(/\s+/).filter(Boolean).length;
    });
    doc.jml_kata = total;
  });

  /* ---------- Metrik evaluasi model ------------------------------------ */
  const MODEL_METRICS = {
    dataset_total: 21903,
    train_split: 17522,
    val_split: 2196,
    test_split: 2185,
    avg_sentence_months: 43.3,
    median_sentence_months: 36,
    indo_bert: {
      name: "NalarHukum AI v2 + Benchmark ML (XGBoost, LightGBM, CatBoost, ExtraTrees, Ridge, SVR)",
      type: "Hybrid LLM (Gemini 3.5 Flash & Groq GPT-OSS 120B + Guardrail Hukum) & Stacking ML",
      mae: 6.346,
      rmse: 10.571,
      r2: 0.899,
      params: "Gemini 3.5 Flash + Groq GPT-OSS 120B + 13 ML Base Models",
      epochs: "600 estimators",
      lr: "0.05",
      batch: "32",
      max_len: "140k n-gram + 512 SVD",
      seq_strategy: "LLM Penalaran Hukum + Guardrail UU + TF-IDF & SVD (384/512)"
    },
    baseline: {
      name: "TF-IDF + Ridge Regression",
      type: "Baseline Machine Learning (Sparse Features)",
      mae: 8.6,
      rmse: 11.9,
      r2: 0.512,
      features: "140.000 n-gram TF-IDF",
      solver: "Ridge (alpha=1.0)"
    },
    boosting: {
      name: "Stacking v2 Meta-Learner",
      type: "Ensemble Meta-Learner (Ridge alpha=30)",
      mae: 6.411,
      rmse: 10.774,
      r2: 0.895
    }
  };

  /* ---------- Distribusi rentang lama hukuman (bulan) ------------------ */
  const SENTENCE_DISTRIBUTION = [
    { bin: "0\u20136", min: 0, max: 6, count: 3120 },
    { bin: "6\u201312", min: 6, max: 12, count: 5480 },
    { bin: "12\u201318", min: 12, max: 18, count: 4210 },
    { bin: "18\u201324", min: 18, max: 24, count: 3050 },
    { bin: "24\u201336", min: 24, max: 36, count: 2460 },
    { bin: "36\u201348", min: 36, max: 48, count: 1580 },
    { bin: "48\u201360", min: 48, max: 60, count: 1240 },
    { bin: "60+", min: 60, max: 240, count: 1490 }
  ];

  /* ---------- Data sebaran Actual vs Predicted (test set, deterministik) */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rng) {
    var u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  var rng = mulberry32(20220412);
  var EVAL_SCATTER = [];
  for (var i = 0; i < 48; i++) {
    var actual;
    var r = rng();
    if (r < 0.4) actual = 4 + rng() * 14;
    else if (r < 0.72) actual = 14 + rng() * 18;
    else if (r < 0.9) actual = 32 + rng() * 28;
    else actual = 60 + rng() * 90;
    actual = Math.round(actual);
    var predicted = actual + gauss(rng) * 4.6;
    predicted = Math.max(1, Math.round(predicted * 10) / 10);
    EVAL_SCATTER.push({ actual: actual, predicted: predicted });
  }

  /* ---------- Skenario fokus teks -------------------------------------- */
  const TEXT_SCENARIOS = [
    { id: "full", label: "Teks Utuh (11 Bagian)", tags: XML_TAGS.map(function (t) { return t.key; }) },
    { id: "legal-core", label: "Inti Hukum (Fakta Hukum + Pertimbangan)", tags: ["fakta_hukum", "pertimbangan_hukum"] },
    { id: "facts", label: "Fakta & Kronologi", tags: ["fakta", "fakta_hukum"] },
    { id: "charge-verdict", label: "Dakwaan + Tuntutan + Amar", tags: ["riwayat_dakwaan", "riwayat_tuntutan", "amar_putusan"] },
    { id: "reasons-only", label: "Pertimbangan Hukum Saja", tags: ["pertimbangan_hukum"] }
  ];

  /* ---------- Ekspos ke global ---------------------------------------- */
  window.INDO_LAW = {
    XML_TAGS: XML_TAGS,
    TAG_LABELS: TAG_LABELS,
    CRIME_BASE: CRIME_BASE,
    DATASET: INDO_LAW_DATASET,
    MODEL_METRICS: MODEL_METRICS,
    SENTENCE_DISTRIBUTION: SENTENCE_DISTRIBUTION,
    EVAL_SCATTER: EVAL_SCATTER,
    TEXT_SCENARIOS: TEXT_SCENARIOS,
    CRIME_TYPES: Object.keys(CRIME_BASE)
  };
})();
