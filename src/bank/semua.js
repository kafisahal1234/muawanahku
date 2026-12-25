// v8.61 — Semua bank tanya jawab (ikut paket "kitab", dimuat bersama isi kitab)
import { BANK_THAHARAH } from "./thaharah.js";
import { BANK_SHOLAT } from "./sholat.js";
import { BANK_IBADAH } from "./ibadah.js";
import { BANK_MUAMALAH } from "./muamalah.js";
import { BANK_KELUARGA } from "./keluarga.js";
import { BANK_ADABQURAN } from "./adabquran.js";
import { BANK_ADABILMU } from "./adabilmu.js";
import { BANK_HATI } from "./hati.js";
import { SEHARI } from "./sehari.js";
import { SOSIAL } from "./sosial.js";
import { MODERN } from "./modern.js";
import { BANK_TAJWID } from "./tajwid.js"; // v8.72
import { TAJWID2 } from "./tajwid2.js";
import { POKOK } from "./pokok.js"; // v9.39
import { BANK_AQIDAH } from "./aqidah.js"; // v18.2 dari kitab yang dulu belum dipakai bank
import { BANK_SIRAH } from "./sirah.js";
import { BANK_USHUL } from "./ushul.js";
import { BANK_LUGHAH } from "./lughah.js";
import { BANK_AKHLAK } from "./akhlak.js";
import { BANK_PELENGKAP } from "./pelengkap.js";
import { SOAL_ISI } from "./soal_kitab_isi.js"; // dari tools/bank/soal/*.txt
import { LUAS } from "./luas.js"; // keterangan yang searah dari kitab lain
import { PADANAN } from "./padanan.js"; // cara lain menanyakannya
import { RINCI1 } from "./rinci1.js"; // rincian & alasan untuk soal yang jawabannya pendek
import { RINCI2 } from "./rinci2.js";
import { RINCI3 } from "./rinci3.js";
import { RINCI4 } from "./rinci4.js";
import { RINCI5 } from "./rinci5.js";
import { RINCI6 } from "./rinci6.js";
export const RINCI = { ...RINCI1, ...RINCI2, ...RINCI3, ...RINCI4, ...RINCI5, ...RINCI6 };
// Rincian ditaruh setelah poin yang sudah ada; contoh dan dasar tambahan digabung; `ringkas` mengganti jawaban singkat.
const lengkap = e0 => { const p = PADANAN[e0.id], e = p ? { ...e0, alias: [e0.alias, p].filter(Boolean).join("|") } : e0, r = RINCI[e.id]; return r ? { ...e, ringkas: r.ringkas || e.ringkas, poin: [...(e.poin || []), ...(r.poin || [])], contoh: r.contoh || e.contoh, src: [...(e.src || []), ...(r.src || [])], ...(r.indo ? { indo: [...(e.indo || []), ...r.indo] } : null) } : e; };
export const BANK = [...BANK_THAHARAH, ...BANK_SHOLAT, ...BANK_IBADAH, ...BANK_MUAMALAH, ...BANK_KELUARGA, ...BANK_ADABQURAN, ...BANK_ADABILMU, ...BANK_HATI, ...SEHARI, ...SOSIAL, ...MODERN, ...BANK_TAJWID, ...TAJWID2, ...POKOK, ...BANK_AQIDAH, ...BANK_SIRAH, ...BANK_USHUL, ...BANK_LUGHAH, ...BANK_AKHLAK, ...BANK_PELENGKAP, ...SOAL_ISI].map(lengkap).map(e => (LUAS[e.id] ? { ...e, luas: LUAS[e.id] } : e));
// Padanan yang sama persis di dua soal: yang dipakai soal yang lebih khusus (ditulis belakangan), kecuali daftar ini.
const TETAP_AWAL = new Set("tahiyatul masjid|anak kecil jadi imam|hukum sholat berjamaah|sunnah wudhu|kapan wajib sholat|upah pekerja|lelah hidup|depresi|putus asa|begadang belajar|malas ibadah|mudik|urutan tashrif|jam berapa sholat dhuha|sholat taubat|tenggorokan|kapan wajib sholat|main hp terus".split("|"));
const pemilik = new Map();
for (const e of BANK) for (const a of e.alias.split("|")) if (a && !(TETAP_AWAL.has(a) && pemilik.has(a))) pemilik.set(a, e.id);
for (const e of BANK) e.alias = [...new Set(e.alias.split("|"))].filter(a => a && pemilik.get(a) === e.id).join("|");
