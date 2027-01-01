// Tiga mode Games Islami: Anak-anak, Remaja, Dewasa (keputusan pemilik 1 Jan 2027: Balita dihapus; yang pernah memilih Balita ditanya ulang; umurnya tidak ditulis atau dijelaskan di aplikasi).
// Belum memilih (atau simpanan lama "semua") = layar pilihan bergambar; bagian lain memakai mode anak dulu. Disimpan di HP per nama pemain: mq:kuis-gol[:<akun>][#<pemain>].
import { pelaku } from "./kabar.js";
import { idPemain } from "./kuis_pemain.js";

/** tiga mode (dipakai juga di main bersama keluarga) */
export const GOL = [
  { id: "anak", n: "Anak-anak", w: "#0E7490" },
  { id: "remaja", n: "Remaja", w: "#5B4A9E" },
  { id: "dewasa", n: "Dewasa", w: "#8A5520" },
];
export const gol = id => GOL.find(x => x.id === id) || null;
const kunci = () => { const p = pelaku(), id = idPemain(); return "mq:kuis-gol" + (p ? ":" + p : "") + (id ? "#" + id : ""); };
let _g = {}; // simpanan bacaan per pemain: ditanya berkali-kali tiap layar digambar
const simpanan = k => { if (!(k in _g)) { try { _g[k] = gol(localStorage.getItem(k)); } catch (e) { _g[k] = null; } } return _g[k]; };
export const golKini = () => simpanan(kunci()) || GOL[0];
export const sudahPilih = () => !!simpanan(kunci());
export const setGol = id => { const k = kunci(); _g[k] = gol(id); try { localStorage.setItem(k, id); } catch (e) { } };
export const idGol = () => golKini().id;
/** rak tema di Beranda kuis per pilihan: [judul rak, [id tema]] (rincian tema di kuis_level.js) */
const SERU = ["Seru dan pintar", ["hitungku", "hewanku", "warnaku", "inggris", "tahukah"]];
export const RAK = {
  anak: [SERU, ["Islam untuk adik", ["sholatku", "adabku", "rukun", "hurufku", "surahku", "sirahku", "doa"]]],
  remaja: [["Keseharian", ["pergaulan", "fiqih", "adab", "doa"]], ["Kisah dan keyakinan", ["sirahku", "aqidah"]], ["Al-Qur'an dan ilmunya", ["quran", "tafsirku", "tajwid", "asma", "ilmu"]], ["Pengetahuan umum", ["tahukah", "inggris", "hewanku"]]],
  dewasa: [["Keseharian", ["harian", "fiqih", "adab", "doa", "bekal"]], ["Kisah dan keyakinan", ["sirahku", "aqidah"]], ["Al-Qur'an dan ilmunya", ["quran", "tafsirku", "tajwid", "asma", "ilmu"]], ["Pengetahuan umum", ["tahukah"]]],
};
export const PILIH_TEMA = Object.fromEntries(Object.entries(RAK).map(([g, r]) => [g, r.flatMap(x => x[1])]));
/** tema yang bukan pelajaran agama */
export const UMUM = SERU[1];
/** tema untuk anak: soalnya langsung dibacakan */
export const ADIK = [...UMUM, ...RAK.anak[1][1].filter(x => x !== "doa" && x !== "sirahku")];
/** tema pembuka untuk yang belum pernah main */
export const AWAL = { anak: "hewanku", remaja: "pergaulan", dewasa: "harian" };
export const rapikanNama = t => String(t || "").replace(/[^\p{L}\p{M}\p{N} '.-]/gu, "").replace(/\s+/g, " ").trimStart().slice(0, 20);
