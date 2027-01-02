// Al-Qur'an (v5.23) — konsep & tampilan mengikuti aplikasi NU Online (keputusan pengguna):
// daftar Surah / Juz / Riwayat, Lanjutkan Membaca, Ayat Tersimpan, Pergi ke (surah+ayat / juz / halaman),
// baca Per Halaman (mushaf, geser ke kiri = halaman berikutnya) atau Baris Per Ayat (+ terjemah Kemenag).
// Teks: Mushaf Al-Qur'an Standar Indonesia (Kemenag) dengan huruf LPMQ Isep Misbah; dimuat dari dist/quran/*.json
// sekali lalu tersimpan di HP (service worker) sehingga bisa dibaca tanpa internet. Penanda & riwayat disimpan di HP.
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Kerangka, Confirm, useSinyal } from "./ui.js";
import { toast } from "./store.js";
import { SURAH, JUZ } from "./quran_meta.js";
import { BarMurottal, PilihQori, useMurottal, putar, bukaBar, berhenti, masukLayarQuran, qoriKini, status as statusMurottal, QORI } from "./murottal.js";
import * as UN from "./murottal_unduh.js";
import { NAMA_AR, JUDUL_AR } from "./quran_nama.js";
import { tajwidAyat, JENIS as JENIS_TJ } from "./tajwid.js";
import { BAB as BAB_TJ } from "./tajwid_kurikulum.js"; // v19.10
import { PANDUAN, KITAB_TJ, LUAR_KITAB, CATATAN_TJ } from "./panduan_tajwid.js";
import { CONTOH as CONTOH_TJ } from "./tajwid_contoh.js";
import { muatKitab } from "./kitab_baca.js";
import { pasangHurufKitab } from "./huruf_kitab.js";
import { paket } from "./paket.js";

// ---------- data ----------
let _data = null, _janji = null, _terj = null, _janjiT = null, _cat = null;
const GAGAL = "Data Al-Qur'an belum bisa dimuat. Periksa internet, halaman ini terbuka sendiri saat sinyal kembali (setelah sekali terbuka, bisa dibaca tanpa internet).";
const ambil = u => fetch(u).catch(() => { throw new Error(GAGAL); }).then(r => { if (!r.ok) throw new Error(GAGAL); return r.json(); });
function muatArab() {
  if (_data) return Promise.resolve(_data);
  // v6.43: arab.json & baris.json diunduh BERSAMAAN (dulu berurutan → menunggu dua kali)
  const jb = ambil("quran/baris.json?v=" + __ASETV__).catch(() => null);
  return (_janji = _janji || ambil("quran/arab.json?v=" + __ASETV__).then(d => {
    const hal = Array.from({ length: 605 }, () => []); // hal[p] = [[surah, ayat], ...]
    d.h.forEach((l, s) => l.forEach((p, a) => hal[p].push([s + 1, a + 1])));
    _data = { a: d.a, h: d.h, hal, baris: null }; return jb.then(b => { _data.baris = b; return _data; });
  }).catch(e => { _janji = null; throw e; }));
}
// v8.15: Terjemah Kemenag Edisi Penyempurnaan 2019 (LPMQ) + catatan kaki resminya (catatan.json: {"s:a": [teks bertanda "[[n]]", [[n, isi]]]})
export const muatTerjemah = () => (_terj ? Promise.resolve(_terj) : (_janjiT = _janjiT || Promise.all([ambil("quran/terjemah.json?v=" + __ASETV__), ambil("quran/catatan.json?v=" + __ASETV__).catch(() => ({}))]).then(([t, c]) => { _cat = c; return (_terj = t); }).catch(e => { _janjiT = null; throw e; })));
// teks terjemah dengan nomor catatan kaki (superskrip) + daftar catatan kaki di bawahnya
const TrTeks = ({ s, a }) => { const c = _cat && _cat[s + ":" + a]; if (!c) return (_terj && _terj[s - 1][a - 1]) || ""; return html`${c[0].split(/\[\[(\d+)\]\]/).map((x, i) => i % 2 ? html`<sup class="qr-fn" key=${i}>${x})</sup>` : x)}`; };
const CatatanKaki = ({ s, a }) => { const c = _cat && _cat[s + ":" + a]; return c ? html`<ol class="qr-fnl">${c[1].map(([n, t]) => html`<li key=${n}><b>${n})</b> ${t}</li>`)}</ol>` : null; };
function useQuran(terjemah) {
  const [, setV] = useState(0), [err, setErr] = useState(""), sinyal = useSinyal(); // v8.68: gagal karena tanpa sinyal → dicoba lagi sendiri saat sinyal kembali
  useEffect(() => { let hidup = true; setErr(""); Promise.all([muatArab(), terjemah ? muatTerjemah() : 0]).then(() => hidup && setV(v => v + 1)).catch(e => hidup && setErr(e.message)); return () => { hidup = false; }; }, [terjemah, sinyal]);
  return { siap: !!_data && (!terjemah || !!_terj), err };
}
export function pasangHuruf() {
  if (document.getElementById("mq-lpmq")) return;
  const st = document.createElement("style"); st.id = "mq-lpmq";
  st.textContent = '@font-face{font-family:"LPMQ";src:url("quran/lpmq.woff2?v=' + __ASETV__ + '") format("woff2");font-display:swap;unicode-range:U+0-60B,U+60D-61A,U+61C-61E,U+620-10FFFF}'; // v9.9 koma, titik koma, dan tanda tanya Arab di huruf ini kosong → diambil dari huruf naskh
  document.head.appendChild(st);
}
export const juzDari = (s, a) => { let j = 1; JUZ.forEach(([js, ja], i) => { if (s > js || (s === js && a >= ja)) j = i + 1; }); return j; };
const halDari = (s, a) => (_data ? _data.h[s - 1][a - 1] : 1);
const angkaArab = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const nama = s => SURAH[s - 1][0];

// ---------- penyimpanan di HP ----------
const KUNCI = "mq:quran";
const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || "{}") || {}; } catch (e) { return {}; } };
const tulis = o => { try { localStorage.setItem(KUNCI, JSON.stringify({ ...baca(), ...o })); } catch (e) { } };
function catatBaca(s, a, paksa) {
  if (!paksa && baca().otomatis === false) return;
  const d = baca(), r = (d.riwayat || []).filter(x => !(x.s === s)); // satu baris per surah, terbaru di atas
  tulis({ akhir: { s, a, t: Date.now() }, riwayat: [{ s, a, t: Date.now() }, ...r].slice(0, 5) });
}
const tersimpan = () => baca().simpan || [];
const adaSimpan = (s, a) => tersimpan().some(x => x.s === s && x.a === a);
function togSimpan(s, a) {
  const l = tersimpan(), ada = l.some(x => x.s === s && x.a === a);
  tulis({ simpan: ada ? l.filter(x => !(x.s === s && x.a === a)) : [{ s, a, t: Date.now() }, ...l] });
  toast(ada ? "Ayat dihapus dari tersimpan" : "Ayat disimpan");
  window.dispatchEvent(new Event("mq-quran"));
}
function useSegar() { const [, setV] = useState(0); useEffect(() => { const f = () => setV(v => v + 1); window.addEventListener("mq-quran", f); return () => window.removeEventListener("mq-quran", f); }, []); }
const label = x => `QS. ${nama(x.s)}: Ayat ${x.a} (Juz ${juzDari(x.s, x.a)})`;
// buka bacaan sesuai pilihan tampilan (atau tanyakan dulu)
function buka(s, a = 1, setTanya) {
  const m = baca().mode;
  if (m) return nav.go(m === "halaman" ? "quranHalaman" : "quranAyat", { s, a });
  setTanya({ s, a });
}

// ---------- tema khusus Al-Qur'an (v5.28): "terang" / "gelap" / kosong = ikut aplikasi ----------
function useTemaQuran() {
  const t = baca().tema;
  useEffect(() => masukLayarQuran(), []); // v6.12: suara qori berhenti sendiri bila semua layar Al-Qur'an ditutup
  // v5.48: ukuran huruf aplikasi (zoom) tidak berlaku di mushaf — mushaf punya pengatur ukuran sendiri (aA)
  useEffect(() => { const r = document.documentElement, z = r.style.zoom; if (!z) return; r.style.zoom = ""; return () => { r.style.zoom = z; }; }, []);
  useEffect(() => {
    const r = document.documentElement; if (!t) return;
    const asli = r.dataset.tema; r.dataset.tema = t;
    return () => { if (asli == null) delete r.dataset.tema; else r.dataset.tema = asli; };
  }, [t]);
}
const gantiTema = () => { const r = document.documentElement, kini = baca().tema || (r.dataset.tema === "gelap" ? "gelap" : "terang"); tulis({ tema: kini === "gelap" ? "terang" : "gelap" }); window.dispatchEvent(new Event("mq-quran")); };

// ---------- komponen kecil ----------
const Nomor = ({ n }) => html`<span class="qr-no" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M20 2l4.6 4.4 6.3-.6.9 6.3 5.2 3.7-2.8 5.7 2.8 5.7-5.2 3.7-.9 6.3-6.3-.6L20 38l-4.6-4.4-6.3.6-.9-6.3L3 24.2l2.8-5.7L3 12.8l5.2-3.7.9-6.3 6.3.6z" /><circle cx="20" cy="20" r="11.5" /></svg><b>${n}</b></span>`;
// kelompok kata ayat: kata berhuruf + tanda waqaf sesudahnya (tanda di depan seperti ۞ ikut kata berikutnya) — sama dengan tools/quran/baris.py
const _klp = new Map(), HURUF = /(?!\u06D5)\p{L}/u; // "ە" (U+06D5) di teks Kemenag adalah tanda, bukan kata
function kelompok(s, a) {
  const k = s * 1000 + a; let g = _klp.get(k); if (g) return g; g = [];
  for (const x of _data.a[s - 1][a - 1].split(/\s+/)) { if (!x) continue; if (HURUF.test(x) && !(g.length && !HURUF.test(g[g.length - 1]))) g.push(x); else if (g.length) g[g.length - 1] += " " + x; else g.push(x); }
  _klp.set(k, g); return g;
}
// v29.10 kepala surah: pita hijau bermotif bintang dengan papan nama berujung lancip (gambar sendiri, di polish.css)
const Kepala = ({ s }) => html`<div class="qr-banner" dir="ltr"><span>${SURAH[s - 1][4]}</span><b><i>${JUDUL_AR[s - 1]}</i></b><span>${SURAH[s - 1][3]} Ayat</span></div>`;
const AkhirAyat = ({ n }) => html`<span class="qr-aa">${n > 99 ? html`<small>${angkaArab(n)}</small>` : angkaArab(n)}</span>`;
const BASMALAH = "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ";

function PilihTampilan({ x, onClose }) {
  const [m, setM] = useState("halaman"), [ingat, setIngat] = useState(false);
  if (!x) return null;
  return html`<${Sheet} open=${true} title="Pilih Tampilan Membaca" onClose=${onClose}><div class="qr-dlg lembar"><p>Anda tetap dapat mengubah tampilannya saat sedang membaca.</p>
      ${[["halaman", "Per Halaman", "bookopen"], ["ayat", "Baris Per Ayat", "list"]].map(([k, l, ic]) => html`<button type="button" class=${"qr-opsi" + (m === k ? " on" : "")} role="radio" aria-checked=${m === k} onClick=${() => setM(k)}><${Icon} n=${ic} s=${22} /><span>${l}</span><i></i></button>`)}
      <label class="qr-cek"><input type="checkbox" checked=${ingat} onChange=${e => setIngat(e.target.checked)} /> Jangan tanya lagi</label>
      <div class="qr-dlg-b"><button type="button" class="qr-b2" onClick=${onClose}>Batal</button><button type="button" class="qr-b1" onClick=${() => { if (ingat) tulis({ mode: m }); onClose(); nav.go(m === "halaman" ? "quranHalaman" : "quranAyat", { s: x.s, a: x.a }); }}>Buka</button></div></div></${Sheet}>`;
}
function LanjutBar({ setTanya }) {
  const x = baca().akhir; if (!x) return null;
  return html`<button type="button" class="qr-lanjut" onClick=${() => buka(x.s, x.a, setTanya)}><${Icon} n="bookmark2" s=${24} /><span><b>Lanjutkan Membaca</b><small>${label(x)}</small></span><${Icon} n="right" s=${22} /></button>`;
}
function BarisSurah({ s, onClick, sub }) {
  const [n, , arti, jml] = SURAH[s - 1];
  return html`<button type="button" class="qr-row" onClick=${onClick}><${Nomor} n=${s} /><span class="qr-row-t"><b>${n}</b><small>${sub || `${arti} (${jml} Ayat)`}</small></span><span class="qr-row-ar">${NAMA_AR[s - 1]}</span></button>`;
}

// ---------- layar utama Al-Qur'an ----------
export function Quran() {
  useApp(); useTemaQuran(); useSegar(); pasangHuruf();
  const [tab, setTab] = useState(() => sessionStorage.getItem("mq:quran-tab") || "surah"), [q, setQ] = useState(""), [tanya, setTanya] = useState(null), [cari, setCari] = useState(false);
  useEffect(() => { try { sessionStorage.setItem("mq:quran-tab", tab); } catch (e) { } }, [tab]);
  useEffect(() => { muatArab().catch(() => { }); }, []);
  const norm = t => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  const daftarS = SURAH.map((x, i) => i + 1).filter(s => !q || norm(SURAH[s - 1][0] + SURAH[s - 1][2]).includes(norm(q)) || String(s) === q.trim());
  const daftarJ = JUZ.map((x, i) => i + 1).filter(j => !q || String(j) === q.trim() || ("juz" + j).includes(norm(q)));
  const akhirJuz = j => { if (j === 30) return [114, 6]; const [s, a] = JUZ[j]; return a > 1 ? [s, a - 1] : [s - 1, SURAH[s - 2][3]]; };
  const d = baca(), POP = [56, 36, 67, 18, 55];
  return html`<div class="qr">
    <header class="qr-top">${nav.top ? html`<button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>` : html`<i class="qr-tab-awal"></i>`}<b>Al-Qur'an</b>
      <button type="button" class="qr-ib" aria-label="Ayat tersimpan" onClick=${() => nav.go("quranSimpan")}><${Icon} n="bookmark2" s=${22} /></button>
      <button type="button" class="qr-ib" aria-label="Pengaturan Al-Qur'an" onClick=${() => nav.go("quranAtur")}><${Icon} n="settings" s=${22} /></button>
      <button type="button" class="qr-cari" onClick=${() => setCari(true)}><${Icon} n="search" s=${18} /> Cari</button></header>
    <div class="qr-seg" role="tablist">${[["surah", "Surah"], ["juz", "Juz"], ["riwayat", "Riwayat"]].map(([k, l]) => html`<button role="tab" aria-selected=${tab === k} class=${tab === k ? "on" : ""} onClick=${() => { setTab(k); setQ(""); }}>${l}</button>`)}</div>
    ${tab !== "riwayat" ? html`<label class="qr-q"><${Icon} n="search" s=${18} /><input type="search" placeholder=${tab === "surah" ? "Cari Nama Surah" : "Cari Juz"} value=${q} onInput=${e => setQ(e.target.value)} /></label>` : null}
    <div class="qr-list">
      ${tab === "surah" ? daftarS.map(s => html`<${BarisSurah} key=${s} s=${s} onClick=${() => buka(s, 1, setTanya)} />`) : null}
      ${tab === "juz" ? daftarJ.map(j => { const [s, a] = JUZ[j - 1], [s2, a2] = akhirJuz(j); return html`<button type="button" class="qr-row" key=${j} onClick=${() => buka(s, a, setTanya)}><${Nomor} n=${j} /><span class="qr-row-t"><b>Juz ${j}</b><small>${nama(s)} ${a} - ${nama(s2)} ${a2}</small></span><span class="qr-row-ar qr-awal"><${AwalAyat} s=${s} a=${a} /></span></button>`; }) : null}
      ${tab === "riwayat" ? html`
        <h4 class="qr-sec">Penanda Terakhir Dibaca</h4>
        ${d.akhir ? html`<button type="button" class="qr-rw" onClick=${() => buka(d.akhir.s, d.akhir.a, setTanya)}><${Icon} n="bookmark2" s=${22} /><span>${label(d.akhir)}</span><${Icon} n="right" s=${20} /></button>` : html`<p class="qr-kosong">Belum ada bacaan.</p>`}
        <h4 class="qr-sec">Riwayat Membaca</h4>
        ${(d.riwayat || []).length ? d.riwayat.map((x, i) => html`<button type="button" class="qr-rw" onClick=${() => buka(x.s, x.a, setTanya)}><em>${i + 1}</em><span>${label(x).replace("QS.", "QS")}</span><${Icon} n="right" s=${20} /></button>`) : html`<p class="qr-kosong">Riwayat bacaan akan tampil di sini.</p>`}
        <h4 class="qr-sec">Populer</h4>
        ${POP.map((s, i) => html`<button type="button" class="qr-row" key=${s} onClick=${() => buka(s, 1, setTanya)}><${Nomor} n=${i + 1} /><span class="qr-row-t"><b>${nama(s)}</b><small>${SURAH[s - 1][4]} - ${SURAH[s - 1][3]} Ayat</small></span><span class="qr-row-ar">${NAMA_AR[s - 1]}</span></button>`)}` : null}
      ${tab !== "riwayat" && !(tab === "surah" ? daftarS : daftarJ).length ? html`<p class="qr-kosong">Tidak ditemukan.</p>` : null}
    </div>
    <${LanjutBar} setTanya=${setTanya} />
    <${PilihTampilan} x=${tanya} onClose=${() => setTanya(null)} />
    ${cari ? html`<${Sheet} open=${true} onClose=${() => setCari(false)}><div class="qr-carimenu">
      <button type="button" onClick=${() => { setCari(false); nav.go("quranCari", { jenis: "ayat" }); }}><${Icon} n="search" s=${22} /> Cari Ayat Al-Qur'an</button>
      <button type="button" onClick=${() => { setCari(false); nav.go("quranCari", { jenis: "terjemah" }); }}><${Icon} n="search" s=${22} /> Cari Terjemah</button>
      <button type="button" onClick=${() => { setCari(false); nav.go("tafsir"); }}><${Icon} n="bookopen" s=${22} /> Terjemah & Tafsir</button></div></${Sheet}>` : null}
  </div>`;
}
// beberapa kata awal juz (diambil dari teks setelah data dimuat)
function AwalAyat({ s, a }) {
  const [, setV] = useState(0);
  useEffect(() => { if (!_data) muatArab().then(() => setV(1)).catch(() => { }); }, []);
  if (!_data) return null;
  const k = _data.a[s - 1][a - 1].replace(/\u06DE/g, "").trim().split(/\s+/), n = k.slice(0, 3).join(" ").replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "").length > 15 ? 2 : 3;
  return html`${k.slice(0, n).join(" ")}`;
}

// ---------- Pergi ke ----------
function PergiKe({ open, onClose, onPergi }) {
  const [t, setT] = useState("surah"), [s, setS] = useState(1), [n, setN] = useState("");
  if (!open) return null;
  const maks = t === "surah" ? SURAH[s - 1][3] : t === "juz" ? 30 : 604;
  const oke = () => {
    const v = Number(n); if (n && (!(v >= 1) || v > maks)) return toast(`Masukkan angka 1 - ${maks}`, "err");
    if (t === "surah") onPergi(s, v || 1); else if (t === "juz") onPergi(...JUZ[(v || 1) - 1]); else { const p = _data.hal[v || 1][0]; onPergi(p[0], p[1], v || 1); }
    onClose();
  };
  return html`<${Sheet} open=${true} title="Pergi ke" onClose=${onClose}><div class="qr-dlg lembar">
      <div class="qr-tab3">${[["surah", "Surah"], ["juz", "Juz"], ["hal", "Halaman"]].map(([k, l]) => html`<button type="button" class=${t === k ? "on" : ""} onClick=${() => { setT(k); setN(""); }}>${l}</button>`)}</div>
      ${t === "surah" ? html`<label class="qr-lb">Pilih Surah<select value=${s} onChange=${e => { setS(Number(e.target.value)); setN(""); }}>${SURAH.map((x, i) => html`<option value=${i + 1}>${i + 1}. ${x[0]}</option>`)}</select></label>` : null}
      <label class="qr-lb">${t === "surah" ? `Masukkan nomor ayat antara 1 - ${maks}` : t === "juz" ? "Masukkan nomor Juz (1 - 30)" : "Masukkan nomor halaman (1 - 604)"}
        <input type="number" inputmode="numeric" min="1" max=${maks} placeholder=${`1 - ${maks}`} value=${n} onInput=${e => setN(e.target.value)} onKeyDown=${e => e.key === "Enter" && oke()} /></label>
      <div class="qr-dlg-b"><button type="button" class="qr-b2" onClick=${onClose}>Batal</button><button type="button" class="qr-b1" onClick=${oke}>Oke</button></div></div></${Sheet}>`;
}
// "aA": seperti NU Online — 15 baris per halaman (ukuran menyesuaikan) atau ukuran khusus (halaman bisa digulir)
function PilihUkuran({ perHal }) {
  useSegar();
  const d = baca(), u = d.ukuran || 28, khusus = d.tampilHal === "khusus";
  const set = o => { tulis(o); if (o.ukuran) document.documentElement.style.setProperty("--qr-uk", o.ukuran + "px"); window.dispatchEvent(new Event("mq-quran")); dispatchEvent(new Event("mq-quran-uk")); };
  const Opsi = ({ on, judul, ket, onClick }) => html`<button type="button" class=${"qr-opsi" + (on ? " on" : "")} role="radio" aria-checked=${on} onClick=${onClick}><span><b>${judul}</b><small>${ket}</small></span><i></i></button>`;
  const slider = html`<div class="qr-ukb"><h5>Ukuran Teks Arab</h5>
    <div class="qr-uk-r"><button type="button" class="qr-ib" aria-label="Perkecil" onClick=${() => set({ ukuran: Math.max(18, u - 2) })}>−</button><input type="range" min="18" max="44" step="2" value=${u} onInput=${e => set({ ukuran: Number(e.target.value) })} aria-label="Ukuran huruf" /><button type="button" class="qr-ib" aria-label="Perbesar" onClick=${() => set({ ukuran: Math.min(44, u + 2) })}>+</button></div>
    <p class="qr-uk-a" style=${`font-size:${u}px`}>${BASMALAH}</p></div>`;
  return html`${perHal ? html`<div class="qr-opsi-g"><h5>Mode Tampilan</h5>
      <${Opsi} on=${!khusus} judul="15 Baris per Halaman" ket="Ukuran teks menyesuaikan tiap halaman agar tetap 15 baris, seperti mushaf cetak." onClick=${() => set({ tampilHal: null })} />
      <${Opsi} on=${khusus} judul="Ukuran Khusus" ket="Satu ukuran untuk semua halaman. Halaman dapat digulir jika teks melebihi layar." onClick=${() => set({ tampilHal: "khusus" })} /></div>` : null}
    ${!perHal || khusus ? slider : null}`;
}
function UkuranHuruf({ open, onClose, perHal }) {
  if (!open) return null;
  return html`<${Sheet} open=${true} title=${perHal ? "Tampilan Quran Per Halaman" : "Ukuran huruf Arab"} onClose=${onClose}><div class="qr-uk"><${PilihUkuran} perHal=${perHal} /></div></${Sheet}>`;
}
const setUkuran = () => document.documentElement.style.setProperty("--qr-uk", (baca().ukuran || 28) + "px");

// Pengaturan Al-Qur'an (seperti NU Online): tampilan bawaan, penanda otomatis, terjemah, ukuran huruf, hapus riwayat
export function QuranAtur() {
  useApp(); useTemaQuran(); pasangHuruf(); useSegar();
  const d = baca(), uk = d.ukuran || 28, [qori, setQori] = useState(false);
  UN.useUnduh(); const suara = QORI.reduce((n, q) => n + UN.hitung(q.id).b, 0);
  const set = o => { tulis(o); window.dispatchEvent(new Event("mq-quran")); if (o.ukuran) { document.documentElement.style.setProperty("--qr-uk", o.ukuran + "px"); dispatchEvent(new Event("mq-quran-uk")); } };
  const Tog = ({ on, onClick, label }) => html`<button type="button" role="switch" aria-checked=${on} aria-label=${label} class=${"qr-tog" + (on ? " on" : "")} onClick=${onClick}><i></i></button>`;
  return html`<div class="qr">
    <header class="qr-top"><button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Pengaturan Al-Qur'an</b></header>
    <div class="qr-atur">
      <h4>Tajwid</h4>
      <div class="qr-atur-r"><span>Tampilkan warna tajwid<small>Huruf berhukum tajwid diberi warna di mushaf</small></span><${Tog} label="Warna tajwid" on=${!!d.tajwid} onClick=${() => set({ tajwid: !d.tajwid })} /></div>
      <button type="button" class="qr-atur-r qr-atur-tap" onClick=${() => nav.go("quranTajwid")}><span>Panduan tajwid<small>Arti tiap warna, contoh ayat, dan tanda waqaf</small></span><${Icon} n="right" s=${18} /></button>
      <h4>Tampilan</h4>
      <div class="qr-atur-r"><span>Warna layar Al-Qur'an<small>Tidak mengubah tema aplikasi di luar Al-Qur'an</small></span><select value=${d.tema || ""} onChange=${e => set({ tema: e.target.value || null })}><option value="">Ikuti aplikasi</option><option value="terang">Terang</option><option value="gelap">Gelap</option></select></div>
      <div class="qr-atur-r"><span>Tampilan saat membuka surah</span><select value=${d.mode || ""} onChange=${e => set({ mode: e.target.value || null })}><option value="">Selalu tanya</option><option value="halaman">Per Halaman</option><option value="ayat">Baris Per Ayat</option></select></div>
      <div class="qr-atur-r"><span>Terjemah Kemenag di tampilan per ayat</span><${Tog} label="Terjemah" on=${d.terjemah !== false} onClick=${() => set({ terjemah: d.terjemah === false })} /></div>
      <h4>Murottal (suara qori)</h4>
      <button type="button" class="qr-atur-r qr-atur-tap qr-atur-v" onClick=${() => setQori(true)}><span>Pilih Qori</span><em>${qoriKini().nama}</em><${Icon} n="right" s=${18} /></button>
      <button type="button" class="qr-atur-r qr-atur-tap qr-atur-v" onClick=${() => nav.go("quranUnduh")}><span>Kelola Audio<small>Unduh atau hapus suara di HP ini</small></span><em>${suara ? UN.mb(suara) : "Belum ada"}</em><${Icon} n="right" s=${18} /></button>
      <div class="qr-atur-r"><span>Pemutar di bawah layar baca<small>Tombol Putar surah saat membaca</small></span><${Tog} label="Pemutar murottal" on=${d.pemutar !== false} onClick=${() => set({ pemutar: d.pemutar === false })} /></div>
      <h4>Tampilan Per Halaman</h4>
      <div class="qr-atur-r kolom"><${PilihUkuran} perHal=${true} /></div>
      <h4>Tampilan Per Ayat</h4>
      <div class="qr-atur-r kolom"><${PilihUkuran} perHal=${false} /></div>
      <h4>Ayat Terakhir Dibaca</h4>
      <div class="qr-atur-r"><span>Penanda otomatis<small>Simpan posisi terakhir setiap kali membaca</small></span><${Tog} label="Penanda otomatis" on=${d.otomatis !== false} onClick=${() => set({ otomatis: d.otomatis === false })} /></div>
      <div class="qr-atur-r"><span>Riwayat membaca<small>${(d.riwayat || []).length} catatan tersimpan di HP ini</small></span><button type="button" class="qr-b2 kecil" onClick=${() => { set({ riwayat: [], akhir: null }); toast("Riwayat membaca dihapus"); }}>Hapus</button></div>
      <h4>Tentang mushaf</h4>
      <p class="qr-atur-p">Murottal (Mishary Rasyid Alafasy, Sa'ad Al-Ghamidi, Mahmoud Khalil Al-Husary): Quran.com/quranicaudio.com dan everyayah.com. Suara yang diunduh disimpan di HP ini saja.</p>
      <p class="qr-atur-p">Teks: Mushaf Al-Qur'an Standar Indonesia (Kemenag RI, 604 halaman). Susunan 15 baris per halaman mengikuti mushaf pojok 604 halaman (data letak baris: quran-madina-html, lisensi Waqf GPL). Huruf: LPMQ Isep Misbah (Lajnah Pentashihan Mushaf Al-Qur'an). Terjemah: Kementerian Agama RI.</p>
    </div><${PilihQori} open=${qori} onClose=${() => setQori(false)} /></div>`;
}
// v6.15 Panduan Tajwid (tab Dasar · Mad · Waqaf). Isinya di panduan_tajwid.js, disusun dari Tuhfatul Athfal dan Al-Jazariyah;
// baitnya dibaca langsung dari kitab di Maktabah, contohnya dari teks mushaf Kemenag.
const bukaPelajaran = id => { for (const b of BAB_TJ) { const i = b.materi.findIndex(m => m.id === id || m.contoh === id); if (i >= 0) return nav.go("tajwidMateri", { bab: b.id, i }); } };
let _contoh = null;
function putarContoh(s, a) {
  try { if (_contoh) _contoh.pause(); const q = qoriKini(), t = n => String(n).padStart(3, "0");
    _contoh = new Audio(`https://everyayah.com/data/${q.folder}/${t(s)}${t(a)}.mp3`); const p = _contoh.play(); if (p && p.catch) p.catch(() => toast("Suara contoh butuh internet.", "err")); return _contoh; } catch (e) { return null; }
}
const kitabTajwid = k => { const p = paket("kitab"); return p && p[k]; };
// hanya bagian yang sedang dibahas yang disorot: m = letak huruf, w = warna hukum dari mesin tajwid, tanda = tanda waqaf
function ContohAyat({ c, k }) {
  const { s, a, x = 0, y, m, w, tanda } = c, g = kelompok(s, a), kelas = "tj tj-" + (k || "sr");
  const sorot = i => {
    if (tanda) { const p = g[i].indexOf(tanda); if (p < 0) return g[i]; // tanda menempel pada huruf sebelumnya: huruf itu ikut diwarnai, kalau tidak warnanya tidak tampil
      let d = p; while (d > 0 && !/\p{L}/u.test(g[i][d - 1])) d--; d = Math.max(0, d - 1); return [g[i].slice(0, d), html`<span class="tj tj-tanda">${g[i].slice(d, p + 1)}</span>`, g[i].slice(p + 1)]; }
    if (m) { const h = [...g[i]], out = []; let p = 0; m.filter(z => z[0] === i).forEach(([, d, e]) => { out.push(h.slice(p, d).join(""), html`<span class=${kelas}>${h.slice(d, e).join("")}</span>`); p = e; }); return [...out, h.slice(p).join("")]; }
    return tajwidAyat(s, a, g)[i].map(([t, q]) => (q === w ? html`<span class=${kelas}>${t}</span>` : t));
  };
  return html`<div class="tjp-c"><button type="button" class="tjp-s" aria-label=${"Dengarkan " + nama(s) + " ayat " + a} onClick=${() => putarContoh(s, a)}><${Icon} n="volume" s=${20} /></button>
    <p class="tjp-ar" dir="rtl">${g.slice(x, y || g.length).map((_, i) => [i ? " " : "", sorot(x + i)])}</p><small class="tjp-ref">${nama(s)} : ${a}</small></div>`;
}
// bait kitab yang menjadi dasar satu hukum: nama kitab, bab, dan nomornya selalu tampil; baitnya terbuka saat diketuk
function DalilTajwid({ d }) {
  const [buka, setBuka] = useState(false), [kode, n, dari, sampai] = d, [k, judul] = KITAB_TJ[kode], kitab = kitabTajwid(k), u = kitab && kitab.fasal.find(f => f.n === n);
  const keKitab = () => muatKitab(k).then(() => nav.go("kitabFasal", { k, n, b: dari }));
  return html`<div class="tjp-k"><button type="button" class="tjp-kb" aria-expanded=${u ? buka : null} onClick=${u ? () => setBuka(!buka) : keKitab}><${Icon} n="book" s=${16} /><span>${judul}, bait ${dari}${sampai > dari ? "–" + sampai : ""}${u ? html`<small>Bab ${u.j}</small>` : null}</span><${Icon} n=${u ? "down" : "right"} s=${15} /></button>
    ${u && buka ? html`${u.bait.filter(b => b.no >= dari && b.no <= sampai).map(b => html`<div class="tjp-bt" key=${b.no}><p dir="rtl"><span>${b.a[0]}</span> <span>${b.a[1]}</span></p><small>${b.t}</small></div>`)}<button type="button" class="tjp-kb tjp-ke" onClick=${keKitab}><span>Buka di kitabnya</span><${Icon} n="right" s=${15} /></button>` : null}</div>`;
}
export function QuranTajwid() {
  useApp(); useTemaQuran(); pasangHurufKitab(); const [siap, setSiap] = useState(!!_data), [tab, setTab] = useState("dasar"), [, setKt] = useState(0);
  useEffect(() => { let hidup = true; if (!_data) muatArab().then(() => hidup && setSiap(true), () => { }); muatKitab("tuhfah").then(() => hidup && setKt(1), () => { }); return () => { hidup = false; if (_contoh) _contoh.pause(); }; }, []);
  const TAB = [["dasar", "Dasar"], ["mad", "Mad"], ["waqaf", "Waqaf"]];
  return html`<div class="qr tjp">
    <header class="qr-top"><button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Panduan Tajwid</b></header>
    <div class="tjp-tab" role="tablist">${TAB.map(([id, t]) => html`<button type="button" role="tab" aria-selected=${tab === id} class=${tab === id ? "on" : ""} onClick=${() => { setTab(id); window.scrollTo(0, 0); }}>${t}</button>`)}</div>
    ${!siap ? html`<div style="padding:16px"><${Kerangka} n=${4} jenis="teks" /></div>` : html`<div class="tjp-isi">
      ${tab !== "waqaf" ? html`<p class="tjp-ket">Nyalakan <b>Tampilkan warna tajwid</b> di Pengaturan Al-Qur'an agar warna ini tampil di mushaf.</p>` : null}
      ${PANDUAN[tab].map(h => h.t ? html`<h2 class="tjp-g" key=${h.t}>${h.t}${h.ket ? html`<small>${h.ket}</small>` : null}</h2>` : html`<section class="tjp-b" key=${h.j}>
        <h3 class=${"tjp-h" + (h.k ? " h-" + h.k : "")}>${h.j}</h3>
        ${h.ps.map(t => html`<p class="tjp-p">${t}</p>`)}
        ${[...(h.c ? CONTOH_TJ[h.c[0]].slice(0, h.c[1]).map(([s, a, m]) => ({ s, a, m })) : []), ...(h.e || [])].map(c => html`<${ContohAyat} c=${c} k=${h.k} />`)}
        ${(h.dalil || []).map(d => html`<${DalilTajwid} d=${d} key=${d.join()} />`)}
        ${h.pel ? html`<button type="button" class="tjp-pel" onClick=${() => bukaPelajaran(h.pel)}>Pelajari di menu Tajwid<${Icon} n="right" s=${15} /></button>` : null}</section>`)}
      ${tab === "mad" ? html`<h2 class="tjp-g">Tidak dibahas kedua kitab</h2>${LUAR_KITAB.map(t => html`<p class="tjp-p">${t}</p>`)}` : null}
      <p class="qr-atur-p" style="margin:18px 16px 28px">${CATATAN_TJ}</p>
    </div>`}</div>`;
}
// v6.14 Suara Offline: unduh murottal per qori (semua / per juz), lihat ruang HP, hapus. Teks mushaf & terjemah juga dicek.
const TEKS = ["arab.json", "baris.json", "lpmq.woff2", "terjemah.json", "catatan.json"].map(f => "quran/" + f + "?v=" + __ASETV__).concat("dzikir/dzikir.json?v=" + __ASETV__);
async function cekTeks() { try { if (!window.caches) return null; for (const u of TEKS) if (!(await caches.match(u))) return false; return true; } catch (e) { return null; } }
const namaRentang = (n1, n2) => { const [s1, a1] = UN.sa(n1), [s2, a2] = UN.sa(n2); return `${nama(s1)}${a1 > 1 ? " " + a1 : ""} – ${nama(s2)}${a2 < SURAH[s2 - 1][3] ? " " + a2 : ""}`; };
export function QuranUnduh() {
  useApp(); useTemaQuran(); const U = UN.useUnduh();
  const [q, setQ] = useState(() => (U.jalan ? U.q : qoriKini().id)), [ruang, setRuang] = useState(null), [teks, setTeks] = useState(null), [tanya, setTanya] = useState(null);
  const tahap = U.jalan ? Math.floor(U.selesai / 150) : -1;
  useEffect(() => { UN.ruang().then(setRuang); }, [U.jalan, tahap, q]);
  useEffect(() => { cekTeks().then(setTeks); }, []);
  const qr = QORI.find(x => x.id === q), est = UN.PERKIRAAN_MB[q], siap = UN.metaSiap(q), semua = UN.hitung(q), nSurah = UN.surahLengkap(q);
  const sini = U.jalan && U.q === q, lain = U.jalan && U.q !== q, lengkap = semua.n === semua.total;
  const juz = Array.from({ length: 30 }, (_, i) => { const [a, b] = UN.rentangJuz(i + 1), h = UN.hitung(q, a, b), h2 = a === 1 ? UN.hitung(q, 2, b) : h; return { j: i + 1, a, b, h, ada: h2.n > 0, persen: Math.round((h2.n / h2.total) * 100), sisa: (est / 30) * (1 - h2.n / h2.total) }; });
  const sisaMb = Math.round(juz.reduce((t, x) => t + x.sisa, 0)), persen = U.total ? Math.round((U.selesai / U.total) * 100) : 0;
  const mulai = (a, b) => { if (navigator.onLine === false) return toast("Tidak ada internet. Sambungkan internet (sebaiknya Wi-Fi) lalu coba lagi.", "err"); UN.unduh(q, a, b).then(ok => { if (ok && UN.statusUnduh().total) toast("Suara tersimpan di HP"); }); };
  const seluler = (navigator.connection || {}).type === "cellular";
  const unduhSemua = () => setTanya({ judul: "Unduh seluruh Al-Qur'an?", isi: `Suara ${qr.nama}, sisa ±${UN.mb(sisaMb * 1e6)}. ${seluler ? "Anda memakai data seluler — sebaiknya pakai Wi-Fi. " : "Sebaiknya pakai Wi-Fi. "}Biarkan aplikasi tetap terbuka sampai selesai.`, ya: "Unduh", aksi: () => mulai(1, UN.TOTAL) });
  const hapusSemua = () => setTanya({ judul: "Hapus suara tersimpan?", isi: `Semua suara ${qr.nama} (${UN.mb(semua.b)}) dihapus dari HP ini. Bisa diunduh lagi kapan saja.`, ya: "Hapus", bahaya: true, aksi: () => UN.hapus(q).then(() => toast("Suara dihapus dari HP")) });
  const kapasitas = ruang && ruang.kuota ? Math.max(0, ruang.kuota - ruang.pakai) : 0;
  return html`<div class="qr">
    <header class="qr-top"><button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Suara Offline</b></header>
    <div class="qr-atur qu">
      <div class="qu-qori" role="tablist" data-diam aria-label="Pilih qori">${QORI.map(x => { const n = UN.surahLengkap(x.id); return html`<button type="button" role="tab" aria-selected=${q === x.id} class=${q === x.id ? "on" : ""} onClick=${() => setQ(x.id)}><b>${x.nama.split(" ").slice(-1)[0]}</b><small>${n === 114 ? "Tersimpan" : n ? n + " surah" : "Belum"}</small></button>`; })}</div>
      <section class=${"qu-kartu" + (lengkap ? " beres" : "")}>
        <div class="qu-kp"><span><b>${qr.nama}</b><small>${!siap ? "Memeriksa…" : lengkap ? "Seluruh Al-Qur'an tersimpan di HP" : semua.n ? `${nSurah} dari 114 surah tersimpan` : "Belum ada yang diunduh"}${semua.b ? " · " + UN.mb(semua.b) : ""}</small></span>
          ${lengkap ? html`<i class="qu-cek"><${Icon} n="check" s=${18} w=${3} /></i>` : null}</div>
        <span class="qu-bar" aria-hidden="true"><i style=${`transform:scaleX(${sini ? persen / 100 : semua.n / semua.total})`}></i></span>
        ${sini ? html`<p class="qu-jalan" aria-live="polite">${U.pesan || `Mengunduh ${persen}% · ${UN.mb(U.byte)}${U.dari === 1 && U.sampai === UN.TOTAL ? "" : " · " + namaRentang(U.dari, U.sampai)}`}</p>
            <button type="button" class="qr-b2 qu-b" onClick=${UN.jedaUnduh}>Jeda</button>`
          : lengkap ? html`<p class="qu-jalan">Murottal ${qr.nama} bisa diputar tanpa internet dan lanjut antar-surah walau HP terkunci.</p>`
            : html`${U.q === q && U.galat && U.pesan ? html`<p class="qu-galat" role="alert">${U.pesan}</p>` : null}
              <button type="button" class="qr-b1 qu-b" disabled=${!siap || lain} onClick=${unduhSemua}><${Icon} n="download" s=${19} w=${2.4} />${semua.n > 1 ? "Lanjutkan unduh" : "Unduh semua"} · ±${UN.mb(sisaMb * 1e6)}</button>
              ${lain ? html`<small class="qu-ket">Tunggu unduhan ${QORI.find(x => x.id === U.q).nama} selesai.</small>` : null}`}
        ${semua.n && !sini ? html`<button type="button" class="qu-hapus" onClick=${hapusSemua}><${Icon} n="trash" s=${16} />Hapus suara ${qr.nama.split(" ").slice(-1)[0]}</button>` : null}
      </section>
      <div class="qu-info">
        <p><${Icon} n=${teks ? "check" : "bookopen"} s=${16} w=${teks ? 3 : 2} /><span>${teks ? "Teks Al-Qur'an, terjemah & Dzikir sudah tersimpan di HP" : teks === false ? "Teks Al-Qur'an tersimpan otomatis setelah dibuka sekali dengan internet" : "Teks Al-Qur'an, terjemah & Dzikir bisa dibaca tanpa internet"}</span></p>
        ${ruang ? html`<p><${Icon} n="layers" s=${16} /><span>Terpakai ${UN.mb(ruang.pakai)}${kapasitas ? ` · ruang tersedia ±${UN.mb(kapasitas)}` : ""}</span></p>` : null}
        <p><${Icon} n="wifioff" s=${16} /><span>Pakai Wi-Fi & biarkan aplikasi terbuka saat mengunduh. Bila terputus, tekan Lanjutkan — yang sudah tersimpan tidak diulang.</span></p>
      </div>
      <h4>Per juz</h4>
      <div class="qu-juz">${juz.map(x => { const ok = x.h.n === x.h.total, ada = x.ada, jalan = sini && x.a <= U.sampai && x.b >= U.dari && !(U.dari === 1 && U.sampai === UN.TOTAL);
        return html`<div class=${"qu-j" + (ok ? " ok" : "")}><i class="qu-jn">${x.j}</i>
          <span><b>Juz ${x.j}</b><small>${namaRentang(x.a, x.b)}</small></span>
          <em>${ok ? UN.mb(x.h.b) : ada ? Math.max(1, x.persen) + "%" : "±" + Math.round(est / 30) + " MB"}</em>
          ${jalan ? html`<span class="mr-spin qu-spin" aria-label="Sedang mengunduh"></span>`
            : ok ? html`<button type="button" class="qu-ib" aria-label=${"Hapus suara Juz " + x.j} onClick=${() => setTanya({ judul: `Hapus suara Juz ${x.j}?`, isi: `${UN.mb(x.h.b)} dihapus dari HP ini.`, ya: "Hapus", bahaya: true, aksi: () => UN.hapus(q, x.a, x.b) })}><${Icon} n="trash" s=${18} /></button>`
              : html`<button type="button" class="qu-ib unduh" disabled=${U.jalan || !siap} aria-label=${"Unduh suara Juz " + x.j} onClick=${() => mulai(x.a, x.b)}><${Icon} n="download" s=${19} w=${2.4} /></button>`}</div>`; })}</div>
      <p class="qr-atur-p">Suara disimpan di HP ini saja, tidak di database pondok. Sumber: everyayah.com / islamic.network / quran.com (dipilih otomatis).</p>
    </div>
    <${Confirm} open=${!!tanya} title=${tanya && tanya.judul} text=${tanya && tanya.isi} yes=${tanya && tanya.ya} danger=${tanya && tanya.bahaya} onYes=${() => { const t = tanya; setTanya(null); t && t.aksi(); }} onNo=${() => setTanya(null)} /></div>`;
}
// lembar aksi ayat (ketuk ayat)
function AksiAyat({ x, onClose, terjemahkan }) {
  if (!x) return null;
  const [s, a] = x, teks = _data.a[s - 1][a - 1], simpan = adaSimpan(s, a);
  const salin = async () => { try { await navigator.clipboard.writeText(`${teks}\n\n${_terj ? _terj[s - 1][a - 1] + "\n" : ""}(QS. ${nama(s)}: ${a})`); toast("Ayat disalin"); } catch (e) { toast("Tidak bisa menyalin", "err"); } onClose(); };
  return html`<${Sheet} open=${true} title=${`QS. ${nama(s)}: ${a}`} onClose=${onClose}><div class="qr-aksi">
    <button type="button" onClick=${() => { bukaBar(); putar(s, a); onClose(); }}><${Icon} n="mic" s=${22} />Putar murottal dari ayat ini</button>
    <button type="button" onClick=${() => { togSimpan(s, a); onClose(); }}><${Icon} n="bookmark2" s=${22} />${simpan ? "Hapus dari tersimpan" : "Simpan ayat"}</button>
    <button type="button" onClick=${() => { catatBaca(s, a, true); toast("Ditandai sebagai terakhir dibaca"); onClose(); }}><${Icon} n="check" s=${22} />Tandai terakhir dibaca</button>
    <button type="button" onClick=${salin}><${Icon} n="file" s=${22} />Salin ayat</button>
    <button type="button" onClick=${() => { onClose(); nav.go("tafsirAyat", { s, a }); }}><${Icon} n="bookopen" s=${22} />Terjemah & tafsir ayat ini</button>
    ${terjemahkan ? html`<button type="button" onClick=${() => { onClose(); nav.replace("quranAyat", { s, a }); }}><${Icon} n="list" s=${22} />Lihat terjemah</button>` : null}</div></${Sheet}>`;
}

// ---------- baca per halaman (mushaf) ----------
// Satu halaman mushaf selalu pas satu layar (seperti NU Online): ukuran huruf dicari otomatis (pencarian biner)
// dari ukuran pilihan pengguna ke bawah sampai seluruh isi halaman muat tanpa digulir.
function HalamanPas({ p, onAyat }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let batal = false;
    const pas = () => {
      if (batal || !el.isConnected) return;
      const maks = baca().ukuran || 28, cocok = u => { el.style.setProperty("--qr-fs", u + "px"); return el.scrollHeight <= el.clientHeight + 1; };
      let lo = 12, hi = Math.max(maks, 15), best = lo;
      if (cocok(hi)) best = hi; else { for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (cocok(m)) { best = m; lo = m; } else hi = m; } }
      // pembulatan bisa mengubah pemenggalan baris → pastikan benar-benar muat, turunkan sedikit bila perlu
      let u = Math.floor(best * 4) / 4; while (u > 10 && !cocok(u)) u -= 0.25;
      el.style.setProperty("--qr-fs", u + "px"); el.classList.add("siap");
    };
    pas(); (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(pas));
    addEventListener("resize", pas); addEventListener("mq-quran-uk", pas);
    let lebar = 0; const ro = window.ResizeObserver ? new ResizeObserver(() => { const w = el.clientWidth + "x" + el.clientHeight; if (w !== lebar) { lebar = w; pas(); } }) : null; ro && ro.observe(el);
    const t = setTimeout(pas, 600);
    return () => { batal = true; clearTimeout(t); ro && ro.disconnect(); removeEventListener("resize", pas); removeEventListener("mq-quran-uk", pas); };
  }, [p]);
  return html`<div class=${"qr-hal-isi" + (p <= 2 ? " tengah" : "")} dir="rtl" ref=${ref}><${IsiHalaman} p=${p} onAyat=${onAyat} /></div>`;
}
// 15 baris per halaman seperti mushaf cetak: tiap baris rata kanan-kiri; ukuran huruf satu untuk satu halaman,
// sebesar mungkin selama baris terpanjang muat lebar layar dan 15 baris muat tinggi layar.
function HalamanKhusus({ p, onAyat }) {
  return html`<div class=${"qr-hal-isi khusus siap" + (p <= 2 ? " tengah" : "")} dir="rtl" style=${`--qr-fs:${baca().ukuran || 28}px`}><${IsiHalaman} p=${p} onAyat=${onAyat} /></div>`;
}
const modeHal = () => baca().tampilHal === "khusus" ? "khusus" : "15";
function Halaman({ p, onAyat, aktif, penuh, onPenuh }) {
  if (modeHal() === "khusus") return html`<${HalamanKhusus} p=${p} onAyat=${onAyat} />`;
  return _data.baris ? html`<${Halaman15} p=${p} onAyat=${onAyat} aktif=${aktif} penuh=${penuh} onPenuh=${onPenuh} />` : html`<${HalamanPas} p=${p} onAyat=${onAyat} />`;
}
// v5.63 simpanan tata letak per halaman+ukuran layar: ukuran huruf, ukuran per baris, baris pendek, sisipan kasyidah
// v8.24: simpanan tata letak juga disimpan di HP → halaman yang pernah dibuka langsung tampil rapi saat aplikasi dibuka lagi (tanpa mengukur ulang)
const TATA_KEY = "mq:quran-tata", TATA_V = typeof __ASETV__ !== "undefined" ? __ASETV__ + "|v5" : "v5";
const _tata = new Map((() => { try { const d = JSON.parse(localStorage.getItem(TATA_KEY) || "null"); return d && d.v === TATA_V ? d.e : []; } catch (e) { return []; } })());
let _tataT = 0;
const tulisTata = () => { clearTimeout(_tataT); _tataT = setTimeout(() => { try { localStorage.setItem(TATA_KEY, JSON.stringify({ v: TATA_V, e: [..._tata].slice(-80) })); } catch (e) { } }, 1500); };
function simpanTata(el, kc) {
  const bs = [...el.querySelectorAll(".qr-br.teks")], kas = [], luas = [];
  bs.forEach((b, i) => [...b.querySelectorAll(".qr-k")].forEach((k, j) => { if (k.dataset.asli) kas.push([i, j, k.firstChild.data]); if (k.classList.contains("luas")) luas.push([i, j]); }));
  if (_tata.size > 80) _tata.delete(_tata.keys().next().value);
  _tata.set(kc, { fs: el.style.getPropertyValue("--qr-fs"), lh: el.style.getPropertyValue("--qr-lh"), fz: bs.map(b => b.style.fontSize), pd: bs.map(b => b.classList.contains("pendek")), kas, luas });
  tulisTata();
}
function terapkanTata(el, c) {
  const bs = [...el.querySelectorAll(".qr-br.teks")]; kembalikanKasyidah(el);
  el.style.setProperty("--qr-fs", c.fs); el.style.setProperty("--qr-lh", c.lh);
  bs.forEach((b, i) => { b.style.fontSize = c.fz[i] || ""; b.classList.toggle("pendek", !!c.pd[i]); });
  c.kas.forEach(([i, j, t]) => { const k = bs[i] && bs[i].querySelectorAll(".qr-k")[j]; if (k) { k.dataset.asli = k.firstChild.data; k.firstChild.data = t; } });
  (c.luas || []).forEach(([i, j]) => { const k = bs[i] && bs[i].querySelectorAll(".qr-k")[j]; if (k) k.classList.add("luas"); });
  el.classList.add("siap");
}
const _lebar = new Map(); // p -> lebar alami tiap baris pada 20px (diukur sekali, setelah huruf LPMQ termuat)
const hurufSiap = () => { try { return !document.fonts || document.fonts.check('20px "LPMQ"'); } catch (e) { return true; } };
// v5.44 KASYIDAH (tatwil "ـ"): seperti mushaf cetak/NU Online, baris yang longgar diratakan dengan memanjangkan sambungan huruf,
// bukan dengan jarak antarkata yang bolong. Hanya tampilan (teks asli disimpan di data-asli & dikembalikan sebelum mengukur ulang).
const TATWIL = "\u0640", HARAKAT = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;
const SAMBUNG = new Set("بتثجحخسشصضطظعغفقكلمنهيئىـ".split("")), ALIF = new Set("اأإآٱ".split(""));
// v6.12 seperti NU Online/mushaf cetak: tarikan hanya di tempat yang lazim dalam khat — setelah س ش ص ض (nilai 5),
// setelah ك (4), sebelum huruf akhir ا ل ك د ه ة ط (3) — dan cadangan di sambungan lain (1). Hasil: [{j, n}] (j = indeks sisip).
const SIN = new Set("سشصض".split("")), AKHIR_TARIK = new Set("الكدهةطأإآ".split(""));
function titikKasyidah(t) {
  const out = [], ch = [...t], hurufIdx = [];
  for (let k = 0; k < ch.length; k++) if (/[\u0620-\u064A\u0671-\u06D3\u0640]/.test(ch[k])) hurufIdx.push(k);
  for (let h = 0; h < hurufIdx.length - 1; h++) {
    const k = hurufIdx[h], c = ch[k]; if (!SAMBUNG.has(c)) continue;
    let j = k + 1; while (j < ch.length && HARAKAT.test(ch[j])) j++;
    if (j >= ch.length || /\s/.test(ch[j]) || !/[\u0620-\u064A\u0671-\u06D3]/.test(ch[j])) continue;
    if (c === "ل" && ALIF.has(ch[j])) continue;
    const akhir = hurufIdx[h + 1] === j && h + 1 === hurufIdx.length - 1;
    const n = SIN.has(c) ? 5 : c === "ك" ? 4 : akhir && AKHIR_TARIK.has(ch[j]) ? 3 : h === 0 ? 0 : 1;
    if (n) out.push({ j, n });
  }
  return out;
}
const polos = k => k.firstChild && k.firstChild.nodeType === 3 && (!k.firstElementChild || (k.children.length === 1 && k.firstElementChild.className === "qr-wq")); // tanpa potongan warna tajwid
function kembalikanKasyidah(el) { el.querySelectorAll(".qr-k[data-asli]").forEach(k => { k.firstChild.data = k.dataset.asli; delete k.dataset.asli; }); el.querySelectorAll(".qr-k.luas").forEach(k => k.classList.remove("luas")); }
// v5.63: dikerjakan per halaman secara berkelompok (baca semua → tulis semua → periksa semua) agar layar hanya dihitung ulang
// 2–3 kali per halaman (dulu ±3 kali per baris) → halaman berikutnya siap jauh lebih cepat saat digeser.
let _tw20 = 0; // lebar satu tatwil pada huruf 20px (diukur sekali)
function lebarTatwil(el) {
  if (_tw20 > 0) return _tw20;
  const uji = document.createElement("span"); uji.textContent = TATWIL.repeat(10); uji.style.cssText = "position:absolute;visibility:hidden;font-size:20px"; el.appendChild(uji);
  const w = uji.getBoundingClientRect().width / 10; uji.remove(); if (w > 0 && hurufSiap()) _tw20 = w; return w;
}
// Bentuk lebar bawaan huruf LPMQ (fitur "ss01"): ekor nun, sin, shad di akhir kata dan kaf panjang, seperti mushaf cetak.
// Sesudah ya tidak dipakai: ekor nunnya digambar melewati tempatnya sendiri. Susunannya sama dengan aplikasi HP (flutter_app/lib/mushaf.dart).
const EKOR = /[\u0646\u0633\u0634\u0635\u0636][\u064b-\u0652]*$/, YA_EKOR = /\u064a[\u064b-\u0652]*[\u0646\u0633\u0634\u0635\u0636][\u064b-\u0652]*$/, KAF_PJG = /\u0643[\u064b-\u065f\u0670]*[\u0620-\u064a]/;
function panjangkanHuruf(bs) {
  const calon = bs.map(b => {
    const fs = parseFloat(getComputedStyle(b).fontSize), anak = [...b.children], isi = anak.reduce((x, c) => x + c.getBoundingClientRect().width, 0);
    const longgar = b.clientWidth - isi - (anak.length - 1) * fs * .4; if (longgar < fs * .35) return null;
    const kata = anak.map((k, i) => ({ k, t: k.textContent, w: k.getBoundingClientRect().width, utama: !!anak[i + 1] && !anak[i + 1].classList.contains("qr-k") })).filter(x => x.k.classList.contains("qr-k"));
    // v29.10: hanya kaf panjang (paling banyak dua sebaris). Ekor nun yang panjang tidak dipakai lagi: terlihat seperti garis kosong.
    return { fs, sisa: longgar, pilih: [...kata.filter(x => !EKOR.test(x.t.replace(/[\u06D6-\u06DC\s]+/g, "")) && KAF_PJG.test(x.t)).slice(0, 2)] };
  });
  calon.forEach(c => c && c.pilih.forEach(x => x.k.classList.add("luas")));
  const tambah = calon.map(c => c && c.pilih.map(x => x.k.getBoundingClientRect().width - x.w));
  calon.forEach((c, i) => c && c.pilih.forEach((x, j) => { const n = tambah[i][j]; if (n < c.fs * .2 || n > c.sisa) x.k.classList.remove("luas"); else c.sisa -= n; }));
}
function ratakanSemua(el, bs) {
  if (!bs.length) return; panjangkanHuruf(bs); const tw20 = lebarTatwil(el); if (!(tw20 > 0)) return;
  // 1) baca
  const rencana = bs.map(b => {
    const ks = [...b.querySelectorAll(".qr-k")]; if (ks.length < 2) return null;
    const fs = parseFloat(getComputedStyle(b).fontSize), W = b.clientWidth, anak = [...b.children];
    const isi = anak.reduce((x, c) => x + c.getBoundingClientRect().width, 0), longgar = W - isi - (anak.length - 1) * fs * .5;
    if (longgar < fs * .45) return null;
    let sisa = Math.floor(longgar * .85 / (tw20 * fs / 20)); if (sisa <= 0) return null;
    // v6.12: sisa ruang dibagi dulu ke jarak antarkata (≤ .5 huruf), baru sisanya jadi tarikan di sesedikit mungkin kata (tempat terbaik,
    // kata terpanjang), maks. 4 tatwil per kata → satu tarikan panjang yang wajar seperti mushaf cetak, bukan banyak tarikan kecil.
    const cal = ks.map(k => { if (!polos(k) || k.classList.contains("luas")) return null; const t = k.firstChild.data, ps = titikKasyidah(t); if (!ps.length || /\u0670\u06E4/.test(t) /* اُولٰۤىِٕكَ: tatwil memisahkan tanda madnya */ || /لله/.test(t.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, ""))) return null;
      const terbaik = ps.reduce((x, y) => (y.n > x.n || (y.n === x.n && y.j > x.j) ? y : x)); return { k, t, pos: terbaik.j, nilai: terbaik.n, n: 0 }; })
      .filter(Boolean).sort((a, b2) => b2.nilai - a.nilai || b2.t.length - a.t.length);
    if (!cal.length) return null;
    const daftar = [];
    // satu tarikan per kata dulu supaya merata, baru diperpanjang (3; sampai 6 hanya bila jarak antarkatanya masih lebar)
    for (const batas of [1, 2, 3, 4, 5, 6]) for (const c of cal) { if (sisa <= 0 || (batas > 3 && sisa * tw20 < ks.length * 9)) break; if (c.nilai < 3 && batas > 1) continue; if (!c.n) daftar.push(c); c.n = batas; sisa--; }
    return daftar;
  });
  // 2) tulis
  rencana.forEach(cal => cal && cal.forEach(c => { if (!c.n) return; const ch = [...c.t];
    c.k.dataset.asli = c.t; ch.splice(c.pos, 0, TATWIL.repeat(c.n)); c.k.firstChild.data = ch.join(""); }));
  // 3) periksa: jangan sampai luber
  const luber = bs.filter((b, i) => rencana[i] && b.scrollWidth > b.clientWidth + 1); luber.forEach(kembalikanKasyidah);
}
// baris terakhir sebuah surah (diikuti kepala surah berikutnya, atau berakhir di ayat terakhir surah) → rata tengah
const tutupSurah = (B, i) => { const l = B[i], n = B[i + 1]; if (n && n[0] === "s") return true; const [s, a, , g1] = l[l.length - 1] || []; return !!s && a === SURAH[s - 1][3] && g1 >= kelompok(s, a).length; };
// v6.15 warna tajwid: kata dibungkus potongan berwarna (teks tidak berubah)
const warnaKata = seg => seg.map(([t, k]) => (k ? html`<span class=${"tj tj-" + k}>${t}</span>` : t));
function ArabAyat({ s, a, t }) { if (!baca().tajwid) return t; const g = kelompok(s, a), tw = tajwidAyat(s, a, g); return g.map((w, i) => [i ? " " : "", warnaKata(tw[i])]); }
// Tanda waqaf ditulis Kemenag kadang di awal kata berikutnya atau sesudah spasi, sehingga melayang di antara dua kata. Di layar tanda itu
// selalu dirapatkan ke akhir katanya dan digambar kecil seperti mushaf cetak (.qr-wq). Hanya susunan tampilan; teks dan jenis tandanya tetap.
const MILIK_LALU = /[\u06d6-\u06dc\u06e2]/, TANDA_WAQAF = /[\u06d5-\u06db\u08d6\s]/;
function susunKata(tw) { // tw: tiap kata = [[teks, warna], ...] → {seg, wq}
  const K = tw.map(seg => seg.flatMap(([t, k]) => [...t].map(c => [c, k])));
  for (let i = 1; i < K.length; i++) while (K[i].length > 1 && MILIK_LALU.test(K[i][0][0])) K[i - 1].push([K[i].shift()[0], null]);
  return K.map(h => {
    let n = h.length; while (n > 1 && TANDA_WAQAF.test(h[n - 1][0])) n--;
    const wq = h.slice(n).map(x => x[0]).filter(c => c.trim()).join(""), seg = [];
    h.slice(0, n).forEach(([c, k], i) => { if (c === " " && h[i + 1] && h[i + 1][0] === "\u06e2") return; const z = seg[seg.length - 1]; if (z && z[1] === k) z[0] += c; else seg.push([c, k]); });
    return { seg, wq };
  });
}
const _susun = new Map(), susunAyat = (s, a, tj) => { const k = s + ":" + a + (tj ? "t" : ""); let r = _susun.get(k); if (!r) { const g = kelompok(s, a); r = susunKata(tj ? tajwidAyat(s, a, g) : g.map(w => [[w, null]])); if (_susun.size > 1200) _susun.clear(); _susun.set(k, r); } return r; };
// v29.9 latar di belakang ayat yang sedang dibaca: satu bidang per baris, dari kata pertama sampai nomor ayatnya
function sorotHalaman(el) {
  const m = statusMurottal(), k = m.s && (m.main || m.muat) && !m.basmalah ? m.s + ":" + m.a : "";
  const rc = [...el.querySelectorAll(".qr-br.teks")].map(b => {
    const ks = k ? b.querySelectorAll(`.qr-k[data-sa="${k}"]`) : []; if (!ks.length) return [b];
    const akhir = ks[ks.length - 1], n = akhir.nextElementSibling, B = b.getBoundingClientRect(), u = n && !n.classList.contains("qr-k") ? n : akhir;
    return [b, Math.max(-5, u.getBoundingClientRect().left - B.left - 4), Math.max(-5, B.right - ks[0].getBoundingClientRect().right - 4)];
  });
  rc.forEach(([b, kiri, kanan]) => { b.classList.toggle("sorot", kiri != null); if (kiri != null) { b.style.setProperty("--sr-ki", kiri.toFixed(1) + "px"); b.style.setProperty("--sr-ka", kanan.toFixed(1) + "px"); } });
}
function Halaman15({ p, onAyat, aktif, penuh, onPenuh }) {
  const ref = useRef(null), jalankan = useRef(null), B = _data.baris[p], tengah = p <= 2, tj = !!baca().tajwid;
  useEffect(() => {
    const el = ref.current; if (!el) return; let batal = false, uk = "", idle = 0;
    const baris = () => el.querySelectorAll(".qr-br.teks");
    const ukurLebar = () => { kembalikanKasyidah(el); el.style.setProperty("--qr-fs", "20px"); el.classList.add("ukur"); const bs = [...baris()]; bs.forEach(b => { b.style.fontSize = ""; }); const w = bs.map(b => b.scrollWidth); el.classList.remove("ukur"); if (hurufSiap()) _lebar.set(p, w); return w; };
    let lebar = _lebar.get(p);
    const pas = paksa => {
      if (batal || !el.isConnected) return;
      const isi = el.firstElementChild, W = isi.clientWidth - 2, H = isi.clientHeight - 22; if (W <= 0 || H <= 0) return; // 22 = nomor halaman (di dalam blok, tepat di bawah baris terakhir)
      const k = W + "x" + H; if (k === uk && !paksa) return; uk = k;
      // v5.63: tata letak halaman yang pernah dihitung disimpan → saat digeser kembali / tampil lagi langsung jadi tanpa mengukur ulang
      const kc = p + "|" + k + "|" + (baca().ukuran || 28) + (baca().tajwid ? "|t" : ""), c = !paksa && _tata.get(kc); if (c) { terapkanTata(el, c); return; }
      if (!lebar) lebar = ukurLebar();
      const urut = [...lebar].sort((x, y) => x - y), maks = Math.max(1, urut[urut.length - 1] || 1), acuan = Math.max(urut[Math.floor((urut.length - 1) * .8)] || maks, maks * .86);
      const tinggi = H / (tengah ? 11 : B.length), f = Math.min(20 * W / acuan, tinggi / 1.9, 40);
      el.style.setProperty("--qr-fs", f.toFixed(2) + "px"); el.style.setProperty("--qr-lh", tinggi.toFixed(2) + "px");
      // v5.44 (seperti NU Online): SATU ukuran huruf untuk seluruh halaman — ukuran terbesar yang membuat baris terpanjang muat
      // (hanya satu baris terketat boleh dikecilkan sendiri ≤6%); semua baris rata kanan-kiri penuh, kecuali penutup surah & halaman 1–2.
      const bs = [...baris()], tutup = bs.map(b => tengah || b.classList.contains("tutup"));
      const sk = bs.map((b, i) => W / (lebar[i] * f / 20)), urutSk = sk.filter((x, i) => !tutup[i] || x < 1).sort((x, y) => x - y);
      const fMaksV = tinggi / 1.86, S = Math.min(urutSk.length > 1 ? Math.min(urutSk[1], urutSk[0] * 1.06) : (urutSk[0] || 1), 1), fh = f * S;
      el.style.setProperty("--qr-fs", fh.toFixed(2) + "px");
      // v6.12 seperti NU Online: jarak baris ±2,3× ukuran huruf (dulu seluruh tinggi layar dibagi 15 → renggang), blok di tengah
      if (!tengah) el.style.setProperty("--qr-lh", Math.min(tinggi, fh * 3.1).toFixed(2) + "px"); // v6.15: lebih renggang (keputusan pengguna)
      bs.forEach((b, i) => { b.classList.toggle("pendek", tutup[i]); // baris longgar boleh sedikit membesar (≤5%, tak terlihat beda) agar jarak antarkata tidak bolong
        const si = sk[i] < S ? sk[i] : tutup[i] ? S : Math.min(sk[i], S * 1.02, fMaksV / f); b.style.fontSize = Math.abs(si - S) > .002 ? (f * si).toFixed(2) + "px" : ""; });
      kembalikanKasyidah(el); ratakanSemua(el, bs.filter((b, i) => !tutup[i]));
      el.classList.add("siap");
      if (hurufSiap()) simpanTata(el, kc);
    };
    jalankan.current = () => { if (idle) { (window.cancelIdleCallback || clearTimeout)(idle); idle = 0; } if (!el.classList.contains("siap")) pas(); };
    // halaman yang sedang dibaca digambar langsung; halaman tetangga disiapkan saat HP luang (tidak mengganggu geseran)
    if (aktif || _tata.size === 0) pas(); else idle = (window.requestIdleCallback || ((f) => setTimeout(f, 30)))(() => { idle = 0; pas(); }, { timeout: 450 });
    if (!hurufSiap() && document.fonts && document.fonts.load) document.fonts.load('20px "LPMQ"').catch(() => { }).then(() => { if (batal) return; lebar = null; _lebar.delete(p); requestAnimationFrame(() => pas(true)); });
    const ro = window.ResizeObserver ? new ResizeObserver(() => pas()) : null; ro && ro.observe(el);
    return () => { batal = true; if (idle) (window.cancelIdleCallback || clearTimeout)(idle); ro && ro.disconnect(); };
  }, [p, tj]);
  useEffect(() => { if (aktif && jalankan.current) jalankan.current(); }, [aktif]);
  useEffect(() => {
    const el = ref.current; if (!el || !aktif) return; const f = () => { if (el.isConnected) sorotHalaman(el); }; let r = requestAnimationFrame(f);
    const ubah = () => { cancelAnimationFrame(r); r = requestAnimationFrame(f); }; addEventListener("mq-murottal", f);
    const ro = window.ResizeObserver ? new ResizeObserver(ubah) : null; ro && ro.observe(el); document.fonts && document.fonts.ready && document.fonts.ready.then(ubah);
    return () => { cancelAnimationFrame(r); removeEventListener("mq-murottal", f); ro && ro.disconnect(); };
  }, [aktif, p, tj]);
  return html`<div class=${"qr-hal-isi qr-15" + (tengah ? " tengah" : "")} dir="rtl" ref=${ref}>
    <div class="qr-15-isi">${B.map((l, i) => l[0] === "s" ? html`<div class="qr-br kepala" key=${i}><${Kepala} s=${l[1]} /></div>`
      : l[0] === "b" ? html`<div class="qr-br basmalah" key=${i}>${BASMALAH}</div>`
      : html`<div class=${"qr-br teks" + (tutupSurah(B, i) ? " tutup" : "")} key=${i}>${l.map(([s, a, g0, g1]) => { const g = susunAyat(s, a, tj), on = () => onAyat([s, a]);
          return [g.slice(g0, g1).map((w, j) => html`<span class="qr-k" data-sa=${s + ":" + a} key=${s + ":" + a + ":" + (g0 + j) + (tj ? "t" : "")} onClick=${on}>${warnaKata(w.seg)}${w.wq ? html`<span class="qr-wq">${w.wq}</span>` : null}</span>`), g1 >= g.length ? html`<${AkhirAyat} n=${a} />` : null]; })}</div>`)}
    <p class="qr-nohal15">${p}${aktif ? html`<button type="button" class="qr-penuh" aria-label=${penuh ? "Keluar dari layar penuh" : "Layar penuh"} onClick=${onPenuh}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d=${penuh ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg></button>` : null}</p></div></div>`;
}
function IsiHalaman({ p, onAyat }) {
  const l = _data.hal[p], blok = [];
  let isi = [], akhir = null;
  // blok yang berakhir di ayat terakhir surah: baris terakhirnya rata tengah; selain itu rata kanan-kiri penuh
  const tutup = () => { if (isi.length) blok.push(html`<p class=${"qr-mushaf" + (akhir && akhir[1] === SURAH[akhir[0] - 1][3] ? " tutup-surah" : "")}>${isi}</p>`); isi = []; };
  l.forEach(([s, a]) => {
    if (a === 1) {
      tutup();
      blok.push(html`<${Kepala} s=${s} />`);
      if (s !== 1 && s !== 9) blok.push(html`<p class="qr-basmalah">${BASMALAH}</p>`);
    }
    isi.push(html`<span class="qr-ay" data-sa=${s + ":" + a} onClick=${() => onAyat([s, a])}>${_data.a[s - 1][a - 1]} </span>`, html`<${AkhirAyat} n=${a} /> `); akhir = [s, a];
  });
  tutup();
  return html`${blok}<p class="qr-nohal"><span>${angkaArab(p)}</span></p>`;
}
// v6.12: saat murottal berjalan, halaman mushaf ikut berpindah ke ayat yang sedang dibaca
function IkutiMurottal({ hal, keHal }) {
  const m = useMurottal();
  useEffect(() => { if (!m.s || !(m.main || m.muat)) return; const h = halDari(m.s, m.a); if (h !== hal) keHal(h); }, [m.s, m.a]);
  return null;
}
export function QuranHalaman({ s = 1, a = 1, p: pAwal }) {
  useApp(); useSegar(); useTemaQuran(); pasangHuruf(); setUkuran();
  const { siap, err } = useQuran(false);
  const [p, setP] = useState(pAwal || 0), [penuh, setPenuh] = useState(false), [pergi, setPergi] = useState(false), [uk, setUk] = useState(false), [aksi, setAksi] = useState(null), rel = useRef(null), awal = useRef(true);
  const hal = p || (siap ? halDari(s, a) : 1);
  useEffect(() => { document.documentElement.classList.add("qr-kunci"); return () => document.documentElement.classList.remove("qr-kunci"); }, []);
  // gulir mendatar RTL: halaman 1 paling kanan, geser ke kiri = halaman berikutnya
  useEffect(() => { if (!siap || !rel.current) return; const el = rel.current, w = el.clientWidth; el.scrollLeft = -(hal - 1) * w; awal.current = false; }, [siap]);
  useEffect(() => { if (!siap) return; const x = _data.hal[hal][0]; if (x) catatBaca(...(hal === halDari(s, a) ? [s, a] : x)); }, [hal, siap]);
  const tGeser = useRef(0);
  const onScroll = e => { const el = e.currentTarget; clearTimeout(tGeser.current); tGeser.current = setTimeout(() => { const n = Math.round(Math.abs(el.scrollLeft) / el.clientWidth) + 1; if (n !== hal && n >= 1 && n <= 604) setP(n); }, 70); };
  const keHal = n => { const el = rel.current; setP(n); if (el) el.scrollTo({ left: -(n - 1) * el.clientWidth, behavior: "instant" }); };
  const x0 = siap ? _data.hal[hal][0] : [s, a];
  // pindah halaman saat murottal diam & ayatnya tidak di halaman ini → bar mengikuti halaman yang dibuka
  useEffect(() => { const m = statusMurottal(); if (siap && m.s && !m.main && !m.muat && halDari(m.s, m.a) !== hal) berhenti(); }, [hal, siap]);
  // v29.10 layar penuh: kepala layar dan pemutar disembunyikan, halaman mengisi seluruh layar
  useEffect(() => { if (!penuh) return; const f = e => e.key === "Escape" && setPenuh(false); addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [penuh]);
  return html`<div class=${"qr qr-baca qr-mode-hal" + (penuh ? " penuh" : "")}>
    <header class="qr-top qr-top-b"><button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>
      <button type="button" class="qr-pos" onClick=${() => setPergi(true)}><small>Halaman ${hal}, Juz ${juzDari(...x0)}</small><b>${nama(x0[0])}</b><${Icon} n="down" s=${16} /></button>
      <button type="button" class="qr-ib qr-aA" aria-label="Ukuran huruf" onClick=${() => setUk(true)}>aA</button>
      ${baca().tajwid ? html`<button type="button" class="qr-ib qr-info" aria-label="Panduan warna tajwid" onClick=${() => nav.go("quranTajwid")}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="M12 10.5v6.5" stroke="var(--qr-top-bg,#000)" stroke-width="2.4" stroke-linecap="round" /><circle cx="12" cy="7.3" r="1.5" fill="var(--qr-top-bg,#000)" /></svg></button>` : null}
      <button type="button" class="qr-ib" aria-label="Tampilan per ayat" onClick=${() => nav.replace("quranAyat", { s: x0[0], a: x0[1] })}><${Icon} n="list" s=${22} /></button>
      <button type="button" class="qr-ib" aria-label="Ganti terang/gelap" onClick=${gantiTema}><${Icon} n="moon" s=${21} /></button>
      <button type="button" class="qr-ib" aria-label="Pengaturan" onClick=${() => nav.go("quranAtur")}><${Icon} n="settings" s=${21} /></button></header>
    ${err ? html`<p class="qr-kosong">${err}</p>` : !siap ? html`<div class="qr-tunggu"><${Kerangka} n=${4} jenis="teks" /></div>` : html`
      <div class="qr-pager" dir="rtl" ref=${rel} onScroll=${onScroll}>
        ${Array.from({ length: 604 }, (_, i) => i + 1).map(n => html`<section class="qr-hal" key=${n} aria-label=${"Halaman " + n}>${Math.abs(n - hal) <= 2 ? html`<${Halaman} key=${modeHal()} p=${n} aktif=${n === hal} onAyat=${setAksi} penuh=${penuh} onPenuh=${() => setPenuh(x => !x)} />` : null}</section>`)}
      </div>`}
    ${siap ? html`<${IkutiMurottal} hal=${hal} keHal=${keHal} /><${BarMurottal} mulai=${hal === halDari(s, a) ? [s, a] : x0} />` : null}
    <${PergiKe} open=${pergi} onClose=${() => setPergi(false)} onPergi=${(s2, a2, h2) => keHal(h2 || halDari(s2, a2))} />
    <${UkuranHuruf} perHal=${true} open=${uk} onClose=${() => setUk(false)} />
    <${AksiAyat} x=${aksi} onClose=${() => setAksi(null)} terjemahkan=${true} />
  </div>`;
}

// ---------- baca per ayat (+ terjemah) ----------
// v6.12: ikuti murottal — gulir ke ayat yang sedang dibaca; lanjut ke surah berikutnya → buka surah itu
function IkutiAyat({ s }) {
  const m = useMurottal();
  useEffect(() => { if (!m.s || !(m.main || m.muat)) return; if (m.s !== s) { nav.replace("quranAyat", { s: m.s, a: m.a }); return; }
    const el = document.getElementById(`qa-${m.s}-${m.a}`); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, [m.s, m.a]);
  return null;
}
export function QuranAyat({ s = 1, a = 1 }) {
  useApp(); useSegar(); useTemaQuran(); pasangHuruf(); setUkuran();
  const { siap, err } = useQuran(true);
  const [aksi, setAksi] = useState(null), [pergi, setPergi] = useState(false), [uk, setUk] = useState(false), [cur, setCur] = useState(a);
  useEffect(() => { if (!siap) return; const el = document.getElementById(`qa-${s}-${a}`); if (el && a > 1) el.scrollIntoView({ block: "start" }); catatBaca(s, a); }, [siap, s, a]);
  // catat ayat yang sedang dibaca saat menggulir
  useEffect(() => {
    if (!siap || !("IntersectionObserver" in window)) return;
    const o = new IntersectionObserver(es => { const v = es.filter(e => e.isIntersecting).map(e => Number(e.target.dataset.a)).sort((x, y) => x - y)[0]; if (v) { setCur(v); catatBaca(s, v); } }, { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll(".qr-ayat").forEach(el => o.observe(el)); return () => o.disconnect();
  }, [siap, s]);
  const [n, ar, arti, jml, jenis] = SURAH[s - 1];
  useEffect(() => { const m = statusMurottal(); if (m.s && !m.main && !m.muat && m.s !== s) berhenti(); }, [s]);
  return html`<div class="qr qr-baca qr-mode-ayat">
    <header class="qr-top qr-top-b"><button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>
      <button type="button" class="qr-pos" onClick=${() => setPergi(true)}><small>${siap ? `Halaman ${halDari(s, cur)}, ` : ""}Juz ${juzDari(s, cur)}</small><b>${n}</b><${Icon} n="down" s=${16} /></button>
      <button type="button" class="qr-ib qr-aA" aria-label="Ukuran huruf" onClick=${() => setUk(true)}>aA</button>
      ${baca().tajwid ? html`<button type="button" class="qr-ib qr-info" aria-label="Panduan warna tajwid" onClick=${() => nav.go("quranTajwid")}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="M12 10.5v6.5" stroke="var(--qr-top-bg,#000)" stroke-width="2.4" stroke-linecap="round" /><circle cx="12" cy="7.3" r="1.5" fill="var(--qr-top-bg,#000)" /></svg></button>` : null}
      <button type="button" class="qr-ib" aria-label="Tampilan per halaman" onClick=${() => nav.replace("quranHalaman", { s, a: cur })}><${Icon} n="bookopen" s=${22} /></button>
      <button type="button" class="qr-ib" aria-label="Ganti terang/gelap" onClick=${gantiTema}><${Icon} n="moon" s=${21} /></button>
      <button type="button" class="qr-ib" aria-label="Pengaturan" onClick=${() => nav.go("quranAtur")}><${Icon} n="settings" s=${21} /></button></header>
    ${err ? html`<p class="qr-kosong">${err}</p>` : !siap ? html`<div style="padding:16px"><${Kerangka} n=${4} jenis="teks" /></div>` : html`<div class="qr-ayatlist">
      <${Kepala} s=${s} />
      <p class="qr-arti">${n} · ${arti}</p>
      ${s !== 1 && s !== 9 ? html`<p class="qr-basmalah">${BASMALAH}</p>` : null}
      ${_data.a[s - 1].map((t, i) => html`<article class=${"qr-ayat" + (adaSimpan(s, i + 1) ? " disimpan" : "")} id=${`qa-${s}-${i + 1}`} data-a=${i + 1} key=${i}>
        <div class="qr-ayat-h"><${Nomor} n=${i + 1} /><span class="qr-ayat-ib">
          <button type="button" class="qr-ib" aria-label=${"Putar ayat " + (i + 1)} onClick=${() => { bukaBar(); putar(s, i + 1); }}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></svg></button>
          <button type="button" class="qr-ib" aria-label="Simpan ayat" onClick=${() => togSimpan(s, i + 1)}><${Icon} n="bookmark2" s=${19} /></button>
          <button type="button" class="qr-ib" aria-label="Lainnya" onClick=${() => setAksi([s, i + 1])}><${Icon} n="dots" s=${19} /></button></span></div>
        <p class="qr-ar" dir="rtl"><${ArabAyat} s=${s} a=${i + 1} t=${t} /> <${AkhirAyat} n=${i + 1} /></p>
        ${baca().terjemah !== false ? html`<p class="qr-tr"><b>${i + 1}.</b> <${TrTeks} s=${s} a=${i + 1} /></p><${CatatanKaki} s=${s} a=${i + 1} />` : null}</article>`)}
      <div class="qr-nav">${s > 1 ? html`<button type="button" class="qr-b2" onClick=${() => nav.replace("quranAyat", { s: s - 1, a: 1 })}>‹ ${nama(s - 1)}</button>` : html`<span></span>`}
        ${s < 114 ? html`<button type="button" class="qr-b1" onClick=${() => nav.replace("quranAyat", { s: s + 1, a: 1 })}>${nama(s + 1)} ›</button>` : null}</div></div>`}
    ${siap ? html`<${IkutiAyat} s=${s} /><${BarMurottal} mulai=${[s, cur]} />` : null}
    <${PergiKe} open=${pergi} onClose=${() => setPergi(false)} onPergi=${(s2, a2) => nav.replace("quranAyat", { s: s2, a: a2 })} />
    <${UkuranHuruf} open=${uk} onClose=${() => setUk(false)} />
    <${AksiAyat} x=${aksi} onClose=${() => setAksi(null)} />
  </div>`;
}

// ---------- ayat tersimpan ----------
export function QuranSimpan() {
  useApp(); useSegar(); useTemaQuran(); pasangHuruf();
  const { siap } = useQuran(true), l = tersimpan();
  return html`<div class="qr">
    <header class="qr-top"><button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Ayat Tersimpan</b></header>
    ${!l.length ? html`<div class="qr-empty"><span class="qr-empty-ic"><${Icon} n="bookmark2" s=${54} /></span><b>Belum Ada Ayat yang Anda Simpan</b><p>Saat sedang membaca Al-Qur'an, simpan ayat agar mudah menemukannya kembali.</p></div>`
      : html`<div class="qr-list">${l.map(x => html`<div class="qr-simpan">
        <button type="button" class="qr-simpan-b" onClick=${() => nav.go("quranAyat", { s: x.s, a: x.a })}><b>${label(x)}</b>${siap ? html`<span class="qr-ar" dir="rtl">${_data.a[x.s - 1][x.a - 1]}</span><small>${_terj[x.s - 1][x.a - 1]}</small>` : null}</button>
        <button type="button" class="qr-ib" aria-label="Hapus" onClick=${() => togSimpan(x.s, x.a)}><${Icon} n="trash" s=${19} /></button></div>`)}</div>`}
  </div>`;
}

// ---------- cari ayat / terjemah ----------
const tanpaHarakat = t => t.replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
export function QuranCari({ jenis = "terjemah" }) {
  useApp(); useTemaQuran(); pasangHuruf();
  const { siap, err } = useQuran(true), [q, setQ] = useState(""), [qq, setQq] = useState("");
  useEffect(() => { const t = setTimeout(() => setQq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const hasil = useMemo(() => {
    if (!siap || qq.length < 2) return [];
    const out = [], k = jenis === "ayat" ? tanpaHarakat(qq) : qq.toLowerCase();
    for (let s = 0; s < 114 && out.length < 60; s++) for (let a = 0; a < _data.a[s].length && out.length < 60; a++) {
      const t = jenis === "ayat" ? tanpaHarakat(_data.a[s][a]) : _terj[s][a].toLowerCase(); if (t.includes(k)) out.push([s + 1, a + 1]);
    }
    return out;
  }, [siap, qq, jenis]);
  return html`<div class="qr">
    <header class="qr-top"><button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>${jenis === "ayat" ? "Cari Ayat" : "Cari Terjemah"}</b></header>
    <label class="qr-q"><${Icon} n="search" s=${18} /><input type="search" autofocus dir=${jenis === "ayat" ? "rtl" : "ltr"} placeholder=${jenis === "ayat" ? "ketik teks Arab…" : "mis. sabar, sholat, orang tua"} value=${q} onInput=${e => setQ(e.target.value)} /></label>
    ${err ? html`<p class="qr-kosong">${err}</p>` : null}
    <div class="qr-list">${hasil.map(([s, a]) => html`<button type="button" class="qr-simpan-b qr-hasil" onClick=${() => nav.go("quranAyat", { s, a })}><b>QS. ${nama(s)}: ${a}</b><span class="qr-ar" dir="rtl">${_data.a[s - 1][a - 1]}</span><small>${_terj[s - 1][a - 1]}</small></button>`)}
      ${qq.length >= 2 && siap && !hasil.length ? html`<p class="qr-kosong">Tidak ditemukan.</p>` : null}${hasil.length >= 60 ? html`<p class="qr-kosong">Menampilkan 60 hasil pertama. Perjelas kata kunci.</p>` : null}</div>
  </div>`;
}

// ---------- v8.9 Terjemah & Tafsir (seperti NU Online) ----------
// Sumber: Tafsir Kemenag RI — Tafsir Tahlili (lengkap) & Tafsir Wajiz (ringkas), data quran.kemenag.go.id lewat paket npm
// "quran-kemenag" (tools/quran/tafsir.py → aset_tafsir/<surah>.json = [[wajiz, tahlili], ...]). Dimuat per surah saat dibuka,
// tersimpan di HP lewat service worker (?v=). Teks tidak diubah.
const _tf = new Map(), _tfJ = new Map();
export function muatTafsir(s) {
  if (_tf.has(s)) return Promise.resolve(_tf.get(s));
  if (!_tfJ.has(s)) _tfJ.set(s, fetch(`tafsir/${s}.json?v=${__ASETV__}`).then(r => { if (!r.ok) throw 0; return r.json(); })
    .then(d => { _tf.set(s, d); _tfJ.delete(s); return d; }).catch(() => { _tfJ.delete(s); throw new Error("Tafsir belum bisa dimuat. Periksa internet lalu coba lagi (setelah sekali dibuka, bisa dibaca tanpa internet)."); }));
  return _tfJ.get(s);
}
const TAB_TF = [["terjemah", "Terjemah"], ["tahlili", "Tafsir Tahlili"], ["wajiz", "Tafsir Wajiz"]];
const SUMBER_TF = "Sumber: Kemenag RI (LPMQ)";
const tfUk = () => baca().ukTf || 15;
const teksTf = (s, a, tab) => tab === "terjemah" ? (_terj ? _terj[s - 1][a - 1] : "") : ((_tf.get(s) || [])[a - 1] || [])[tab === "wajiz" ? 0 : 1] || "";
// paragraf & daftar bernomor ("1. …") dirapikan seperti di NU Online.
// v8.14: kutipan ayat/hadis berhuruf Arab di Tafsir Tahlili (data resmi LPMQ) tampil sebagai baris Arab RTL; huruf Arab di
// tengah kalimat latin tampil dengan huruf Arab juga. Teks tidak diubah.
const AR_RUN = /([\u0600-\u06FF\u0750-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF](?:[\u0600-\u06FF\u0750-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s.,:!؟،؛()«»"]*[\u0600-\u06FF\u0750-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF])?)/g;
const hitAr = p => (p.match(/[\u0600-\u06FF\u0750-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length;
const hitLat = p => (p.match(/[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/g) || []).length;
const Campur = ({ p }) => html`${p.split(AR_RUN).map((x, i) => i % 2 ? html`<span class="tf-arin" dir="rtl" key=${i}>${x}</span>` : x)}`;
function TeksTafsir({ t }) {
  const blok = String(t || "").split(/\n+/).map(x => x.trim()).filter(Boolean);
  return html`${blok.map((p, i) => {
    const ar = hitAr(p);
    if (ar && ar > hitLat(p)) return html`<p class="tf-kutip" dir="rtl" key=${i}>${p}</p>`;
    const m = p.match(/^(\d{1,2})\.\s+(.*)$/s);
    return m ? html`<p class="tf-li" key=${i}><b>${m[1]}.</b><span>${ar ? html`<${Campur} p=${m[2]} />` : m[2]}</span></p>` : html`<p key=${i}>${ar ? html`<${Campur} p=${p} />` : p}</p>`;
  })}`;
}
// pencarian tanpa memperhatikan tanda baca transliterasi (ā, ḥ, ṣ …): "fatihah" menemukan "Fātiḥah"
const dasar = x => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const _dasar = new Map();
const teksCari = (s, a, tab) => { const k = tab + s; let d = _dasar.get(k); if (!d) { d = []; _dasar.set(k, d); } const i = a - 1; if (d[i] == null) d[i] = dasar(teksTf(s, a, tab)); return d[i]; };
function TabTf({ tab, setTab }) {
  return html`<div class="tf-tab" role="tablist">${TAB_TF.map(([k, l]) => html`<button type="button" role="tab" aria-selected=${tab === k} class=${tab === k ? "on" : ""} onClick=${() => { setTab(k); tulis({ tfTab: k }); }}>${l}</button>`)}</div>`;
}
const IlusTafsir = () => html`<svg class="tf-ilus" viewBox="0 0 24 24" width="120" height="120" aria-hidden="true"><path d="M1.8 7.8c0-.7.5-1 1.1-.9L12 8.4l9.1-1.5c.6-.1 1.1.2 1.1.9v10.4L12 19.8 1.8 18.2z" fill="#3E9C8A" /><path d="M3 6.2C6 5.5 9.6 6.1 11.6 7.8v10.4C9.6 16.8 6 16.4 3 16.9zM21 6.2c-3-.7-6.6-.1-8.6 1.6v10.4c2-1.4 5.6-1.8 8.6-1.3z" fill="#DCEBF7" /><circle cx="13.4" cy="11.4" r="4.1" fill="#F4F9FD" opacity=".85" /><circle cx="13.4" cy="11.4" r="4.1" fill="none" stroke="#36424C" stroke-width="1.2" /><path d="M16.4 14.5l3.6 3.6" stroke="#36424C" stroke-width="1.9" stroke-linecap="round" /></svg>`;
// potongan teks di sekitar kata yang dicari + sorotan
function Cuplik({ t, k }) {
  let n = "", pos = []; for (let j = 0; j < t.length; j++) for (const x of dasar(t[j])) { n += x; pos.push(j); }
  const at = n.indexOf(k); if (at < 0) return html`${t.slice(0, 160)}…`;
  const i = pos[at], e = pos[at + k.length - 1] + 1;
  const a = Math.max(0, i - 70), b = Math.min(t.length, e + 110);
  return html`${a ? "…" : ""}${t.slice(a, i)}<mark>${t.slice(i, e)}</mark>${t.slice(e, b)}${b < t.length ? "…" : ""}`;
}
export function TafsirCari({ tab: tab0 }) {
  useApp(); useSegar(); useTemaQuran(); pasangHuruf();
  const { siap } = useQuran(true), [tab, setTab] = useState(tab0 || baca().tfTab || "terjemah"), [q, setQ] = useState(""), [qq, setQq] = useState(""), [muat, setMuat] = useState(0), [err, setErr] = useState("");
  useEffect(() => { const t = setTimeout(() => setQq(dasar(q.trim())), 300); return () => clearTimeout(t); }, [q]);
  // tafsir semua surah dimuat bertahap saat mencari di tab tafsir (sekali saja; berikutnya dari HP)
  useEffect(() => {
    if (tab === "terjemah" || qq.length < 3) return; let hidup = true;
    (async () => { for (let s = 1; s <= 114 && hidup; s += 6) { try { await Promise.all([0, 1, 2, 3, 4, 5].map(i => s + i <= 114 ? muatTafsir(s + i) : 0)); } catch (e) { if (hidup) setErr(e.message); return; } if (hidup) setMuat(_tf.size); } })();
    return () => { hidup = false; };
  }, [tab, qq.length >= 3]);
  const hasil = useMemo(() => {
    if (qq.length < 3 || (tab === "terjemah" && !siap)) return [];
    const out = [];
    for (let s = 1; s <= 114 && out.length < 80; s++) {
      if (tab !== "terjemah" && !_tf.has(s)) continue;
      for (let a = 1; a <= SURAH[s - 1][3] && out.length < 80; a++) if (teksCari(s, a, tab).includes(qq)) out.push([s, a]);
    }
    return out;
  }, [qq, tab, siap, muat]);
  const akhir = baca().tfAkhir || baca().akhir || { s: 1, a: 1 };
  return html`<div class="qr tf">
    <header class="qr-top"><button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>
      <label class="tf-q"><${Icon} n="search" s=${18} /><input type="search" placeholder="Tulis kata pencarian" value=${q} onInput=${e => setQ(e.target.value)} aria-label="Cari kata dalam terjemah dan tafsir" /></label>
      <button type="button" class="qr-ib" aria-label="Ganti terang/gelap" onClick=${gantiTema}><${Icon} n="moon" s=${21} /></button></header>
    <${TabTf} tab=${tab} setTab=${setTab} />
    ${qq.length < 3 ? html`<div class="tf-kosong"><${IlusTafsir} /><b>Cari Kata dalam Terjemah/Tafsir Al-Qur'an</b>
        <p>Tulis kata kunci pencarian pada kolom di atas untuk mencarinya dalam terjemah, tafsir tahlili, dan tafsir wajiz.</p><span>atau</span>
        <button type="button" class="tf-lihat" onClick=${() => nav.go("tafsirAyat", { s: akhir.s, a: akhir.a, tab })}>Lihat Terjemah & Tafsir per Ayat</button>
        <small class="tf-sumber-k">${SUMBER_TF} (Tafsir Tahlili & Tafsir Wajiz)</small></div>`
    : html`<div class="tf-hasil">
        ${err ? html`<p class="qr-kosong">${err}</p>` : null}
        ${tab !== "terjemah" && muat < 114 && !err ? html`<p class="tf-muat">Menyiapkan tafsir ${muat} dari 114 surah…</p>` : null}
        ${hasil.map(([s, a]) => html`<button type="button" class="tf-h" key=${s + ":" + a} onClick=${() => nav.go("tafsirAyat", { s, a, tab })}><b>QS. ${nama(s)}: Ayat ${a}</b><span><${Cuplik} t=${teksTf(s, a, tab)} k=${qq} /></span></button>`)}
        ${!hasil.length && (tab === "terjemah" ? siap : muat >= 114) ? html`<p class="qr-kosong">Tidak ditemukan.</p>` : null}
        ${hasil.length >= 80 ? html`<p class="qr-kosong">Menampilkan 80 hasil pertama. Perjelas kata kunci.</p>` : null}</div>`}
  </div>`;
}
function UkuranTafsir({ open, onClose }) {
  useSegar(); if (!open) return null;
  const u = baca().ukuran || 28, t = tfUk();
  const set = o => { tulis(o); if (o.ukuran) setUkuran(); window.dispatchEvent(new Event("mq-quran")); };
  const Geser = ({ jdl, min, max, v, k, contoh, ar }) => html`<div class="qr-ukb"><h5>${jdl}</h5>
    <div class="qr-uk-r"><button type="button" class="qr-ib" aria-label="Perkecil" onClick=${() => set({ [k]: Math.max(min, v - (ar ? 2 : 1)) })}>−</button><input type="range" min=${min} max=${max} step=${ar ? 2 : 1} value=${v} onInput=${e => set({ [k]: Number(e.target.value) })} aria-label=${jdl} /><button type="button" class="qr-ib" aria-label="Perbesar" onClick=${() => set({ [k]: Math.min(max, v + (ar ? 2 : 1)) })}>+</button></div>
    <p class=${ar ? "qr-uk-a" : "tf-uk-c"} style=${`font-size:${v}px`}>${contoh}</p></div>`;
  return html`<${Sheet} open=${true} title="Ukuran huruf" onClose=${onClose}><div class="qr-uk">
    <${Geser} jdl="Ukuran Teks Arab" min=${18} max=${44} v=${u} k="ukuran" contoh=${BASMALAH} ar=${1} />
    <${Geser} jdl="Ukuran Terjemah & Tafsir" min=${13} max=${22} v=${t} k="ukTf" contoh="Dengan nama Allah Yang Maha Pengasih, Maha Penyayang." /></div></${Sheet}>`;
}
export function TafsirAyat({ s = 1, a = 1, tab: tab0 }) {
  useApp(); useSegar(); useTemaQuran(); pasangHuruf(); setUkuran();
  s = Number(s) || 1; a = Math.min(Math.max(Number(a) || 1, 1), SURAH[s - 1][3]);
  const { siap, err } = useQuran(true), [tab, setTab] = useState(tab0 || baca().tfTab || "terjemah"), [, setV] = useState(0), [eT, setET] = useState(""), [pergi, setPergi] = useState(false), [uk, setUk] = useState(false);
  useEffect(() => { let h = true; setET(""); muatTafsir(s).then(() => h && setV(v => v + 1)).catch(e => h && setET(e.message)); tulis({ tfAkhir: { s, a } }); return () => { h = false; }; }, [s, a]);
  useEffect(() => { const el = document.querySelector(".tf-isi"); if (el) el.scrollTop = 0; window.scrollTo(0, 0); }, [s, a]);
  const sebelum = a > 1 ? [s, a - 1] : s > 1 ? [s - 1, SURAH[s - 2][3]] : null, sesudah = a < SURAH[s - 1][3] ? [s, a + 1] : s < 114 ? [s + 1, 1] : null;
  const ke = x => x && nav.replace("tafsirAyat", { s: x[0], a: x[1], tab });
  const teks = teksTf(s, a, tab), adaTf = _tf.has(s);
  return html`<div class="qr tf tf-ayat" style=${`--tf-uk:${tfUk()}px`}>
    <header class="qr-top"><button type="button" class="qr-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button><b>Tafsir</b>
      <button type="button" class="qr-ib" aria-label="Pergi ke surah dan ayat" onClick=${() => setPergi(true)}><${Icon} n="list" s=${22} /></button>
      <button type="button" class="qr-ib qr-aA" aria-label="Ukuran huruf" onClick=${() => setUk(true)}>aA</button>
      <button type="button" class="qr-ib" aria-label="Ganti terang/gelap" onClick=${gantiTema}><${Icon} n="moon" s=${21} /></button></header>
    <div class="tf-nav"><button type="button" class="qr-ib" aria-label="Ayat berikutnya" disabled=${!sesudah} onClick=${() => ke(sesudah)}><${Icon} n="left" s=${22} /></button>
      <b>QS. ${nama(s)}: Ayat ${a} (Juz ${juzDari(s, a)})</b>
      <button type="button" class="qr-ib" aria-label="Ayat sebelumnya" disabled=${!sebelum} onClick=${() => ke(sebelum)}><${Icon} n="right" s=${22} /></button></div>
    ${err ? html`<p class="qr-kosong">${err}</p>` : !siap ? html`<div style="padding:16px"><${Kerangka} n=${2} jenis="teks" /></div>`
      : html`<p class="qr-ar tf-ar" dir="rtl"><${ArabAyat} s=${s} a=${a} t=${_data.a[s - 1][a - 1]} /> <${AkhirAyat} n=${a} /></p>`}
    <${TabTf} tab=${tab} setTab=${setTab} />
    <div class="tf-isi">
      ${tab !== "terjemah" && eT ? html`<p class="qr-kosong">${eT}</p>` : tab !== "terjemah" && !adaTf ? html`<${Kerangka} n=${4} jenis="teks" />`
        : html`<small class="tf-sumber">${SUMBER_TF}${tab === "tahlili" ? " · Tafsir Tahlili" : tab === "wajiz" ? " · Tafsir Wajiz" : " · Terjemah Kemenag Edisi Penyempurnaan 2019"}</small>
          <div lang="id" class=${"tf-teks" + (tab === "terjemah" ? " tf-tr" : "")}>${tab === "terjemah" ? html`<p><${TrTeks} s=${s} a=${a} /></p><${CatatanKaki} s=${s} a=${a} />` : html`<${TeksTafsir} t=${teks} />`}</div>`}
      <div class="tf-bawah">${sesudah ? html`<button type="button" class="qr-b1" onClick=${() => ke(sesudah)}>‹ ${sesudah[0] !== s ? nama(sesudah[0]) + " " : "Ayat "}${sesudah[1]}</button>` : html`<span></span>`}
        ${sebelum ? html`<button type="button" class="qr-b2" onClick=${() => ke(sebelum)}>${sebelum[0] !== s ? nama(sebelum[0]) + " " : "Ayat "}${sebelum[1]} ›</button>` : null}</div>
      <button type="button" class="tf-baca" onClick=${() => nav.go("quranAyat", { s, a })}><${Icon} n="bookopen" s=${18} />Baca surah ${nama(s)}</button></div>
    <${PergiKe} open=${pergi} onClose=${() => setPergi(false)} onPergi=${(s2, a2) => nav.replace("tafsirAyat", { s: s2, a: a2, tab })} />
    <${UkuranTafsir} open=${uk} onClose=${() => setUk(false)} />
  </div>`;
}

// v6.88 dipakai permainan Tebak Hukum Bacaan (tajwid_app.js)
export { muatArab as siapkanArab, kelompok as kelompokAyat, putarContoh };
