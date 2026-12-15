// v6.89–6.90 Tajwid — bagian bersama & permainan dengan ayat asli.
// v6.90 (keputusan pengguna 15 Des 2026): main santai — TANPA waktu, TANPA nyawa, tanpa bunyi-bunyian; 10 soal per permainan,
// tampilan dewasa (tanpa emoji/konfeti). Permainan:
//   buru    — Cari Hukum di Ayat: ketuk kata di ayat yang dibaca dengan hukum tertentu (makin lama makin banyak jenis hukum)
//   sortir  — Kelompokkan Hukum: potongan kata dari ayat, pilih hukum bacaannya (per kelompok: nun, mim, alif lam, qalqalah & ra', mad)
//   harakat — Berapa Harakat?: tentukan panjang mad pada bagian yang ditandai (2 / 4–5 / 6)
// Bank soal src/tajwid_soal.js (tools/tajwid/contoh.mjs). Kemajuan & target harian di HP saja (mq:tj-hari, mq:bt-skor:*).
import { useState, useEffect } from "preact/hooks";
import { html, nav, Icon, Kerangka } from "./ui.js";
import { toast } from "./store.js";
import { SOAL } from "./tajwid_soal.js";
import { LABEL_HUKUM, materiDari } from "./tajwid_kurikulum.js";
import { tambahXP, simpanSkor, skorTerbaik, infoXP } from "./tajwid_alat.js";
import { siapkanArab, kelompokAyat, putarContoh } from "./quran.js";
import { SURAH } from "./quran_meta.js";

export const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
export const acak = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const getar = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
const ambil = l => l[Math.floor(Math.random() * l.length)];
const N_SOAL = 10;

// ---------- target harian ----------
const tglWib = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
export const TARGET = [["baca", "Pelajari 1 materi", 1, "bookopen"], ["main", "Selesaikan 1 latihan", 1, "play"], ["benar", "Jawab 10 soal benar", 10, "check"]];
export function harian() { const t = tglWib(), o = LS.baca("mq:tj-hari", null); return o && o.t === t ? o : { t, baca: 0, main: 0, benar: 0 }; }
export const targetTercapai = o => TARGET.every(([k, , n]) => (o[k] || 0) >= n);
export function catatHarian(k, n = 1) {
  const o = harian(), sblm = targetTercapai(o); o[k] = (o[k] || 0) + n; LS.tulis("mq:tj-hari", o);
  if (!sblm && targetTercapai(o)) { tambahXP(20); setTimeout(() => toast("Target hari ini tercapai · +20 poin", "ok"), 300); }
}

// ---------- kepala layar Tajwid ----------
export function Kepala({ judul, sub, kembali = true, kanan, onPoin }) {
  const x = infoXP();
  return html`<header class="tja-top">
    ${kembali ? html`<button type="button" class="tja-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${22} /></button>` : null}
    <div class="tja-tt"><b>${judul}</b>${sub ? html`<small>${sub}</small>` : null}</div>
    ${kanan !== undefined ? kanan : html`<button type="button" class="tja-xp" aria-label=${`${x.xp} poin, level ${x.level}`} onClick=${onPoin || null}><${Icon} n="star" s=${14} /><b>${x.xp}</b><span>poin</span></button>`}
  </header>`;
}

// ---------- ayat ----------
let _arab = false;
export function useArab() { const [s, setS] = useState(_arab); useEffect(() => { if (!_arab) siapkanArab().then(() => { _arab = true; setS(true); }, () => { }); }, []); return s; }
export function isiKata(w, rng) {
  if (!rng.length) return w;
  const ch = [...w], out = []; let pos = 0;
  rng.slice().sort((p, q) => p[1] - q[1]).forEach(([, i0, i1]) => { out.push(ch.slice(pos, i0).join("")); out.push(html`<mark>${ch.slice(i0, i1).join("")}</mark>`); pos = i1; });
  out.push(ch.slice(pos).join("")); return out;
}
export function AyatSorot({ c, kecil }) {
  const [s, a, rng] = c, g = kelompokAyat(s, a);
  return html`<p class=${"tjc-ar" + (kecil ? " kecil" : "")} dir="rtl">${g.map((w, gi) => [gi ? " " : "", isiKata(w, rng.filter(x => x[0] === gi))])}</p>`;
}
export const namaAyat = (s, a) => `${SURAH[s - 1][0]} : ${a}`;
export const intiHukum = id => ((materiDari(id)[1] || {}).inti) || "";
const bukaMateri = id => { const [b, m] = materiDari(id); if (b && m) nav.go("tajwidMateri", { bab: b.id, i: b.materi.indexOf(m) }); };

// ---------- kerangka permainan: 10 soal, tanpa waktu & nyawa ----------
const NILAI = n => n >= 10 ? "Sempurna" : n >= 8 ? "Sangat baik" : n >= 6 ? "Baik" : "Perlu latihan lagi";
export function HasilMain({ benar, n, salah, ulang, kunci }) {
  const r = skorTerbaik(kunci), ul = [...new Set(salah)];
  return html`<div class="tjhs2">
    <div class="tjhs2-skor"><b>${benar}</b><span>dari ${n}</span></div>
    <p class="tjhs2-nilai">${NILAI(benar)}</p>
    ${r ? html`<small class="tjhs2-best">Nilai terbaik: ${r.best}/${r.n}</small>` : null}
    ${ul.length ? html`<p class="bt-label">Perlu diulang</p>
      <div class="bt-kartu">${ul.map(id => html`<button type="button" class="bt-baris" onClick=${() => bukaMateri(id)}><span class="bt-tx"><b>${LABEL_HUKUM[id] || id}</b><small>${intiHukum(id)}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`)}</div>` : null}
    <button type="button" class="bt-mulai" onClick=${ulang}><${Icon} n="undo" s=${18} />Main lagi dengan soal baru</button>
    <button type="button" class="bl-kembali" onClick=${() => nav.back()}>Selesai</button>
  </div>`;
}
export function LayarAwal({ ar, judul, ket, langkah, mulai, kunci }) {
  const r = skorTerbaik(kunci);
  return html`<div class="tjaw2">
    <span class="tjaw2-ic" dir="rtl">${ar}</span><b>${judul}</b><p>${ket}</p>
    <ul class="tjaw2-l">${langkah.map(t => html`<li>${t}</li>`)}</ul>
    ${r ? html`<small class="tjaw2-best">Nilai terbaik: ${r.best}/${r.n}</small>` : null}
    <button type="button" class="bt-mulai" onClick=${mulai}><${Icon} n="play" s=${18} />Mulai · ${N_SOAL} soal</button>
  </div>`;
}
function Kemajuan({ i, n, benar }) {
  return html`<div class="tjkm"><div class="tjkm-bar">${Array.from({ length: n }, (_, k) => html`<i class=${k < i ? "s" : k === i ? "on" : ""}></i>`)}</div><span>${benar} benar</span></div>`;
}
// status bersama satu permainan
function usePermainan(kunci, buatSatu) {
  const [fase, setFase] = useState("awal"), [i, setI] = useState(0), [q, setQ] = useState(null), [jawab, setJawab] = useState(null), [benar, setBenar] = useState(0), [salah, setSalah] = useState([]), [pakai, setPakai] = useState(new Set());
  const mulai = () => { const p = new Set(); setPakai(p); setI(0); setBenar(0); setSalah([]); setJawab(null); setQ(buatSatu(0, p)); setFase("main"); try { window.scrollTo(0, 0); } catch (e) { } };
  const nilai = (ok, id, isi) => {
    setJawab({ ok, ...isi }); getar(ok ? 12 : [25, 35, 25]);
    if (ok) { setBenar(b => b + 1); tambahXP(3); catatHarian("benar"); } else setSalah(l => [...l, id]);
  };
  const lanjut = () => {
    const n = i + 1; setJawab(null); try { window.scrollTo(0, 0); } catch (e) { }
    if (n >= N_SOAL) { setFase("akhir"); simpanSkor(kunci, benar, N_SOAL); catatHarian("main"); tambahXP(5); return; }
    setI(n); setQ(buatSatu(n, pakai));
  };
  return { fase, i, q, jawab, benar, salah, mulai, nilai, lanjut };
}
function TombolLanjut({ g }) { return html`<button type="button" class="bt-mulai" onClick=${g.lanjut}>${g.i + 1 < N_SOAL ? "Soal berikutnya" : "Lihat hasil"}<${Icon} n="right" s=${18} /></button>`; }
const Dengar = ({ q, tengah }) => html`<button type="button" class=${"tjh-dengar2" + (tengah ? " tengah" : "")} onClick=${() => putarContoh(q.s, q.a)}><${Icon} n="volume" s=${16} />Dengarkan bacaan qari</button>`;

// =====================================================================
// 1. CARI HUKUM DI AYAT — ketuk kata yang dibaca dengan hukum tertentu
// =====================================================================
const TINGKAT_BURU = [
  ["izhar-halqi", "ikhfa", "iqlab", "idgham-bighunnah", "qalqalah-sughra", "ghunnah", "lam-syamsiyah", "lam-qamariyah"],
  ["idgham-bilaghunnah", "ikhfa-syafawi", "idgham-mimi", "izhar-syafawi", "mad-wajib", "mad-jaiz", "jalalah-tebal", "jalalah-tipis"],
  ["mad-lazim", "qalqalah-kubra", "mutajanisain", "mutamatsilain", "ra-tebal", "ra-tipis", "mad-iwadh", "shilah-thawilah"],
];
function soalBuru(n, pakai) {
  const t = n < 4 ? 1 : n < 7 ? 2 : 3, pool = TINGKAT_BURU.slice(0, t).flat().filter(id => (SOAL[id] || []).length);
  for (let k = 0; k < 40; k++) {
    const id = ambil(t > 1 && Math.random() < .6 ? TINGKAT_BURU[t - 1] : pool), c = ambil(SOAL[id] || []);
    if (!c || pakai.has(c[0] + ":" + c[1])) continue;
    pakai.add(c[0] + ":" + c[1]); return { id, s: c[0], a: c[1], rng: c[2] };
  }
  const id = ambil(pool), c = ambil(SOAL[id]); return { id, s: c[0], a: c[1], rng: c[2] };
}
export function Pemburu() {
  const siap = useArab(), g = usePermainan("buru", soalBuru), q = g.q;
  const [petunjuk, setPetunjuk] = useState(false);
  useEffect(() => setPetunjuk(false), [g.i]);
  const target = q ? new Set(q.rng.map(r => r[0])) : new Set();
  const ketuk = gi => { if (g.jawab || g.fase !== "main") return; g.nilai(target.has(gi), q.id, { gi }); };
  const kata = q && siap ? kelompokAyat(q.s, q.a) : [];
  return html`<div class="tja tjgm"><${Kepala} judul="Cari Hukum di Ayat" sub=${g.fase === "main" ? `Soal ${g.i + 1} dari ${N_SOAL}` : "Latihan membaca ayat"} kanan=${null} />
    <div class="wrap">
    ${g.fase === "awal" ? html`<${LayarAwal} ar="أَيْنَ" judul="Cari Hukum di Ayat" kunci="buru" mulai=${g.mulai}
        ket="Latih mata menemukan hukum tajwid langsung di ayat Al-Qur'an."
        langkah=${["Tampil satu ayat dan nama satu hukum bacaan.", "Ketuk kata yang dibaca dengan hukum itu.", "Soal awal berisi hukum dasar; makin ke belakang makin beragam.", "Tidak ada batas waktu — baca dengan tenang."]} />`
    : g.fase === "akhir" ? html`<${HasilMain} benar=${g.benar} n=${N_SOAL} salah=${g.salah} ulang=${g.mulai} kunci="buru" />`
    : html`<${Kemajuan} i=${g.i} n=${N_SOAL} benar=${g.benar} />
      <div class="tjh-misi2"><small>Ketuk kata yang dibaca</small><b>${LABEL_HUKUM[q.id]}</b>
        ${g.jawab ? null : petunjuk ? html`<p>${intiHukum(q.id)}</p>` : html`<button type="button" class="tjh-pet2" onClick=${() => setPetunjuk(true)}>Lihat penjelasan singkat</button>`}</div>
      <div class=${"tjh-ayat" + (g.jawab && !g.jawab.ok ? " goyang" : "")}>
        ${!siap ? html`<${Kerangka} n=${2} jenis="teks" />` : html`<div class="tjh-kata" dir="rtl">${kata.map((w, gi) => {
          const kena = g.jawab && target.has(gi), keliru = g.jawab && g.jawab.gi === gi && !g.jawab.ok;
          return html`<button type="button" class=${"tjh-k" + (kena ? " benar" : "") + (keliru ? " salah" : "")} onClick=${() => ketuk(gi)}>${g.jawab ? isiKata(w, q.rng.filter(x => x[0] === gi)) : w}</button>`; })}</div>`}
        <small class="tjh-sumber">QS. ${namaAyat(q.s, q.a)}</small>
      </div>
      ${g.jawab ? html`<div class=${"bl-umpan " + (g.jawab.ok ? "ok" : "no")}><b>${g.jawab.ok ? "Benar" : "Belum tepat"} — ${LABEL_HUKUM[q.id]}</b>
          <p>${g.jawab.ok ? "" : "Kata yang benar ditandai hijau, bagiannya diberi warna kuning. "}${intiHukum(q.id)}</p><${Dengar} q=${q} /></div>
        <${TombolLanjut} g=${g} />` : null}`}
    </div></div>`;
}

// =====================================================================
// 2. KELOMPOKKAN HUKUM — potongan kata, pilih hukumnya (pilihan sekelompok)
// =====================================================================
const TAHAP = [
  { judul: "Nun sukun & tanwin", r: ["izhar-halqi", "idgham-bighunnah", "idgham-bilaghunnah", "iqlab", "ikhfa"] },
  { judul: "Mim sukun", r: ["ikhfa-syafawi", "idgham-mimi", "izhar-syafawi"] },
  { judul: "Alif lam", r: ["lam-qamariyah", "lam-syamsiyah"] },
  { judul: "Qalqalah & ra'", r: ["qalqalah-sughra", "qalqalah-kubra", "ra-tebal", "ra-tipis"] },
  { judul: "Mad", r: ["mad-thabii", "mad-wajib", "mad-jaiz", "mad-lazim"] },
];
function soalSortir(n, pakai) {
  const th = TAHAP[Math.floor(n / 2) % TAHAP.length];
  for (let k = 0; k < 40; k++) {
    const id = ambil(th.r), c = ambil(SOAL[id] || []); if (!c || pakai.has(c[0] + ":" + c[1])) continue;
    pakai.add(c[0] + ":" + c[1]);
    const gs = [...new Set(c[2].map(r => r[0]))], g0 = gs[0], g1 = Math.min(gs[gs.length - 1], g0 + 1);
    return { id, th, s: c[0], a: c[1], g0, g1, rng: c[2].filter(r => r[0] >= g0 && r[0] <= g1) };
  }
  return soalSortir(n + 1, new Set());
}
export function Sortir() {
  const siap = useArab(), g = usePermainan("sortir", soalSortir), q = g.q;
  const kata = q && siap ? kelompokAyat(q.s, q.a) : [];
  const pilih = id => { if (g.jawab) return; g.nilai(id === q.id, q.id, { pilih: id }); };
  return html`<div class="tja tjgm"><${Kepala} judul="Kelompokkan Hukum" sub=${g.fase === "main" ? `Soal ${g.i + 1} dari ${N_SOAL} · ${q.th.judul}` : "Tentukan hukum bacaannya"} kanan=${null} />
    <div class="wrap">
    ${g.fase === "awal" ? html`<${LayarAwal} ar="حُكْم" judul="Kelompokkan Hukum" kunci="sortir" mulai=${g.mulai}
        ket="Bedakan hukum-hukum yang mirip dalam satu kelompok."
        langkah=${["Tampil potongan kata dari ayat; bagian kuning adalah kuncinya.", "Pilih hukum bacaan yang tepat.", "Soal bergantian per kelompok: nun sukun, mim sukun, alif lam, qalqalah & ra', lalu mad.", "Tidak ada batas waktu."]} />`
    : g.fase === "akhir" ? html`<${HasilMain} benar=${g.benar} n=${N_SOAL} salah=${g.salah} ulang=${g.mulai} kunci="sortir" />`
    : html`<${Kemajuan} i=${g.i} n=${N_SOAL} benar=${g.benar} />
      <div class="tjso2">${siap ? html`<span dir="rtl">${kata.slice(q.g0, q.g1 + 1).map((w, k) => [k ? " " : "", isiKata(w, q.rng.filter(x => x[0] === q.g0 + k))])}</span>` : html`<${Kerangka} n=${1} jenis="teks" />`}
        <small>QS. ${namaAyat(q.s, q.a)}</small></div>
      <div class="bl-pilih mk">${q.th.r.map(id => { const st = !g.jawab ? "" : id === q.id ? " benar" : id === g.jawab.pilih ? " salah" : " redup";
        return html`<button type="button" class=${st} onClick=${() => pilih(id)}><b>${LABEL_HUKUM[id]}</b>${g.jawab && id === q.id ? html`<${Icon} n="check" s=${18} w=${3} />` : g.jawab && g.jawab.pilih === id ? html`<${Icon} n="x" s=${18} w=${3} />` : null}</button>`; })}</div>
      ${g.jawab ? html`<div class=${"bl-umpan " + (g.jawab.ok ? "ok" : "no")}><b>${g.jawab.ok ? "Benar" : "Belum tepat"} — ${LABEL_HUKUM[q.id]}</b><p>${intiHukum(q.id)}</p><${Dengar} q=${q} /></div>
        <${TombolLanjut} g=${g} />` : null}`}
    </div></div>`;
}

// =====================================================================
// 3. BERAPA HARAKAT? — panjang mad pada bagian yang ditandai
// =====================================================================
const PANJANG = { "mad-thabii": "2", "mad-iwadh": "2", "shilah-qashirah": "2", "mad-wajib": "4–5", "shilah-thawilah": "4–5", "mad-lazim": "6" };
const PILIH_PJ = ["2", "4–5", "6"];
function soalHarakat(n, pakai) {
  for (let k = 0; k < 40; k++) { const id = ambil(Object.keys(PANJANG)), c = ambil(SOAL[id] || []); if (c && !pakai.has(c[0] + ":" + c[1])) { pakai.add(c[0] + ":" + c[1]); return { id, s: c[0], a: c[1], rng: c[2] }; } }
  const id = ambil(Object.keys(PANJANG)), c = ambil(SOAL[id]); return { id, s: c[0], a: c[1], rng: c[2] };
}
const Titik = ({ n }) => { const [a, b] = String(n).split("–").map(Number), m = b || a;
  return html`<span class="tjha-dot">${Array.from({ length: m }, (_, i) => html`<i class=${i < a ? "" : "boleh"}></i>`)}</span>`; };
export function Harakat() {
  const siap = useArab(), g = usePermainan("harakat", soalHarakat), q = g.q;
  const pilih = p => { if (g.jawab) return; g.nilai(p === PANJANG[q.id], q.id, { p }); };
  return html`<div class="tja tjgm"><${Kepala} judul="Berapa Harakat?" sub=${g.fase === "main" ? `Soal ${g.i + 1} dari ${N_SOAL}` : "Panjang bacaan mad"} kanan=${null} />
    <div class="wrap">
    ${g.fase === "awal" ? html`<${LayarAwal} ar="مَدّ" judul="Berapa Harakat?" kunci="harakat" mulai=${g.mulai}
        ket="Latih ketepatan panjang bacaan mad."
        langkah=${["Bagian yang ditandai kuning adalah bacaan panjang (mad).", "Pilih panjangnya: 2, 4–5, atau 6 harakat.", "Boleh mendengarkan bacaan qari dulu sebelum menjawab.", "Tidak ada batas waktu."]} />`
    : g.fase === "akhir" ? html`<${HasilMain} benar=${g.benar} n=${N_SOAL} salah=${g.salah} ulang=${g.mulai} kunci="harakat" />`
    : html`<${Kemajuan} i=${g.i} n=${N_SOAL} benar=${g.benar} />
      <div class="tjh-ayat">
        ${siap ? html`<${AyatSorot} c=${[q.s, q.a, q.rng]} />` : html`<${Kerangka} n=${2} jenis="teks" />`}
        <small class="tjh-sumber">QS. ${namaAyat(q.s, q.a)}</small></div>
      <${Dengar} q=${q} tengah />
      <div class="tjha-pil">${PILIH_PJ.map(p => html`<button type="button" class=${g.jawab ? (p === PANJANG[q.id] ? "benar" : p === g.jawab.p ? "salah" : "redup") : ""} onClick=${() => pilih(p)}>
        <${Titik} n=${p} /><b>${p}</b><small>harakat</small></button>`)}</div>
      ${g.jawab ? html`<div class=${"bl-umpan " + (g.jawab.ok ? "ok" : "no")}><b>${g.jawab.ok ? "Benar" : "Belum tepat"} — ${LABEL_HUKUM[q.id]}, ${PANJANG[q.id]} harakat</b><p>${intiHukum(q.id)}</p></div>
        <${TombolLanjut} g=${g} />` : null}`}
    </div></div>`;
}
