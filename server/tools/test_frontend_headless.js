/**
 * Verifikasi Headless Engine & Script Frontend NalarHukum
 */
const fs = require('fs');
const path = require('path');

let baseFront = path.join(__dirname, '..', '..', 'Website');
if (!fs.existsSync(baseFront)) {
    baseFront = path.join(__dirname, '..', '..', 'Tugas Pak adri');
}
const srcDir = path.join(baseFront, 'src');

// Mock window object
global.window = global;

console.log("=== Menguji Skrip Frontend NalarHukum ===");

// 1. Load config.js
require(path.join(srcDir, 'config.js'));
console.log("  [PASS] config.js dimuat -> API_BASE:", window.NALAR_CONFIG.API_BASE);

// 2. Load auth.js
require(path.join(srcDir, 'auth.js'));
console.log("  [PASS] auth.js dimuat");

// 3. Load data.js
require(path.join(srcDir, 'data.js'));
console.log("  [PASS] data.js dimuat -> Best Model:", window.INDO_LAW.MODEL_METRICS.indo_bert.name);
console.log("         MAE:", window.INDO_LAW.MODEL_METRICS.indo_bert.mae, "| R2:", window.INDO_LAW.MODEL_METRICS.indo_bert.r2);

// 4. Load metrics.js
require(path.join(srcDir, 'metrics.js'));
console.log("  [PASS] metrics.js dimuat");

// 5. Load engine.js
require(path.join(srcDir, 'engine.js'));
console.log("  [PASS] engine.js dimuat -> LawEngine tersedia");

// 6. Test offline prediction fallback
async function testOfflineFallback() {
  console.log("\n--- Menguji Fallback Inferensi Lokal (Server Offline) ---");
  const sample = "Terdakwa terbukti melakukan pencurian 1 unit motor dengan merusak kunci gembok.";
  const res = await window.LawEngine.predictSentence(sample, { tuntutanBulan: 12 });
  
  console.log("  [PASS] Hasil Prediksi:", res.months, "bulan");
  console.log("         Rentang      :", res.low, "-", res.high, "bulan");
  console.log("         Sumber       :", res.source);
  console.log("         Model Version:", res.modelVersion);
  console.log("         Jenis Pidana :", res.crimeType);
  
  if (res.source === "simulation" && res.months > 0) {
    console.log("\n=== Seluruh Pengujian Frontend Headless Lulus 100%! ===");
  } else {
    throw new Error("Fallback offline tidak berjalan sesuai spesifikasi!");
  }
}

testOfflineFallback().catch(err => {
  console.error("FAIL:", err);
  process.exit(1);
});
