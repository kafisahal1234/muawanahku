// v8.45 Maktabah (المكتبة) — perpustakaan kitab pondok (permintaan pengguna 21 Des 2026, contoh tampilan: Mujadid Turats).
// Isi TIDAK diambil dari aplikasi lain: teks dari cetakan lama bebas hak cipta / data yang sudah ada di aplikasi, terjemah &
// penjelasan disusun tim pondok. Tersinkron dengan menu Fiqih (Safinah, masalah, kitab asli), Tajwid (Jazariyah, pelajaran),
// Dzikir & Doa (Arba'in), dan Al-Qur'an/Tafsir.
// Layar: maktabah (Beranda · Katalog · Pengarang), maktabahKitab {k} (info kitab), maktabahBaca {k, n, cari} (pembaca kitab).
// Disimpan di HP: mq:mk-atur2 (pengaturan baca), mq:mk-akhir (riwayat), mq:mk-simpan, mq:mk-tanda:<k>, mq:mk-stabilo:<k>.
import { useState, useEffect, useRef, useMemo } from "preact/hooks";
import { html, nav, useApp, Icon, Sheet, Seg, Kerangka } from "./ui.js";
import { toast } from "./store.js";
import { normal } from "./buku_pdf.js";
import { pasangHuruf } from "./quran.js";
import { muatDzikir } from "./dzikir.js";
import { muatKitab, kitabSiap } from "./kitab_baca.js";
import { bukaKitab } from "./fiqih.js";
import { FAN, fanById, PENGARANG, KITAB, kitabById, STATUS } from "./maktabah_data.js";
import { KataAr, LapisPena, BilahAlat, LembarLapor, pecahKata, jumlahKata, sisaKurung, WARNA_STB, TEBAL } from "./maktabah_coret.js"; // v8.50
import { paragraf } from "./paragraf.js"; // v8.51
import { bolehKelolaBuku } from "./buku_pdf.js";
import { useTemaKitab, TombolTema, PilihTema, temaKitab, setTemaKitab } from "./tema_kitab.js"; // v8.55

const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const tamu = () => !nav.user || nav.user.kind === "tamu";
const angkaArab = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
export const hapusHarakat = t => (t || "").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "");
const normAr = t => hapusHarakat(t).replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ـ/g, "");
const bisaDibaca = m => m && (m.src === "paket" || m.src === "arbain");

// ---------- pengaturan baca ----------
const ATUR0 = { uk: 100, harakat: 1, huruf: "naskh", malam: 0, terj: 0 };
const HURUF = [["naskh", "Naskh", '"Noto Naskh Arabic","Geeza Pro","LPMQ",serif'], ["lpmq", "Kemenag", '"LPMQ","Amiri",serif'], ["amiri", "Amiri", '"Amiri","LPMQ",serif']];
const bacaAtur = () => { const a = { ...ATUR0, ...LS.baca("mq:mk-atur2", {}) };
  if (a.malam) { if (!temaKitab()) setTemaKitab("gelap"); a.malam = 0; LS.tulis("mq:mk-atur2", a); } return a; };
function pasangHurufMk() {
  pasangHuruf();
  if (document.getElementById("mq-mk-huruf")) return;
  const l = document.createElement("link"); l.id = "mq-mk-huruf"; l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;700&display=swap";
  document.head.appendChild(l);
}

// ---------- riwayat & simpanan ----------
const riwayat = () => LS.baca("mq:mk-akhir", []);
function catatAkhir(k, n, judul) { const l = riwayat().filter(x => x.k !== k); l.unshift({ k, n, j: judul, t: Date.now() }); LS.tulis("mq:mk-akhir", l.slice(0, 8)); }
const simpanan = () => LS.baca("mq:mk-simpan", []);

// ---------- isi kitab → halaman ----------
let _arbain = null;
function halamanDari(m, d) {
  if (m.src === "paket" && m.k === "safinah") {
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(f => f && f.ar).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.n === 0 ? "مُقَدِّمَةٌ" : "فَصْلٌ",
      blok: [{ ar: f.ar, tr: f.tr }], jelas: { k: m.k, n: f.n }, asli: d.kitab ? [d.kitab, f.ks, null, f.j] : null, cari: f.cari })));
  }
  if (m.src === "paket" && m.k === "abisyuja") {
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.n === 0 ? "مُقَدِّمَةٌ" : f.kp ? b.ar : "فَصْلٌ", blok: [{ ar: f.ar, tr: f.tr }] })));
  }
  if (m.src === "paket" && m.k === "fathulqarib") { // v8.56: syarah per fasal, matan dalam kurung (tebal)
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.ar, asli: d.kitab && f.ks ? [d.kitab, f.ks, null, f.j] : null,
      blok: f.isi.map(x => ({ ar: x.ar, tr: x.tr })) })));
  }
  if (m.src === "paket" && m.k === "bulugh") { // v8.57: satu halaman = satu bab, satu blok = satu hadits (nomor tebal)
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.ar,
      blok: f.hadits.map(h => ({ ar: `(${angkaArab(h.no)}) ${h.ar}`, tr: `${h.no}. ${h.tr}` })) })));
  }
  if (m.src === "paket" && m.k === "riyadh") { // v8.58: satu halaman = satu bab; pengantar bab (ayat) lalu hadits bernomor
    return d.fasal.map(f => ({ n: f.n, bab: `Bab ${f.n}`, babAr: `بَابٌ ${angkaArab(f.n)}`, judul: f.j, judulAr: f.ar,
      blok: [...f.intro.map(x => ({ ar: x.ar, tr: x.tr })), ...f.hadits.flatMap(h => h.isi.map((x, i) => i ? { ar: x.ar, tr: x.tr } : { ar: `(${angkaArab(h.no)}) ${x.ar}`, tr: `${h.no}. ${x.tr}` }))] }));
  }
  if (m.src === "paket" && m.k === "talim") {
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(Boolean).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.kp ? b.ar : "",
      blok: f.isi.map(x => x.s ? { bait: x.s, tr: x.tr, syair: 1 } : { ar: x.ar, tr: x.tr }) })));
  }
  if (m.src === "paket" && m.k === "jalalain") { // v8.54 per surah, blok per ayat
    return d.fasal.map(f => ({ n: f.n, bab: "Juz 30", babAr: "الْجُزْءُ الثَّلَاثُوْنَ", judul: f.j, judulAr: f.ar, qs: f.s,
      blok: f.blok.map(b => ({ ar: b.ar, tr: b.a + ". " + b.tr, a: b.a })) }));
  }
  if (m.src === "paket" && m.k === "jazariyah") {
    return d.bagian.flatMap(b => b.fasal.map(n => d.fasal.find(f => f.n === n)).filter(f => f && f.bait).map(f => ({
      n: f.n, bab: b.j, babAr: b.ar, judul: f.j, judulAr: f.bab,
      blok: f.bait.map(x => ({ bait: x.a, no: x.no, tr: x.t, j: x.j })), pengantar: (f.jelas || []).map(x => x.join(": ")),
      jelas: { k: m.k, n: f.n }, asli: ["jazariyah", f.ks], tj: f.tj })));
  }
  if (m.src === "arbain" && d) {
    const ko = d.koleksi.find(x => x.id === "arbain"); if (!ko) return [];
    let i = 0;
    return ko.sub.flatMap(s => s.isi.map((it, j) => ({ n: i++, bab: "Hadits " + s.judul.replace("Hadits ", ""), babAr: "", judul: it.judul, judulAr: "الْحَدِيْثُ " + angkaArab(it.no || i),
      blok: [{ ar: it.arab, tr: it.arti }], sumber: it.sumber, dz: { k: "arbain", s: s.id, i: j } })));
  }
  return [];
}
function useIsi(k) {
  const m = kitabById(k), [, segar] = useState(0), [err, setErr] = useState("");
  useEffect(() => {
    if (!m) return;
    if (m.src === "paket" && !kitabSiap(k)) muatKitab().then(() => segar(x => x + 1));
    if (m.src === "arbain" && !_arbain) muatDzikir().then(d => { _arbain = d; segar(x => x + 1); }).catch(e => setErr(e.message || "Gagal memuat"));
  }, [k]);
  const d = m && m.src === "paket" ? kitabSiap(k) : _arbain;
  const hal = useMemo(() => (m && d ? halamanDari(m, d) : null), [k, d]);
  return { m, d, hal, err };
}

// teks Arab: matan dalam kurung ditebalkan (gaya syarah), harakat bisa dihilangkan
function TeksAr({ t, atur }) {
  const s = atur.harakat ? t : hapusHarakat(t);
  const bag = s.split(/(\([^()]{1,400}\))/g);
  return bag.map((x, i) => (i % 2 ? html`<b class="mk-matan">${x}</b>` : x));
}

// ---------- sampul kitab (gaya pondok: lengkung mihrab, lis emas) ----------
export function Sampul({ m, besar }) {
  const f = fanById(m.fan);
  return html`<span class=${"mk-sampul" + (besar ? " besar" : "") + (m.status === "segera" ? " segera" : "")} style=${`--w:${m.w || f.w}`} aria-hidden="true">
    <span class="mk-sp-fan">${f.j}</span><i class="mk-sp-pita"></i>
    <span class="mk-sp-lengkung"><span dir="rtl">${m.ar}</span></span>
    <span class="mk-sp-lat">${m.judul}</span>
    ${besar ? html`<span class="mk-sp-pg">${(PENGARANG[m.pg] || {}).nama || ""}</span>` : null}</span>`;
}
function Lencana({ m }) {
  const [t, c] = STATUS[m.status] || ["", ""];
  return html`<span class=${"mk-st " + c}>${t}</span>`;
}
function KartuKitab({ m, lebar }) {
  return html`<button type="button" class=${"mk-kk" + (lebar ? " lebar" : "")} onClick=${() => nav.go("maktabahKitab", { k: m.k })}>
    <${Sampul} m=${m} /><span class="mk-kk-t"><b>${m.judul}</b><small>${(PENGARANG[m.pg] || {}).nama || ""}</small><${Lencana} m=${m} /></span></button>`;
}
// v8.55: setiap layar Maktabah memakai tema kitab + tombol terang/gelap yang selalu terlihat di kepala
function Kepala({ judul, sub, kanan, gelap }) {
  useTemaKitab();
  return html`<header class=${"mk-top" + (gelap ? " gelap" : "")}><button type="button" class="mk-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${22} /></button>
    <div class="mk-tt"><b>${judul}</b>${sub ? html`<small>${sub}</small>` : null}</div><${TombolTema} />${kanan || null}</header>`;
}

// ---------- pencarian ibarat (teks Arab & terjemah) di kitab yang sudah termuat ----------
function cariIbarat(q) {
  const qa = normAr(q.trim()), qi = normal(q), out = [];
  if ((qa || qi).length < 2) return out;
  for (const m of KITAB.filter(bisaDibaca)) {
    const d = m.src === "paket" ? kitabSiap(m.k) : _arbain; if (!d) continue;
    halamanDari(m, d).forEach(h => h.blok.forEach(b => {
      const ar = b.ar || (b.bait || []).join(" "), nA = normAr(ar), i = qa && /[\u0600-\u06FF]/.test(qa) ? nA.indexOf(qa) : -1;
      const tr = (b.tr || "") + " " + (b.j || ""), j = i < 0 && qi.length >= 3 ? normal(tr).indexOf(qi) : -1;
      if (i >= 0 || j >= 0) out.push({ m, h, ar: i >= 0 ? hapusHarakat(ar).slice(Math.max(0, i - 30), i + qa.length + 50) : "", tr: j >= 0 ? tr.slice(Math.max(0, j - 50), j + qi.length + 70) : "" });
    }));
  }
  return out.slice(0, 40);
}

// ========== Beranda Maktabah ==========
export const Maktabah = () => html`<div class="mk"><${Kepala} judul="Maktabah" sub="المكتبة · Perpustakaan kitab pondok" /><${MaktabahIsi} /></div>`;
// isi Maktabah; tanam = di dalam menu Fiqih & Kitab (tanpa kepala sendiri)
export function MaktabahIsi({ tanam }) {
  useApp();
  const [tab, setTab0] = useState(() => LS.baca("mq:mk-tab", "beranda")), [q, setQ] = useState(""), [mode, setMode] = useState("kitab"), [, segar] = useState(0);
  const setTab = t => { setTab0(t); LS.tulis("mq:mk-tab", t); };
  useEffect(() => { pasangHurufMk(); muatKitab().then(() => segar(x => x + 1)); muatDzikir().then(d => { _arbain = d; segar(x => x + 1); }).catch(() => { }); }, []);
  const nPg = new Set(KITAB.map(m => m.pg)).size;
  const n = normal(q);
  const hasil = !q.trim() ? null : mode === "kitab" ? KITAB.filter(m => normal([m.judul, m.jl, (PENGARANG[m.pg] || {}).nama, m.isi, fanById(m.fan).j, m.jenis].join(" ")).includes(n) || (m.ar && normAr(m.ar).includes(normAr(q))))
    : mode === "pengarang" ? Object.entries(PENGARANG).filter(([, p]) => normal(p.nama + " " + p.asal).includes(n) || normAr(p.ar).includes(normAr(q)))
    : cariIbarat(q);
  const akhir = riwayat().filter(x => kitabById(x.k)).slice(0, 3);
  return html`<div class=${tanam ? "mk mk-tanam" : "wrap"}>
      <section class="mk-hero">
        <p class="mk-hero-ar" dir="rtl">مَكْتَبَةُ الْمَعُوْنَةِ</p>
        <h1>Kitab ulama, siap dibaca dan dipahami</h1>
        <p>Teks Arab berharakat, terjemah, dan penjelasan, terhubung dengan menu Fiqih, Tajwid, Al-Qur'an, dan Dzikir.</p>
        <div class="mk-mode">${[["kitab", "Kitab"], ["pengarang", "Pengarang"], ["ibarat", "Ibarat"]].map(([v, t]) => html`<button type="button" class=${mode === v ? "on" : ""} onClick=${() => setMode(v)}>${t}</button>`)}</div>
        <label class="mk-cari"><${Icon} n="search" s=${18} /><input type="search" value=${q} onInput=${e => setQ(e.target.value)}
          placeholder=${mode === "kitab" ? "Cari judul kitab atau bidang ilmu" : mode === "pengarang" ? "Cari nama pengarang" : "Cari ibarat: Arab atau Indonesia"} />
          ${q ? html`<button type="button" aria-label="Hapus" onClick=${() => setQ("")}><${Icon} n="x" s=${16} /></button>` : null}</label>
        <div class="mk-angka"><span><b>${KITAB.length}</b> kitab</span><span><b>${nPg}</b> pengarang</span><span><b>${FAN.length}</b> bidang ilmu</span></div>
      </section>

      ${hasil ? html`<${HasilCari} mode=${mode} hasil=${hasil} q=${q} />` : html`
      ${akhir.length ? html`<p class="bt-label">Lanjutkan membaca</p><div class="mk-lanjut mk-lanjut2">${akhir.map(x => { const m = kitabById(x.k);
        return html`<button type="button" onClick=${() => nav.go("maktabahBaca", { k: x.k, n: x.n })}><${Sampul} m=${m} /><span><b>${m.judul}</b><small>${x.j || ""}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`; })}</div>` : null}
      <div class="mk-seg"><${Seg} items=${[["beranda", "Rak kitab"], ["katalog", "Katalog"], ["pengarang", "Pengarang"]]} value=${tab} onChange=${setTab} /></div>
      ${tab === "beranda" ? html`<${TabBeranda} />` : tab === "katalog" ? html`<${TabKatalog} />` : html`<${TabPengarang} />`}`}
      ${bolehKelolaBuku() ? html`<button type="button" class="mk-ko-masuk" onClick=${() => nav.go("koreksiKitab")}><${Icon} n="flag" s=${18} /><span><b>Laporan salah ketik</b><small>Kiriman pembaca dari tombol bendera di halaman kitab</small></span><${Icon} n="chev" s=${16} /></button>` : null}
      <p class="bt-catat">Teks kitab dari cetakan lama yang bebas hak cipta. Terjemah dan penjelasan disusun tim pondok (dibantu AI) dan perlu dicek ustadz. Bila ragu dalam amalan, tanyakan guru.</p>
    </div>`;
}
function HasilCari({ mode, hasil, q }) {
  if (!hasil.length) return html`<p class="bt-pet">Tidak ditemukan. Coba kata lain${mode === "ibarat" ? ", atau ketik huruf Arab tanpa harakat" : ""}.</p>`;
  if (mode === "kitab") return html`<div class="mk-grid">${hasil.map(m => html`<${KartuKitab} m=${m} />`)}</div>`;
  if (mode === "pengarang") return html`<div class="bt-kartu">${hasil.map(([id, p]) => html`<${BarisPengarang} id=${id} p=${p} />`)}</div>`;
  return html`<p class="bt-label">${hasil.length} ibarat ditemukan</p><div class="bt-kartu">${hasil.map(r => html`<button type="button" class="mk-ib-r" onClick=${() => nav.go("maktabahBaca", { k: r.m.k, n: r.h.n, cari: q })}>
    <span class="mk-ib-k">${r.m.judul} · ${r.h.judul}</span>${r.ar ? html`<span class="mk-ib-ar" dir="rtl">…${r.ar}…</span>` : null}${r.tr ? html`<small>…${r.tr}…</small>` : null}</button>`)}</div>`;
}
function TabBeranda() {
  const siap = KITAB.filter(m => m.status === "lengkap" || m.status === "aplikasi");
  return html`<div>
    <p class="bt-label">Siap dibaca</p><div class="mk-rak">${siap.map(m => html`<${KartuKitab} m=${m} />`)}</div>
    ${FAN.map(f => { const l = KITAB.filter(m => m.fan === f.id); if (!l.length) return null;
      return html`<section class="mk-fan" style=${`--w:${f.w}`}><header><span class="mk-fan-ar" dir="rtl">${f.ar}</span><span><b>${f.j}</b><small>${f.ket} · ${l.length} kitab</small></span></header>
        <div class="mk-rak">${l.map(m => html`<${KartuKitab} m=${m} />`)}</div></section>`; })}
  </div>`;
}
function TabKatalog() {
  const [fan, setFan] = useState("semua"), [st, setSt] = useState("semua");
  const l = KITAB.filter(m => (fan === "semua" || m.fan === fan) && (st === "semua" || (st === "siap" ? m.status === "lengkap" || m.status === "aplikasi" : m.status === st)));
  return html`<div>
    <div class="mk-chips">${[["semua", "Semua"], ...FAN.map(f => [f.id, f.j])].map(([v, t]) => html`<button type="button" class=${fan === v ? "on" : ""} onClick=${() => setFan(v)}>${t}</button>`)}</div>
    <div class="mk-chips kecil">${[["semua", "Semua status"], ["siap", "Siap dibaca"], ["segera", "Sedang disusun"], ["rujukan", "Cetakan asli"]].map(([v, t]) => html`<button type="button" class=${st === v ? "on" : ""} onClick=${() => setSt(v)}>${t}</button>`)}</div>
    <p class="mk-jml">${l.length} kitab</p>
    <div class="mk-grid">${l.map(m => html`<${KartuKitab} m=${m} />`)}</div></div>`;
}
function BarisPengarang({ id, p }) {
  const [buka, setBuka] = useState(false), l = KITAB.filter(m => m.pg === id);
  return html`<div class=${"mk-pg" + (buka ? " buka" : "")}>
    <button type="button" class="mk-pg-h" onClick=${() => setBuka(!buka)}><span class="mk-pg-av" dir="rtl">${p.ar.split(" ").slice(-1)[0]}</span>
      <span class="mk-pg-t"><b>${p.nama}</b><small dir="rtl">${p.ar}</small><small>${[p.wafat && "w. " + p.wafat, p.asal, l.length + " kitab"].filter(Boolean).join(" · ")}</small></span><${Icon} n=${buka ? "up" : "down"} s=${17} c="#9AB0A5" /></button>
    ${buka ? html`<div class="mk-pg-isi"><p>${p.bio}</p><div class="mk-rak">${l.map(m => html`<${KartuKitab} m=${m} />`)}</div></div>` : null}</div>`;
}
function TabPengarang() {
  const l = Object.entries(PENGARANG).map(([id, p]) => [id, p, KITAB.filter(m => m.pg === id).length]).sort((a, b) => b[2] - a[2] || a[1].nama.localeCompare(b[1].nama));
  return html`<div class="bt-kartu">${l.map(([id, p]) => html`<${BarisPengarang} id=${id} p=${p} />`)}</div>`;
}

// ========== Info kitab ==========
const TUJUAN = { fiqih: ["fiqihI", "Menu Fiqih", () => nav.go("fiqih")], tajwid: ["tajwidI", "Menu Tajwid", () => nav.go("tajwid")], dzikir: ["doaI", "Dzikir & Doa", () => nav.go("dzikir")],
  quran: ["quranI", "Al-Qur'an", () => nav.go("quran")], tafsir: ["tafsirI", "Terjemah & Tafsir", () => nav.go("tafsir")] };
export function MaktabahKitab({ k }) {
  useApp();
  const m = kitabById(k), { hal } = useIsi(k), [, segar] = useState(0);
  useEffect(() => { pasangHurufMk(); }, []);
  if (!m) return html`<div class="mk"><${Kepala} judul="Maktabah" /><div class="wrap"><p class="bt-pet">Kitab tidak ditemukan.</p></div></div>`;
  const p = PENGARANG[m.pg] || {}, f = fanById(m.fan), disimpan = simpanan().includes(k);
  const togSimpan = () => { const l = simpanan().filter(x => x !== k); if (!disimpan) l.unshift(k); LS.tulis("mq:mk-simpan", l); segar(x => x + 1); toast(disimpan ? "Dihapus dari simpanan" : "Kitab disimpan", "ok"); };
  const baca = () => { const a = riwayat().find(x => x.k === k); nav.go("maktabahBaca", { k, n: a ? a.n : hal && hal[0] ? hal[0].n : 0 }); };
  const pdf = m.pdf || (m.status === "segera" && m.asli);
  const bab = hal ? [...new Map(hal.map(h => [h.bab, h])).values()] : [];
  const lain = KITAB.filter(x => x.k !== k && (x.fan === m.fan || x.pg === m.pg)).slice(0, 8);
  const info = [["Judul lengkap", m.jl], ["Judul Arab", m.jlAr, 1], ["Pengarang", p.nama], ["Wafat", p.wafat], ["Asal", p.asal], ["Bidang ilmu", f.j], ["Mazhab", m.mazhab], ["Jenis karya", m.jenis],
    ["Hubungan karya", m.hub], ["Bahasa", m.status === "rujukan" ? "Arab" : "Arab, dengan terjemah Indonesia"], ["Isi", m.isi], ["Sumber teks", m.sumber],
    ["Hak distribusi", m.k === "tafsirkemenag" ? "Data resmi Kementerian Agama RI" : "Karya ulama klasik, bebas hak cipta. Terjemah & penjelasan disusun tim pondok."]].filter(x => x[1]);
  return html`<div class="mk">
    <${Kepala} judul=${m.judul} sub=${f.j} kanan=${html`<button type="button" class="mk-ib" aria-label="Cari" onClick=${() => nav.go("maktabah")}><${Icon} n="search" s=${20} /></button>`} />
    <div class="wrap mk-info">
      <div class="mk-info-h"><${Sampul} m=${m} besar /></div>
      <h1>${m.judul}</h1><p class="mk-info-ar" dir="rtl">${m.jlAr || m.ar}</p>
      <button type="button" class="mk-info-pg" onClick=${() => nav.go("maktabahPengarang", { id: m.pg })}>${p.nama}</button>
      <div class="mk-chip-l"><span>${f.j}</span>${m.mazhab ? html`<span>${m.mazhab}</span>` : null}${m.jenis ? html`<span>${m.jenis}</span>` : null}${hal ? html`<span>${hal.length} ${m.k === "jazariyah" ? "bab" : m.k === "arbain" ? "hadits" : m.k === "talim" ? "halaman" : m.k === "jalalain" ? "surah" : (m.k === "bulugh" || m.k === "riyadh") ? "bab" : "fasal"}</span>` : null}<${Lencana} m=${m} /></div>
      <div class="mk-aksi">
        ${bisaDibaca(m) ? html`<button type="button" class="mk-btn" onClick=${baca}><${Icon} n="bookopen" s=${18} />${riwayat().some(x => x.k === k) ? "Lanjutkan membaca" : "Baca kitab"}</button>`
          : m.status === "aplikasi" ? html`<button type="button" class="mk-btn" onClick=${() => nav.go(m.layar)}><${Icon} n="bookopen" s=${18} />Buka ${m.judul}</button>`
          : m.status === "rujukan" ? (tamu() ? html`<span class="mk-btn mati">Cetakan asli khusus akun pondok</span>` : html`<button type="button" class="mk-btn" onClick=${() => bukaKitab([m.pdf, 1])}><${Icon} n="book" s=${18} />Baca cetakan asli</button>`)
          : html`<span class="mk-btn mati"><${Icon} n="clock" s=${17} />Sedang disusun</span>`}
        <button type="button" class=${"mk-btn2" + (disimpan ? " on" : "")} onClick=${togSimpan}><${Icon} n="bookmark" s=${17} />${disimpan ? "Disimpan" : "Simpan"}</button></div>
      ${m.status === "segera" ? html`<p class="mk-segera">Kitab ini sedang disusun: teks Arab berharakat dan terjemah dikerjakan bertahap, ${m.k === "jalalain" ? "dimulai Juz 30" : "bab demi bab"}. Bagian yang selesai langsung muncul di sini.${pdf && !tamu() ? " Sementara itu, cetakan aslinya bisa dibaca." : ""}</p>` : null}
      ${bisaDibaca(m) ? html`<p class="mk-offline"><${Icon} n="check" s=${15} w=${3} />Tersimpan di HP · bisa dibaca tanpa internet</p>` : null}

      <section class="mk-kartu"><h2>Tentang pengarang</h2>
        <div class="mk-pgk"><span class="mk-pg-av" dir="rtl">${(p.ar || "").split(" ").slice(-1)[0]}</span><span><b>${p.nama}</b><small dir="rtl">${p.ar}</small><small>${[p.wafat && "Wafat " + p.wafat, p.asal].filter(Boolean).join(" · ")}</small></span></div>
        <p>${p.bio}</p></section>

      <section class="mk-kartu"><h2>Informasi</h2><dl class="mk-dl">${info.map(([a, b, ar]) => html`<div><dt>${a}</dt><dd dir=${ar ? "rtl" : null} class=${ar ? "ar" : ""}>${b}</dd></div>`)}</dl></section>

      ${bab.length ? html`<section class="mk-kartu"><h2>Daftar isi</h2><div class="mk-di">${bab.map(h => html`<button type="button" onClick=${() => nav.go("maktabahBaca", { k, n: h.n })}>
        <span dir="rtl">${h.babAr}</span><b>${h.bab}</b><small>${hal.filter(x => x.bab === h.bab).length}</small><${Icon} n="right" s=${16} c="#9AB0A5" /></button>`)}</div></section>` : null}

      ${(m.link || []).length || pdf ? html`<section class="mk-kartu"><h2>Terhubung dengan</h2><div class="mk-sinkron">
        ${(m.link || []).map(([t, ket]) => { const tj = TUJUAN[t], km = kitabById(t);
          return tj ? html`<button type="button" onClick=${tj[2]}><b>${tj[1]}</b><small>${ket}</small><${Icon} n="right" s=${16} /></button>`
            : km ? html`<button type="button" onClick=${() => nav.go("maktabahKitab", { k: km.k })}><b>${km.judul}</b><small>${ket}</small><${Icon} n="right" s=${16} /></button>` : null; })}
        ${pdf && !tamu() ? html`<button type="button" onClick=${() => bukaKitab([pdf, 1])}><b>Cetakan asli</b><small>Foto halaman kitab cetakan lama</small><${Icon} n="right" s=${16} /></button>` : null}</div></section>` : null}

      ${lain.length ? html`<p class="bt-label">Kitab lain di bidang ${f.j}</p><div class="mk-rak">${lain.map(x => html`<${KartuKitab} m=${x} />`)}</div>` : null}
    </div></div>`;
}
export function MaktabahPengarang({ id }) {
  useApp();
  const p = PENGARANG[id]; if (!p) return html`<div class="mk"><${Kepala} judul="Pengarang" /></div>`;
  const l = KITAB.filter(m => m.pg === id);
  return html`<div class="mk"><${Kepala} judul="Pengarang" sub=${p.nama} />
    <div class="wrap"><section class="mk-kartu mk-pgbesar"><span class="mk-pg-av besar" dir="rtl">${p.ar.split(" ").slice(-1)[0]}</span>
      <h1>${p.nama}</h1><p dir="rtl" class="mk-info-ar">${p.ar}</p><p class="mk-pg-meta">${[p.wafat && "Wafat " + p.wafat, p.asal].filter(Boolean).join(" · ")}</p><p>${p.bio}</p></section>
      <p class="bt-label">Kitab di Maktabah (${l.length})</p><div class="mk-grid">${l.map(m => html`<${KartuKitab} m=${m} />`)}</div></div></div>`;
}

// ========== Pembaca kitab ==========
export function MaktabahBaca({ k, n, cari }) {
  useApp();
  const { m, hal, err } = useIsi(k);
  const [atur, setAtur0] = useState(bacaAtur), [terbuka, setTerbuka] = useState({}), [hrk, setHrk] = useState({}), [kini, setKini] = useState(0), [lembar, setLembar] = useState(null), [, segar] = useState(0);
  const akar = useRef(null);
  const setAtur = o => { const x = { ...atur, ...o }; setAtur0(x); LS.tulis("mq:mk-atur2", x); };
  const KS = "mq:mk-stb:" + k, KP = "mq:mk-pena:" + k;
  const tanda = LS.baca("mq:mk-tanda:" + k, {}), catat = LS.baca("mq:mk-catat:" + k, {}), stb = LS.baca(KS, {}), pena = LS.baca(KP, {});
  // v8.50 alat coretan
  const ALAT0 = LS.baca("mq:mk-alat", { s: 0, p: 0, t: 1 });
  const [alat, setAlat] = useState(null), [mode, setMode] = useState("pakai"), [wS, setWS0] = useState(ALAT0.s), [wP, setWP0] = useState(ALAT0.p), [tb, setTb0] = useState(ALAT0.t);
  const [pv, setPv] = useState(null), [garis, setGaris] = useState(null), [lw, setLw] = useState(0), undo = useRef([]);
  const simpanAlat = o => LS.tulis("mq:mk-alat", { s: wS, p: wP, t: tb, ...o });
  const setWS = v => { setWS0(v); simpanAlat({ s: v }); }, setWP = v => { setWP0(v); simpanAlat({ p: v }); }, setTb = v => { setTb0(v); simpanAlat({ t: v }); };
  const simpanUndo = () => { undo.current.push([localStorage.getItem(KS), localStorage.getItem(KP)]); if (undo.current.length > 60) undo.current.shift(); };
  const tulisMentah = (kk, v) => { try { v == null ? localStorage.removeItem(kk) : localStorage.setItem(kk, v); } catch (e) { } };
  const urung = () => { const s = undo.current.pop(); if (!s) return; tulisMentah(KS, s[0]); tulisMentah(KP, s[1]); segar(x => x + 1); };
  const commitStb = (key, a, b, c) => { simpanUndo(); const o = LS.baca(KS, {}), m = o[key] || {}; for (let w = Math.min(a, b); w <= Math.max(a, b); w++) m[w] = c; o[key] = m; LS.tulis(KS, o); segar(x => x + 1); };
  const hapusRun = ({ key, w }) => { const o = LS.baca(KS, {}), m = o[key]; if (!m || m[w] == null) return; simpanUndo(); const c = m[w]; let a = w, b = w; while (m[a - 1] === c) a--; while (m[b + 1] === c) b++;
    for (let x = a; x <= b; x++) delete m[x]; if (!Object.keys(m).length) delete o[key]; LS.tulis(KS, o); segar(x => x + 1); };
  const commitGaris = (i, g) => { simpanUndo(); const o = LS.baca(KP, {}); (o[i] = o[i] || []).push(g); LS.tulis(KP, o); segar(x => x + 1); };
  const hapusGaris = (i, p, W) => { const o = LS.baca(KP, {}), l = o[i]; if (!l || !l.length) return;
    const sisa = l.filter(g => { const s = W / g.W, r = g.w * s / 2 + 12; return !g.p.some(q => Math.hypot(q[0] * s - p[0], q[1] * s - p[1]) < r); });
    if (sisa.length === l.length) return; simpanUndo(); if (sisa.length) o[i] = sisa; else delete o[i]; LS.tulis(KP, o); segar(x => x + 1); };
  useEffect(() => { pasangHurufMk(); }, []);
  // lebar halaman (untuk skala coretan pena)
  useEffect(() => { if (!hal) return; const ukur = () => { const a = akar.current && akar.current.querySelector(".mk-hal"); if (a) setLw(a.clientWidth); };
    ukur(); window.addEventListener("resize", ukur); return () => window.removeEventListener("resize", ukur); }, [!!hal]);
  // stabilo lama (per paragraf, v8.45) → per kata
  useEffect(() => { if (!hal) return; const lama = LS.baca("mq:mk-stabilo:" + k, null); if (!lama || !Object.keys(lama).length) return;
    const o = LS.baca(KS, {}); Object.keys(lama).forEach(key => { const [i, j] = key.split("-").map(Number), b = hal[i] && hal[i].blok[j]; if (!b || o[key]) return;
      const n = b.ar ? jumlahKata(b.ar) : jumlahKata(b.bait[0]) + jumlahKata(b.bait[1]), m = {}; for (let w = 0; w < n; w++) m[w] = 0; o[key] = m; });
    LS.tulis(KS, o); try { localStorage.removeItem("mq:mk-stabilo:" + k); } catch (e) { } segar(x => x + 1); }, [!!hal]);
  // gestur stabilo / pena (mode Geser = halaman digulir seperti biasa)
  useEffect(() => {
    const el = akar.current; if (!el || !hal || !alat || mode === "geser") return;
    let drag = null, raf = 0;
    const kataDi = (x, y) => { const t = document.elementFromPoint(x, y), w = t && t.closest && t.closest(".mk-w"), b = w && w.closest("[data-k]"); return b ? { key: b.dataset.k, w: +w.dataset.w } : null; };
    const titik = (art, e) => { const r = art.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10]; };
    const lepas = () => { window.removeEventListener("pointermove", gerak); window.removeEventListener("pointerup", naik); window.removeEventListener("pointercancel", naik); };
    const turun = e => {
      if (e.button > 0 || !e.target.closest || e.target.closest("button, a, input, textarea, .mk-ab")) return;
      if (alat === "stabilo") { const t = kataDi(e.clientX, e.clientY); if (!t) return; e.preventDefault();
        if (mode === "hapus") { hapusRun(t); return; }
        drag = { key: t.key, a: t.w, b: t.w }; setPv({ key: t.key, a: t.w, b: t.w, c: wS });
      } else { const art = e.target.closest(".mk-hal"); if (!art) return; e.preventDefault();
        const i = +art.dataset.i, p = titik(art, e);
        if (mode === "hapus") { hapusGaris(i, p, art.clientWidth); drag = { hapus: i, art }; }
        else { drag = { i, art, g: { c: wP, w: TEBAL[tb][1], W: art.clientWidth, p: [p] } }; setGaris({ i, ...drag.g, p: [p] }); } }
      window.addEventListener("pointermove", gerak); window.addEventListener("pointerup", naik); window.addEventListener("pointercancel", naik);
    };
    const gerak = e => { if (!drag) return;
      if (drag.key) { const t = kataDi(e.clientX, e.clientY); if (t && t.key === drag.key && t.w !== drag.b) { drag.b = t.w; setPv({ key: drag.key, a: drag.a, b: t.w, c: wS }); } }
      else if (drag.hapus != null) hapusGaris(drag.hapus, titik(drag.art, e), drag.art.clientWidth);
      else { const p = titik(drag.art, e), q = drag.g.p[drag.g.p.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5) { drag.g.p.push(p); cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => drag && drag.g && setGaris({ i: drag.i, ...drag.g, p: drag.g.p.slice() })); } } };
    const naik = () => { lepas(); if (!drag) return; const d = drag; drag = null; cancelAnimationFrame(raf);
      if (d.key) { commitStb(d.key, d.a, d.b, wS); setPv(null); } else if (d.g) { commitGaris(d.i, d.g); setGaris(null); } };
    el.addEventListener("pointerdown", turun);
    return () => { el.removeEventListener("pointerdown", turun); lepas(); };
  }, [alat, mode, wS, wP, tb, !!hal]);
  // ke halaman awal
  useEffect(() => { if (!hal) return; const i = Math.max(0, hal.findIndex(h => h.n === n)); setKini(i);
    setTimeout(() => { const el = document.getElementById("mkh-" + i); if (el && i > 0) el.scrollIntoView({ block: "start" }); if (el && cari) { el.classList.add("mk-sorot"); setTimeout(() => el.classList.remove("mk-sorot"), 2200); } }, 80); }, [!!hal, n]);
  // halaman yang sedang dibaca
  useEffect(() => {
    if (!hal || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) { const i = +e.target.dataset.i; setKini(i); const h = hal[i]; if (h) catatAkhir(k, h.n, h.judul); } }); }, { rootMargin: "-45% 0px -50% 0px" });
    (akar.current || document).querySelectorAll(".mk-hal").forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [!!hal]);
  useEffect(() => {
    if (!hal || !hal.some(h => h.blok.some(b => b.bait))) return;
    let batal = false;
    const pas = () => { if (batal || !akar.current) return;
      akar.current.querySelectorAll(".mk-hal").forEach(a => { const l = a.querySelectorAll(".mk-bait .mk-sp"); if (!l.length) return;
        a.style.removeProperty("--mk-bfs");
        let r = 1; l.forEach(e => { if (e.scrollWidth > e.clientWidth + 1) r = Math.min(r, e.clientWidth / e.scrollWidth); });
        if (r < 1) { const fs = parseFloat(getComputedStyle(l[0]).fontSize) || 17; a.style.setProperty("--mk-bfs", Math.max(10, Math.floor(fs * r * 0.97 * 4) / 4) + "px"); } }); };
    const jalan = () => requestAnimationFrame(pas);
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(jalan); jalan();
    window.addEventListener("resize", jalan);
    return () => { batal = true; window.removeEventListener("resize", jalan); };
  }, [!!hal, atur.uk, atur.huruf, atur.harakat, JSON.stringify(hrk)]);
  if (!m) return html`<div class="mk"><${Kepala} judul="Maktabah" /></div>`;
  if (!hal) return html`<div class="mk"><${Kepala} judul=${m.judul} /><div class="wrap">${err ? html`<p class="bt-pet">${err}</p>` : html`<${Kerangka} n=${6} />`}</div></div>`;
  const ke = i => { setLembar(null); setTimeout(() => { const el = document.getElementById("mkh-" + i); if (el) { el.scrollIntoView({ block: "start" }); el.classList.add("mk-sorot"); setTimeout(() => el.classList.remove("mk-sorot"), 1800); } }, 60); };
  const togTanda = i => { const o = LS.baca("mq:mk-tanda:" + k, {}); if (o[i]) delete o[i]; else o[i] = Date.now(); LS.tulis("mq:mk-tanda:" + k, o); segar(x => x + 1); toast(o[i] ? "Halaman ditandai" : "Tanda dihapus", "ok"); };
  const simpanCatat = (i, t) => { const o = LS.baca("mq:mk-catat:" + k, {}); if (t.trim()) o[i] = t.trim().slice(0, 1000); else delete o[i]; LS.tulis("mq:mk-catat:" + k, o); segar(x => x + 1); };
  const bukaAlat = a => { if (alat === a) { setAlat(null); return; } setAlat(a); setMode("pakai");
    toast(a === "stabilo" ? "Seret jari di atas kata untuk memberi stabilo. Ketuk Geser untuk menggulir." : "Tulis atau coret dengan jari. Ketuk Geser untuk menggulir.", "info"); };
  const warnaBlok = key => { const m = { ...(stb[key] || {}) }; if (pv && pv.key === key) for (let w = Math.min(pv.a, pv.b); w <= Math.max(pv.a, pv.b); w++) m[w] = pv.c; return m; };
  const huruf = (HURUF.find(h => h[0] === atur.huruf) || HURUF[0])[2];
  const kanan = html`<span class="mk-alat">
    <button type="button" class="mk-ib" aria-label="Cari ibarat" onClick=${() => setLembar("cari")}><${Icon} n="search" s=${19} /></button>
    <button type="button" class="mk-ib" aria-label="Pengaturan baca" onClick=${() => setLembar("atur")}><b class="mk-aa">T</b></button>
    <button type="button" class="mk-ib" aria-label="Daftar isi" onClick=${() => setLembar("isi")}><${Icon} n="list" s=${20} /></button></span>`;
  return html`<div ref=${akar} class=${"mk mk-baca" + (alat ? " mk-alat-on" : "") + (alat && mode !== "geser" ? " mk-coret" : "")} style=${`--mk-uk:${atur.uk / 100};--mk-huruf:${huruf}`}>
    <${Kepala} gelap judul=${m.judul} sub=${`${hal.length} ${m.k === "jazariyah" ? "bab" : m.k === "arbain" ? "hadits" : m.k === "talim" ? "halaman" : m.k === "jalalain" ? "surah" : (m.k === "bulugh" || m.k === "riyadh") ? "bab" : "fasal"} · ${(PENGARANG[m.pg] || {}).nama || ""}`} kanan=${kanan} />
    <div class="mk-halaman">
      <div class="mk-sampul-hal"><${Sampul} m=${m} besar /></div>
      ${hal.map((h, i) => { const tr = atur.terj || terbuka[i], hk = hrk[i] == null ? atur.harakat : hrk[i], at = { ...atur, harakat: hk };
        const lain = [h.jelas && !tamu() ? ["Penjelasan lengkap", () => nav.go("kitabFasal", { k: h.jelas.k, n: h.jelas.n })] : null,
          h.dz ? ["Buka di Dzikir & Doa", () => nav.go("dzikirBaca", h.dz)] : null,
          h.asli && !tamu() ? ["Halaman asli", () => bukaKitab(h.asli)] : null,
          h.tj ? ["Pelajaran Tajwid", () => nav.go("tajwidBab", { id: h.tj })] : null,
          h.qs ? ["Baca di Al-Qur'an", () => nav.go("quranAyat", { s: h.qs, a: 1 })] : null, h.qs ? ["Tafsir Kemenag", () => nav.go("tafsirAyat", { s: h.qs, a: 1 })] : null, [catat[i] ? "Ubah catatan" : "Tulis catatan", () => setLembar({ catat: i })]].filter(Boolean);
        return html`<article class=${"mk-hal" + (tanda[i] ? " ditandai" : "")} id=${"mkh-" + i} data-i=${i} key=${i}>
          <button type="button" class="mk-flag" aria-label="Laporkan salah ketik" onClick=${() => tamu() ? toast("Masuk dengan akun pondok untuk melaporkan salah ketik", "info") : setLembar({ lapor: i })}><${Icon} n="flag" s=${17} w=${1.8} /></button>
          <button type="button" class="mk-tanda" aria-label=${tanda[i] ? "Hapus tanda halaman" : "Tandai halaman"} onClick=${() => togTanda(i)}><${Icon} n="bookmark" s=${20} w=${1.8} /></button>
          <div class="mk-hal-ats" dir="rtl"><span class="mk-hal-kitab">${hapusHarakat(m.ar)}</span><span class="mk-hal-bab">${h.babAr ? hapusHarakat(h.babAr) : h.bab}</span></div>
          ${h.judulAr || tr ? html`<h2 class="mk-hal-jd">${h.judulAr ? html`<span dir="rtl">${at.harakat ? h.judulAr : hapusHarakat(h.judulAr)}</span>` : null}${tr ? html`<small>${h.judul}</small>` : null}</h2>` : null}
          ${(h.pengantar || []).length && tr ? html`<div class="mk-pengantar">${h.pengantar.map(t => html`<p>${t}</p>`)}</div>` : null}
          ${h.blok.map((b, j) => { const key = i + "-" + j, wm = warnaBlok(key);
            return html`<div class="mk-blok" data-k=${key}>
              ${b.bait ? html`<div class=${"mk-bait" + (b.syair ? " syair" : "")} dir="rtl">${b.syair ? null : html`<span class="mk-no">${angkaArab(b.no)}</span>`}<span class="mk-sp"><${KataAr} t=${b.bait[0]} atur=${at} warna=${wm} /></span><span class="mk-sp"><${KataAr} t=${b.bait[1]} atur=${at} warna=${wm} mulai=${jumlahKata(b.bait[0])} /></span></div>`
                : tr && b.tr ? (() => { let o = 0, kb = 0; return paragraf(b.ar, b.tr).map(pp => { const mu = o, d0 = kb; o += jumlahKata(pp.ar); kb = sisaKurung(pp.ar) + d0;
                    return html`<div class="mk-pp"><p class="mk-ar" dir="rtl"><${KataAr} t=${pp.ar} atur=${at} warna=${wm} mulai=${mu} dalam0=${d0} /></p><p class="mk-tr" lang="id">${pp.tr}</p></div>`; }); })()
                : html`<p class="mk-ar" dir="rtl"><${KataAr} t=${b.ar} atur=${at} warna=${wm} /></p>`}
              ${tr && b.tr && b.bait ? html`<p class="mk-tr" lang="id">${b.no ? html`<b>${b.no}. </b>` : null}${b.tr}</p>` : null}
              ${tr && b.j ? html`<p class="mk-jl">${b.j}</p>` : null}</div>`; })}
          ${tr ? html`<p class="mk-label">Terjemahan disusun tim pondok (dibantu AI), bisa keliru. Rujuk teks Arabnya dan tanyakan gurumu.</p>` : null}
          ${h.sumber ? html`<p class="mk-sumber">${h.sumber}</p>` : null}
          ${catat[i] ? html`<button type="button" class="mk-catat" onClick=${() => setLembar({ catat: i })}><b>Catatan saya</b><span>${catat[i]}</span></button>` : null}
          <p class="mk-nohal">- ${angkaArab(i + 1)} -</p>
          <${LapisPena} garis=${pena[i]} lw=${lw} kini=${garis && garis.i === i ? garis : null} />
          ${tr ? html`<div class="mk-aksi1"><button type="button" class="mk-tb2 biru penuh" onClick=${() => atur.terj ? setAtur({ terj: 0 }) : setTerbuka({ ...terbuka, [i]: false })}>Teks Arab</button></div>`
            : html`<div class="mk-aksi2"><button type="button" class="mk-tb2 biru" onClick=${() => setTerbuka({ ...terbuka, [i]: true })}>Terjemahkan</button>
              <button type="button" class="mk-tb2 hijau" onClick=${() => setHrk({ ...hrk, [i]: !hk })}>${hk ? "Tanpa harakat" : "Beri harakat"}</button></div>`}
          ${lain.length ? html`<div class="mk-lain">${lain.map(([t, f]) => html`<button type="button" onClick=${f}>${t}</button>`)}</div>` : null}
        </article>`; })}
      <div class="mk-tamat"><span dir="rtl">تَمَّتْ بِحَمْدِ اللهِ</span><small>Selesai · ${m.judul}</small>
        <button type="button" class="mk-btn2" onClick=${() => nav.go("maktabahKitab", { k })}>Info kitab & kitab terkait</button></div>
    </div>
    <div class="mk-pil" aria-live="polite">${kini + 1} / ${hal.length}</div>
    ${alat ? html`<${BilahAlat} alat=${alat} mode=${mode} setMode=${setMode} warna=${alat === "stabilo" ? wS : wP} setWarna=${alat === "stabilo" ? setWS : setWP} tebal=${tb} setTebal=${setTb}
        bisaUrung=${undo.current.length > 0} urung=${urung} selesai=${() => { setAlat(null); setPv(null); setGaris(null); }} />`
      : html`<button type="button" class="mk-fab putih" aria-label="Pena: garis atau coret" onClick=${() => bukaAlat("pena")}><${Icon} n="pen" s=${23} w=${2} /></button>
    <button type="button" class="mk-fab" aria-label="Stabilo" onClick=${() => bukaAlat("stabilo")}><${Icon} n="stabilo" s=${24} w=${2} /></button>`}
    ${lembar === "atur" ? html`<${LembarAtur} atur=${atur} setAtur=${setAtur} tutup=${() => setLembar(null)} />` : null}
    ${lembar === "isi" ? html`<${LembarIsi} m=${m} hal=${hal} k=${k} ke=${ke} tutup=${() => setLembar(null)} />` : null}
    ${lembar && lembar.catat != null ? html`<${LembarCatat} awal=${catat[lembar.catat] || ""} judul=${hal[lembar.catat] ? hal[lembar.catat].judul : ""} simpan=${t => { simpanCatat(lembar.catat, t); setLembar(null); }} tutup=${() => setLembar(null)} />` : null}
    ${lembar && lembar.lapor != null && hal[lembar.lapor] ? html`<${LembarLapor} m=${m} k=${k} h=${hal[lembar.lapor]} i=${lembar.lapor} tutup=${() => setLembar(null)} />` : null}
    ${lembar === "cari" ? html`<${LembarCari} hal=${hal} ke=${ke} awal=${cari} tutup=${() => setLembar(null)} />` : null}
  </div>`;
}
function LembarAtur({ atur, setAtur, tutup }) {
  const huruf = (HURUF.find(h => h[0] === atur.huruf) || HURUF[0])[2];
  return html`<${Sheet} open=${true} title="Pengaturan baca" onClose=${tutup}><div class="mk-atur">
    <p class="mk-atur-ket">Berlaku untuk semua kitab di Maktabah.</p>
    <div class="mk-pratinjau" dir="rtl" style=${`font-family:${huruf};font-size:${24 * atur.uk / 100}px`}>${atur.harakat ? "بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ" : "بسم الله الرحمن الرحيم"}<br />${atur.harakat ? "الْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِيْنَ" : "الحمد لله رب العالمين"}</div>
    <p class="mk-atur-l">Ukuran huruf</p>
    <div class="mk-uk"><button type="button" onClick=${() => setAtur({ uk: Math.max(70, atur.uk - 10) })}>A-</button>
      <input type="range" min="70" max="180" step="10" value=${atur.uk} onInput=${e => setAtur({ uk: +e.target.value })} aria-label="Ukuran huruf" />
      <button type="button" onClick=${() => setAtur({ uk: Math.min(180, atur.uk + 10) })}>A+</button><b>${atur.uk}%</b></div>
    <p class="mk-atur-l">Harakat</p>
    <div class="mk-pil2">${[[1, "Dengan harakat", "بَ"], [0, "Tanpa harakat", "ب"]].map(([v, t, c]) => html`<button type="button" class=${atur.harakat === v ? "on" : ""} onClick=${() => setAtur({ harakat: v })}><b>${t}</b><span dir="rtl">${c}</span></button>`)}</div>
    <p class="mk-atur-l">Jenis huruf</p>
    <div class="mk-pil2 tiga">${HURUF.map(([v, t, ff]) => html`<button type="button" class=${atur.huruf === v ? "on" : ""} onClick=${() => setAtur({ huruf: v })}><b>${t}</b><span dir="rtl" style=${`font-family:${ff}`}>نصّ</span></button>`)}</div>
    <p class="mk-atur-l">Terjemah</p>
    <div class="mk-pil2">${[[0, "Ketuk per halaman"], [1, "Tampilkan semua"]].map(([v, t]) => html`<button type="button" class=${atur.terj === v ? "on" : ""} onClick=${() => setAtur({ terj: v })}><b>${t}</b></button>`)}</div>
    <p class="mk-atur-l">Tampilan</p>
    <${PilihTema} />
    <button type="button" class="mk-reset" onClick=${() => setAtur(ATUR0)}>Kembalikan ke bawaan</button>
    <button type="button" class="mk-btn penuh" onClick=${tutup}>Selesai</button></div></${Sheet}>`;
}
function LembarCatat({ awal, judul, simpan, tutup }) {
  const [t, setT] = useState(awal);
  return html`<${Sheet} open=${true} title="Catatan saya" onClose=${tutup}><div class="mk-catat-l">
    <p class="mk-atur-ket">Halaman: ${judul}. Catatan hanya tersimpan di HP ini.</p>
    <textarea rows="6" maxlength="1000" value=${t} onInput=${e => setT(e.target.value)} placeholder="Tulis faedah, keterangan guru, atau pertanyaan…"></textarea>
    <div class="mk-aksi2"><button type="button" class="mk-tb2 hijau" onClick=${() => simpan("")}>${awal ? "Hapus" : "Batal"}</button><button type="button" class="mk-tb2 biru penuh" onClick=${() => simpan(t)}>Simpan</button></div></div></${Sheet}>`;
}
function LembarIsi({ m, hal, k, ke, tutup }) {
  const [tab, setTab] = useState("isi"), tanda = LS.baca("mq:mk-tanda:" + k, {}), sto = LS.baca("mq:mk-stb:" + k, {}), pn = LS.baca("mq:mk-pena:" + k, {}), lp = LS.baca("mq:mk-lapor:" + k, []), ct = LS.baca("mq:mk-catat:" + k, {});
  const bab = [...new Set(hal.map(h => h.bab))];
  // stabilo per kata → potongan berurutan per warna
  const lStab = [];
  Object.keys(sto).forEach(key => { const [i, j] = key.split("-").map(Number), b = hal[i] && hal[i].blok[j]; if (!b) return;
    const kata = (b.ar ? pecahKata(b.ar) : [...pecahKata(b.bait[0]), ...pecahKata(b.bait[1], jumlahKata(b.bait[0]))]).filter(x => x.w != null), mm = sto[key];
    let run = null; kata.forEach(x => { const c = mm[x.i]; if (c != null && run && run.c === c && run.akhir === x.i - 1) { run.t.push(x.w); run.akhir = x.i; }
      else if (c != null) { run = { i, j, c, akhir: x.i, awal: x.i, t: [x.w] }; lStab.push(run); } else run = null; }); });
  lStab.sort((a, b) => a.i - b.i || a.j - b.j || a.awal - b.awal);
  const hPena = Object.keys(pn).map(Number).filter(i => hal[i] && pn[i].length).sort((a, b) => a - b);
  return html`<${Sheet} open=${true} title=${m.judul} onClose=${tutup}><div class="mk-isi">
    <${Seg} items=${[["isi", "Daftar isi"], ["tanda", `Ditandai (${Object.keys(tanda).length})`], ["stabilo", `Stabilo (${lStab.length})`], ["lain", `Lainnya`]]} value=${tab} onChange=${setTab} small />
    ${tab === "isi" ? bab.map(b => html`<p class="mk-isi-bab">${b}</p>${hal.map((h, i) => h.bab === b ? html`<button type="button" class="mk-isi-r" onClick=${() => ke(i)}><span>${angkaArab(i + 1)}</span><b>${h.judul}</b>${tanda[i] ? html`<${Icon} n="bookmark" s=${14} />` : null}</button>` : null)}`)
      : tab === "tanda" ? (Object.keys(tanda).length ? Object.keys(tanda).map(Number).sort((a, b) => a - b).map(i => hal[i] ? html`<button type="button" class="mk-isi-r" onClick=${() => ke(i)}><span>${angkaArab(i + 1)}</span><b>${hal[i].judul}</b></button>` : null) : html`<p class="bt-pet">Belum ada halaman yang ditandai. Ketuk ikon penanda di pojok halaman.</p>`)
      : tab === "lain" ? html`<p class="mk-isi-bab">Catatan saya</p>${Object.keys(ct).length ? Object.keys(ct).map(Number).sort((a, b) => a - b).map(i => hal[i] ? html`<button type="button" class="mk-isi-r" onClick=${() => ke(i)}><span>${angkaArab(i + 1)}</span><b>${hal[i].judul}</b><small>${ct[i].slice(0, 90)}</small></button>` : null) : html`<p class="bt-pet">Belum ada. Ketuk "Tulis catatan" di bawah halaman.</p>`}
        <p class="mk-isi-bab">Coretan pena</p>${hPena.length ? hPena.map(i => html`<button type="button" class="mk-isi-r" onClick=${() => ke(i)}><span>${angkaArab(i + 1)}</span><b>${hal[i].judul}</b><small>${pn[i].length} coretan</small></button>`) : html`<p class="bt-pet">Belum ada. Ketuk tombol pena putih.</p>`}
        <p class="mk-isi-bab">Laporan salah ketik yang saya kirim</p>${lp.length ? lp.map(r => hal[r.i] ? html`<button type="button" class="mk-isi-r" onClick=${() => ke(r.i)}><span>${angkaArab(r.i + 1)}</span><b dir=${r.kata && r.kata.length ? "rtl" : null}>${(r.kata || []).join(" ") || hal[r.i].judul}</b><small>${r.teks}</small></button>` : null) : html`<p class="bt-pet">Belum ada. Ketuk ikon bendera di pojok halaman bila menemukan salah ketik.</p>`}`
      : (lStab.length ? lStab.map(r => html`<button type="button" class="mk-isi-r stb" onClick=${() => ke(r.i)}><span>${angkaArab(r.i + 1)}</span><b dir="rtl"><i class="mk-stb-dot" style=${"background:" + WARNA_STB[r.c][1]}></i>${hapusHarakat(r.t.join(" ")).slice(0, 90)}</b></button>`)
        : html`<p class="bt-pet">Belum ada stabilo. Ketuk tombol stabilo kuning, lalu seret jari di atas kata.</p>`)}
  </div></${Sheet}>`;
}
function LembarCari({ hal, ke, awal, tutup }) {
  const [q, setQ] = useState(awal || ""), qa = normAr(q.trim()), qi = normal(q);
  const ar = /[\u0600-\u06FF]/.test(qa);
  const hasil = q.trim().length < 2 ? [] : hal.map((h, i) => ({ h, i, t: h.blok.map(b => ar ? hapusHarakat(b.ar || (b.bait || []).join(" ")) : (b.tr || "") + " " + (b.j || "")).join(" ") }))
    .filter(o => (ar ? normAr(o.t).includes(qa) : normal(o.t).includes(qi) || normal(o.h.judul).includes(qi))).slice(0, 40);
  return html`<${Sheet} open=${true} title="Cari di kitab ini" onClose=${tutup}><div class="mk-cari-l">
    <label class="mk-cari"><${Icon} n="search" s=${18} /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder="Ketik ibarat Arab atau kata Indonesia" /></label>
    <p class="mk-atur-ket">Pencarian langsung di dalam kitab, tanpa AI. Huruf Arab boleh tanpa harakat.</p>
    ${hasil.map(o => { const tt = o.t, pos = ar ? normAr(tt).indexOf(qa) : normal(tt).indexOf(qi);
      return html`<button type="button" class="mk-isi-r" onClick=${() => ke(o.i)}><span>${angkaArab(o.i + 1)}</span><b>${o.h.judul}</b><small dir=${ar ? "rtl" : null} class=${ar ? "ar" : ""}>${pos >= 0 ? "…" + tt.slice(Math.max(0, pos - 30), pos + 60) + "…" : ""}</small></button>`; })}
    ${q.trim().length >= 2 && !hasil.length ? html`<p class="bt-pet">Tidak ditemukan.</p>` : null}</div></${Sheet}>`;
}
