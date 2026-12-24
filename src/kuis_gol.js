// v11.3 Empat mode Games Islami: Balita, Anak-anak, Remaja, Dewasa (keputusan pengguna 24 Des 2026, menggantikan pilihan "Semua"; umurnya tidak ditulis atau dijelaskan di aplikasi).
// Belum memilih (atau simpanan lama "semua") = layar pilihan bergambar; bagian lain memakai mode anak dulu. Disimpan di HP per nama pemain: mq:kuis-gol[:<akun>][#<pemain>].
import { pelaku } from "./kabar.js";
import { idPemain } from "./kuis_pemain.js";

/** empat mode (dipakai juga di main bersama keluarga) */
export const GOL = [
  { id: "balita", n: "Balita", w: "#D9468A" },
  { id: "anak", n: "Anak-anak", w: "#0E7490" },
  { id: "remaja", n: "Remaja", w: "#5B4A9E" },
  { id: "dewasa", n: "Dewasa", w: "#8A5520" },
];
export const gol = id => GOL.find(x => x.id === id) || null;
const kunci = () => { const p = pelaku(), id = idPemain(); return "mq:kuis-gol" + (p ? ":" + p : "") + (id ? "#" + id : ""); };
let _g = {}; // simpanan bacaan per pemain: ditanya berkali-kali tiap layar digambar
const simpanan = k => { if (!(k in _g)) { try { _g[k] = gol(localStorage.getItem(k)); } catch (e) { _g[k] = null; } } return _g[k]; };
export const golKini = () => simpanan(kunci()) || GOL[1];
export const sudahPilih = () => !!simpanan(kunci());
export const setGol = id => { const k = kunci(); _g[k] = gol(id); try { localStorage.setItem(k, id); } catch (e) { } };
export const idGol = () => golKini().id;
/** rak tema di Beranda kuis per pilihan: [judul rak, [id tema]] (rincian tema di kuis_level.js) */
const SERU = ["Seru dan pintar", ["hitungku", "hewanku", "warnaku", "inggris", "tahukah"]];
export const RAK = {
  balita: [["Seru dan pintar", ["hewanku", "warnaku", "hitungku", "adabku", "hurufku"]]],
  anak: [SERU, ["Islam untuk adik", ["sholatku", "adabku", "rukun", "hurufku", "surahku", "doa"]]],
  remaja: [["Keseharian", ["pergaulan", "fiqih", "adab", "doa"]], ["Al-Qur'an dan ilmunya", ["quran", "tajwid", "asma"]], ["Pengetahuan umum", ["tahukah", "inggris", "hewanku"]]],
  dewasa: [["Keseharian", ["harian", "fiqih", "adab", "doa", "bekal"]], ["Al-Qur'an dan ilmunya", ["quran", "tajwid", "asma"]], ["Pengetahuan umum", ["tahukah"]]],
};
export const PILIH_TEMA = Object.fromEntries(Object.entries(RAK).map(([g, r]) => [g, r.flatMap(x => x[1])]));
/** tema yang bukan pelajaran agama */
export const UMUM = SERU[1];
/** tema untuk anak: soalnya langsung dibacakan */
export const ADIK = [...UMUM, ...RAK.anak[1][1].filter(x => x !== "doa")];
/** tema pembuka untuk yang belum pernah main */
export const AWAL = { balita: "hewanku", anak: "hewanku", remaja: "pergaulan", dewasa: "harian" };
export const rapikanNama = t => String(t || "").replace(/[^\p{L}\p{M}\p{N} '.-]/gu, "").replace(/\s+/g, " ").trimStart().slice(0, 20);
