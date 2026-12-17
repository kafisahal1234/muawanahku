// v7.5 Artikel Islami (keputusan pengguna 17 Des 2026): judul & tautan artikel terbaru dari lembaga Islam resmi
// (Kemenag, Muhammadiyah & Majelis Tarjih, PWMU, NU Online, Tebuireng, Lirboyo, MUI, DMI) diambil server tiap 3 jam
// (tools/artikel/ambil.mjs → mk_artikel/daftar). Isi artikel TIDAK disalin — dibaca di situs aslinya lewat jendela baca
// (aplikasi terpasang: lapisan di atas aplikasi dengan tombol tutup). Sampul dibuat aplikasi sendiri (pola geometri Islam
// per kategori), bukan foto media. Semua akun & tamu bisa melihat, tanpa notifikasi.
import { useEffect, useRef, useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Btn, SearchBox, Kerangka } from "./ui.js";
import { segarkanTampilan, toast } from "./store.js";
import { dengarDoc, fbSiap } from "./cloud.js";

export const SUMBER = {
  kmg: ["Kemenag", "kemenag.go.id"], md: ["Muhammadiyah", "muhammadiyah.or.id"], sm: ["Suara Muhammadiyah", "suaramuhammadiyah.id"],
  tarjih: ["Majelis Tarjih Muhammadiyah", "tarjih.or.id"], pwmu: ["PWMU Muhammadiyah Jatim", "pwmu.co"], nu: ["NU Online", "nu.or.id"],
  tbi: ["Tebuireng Online", "tebuireng.online"], lirboyo: ["Pondok Lirboyo", "lirboyo.net"], mui: ["MUI", "mui.or.id"], dmi: ["Dewan Masjid Indonesia", "dmi.or.id"],
};
export const KAT = [["", "Terkini"], ["ibadah", "Ibadah"], ["doa", "Doa & Dzikir"], ["quran", "Al-Qur'an & Hadits"], ["hikmah", "Hikmah"], ["khutbah", "Khutbah"], ["keluarga", "Keluarga"]];
const NAMA_KAT = Object.fromEntries(KAT.filter(k => k[0]));
const namaSumber = a => (SUMBER[a.s] || [a.s || "Sumber"])[0];
const situs = a => { try { return new URL(a.u).hostname.replace(/^www\./, ""); } catch (e) { return (SUMBER[a.s] || [])[1] || ""; } };

// ---------- data: satu dokumen, disimpan juga di HP agar langsung tampil ----------
const KUNCI = "mq:artikel", SIMPAN = "mq:artikelSimpan";
const A = { l: null, mulai: false, lepas: null, siap: false };
const bacaLokal = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
function mulai() {
  if (A.mulai) return; A.mulai = true;
  const c = bacaLokal(KUNCI, null); if (c && Array.isArray(c.item)) A.l = c.item;
  let coba = 0;
  const pasang = () => {
    if (!fbSiap()) { if (++coba < 40) setTimeout(pasang, 1500); else A.siap = true; return; }
    try { A.lepas && A.lepas(); } catch (e) { }
    A.lepas = dengarDoc("artikel", "daftar", (d, e) => {
      A.siap = true;
      if (!e && d && Array.isArray(d.item)) { A.l = d.item; try { localStorage.setItem(KUNCI, JSON.stringify({ item: d.item, ts: d.ts || Date.now() })); } catch (x) { } }
      segarkanTampilan();
    });
  };
  pasang();
  setTimeout(() => { if (!A.siap) { A.siap = true; segarkanTampilan(); } }, 9000);
}
export function daftarArtikel() { mulai(); return A.l || []; }
const sedangMuat = () => !A.l && !A.siap;
const tersimpan = () => bacaLokal(SIMPAN, []);
const adaSimpan = i => tersimpan().some(x => x.i === i);
function aturSimpan(a) {
  const l = tersimpan(), ada = l.some(x => x.i === a.i), baru = ada ? l.filter(x => x.i !== a.i) : [{ ...a }, ...l].slice(0, 100);
  try { localStorage.setItem(SIMPAN, JSON.stringify(baru)); } catch (e) { }
  toast(ada ? "Dihapus dari Tersimpan" : "Artikel disimpan"); segarkanTampilan();
}
const cari = i => daftarArtikel().find(x => x.i === i) || tersimpan().find(x => x.i === i);

// ---------- terkait: kata penting yang sama di judul + kategori sama, utamakan lembaga lain ----------
const STOP = new Set("yang dan dari untuk dengan dalam pada atau karena agar bagi oleh juga akan adalah sebagai tentang kepada para serta antara menjadi bukan hanya lebih telah sudah masih bisa dapat harus ketika saat setelah sebelum hingga sampai antara begini begitu inilah itulah berikut simak cara hukum makna arti sebuah seorang kita kami mereka anda tidak jangan apakah bagaimana mengapa kenapa doa bacaan lengkap latin artinya beserta serta sehari hari".split(" "));
const kata = t => new Set(String(t || "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9\u00C0-\u024F\s-]/g, " ").split(/[\s-]+/).filter(w => w.length >= 4 && !STOP.has(w)));
function skor(a, b) { let n = 0; const kb = kata(b.j); kata(a.j).forEach(w => kb.has(w) && (n += 2)); return n; }
export function terkait(a, n = 6) {
  return daftarArtikel().filter(x => x.i !== a.i).map(x => ({ x, v: skor(a, x) + (x.k === a.k ? 1 : 0) + (x.s !== a.s ? .4 : 0) }))
    .filter(o => o.v >= 1).sort((p, q) => q.v - p.v || q.x.t - p.x.t).slice(0, n).map(o => o.x);
}
// dipakai halaman doa: artikel yang memuat kata penting dari judul doa (minimal satu kata sama)
export function terkaitTeks(teks, n = 2) {
  const kk = kata(teks); if (!kk.size) return [];
  return daftarArtikel().map(x => { let v = 0; const kx = kata(x.j); kk.forEach(w => kx.has(w) && (v += 2)); return { x, v: v + (x.k === "doa" ? 1 : 0) }; })
    .filter(o => o.v >= 2).sort((p, q) => q.v - p.v || q.x.t - p.x.t).slice(0, n).map(o => o.x);
}

// ---------- waktu ----------
function tgl(t) {
  try {
    const d = new Date(t), hari = s => new Date(s).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }), kini = Date.now();
    if (hari(t) === hari(kini)) { const j = Math.floor((kini - t) / 36e5); return j >= 1 ? `${j} jam lalu` : "Baru saja"; }
    if (hari(t) === hari(kini - 864e5)) return "Kemarin";
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  } catch (e) { return ""; }
}

// ---------- sampul buatan aplikasi: pola geometri Islam per kategori ----------
const PAL = {
  ibadah: ["#0F4F4A", "#1B7A70", "moon", "bintang"], doa: ["#0E4A30", "#1D7449", "doa", "lingkar"], quran: ["#55381A", "#8A6430", "quran", "heks"],
  hikmah: ["#22335E", "#3B5395", "sparkle", "belah"], khutbah: ["#5A2230", "#8C3849", "megaphone", "lengkung"], keluarga: ["#552A4B", "#87487A", "users", "daun"],
};
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function pola(jenis, W, H, T, ox, oy) {
  const d = [], f = v => +v.toFixed(1);
  for (let y = -T + oy; y < H + T; y += T) for (let x = -T + ox; x < W + T; x += T) {
    const cx = x + T / 2, cy = y + T / 2, r = T * .3, q = r * 1.414;
    if (jenis === "bintang") d.push(`M${f(cx - r)} ${f(cy - r)}h${f(2 * r)}v${f(2 * r)}h${f(-2 * r)}zM${f(cx)} ${f(cy - q)}L${f(cx + q)} ${f(cy)}L${f(cx)} ${f(cy + q)}L${f(cx - q)} ${f(cy)}z`);
    else if (jenis === "lingkar") { const R = T / 2; d.push(`M${f(x + T)} ${f(cy)}a${f(R)} ${f(R)} 0 1 0 ${f(-T)} 0a${f(R)} ${f(R)} 0 1 0 ${f(T)} 0M${f(cx + R)} ${f(y)}a${f(R)} ${f(R)} 0 1 0 ${f(-T)} 0a${f(R)} ${f(R)} 0 1 0 ${f(T)} 0`); }
    else if (jenis === "heks") { const g = (Math.round((y - oy) / T) % 2) * T / 2, a = T * .36; d.push(`M${f(cx + g)} ${f(cy - a)}l${f(a * .866)} ${f(a / 2)}v${f(a)}l${f(-a * .866)} ${f(a / 2)}l${f(-a * .866)} ${f(-a / 2)}v${f(-a)}z`); }
    else if (jenis === "belah") d.push(`M${f(x)} ${f(cy)}L${f(cx)} ${f(y)}L${f(x + T)} ${f(cy)}L${f(cx)} ${f(y + T)}zM${f(cx)} ${f(cy - T * .14)}L${f(cx + T * .14)} ${f(cy)}L${f(cx)} ${f(cy + T * .14)}L${f(cx - T * .14)} ${f(cy)}z`);
    else if (jenis === "lengkung") d.push(`M${f(x + T * .12)} ${f(y + T)}V${f(y + T * .5)}Q${f(x + T * .12)} ${f(y + T * .06)} ${f(cx)} ${f(y + T * .02)}Q${f(x + T * .88)} ${f(y + T * .06)} ${f(x + T * .88)} ${f(y + T * .5)}V${f(y + T)}`);
    else { const k = T * .2; d.push(`M${f(cx)} ${f(cy - k)}a${f(k)} ${f(k)} 0 1 1 0 ${f(2 * k)}a${f(k)} ${f(k)} 0 1 1 0 ${f(-2 * k)}M${f(cx - k)} ${f(cy)}a${f(k)} ${f(k)} 0 1 1 ${f(2 * k)} 0a${f(k)} ${f(k)} 0 1 1 ${f(-2 * k)} 0`); }
  }
  return d.join("");
}
const _cv = new Map();
export function Sampul({ a, bentuk = "lebar", label = true }) {
  const [c1, c2, ic, jp] = PAL[a.k] || PAL.hikmah, h = hash(a.i), kotak = bentuk === "kotak";
  const W = kotak ? 100 : 160, H = kotak ? 100 : 90, T = kotak ? 22 : 20;
  const mx = kotak ? 50 : 112 + (h % 22), my = kotak ? 50 : 38 + ((h >> 5) % 16), R = kotak ? 21 : 30;
  const k = a.i + bentuk; let d = _cv.get(k); if (!d) { d = pola(jp, W, H, T, h % T, (h >> 8) % T); if (_cv.size > 400) _cv.clear(); _cv.set(k, d); }
  return html`<span class=${"ar-cv " + bentuk} aria-hidden="true">
    <svg viewBox=${`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice"><rect width=${W} height=${H} fill=${c1} />
      <circle cx=${kotak ? -6 : 18} cy=${kotak ? 108 : 96} r=${kotak ? 58 : 70} fill=${c2} opacity=".55" />
      <path d=${d} fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".75" />
      <circle cx=${mx} cy=${my} r=${R + 7} fill=${c1} opacity=".55" /><circle cx=${mx} cy=${my} r=${R + 3} fill="none" stroke="#E9C46A" stroke-opacity=".75" stroke-width=".9" />
      <circle cx=${mx} cy=${my} r=${R} fill=${c2} /><circle cx=${mx} cy=${my} r=${R - 4} fill="none" stroke="#E9C46A" stroke-opacity=".45" stroke-width=".5" stroke-dasharray="1.6 1.6" /></svg>
    <span class="ar-cv-ic" style=${`left:${mx / W * 100}%;top:${my / H * 100}%`}><${Icon} n=${ic} s=${kotak ? 26 : 34} c="#F6E3A8" w=${1.7} /></span>
    ${label && !kotak ? html`<span class="ar-cv-src">${namaSumber(a)}</span>` : null}</span>`;
}

// ---------- komponen daftar ----------
const buka = a => nav.go("artikelBaca", { i: a.i });
export function ArtikelItem({ a, kecil }) {
  return html`<button type="button" class=${"ar-it" + (kecil ? " kecil" : "")} onClick=${() => buka(a)}>
    <${Sampul} a=${a} bentuk="kotak" />
    <span class="ar-it-t"><small><b>${namaSumber(a)}</b> · ${NAMA_KAT[a.k] || "Artikel"}</small><span class="ar-judul">${a.j}</span><time>${tgl(a.t)}</time></span></button>`;
}
function ArtikelUtama({ a }) {
  return html`<button type="button" class="ar-utama" onClick=${() => buka(a)}><${Sampul} a=${a} />
    <span class="ar-utama-t"><small>${NAMA_KAT[a.k] || "Artikel"} · ${tgl(a.t)}</small><span>${a.j}</span></span></button>`;
}
function Chips({ v, set, simpan }) {
  const l = simpan ? [...KAT, ["simpan", "Tersimpan"]] : KAT;
  return html`<div class="ar-chips" role="tablist">${l.map(([id, t]) => html`<button type="button" role="tab" aria-selected=${v === id} class=${v === id ? "on" : ""} onClick=${() => set(id)}>${t}</button>`)}</div>`;
}
function Pemuat({ onLagi }) {
  const r = useRef(null);
  useEffect(() => { const el = r.current; if (!el || typeof IntersectionObserver === "undefined") return; const io = new IntersectionObserver(e => e[0].isIntersecting && onLagi(), { rootMargin: "300px" }); io.observe(el); return () => io.disconnect(); }, [onLagi]);
  return html`<div ref=${r} class="ar-pemuat" aria-hidden="true"></div>`;
}

// ---------- Beranda: di bawah kartu penyemangat dkk., bergulir seperti NU Online ----------
export function ArtikelBeranda() {
  useApp();
  const [k, setK] = useState(""), [n, setN] = useState(8), l = daftarArtikel().filter(a => !k || a.k === k), maks = 30;
  if (sedangMuat()) return html`<section class="card ar-sec"><div class="ar-sec-h"><h3>Artikel Islami</h3></div><${Kerangka} n=${3} /></section>`;
  if (!daftarArtikel().length) return null;
  const tampil = l.slice(0, Math.min(n, maks));
  return html`<section class="card ar-sec" aria-label="Artikel Islami">
    <div class="ar-sec-h"><h3>Artikel Islami</h3><button type="button" class="link" onClick=${() => nav.go("artikel")}>Lihat semua</button></div>
    <p class="ar-sec-p">Bacaan pilihan dari Kemenag, Muhammadiyah, pesantren NU, dan lembaga Islam resmi lainnya.</p>
    <${Chips} v=${k} set=${v => { setK(v); setN(8); }} />
    ${tampil.length ? html`<${ArtikelUtama} a=${tampil[0]} /><div class="ar-list">${tampil.slice(1).map(a => html`<${ArtikelItem} a=${a} key=${a.i} />`)}</div>`
      : html`<p class="ar-kosong">Belum ada artikel di kategori ini.</p>`}
    ${l.length > tampil.length && tampil.length < maks ? html`<${Pemuat} onLagi=${() => setN(x => x + 8)} />` : null}
    ${tampil.length >= Math.min(maks, l.length) && l.length ? html`<button type="button" class="ar-semua" onClick=${() => nav.go("artikel", k ? { k } : {})}>Lihat semua artikel<${Icon} n="right" s=${16} /></button>` : null}
  </section>`;
}

// ---------- layar daftar ----------
export function Artikel({ k: awal = "" }) {
  useApp();
  const [k, setK] = useState(awal), [q, setQ] = useState(""), [n, setN] = useState(20);
  const kunci = q.trim().toLowerCase(), sumber = k === "simpan" ? tersimpan() : daftarArtikel();
  const l = sumber.filter(a => (!k || k === "simpan" || a.k === k) && (!kunci || `${a.j} ${namaSumber(a)} ${NAMA_KAT[a.k] || ""}`.toLowerCase().includes(kunci)));
  const tampil = l.slice(0, n);
  return html`<${SubHeader} title="Artikel Islami" sub="Dari lembaga Islam resmi" />
    <div class="wrap ar-wrap">
      <${SearchBox} value=${q} onInput=${setQ} ph="Cari artikel" />
      <${Chips} v=${k} set=${v => { setK(v); setN(20); }} simpan />
      ${sedangMuat() && k !== "simpan" ? html`<div class="card"><${Kerangka} n=${4} /></div>`
        : !tampil.length ? html`<div class="card ar-kosong-k"><${Icon} n=${k === "simpan" ? "bookmark" : "search"} s=${28} c="#9AB0A5" /><p>${k === "simpan" ? "Belum ada artikel tersimpan. Ketuk Simpan di halaman artikel." : kunci ? "Tidak ada artikel yang cocok." : "Belum ada artikel di kategori ini."}</p></div>`
        : html`<div class="card ar-card">${!kunci && k !== "simpan" ? html`<${ArtikelUtama} a=${tampil[0]} />` : null}
            <div class="ar-list">${(kunci || k === "simpan" ? tampil : tampil.slice(1)).map(a => html`<${ArtikelItem} a=${a} key=${a.i} />`)}</div>
            ${l.length > tampil.length ? html`<${Pemuat} onLagi=${() => setN(x => x + 20)} />` : null}</div>`}
      <p class="ar-catatan">Artikel ditulis dan dimiliki lembaga sumbernya. MuawanahQu hanya menampilkan judul dan tautannya.</p>
    </div>`;
}

// ---------- layar satu artikel ----------
async function bagikan(a) {
  const teks = `${a.j}\n(${namaSumber(a)})\n${a.u}`;
  try { if (navigator.share) { await navigator.share({ title: a.j, text: `${a.j} (${namaSumber(a)})`, url: a.u }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(teks); toast("Tautan disalin"); } catch (e) { toast("Tautan: " + a.u); }
}
export function bukaSitus(a) { try { window.open(a.u, "_blank", "noopener,noreferrer"); } catch (e) { location.href = a.u; } }
export function ArtikelBaca({ i }) {
  useApp();
  const a = cari(i);
  if (!a) return html`<${SubHeader} title="Artikel" /><div class="wrap">${sedangMuat() ? html`<div class="card"><${Kerangka} n=${3} /></div>` : html`<div class="card ar-kosong-k"><p>Artikel ini sudah tidak ada di daftar.</p><${Btn} onClick=${() => nav.go("artikel")}>Lihat artikel lain</${Btn}></div>`}</div>`;
  const simpan = adaSimpan(a.i), tk = terkait(a);
  return html`<${SubHeader} title=${NAMA_KAT[a.k] || "Artikel"} sub=${namaSumber(a)} right=${html`<button type="button" class="sub-ib" aria-label="Bagikan" onClick=${() => bagikan(a)}><${Icon} n="share" s=${20} /></button>`} />
    <div class="wrap ar-baca">
      <${Sampul} a=${a} bentuk="lebar besar" />
      <h1 class="ar-h1">${a.j}</h1>
      <p class="ar-meta"><span class="ar-src"><${Icon} n="globe" s=${14} />${namaSumber(a)}</span><span>${situs(a)}</span><span>${tgl(a.t)}</span></p>
      <${Btn} onClick=${() => bukaSitus(a)}><${Icon} n="bookopen" s=${18} /> Baca artikel</${Btn}>
      <p class="ar-ket">Artikel dibuka dari situs resmi ${namaSumber(a)}. Tutup jendela baca untuk kembali ke aplikasi.</p>
      <div class="ar-aksi">
        <button type="button" class=${simpan ? "on" : ""} onClick=${() => aturSimpan(a)}><${Icon} n=${simpan ? "bookmark2" : "bookmark"} s=${18} />${simpan ? "Tersimpan" : "Simpan"}</button>
        <button type="button" onClick=${() => bagikan(a)}><${Icon} n="share" s=${18} />Bagikan</button>
      </div>
      ${tk.length ? html`<${Card} title="Artikel terkait" cls="ar-card"><div class="ar-list">${tk.map(x => html`<${ArtikelItem} a=${x} key=${x.i} />`)}</div></${Card}>` : null}
    </div>`;
}

// ---------- halaman doa: artikel terkait (bila ada kata yang sama) ----------
export function ArtikelDiDoa({ judul }) {
  useApp();
  const l = terkaitTeks(judul, 2); if (!l.length) return null;
  return html`<div class="ar-doa"><span class="ar-doa-h">Artikel terkait</span>${l.map(a => html`<${ArtikelItem} a=${a} kecil key=${a.i} />`)}</div>`;
}
