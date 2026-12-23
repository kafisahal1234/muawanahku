// v9.30 Golongan umur pemain kuis (keputusan pengguna 23 Des 2026: untuk semua umur; cukup tiga pilihan: Anak-anak, Remaja, Dewasa. Balita ada di Anak-anak, orang tua di Dewasa),
// nama main, dan antrean poin untuk papan peringkat (dikirim oleh kuis_peringkat.js). Semua di HP:
//   mq:kuis-gol[:<akun>] golongan · mq:kuis-nama[:<akun>] nama di papan · mq:kuis-antre[:<akun>] [{g, w (Senin pekan), p}]
import * as L from "./logic.js";
import { pelaku } from "./kabar.js";
import { identitasTamu } from "./kuis_tamu.js";

export const GOL = [
  { id: "anak", n: "Anak-anak", w: "#0E7490", ket: "Balita sampai SD. Ada gambar dan suara." },
  { id: "remaja", n: "Remaja", w: "#5B4A9E", ket: "SMP dan SMA. Fiqih, tajwid, dan pergaulan." },
  { id: "dewasa", n: "Dewasa", w: "#8A5520", ket: "Fiqih, kerja, keluarga, dan orang tua." },
];
export const gol = id => GOL.find(x => x.id === id) || null;

const akun = () => (pelaku() ? ":" + pelaku() : "");
const baca = (k, b) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? b : v; } catch (e) { return b; } };
const tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const dariTamu = () => { const t = !pelaku() && identitasTamu(); return t ? gol(t.gol) : null; };
/** golongan yang sedang bermain; null = belum pernah memilih */
let _g = {}; // simpanan bacaan per akun: golongan ditanya berkali-kali tiap layar digambar
export const golKini = () => { const k = "mq:kuis-gol" + akun(); return _g[k] || (_g[k] = gol(baca(k, "")) || null) || dariTamu(); };
export const setGol = id => { _g = {}; tulis("mq:kuis-gol" + akun(), id); };
/** tema kuis per golongan (rinciannya di kuis_level.js) */
export const PILIH_TEMA = {
  anak: ["rukun", "sholatku", "adabku", "hurufku", "surahku", "doa", "asma", "quran"],
  remaja: ["pergaulan", "fiqih", "quran", "tajwid", "adab", "asma", "doa"],
  dewasa: ["harian", "fiqih", "bekal", "quran", "tajwid", "adab", "asma", "doa"],
};
export const idGol = () => (golKini() || GOL[2]).id;
/** kemajuan anak disimpan terpisah dari orang dewasa yang memakai HP yang sama */
export const akhiranGol = () => (idGol() === "anak" ? "~anak" : "");

// ---------- nama main ----------
export const MAKS_NAMA = 20;
const KASAR = /\b(anjing|babi|bangsat|bajingan|kontol|memek|ngentot|jancok|jancuk|asu|goblok|tolol|setan|iblis|tai|pelacur|perek|lonte|bego|kampret|fuck|shit|bitch|sex|porno?)\b/i;
export const rapikanNama = t => String(t || "").replace(/[^\p{L}\p{M}\p{N} '.-]/gu, "").replace(/\s+/g, " ").trimStart().slice(0, MAKS_NAMA);
/** alasan nama ditolak, "" = boleh */
export function cekNama(t) {
  const n = rapikanNama(t).trim(); if (n.length < 2) return "Tulis nama minimal 2 huruf.";
  if (/\d{5,}/.test(n.replace(/[ .-]/g, ""))) return "Jangan menulis nomor HP."; if (!/\p{L}{2}/u.test(n)) return "Pakai huruf, ya."; if (KASAR.test(n)) return "Pilih nama yang baik.";
  return "";
}
// disimpan per kelompok simpanan: nama anak tidak bercampur dengan nama orang tuanya
const kunciNama = () => "mq:kuis-nama" + akhiranGol() + akun();
export const namaMain = () => baca(kunciNama(), "");
export const setNama = n => tulis(kunciNama(), rapikanNama(n).trim());
const SAMARAN = ["Kurma", "Zaitun", "Delima", "Anggur", "Bidara", "Lebah", "Merpati", "Bintang", "Fajar", "Melati"];
export const samaran = () => SAMARAN[Math.floor(Math.random() * SAMARAN.length)] + " " + (100 + Math.floor(Math.random() * 900));
/** usulan nama: staf = nama panggilan, tamu dewasa = kata pertama namanya, wali dan anak = nama samaran */
export function usulNama() {
  const p = pelaku(); if (idGol() === "anak" || /^w_/.test(p || "")) return samaran();
  if (p) { const s = L.staffById && L.staffById(p); const n = s && rapikanNama(s.panggilan || (s.nama || "").replace(/^(ust(adz|adzah)?\.?|ustz?\.?)\s*/i, "").split(" ")[0]); return n && !cekNama(n) ? n : samaran(); }
  const t = identitasTamu(), n = t && rapikanNama(String(t.nama || "").split(" ")[0]); return n && !cekNama(n) ? n : samaran();
}

// ---------- poin pekan ini dan antrean kirim ----------
export const seninIni = (t = L.today()) => L.addDays(t, -((L.hariDari(t) + 6) % 7));
const kunciAntre = () => "mq:kuis-antre" + akun();
export const antrean = () => baca(kunciAntre(), []);
export const simpanAntrean = l => tulis(kunciAntre(), l.filter(x => x.p > 0).slice(-12));
export function antre(poin) {
  const g = idGol(); if (!(poin > 0)) return; const l = antrean(), w = seninIni(), x = l.find(y => y.g === g && y.w === w);
  if (x) x.p += poin; else l.push({ g, w, p: poin }); simpanAntrean(l);
}
