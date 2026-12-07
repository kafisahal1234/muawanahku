// Dzikir (v5.38) — menu dzikir & doa, tampilan mengikuti gaya menu Al-Qur'an (NU Online).
// Isi: Al-Ma'tsurat (sugro/kubro, pagi/petang), setelah sholat, Kumpulan Doa 16 kategori (v6.13), doa santri, Hadits Arba'in (v6.13),
// Asmaul Husna, sholawat, dan Tasbih Digital. Data dari dist/dzikir/dzikir.json (disusun tools/dzikir/siapkan.py);
// ayat Al-Qur'an memakai teks & terjemah Kemenag yang sama dengan menu Al-Qur'an. Hitungan & tanda "sudah dibaca" disimpan di HP.
import { useEffect, useState } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Kerangka } from "./ui.js";
import { Ikon } from "./ikon.js";
import { toast } from "./store.js";
import { pasangHuruf } from "./quran.js";

let _d = null, _j = null;
const GAGAL = "Data dzikir belum bisa dimuat. Periksa internet lalu buka lagi (setelah sekali terbuka, bisa dibaca tanpa internet).";
const muat = () => (_d ? Promise.resolve(_d) : (_j = _j || fetch("dzikir/dzikir.json?v=" + __ASETV__).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => (_d = d)).catch(() => { _j = null; throw new Error(GAGAL); })));
function useDzikir() {
  const [, setV] = useState(0), [err, setErr] = useState("");
  useEffect(() => { let h = true; muat().then(() => h && setV(1)).catch(e => h && setErr(e.message)); return () => { h = false; }; }, []);
  return { d: _d, err };
}

// ---------- penyimpanan di HP ----------
const KUNCI = "mq:dzikir";
const hariIni = () => { const t = new Date(); return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`; };
function baca() { let x = {}; try { x = JSON.parse(localStorage.getItem(KUNCI) || "{}"); } catch (e) { } if (x.tgl !== hariIni()) { x.tgl = hariIni(); x.selesai = []; x.hit = {}; } x.selesai = x.selesai || []; x.hit = x.hit || {}; return x; }
function tulis(p) { const x = Object.assign(baca(), p); try { localStorage.setItem(KUNCI, JSON.stringify(x)); } catch (e) { } window.dispatchEvent(new Event("mq-dzikir")); return x; }
function useSimpan() { const [, setV] = useState(0); useEffect(() => { const f = () => setV(v => v + 1); window.addEventListener("mq-dzikir", f); return () => window.removeEventListener("mq-dzikir", f); }, []); return baca(); }
const getar = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
const angkaArab = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);

const cariSet = (d, k, s) => { const ko = d.koleksi.find(x => x.id === k); if (!ko) return null; const sub = s && ko.sub ? ko.sub.find(x => x.id === s) : null; return { ko, sub, isi: sub ? sub.isi : ko.isi || [], kunci: k + (sub ? "/" + sub.id : ""), judul: sub ? (ko.id === "matsurat" ? `Ma'tsurat ${sub.judul.replace(" · ", " ")}` : ko.id === "arbain" ? `Arba'in · ${sub.judul}` : sub.judul) : ko.judul }; };
const IKON = { sun: ["bintang", "gold"], moon: ["masjid", "indigo"], clock: ["jam", "teal"], hands: ["doa", "coral"], book: ["quran", "emerald"], star: ["bintang", "orange"], sparkle: ["obrolan", "purple"], heart: ["hati", "pink"], kitab: ["dokumen", "indigo"] };
// saran waktu: Al-Ma'tsurat pagi (setelah Subuh) / petang (setelah Ashar)
const saran = () => { const j = new Date().getHours(); return j >= 3 && j < 11 ? ["sugro-pagi", "Pagi"] : j >= 15 && j < 19 ? ["sugro-petang", "Petang"] : null; };

// terang / gelap khusus menu Dzikir (seperti Al-Qur'an): kosong = ikut aplikasi
const TEMA = "mq:dzikir.tema";
function useTema() {
  const [t, setT] = useState(() => { try { return localStorage.getItem(TEMA) || ""; } catch (e) { return ""; } });
  useEffect(() => { const f = () => { try { setT(localStorage.getItem(TEMA) || ""); } catch (e) { } }; window.addEventListener("mq-dzikir-tema", f); return () => window.removeEventListener("mq-dzikir-tema", f); }, []);
  useEffect(() => { const r = document.documentElement; if (!t) return; const asli = r.dataset.tema; r.dataset.tema = t; return () => { if (asli == null) delete r.dataset.tema; else r.dataset.tema = asli; }; }, [t]);
}
const gantiTema = () => { const r = document.documentElement, kini = r.dataset.tema === "gelap" ? "gelap" : "terang"; try { localStorage.setItem(TEMA, kini === "gelap" ? "terang" : "gelap"); } catch (e) { } window.dispatchEvent(new Event("mq-dzikir-tema")); };
const TombolTema = () => html`<button type="button" class="qr-ib" aria-label="Ganti terang / gelap" onClick=${gantiTema}><${Icon} n=${document.documentElement.dataset.tema === "gelap" ? "sun" : "moon"} s=${22} /></button>`;
const Kepala = ({ judul, kanan }) => { useTema(); return html`<header class="qr-top"><button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>${judul}</b><${TombolTema} />${kanan || null}</header>`; };
const Tunggu = ({ err }) => (err ? html`<p class="qr-kosong" style="padding:40px 20px;text-align:center">${err}</p>` : html`<div style="padding:16px"><${Kerangka} n=${3} jenis="teks" /></div>`);

// ---------- layar utama ----------
export function Dzikir() {
  useApp(); const x = useSimpan(), { d, err } = useDzikir(), w = saran();
  const bukaKoleksi = ko => ko.sub ? nav.go("dzikirKoleksi", { k: ko.id }) : nav.go("dzikirBaca", { k: ko.id });
  const jumlah = ko => ko.sub ? ko.sub.reduce((a, s) => a + s.isi.length, 0) : ko.isi.length;
  return html`<div class="qr dz">
    <${Kepala} judul="Dzikir & Doa" />
    ${!d ? html`<${Tunggu} err=${err} />` : html`
      ${w ? html`<button type="button" class="dz-kini" onClick=${() => nav.go("dzikirBaca", { k: "matsurat", s: w[0] })}>
        <span class="dz-kini-t"><small>Waktunya dzikir ${w[1].toLowerCase()}</small><b>Al-Ma'tsurat ${w[1]}</b>
        <em>${x.selesai.includes("matsurat/" + w[0]) ? "✓ Sudah dibaca hari ini" : "Ketuk untuk mulai membaca"}</em></span><${Icon} n="right" s=${22} /></button>` : null}
      <div class="qr-list">
        ${d.koleksi.map(ko => { const [ic, wr] = IKON[ko.ikon] || ["bintang", "emerald"], sudah = ko.sub ? ko.sub.filter(s => x.selesai.includes(ko.id + "/" + s.id)).length : x.selesai.includes(ko.id) ? 1 : 0;
          return html`<button type="button" class="qr-row dz-row" key=${ko.id} onClick=${() => bukaKoleksi(ko)}><span class="dz-ic"><${Ikon} n=${ic} warna=${wr} s=${28} /></span>
            <span class="qr-row-t"><b>${ko.judul}</b><small>${ko.ket}</small></span>${sudah ? html`<span class="dz-cek" aria-label="Sudah dibaca hari ini">✓</span>` : html`<span class="dz-n">${jumlah(ko)}</span>`}</button>`; })}
        <button type="button" class="qr-row dz-row" onClick=${() => nav.go("tasbih")}><span class="dz-ic"><${Ikon} n="target" warna="teal" s=${28} /></span><span class="qr-row-t"><b>Tasbih Digital</b><small>Penghitung dzikir dengan getar</small></span><${Icon} n="right" s=${20} /></button>
      </div>
      <p class="dz-rujuk">Rujukan Al-Ma'tsurat: <a href="https://almatsurat.com/" target="_blank" rel="noopener">almatsurat.com</a> · Ayat & terjemah: Al-Qur'an Kemenag</p>`}
  </div>`;
}

export function DzikirKoleksi({ k }) {
  useApp(); const x = useSimpan(), { d, err } = useDzikir(), ko = d && d.koleksi.find(y => y.id === k);
  return html`<div class="qr dz"><${Kepala} judul=${ko ? ko.judul : "Dzikir"} />
    ${!ko ? html`<${Tunggu} err=${err} />` : html`${ko.ket ? html`<p class="dz-ket">${ko.ket}</p>` : null}<div class="qr-list">
      ${ko.sub.map(s => html`<button type="button" class="qr-row dz-row" key=${s.id} onClick=${() => nav.go("dzikirBaca", { k, s: s.id })}>
        <span class="dz-ic dz-ic2">${/pagi/.test(s.id) ? "☀" : /petang/.test(s.id) ? "☾" : html`<b class="dz-ic-n">${ko.sub.indexOf(s) + 1}</b>`}</span><span class="qr-row-t"><b>${s.judul}</b><small>${s.ket} · ${s.isi.length} ${k === "arbain" ? "hadits" : "bacaan"}</small></span>
        ${x.selesai.includes(k + "/" + s.id) ? html`<span class="dz-cek">✓</span>` : html`<${Icon} n="right" s=${20} />`}</button>`)}</div>`}
  </div>`;
}

// ---------- membaca ----------
const ATUR = "mq:dzikir.atur";
const bacaAtur = () => { try { return Object.assign({ uk: 28, latin: true, arti: true }, JSON.parse(localStorage.getItem(ATUR) || "{}")); } catch (e) { return { uk: 28, latin: true, arti: true }; } };

function Bacaan({ it, i, atur, hit, onHitung, asmaul }) {
  const n = hit || 0, ulang = it.ulang || 1, beres = n >= ulang;
  if (asmaul) return html`<div class="dz-ah"><span class="dz-ah-no">${i + 1}</span><span class="dz-ah-t"><b>${it.latin}</b>${atur.arti ? html`<small>${it.arti}</small>` : null}</span><span class="dz-ar dz-ah-ar">${it.arab}</span></div>`;
  return html`<article class=${"dz-item" + (beres ? " beres" : "") + (it.hadits ? " hadits" : "")}>
    <div class="dz-item-h"><span class="dz-no">${it.no || i + 1}</span><b>${it.judul}</b>${ulang > 1 ? html`<span class="dz-x">${ulang}×</span>` : null}</div>
    ${it.ayat ? html`<p class="dz-ar">${it.ayat.map(a => html`${a.arab} <span class="dz-aa">${angkaArab(a.no)}</span> `)}</p>
      ${atur.arti ? html`<p class="dz-ti">${it.ayat.map(a => html`<sup>${a.no}</sup>${a.arti} `)}</p>` : null}`
    : html`<p class="dz-ar">${it.arab}</p>${atur.latin && it.latin ? html`<p class="dz-lt">${it.latin}</p>` : null}${atur.arti && it.arti ? html`<p class="dz-ti">${it.arti}</p>` : null}`}
    ${it.ket ? html`<p class="dz-ket2">${it.ket}</p>` : null}
    <div class="dz-item-k"><span class="dz-src">${it.sumber || (it.quran ? "Al-Qur'an Kemenag" : "")}</span>
      <button type="button" class="dz-hitung" onClick=${() => onHitung(i, ulang)} aria-label=${`Hitung ${it.judul}`}>
        ${beres ? "✓ Selesai" : ulang > 1 ? html`<b>${n}</b>/${ulang}` : "Sudah dibaca"}</button></div>
  </article>`;
}

export function DzikirBaca({ k, s }) {
  useApp(); pasangHuruf();
  const x = useSimpan(), { d, err } = useDzikir(), [atur, setAtur] = useState(bacaAtur), [buka, setBuka] = useState(false);
  const set = d && cariSet(d, k, s);
  const ubahAtur = p => { const n = Object.assign({}, atur, p); setAtur(n); try { localStorage.setItem(ATUR, JSON.stringify(n)); } catch (e) { } };
  if (!set) return html`<div class="qr dz"><${Kepala} judul="Dzikir" /><${Tunggu} err=${err} /></div>`;
  const asmaul = k === "asmaul-husna", hit = x.hit[set.kunci] || {}, isi = set.isi;
  const selesai = isi.filter((it, i) => (hit[i] || 0) >= (it.ulang || 1)).length, semua = x.selesai.includes(set.kunci);
  const tandaiSemua = () => { tulis({ selesai: [...new Set([...x.selesai, set.kunci])] }); getar([30, 40, 30]); toast(`Alhamdulillah, ${set.judul} sudah dibaca hari ini`); };
  const hitung = (i, ulang) => {
    const h = Object.assign({}, hit), n = h[i] || 0;
    if (n >= ulang) { h[i] = 0; tulis({ hit: Object.assign({}, x.hit, { [set.kunci]: h }) }); return; } // ketuk lagi = ulang dari awal
    h[i] = n + 1; const beres = h[i] >= ulang; getar(beres ? [25, 40, 25] : 12);
    const p = { hit: Object.assign({}, x.hit, { [set.kunci]: h }) };
    if (beres && isi.every((it, j) => (h[j] || 0) >= (it.ulang || 1)) && !x.selesai.includes(set.kunci)) { p.selesai = [...x.selesai, set.kunci]; toast(`Alhamdulillah, ${set.judul} selesai`); }
    tulis(p);
  };
  return html`<div class="qr dz dz-baca" style=${`--dz-uk:${atur.uk}px`}>
    <${Kepala} judul=${set.judul} kanan=${html`<button type="button" class="qr-ib" aria-label="Pengaturan tampilan" onClick=${() => setBuka(true)}><${Icon} n="settings" s=${22} /></button>`} />
    ${!asmaul ? html`<div class="dz-prog"><span><i style=${`width:${isi.length ? (semua ? 100 : selesai / isi.length * 100) : 0}%`}></i></span><small>${semua ? "Sudah dibaca hari ini" : `${selesai} dari ${isi.length} bacaan`}</small></div>` : null}
    ${set.sub ? html`<p class="dz-ket">${set.sub.ket}</p>` : null}
    <div class=${asmaul ? "dz-ah-list" : "dz-list"}>${isi.map((it, i) => html`<${Bacaan} key=${i} it=${it} i=${i} atur=${atur} hit=${hit[i]} onHitung=${hitung} asmaul=${asmaul} />`)}</div>
    <div class="dz-kaki">
      ${!semua ? html`<button type="button" class="dz-selesai" onClick=${tandaiSemua}>Tandai semua sudah dibaca</button>` : html`<p class="dz-oke">✓ ${set.judul} sudah dibaca hari ini</p>`}
      ${set.ko.rujuk ? html`<p class="dz-rujuk">${set.ko.rujuk}</p>` : null}
      ${k === "matsurat" ? html`<p class="dz-rujuk">Al-Ma'tsurat susunan Imam Hasan Al-Banna. Rujukan: <a href="https://almatsurat.com/" target="_blank" rel="noopener">almatsurat.com</a>. Ayat & terjemah: Al-Qur'an Kemenag.</p>` : null}
    </div>
    <${Sheet} open=${buka} title="Tampilan" onClose=${() => setBuka(false)}>
      <label class="dz-atur"><span>Ukuran huruf Arab <b>${atur.uk}</b></span><input type="range" min="20" max="44" step="1" value=${atur.uk} onInput=${e => ubahAtur({ uk: Number(e.target.value) })} /></label>
      <p class="dz-ar" style=${`font-size:${atur.uk}px;margin:4px 0 14px`}>سُبْحَانَ اللّٰهِ وَبِحَمْدِهٖ</p>
      ${!asmaul ? html`<label class="dz-sw"><span>Tampilkan latin</span><input type="checkbox" checked=${atur.latin} onChange=${e => ubahAtur({ latin: e.target.checked })} /></label>` : null}
      <label class="dz-sw"><span>Tampilkan arti</span><input type="checkbox" checked=${atur.arti} onChange=${e => ubahAtur({ arti: e.target.checked })} /></label>
    </${Sheet}>
  </div>`;
}

// ---------- tasbih digital (polos: hanya penghitung) ----------
const TKUNCI = "mq:tasbih";
const bacaT = () => { const d = { n: 0, t: 33, total: 0, suara: true, getar: true }; try { return Object.assign(d, JSON.parse(localStorage.getItem(TKUNCI) || "{}")); } catch (e) { return d; } };
// bunyi "tik" pendek dibuat langsung oleh HP (tanpa berkas suara); bunyi lebih panjang saat target tercapai
let _ac = null;
function bunyi(capai) {
  try {
    _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); if (_ac.state === "suspended") _ac.resume();
    const t0 = _ac.currentTime, nada = (f, mulai, lama, kuat) => { const o = _ac.createOscillator(), g = _ac.createGain(); o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + mulai); g.gain.exponentialRampToValueAtTime(kuat, t0 + mulai + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + mulai + lama);
      o.connect(g).connect(_ac.destination); o.start(t0 + mulai); o.stop(t0 + mulai + lama + 0.02); };
    if (capai) { nada(880, 0, 0.18, 0.25); nada(1320, 0.16, 0.32, 0.22); } else nada(1500, 0, 0.05, 0.18);
  } catch (e) { }
}
export function Tasbih() {
  useApp();
  const [t, setT] = useState(bacaT), [pop, setPop] = useState(0);
  const simpan = p => { const n = Object.assign({}, t, p); setT(n); try { localStorage.setItem(TKUNCI, JSON.stringify(n)); } catch (e) { } };
  const ketuk = () => { const n = t.n + 1, capai = t.t && n % t.t === 0; if (t.getar) getar(capai ? [40, 60, 40] : 12); if (t.suara) bunyi(capai); setPop(v => v + 1); simpan({ n, total: t.total + 1 }); };
  const bisaGetar = typeof navigator !== "undefined" && "vibrate" in navigator;
  const putaran = t.t ? Math.floor(t.n / t.t) : 0, sisa = t.t ? t.n % t.t : t.n;
  return html`<div class="qr dz tb">
    <${Kepala} judul="Tasbih Digital" kanan=${html`<button type="button" class="qr-ib" aria-label="Ulang dari nol" onClick=${() => simpan({ n: 0, total: 0 })}><${Icon} n="repeat" s=${22} /></button>`} />
    <div class="tb-isi">
      <button type="button" class="tb-bulat" key=${pop} onClick=${ketuk} aria-label="Hitung"><b>${t.t ? sisa : t.n}</b><small>${t.t ? `dari ${t.t}` : "ketuk untuk menghitung"}</small></button>
      <p class="tb-put">${t.t && putaran ? `Putaran ke-${putaran + 1} · ${t.n} kali` : t.n ? `${t.n} kali` : "Ketuk lingkaran untuk menghitung"}</p>
      <div class="tb-target" role="group" aria-label="Target">${[33, 99, 100, 0].map(v => html`<button type="button" class=${t.t === v ? "on" : ""} onClick=${() => simpan({ t: v, n: 0 })}>${v || "Bebas"}</button>`)}</div>
      <div class="tb-opsi" role="group" aria-label="Suara dan getar">
        <button type="button" class=${t.suara ? "on" : ""} aria-pressed=${t.suara} onClick=${() => simpan({ suara: !t.suara })}><span aria-hidden="true">${t.suara ? "🔊" : "🔇"}</span> Suara ${t.suara ? "hidup" : "mati"}</button>
        <button type="button" class=${t.getar ? "on" : ""} aria-pressed=${t.getar} onClick=${() => { simpan({ getar: !t.getar }); if (!t.getar) getar(30); }}><span aria-hidden="true">📳</span> Getar ${t.getar ? "hidup" : "mati"}</button>
      </div>
      ${t.getar && !bisaGetar ? html`<p class="tb-catat">HP ini tidak mendukung getar dari aplikasi web (iPhone). Suara tetap bisa dipakai.</p>` : null}
      <p class="tb-total">Total semua hitungan: ${t.total}</p>
    </div>
  </div>`;
}
