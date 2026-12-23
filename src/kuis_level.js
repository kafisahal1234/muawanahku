// v8.92 Kuis Islami bertingkat (keputusan pengguna 22 Des 2026: "seru, keren, tapi tidak lebay, ada level, ada Fiqih; supaya betah memainkannya").
// v8.99: untuk semua akun, tampil sebagai kebun (kebun.js); kuis bersama (kuis.js) dibuka dari layar yang sama. 6 tema × 5 level; lulus (≥4 dari 6 benar) → level berikutnya terbuka, bintang 1–3.
// Empat macam soal: pilih jawaban (p), benar/salah (b), urutkan (u), pasangkan (m). Tanpa waktu dan nyawa. v9.2: bersuara (kuis_suara.js), lebah pendamping, tugas harian.
// Soal tidak dikarang: Fiqih, Tajwid, Adab = tools/kuis/soal.mjs (terikat bank tanya jawab bersumber kitab); Al-Qur'an, Asmaul Husna, Doa = disusun dari data aplikasi.
// Kemajuan hanya di HP (kuis_dasar.js).
import { useState, useEffect } from "preact/hooks";
import { bunyi, bicara, semangat, bacaNanti, izinAyat, hentiAyat, TombolAyat } from "./kuis_suara.js";
import { html, nav, useApp, Icon, Kerangka } from "./ui.js";
import { SURAH } from "./quran_meta.js";
import { pasangHuruf } from "./quran.js";
import { pelaku } from "./kabar.js";
import { data, simpan, beruntunHari, pangkat, catatMain, getar, arabSaja, puji, tenang, Kepala, Bintang, Bintang3, Angka, Pilihan, Beruntun, Rayakan, misi, catatMisi, klaimMisi, TUGAS, HADIAH_MISI, bilang, langkah, pekanMain } from "./kuis_dasar.js";
import { TANAMAN, Pohon, Langit, Bukit, Daun, Tetes, Lebah, Kupu, waktuLangit } from "./kebun.js";
import { GAME, GambarGame, bukaGame, gameHariIni } from "./kuis_game.js";
import { Papan, Guci, IkonTab } from "./kuis_papan.js";
import { useHarian, rng, acak, namaSurah } from "./hariini.js";
import { Kuis, ambil, pengecoh, susun, mirip, soalLanjut, soalSurah, hasilSaya, infoPutaran } from "./kuis.js";
import { LembarPemain, namaPemain } from "./kuis_pemain.js";
import { TabJuara } from "./kuis_juara.js";

const rentang = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const TEMA = [
  { id: "fiqih", n: "Fiqih", ic: "fiqihI", w: "#0E6B5D", m: "#DDF0EB", lv: ["Air dan najis", "Wudhu, mandi, tayammum", "Sholat", "Puasa, zakat, jenazah", "Haji dan jual beli"] },
  { id: "quran", n: "Al-Qur'an", ic: "quranI", w: "#2A5F9E", m: "#E1ECF8", lv: ["Mengenal surah", "Sambung ayat: surah pendek", "Juz dan jumlah ayat", "Sambung ayat: Al-Fajr sampai Al-Bayyinah", "Sambung ayat: awal Juz 30"] },
  { id: "tajwid", n: "Tajwid", ic: "tajwidI", w: "#8A5520", m: "#F6EBDC", lv: ["Tempat keluar huruf", "Tebal, tipis, memantul", "Nun dan mim", "Panjang mad", "Berhenti dan lainnya"] },
  { id: "adab", n: "Adab & Akhlak", ic: "hati", c: "coral", w: "#A2433F", m: "#FAE6E3", lv: ["Sehari-hari", "Menuntut ilmu", "Bersama Al-Qur'an", "Taubat dan sabar", "Lebih dalam"] },
  { id: "asma", n: "Asmaul Husna", ic: "bintang", c: "gold", w: "#8F6708", m: "#FBF0D2", lv: ["Nama 1 sampai 20", "Nama 21 sampai 40", "Nama 41 sampai 60", "Nama 61 sampai 80", "Nama 81 sampai 99"] },
  { id: "doa", n: "Doa Harian", ic: "doaI", w: "#5A4A9C", m: "#EAE7F7", lv: ["Setiap hari", "Rumah dan masjid", "Cuaca, jalan, dan sakit", "Ilmu dan perlindungan", "Doa pilihan"] },
];
const CAMPUR = { id: "campur", n: "Campuran", ic: "layers", w: "#22495A", m: "#DFEBF0", lv: [] };
const tema = id => TEMA.find(x => x.id === id) || CAMPUR, warna = t => `--kw:${t.w};--km:${t.m}`;
export const JML = 6;
const bintangDari = n => (n >= JML ? 3 : n === JML - 1 ? 2 : n === JML - 2 ? 1 : 0);

// ---------- kemajuan (di HP, lihat kuis_dasar.js) ----------
const bintang = (t, l) => ((data().b[t] || {})[l] || 0), semuaBintang = t => [1, 2, 3, 4, 5].map(l => bintang(t, l));
const terbuka = (t, l) => l === 1 || bintang(t, l - 1) > 0;
const lulus = t => [1, 2, 3, 4, 5].filter(l => bintang(t, l) > 0).length;
const berikut = t => { for (let l = 1; l <= 5; l++) if (!bintang(t, l)) return l; return 0; };

// ---------- menyusun soal ----------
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
function dariBank(q, kunci, r) { // soal tulisan tangan → bentuk main
  const d = { k: q.k, kunci, t: q.t, j: q.j, s: q.s, buka: ["fiqihMasalah", { id: q.id }] };
  if (q.k === "p") { const { opsi, benar } = susun(r, q.o[0], q.o.slice(1)); return { ...d, opsi: opsi.map(t => ({ t })), benar }; }
  return q.k === "b" ? { ...d, y: q.y } : { ...d, o: q.o };
}
function kumpul(H, t, l, r, n) {
  const lihat = data().lihat, bank = (H.kuis || {})[t];
  if (bank) { // yang paling jarang muncul didahulukan; satu soal urut/pasang selalu ikut bila ada
    const c = bank[l - 1].map((q, i) => ({ q, kunci: t + l + "." + i, z: (lihat[t + l + "." + i] || 0) + r() * 0.9 })).sort((a, b) => a.z - b.z), khusus = c.find(x => "um".includes(x.q.k)), pilih = khusus && n > 1 ? [khusus] : [];
    c.forEach(x => { if (pilih.length < n && !pilih.includes(x) && !(pilih.some(y => y.q.id === x.q.id) && c.length > n + 2)) pilih.push(x); }); c.forEach(x => { if (pilih.length < n && !pilih.includes(x)) pilih.push(x); });
    return pilih.map(x => dariBank(x.q, x.kunci, r));
  }
  const buat = t === "quran" ? soalQuran : t === "asma" ? soalAsma : soalDoa, l2 = [], ada = new Set(), macam = {};
  for (let i = 0; i < 160 && l2.length < n; i++) { const q = buat(H, r, l); if (!q || ada.has(q.kunci) || (lihat[q.kunci] && i < 60 && r() < 0.7)) continue; if ("um".includes(q.k) && (macam[q.k] = (macam[q.k] || 0) + 1) > 1) continue; ada.add(q.kunci); l2.push(q); }
  return l2;
}
export function susunSoal(H, t, l, seed) {
  const r = rng(seed); let q;
  if (t === "campur") { const b = TEMA.flatMap(x => [1, 2, 3, 4, 5].filter(k => terbuka(x.id, k)).map(k => [x.id, k])), pilih = acak(TEMA.map(x => x.id), Math.floor(r() * 1e9)); q = pilih.slice(0, JML).map(id => kumpul(H, id, ambil(r, b.filter(x => x[0] === id))[1], r, 1)[0]).filter(Boolean); }
  else q = kumpul(H, t, l, r, JML);
  q = acak(q, Math.floor(r() * 1e9)); const i = q.findIndex(x => x.k === "p" || x.k === "b"); if (i > 0) q.unshift(...q.splice(i, 1)); // mulai dari soal yang ringan caranya
  return q.map(x => (x.k === "u" ? { ...x, tampil: acakBeda(x.o, r) } : x.k === "m" ? { ...x, kanan: acakBeda(x.o.map(y => y[1]), r) } : x));
}
const acakBeda = (l, r) => { for (let i = 0; i < 9; i++) { const a = acak(l, Math.floor(r() * 1e9)); if (a.some((x, j) => x !== l[j])) return a; } return [...l].reverse(); };

// ---------- bagian tampilan ----------
const mainkan = (t, l) => { _sesi = null; bunyi("pilih"); bicara("Bismillah, ayo mulai."); nav.go("kuisMain", { t, l }); };

// v8.99 (keputusan pengguna 22 Des 2026: "lebih seru, hidup, kreatif, animatif"): kebun dan permainan untuk semua akun; kuis bersama + papan juara dibuka dari sini.
export function KuisPintu(p) { return p && p.bersama ? html`<${Kuis} />` : html`<${KuisRumah} />`; }
// v9.3 (pengguna: "tampilan utamanya buat yang paling bagus"): layar permainan penuh dengan tiga tab. Tab terakhir diingat selama aplikasi terbuka.
let _tab = "kebun";
export const bukaJuara = () => { _tab = "juara"; nav.go("kuis"); }; // v9.38 loncat dari pencarian langsung ke papan juara
function KuisRumah() {
  useApp(); const [tab, setTab] = useState(_tab), [pemain, setPemain] = useState(false), d = data(), g = pangkat(d.poin), h = beruntunHari(), w = waktuLangit(), m = misi(), sisa = m.ok ? 0 : TUGAS.filter(([k, n]) => m[k] < n).length;
  const ke = x => { if (x === tab) return; bunyi("ketuk"); _tab = x; setTab(x); window.scrollTo(0, 0); }, Isi = tab === "kebun" ? TabKebun : tab === "main" ? TabMain : tab === "juara" ? TabJuaraLayar : TabTugas;
  return html`<div class=${"kl kbn lbi w-" + w}><${Kepala} judul=${html`<button type="button" class="lb-diri" aria-label=${`Pemain ${namaPemain()}, tingkat ${g.nama}. Ganti atau tambah nama`} onClick=${() => { bunyi("ketuk"); setPemain(true); }}><span class="lb-hex" aria-hidden="true"><svg viewBox="0 0 40 44"><path d="M20 2l17 10v20L20 42 3 32V12z" /></svg><b>${g.no}</b></span><span class="lb-nm"><b><span>${namaPemain()}</span><${Icon} n="down" s=${15} w=${3} /></b><small>${g.nama}</small><span class="lb-bar" role="img" aria-label=${g.ke ? `${g.sisa} poin lagi menuju ${g.ke}` : "Tingkat tertinggi"}><i style=${`transform:scaleX(${Math.max(0.04, g.isi)})`}></i></span></span></button>`} kanan=${html`<span class="lb-poin"><${Icon} n="star" s=${17} /><b>${d.poin.toLocaleString("id-ID")}</b><span class="kl-sr"> poin</span></span>`} />
    <div class=${"lb-isi t-" + tab} key=${tab}><${Isi} d=${d} m=${m} h=${h} g=${g} ke=${ke} /></div>
    <nav class="lb-tab" aria-label="Bagian kuis">${[["kebun", "Kebun"], ["main", "Permainan"], ["juara", "Juara"], ["tugas", "Tugas"]].map(([x, n]) => html`<button type="button" key=${x} class=${tab === x ? "on" : ""} aria-current=${tab === x ? "page" : null} onClick=${() => ke(x)}><${IkonTab} n=${x} /><span>${n}</span>${x === "tugas" && sisa ? html`<em aria-label=${sisa + " tugas belum selesai"}>${sisa}</em>` : null}</button>`)}</nav><${LembarPemain} open=${pemain} onClose=${() => setPemain(false)} /></div>`;
}
// v9.38 (pengguna: "dipisahkan, tapi tetap di dalam Kuis"): pintu khusus Sambung Ayat di tab Kebun & Permainan
const BagianSambung = ({ besar }) => html`<button type="button" class=${"sb-pintu" + (besar ? " besar" : "")} onClick=${() => bukaGame("sambung")}><svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true"><rect x="2" y="2" width="60" height="44" rx="9" fill="#FFF8E7" /><path d="M54 15H34M28 15H10M54 26H44M22 26H10M54 37H24" stroke="#7A3B8F" stroke-width="4.5" stroke-linecap="round" /><rect x="25" y="20" width="16" height="12" rx="4" fill="#F6C54B" stroke="#8A5A05" stroke-width="2" stroke-dasharray="3 2.5" /></svg><span><b>Sambung Ayat</b><small>Hafalan per surah, 3 level</small></span><${Icon} n="right" s=${20} /></button>`;
function TabKebun({ d }) {
  const total = TEMA.reduce((a, t) => a + lulus(t.id), 0), t = TEMA.find(x => x.id === d.akhir && berikut(x.id)) || TEMA.find(x => berikut(x.id)), l = t && berikut(t.id);
  const petak = x => { const n = lulus(x.id), tn = TANAMAN[x.id]; return html`<button type="button" key=${x.id} class=${t && t.id === x.id ? "kini" : ""} aria-label=${`${x.n}, pohon ${tn.n}, ${n} dari 5 level lulus`} onClick=${() => { bunyi("daun"); nav.go("kuisTema", { t: x.id }); }}><${Pohon} t=${x.id} bt=${semuaBintang(x.id)} /><span class="kbn-papan"><b>${x.n}</b><i aria-hidden="true">${[1, 2, 3, 4, 5].map(k => html`<u class=${bintang(x.id, k) ? "on" : ""}></u>`)}</i></span></button>`; };
  return html`<${Langit} kelas="lobi"><${Papan}>Kebun Ilmu</${Papan}></${Langit}>
    <div class="kbn-lahan"><div class="kbn-baris r1"><${Bukit} k=${1} />${TEMA.slice(0, 3).map(petak)}</div><div class="kbn-baris r2"><${Bukit} k=${2} />${TEMA.slice(3).map(petak)}</div><${Lebah} kelas="jalan" s=${30} /><${Lebah} kelas="jalan b2" s=${24} /><${Kupu} k=${1} /><${Kupu} k=${2} /></div>
    <div class="lb-aksi">${t ? html`<button type="button" class="kl-utama" onClick=${() => mainkan(t.id, l)}><${Icon} n="play" s=${24} /><span><b>${total ? "Lanjut main" : "Mulai main"}</b><small>${t.n}, level ${l}: ${t.lv[l - 1]}</small></span></button>` : html`<button type="button" class="kl-utama" onClick=${() => mainkan("campur", 0)}><${Icon} n="play" s=${24} /><span><b>Main campuran</b><small>Kebun sudah lengkap. 6 soal dari semua tema</small></span></button>`}<${BagianSambung} /></div>`;
}
function TabMain({ d }) {
  const gh = gameHariIni(), hs = hasilSaya(), ip = infoPutaran(), sm = Object.values(d.sm || {}).reduce((a, x) => a + x, 0);
  return html`<${Langit} kelas="lobi"><${Papan}>Permainan</${Papan}></${Langit}><div class="wrap kl-isi">
    <button type="button" class="kl-cari" onClick=${() => nav.go("cariSemua")}><${Icon} n="search" s=${19} w=${2.4} /><span>Cari surah, doa, fiqih, kitab…</span></button><${BagianSambung} besar=${true} /><div class="gm-rak">${[...GAME].sort((a, b) => (b.id === gh) - (a.id === gh)).map(x => { const s = (d.g || {})[x.id]; return html`<button type="button" key=${x.id} class=${"gm-k g-" + x.id + (x.id === gh ? " utama" : "")} onClick=${() => bukaGame(x.id)}><${GambarGame} g=${x.id} /><span>${x.id === gh ? html`<em>Hari ini poin 2 kali lipat</em>` : null}<b>${x.n}</b><small>${!s ? x.ket : x.id === "sambung" ? `${sm} bintang` : `Tingkat ${s.tk}`}</small></span></button>`; })}
      <button type="button" class="gm-k g-campur lebar" onClick=${() => mainkan("campur", 0)}><span><b>Main campuran</b><small>6 soal dari semua tema yang sudah terbuka</small></span><${Icon} n="play" s=${26} /></button>
      <button type="button" class="gm-k g-bersama lebar" onClick=${() => nav.go("kuis", { bersama: 1 })}><span><b>Kuis bersama</b><small>${hs ? `Skor Anda ${hs.skor} dari 5. Soal baru hari ${ip.baru}` : `5 soal yang sama untuk semua, sampai ${ip.sampai}`}</small></span><${Icon} n="users" s=${26} w=${2.2} /></button></div></div>`;
}
function TabJuaraLayar({ ke }) { return html`<${Langit} kelas="lobi"><${Papan}>Papan Juara</${Papan}></${Langit}><${TabJuara} main=${() => ke("main")} />`; }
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
  return html`<${Langit} kelas="lobi"><${Papan}>Tugas</${Papan}></${Langit}><div class="wrap kl-isi">
    <section class=${"ks-misi" + (m.ok ? " ok" : "")}><div class="lb-guci"><${Guci} isi=${m.ok ? 1 : isi} /><div><h2>${m.ok ? "Guci madu sudah penuh" : "Penuhi guci madu"}</h2><p>${m.ok ? `Hadiah ${HADIAH_MISI} poin sudah masuk. Besok ada tugas baru.` : `Selesaikan tiga tugas hari ini, hadiahnya ${HADIAH_MISI} poin.`}</p></div></div>
      <ul>${TUGAS.map(([k, n, tx], i) => { const x = Math.min(n, m[k]); return html`<li key=${k} class=${x >= n ? "ok" : ""}><i aria-hidden="true">${x >= n ? html`<${Icon} n="check" s=${15} w=${3.2} />` : null}</i><span>${tx}<u aria-hidden="true"><s style=${`transform:scaleX(${v[i]})`}></s></u></span><b>${x} dari ${n}</b></li>`; })}</ul></section>
    <section class="lb-kt"><h2>${h > 1 ? `${h} hari beruntun` : h ? "Sudah main hari ini" : "Main setiap hari"}</h2><div class="lb-pekan">${pekanMain().map(x => html`<span key=${x.t} class=${(x.main ? "on" : "") + (x.kini ? " kini" : "")}><i>${x.main ? html`<${Icon} n="check" s=${17} w=${3.2} />` : null}</i><small>${x.n}</small></span>`)}</div></section>
    <${Lencana} d=${d} />
    <section class="lb-kt"><h2>Tingkat Anda</h2><ol class="lb-tk">${langkah.map(([p, n], i) => html`<li key=${n} class=${i + 1 < g.no ? "ok" : i + 1 === g.no ? "kini" : ""}><span class="lb-hex" aria-hidden="true"><svg viewBox="0 0 40 44"><path d="M20 2l17 10v20L20 42 3 32V12z" /></svg><b>${i + 1}</b></span><span><b>${n}</b><small>${i + 1 === g.no && g.ke ? `${g.sisa} poin lagi menuju ${g.ke}` : `${p.toLocaleString("id-ID")} poin`}</small></span></li>`)}</ol></section></div>`;
}
// jalur level: batu pijakan kiri-kanan bergantian menuju pohon temanya
export function KuisTema({ t }) {
  useApp(); const x = tema(t), kini = berikut(t), n = lulus(t), sb = semuaBintang(t), bt = sb.reduce((a, l) => a + l, 0), tn = TANAMAN[t], [goyang, setGoyang] = useState(0);
  return html`<div class=${"kl kl-t kbn w-" + waktuLangit()} style=${warna(x)}><${Kepala} judul=${x.n} />
    <${Langit} kelas="tema"><${Bukit} k=${1} /><button type="button" class="kbn-sentuh" aria-label=${`Goyangkan pohon ${tn.n}, ${n} dahan dan ${bt} buah`} onClick=${() => { setGoyang(goyang + 1); bunyi("daun"); bunyi("lebah", 0, 0.25); getar(10); }}><span key=${goyang} class=${goyang ? "goyang" : ""}><${Pohon} t=${t} bt=${sb} kelas="besar" />${goyang ? html`<${Daun} />` : null}</span><${Lebah} key=${"l" + goyang} mood=${goyang ? "ok" : ""} s=${32} /></button>
      <div class="kbn-ket"><b>Pohon ${tn.n}</b><small>${n === 5 ? "Semua dahan sudah tumbuh" : `${n} dari 5 dahan`}, ${bt} dari 15 buah</small><button type="button" onClick=${() => nav.go("quranAyat", { s: tn.qs[0], a: tn.qs[1] })}>Disebut dalam QS. ${tn.ayat}</button></div></${Langit}>
    <div class="wrap kl-isi">
    <ol class="kl-jalur">${x.lv.map((nama, i) => { const l = i + 1, b = bintang(t, l), buka = terbuka(t, l); return html`<li key=${l} class=${(b ? "ok" : buka ? "kini" : "kunci")}>${l < 5 ? html`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M14 0C14 62 86 38 86 100" /></svg>` : null}
      <button type="button" disabled=${!buka} aria-label=${`Level ${l}, ${nama}${b ? `, ${b} bintang` : buka ? "" : ", masih terkunci"}`} onClick=${() => mainkan(t, l)}><span class="kl-bulat">${buka ? l : html`<${Icon} n="lock" s=${22} w=${2.2} />`}</span><span class="kl-lt"><b>${nama}</b>${b ? html`<${Bintang} n=${b} />` : html`<small>${buka ? "Ketuk untuk main" : `Lulus level ${l - 1} dulu`}</small>`}</span></button></li>`; })}</ol>
  </div></div>`;
}

// ---------- bermain ----------
let _sesi = null; // disimpan di luar layar supaya kembali dari "Pelajari" tidak mengulang permainan
function BenarSalah({ q, jw, onJawab }) {
  return html`<div class="kl-bs">${[[0, "Salah"], [1, "Benar"]].map(([v, t]) => html`<button type="button" key=${v} class=${"kl-op" + (!jw ? "" : v === q.y ? " benar" : v === jw.i ? " salah" : " redup")} disabled=${!!jw} onClick=${() => onJawab({ ok: v === q.y, i: v })}><span>${t}</span>${jw && jw.ok && v === jw.i ? html`<${Daun} />` : null}</button>`)}</div>`;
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
export function KuisMain({ t, l }) {
  useApp(); pasangHuruf(); const { H, err } = useHarian(), x = tema(t), [, ulang] = useState(0), segar = () => ulang(n => n + 1);
  if (H && (!_sesi || _sesi.t !== t || _sesi.l !== l)) _sesi = { t, l, q: susunSoal(H, t, l, Date.now() & 0x7fffffff), i: 0, jw: [], run: 0, maks: 0, poin: 0, bantu: true, hilang: [], hasil: null };
  const s = H ? _sesi : null;
  useEffect(() => { window.scrollTo(0, 0); }, [s && s.i, s && !!s.hasil, t, l]);
  if (!s) return html`<div class="kl kl-m" style=${warna(x)}><${Kepala} judul=${x.n} /><div class="wrap kl-isi">${err ? html`<p class="kl-kosong">${err}</p>` : html`<${Kerangka} n=${4} />`}</div></div>`;
  if (s.hasil) return html`<${Hasil} s=${s} x=${x} />`;
  const q = s.q[s.i], jw = s.jw[s.i], judul = t === "campur" ? "Campuran" : `${x.n} · level ${l}`;
  const jawab = j => { if (s.jw[s.i]) return; s.jw[s.i] = j; if (j.ok) { s.run++; s.maks = Math.max(s.maks, s.run); s.dapat = 10 + (s.run >= 3 ? 5 : 0); s.poin += s.dapat; getar(12); bunyi("benar", s.run); bunyi("siram", 0, 0.5); bicara(puji(s.i, s.run)); catatMisi("r", s.run); } else { s.run = 0; s.dapat = 0; getar(20); bunyi("salah"); semangat(); }
    izinAyat(); if (lanjutan(q)) { const b = q.buka[1]; bacaNanti(b.s, b.a + 1, j.ok ? 900 : 700); } const d = data(); d.lihat[q.kunci] = (d.lihat[q.kunci] || 0) + 1; simpan(); segar(); };
  const lanjut = () => { hentiAyat(); bunyi("ketuk"); s.hilang = []; if (s.i < s.q.length - 1) s.i++; else selesai(s); segar(); };
  const bantu = () => { bunyi("daun"); s.bantu = false; s.hilang = acak(q.opsi.map((_, i) => i).filter(i => i !== q.benar), Date.now() & 0xffff).slice(0, 2); segar(); };
  const P = q.k === "p" ? Pilihan : q.k === "b" ? BenarSalah : q.k === "u" ? Urutkan : Pasangkan;
  const benar = s.jw.filter(j => j && j.ok).length, campur = t === "campur", bt = campur ? [0, 0, 0, 0, 0] : semuaBintang(t);
  return html`<div class="kl kl-m" style=${warna(x)}><${Kepala} judul=${judul} kanan=${s.run >= 2 ? html`<${Beruntun} n=${s.run} />` : null} />
    <div class="kbn-main"><div><p class="kl-no">Soal ${s.i + 1} dari ${s.q.length}</p><div class="kbn-air" role="img" aria-label=${`${benar} jawaban benar`}>${s.q.map((_, i) => { const j = s.jw[i]; return html`<span key=${i} class=${j ? (j.ok ? "ok" : "no") : i === s.i ? "kini" : ""}><${Tetes} s=${17} /></span>`; })}</div></div>
      <div class="kbn-pot">${benar ? html`<span class="kbn-siram" key=${benar} aria-hidden="true"><${Tetes} s=${12} /><${Tetes} s=${12} /><${Tetes} s=${12} /></span>` : null}<${Pohon} t=${campur ? "doa" : t} bt=${bt} isi=${campur ? (benar ? [0, 0.4 + benar / 10] : null) : [l - 1, benar ? 0.25 + benar * 0.12 : 0]} /><${Lebah} key=${"l" + s.jw.length} mood=${jw ? (jw.ok ? "ok" : "no") : ""} s=${30} />${jw && jw.ok ? html`<b class="ks-plus" key=${"p" + s.i} aria-hidden="true">+${s.dapat}</b>` : null}</div></div>
    <div class="wrap kl-isi"><div class="kl-soal" key=${s.i}><h2>${q.t}</h2>
      ${q.ar ? html`<p class=${"kl-ar" + (q.tengah ? " tengah" : "")} dir="rtl">${q.ar}</p>` : null}${q.lt ? html`<p class="kl-lt">${q.lt}</p>` : null}${q.kutip ? html`<p class="kl-kutip">${q.kutip}</p>` : null}
      <${P} q=${q} jw=${jw} hilang=${s.hilang} onJawab=${jawab} />
      ${q.k === "p" && !jw && s.bantu && q.opsi.length > 3 ? html`<button type="button" class="kl-bantu" onClick=${bantu}>Hilangkan 2 jawaban salah<small>1 kali tiap level</small></button>` : null}</div></div>
    ${jw ? html`<div class=${"kl-kaki" + (jw.ok ? " ok" : "")} role="status"><div><p class="kl-kaki-j"><b>${jw.ok ? puji(s.i, s.run) : "Belum tepat"}</b>${jw.ok ? html`<span>+${s.dapat} poin</span>` : null}</p>${q.j ? html`<p>${q.j}</p>` : !jw.ok && q.k === "p" ? html`<p>Jawabannya ditandai hijau.</p>` : null}<small>${q.s}</small>${lanjutan(q) ? html`<div class="gm-dua"><${TombolAyat} s=${q.buka[1].s} a=${q.buka[1].a + 1} label="Dengarkan lanjutannya" /></div>` : null}
      <button type="button" class="kl-lanjut" onClick=${lanjut}>${s.i < s.q.length - 1 ? "Lanjut" : "Lihat hasil"}</button></div></div>` : null}</div>`;
}
function selesai(s) {
  const n = s.jw.filter(j => j.ok).length, b = bintangDari(n), d = data(), baru = s.t !== "campur" && b > 0 && !bintang(s.t, s.l), lama = semuaBintang(s.t);
  if (s.t !== "campur") { d.akhir = s.t; if (b > bintang(s.t, s.l)) d.b[s.t] = { ...(d.b[s.t] || {}), [s.l]: b }; }
  const naik = catatMain(s.poin); if (b && s.t !== "campur") catatMisi("l"); s.hasil = { n, b, baru, lama, naik, misi: klaimMisi(), ucap: bilang(b, s.t === "campur" ? "Main campuran" : "Level " + s.l) }; getar(b ? [14, 60, 14] : 20);
}
function Hasil({ s, x }) {
  const { n, b, baru, naik, lama } = s.hasil, campur = s.t === "campur", salah = s.q.map((q, i) => [q, s.jw[i]]).filter(([, j]) => !j.ok), adaLagi = !campur && b > 0 && s.l < 5;
  const [tumbuh, setTumbuh] = useState(tenang() || s.hasil.sudah); useEffect(() => { s.hasil.sudah = true; const w = setTimeout(() => setTumbuh(true), 550); return () => clearTimeout(w); }, []); // pohon tampil seperti sebelum main, lalu tumbuh
  const pergi = (t, l) => { _sesi = null; bunyi("pilih"); bicara("Ayo, semangat."); nav.replace("kuisMain", { t, l }); };
  return html`<div class=${"kl kl-m kl-hs kbn w-" + waktuLangit()} style=${warna(x)}><${Kepala} judul=${campur ? "Campuran" : `${x.n} · level ${s.l}`} /><${Rayakan} h=${s.hasil} tingkat=${naik} />
    ${campur ? null : html`<${Langit} kelas="hasil"><${Bukit} k=${1} /><${Pohon} t=${s.t} bt=${tumbuh ? semuaBintang(s.t) : lama} kelas="besar" /><${Lebah} mood=${b ? "ok" : ""} kelas="hasil" s=${34} /></${Langit}>`}
    <div class="wrap kl-isi">
    <section class="kl-piala"><${Bintang3} b=${b} />
      <h2>${b === 3 ? "MasyaAllah, benar semua" : b ? (campur ? "Bagus, terus belajar" : `Level ${s.l} lulus`) : "Sedikit lagi"}</h2><p>${n} dari ${s.q.length} benar${b ? "" : `. Perlu ${JML - 2} benar untuk ${campur ? "dapat bintang" : "lulus"}`}.</p>
      <dl><div><dt>Poin</dt><dd><${Angka} n=${s.poin} awal="+" /></dd></div><div><dt>Beruntun</dt><dd>${s.maks}</dd></div><div><dt>Total poin</dt><dd><${Angka} n=${data().poin} jeda=${900} /></dd></div></dl>
      ${naik ? html`<p class="kl-naik">Naik tingkat: <b>${naik}</b></p>` : baru && s.l < 5 ? html`<p class="kl-naik">Satu dahan tumbuh. Level ${s.l + 1} terbuka: <b>${x.lv[s.l]}</b></p>` : null}${s.hasil.misi ? html`<p class="kl-naik misi">Tugas kebun hari ini selesai: <b>+${HADIAH_MISI} poin</b></p>` : null}</section>
    <div class="kl-aksi">${adaLagi ? html`<button type="button" class="kl-lanjut" onClick=${() => pergi(s.t, s.l + 1)}>Main level ${s.l + 1}</button>` : html`<button type="button" class="kl-lanjut" onClick=${() => pergi(s.t, s.l)}>${b ? "Main lagi" : "Coba lagi"}</button>`}
      ${adaLagi && b < 3 ? html`<button type="button" class="kl-kedua" onClick=${() => pergi(s.t, s.l)}>Ulangi untuk 3 bintang</button>` : html`<button type="button" class="kl-kedua" onClick=${() => { _sesi = null; nav.back(); }}>${campur ? "Pilih tema" : "Lihat semua level"}</button>`}</div>
    ${salah.length ? html`<h2 class="kl-j">Pelajari yang belum tepat</h2><div class="kl-ulas">${salah.map(([q], i) => { const a = jawabanBenar(q); return html`<article key=${i}><h3>${q.t}</h3>${q.ar ? html`<p class="kl-ar kecil" dir="rtl">${q.ar}</p>` : null}${a ? html`<p class=${"kl-jw" + (arabSaja(a) ? " arab" : "")} dir=${arabSaja(a) ? "rtl" : null}>${a}</p>` : q.k === "u" ? html`<ol>${q.o.map(o => html`<li>${o}</li>`)}</ol>` : html`<dl>${q.o.map(([c, d]) => html`<div><dt>${c}</dt><dd>${d}</dd></div>`)}</dl>`}${q.j ? html`<p>${q.j}</p>` : null}<small>${q.s}</small>${q.buka ? html`<button type="button" class="kl-tautan" onClick=${() => nav.go(q.buka[0], q.buka[1])}>Pelajari<${Icon} n="right" s=${16} w=${2.4} /></button>` : null}</article>`; })}</div>` : null}
  </div></div>`;
}
if (typeof location !== "undefined" && location.hostname === "localhost") window.__kuisLevel = { susunSoal, TEMA, sesi: () => _sesi };
