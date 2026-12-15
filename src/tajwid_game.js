// v6.89 Tajwid — bagian bersama & permainan "seru" (keputusan pengguna 15 Des 2026: "games nya gak seru, terlalu mudah cuma nebak-nebak huruf").
// Permainan memakai ayat asli (bank soal src/tajwid_soal.js, dibuat tools/tajwid/contoh.mjs):
//   buru    — Pemburu Tajwid: ketuk kata di ayat yang dibaca dengan hukum tertentu (3 nyawa, waktu makin singkat, level naik)
//   sortir  — Sortir Kilat: potongan kata turun, masukkan ke keranjang hukum yang benar sebelum jatuh (bertahap, makin cepat)
//   harakat — Berapa Harakat?: tentukan panjang mad pada bagian yang ditandai (2 / 4–5 / 6)
// Kemajuan, target harian, bunyi permainan: di HP saja (mq:tj-hari, mq:tj-bunyi, mq:bt-skor:*).
import { useState, useEffect, useRef } from "preact/hooks";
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

// ---------- bunyi permainan (dibuat langsung, tanpa berkas) ----------
let _ac = null;
export const bunyiNyala = () => LS.baca("mq:tj-bunyi", true);
export function bunyi(j) {
  if (!bunyiNyala()) return;
  try {
    _ac = _ac || new (window.AudioContext || window.webkitAudioContext)();
    if (_ac.state === "suspended") _ac.resume();
    const t = _ac.currentTime, nada = { ok: [[660, 0], [990, .07]], no: [[200, 0], [150, .11]], combo: [[660, 0], [880, .06], [1320, .12]], menang: [[523, 0], [659, .12], [784, .24], [1047, .38]], tik: [[1200, 0]] }[j] || [];
    for (const [f, d] of nada) {
      const o = _ac.createOscillator(), g = _ac.createGain(); o.type = j === "no" ? "sawtooth" : "triangle"; o.frequency.value = f;
      const v = j === "no" ? .05 : j === "tik" ? .04 : .11, pj = j === "menang" ? .3 : j === "tik" ? .05 : .16;
      g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(v, t + d + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d + pj);
      o.connect(g); g.connect(_ac.destination); o.start(t + d); o.stop(t + d + pj + .02);
    }
  } catch (e) { }
}
export function TombolBunyi() {
  const [on, setOn] = useState(bunyiNyala());
  return html`<button type="button" class="tja-ib kecil" aria-label=${on ? "Matikan bunyi permainan" : "Nyalakan bunyi permainan"} onClick=${() => { LS.tulis("mq:tj-bunyi", !on); setOn(!on); }}>
    <${Icon} n=${on ? "volume" : "eyeoff"} s=${19} /></button>`;
}

// ---------- target harian ----------
const tglWib = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
export const TARGET = [["baca", "Pelajari 1 materi", 1, "bookopen"], ["main", "Main 1 permainan", 1, "play"], ["benar", "Jawab 10 soal benar", 10, "check"]];
export function harian() { const t = tglWib(), o = LS.baca("mq:tj-hari", null); return o && o.t === t ? o : { t, baca: 0, main: 0, benar: 0 }; }
export const targetTercapai = o => TARGET.every(([k, , n]) => (o[k] || 0) >= n);
export function catatHarian(k, n = 1) {
  const o = harian(), sblm = targetTercapai(o); o[k] = (o[k] || 0) + n; LS.tulis("mq:tj-hari", o);
  if (!sblm && targetTercapai(o)) { tambahXP(20); setTimeout(() => toast("Target hari ini tercapai! +20 poin 🎉", "ok"), 300); }
}

// ---------- kepala layar Tajwid ----------
export function Kepala({ judul, sub, kembali = true, kanan, onPoin }) {
  const x = infoXP();
  return html`<header class="tja-top">
    ${kembali ? html`<button type="button" class="tja-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${22} /></button>` : null}
    <div class="tja-tt"><b>${judul}</b>${sub ? html`<small>${sub}</small>` : null}</div>
    ${kanan || html`<button type="button" class="tja-xp" aria-label=${`${x.xp} poin, level ${x.level}`} onClick=${onPoin || null}>⭐ <b>${x.xp}</b><span>poin</span></button>`}
  </header>`;
}

// ---------- ayat ----------
let _arab = false;
export function useArab() { const [s, setS] = useState(_arab); useEffect(() => { if (!_arab) siapkanArab().then(() => { _arab = true; setS(true); }, () => { }); }, []); return s; }
// isi satu kelompok kata dengan bagian bertanda <mark>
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
const namaAyat = (s, a) => `${SURAH[s - 1][0]} : ${a}`;
const inti = id => ((materiDari(id)[1] || {}).inti) || "";

// ---------- hiasan permainan ----------
export const Konfeti = () => html`<div class="tjf" aria-hidden="true">${Array.from({ length: 30 }, (_, i) => html`<i style=${`--x:${(i * 37) % 100}%;--d:${(i % 8) * .07}s;--r:${(i * 53) % 360}deg;--c:${["#F2B33D", "#0E9F7E", "#E8604C", "#3E7CB1", "#A070E0"][i % 5]}`}></i>`)}</div>`;
export const Nyawa = ({ n, maks = 3 }) => html`<span class="tjn" aria-label=${`Nyawa ${n} dari ${maks}`}>${Array.from({ length: maks }, (_, i) => html`<i class=${i < n ? "" : "habis"}>❤</i>`)}</span>`;
const bintangDari = (skor, b) => skor >= b[2] ? 3 : skor >= b[1] ? 2 : skor >= b[0] ? 1 : 0;
export function HasilMain({ skor, satuan = "poin", batas, catatan, rekor, ulang, ikon = "🏆" }) {
  const n = batas ? bintangDari(skor, batas) : 0;
  useEffect(() => { bunyi(n >= 2 ? "menang" : "ok"); }, []);
  return html`<div class="tjhs">
    ${n >= 2 || rekor ? html`<${Konfeti} />` : null}
    <span class="tjhs-ic">${ikon}</span>
    ${batas ? html`<div class="tjhs-bin">${[0, 1, 2].map(i => html`<i class=${i < n ? "on" : ""} style=${`--i:${i}`}>★</i>`)}</div>` : null}
    <div class="tjhs-skor"><b>${skor}</b><span>${satuan}</span></div>
    ${rekor ? html`<span class="tjhs-rekor">Rekor baru!</span>` : null}
    ${catatan ? html`<p>${catatan}</p>` : null}
    ${batas ? html`<small class="tjhs-target">${n < 3 ? `Kumpulkan ${batas[n]} ${satuan} untuk ${n + 1} bintang` : "Bintang penuh. Masya Allah!"}</small>` : null}
    <button type="button" class="bt-mulai" onClick=${ulang}><${Icon} n="undo" s=${18} />Main lagi</button>
    <button type="button" class="bl-kembali" onClick=${() => nav.back()}>Selesai</button>
  </div>`;
}
export function LayarAwal({ ikon, judul, langkah, mulai, kunci, satuan = "poin" }) {
  const r = skorTerbaik(kunci);
  return html`<div class="tjaw">
    <span class="tjaw-ic">${ikon}</span><b>${judul}</b>
    <ol class="tjaw-l">${langkah.map((t, i) => html`<li><span>${i + 1}</span>${t}</li>`)}</ol>
    ${r ? html`<small class="tjaw-best">Skor terbaik: <b>${r.best} ${satuan}</b></small>` : null}
    <button type="button" class="bt-mulai besar" onClick=${mulai}><${Icon} n="play" s=${20} />Mulai main</button>
  </div>`;
}
function Batang({ sisa, total }) { return html`<div class="tjk-bar"><i style=${`transform:scaleX(${Math.max(0, sisa / total)})`} class=${sisa / total < .3 ? "akhir" : ""}></i></div>`; }
function Skor({ skor, combo, nyawa, kanan }) {
  return html`<div class="tjsk"><${Nyawa} n=${nyawa} /><span class="tjsk-p"><b key=${skor}>${skor}</b> poin</span>${combo > 1 ? html`<span class="tjsk-c" key=${combo}>🔥 ×${combo}</span>` : html`<span class="tjsk-c sepi">${kanan || ""}</span>`}</div>`;
}
function selesaiMain(kunci, skor, n, xpBagi = 10) {
  const rekor = simpanSkor(kunci, skor, n); tambahXP(Math.max(2, Math.round(skor / xpBagi))); catatHarian("main"); return !!rekor && skor > 0;
}
// pewaktu satu ronde: mengembalikan sisa detik; berhenti saat jalan=false
function usePewaktu(jalan, detik, kunci, habis) {
  const [sisa, setSisa] = useState(detik), akhir = useRef(0), cb = useRef(habis); cb.current = habis;
  useEffect(() => {
    if (!jalan) return; akhir.current = Date.now() + detik * 1000; setSisa(detik);
    const t = setInterval(() => { const s = Math.max(0, (akhir.current - Date.now()) / 1000); setSisa(s); if (s <= 0) { clearInterval(t); cb.current(); } }, 100);
    return () => clearInterval(t);
  }, [jalan, kunci]);
  return sisa;
}

// =====================================================================
// 1. PEMBURU TAJWID — ketuk kata di ayat
// =====================================================================
const TINGKAT_BURU = [
  ["izhar-halqi", "ikhfa", "iqlab", "idgham-bighunnah", "qalqalah-sughra", "ghunnah", "lam-syamsiyah", "lam-qamariyah"],
  ["idgham-bilaghunnah", "ikhfa-syafawi", "idgham-mimi", "izhar-syafawi", "mad-wajib", "mad-jaiz", "jalalah-tebal", "jalalah-tipis"],
  ["mad-lazim", "qalqalah-kubra", "mutajanisain", "mutamatsilain", "ra-tebal", "ra-tipis", "mad-iwadh", "shilah-thawilah"],
];
const tingkatRonde = r => r < 5 ? 1 : r < 12 ? 2 : 3;
function soalBuru(ronde, pernah) {
  const t = tingkatRonde(ronde), pool = TINGKAT_BURU.slice(0, t).flat().filter(id => (SOAL[id] || []).length);
  for (let k = 0; k < 40; k++) {
    const id = ambil(t > 1 && Math.random() < .55 ? TINGKAT_BURU[t - 1] : pool), c = ambil(SOAL[id] || []);
    if (!c || pernah.has(c[0] + ":" + c[1])) continue;
    pernah.add(c[0] + ":" + c[1]); return { id, s: c[0], a: c[1], rng: c[2] };
  }
  const id = ambil(pool), c = ambil(SOAL[id]); return { id, s: c[0], a: c[1], rng: c[2] };
}
export function Pemburu() {
  const siap = useArab();
  const [fase, setFase] = useState("awal"), [ronde, setRonde] = useState(0), [q, setQ] = useState(null), [jawab, setJawab] = useState(null);
  const [skor, setSkor] = useState(0), [combo, setCombo] = useState(0), [nyawa, setNyawa] = useState(3), [petunjuk, setPetunjuk] = useState(false), [rekor, setRekor] = useState(false), [pop, setPop] = useState(null);
  const pernah = useRef(new Set()), lanjutT = useRef(0);
  const detik = Math.max(7, 16 - Math.floor(ronde / 3));
  const mulai = () => { pernah.current = new Set(); setSkor(0); setCombo(0); setNyawa(3); setRonde(0); setRekor(false); setJawab(null); setPetunjuk(false); setQ(soalBuru(0, pernah.current)); setFase("main"); };
  const kalah = nn => { if (nn <= 0) setTimeout(() => { setFase("akhir"); setRekor(selesaiMain("buru", skorRef.current, ronde + 1, 8)); }, 1300); };
  const skorRef = useRef(0); skorRef.current = skor;
  const sisa = usePewaktu(fase === "main" && jawab == null && siap, detik, ronde + "|" + (q ? q.s + ":" + q.a : ""), () => {
    setJawab({ gi: -1, ok: false }); setCombo(0); bunyi("no"); getar([30, 40, 30]); const nn = nyawa - 1; setNyawa(nn); kalah(nn);
  });
  const target = q ? new Set(q.rng.map(r => r[0])) : new Set();
  const ketuk = gi => {
    if (jawab != null || fase !== "main") return;
    const ok = target.has(gi);
    if (ok) {
      const c = combo + 1, tambah = 10 + Math.ceil(sisa) + (petunjuk ? 0 : Math.min(c - 1, 8) * 3);
      setSkor(s => s + tambah); setCombo(c); setPop({ t: "+" + tambah, n: Date.now() }); bunyi(c > 2 ? "combo" : "ok"); getar(12); catatHarian("benar");
      setJawab({ gi, ok }); clearTimeout(lanjutT.current); lanjutT.current = setTimeout(berikut, 1500);
    } else { setJawab({ gi, ok }); setCombo(0); bunyi("no"); getar([30, 40, 30]); const nn = nyawa - 1; setNyawa(nn); kalah(nn); }
  };
  function berikut() { clearTimeout(lanjutT.current); const r = ronde + 1; setRonde(r); setJawab(null); setPetunjuk(false); setPop(null); setQ(soalBuru(r, pernah.current)); }
  useEffect(() => () => clearTimeout(lanjutT.current), []);
  const g = q && siap ? kelompokAyat(q.s, q.a) : [];
  return html`<div class="tja tjgm"><${Kepala} judul="Pemburu Tajwid" sub=${fase === "main" ? `Level ${tingkatRonde(ronde)} · ronde ${ronde + 1}` : "Ketuk kata yang tepat"} kanan=${html`<${TombolBunyi} />`} />
    <div class="wrap">
    ${fase === "awal" ? html`<${LayarAwal} ikon="🎯" judul="Pemburu Tajwid" kunci="buru" mulai=${mulai} langkah=${[
        "Muncul ayat asli dari Al-Qur'an dan nama satu hukum bacaan.",
        "Ketuk KATA di ayat itu yang dibaca dengan hukum tersebut.",
        "Makin cepat makin banyak poin. Benar beruntun = kombo 🔥",
        "Salah atau waktu habis = nyawa berkurang. Ada 3 ❤."]} />`
    : fase === "akhir" ? html`<${HasilMain} skor=${skor} batas=${[60, 180, 360]} rekor=${rekor} ikon="🎯" ulang=${mulai} catatan=${`Bertahan sampai ronde ${ronde + 1} · level ${tingkatRonde(ronde)}`} />`
    : html`<${Skor} skor=${skor} combo=${combo} nyawa=${nyawa} />
      <${Batang} sisa=${jawab ? 0 : sisa} total=${detik} />
      <div class="tjh-misi"><small>Ketuk kata yang dibaca</small><b>${LABEL_HUKUM[q.id]}</b>
        ${jawab == null ? (petunjuk ? html`<p>${inti(q.id)}</p>` : html`<button type="button" class="tjh-pet" onClick=${() => setPetunjuk(true)}><${Icon} n="sparkle" s=${14} />Petunjuk (tanpa kombo)</button>`) : null}</div>
      <div class=${"tjh-ayat" + (jawab && !jawab.ok ? " goyang" : "")}>
        ${!siap ? html`<${Kerangka} n=${2} jenis="teks" />` : html`<div class="tjh-kata" dir="rtl">${g.map((w, gi) => {
          const kena = jawab && target.has(gi), salah = jawab && jawab.gi === gi && !jawab.ok;
          return html`<button type="button" class=${"tjh-k" + (kena ? " benar" : "") + (salah ? " salah" : "")} onClick=${() => ketuk(gi)}>${jawab ? isiKata(w, q.rng.filter(x => x[0] === gi)) : w}</button>`; })}</div>`}
        <small class="tjh-sumber">${namaAyat(q.s, q.a)}</small>
        ${pop ? html`<b class="tjh-pop" key=${pop.n}>${pop.t}</b>` : null}
      </div>
      ${jawab ? html`<div class=${"bl-umpan " + (jawab.ok ? "ok" : "no")}><b>${jawab.ok ? "Tepat! " + ["Masya Allah", "Barakallah", "Mantap", "Hebat"][ronde % 4] : jawab.gi < 0 ? "Waktu habis" : "Kurang tepat"}</b>
          <p>${jawab.ok ? "" : "Yang benar ditandai hijau. "}${inti(q.id)}</p>
          <div class="tjh-aksi"><button type="button" onClick=${() => putarContoh(q.s, q.a)}><${Icon} n="volume" s=${16} />Dengar qari</button>
            ${nyawa > 0 ? html`<button type="button" class="utama" onClick=${berikut}>${jawab.ok ? "Lanjut" : "Ronde berikutnya"}<${Icon} n="right" s=${16} /></button>` : null}</div></div>` : null}`}
    </div></div>`;
}

// =====================================================================
// 2. SORTIR KILAT — potongan kata turun, pilih keranjang hukumnya
// =====================================================================
const TAHAP = [
  { judul: "Nun sukun & tanwin", r: ["izhar-halqi", "idgham-bighunnah", "iqlab", "ikhfa"] },
  { judul: "Mim sukun", r: ["ikhfa-syafawi", "idgham-mimi", "izhar-syafawi"] },
  { judul: "Alif lam", r: ["lam-qamariyah", "lam-syamsiyah"] },
  { judul: "Qalqalah & ra'", r: ["qalqalah-sughra", "qalqalah-kubra", "ra-tebal", "ra-tipis"] },
  { judul: "Mad (panjang bacaan)", r: ["mad-thabii", "mad-wajib", "mad-jaiz", "mad-lazim"] },
];
const PER_TAHAP = 6;
const PENDEK = { "izhar-halqi": "Izhar", "idgham-bighunnah": "Idgham bighunnah", "iqlab": "Iqlab", "ikhfa": "Ikhfa'", "ikhfa-syafawi": "Ikhfa' syafawi", "idgham-mimi": "Idgham mimi", "izhar-syafawi": "Izhar syafawi",
  "lam-qamariyah": "Qamariyah", "lam-syamsiyah": "Syamsiyah", "qalqalah-sughra": "Qalqalah sughra", "qalqalah-kubra": "Qalqalah kubra", "ra-tebal": "Ra' tebal", "ra-tipis": "Ra' tipis",
  "mad-thabii": "Mad thabi'i", "mad-wajib": "Mad wajib", "mad-jaiz": "Mad jaiz", "mad-lazim": "Mad lazim" };
function butirSortir(ids, lalu) {
  for (let k = 0; k < 30; k++) {
    const id = ambil(ids), c = ambil(SOAL[id] || []); if (!c) continue;
    const gs = [...new Set(c[2].map(r => r[0]))], g0 = gs[0], g1 = gs[gs.length - 1];
    if (lalu && lalu.s === c[0] && lalu.a === c[1]) continue;
    return { id, s: c[0], a: c[1], g0, g1, rng: c[2].filter(r => r[0] >= g0 && r[0] <= g1), n: Math.random() };
  }
  return null;
}
export function Sortir() {
  const siap = useArab();
  const [fase, setFase] = useState("awal"), [no, setNo] = useState(0), [b, setB] = useState(null), [hasil, setHasil] = useState(null), [banner, setBanner] = useState(null);
  const [skor, setSkor] = useState(0), [combo, setCombo] = useState(0), [nyawa, setNyawa] = useState(3), [rekor, setRekor] = useState(false);
  const t = useRef(0), skorRef = useRef(0); skorRef.current = skor;
  const putaran = Math.floor(no / (PER_TAHAP * TAHAP.length)), tahapI = Math.floor(no / PER_TAHAP) % TAHAP.length, tahap = TAHAP[tahapI];
  const durasi = Math.max(2.8, 7.5 - putaran * 1.6 - (no % (PER_TAHAP * TAHAP.length)) * .06);
  const muat = (n, lalu) => {
    const th = TAHAP[Math.floor(n / PER_TAHAP) % TAHAP.length];
    if (n % PER_TAHAP === 0) { setBanner({ n, t: `Tahap ${(Math.floor(n / PER_TAHAP) % TAHAP.length) + 1}${n >= PER_TAHAP * TAHAP.length ? " · lebih cepat!" : ""}`, j: th.judul }); setB(null); clearTimeout(t.current); t.current = setTimeout(() => { setBanner(null); setB(butirSortir(th.r, lalu)); }, 1500); }
    else setB(butirSortir(th.r, lalu));
  };
  const mulai = () => { setSkor(0); setCombo(0); setNyawa(3); setNo(0); setHasil(null); setRekor(false); setFase("main"); muat(0, null); };
  const tamat = nn => { if (nn <= 0) setTimeout(() => { setFase("akhir"); setRekor(selesaiMain("sortir", skorRef.current, no + 1, 8)); }, 1200); };
  const jawab = id => {
    if (!b || hasil) return;
    const ok = id === b.id;
    if (ok) { const c = combo + 1, tambah = 10 + putaran * 5 + Math.min(c - 1, 8) * 2; setSkor(s => s + tambah); setCombo(c); bunyi(c > 2 ? "combo" : "ok"); getar(10); catatHarian("benar"); }
    else { setCombo(0); bunyi("no"); getar([30, 40, 30]); const nn = nyawa - 1; setNyawa(nn); tamat(nn); }
    setHasil({ ok, pilih: id, benar: b.id });
    clearTimeout(t.current); t.current = setTimeout(() => { setHasil(null); if (ok || nyawa - 1 > 0) { const n = no + 1; setNo(n); muat(n, b); } }, ok ? 650 : 1700);
  };
  // jatuh sampai dasar = terlewat
  useEffect(() => {
    if (fase !== "main" || !b || hasil || !siap) return;
    const h = setTimeout(() => { setCombo(0); bunyi("no"); getar([30, 40, 30]); const nn = nyawa - 1; setNyawa(nn); tamat(nn); setHasil({ ok: false, pilih: null, benar: b.id });
      t.current = setTimeout(() => { setHasil(null); if (nn > 0) { const n = no + 1; setNo(n); muat(n, b); } }, 1700); }, durasi * 1000);
    return () => clearTimeout(h);
  }, [b && b.n, hasil, siap, fase]);
  useEffect(() => () => clearTimeout(t.current), []);
  const g = b && siap ? kelompokAyat(b.s, b.a) : [];
  return html`<div class="tja tjgm"><${Kepala} judul="Sortir Kilat" sub=${fase === "main" ? `${tahap.judul}` : "Pilih keranjang yang benar"} kanan=${html`<${TombolBunyi} />`} />
    <div class="wrap">
    ${fase === "awal" ? html`<${LayarAwal} ikon="🧺" judul="Sortir Kilat" kunci="sortir" mulai=${mulai} langkah=${[
        "Potongan kata dari Al-Qur'an jatuh dari atas. Bagian yang ditandai kuning adalah kuncinya.",
        "Ketuk keranjang hukum yang benar sebelum kata jatuh ke dasar.",
        "Ada 5 tahap: nun sukun, mim sukun, alif lam, qalqalah & ra', mad. Setelah itu makin cepat!",
        "Salah atau terlewat = nyawa berkurang. Ada 3 ❤."]} />`
    : fase === "akhir" ? html`<${HasilMain} skor=${skor} batas=${[80, 220, 420]} rekor=${rekor} ikon="🧺" ulang=${mulai} catatan=${`${no} kata disortir · tahap ${tahapI + 1}${putaran ? ` putaran ${putaran + 1}` : ""}`} />`
    : html`<${Skor} skor=${skor} combo=${combo} nyawa=${nyawa} kanan=${`${(no % PER_TAHAP) + 1}/${PER_TAHAP}`} />
      <div class="tjso-arena">
        ${banner ? html`<div class="tjso-banner" key=${banner.n}><small>${banner.t}</small><b>${banner.j}</b></div>` : null}
        ${b && siap ? html`<div class=${"tjso-jatuh" + (hasil ? (hasil.ok ? " ok" : " no") : "")} key=${b.n} style=${`--d:${durasi}s`}>
            <span dir="rtl">${g.slice(b.g0, b.g1 + 1).map((w, k) => [k ? " " : "", isiKata(w, b.rng.filter(x => x[0] === b.g0 + k))])}</span>
            <small>${namaAyat(b.s, b.a)}</small></div>` : null}
        ${!siap ? html`<${Kerangka} n=${1} jenis="teks" />` : null}
        <i class="tjso-dasar"></i>
      </div>
      ${hasil && !hasil.ok ? html`<p class="tjso-benar">Jawaban: <b>${LABEL_HUKUM[hasil.benar]}</b></p>` : null}
      <div class=${"tjso-kr n" + tahap.r.length}>${tahap.r.map(id => html`<button type="button" class=${hasil && hasil.benar === id ? "benar" : hasil && hasil.pilih === id ? "salah" : ""} onClick=${() => jawab(id)}>
        <span>🧺</span><b>${PENDEK[id]}</b></button>`)}</div>`}
    </div></div>`;
}

// =====================================================================
// 3. BERAPA HARAKAT? — panjang mad pada bagian yang ditandai
// =====================================================================
const PANJANG = { "mad-thabii": "2", "mad-iwadh": "2", "shilah-qashirah": "2", "mad-wajib": "4–5", "shilah-thawilah": "4–5", "mad-lazim": "6" };
const PILIH_PJ = ["2", "4–5", "6"];
function soalHarakat(lalu) {
  for (let k = 0; k < 30; k++) { const id = ambil(Object.keys(PANJANG)), c = ambil(SOAL[id] || []); if (c && !(lalu && lalu.s === c[0] && lalu.a === c[1])) return { id, s: c[0], a: c[1], rng: c[2], n: Math.random() }; }
  return null;
}
const Ketuk = ({ n, jalan }) => { const [a, b] = String(n).split("–").map(Number), m = b || a;
  return html`<div class=${"tjk" + (jalan ? "" : " diam")} style=${`--n:${m}`}>${Array.from({ length: 6 }, (_, i) => html`<i class=${i < a ? "wajib" : i < m ? "boleh" : "kosong"} style=${`--i:${i}`}></i>`)}<b>${n} harakat</b></div>`; };
export function Harakat() {
  const siap = useArab();
  const [fase, setFase] = useState("awal"), [no, setNo] = useState(0), [q, setQ] = useState(null), [jawab, setJawab] = useState(null);
  const [skor, setSkor] = useState(0), [combo, setCombo] = useState(0), [nyawa, setNyawa] = useState(3), [rekor, setRekor] = useState(false);
  const skorRef = useRef(0); skorRef.current = skor;
  const detik = Math.max(5, 11 - Math.floor(no / 4));
  const mulai = () => { setSkor(0); setCombo(0); setNyawa(3); setNo(0); setJawab(null); setRekor(false); setQ(soalHarakat(null)); setFase("main"); };
  const kurang = () => { setCombo(0); bunyi("no"); getar([30, 40, 30]); const nn = nyawa - 1; setNyawa(nn); if (nn <= 0) setTimeout(() => { setFase("akhir"); setRekor(selesaiMain("harakat", skorRef.current, no + 1, 8)); }, 1600); };
  const sisa = usePewaktu(fase === "main" && !jawab && siap, detik, no, () => { setJawab({ p: null, ok: false }); kurang(); });
  const pilih = p => {
    if (jawab) return; const ok = p === PANJANG[q.id]; setJawab({ p, ok });
    if (ok) { const c = combo + 1, tambah = 10 + Math.ceil(sisa) + Math.min(c - 1, 8) * 2; setSkor(s => s + tambah); setCombo(c); bunyi(c > 2 ? "combo" : "ok"); getar(10); catatHarian("benar"); }
    else kurang();
  };
  const berikut = () => { const n = no + 1; setNo(n); setJawab(null); setQ(soalHarakat(q)); };
  return html`<div class="tja tjgm"><${Kepala} judul="Berapa Harakat?" sub=${fase === "main" ? `Soal ${no + 1}` : "Tebak panjang bacaan"} kanan=${html`<${TombolBunyi} />`} />
    <div class="wrap">
    ${fase === "awal" ? html`<${LayarAwal} ikon="🥁" judul="Berapa Harakat?" kunci="harakat" mulai=${mulai} langkah=${[
        "Bagian yang ditandai kuning adalah bacaan panjang (mad).",
        "Pilih panjangnya: 2, 4–5, atau 6 harakat (ketukan).",
        "Bingung? Ketuk Dengar qari, lalu hitung ketukannya.",
        "Salah atau waktu habis = nyawa berkurang. Ada 3 ❤."]} />`
    : fase === "akhir" ? html`<${HasilMain} skor=${skor} batas=${[60, 160, 320]} rekor=${rekor} ikon="🥁" ulang=${mulai} catatan=${`${no + 1} soal dijawab`} />`
    : html`<${Skor} skor=${skor} combo=${combo} nyawa=${nyawa} />
      <${Batang} sisa=${jawab ? 0 : sisa} total=${detik} />
      <div class=${"tjh-ayat" + (jawab && !jawab.ok ? " goyang" : "")}>
        ${siap && q ? html`<${AyatSorot} c=${[q.s, q.a, q.rng]} />` : html`<${Kerangka} n=${2} jenis="teks" />`}
        <small class="tjh-sumber">${q ? namaAyat(q.s, q.a) : ""}</small></div>
      <button type="button" class="tjh-dengar" onClick=${() => putarContoh(q.s, q.a)}><${Icon} n="volume" s=${17} />Dengar qari</button>
      <div class="tjha-pil">${PILIH_PJ.map(p => html`<button type="button" class=${jawab ? (p === PANJANG[q.id] ? "benar" : p === jawab.p ? "salah" : "redup") : ""} onClick=${() => pilih(p)}>
        <span class="tjha-dot">${Array.from({ length: p === "2" ? 2 : p === "6" ? 6 : 5 }, (_, i) => html`<i class=${p === "4–5" && i === 4 ? "boleh" : ""}></i>`)}</span><b>${p}</b><small>harakat</small></button>`)}</div>
      ${jawab ? html`<div class=${"bl-umpan " + (jawab.ok ? "ok" : "no")}><b>${jawab.ok ? "Benar!" : jawab.p ? "Kurang tepat" : "Waktu habis"} — ${LABEL_HUKUM[q.id]}</b>
          <${Ketuk} n=${PANJANG[q.id]} jalan />
          <p>${inti(q.id)}</p>
          ${nyawa > 0 ? html`<button type="button" class="bt-mulai" onClick=${berikut}>Soal berikutnya<${Icon} n="right" s=${18} /></button>` : null}</div>` : null}`}
    </div></div>`;
}
