// v23.9 Potongan contoh ayat di Tajwid hanya boleh kehilangan tanda berhenti (waqaf), awal seperempat juz, sajdah, dan ruku'.
// Tanda baca seperti tanda mad (06E4), mim kecil (06E2), nun kecil, dan lingkaran kecil harus tetap ada. Jalankan: node test/tajwid_tanda.mjs
import { readFileSync } from "fs";
const src = readFileSync("src/tajwid_mulut.js", "utf8"), m = src.match(/WAQAF_Q = \/(\[.*?\])\/g/);
if (!m) { console.error("GAGAL: WAQAF_Q tidak ditemukan"); process.exit(1); }
const re = new RegExp(m[1]), BOLEH = new Set([0x6d6, 0x6d7, 0x6d8, 0x6d9, 0x6da, 0x6db, 0x6de, 0x6e9, 0x8d6]);
const hilang = new Map(); for (const ch of readFileSync("aset_quran/arab.json", "utf8")) if (re.test(ch)) hilang.set(ch.codePointAt(0), (hilang.get(ch.codePointAt(0)) || 0) + 1);
const salah = [...hilang].filter(([c]) => !BOLEH.has(c)), kurang = [...BOLEH].filter(c => !hilang.has(c));
if (salah.length || kurang.length) { console.error("GAGAL tanda baca ikut hilang:", salah.map(([c, n]) => c.toString(16) + " x" + n).join(", "), "| waqaf tidak terbuang:", kurang.map(c => c.toString(16)).join(", ")); process.exit(1); }
console.log("LULUS: hanya tanda berhenti yang dibuang dari potongan ayat");
