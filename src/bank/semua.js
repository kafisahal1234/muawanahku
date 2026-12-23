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
import { RINCI1 } from "./rinci1.js"; // rincian & alasan untuk soal yang jawabannya pendek
import { RINCI2 } from "./rinci2.js";
import { RINCI3 } from "./rinci3.js";
import { RINCI4 } from "./rinci4.js";
import { RINCI5 } from "./rinci5.js";
import { RINCI6 } from "./rinci6.js";
export const RINCI = { ...RINCI1, ...RINCI2, ...RINCI3, ...RINCI4, ...RINCI5, ...RINCI6 };
// Rincian ditaruh setelah poin yang sudah ada; contoh dan dasar tambahan digabung; `ringkas` mengganti jawaban singkat.
const lengkap = e => { const r = RINCI[e.id]; return r ? { ...e, ringkas: r.ringkas || e.ringkas, poin: [...(e.poin || []), ...(r.poin || [])], contoh: r.contoh || e.contoh, src: [...(e.src || []), ...(r.src || [])], ...(r.indo ? { indo: [...(e.indo || []), ...r.indo] } : null) } : e; };
export const BANK = [...BANK_THAHARAH, ...BANK_SHOLAT, ...BANK_IBADAH, ...BANK_MUAMALAH, ...BANK_KELUARGA, ...BANK_ADABQURAN, ...BANK_ADABILMU, ...BANK_HATI, ...SEHARI, ...SOSIAL, ...MODERN, ...BANK_TAJWID, ...TAJWID2, ...POKOK].map(lengkap);
