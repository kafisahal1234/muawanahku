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
export const BANK = [...BANK_THAHARAH, ...BANK_SHOLAT, ...BANK_IBADAH, ...BANK_MUAMALAH, ...BANK_KELUARGA, ...BANK_ADABQURAN, ...BANK_ADABILMU, ...BANK_HATI, ...SEHARI, ...SOSIAL, ...MODERN, ...BANK_TAJWID];
