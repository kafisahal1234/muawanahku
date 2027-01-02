// Uji aturan pengulangan murottal (src/murottal_ulang.js). Jalankan: node test/murottal_ulang.mjs → "ULANG SALAH 0"
import { aturan, polos, langkah, mulaiDari, usulan, gantiUjung, teksBagian } from "../src/murottal_ulang.js";
let salah = 0;
const sama = (n, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) { salah++; console.log("SALAH", n, x, "seharusnya", y); } };
// putar dari s:a sampai selesai (atau n bacaan) → daftar "s:a"
const jalan = (d, s, a, n = 400) => { const st = aturan(d), r = []; let hit = { ayat: 1, bagian: 1 }; while (r.length < n) { r.push(s + ":" + a); const k = langkah(st, s, a, hit); if (!k) break; ({ s, a, hit } = k); } return r.join(" "); };
sama("bawaan polos", polos(aturan({})), true);
sama("nilai rusak", aturan({ murAyat: 9, murJeda: "x", murLingkup: "pilih", murDari: [4, 999] }), { ayat: 1, jeda: "0", bagian: 1, dari: null, sampai: null, lingkup: "terus" });
sama("lanjut ke surah berikut", jalan({}, 108, 3, 3), "108:3 109:1 109:2");
sama("akhir mushaf berhenti", jalan({}, 114, 5), "114:5 114:6");
sama("tiap ayat 2x", jalan({ murAyat: 2 }, 114, 5), "114:5 114:5 114:6 114:6");
sama("ayat terus", jalan({ murAyat: 0 }, 2, 255, 4), "2:255 2:255 2:255 2:255");
sama("satu surah 1x", jalan({ murLingkup: "surah" }, 108, 2), "108:2 108:3");
sama("satu surah 2x dari tengah", jalan({ murLingkup: "surah", murBagian: 2 }, 108, 3), "108:3 108:1 108:2 108:3");
const p = { murLingkup: "pilih", murDari: [4, 1], murSampai: [4, 2] };
sama("bagian 2x, ayat 2x", jalan({ ...p, murAyat: 2, murBagian: 2 }, 4, 1), "4:1 4:1 4:2 4:2 4:1 4:1 4:2 4:2");
sama("bagian lintas surah", jalan({ ...p, murDari: [112, 4], murSampai: [113, 1], murBagian: 2 }, 112, 4), "112:4 113:1 112:4 113:1");
sama("bagian terus", jalan({ ...p, murBagian: 0 }, 4, 2, 4), "4:2 4:1 4:2 4:1");
sama("di luar pilihan lanjut terus", jalan(p, 4, 50, 3), "4:50 4:51 4:52");
sama("Putar mulai dari pilihan", mulaiDari(aturan(p), [4, 77]), [4, 1]);
sama("Putar di surah lain", mulaiDari(aturan(p), [36, 1]), [36, 1]);
sama("usulan di ujung surah", usulan([108, 2]), { murDari: [108, 2], murSampai: [108, 3] });
sama("ujung terbalik", gantiUjung(aturan(p), "dari", [4, 9]), { murDari: [4, 9], murSampai: [4, 9] });
sama("teks bagian", teksBagian(aturan(p)), "1–2");
console.log("ULANG SALAH", salah); process.exit(salah ? 1 : 0);
