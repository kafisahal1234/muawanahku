// v9.47 Kuis Islami untuk semua umur (keputusan pengguna 23 Des 2026: tampilan, sistem desain, dan logika kuis dirombak; Anak-anak, Remaja, Dewasa; papan peringkat semua pengguna).
// Layar utama 4 tab (Beranda, Permainan, Juara, Tugas) → tema (5 level) → soal → hasil. Lulus (≥4 dari 6 benar) → level berikutnya terbuka, bintang 1–3, satu dahan pohon tumbuh.
// Empat macam soal: pilih jawaban (p), benar/salah (b), urutkan (u), pasangkan (m). Tanpa waktu, nyawa, dan konfeti.
// Soal tidak dikarang: soal tulisan tangan = tools/kuis/soal.mjs dan soal_umur.mjs (terikat bank tanya jawab atau fasal kitab); surah, huruf, Asmaul Husna, doa = disusun dari data aplikasi.
// Kemajuan di HP (kuis_dasar.js); golongan umur di kuis_gol.js; poin pekan ini dikirim ke papan juara (kuis_juara.js).
import { useState, useEffect } from "preact/hooks";
import { bunyi, bicara, sorak, sorakBenar, semangat, bacaNanti, izinAyat, hentiAyat, TombolAyat, TombolBacakan, pilihan, siapkanKata } from "./kuis_suara.js";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { segarkanTampilan } from "./store.js";
import { SURAH } from "./quran_meta.js";
import { HURUF } from "./buku_peta.js";
import { pasangHuruf } from "./quran.js";
import { data, simpan, beruntunHari, pangkat, catatMain, getar, arabSaja, puji, tenang, Kepala, Panggung, Bintang, Bintang3, Angka, Pilihan, Beruntun, Rayakan, misi, catatMisi, klaimMisi, TUGAS, HADIAH_MISI, langkah, pekanMain } from "./kuis_dasar.js";
import { TANAMAN, Pohon, Daun, Lebah, Langit, Bukit, waktuLangit } from "./kebun.js";
import { GAME, GambarGame, bukaGame, gameHariIni } from "./kuis_game.js";
import { Guci, IkonTab } from "./kuis_papan.js";
import { ModePilih, PilihAwal, MainHariIni, RakFilm, RakSirah, RuangMain, RuangQuran, JudulRuang } from "./gi_rumah.js";
import { golKini, idGol, sudahPilih, PILIH_TEMA, RAK, UMUM, AWAL } from "./kuis_gol.js";
import { useKuis, usePaketGambar, Rupa, Gb } from "./kuis_rupa.js";
import { BUAT_ANAK } from "./kuis_anak.js";
import { LembarPemain, namaPemain } from "./kuis_pemain.js";
import { TabJuara, CuplikanJuara, BarisJuara, tabKuis, bukaJuara, kirimNanti } from "./kuis_juara.js";
export { bukaJuara };
import { PENGINGAT } from "./pengingat.js";
import { PintuJalan, PintuPraktik, MisiNyata } from "./kuis_praktik.js";
import { PintuPetualang, RagamMain, RagamSimulasi, Tantangan7, sisaTantangan, Kotak, mainkanLangkah } from "./petualang.js";
import { PintuTangga, TanggaJuara, KartuPangkat, Emblem, tanggaKini } from "./arena_tangga.js";
import { RakKarya } from "./gi_karya.js";
import { TabBelajar, RakCetakBalita } from "./arena_belajar.js";
import { Adegan } from "./adegan.js";
import { CERITA } from "./petualang_isi.js";
import { PeragaSholat } from "./peraga.js";
import { rng, acak, namaSurah } from "./hariini.js";
import { Kuis, ambil, pengecoh, susun, mirip, soalLanjut, soalSurah, hasilSaya, infoPutaran } from "./kuis.js";

const rentang = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const TEMA = [
  { id: "fiqih", n: "Fiqih", w: "#0E6B5D", lv: ["Air dan najis", "Wudhu, mandi, tayammum", "Sholat", "Puasa, zakat, jenazah", "Haji dan jual beli"] },
  { id: "quran", n: "Al-Qur'an", w: "#2A5F9E", lv: ["Mengenal surah", "Sambung ayat: surah pendek", "Juz dan jumlah ayat", "Sambung ayat: Al-Fajr sampai Al-Bayyinah", "Sambung ayat: awal Juz 30"] },
  { id: "tajwid", n: "Tajwid", w: "#8A5520", lv: ["Tempat keluar huruf", "Tebal, tipis, memantul", "Nun dan mim", "Panjang mad", "Berhenti dan lainnya"] },
  { id: "adab", n: "Adab & Akhlak", w: "#A2433F", lv: ["Sehari-hari", "Menuntut ilmu", "Bersama Al-Qur'an", "Taubat dan sabar", "Lebih dalam"] },
  { id: "asma", n: "Asmaul Husna", w: "#8F6708", lv: ["Nama 1 sampai 20", "Nama 21 sampai 40", "Nama 41 sampai 60", "Nama 61 sampai 80", "Nama 81 sampai 99"] },
  { id: "doa", n: "Doa Harian", w: "#5A4A9C", lv: ["Setiap hari", "Rumah dan masjid", "Cuaca, jalan, dan sakit", "Ilmu dan perlindungan", "Doa pilihan"] },
  // anak-anak
  { id: "rukun", n: "Islam & Iman", w: "#0E7490", lv: ["Rukun Islam", "Rukun iman", "Malaikat", "Kitab, nabi, dan rasul", "Lebih dalam"] },
  { id: "sholatku", n: "Wudhu & Sholat", w: "#2A5F9E", lv: ["Ayo berwudhu", "Waktu sholat", "Gerakan sholat", "Di masjid", "Puasa Ramadhan"] },
  { id: "adabku", n: "Adab Anak Baik", w: "#B0432B", lv: ["Makan, tidur, salam", "Ayah, ibu, dan guru", "Bersama teman", "Sayang sesama", "Belajar dan mengaji"] },
  { id: "hurufku", n: "Huruf Hijaiyah", w: "#7A3B8F", lv: ["Alif sampai Kha", "Dal sampai Shad", "Dhad sampai Qaf", "Kaf sampai Ya", "Semua huruf"] },
  { id: "surahku", n: "Surah Pendek", w: "#2F7A3E", lv: ["Al-Fatihah, Al-Ikhlas sampai An-Nas", "Al-Kautsar sampai Al-Masad", "Al-Fil sampai Al-Ma'un", "At-Takatsur sampai Al-Humazah", "Az-Zalzalah sampai Al-Qari'ah"] },
  // pengetahuan umum (anak tidak harus tema Islam saja)
  { id: "hitungku", n: "Berhitung", w: "#D2562B", lv: ["Hitung gambarnya", "Penjumlahan", "Pengurangan", "Angka puluhan", "Kali dan bagi"] },
  { id: "hewanku", n: "Hewan & Alam", w: "#2F8A4B", lv: ["Kenal hewan", "Makanan dan suaranya", "Rumah dan tubuhnya", "Tumbuhan dan alam", "Juara alam"] },
  { id: "warnaku", n: "Warna & Bentuk", w: "#B8407F", lv: ["Nama warna", "Nama bentuk", "Campur warna", "Lanjutkan polanya", "Sisi dan sudut"] },
  { id: "inggris", n: "Bahasa Inggris", w: "#2766B5", lv: ["Hewan", "Makanan", "Warna dan angka", "Benda", "Kalimat pendek"] },
  { id: "tahukah", n: "Tahukah Kamu?", w: "#6B4BB0", lv: ["Sehari-hari", "Tubuhku dan sehat", "Indonesia", "Langit dan bumi", "Penemu dan dunia"] },
  // remaja dan dewasa
  { id: "pergaulan", n: "Pergaulan", w: "#A03A5C", lv: ["Berteman", "HP dan media sosial", "Menjaga diri", "Ibadah remaja", "Hati dan cita-cita"] },
  { id: "harian", n: "Kerja & Keluarga", w: "#1F5E93", lv: ["Mencari nafkah", "Jual beli dan utang", "Suami, istri, anak", "Zakat dan sedekah", "Ibadah di tengah kesibukan"] },
  { id: "bekal", n: "Bekal Hari Tua", w: "#54683A", lv: ["Ibadah saat sakit dan lemah", "Dzikir dan sholat malam", "Orang tua dan kerabat", "Takziah dan jenazah", "Warisan dan wasiat"] },
];
export const temaGol = (g = idGol()) => PILIH_TEMA[g].map(id => TEMA.find(x => x.id === id));
const CAMPUR = { id: "campur", n: "Campuran", w: "#22495A", lv: [] };
export const tema = id => TEMA.find(x => x.id === id) || CAMPUR;
const warna = t => `--kw:${t.w}`;
export const JML = 6;
const bintangDari = n => (n >= JML ? 3 : n === JML - 1 ? 2 : n === JML - 2 ? 1 : 0);

// ---------- kemajuan (di HP, lihat kuis_dasar.js) ----------
const bintang = (t, l) => ((data().b[t] || {})[l] || 0), semuaBintang = t => [1, 2, 3, 4, 5].map(l => bintang(t, l));
const terbuka = (t, l) => l === 1 || bintang(t, l - 1) > 0;
const lulus = t => [1, 2, 3, 4, 5].filter(l => bintang(t, l) > 0).length;
const berikut = t => { for (let l = 1; l <= 5; l++) if (!bintang(t, l)) return l; return 0; };

// ---------- menyusun soal ----------
const SET_SURAH = [[1, 112, 113, 114], rentang(108, 111), rentang(105, 107), rentang(102, 104), rentang(99, 101)];
function soalSurahku(H, r, l) {
  const set = SET_SURAH[l - 1], v = r(), S = "Mushaf Al-Qur'an Standar Indonesia (Kemenag RI)";
  if (v < 0.24) { const q = soalSurah(r, "arti", set); return { ...q, k: "p", kunci: "sa" + q.buka[1].s, s: S, j: "" }; }
  const q = soalLanjut(H, r, set); return q && { ...q, k: "p", kunci: "lj" + q.buka[1].s + "." + q.buka[1].a, t: `Apa lanjutannya? (${namaSurah(q.buka[1].s)})`, s: q.sumber, j: "" };
}
const nmHuruf = h => h.nama.replace(/\s*\(.*\)/, ""), HJ = HURUF.filter(h => h.id !== "h-hamzah"), S_HJ = "Urutan huruf hijaiyah";
function soalHuruf(H, r, l) {
  const set = l === 5 ? HJ : HJ.slice((l - 1) * 7, l * 7), x = ambil(r, set), v = r(), dasar = { s: S_HJ, j: "" };
  const lain = pengecoh(r, (l === 1 ? set : HJ.slice(0, l * 7)).filter(h => h !== x), (h, o) => nmHuruf(h).toLowerCase() !== nmHuruf(x).toLowerCase() && !/^ha'?$/i.test(nmHuruf(h) + "") && !o.includes(h));
  if (v < 0.14) { const i = HJ.indexOf(set[Math.floor(r() * (set.length - 3))]), p = HJ.slice(i, i + 4); return { ...dasar, k: "u", kunci: "hu" + x.id, t: "Urutkan huruf hijaiyah", o: p.map(h => h.ar), j: `Urutannya: ${p.map(nmHuruf).join(", ")}.` }; }
  if (v < 0.28) { const p = acak(set.filter(h => !/^h-haa?$/.test(h.id)), Math.floor(r() * 1e9)).slice(0, 4); return { ...dasar, k: "m", diam: 1, kunci: "hm" + p[0].id, t: "Pasangkan huruf dengan namanya", o: p.map(h => [h.ar, nmHuruf(h)]) }; }
  const { opsi, benar } = susun(r, x, lain), dua = /^h-haa?$/.test(x.id);
  if (v < 0.62 || dua) return { ...dasar, k: "p", diam: 2, kunci: "ha" + x.id, t: "Huruf apa ini?", ar: x.ar, tengah: 1, opsi: opsi.map(h => ({ t: nmHuruf(h) })), benar };
  return { ...dasar, k: "p", diam: 1, kunci: "hn" + x.id, t: `Yang mana huruf ${nmHuruf(x)}?`, opsi: opsi.map(h => ({ ar: h.ar })), benar };
}
const POOL_DOA = [
  [["keseharian", [0, 1, 2, 3, 4, 6, 8, 9, 11, 12]]], [["keseharian", [5, 7, 10, 13, 14, 15, 16, 17, 18, 20]]],
  [["waktu", [0, 6, 7, 9, 10]], ["perjalanan", [2, 5, 6]], ["kesehatan", [1, 3, 4]]],
  [["ilmu", [2, 5, 7, 8]], ["tolak-bala", [0, 3, 6, 8]], ["rezeki", [0, 2, 4]]],
  [["diri", [0, 3, 5, 6, 8, 9]], ["mustajab", [2, 3, 6, 8, 9]], ["rumah-tangga", [0, 6]], ["baca-quran", [2]]]];
const nmDoa = d => d[2].replace(/^Doa /, "").replace(/\s*\([^)]*\)/g, "").replace(/^./, c => c.toUpperCase());
function soalDoa(H, r, l) {
  const pool = POOL_DOA[l - 1].flatMap(([k, i]) => H.doa.filter(d => d[0] === k && i.includes(d[1]))), x = ambil(r, pool);
  const sl = pengecoh(r, pool.filter(d => d !== x), (c, o) => !mirip(nmDoa(c), nmDoa(x)) && !o.some(d => nmDoa(d) === nmDoa(c))); if (sl.length < 3) return null;
  const { opsi, benar } = susun(r, x, sl), arti = r() < 0.4 && x[5].length < 220;
  return { k: "p", kunci: "doa" + x[0] + x[1] + (arti ? "a" : ""), t: arti ? "Arti ini milik bacaan yang mana?" : "Ini bacaan untuk apa?", ...(arti ? { kutip: x[5] } : { ar: x[3], lt: x[4] }), opsi: opsi.map(d => ({ t: nmDoa(d) })), benar, j: arti ? "" : x[5].length < 200 ? `Artinya: ${x[5]}` : "", s: x[6], buka: ["dzikirBaca", { k: "doa", s: x[0], i: x[1] }] };
}
function soalAsma(H, r, l) {
  const a = (l - 1) * 20, k = H.asma.slice(a, Math.min(99, a + 20)), x = ambil(r, k), v = r(), dasar = { s: "Asmaul Husna, HR. At-Tirmidzi", buka: ["dzikirBaca", { k: "asmaul-husna" }] };
  if (v < 0.24) { const p = [x, ...pengecoh(r, k.filter(c => c !== x), (c, o) => !mirip(c[2], x[2]) && !o.some(y => mirip(y[2], c[2])))]; if (p.length < 4) return null; return { ...dasar, k: "m", kunci: "asm" + x[0], t: "Pasangkan nama Allah dengan artinya", o: p.map(c => [c[0], c[2]]), j: "" }; }
  const sl = pengecoh(r, k.filter(c => c !== x), (c, o) => !mirip(c[2], x[2]) && !o.some(y => mirip(y[2], c[2]))); if (sl.length < 3) return null;
  const { opsi, benar } = susun(r, x, sl);
  return v < 0.62 ? { ...dasar, k: "p", kunci: "asa" + x[0], t: `Apa arti ${x[0]}?`, ar: x[1], tengah: 1, opsi: opsi.map(c => ({ t: c[2] })), benar, j: "" }
    : { ...dasar, k: "p", kunci: "asn" + x[0], t: `Nama Allah yang berarti "${x[2]}" adalah …`, opsi: opsi.map(c => ({ t: c[0], ark: c[1] })), benar, j: "" };
}
function soalQuran(H, r, l) {
  if (l === 2 || l === 4 || l === 5) { const q = soalLanjut(H, r, l === 2 ? [1, ...rentang(99, 114)] : l === 4 ? rentang(89, 98) : rentang(78, 88)); return q && { ...q, k: "p", kunci: "lj" + q.buka[1].s + "." + q.buka[1].a, t: `Apa lanjutan ayat ini? (${namaSurah(q.buka[1].s)})`, s: q.sumber, j: "" }; }
  const set = l === 1 ? [1, 2, 12, 18, 36, 55, 67, ...rentang(93, 114)] : null, v = r(), S = "Mushaf Al-Qur'an Standar Indonesia (Kemenag RI)";
  if (v < 0.2) { const p = acak(l === 1 ? rentang(99, 114) : rentang(78, 98), Math.floor(r() * 1e9)).slice(0, 4).sort((a, b) => a - b); return { k: "u", kunci: "ur" + p[0], t: "Urutkan surah sesuai mushaf", o: p.map(namaSurah), j: "Nomor surahnya: " + p.join(", ") + ".", s: S, buka: ["quranAyat", { s: p[0], a: 1 }] }; }
  if (l === 1 && v < 0.4) { const u = pengecoh(r, set, (c, o) => !o.some(y => mirip(SURAH[y - 1][2], SURAH[c - 1][2])), 4); return { k: "m", kunci: "ps" + u[0], t: "Pasangkan surah dengan arti namanya", o: u.map(c => [namaSurah(c), SURAH[c - 1][2]]), j: "", s: S, buka: ["quranAyat", { s: u[0], a: 1 }] }; }
  const jn = l === 1 ? (v < 0.75 ? "arti" : "urut") : v < 0.45 ? "ayat" : v < 0.75 ? "juz" : "jenis", q = soalSurah(r, jn, set); return { ...q, k: "p", kunci: jn + q.buka[1].s, s: S, j: "" };
}
const BUAT = { quran: soalQuran, asma: soalAsma, doa: soalDoa, surahku: soalSurahku, hurufku: soalHuruf, ...BUAT_ANAK };
const besar = t => t[0].toUpperCase() + t.slice(1), pil = t => (t[0] === "#" ? { gb: t.slice(1), t: besar(t.slice(1)) } : { t }); // "#gajah" = pilihan bergambar
function dariBank(q, kunci, r) { // soal tulisan tangan → bentuk main
  const d = { k: q.k, kunci, t: q.t, j: q.j, s: q.s, ...(q.gb ? { gb: { gb: q.gb } } : {}), buka: q.id === "umum" ? null : q.kf ? [q.kf[0] === "safinah" ? "kitabFasal" : "maktabahBaca", { k: q.kf[0], n: q.kf[1], tr: 1 }] : ["fiqihMasalah", { id: q.id }] };
  if (q.k === "p") { const { opsi, benar } = susun(r, q.o[0], q.o.slice(1)); return { ...d, opsi: opsi.map(pil), benar }; }
  return q.k === "b" ? { ...d, y: q.y } : { ...d, o: q.o };
}
function kumpul(H, t, l, r, n) {
  const lihat = data().lihat, bank = (H.kuis || {})[t];
  if (bank) { // yang paling jarang muncul didahulukan; satu soal urut/pasang selalu ikut bila ada
    const c = bank[l - 1].map((q, i) => ({ q, kunci: t + l + "." + i, z: (lihat[t + l + "." + i] || 0) + r() * 0.9 })).sort((a, b) => a.z - b.z), khusus = c.find(x => "um".includes(x.q.k)), pilih = khusus && n > 1 ? [khusus] : [];
    c.forEach(x => { if (pilih.length < n && !pilih.includes(x) && !(x.q.id !== "umum" && pilih.some(y => y.q.id === x.q.id) && c.length > n + 2)) pilih.push(x); }); c.forEach(x => { if (pilih.length < n && !pilih.includes(x)) pilih.push(x); });
    return pilih.map(x => dariBank(x.q, x.kunci, r));
  }
  const buat = BUAT[t] || soalDoa, l2 = [], ada = new Set(), macam = {};
  for (let i = 0; i < 160 && l2.length < n; i++) { const q = buat(H, r, l); if (!q || ada.has(q.kunci) || (lihat[q.kunci] && i < 60 && r() < 0.7)) continue; if ("um".includes(q.k) && (macam[q.k] = (macam[q.k] || 0) + 1) > 1) continue; ada.add(q.kunci); l2.push(q); }
  return l2;
}
/** g = golongan untuk soal campuran */
export function susunSoal(H, t, l, seed, g = idGol(), jml = JML) {
  const r = rng(seed); let q;
  if (t === "campur") { const b = temaGol(g).flatMap(x => [1, 2, 3, 4, 5].filter(k => terbuka(x.id, k)).map(k => [x.id, k])), pilih = acak(temaGol(g).map(x => x.id), Math.floor(r() * 1e9)); q = pilih.slice(0, jml).map(id => kumpul(H, id, ambil(r, b.filter(x => x[0] === id))[1], r, 1)[0]).filter(Boolean); }
  else q = kumpul(H, t, l, r, jml);
  q = acak(q, Math.floor(r() * 1e9)); const i = q.findIndex(x => x.k === "p" || x.k === "b"); if (i > 0) q.unshift(...q.splice(i, 1)); // mulai dari soal yang ringan caranya
  return q.map(x => (x.k === "u" ? { ...x, tampil: acakBeda(x.o, r) } : x.k === "m" ? { ...x, kanan: acakBeda(x.o.map(y => y[1]), r) } : x));
}
const acakBeda = (l, r) => { for (let i = 0; i < 9; i++) { const a = acak(l, Math.floor(r() * 1e9)); if (a.some((x, j) => x !== l[j])) return a; } return [...l].reverse(); };


// ---------- layar utama ----------
const mainkan = (t, l) => { _sesi = null; bunyi("pilih"); sorak("mulai"); nav.go("kuisMain", { t, l }); };
export const mainkanKuis = mainkan; // v11.2 dipakai Tangga Juara
export const bintangKuis = (t, l) => bintang(t, l);
export function KuisPintu(p) { useApp(); return p && p.bersama ? html`<${Kuis} />` : html`<${KuisRumah} />`; }
/** Semua, Anak, Remaja, Dewasa: selalu terlihat, sekali ketuk langsung ganti */
// v11.2 (pengguna: "dirapikan, biar gak kebanyakan bagian, gak membingungkan"): empat bagian. Permainan dan Kuis bertingkat pindah ke layar sendiri dari Beranda.
const TAB = [["beranda", "Beranda"], ["belajar", "Belajar"], ["tugas", "Tantangan"], ["juara", "Juara"]];
function KuisRumah() {
  useApp(); const [tab, setTab] = useState(TAB.some(x => x[0] === tabKuis.v) ? tabKuis.v : "beranda"), [pemain, setPemain] = useState(false), d = data(), g = pangkat(d.poin), h = beruntunHari(), m = misi(), sisa = m.ok ? 0 : TUGAS.filter(([k, n]) => m[k] < n).length, perlu = sisa + sisaTantangan(), gl = golKini(), kecil = gl.id === "balita", bagian = kecil ? TAB.filter(x => x[0] === "beranda" || x[0] === "juara") : TAB; // balita: cukup bermain dan papan juara
  useEffect(() => { kirimNanti(); }, []); useEffect(() => { if (!sudahPilih()) setPemain(false); }, [sudahPilih()]); useEffect(() => { if (!bagian.some(x => x[0] === tab)) { tabKuis.v = "beranda"; setTab("beranda"); } }, [gl.id]);
  const ke = x => { if (x === tab) return; bunyi("ketuk"); tabKuis.v = x; setTab(x); window.scrollTo(0, 0); }, Isi = tab === "beranda" ? TabBeranda : tab === "belajar" ? TabBelajar : tab === "juara" ? TabJuaraLayar : TabTugas;
  if (!sudahPilih()) return html`<div class=${"kl kbn lbi qz w-" + waktuLangit()}><${Langit} kelas="qz-hero kecil"><${Kepala} judul="Games Islami" /><${Bukit} k=${1} /></${Langit}><div class="wrap qz-isi"><${PilihAwal} /></div></div>`;
  return html`<div class=${"kl kbn lbi qz m-" + gl.id + " w-" + waktuLangit()}><${Langit} kelas=${"qz-hero" + (tab === "beranda" ? "" : " kecil")}><${Kepala} judul=${tab === "beranda" ? "Games Islami" : TAB.find(x => x[0] === tab)[1]} />
      ${tab === "beranda" ? html`<div class="qz-diri"><button type="button" class="qz-siapa" aria-label=${`Pemain ${namaPemain()}, pangkat ${g.nama}. Ganti atau tambah nama`} onClick=${() => { bunyi("ketuk"); setPemain(true); }}><span class="lb-em" aria-hidden="true"><${Emblem} no=${g.no} kelas=${g.kelas} s=${46} /></span><span class="nm"><b><span>${namaPemain()}</span><${Icon} n="down" s=${16} w=${2.8} /></b><span class="blh" role="img" aria-label=${g.ke ? `${g.sisa} poin lagi menuju ${g.ke}` : "Tingkat tertinggi"}><i style=${`transform:scaleX(${Math.max(0.04, g.isi)})`}></i></span><small>${g.nama}, ${d.poin.toLocaleString("id-ID")} poin</small></span></button></div>` : null}<${Bukit} k=${1} /></${Langit}>
    <div class=${"wrap qz-isi t-" + tab} key=${tab + gl.id}><${Isi} d=${d} m=${m} h=${h} g=${g} ke=${ke} /></div>
    <nav class="lb-tab" aria-label="Bagian Games Islami" style=${kecil ? "grid-template-columns:repeat(2,minmax(0,160px));justify-content:center" : null}>${bagian.map(([x, n]) => html`<button type="button" key=${x} class=${tab === x ? "on" : ""} aria-current=${tab === x ? "page" : null} onClick=${() => ke(x)}><${IkonTab} n=${x === "beranda" ? "kebun" : x} /><span>${n}</span>${x === "tugas" && perlu ? html`<em aria-label=${perlu + " belum selesai hari ini"}>${perlu}</em>` : null}</button>`)}</nav>
    <${LembarPemain} open=${pemain} onClose=${() => setPemain(false)} /></div>`;
}
const TabJuaraLayar = ({ ke, d }) => html`<${KartuPangkat} /><${TabJuara} main=${() => ke("beranda")} /><${Lencana} d=${d} />`;
// v9.38 (pengguna: "dipisahkan, tapi tetap di dalam Kuis"): pintu khusus Sambung Ayat di Beranda & Permainan
const IkonSambung = () => html`<svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true"><rect x="2" y="2" width="60" height="44" rx="9" fill="#FFF8E7" /><path d="M54 15H34M28 15H10M54 26H44M22 26H10M54 37H24" stroke="#7A3B8F" stroke-width="4.5" stroke-linecap="round" /><rect x="25" y="20" width="16" height="12" rx="4" fill="#F6C54B" stroke="#8A5A05" stroke-width="2" stroke-dasharray="3 2.5" /></svg>`;
const BagianSambung = ({ besar }) => html`<button type="button" class=${"sb-pintu" + (besar ? " besar" : "")} onClick=${() => bukaGame("sambung")}><${IkonSambung} /><span><b>Sambung Ayat</b><small>Hafalan per surah, 3 level</small></span><${Icon} n="right" s=${20} /></button>`;
// pohon yang sedang tumbuh di depan bayangan pohon jadinya
const PohonTema = ({ t }) => { const n = lulus(t); return html`${n < 5 ? html`<${Pohon} t=${t} bt=${[3, 3, 3, 3, 3]} kelas="nanti" />` : null}<${Pohon} t=${t} bt=${semuaBintang(t)} />`; };
// tema pengetahuan umum bergambar benda, tema lain bergambar pohonnya
const GAMBAR_TEMA = { hitungku: ["apel", "balon"], hewanku: ["singa", "kupu"], warnaku: ["pelangi", "balon"], inggris: ["buku", "bus"], tahukah: ["roket", "bumi"] };
const HiasTema = ({ t }) => { const g = GAMBAR_TEMA[t]; usePaketGambar(); return g ? html`<span class="qz-hias" aria-hidden="true"><${Gb} n=${g[0]} /><${Gb} n=${g[1]} /></span>` : html`<${PohonTema} t=${t} />`; };
// v11.2 Beranda ringkas: Tangga Juara, lalu satu kotak pilihan main. Kuis bertingkat dan Permainan masing-masing satu layar.
function TabBeranda({ ke }) {
  usePaketGambar(); const hs = hasilSaya(), m = idGol(), adik = m === "balita" || m === "anak";
  const l = [["Petualangan", "14 perhentian dipandu", html`<${Gb} n="masjid" />`, "#1E7564", () => { bunyi("pilih"); nav.go("kuisPeta", {}); }],
    ["Cerita Pilihan", "Kisah pondok, kamu yang memilih", html`<${Adegan} g=${CERITA[0].kaver} />`, "#7A3B62", () => { bunyi("pilih"); nav.go("kuisCerita", {}); }],
    ["Kuis bertingkat", "Tema dan level", html`<${Pohon} t="fiqih" bt=${[3, 3, 2, 1, 0]} />`, "#0E6B5D", () => { bunyi("pilih"); nav.go("kuisRak", {}); }],
    ["Sambung Ayat", "Hafalan per surah", html`<${IkonSambung} />`, "#6E3A86", () => bukaGame("sambung")],
    ["Permainan", "Simulasi dan permainan lain", html`<${Gb} n="bola" />`, "#2766B5", () => { bunyi("pilih"); nav.go("kuisPermainan", {}); }],
    ["Pilah Kartu", "Seret ke keranjang", html`<span class="tiga"><i></i><i></i><i><${Icon} n="check" s=${24} w=${3} /></i></span>`, "#C2571A", () => { bunyi("pilih"); nav.go("kuisPilah", {}); }],
    ["Praktik ibadah", "Tonton, tirukan", html`<span class="or"><${PeragaSholat} pose="ruku" label="" /></span>`, "#0E6B5D", () => { bunyi("pilih"); nav.go("kuisPraktik", {}); }],
    ["Main bersama", "2 sampai 4 orang", html`<${Gb} n="rumah" />`, "#B0432B", () => { bunyi("pilih"); nav.go("kuisKeluarga", {}); }]];
  if (m === "balita") return html`<${ModePilih} /><${MainHariIni} m=${m} /><${RakFilm} m=${m} /><${RakSirah} m=${m} /><${RuangMain} m=${m} /><${RuangQuran} /><${RakKarya} /><${RakCetakBalita} /><p class="qz-ket">Gambar: Noto Emoji (Apache-2.0).</p>`;
  const Islam = html`<${JudulRuang} t="Islam dan Al-Qur'an" w="#0E6B5D" /><${Kotak} l=${l} />`;
  return html`<${ModePilih} />${adik ? html`<${MainHariIni} m=${m} /><${RakFilm} m=${m} /><${RakSirah} m=${m} /><${RuangMain} m=${m} /><${RuangQuran} />${Islam}<${PintuTangga} />` : html`<${PintuTangga} />${Islam}<${RakFilm} m=${m} /><${RakSirah} m=${m} /><${RuangMain} m=${m} />`}
    <${RakKarya} /><button type="button" class="qz-bersama" onClick=${() => { bunyi("pilih"); nav.go("kuis", { bersama: 1 }); }}><svg width="46" height="36" viewBox="0 0 54 40" aria-hidden="true"><rect x="6" y="5" width="42" height="32" rx="7" fill="#0E6B5D" /><path d="M13 14h18M13 21h13M13 28h16" stroke="#BFE8DC" stroke-width="3.500" stroke-linecap="round" /><circle cx="40" cy="25" r="9" fill="#F6B92C" /><path d="M36 25l3 3 5-6" stroke="#5B3B00" stroke-width="2.600" fill="none" stroke-linecap="round" stroke-linejoin="round" /></svg><span><b>Kuis bersama hari ini</b><small>${hs ? `Skor Anda ${hs.skor} dari 5` : "Lima soal yang sama untuk semua"}</small></span><${Icon} n="right" s=${20} /></button>
    <${CuplikanJuara} onBuka=${() => ke("juara")} />`;
}
/** v11.2 layar Kuis bertingkat (dulu bagian Beranda) */
export function KuisRak() {
  useApp(); const d = data(), g = idGol(), T = temaGol(g), baru = !T.some(x => lulus(x.id)), t = T.find(x => x.id === d.akhir && berikut(x.id)) || (baru && tema(AWAL[g])) || T.find(x => berikut(x.id)), l = t && berikut(t.id);
  return html`<div class="kl kbn qz" style="--kw:#0E6B5D"><${Panggung} judul="Kuis bertingkat" lagu="rumah"><p class="qz-pg-k">Pilih isinya, lalu naiki levelnya satu per satu.</p></${Panggung}><div class="wrap qz-isi" key=${g}>
    <${ModePilih} />${t ? html`<button type="button" class="qz-lanjut" style=${warna(t)} onClick=${() => mainkan(t.id, l)}><span><small>${baru ? "Mulai dari sini" : "Lanjutkan"}</small><b>${t.n}</b><em>Level ${l}: ${t.lv[l - 1]}</em><i><${Icon} n="play" s=${19} />${baru ? "Mulai main" : "Main"}</i></span><${PohonTema} t=${t.id} /></button>`
      : html`<button type="button" class="qz-lanjut" style=${warna(CAMPUR)} onClick=${() => mainkan("campur", 0)}><span><small>Semua level sudah lulus</small><b>Main campuran</b><em>6 soal dari semua tema</em><i><${Icon} n="play" s=${19} />Main</i></span><${Pohon} t="doa" bt=${[3, 3, 3, 3, 3]} /></button>`}
    ${RAK[g].map(([judul, isi]) => html`<section key=${judul}><h3 class="qz-j kc">${judul}</h3>
    <div class="qz-tema geser">${isi.map(tema).map(x => { const n = lulus(x.id); return html`<button type="button" key=${x.id} style=${warna(x)} aria-label=${`${x.n}, ${n} dari 5 level lulus`} onClick=${() => { bunyi("daun"); nav.go("kuisTema", { t: x.id }); }}><b>${x.n}</b><i aria-hidden="true">${[1, 2, 3, 4, 5].map(k => html`<u class=${bintang(x.id, k) ? "on" : ""}></u>`)}</i><${HiasTema} t=${x.id} /></button>`; })}
      ${judul === RAK[g][0][0] ? html`<button type="button" class="campur" style=${warna(CAMPUR)} onClick=${() => mainkan("campur", 0)}><b>Campuran</b><small>Soal dari semua tema</small><${Pohon} t="doa" bt=${[1, 2, 3, 1, 2]} /></button>` : null}</div></section>`)}</div></div>`;
}
/** v11.2 layar Permainan (dulu tab Permainan) */
export function KuisPermainan() { useApp(); const d = data(); return html`<div class="kl kbn qz" style="--kw:#6E3A86"><${Panggung} judul="Permainan" lagu="rumah" /><div class="wrap qz-isi"><${TabMain} d=${d} /></div></div>`; }

function TabMain({ d }) {
  const gh = gameHariIni(), sm = Object.values(d.sm || {}).reduce((a, x) => a + x, 0);
  return html`<button type="button" class="kl-cari" onClick=${() => nav.go("cariSemua")}><${Icon} n="search" s=${19} w=${2.4} /><span>Cari surah, doa, fiqih, kitab…</span></button><${PintuPraktik} /><${BagianSambung} besar=${true} /><h2 class="qz-j">Simulasi</h2><${RagamSimulasi} /><h2 class="qz-j">Permainan</h2><div class="gm-rak">${GAME.filter(x => x.id !== "sambung" || x.id === gh).sort((a, b) => (b.id === gh) - (a.id === gh)).map(x => { const s = (d.g || {})[x.id]; return html`<button type="button" key=${x.id} class=${"gm-k g-" + x.id + (x.id === gh ? " utama" : "")} onClick=${() => bukaGame(x.id)}><${GambarGame} g=${x.id} /><span>${x.id === gh ? html`<em>Hari ini poin 2 kali lipat</em>` : null}<b>${x.n}</b><small>${!s ? x.ket : x.id === "sambung" ? `${sm} bintang` : `Tingkat ${s.tk}`}</small></span></button>`; })}
      <button type="button" class="gm-k g-campur lebar" onClick=${() => mainkan("campur", 0)}><span><b>Main campuran</b><small>6 soal dari semua tema yang sudah terbuka</small></span><${Icon} n="play" s=${26} /></button></div>`;
}
// v9.38 lencana prestasi: dihitung dari kemajuan pemain ini, tidak pernah hilang (hari beruntun memakai rekor terpanjang)
function Lencana({ d }) {
  const sm = Object.keys(d.sm || {}), lv = Object.values(d.b || {}).flatMap(x => Object.values(x)), hari = Math.max(d.maks || 0, d.hari.n || 0);
  const l = [["Langkah pertama", d.poin > 0 ? 1 : 0, 1], ["3 hari beruntun", hari, 3], ["7 hari beruntun", hari, 7], ["Hafal pertama", sm.filter(k => k.endsWith(".1")).length, 1],
    ["10 bagian hafalan", sm.filter(k => k.endsWith(".1")).length, 10], ["500 poin", d.poin, 500], ["10 dahan tumbuh", lv.length, 10], ["10 level bintang 3", lv.filter(x => x === 3).length, 10]];
  const dapat = l.filter(x => x[1] >= x[2]).length;
  return html`<section class="lb-kt"><h2>Lencana ${dapat} dari ${l.length}</h2><ul class="ln">${l.map(([n, a, z], i) => html`<li key=${n} class=${a >= z ? "ok" : ""} style=${`--k:${i}`}><span class="ln-ic" aria-hidden="true"><${Icon} n=${a >= z ? "star" : "lock"} s=${22} w=${2.2} /></span><b>${n}</b><small>${a >= z ? "Diraih" : `${Math.min(a, z)} dari ${z}`}</small></li>`)}</ul></section>`;
}
function TabTugas({ d, m, h, g }) {
  const v = TUGAS.map(([k, n]) => Math.min(1, m[k] / n)), isi = v.reduce((a, x) => a + x, 0) / TUGAS.length;
  return html`<div>
    <${TanggaJuara} />
    <section class=${"ks-misi" + (m.ok ? " ok" : "")}><div class="lb-guci"><${Guci} isi=${m.ok ? 1 : isi} /><div><h2>${m.ok ? "Guci madu sudah penuh" : "Penuhi guci madu"}</h2><p>${m.ok ? `Hadiah ${HADIAH_MISI} poin sudah masuk. Besok ada tugas baru.` : `Selesaikan tiga tugas hari ini, hadiahnya ${HADIAH_MISI} poin.`}</p></div></div>
      <ul>${TUGAS.map(([k, n, tx], i) => { const x = Math.min(n, m[k]); return html`<li key=${k} class=${x >= n ? "ok" : ""}><i aria-hidden="true">${x >= n ? html`<${Icon} n="check" s=${15} w=${3.2} />` : null}</i><span>${tx}<u aria-hidden="true"><s style=${`transform:scaleX(${v[i]})`}></s></u></span><b>${x} dari ${n}</b></li>`; })}</ul></section>
    <${PintuJalan} />
    <${Tantangan7} />
    <section class="lb-kt"><h2>${h > 1 ? `${h} hari beruntun` : h ? "Sudah main hari ini" : "Main setiap hari"}</h2><div class="lb-pekan">${pekanMain().map(x => html`<span key=${x.t} class=${(x.main ? "on" : "") + (x.kini ? " kini" : "")}><i>${x.main ? html`<${Icon} n="check" s=${17} w=${3.2} />` : null}</i><small>${x.n}</small></span>`)}</div></section>
    <${MisiNyata} />
    </div>`;
}
// daftar level satu tema: pohon di atas, lima kartu level di bawah
export function KuisTema({ t }) {
  useApp(); const x = tema(t), n = lulus(t), sb = semuaBintang(t), bt = sb.reduce((a, l) => a + l, 0), tn = TANAMAN[t] || TANAMAN.doa, [goyang, setGoyang] = useState(0);
  return html`<div class="kl kbn qz qz-t" style=${warna(x)}><div class="qz-pg tema"><${Kepala} judul=${x.n} />
      <div class="isi"><div><b>${n === 5 ? "Semua level lulus" : `${n} dari 5 level lulus`}</b><small>${bt} dari 15 bintang</small><button type="button" onClick=${() => nav.go("quranAyat", { s: tn.qs[0], a: tn.qs[1] })}>Pohon ${tn.n}, QS. ${tn.ayat}</button></div>
        <button type="button" class="kbn-sentuh" aria-label=${`Goyangkan pohon ${tn.n}, ${n} dahan dan ${bt} buah`} onClick=${() => { setGoyang(goyang + 1); bunyi("daun"); getar(10); }}><span key=${goyang} class=${goyang ? "goyang" : ""}><${Pohon} t=${t} bt=${sb} kelas="besar" />${goyang ? html`<${Daun} />` : null}</span></button></div></div>
    <div class="wrap qz-isi"><ol class="qz-level">${x.lv.map((nama, i) => { const l = i + 1, b = bintang(t, l), buka = terbuka(t, l); return html`<li key=${l} class=${b ? "ok" : buka ? "kini" : "kunci"}><button type="button" disabled=${!buka} aria-label=${`Level ${l}, ${nama}${b ? `, ${b} bintang` : buka ? "" : ", masih terkunci"}`} onClick=${() => mainkan(t, l)}><i>${buka ? l : html`<${Icon} n="lock" s=${20} w=${2.2} />`}</i><span><b>${nama}</b>${b ? html`<${Bintang} n=${b} s=${18} />` : html`<small>${buka ? "6 soal" : `Lulus level ${l - 1} dulu`}</small>`}</span>${buka ? html`<em>${b ? "Ulangi" : "Main"}</em>` : null}</button></li>`; })}</ol></div></div>`;
}

// ---------- bermain ----------
let _sesi = null; // disimpan di luar layar supaya kembali dari "Pelajari" tidak mengulang permainan
function BenarSalah({ q, jw, onJawab }) {
  return html`<div class="kl-bs">${[[0, "Salah"], [1, "Benar"]].map(([v, t]) => html`<button type="button" key=${v} class=${"kl-op" + (!jw ? "" : v === q.y ? " benar" : v === jw.i ? " salah" : " redup")} disabled=${!!jw} onClick=${() => onJawab({ ok: v === q.y, i: v })}><i class=${"tk" + (v ? "" : " s")} aria-hidden="true"><${Icon} n=${v ? "check" : "x"} s=${25} w=${3} /></i><span>${t}</span>${jw && jw.ok && v === jw.i ? html`<${Daun} />` : null}</button>`)}</div>`;
}
function Urutkan({ q, jw, onJawab }) {
  const [u, setU] = useState(jw ? jw.u : []), penuh = u.length === q.o.length;
  const ketuk = x => { if (jw) return; bunyi(u.includes(x) ? "batal" : "kata", u.length); setU(u.includes(x) ? u.filter(y => y !== x) : [...u, x]); };
  return html`<p class="kl-cara">${jw ? "" : "Ketuk satu per satu dari yang pertama. Ketuk lagi untuk membatalkan."}</p>
    <div class="kl-ops">${(jw ? q.o : q.tampil).map((x, i) => { const n = u.indexOf(x), st = jw ? (u[i] === x ? " benar" : " salah") : n >= 0 ? " pilih" : ""; return html`<button type="button" key=${x} class=${"kl-op urut" + st} disabled=${!!jw} aria-pressed=${n >= 0} onClick=${() => ketuk(x)}><i>${jw ? i + 1 : n >= 0 ? n + 1 : ""}</i><span>${x}</span>${jw && u[i] !== x ? html`<small>Anda: nomor ${n + 1}</small>` : null}</button>`; })}</div>
    ${jw ? null : html`<button type="button" class="kl-lanjut" disabled=${!penuh} onClick=${() => onJawab({ ok: u.every((x, i) => x === q.o[i]), u })}>Periksa urutan</button>`}`;
}
function Pasangkan({ q, jw, onJawab }) {
  const [pas, setPas] = useState(jw ? q.o.map(x => x[0]) : []), [kiri, setKiri] = useState(""), [keliru, setKeliru] = useState(0), [goyang, setGoyang] = useState("");
  const kanan = v => { if (jw || !kiri) return; if (q.o.find(x => x[0] === kiri)[1] === v) { const p = [...pas, kiri]; setPas(p); setKiri(""); getar(10); if (p.length < q.o.length) bunyi("kata", p.length + 1); if (p.length === q.o.length) onJawab({ ok: keliru <= 1, keliru }); } else { bunyi("salah"); setKeliru(keliru + 1); setGoyang(v); setTimeout(() => setGoyang(""), 420); } };
  const ke = v => pas.findIndex(p => (q.o.find(x => x[0] === p) || [])[1] === v);
  return html`<p class="kl-cara">${jw ? (jw.keliru > 1 ? `Selesai dengan ${jw.keliru} kali keliru. Paling banyak 1 supaya dihitung benar.` : "") : kiri ? `Sekarang pilih pasangan "${kiri}" di kanan.` : "Pilih yang kiri dulu, lalu pasangannya di kanan."}</p>
    <div class="kl-pas"><div>${q.o.map(([a]) => { const n = pas.indexOf(a); return html`<button type="button" key=${a} class=${"kl-op" + (n >= 0 ? " p" + n : kiri === a ? " pilih" : "") + (arabSaja(a) ? " arab" : "")} disabled=${n >= 0} aria-pressed=${kiri === a} onClick=${() => { bunyi("pilih"); setKiri(kiri === a ? "" : a); }}><span>${a}</span></button>`; })}</div>
      <div>${q.kanan.map(v => { const n = ke(v); return html`<button type="button" key=${v} class=${"kl-op" + (n >= 0 ? " p" + n : "") + (goyang === v ? " goyang" : "") + (arabSaja(v) ? " arab" : "")} disabled=${n >= 0} onClick=${() => kanan(v)}><span>${v}</span></button>`; })}</div></div>`;
}
const lanjutan = q => /^lj/.test(q.kunci) && q.buka; // soal sambung ayat: lanjutannya dibacakan qari
const jawabanBenar = q => (q.k === "p" ? q.opsi[q.benar].ar || q.opsi[q.benar].t : q.k === "b" ? (q.y ? "Benar" : "Salah") : "");
/** teks soal untuk dibacakan; bacaan Arab dan nama huruf tidak dibacakan suara HP */
export function teksBaca(q) {
  if (q.diam === 1) return ""; const op = q.diam ? [] : q.k === "p" ? q.opsi.map(o => (!o.ar && o.t && !arabSaja(o.t) ? o.t : "")) : q.k === "u" ? q.tampil.filter(x => !arabSaja(x)) : [];
  return q.t + (q.kutip ? ". " + q.kutip : "") + (q.k === "b" ? ". Benar, atau salah?" : op.filter(Boolean).length > 1 ? ". " + op.filter(Boolean).join(". ") + "." : "");
}
/** kalimat rekaman untuk soal ini; bahasa Inggris dibacakan suara berbahasa Inggris */
const ucapan = q => q.ucap || q.t;
export const bacakanSoal = (q, hp) => (q ? bicara(ucapan(q)) || (hp ? bicara(teksBaca(q), true) : false) : false);
/** satu soal: pertanyaan (di panggung berwarna) dan jawabannya; dipakai level kuis dan main bersama keluarga */
export const TanyaSoal = ({ q, jw }) => html`<div class=${"qz-tanya" + (q.rumus ? " rumus" : q.t.length > 74 ? " pjg" : "")} key=${q.kunci}><h2>${q.t}</h2>${jw ? null : html`<${TombolBacakan} t=${ucapan(q)} panjang=${teksBaca(q)} />`}${q.gb ? html`<div class=${"rp-soal" + (q.gb.hit || q.gb.pola || q.gb.campur ? " lebar" : "")}><${Rupa} o=${q.gb} /></div>` : null}
  ${q.ar ? html`<p class=${"kl-ar" + (q.tengah ? " tengah" : "")} dir="rtl">${q.ar}</p>` : null}${q.lt ? html`<p class="kl-lt">${q.lt}</p>` : null}${q.kutip ? html`<p class="kl-kutip">${q.kutip}</p>` : null}</div>`;
export const JawabSoal = ({ q, jw, hilang = [], onJawab }) => { const P = q.k === "p" ? Pilihan : q.k === "b" ? BenarSalah : q.k === "u" ? Urutkan : Pasangkan; return html`<${P} key=${q.kunci} q=${q} jw=${jw} hilang=${hilang} onJawab=${onJawab} />`; };
/** anak-anak: soal langsung dibacakan bila suara orang menyala */
export function useBacakan(q, aktif) { useEffect(() => { if (!q || !aktif) return; const p = pilihan(); if (!p.on || !p.bicara) return; const w = setTimeout(() => bacakanSoal(q), 550); return () => clearTimeout(w); }, [q && q.kunci]); }
export function KuisMain({ t, l }) {
  useApp(); pasangHuruf(); const { H, err } = useKuis(), x = tema(t), [, ulang] = useState(0), segar = () => ulang(n => n + 1);
  if (H && (!_sesi || _sesi.t !== t || _sesi.l !== l)) _sesi = { t, l, q: susunSoal(H, t, l, Date.now() & 0x7fffffff), i: 0, jw: [], run: 0, maks: 0, poin: 0, bantu: true, hilang: [], hasil: null };
  const s = H ? _sesi : null; useBacakan(s && !s.hasil && !s.jw[s.i] ? s.q[s.i] : null, true); useEffect(() => { if (s && s.q[s.i + 1]) siapkanKata(ucapan(s.q[s.i + 1])); }, [s && s.i]);
  useEffect(() => { window.scrollTo(0, 0); }, [s && s.i, s && !!s.hasil, t, l]);
  if (!s) return html`<div class="kl kl-m qz" style=${warna(x)}><${Panggung} judul=${x.n} /><div class="wrap qz-isi">${err ? html`<p class="kl-kosong">${err}</p>` : html`<${Kerangka} n=${4} />`}</div></div>`;
  if (s.hasil) return html`<${Hasil} s=${s} x=${x} />`;
  const q = s.q[s.i], jw = s.jw[s.i], judul = t === "campur" ? "Campuran" : `${x.n}, level ${l}`;
  const jawab = j => { if (s.jw[s.i]) return; s.jw[s.i] = j; if (j.ok) { s.run++; s.maks = Math.max(s.maks, s.run); s.dapat = 10 + (s.run >= 3 ? 5 : 0); s.poin += s.dapat; getar(12); bunyi("benar", s.run); if (!(q.sebut && bicara(q.sebut, false, 0.35))) sorakBenar(s.run); catatMisi("r", s.run); } else { s.run = 0; s.dapat = 0; getar(20); bunyi("salah"); semangat(); }
    izinAyat(); if (lanjutan(q)) { const b = q.buka[1]; bacaNanti(b.s, b.a + 1, j.ok ? 900 : 700); } const d = data(); d.lihat[q.kunci] = (d.lihat[q.kunci] || 0) + 1; simpan(); segar(); };
  const lanjut = () => { hentiAyat(); bunyi("ketuk"); s.hilang = []; if (s.i < s.q.length - 1) s.i++; else selesai(s); segar(); };
  const bantu = () => { bunyi("daun"); s.bantu = false; s.hilang = acak(q.opsi.map((_, i) => i).filter(i => i !== q.benar), Date.now() & 0xffff).slice(0, 2); segar(); };
  const benar = s.jw.filter(j => j && j.ok).length, campur = t === "campur", bt = campur ? [0, 0, 0, 0, 0] : semuaBintang(t);
  return html`<div class="kl kl-m qz" style=${warna(x)}><${Panggung} judul=${judul} kanan=${s.run >= 2 ? html`<${Beruntun} n=${s.run} />` : null} ruas=${s.q.map((_, i) => { const j = s.jw[i]; return j ? (j.ok ? "ok" : "no") : i === s.i ? "kini" : ""; })} label=${`Soal ${s.i + 1} dari ${s.q.length}, ${benar} benar`}><${TanyaSoal} q=${q} jw=${jw} />
      <div class="qz-pohon" aria-hidden="true"><${Pohon} t=${campur ? "doa" : t} bt=${bt} isi=${campur ? (benar ? [0, 0.4 + benar / 10] : null) : [l - 1, benar ? 0.25 + benar * 0.12 : 0]} />${jw && jw.ok ? html`<b class="ks-plus" key=${"p" + s.i}>+${s.dapat}</b>` : null}</div></${Panggung}>
    <div class="wrap qz-isi qz-jawab"><${JawabSoal} q=${q} jw=${jw} hilang=${s.hilang} onJawab=${jawab} />
      ${q.k === "p" && !jw && s.bantu && q.opsi.length > 3 ? html`<button type="button" class="kl-bantu" onClick=${bantu}>Hilangkan 2 jawaban salah<small>1 kali tiap level</small></button>` : null}</div>
    ${jw ? html`<div class=${"kl-kaki" + (jw.ok ? " ok" : "")} role="status"><div><p class="kl-kaki-j"><b>${jw.ok ? puji(s.i, s.run) : "Belum tepat"}</b>${jw.ok ? html`<span>+${s.dapat} poin</span>` : null}</p>${q.j ? html`<p>${q.j}</p>` : !jw.ok && q.k === "p" ? html`<p>Jawabannya ditandai hijau.</p>` : null}<small>${q.s}</small>${lanjutan(q) ? html`<div class="gm-dua"><${TombolAyat} s=${q.buka[1].s} a=${q.buka[1].a + 1} label="Dengarkan lanjutannya" /></div>` : null}
      <button type="button" class="kl-lanjut" onClick=${lanjut}>${s.i < s.q.length - 1 ? "Lanjut" : "Lihat hasil"}</button></div></div>` : null}</div>`;
}
function selesai(s) {
  const n = s.jw.filter(j => j.ok).length, b = bintangDari(n), d = data(), baru = s.t !== "campur" && b > 0 && !bintang(s.t, s.l), lama = semuaBintang(s.t);
  if (s.t !== "campur") { d.akhir = s.t; if (b > bintang(s.t, s.l)) d.b[s.t] = { ...(d.b[s.t] || {}), [s.l]: b }; }
  const naik = catatMain(s.poin); if (b && s.t !== "campur") catatMisi("l"); s.hasil = { n, b, baru, lama, naik, misi: klaimMisi() }; getar(b ? [14, 60, 14] : 20);
}
function Hasil({ s, x }) {
  const { n, b, baru, naik, lama } = s.hasil, campur = s.t === "campur", salah = s.q.map((q, i) => [q, s.jw[i]]).filter(([, j]) => !j.ok), adaLagi = !campur && b > 0 && s.l < 5;
  const [tumbuh, setTumbuh] = useState(tenang() || s.hasil.sudah); useEffect(() => { s.hasil.sudah = true; const w = setTimeout(() => setTumbuh(true), 550); return () => clearTimeout(w); }, []); // pohon tampil seperti sebelum main, lalu tumbuh
  const pergi = (t, l) => { _sesi = null; bunyi("pilih"); sorak("lagi"); nav.replace("kuisMain", { t, l }); };
  return html`<div class="kl kl-m kl-hs kbn qz" style=${warna(x)}><div class="qz-pg hasil"><${Kepala} judul=${campur ? "Campuran" : `${x.n}, level ${s.l}`} /><${Rayakan} h=${s.hasil} tingkat=${naik} />
      ${campur ? null : html`<div class="qz-tumbuh"><${Pohon} t=${s.t} bt=${tumbuh ? semuaBintang(s.t) : lama} kelas="besar" /></div>`}
      <section class="kl-piala"><${Bintang3} b=${b} /><h2>${b === 3 ? "MasyaAllah, benar semua" : b ? (campur ? "Bagus, terus belajar" : `Level ${s.l} lulus`) : "Sedikit lagi"}</h2><p>${n} dari ${s.q.length} benar${b ? "" : `. Perlu ${JML - 2} benar untuk ${campur ? "dapat bintang" : "lulus"}`}.</p>
        <dl><div><dt>Poin</dt><dd><${Angka} n=${s.poin} awal="+" /></dd></div><div><dt>Beruntun</dt><dd>${s.maks}</dd></div><div><dt>Total poin</dt><dd><${Angka} n=${data().poin} jeda=${900} /></dd></div></dl></section></div>
    <div class="wrap qz-isi">${naik ? html`<p class="kl-naik">Naik tingkat: <b>${naik}</b></p>` : baru && s.l < 5 ? html`<p class="kl-naik">Satu dahan tumbuh. Level ${s.l + 1} terbuka: <b>${x.lv[s.l]}</b></p>` : null}${s.hasil.misi ? html`<p class="kl-naik misi">Tugas kebun hari ini selesai: <b>+${HADIAH_MISI} poin</b></p>` : null}<${BarisJuara} />
    <div class="kl-aksi">${adaLagi ? html`<button type="button" class="kl-lanjut" onClick=${() => pergi(s.t, s.l + 1)}>Main level ${s.l + 1}</button>` : html`<button type="button" class="kl-lanjut" onClick=${() => pergi(s.t, s.l)}>${b ? "Main lagi" : "Coba lagi"}</button>`}
      ${adaLagi && b < 3 ? html`<button type="button" class="kl-kedua" onClick=${() => pergi(s.t, s.l)}>Ulangi untuk 3 bintang</button>` : html`<button type="button" class="kl-kedua" onClick=${() => { _sesi = null; nav.back(); }}>${campur ? "Pilih tema" : "Lihat semua level"}</button>`}</div>
    ${UMUM.includes(s.t) ? null : html`<p class="qz-ingat">${PENGINGAT.singkat}</p>`}${salah.length ? html`<h2 class="kl-j">Pelajari yang belum tepat</h2><div class="kl-ulas">${salah.map(([q], i) => { const a = jawabanBenar(q); return html`<article key=${i}><h3>${q.t}</h3>${q.ar ? html`<p class="kl-ar kecil" dir="rtl">${q.ar}</p>` : null}${a ? html`<p class=${"kl-jw" + (arabSaja(a) ? " arab" : "")} dir=${arabSaja(a) ? "rtl" : null}>${a}</p>` : q.k === "u" ? html`<ol>${q.o.map(o => html`<li>${o}</li>`)}</ol>` : html`<dl>${q.o.map(([c, d]) => html`<div><dt>${c}</dt><dd>${d}</dd></div>`)}</dl>`}${q.j ? html`<p>${q.j}</p>` : null}<small>${q.s}</small>${q.buka ? html`<button type="button" class="kl-tautan" onClick=${() => nav.go(q.buka[0], q.buka[1])}>Pelajari<${Icon} n="right" s=${16} w=${2.4} /></button>` : null}</article>`; })}</div>` : null}
  </div></div>`;
}
if (typeof location !== "undefined" && location.hostname === "localhost") window.__kuisLevel = { susunSoal, TEMA, sesi: () => _sesi };
