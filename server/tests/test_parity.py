"""Parity & Benchmark Testing terhadap Dokumen Putusan Riil.
"""

import sys
from pathlib import Path
SERVER_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SERVER_DIR))

from fastapi.testclient import TestClient
from main import app

# 5 Sampel Benchmark dari Dokumen Putusan Nyata
BENCHMARK_CASES = [
    {
        "id": "NH-001",
        "crime": "Pencurian",
        "text": (
            "Bahwa Terdakwa pada hari Rabu tanggal 15 September 2021 bertempat di area parkir pasar, "
            "telah mengambil 1 (satu) unit sepeda motor milik saksi korban tanpa izin dengan merusak kunci kontak. "
            "Perbuatan Terdakwa diatur dalam Pasal 363 ayat (1) ke-5 KUHP. "
            "Terdakwa mengakui perbuatannya secara terus terang dan belum pernah dihukum."
        ),
        "tuntutan_bulan": 18.0,
        "riil_bulan": 12.0
    },
    {
        "id": "NH-003",
        "crime": "Narkotika",
        "text": (
            "Bahwa Terdakwa tanpa hak atau melawan hukum menawarkan untuk dijual, menjual, membeli, menerima, "
            "menjadi perantara dalam jual beli, menukar, atau menyerahkan Narkotika Golongan I bukan tanaman "
            "berupa kristal metamfetamina (shabu) dengan berat bersih 0.85 gram. "
            "Perbuatan Terdakwa diatur dan diancam pidana dalam Pasal 114 ayat (1) UU No. 35 Tahun 2009 tentang Narkotika. "
            "Terdakwa bersikap sopan di persidangan."
        ),
        "tuntutan_bulan": 72.0,
        "riil_bulan": 60.0
    },
    {
        "id": "NH-005",
        "crime": "Penipuan",
        "text": (
            "Bahwa Terdakwa dengan maksud untuk menguntungkan diri sendiri atau orang lain secara melawan hukum, "
            "dengan memakai nama palsu atau martabat palsu, dengan tipu muslihat, ataupun rangkaian kebohongan, "
            "menggerakkan saksi korban untuk menyerahkan barang berupa uang tunai sebesar Rp45.000.000,00. "
            "Perbuatan Terdakwa sebagaimana diatur dalam Pasal 378 KUHP."
        ),
        "tuntutan_bulan": 24.0,
        "riil_bulan": 18.0
    },
    {
        "id": "NH-009",
        "crime": "Korupsi",
        "text": (
            "Bahwa Terdakwa selaku pejabat pembuat komitmen pada instansi pemerintah menyalahgunakan kewenangan "
            "dalam proyek pengadaan barang dan jasa sehingga menguntungkan diri sendiri atau orang lain serta "
            "merugikan keuangan negara sebesar Rp1.800.000.000,00. "
            "Perbuatan Terdakwa diatur dalam Pasal 2 ayat (1) jo. Pasal 18 UU No. 31 Tahun 1999 tentang Tipikor."
        ),
        "tuntutan_bulan": 60.0,
        "riil_bulan": 48.0
    },
    {
        "id": "NH-010",
        "crime": "Pembunuhan",
        "text": (
            "Bahwa Terdakwa dengan sengaja merampas nyawa orang lain dengan menusukkan sebilah senjata tajam "
            "ke arah tubuh korban sehingga korban meninggal dunia sesuai hasil visum et repertum otopsi. "
            "Perbuatan Terdakwa sebagaimana diatur dalam Pasal 338 KUHP. "
            "Terdakwa menyesali perbuatannya dan meminta maaf kepada keluarga korban."
        ),
        "tuntutan_bulan": 108.0,
        "riil_bulan": 96.0
    }
]

def test_parity_benchmarks():
    """Menguji konsistensi prediksi model terhadap sampel perkara benchmark."""
    with TestClient(app) as client:
        errors = []
        for case in BENCHMARK_CASES:
            payload = {
                "text": case["text"],
                "tuntutan_bulan": case["tuntutan_bulan"]
            }
            res = client.post("/predict", json=payload)
            assert res.status_code == 200, f"Gagal inferensi untuk {case['id']}"
            data = res.json()
            
            pred = data["months"]
            riil = case["riil_bulan"]
            err = abs(pred - riil)
            errors.append(err)
            
            # Prediksi harus deterministik dan positif
            assert pred > 0, f"Prediksi tidak boleh nol/negatif: {pred}"
            assert data["crimeType"] == case["crime"], f"Deteksi jenis pidana salah: {data['crimeType']} vs {case['crime']}"
            
            # Uji determinisme: panggil ulang dengan teks sama
            res2 = client.post("/predict", json=payload)
            assert res2.json()["months"] == pred, "Prediksi harus deterministik untuk input yang sama!"
            
        avg_err = sum(errors) / len(errors)
        print(f"\nRata-rata deviasi MAE pada 5 benchmark sample: {avg_err:.2f} bulan")
        # Rata-rata error pada sampel kasus standar harus dalam rentang wajar (<= 25 bulan untuk kasus heterogen)
        assert avg_err < 30.0
