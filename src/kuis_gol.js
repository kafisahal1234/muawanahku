// v9.47 Golongan umur pemain kuis (keputusan pengguna 23 Des 2026: untuk semua umur; cukup tiga pilihan: Anak-anak, Remaja, Dewasa. Balita ada di Anak-anak, orang tua di Dewasa).
// Disimpan di HP per nama pemain: mq:kuis-gol[:<akun>][#<pemain>]. Nama pertama milik tamu memakai umur yang sudah diisi di kenalan tamu.
import { pelaku } from "./kabar.js";
import { identitasTamu } from "./tamu_id.js";
import { idPemain } from "./kuis_pemain.js";

export const GOL = [
  { id: "anak", n: "Anak-anak", w: "#0E7490", ket: "Balita sampai SD. Ada gambar dan suara." },
  { id: "remaja", n: "Remaja", w: "#5B4A9E", ket: "SMP dan SMA. Fiqih, tajwid, dan pergaulan." },
  { id: "dewasa", n: "Dewasa", w: "#8A5520", ket: "Fiqih, kerja, keluarga, dan orang tua." },
];
export const gol = id => GOL.find(x => x.id === id) || null;
const kunci = () => { const p = pelaku(), id = idPemain(); return "mq:kuis-gol" + (p ? ":" + p : "") + (id ? "#" + id : ""); };
let _g = {}; // simpanan bacaan per pemain: golongan ditanya berkali-kali tiap layar digambar
const simpanan = k => { if (!(k in _g)) { try { _g[k] = gol(localStorage.getItem(k)); } catch (e) { _g[k] = null; } } return _g[k]; };
/** golongan yang sedang bermain; null = belum pernah memilih */
export const golKini = () => { const x = simpanan(kunci()); if (x) return x; const t = !pelaku() && !idPemain() && identitasTamu(); return t ? gol(t.gol) : null; };
export const setGol = id => { const k = kunci(); _g[k] = gol(id); try { localStorage.setItem(k, id); } catch (e) { } };
export const idGol = () => (golKini() || GOL[2]).id;
/** tema kuis per golongan (rinciannya di kuis_level.js) */
export const PILIH_TEMA = {
  anak: ["rukun", "sholatku", "adabku", "hurufku", "surahku", "doa", "asma", "quran"],
  remaja: ["pergaulan", "fiqih", "quran", "tajwid", "adab", "asma", "doa"],
  dewasa: ["harian", "fiqih", "bekal", "quran", "tajwid", "adab", "asma", "doa"],
};
export const rapikanNama = t => String(t || "").replace(/[^\p{L}\p{M}\p{N} '.-]/gu, "").replace(/\s+/g, " ").trimStart().slice(0, 20);
