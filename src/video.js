// v8.6 Video Islami (keputusan pengguna 18 Des 2026: seperti bagian Video NU Online, letak di Beranda tepat di atas
// Artikel Islami). Daftar video terbaru dari channel YouTube lembaga resmi (NU Online, Suara Muhammadiyah TV, Tebuireng,
// Pondok Lirboyo, Sidogiri TV) diambil server (tools/artikel/video.mjs → mk_video/daftar). Admin bisa menambah video
// (tempel tautan YouTube) & menyembunyikan video → mk_video/manual {item, sembunyi, ts}. Video diputar dari
// youtube-nocookie hanya saat diketuk (tidak memutar sendiri, hemat kuota). Semua akun & tamu, tanpa notifikasi.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Btn, Kerangka, Sheet, Field, Confirm } from "./ui.js";
import { segarkanTampilan, toast } from "./store.js";
import { dengarDoc, fbSiap, tulisDoc } from "./cloud.js";
import { KAT, NAMA_KAT, warnaKat, tgl, Pemuat, bolehTambahArtikel } from "./artikel.js";

export const SUMBER_V = { nu: "NU Online", smtv: "Suara Muhammadiyah TV", tbi: "Tebuireng", lirboyo: "Pondok Lirboyo", sidogiri: "Sidogiri TV", uah: "Ustadz Adi Hidayat", uas: "Ustadz Abdul Somad", gusbaha: "Gus Baha · Santri Gayeng", khalid: "Ustadz Khalid Basalamah", qs: "Quraish Shihab", buya: "Buya Yahya · Al-Bahjah TV", admin: "Pilihan pondok" };
export const namaSumber = v => v.sn || SUMBER_V[v.s] || "YouTube";
const sampul = i => `https://i.ytimg.com/vi/${i}/mqdefault.jpg`;

// ---------- data: dua dokumen, disimpan juga di HP agar langsung tampil ----------
const V = { l: null, m: { item: [], sembunyi: [] }, mulai: false, siap: false, g: null };
const baca = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
function mulai() {
  if (V.mulai) return; V.mulai = true;
  const c = baca("mq:video", null); if (c && Array.isArray(c.item)) V.l = c.item;
  const cm = baca("mq:videoManual", null); if (cm) V.m = { item: cm.item || [], sembunyi: cm.sembunyi || [] };
  let coba = 0;
  const pasang = () => {
    if (!fbSiap()) { if (++coba < 40) setTimeout(pasang, 1500); else { V.siap = true; segarkanTampilan(); } return; }
    dengarDoc("video", "daftar", (d, e) => { V.siap = true; if (!e && d && Array.isArray(d.item)) { V.l = d.item; V.g = null; try { localStorage.setItem("mq:video", JSON.stringify({ item: d.item })); } catch (x) { } } segarkanTampilan(); });
    dengarDoc("video", "manual", (d, e) => { if (e) return; V.m = { item: (d && d.item) || [], sembunyi: (d && d.sembunyi) || [] }; V.g = null; try { localStorage.setItem("mq:videoManual", JSON.stringify(V.m)); } catch (x) { } segarkanTampilan(); });
  };
  pasang();
  setTimeout(() => { if (!V.siap) { V.siap = true; segarkanTampilan(); } }, 9000);
}
export function daftarVideo() {
  mulai(); const l = V.l || [];
  if (!V.g || V.g.l !== l || V.g.m !== V.m) {
    const sem = new Set(V.m.sembunyi), ada = new Set();
    const v = [...V.m.item, ...l].filter(x => !sem.has(x.i) && !ada.has(x.i) && ada.add(x.i)).sort((a, b) => b.t - a.t);
    V.g = { l, m: V.m, v };
  }
  return V.g.v;
}
const sedangMuat = () => !V.l && !V.siap;
async function simpanManual(m) {
  const v = { item: m.item.slice(0, 200), sembunyi: m.sembunyi.slice(-400), ts: Date.now() };
  if (fbSiap()) await tulisDoc("video", "manual", v);
  V.m = { item: v.item, sembunyi: v.sembunyi }; V.g = null; try { localStorage.setItem("mq:videoManual", JSON.stringify(V.m)); } catch (e) { } segarkanTampilan();
}
// id video dari tautan YouTube (watch?v=, youtu.be/, shorts/, embed/, live/)
export function idYoutube(u) {
  const s = String(u || "").trim();
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m && /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)/.test((s.match(/^https?:\/\/([^/]+)/) || [])[1] || "") ? m[1] : "";
}

// ---------- kartu & bagian Beranda ----------
function KartuV({ v, lebar }) {
  return html`<button type="button" class=${"vd-k" + (lebar ? " lebar" : "")} onClick=${() => nav.go("videoTonton", { i: v.i })}>
    <span class="vd-img"><img src=${sampul(v.i)} alt="" loading="lazy" referrerpolicy="no-referrer" onError=${e => { e.currentTarget.style.visibility = "hidden"; }} /><i class="vd-play"><${Icon} n="play" s=${18} w=${2.6} /></i></span>
    <span class="vd-t"><small><i class="ar-dot" style=${`background:${warnaKat(v.k)}`}></i>${NAMA_KAT[v.k] || "Kajian"}</small><b>${v.j}</b><time>${namaSumber(v)} · ${tgl(v.t)}</time></span></button>`;
}
// Beranda: 10 terbaru tapi maks. 2 per channel dulu, agar satu channel yang rajin unggah tidak memenuhi rak
function campur(l, n = 10, per = 2) {
  const hit = {}, a = [], sisa = [];
  for (const v of l) ((hit[v.s] = (hit[v.s] || 0) + 1) <= per ? a : sisa).push(v);
  return a.concat(sisa).slice(0, n);
}
export function VideoBeranda() {
  useApp();
  const l = daftarVideo();
  if (sedangMuat()) return html`<section class="card vd-sec"><div class="ar-sec-h"><h3>Video Islami</h3></div><${Kerangka} n=${2} /></section>`;
  if (!l.length) return null;
  return html`<section class="card vd-sec" aria-label="Video Islami">
    <div class="ar-sec-h"><h3>Video Islami</h3><button type="button" class="link" onClick=${() => nav.go("video")}>Lihat semua</button></div>
    <div class="vd-rak">${campur(l).map(v => html`<${KartuV} v=${v} key=${v.i} />`)}</div>
  </section>`;
}

// ---------- layar semua video ----------
function TambahVideo({ open, onClose }) {
  const [u, setU] = useState(""), [j, setJ] = useState(""), [k, setK] = useState("hikmah"), [sn, setSn] = useState(""), [sibuk, setSibuk] = useState(false);
  const id = idYoutube(u);
  const isiOtomatis = async url => {
    const i = idYoutube(url); if (!i || j) return;
    try { const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + i)); if (r.ok) { const d = await r.json(); if (d.title) setJ(String(d.title).slice(0, 160)); if (d.author_name) setSn(String(d.author_name).slice(0, 60)); } } catch (e) { }
  };
  const kirim = async () => {
    if (!id) { toast("Tempel tautan video YouTube"); return; }
    if (j.trim().length < 5) { toast("Tulis judul video"); return; }
    if (daftarVideo().some(x => x.i === id)) { toast("Video ini sudah ada"); return; }
    setSibuk(true);
    try {
      await simpanManual({ item: [{ i: id, j: j.trim().slice(0, 160), s: "admin", ...(sn.trim() ? { sn: sn.trim().slice(0, 60) } : {}), k, t: Date.now(), m: 1 }, ...V.m.item], sembunyi: V.m.sembunyi.filter(x => x !== id) });
      toast("Video ditambahkan", "ok"); setU(""); setJ(""); setSn(""); onClose();
    } catch (e) { toast("Gagal menyimpan. Periksa sinyal lalu coba lagi."); }
    setSibuk(false);
  };
  return html`<${Sheet} open=${open} title="Tambah video" onClose=${onClose}>
    <p class="small" style="margin:0 2px 12px">Tempel tautan video YouTube. Pilih video dari lembaga Islam terpercaya.</p>
    <${Field} label="Tautan YouTube" hint=${u.trim() && !id ? "Tautan belum dikenali sebagai video YouTube." : ""}><input class="in" type="url" inputmode="url" value=${u} onInput=${e => { setU(e.target.value); isiOtomatis(e.target.value); }} placeholder="https://youtu.be/…" /></${Field}>
    ${id ? html`<img class="vd-pra" src=${sampul(id)} alt="" referrerpolicy="no-referrer" />` : null}
    <${Field} label="Judul video"><input class="in" value=${j} maxlength="160" onInput=${e => setJ(e.target.value)} /></${Field}>
    <${Field} label="Nama channel (boleh kosong)"><input class="in" value=${sn} maxlength="60" onInput=${e => setSn(e.target.value)} placeholder="Pilihan pondok" /></${Field}>
    <${Field} label="Kategori"><select class="in" value=${k} onChange=${e => setK(e.target.value)}>${KAT.filter(x => x[0]).map(([v, n]) => html`<option value=${v}>${n}</option>`)}</select></${Field}>
    <${Btn} onClick=${kirim} disabled=${sibuk}>${sibuk ? "Menyimpan…" : "Tambahkan"}</${Btn}>
  </${Sheet}>`;
}
export function VideoSemua() {
  useApp();
  const [k, setK] = useState(""), [n, setN] = useState(16), [tambah, setTambah] = useState(false);
  const semua = daftarVideo(), jml = {}; semua.forEach(v => (jml[v.k] = (jml[v.k] || 0) + 1));
  const l = semua.filter(v => !k || v.k === k), tampil = l.slice(0, n);
  const chip = KAT.filter(([id]) => !id || jml[id] || id === k);
  return html`<${SubHeader} title="Video Islami" sub="Dari lembaga Islam resmi" right=${bolehTambahArtikel() ? html`<button type="button" class="sub-ib" aria-label="Tambah video" onClick=${() => setTambah(true)}><${Icon} n="plus" s=${22} /></button>` : null} />
    <div class="wrap ar-wrap">
      <div class="ar-chips" role="tablist">${chip.map(([id, t]) => html`<button type="button" role="tab" aria-selected=${k === id} class=${k === id ? "on" : ""} onClick=${() => { setK(id); setN(16); }}>${id ? html`<i class="ar-dot" style=${`background:${warnaKat(id)}`}></i>` : null}${id ? t : "Terbaru"}</button>`)}</div>
      ${sedangMuat() ? html`<div class="card"><${Kerangka} n=${4} /></div>`
        : !l.length ? html`<div class="card ar-kosong-k"><${Icon} n="play" s=${28} c="#9AB0A5" /><p>Belum ada video. Video baru diambil otomatis tiap 3 jam.</p></div>`
        : html`<div class="vd-grid">${tampil.map(v => html`<${KartuV} v=${v} lebar key=${v.i} />`)}</div>${l.length > tampil.length ? html`<${Pemuat} onLagi=${() => setN(x => x + 16)} />` : null}`}
      <p class="ar-catatan">Video milik channel YouTube lembaga sumbernya dan diputar dari YouTube. Iklan YouTube kadang muncul.</p>
      ${bolehTambahArtikel() ? html`<${TambahVideo} open=${tambah} onClose=${() => setTambah(false)} />` : null}
    </div>`;
}

// ---------- layar tonton ----------
async function bagikan(v) {
  const u = "https://youtu.be/" + v.i;
  try { if (navigator.share) { await navigator.share({ title: v.j, text: `${v.j} (${namaSumber(v)})`, url: u }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(`${v.j}\n${u}`); toast("Tautan disalin"); } catch (e) { toast("Tautan: " + u); }
}
export function VideoTonton({ i }) {
  useApp();
  const [hapus, setHapus] = useState(false);
  const semua = daftarVideo(), v = semua.find(x => x.i === i);
  if (!v) return html`<${SubHeader} title="Video" /><div class="wrap">${sedangMuat() ? html`<div class="card"><${Kerangka} n=${3} /></div>` : html`<div class="card ar-kosong-k"><p>Video ini sudah tidak ada di daftar.</p><${Btn} onClick=${() => nav.go("video")}>Lihat video lain</${Btn}></div>`}</div>`;
  const lain = semua.filter(x => x.i !== i).sort((a, b) => (b.k === v.k) - (a.k === v.k) || b.t - a.t).slice(0, 8);
  const admin = bolehTambahArtikel();
  return html`<${SubHeader} title=${NAMA_KAT[v.k] || "Video"} sub=${namaSumber(v)} right=${html`<button type="button" class="sub-ib" aria-label="Bagikan" onClick=${() => bagikan(v)}><${Icon} n="share" s=${20} /></button>`} />
    <div class="wrap ar-baca vd-baca">
      <div class="vd-pemutar" key=${v.i}><iframe src=${`https://www.youtube-nocookie.com/embed/${v.i}?autoplay=1&rel=0&playsinline=1&modestbranding=1`} title=${v.j} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
      <h1 class="ar-h1 vd-h1">${v.j}</h1>
      <p class="ar-meta"><span class="ar-src"><${Icon} n="play" s=${14} />${namaSumber(v)}</span><span>${tgl(v.t)}</span></p>
      <div class="ar-aksi">
        <button type="button" onClick=${() => bagikan(v)}><${Icon} n="share" s=${18} />Bagikan</button>
        <button type="button" onClick=${() => { try { window.open("https://www.youtube.com/watch?v=" + v.i, "_blank", "noopener,noreferrer"); } catch (e) { } }}><${Icon} n="globe" s=${18} />Buka di YouTube</button>
      </div>
      ${admin ? html`<button type="button" class="ar-hapus" onClick=${() => setHapus(true)}><${Icon} n="trash" s=${16} />${v.m ? "Hapus dari daftar video" : "Sembunyikan video ini"}</button>
        <${Confirm} open=${hapus} title=${v.m ? "Hapus video ini dari daftar?" : "Sembunyikan video ini?"} text="Video tidak lagi tampil untuk semua akun." yes=${v.m ? "Hapus" : "Sembunyikan"} danger onYes=${async () => { setHapus(false); try { await simpanManual(v.m ? { item: V.m.item.filter(x => x.i !== v.i), sembunyi: V.m.sembunyi } : { item: V.m.item, sembunyi: [...V.m.sembunyi, v.i] }); toast("Video disembunyikan"); nav.back(); } catch (e) { toast("Gagal menyimpan"); } }} onNo=${() => setHapus(false)} />` : null}
      ${lain.length ? html`<section class="card ar-card"><h4 class="ar-sub">Video lainnya</h4><div class="vd-grid">${lain.map(x => html`<${KartuV} v=${x} lebar key=${x.i} />`)}</div></section>` : null}
    </div>`;
}
