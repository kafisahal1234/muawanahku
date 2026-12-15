// v6.80 Buku PDF asli di menu Buku Iqra & Tajwid (keputusan pengguna 15 Des 2026: "Masukkan pdf nya ke aplikasi … Asli PDF").
// PDF ditampilkan APA ADANYA (halaman asli, logo & nama penyusun tidak diubah). Berkas TIDAK ditaruh di repo/kode aplikasi
// (repo publik → siapa pun bisa mengunduh; sebagian PDF karya lembaga lain, lihat catatan v6.78 di CLAUDE.md). Sebagai gantinya
// Admin/pimpinan mengunggah dari aplikasi ke Cloud Storage (buku/<id>.pdf + sampul buku/<id>.jpg, aturan storage.rules: hanya
// akun pondok yang bisa membaca), daftarnya di kalender/setelan.bukuPdf = [{id, menu: "iqra"|"tajwid", judul, url, sampul, b, hal, oleh, ts}].
// Tamu tidak melihat rak PDF. Dibaca dengan pdf.js (vendor) — halaman digambar saat mendekati layar, yang jauh dilepas (hemat memori).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Btn, Sheet, Field, Confirm, Kerangka } from "./ui.js";
import { S, put, toast, uid } from "./store.js";
import { me } from "./common.js";
import { unggahBesar, hapusBerkas } from "./cloud.js";
import { muatPDF } from "./berkas.js";

const PENGELOLA = ["admin", "mudir", "wadir_tahfidz", "wadir_kurikulum"];
const MAKS = 40 * 1024 * 1024;
const NAMA_MENU = { iqra: "Buku Iqra", tajwid: "Tajwid" };
export const bolehKelolaBuku = () => { const m = nav.user && nav.user.kind === "staff" && me(); return !!m && (m.roles || []).some(r => PENGELOLA.includes(r)); };
const setelanKal = () => (S.data.kalender || {}).setelan || {};
const semuaBuku = () => (Array.isArray(setelanKal().bukuPdf) ? setelanKal().bukuPdf : []);
export const daftarBuku = menu => semuaBuku().filter(b => b.menu === menu);
const simpanDaftar = l => put("kalender", "setelan", { ...setelanKal(), bukuPdf: l });
const mb = b => (b >= 10485760 ? Math.round(b / 1048576) : (b / 1048576).toFixed(1).replace(".", ",")) + " MB";
const judulDari = f => (f.name || "Buku").replace(/\.pdf$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
const pesanGagal = e => {
  const k = (e && (e.code || e.message)) || "";
  if (k === "offline") return "Tidak ada internet. Sambungkan internet lalu coba lagi.";
  if (k === "storage") return "Penyimpanan berkas belum aktif. Pastikan Fitur paket Blaze menyala (Akun → Notifikasi).";
  if (/unauthorized|permission/i.test(k)) return "Ditolak server. Aturan Storage terbaru belum di-Publish di Firebase Console.";
  return "Unggah gagal. Coba lagi saat sinyal lebih baik.";
};

// sampul (halaman 1) + jumlah halaman, dibaca di HP dari berkas yang dipilih
async function bacaBerkasPdf(file) {
  const pdfjs = await muatPDF(), tugas = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }), doc = await tugas.promise;
  try {
    const pg = await doc.getPage(1), v0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 360 / v0.width });
    const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: x, viewport: vp }).promise;
    const sampul = await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.78));
    return { hal: doc.numPages, sampul, pratinjau: URL.createObjectURL(sampul) };
  } finally { tugas.destroy(); }
}

const tersimpan = new Map(); // url → true bila sudah ada di simpanan HP (service worker)
function useTersimpan(l) {
  const [, setV] = useState(0);
  useEffect(() => { if (!window.caches) return; let hidup = true;
    caches.open("mk-berkas-v1").then(c => Promise.all(l.map(b => c.match(b.url, { ignoreVary: true }).then(r => { const a = !!r; if (tersimpan.get(b.url) !== a) { tersimpan.set(b.url, a); return 1; } })))).then(r => { if (hidup && r.some(Boolean)) setV(v => v + 1); }).catch(() => { });
    return () => { hidup = false; }; }, [l.map(b => b.url).join()]);
}

// ---------- rak PDF di layar menu (Tajwid / Buku Iqra) ----------
export function RakPdf({ menu }) {
  useApp();
  const inp = useRef(), [baru, setBaru] = useState(null), [atur, setAtur] = useState(null), [hapus, setHapus] = useState(null);
  const l = nav.user && nav.user.kind !== "tamu" ? daftarBuku(menu) : [], kelola = bolehKelolaBuku();
  useTersimpan(l);
  if (!nav.user || nav.user.kind === "tamu" || (!l.length && !kelola)) return null;
  const pilihBerkas = async e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) return toast("Pilih berkas PDF.", "err");
    if (f.size > MAKS) return toast(`Berkas terlalu besar (${mb(f.size)}). Maksimal 40 MB.`, "err");
    setBaru({ f, judul: judulDari(f), baca: true });
    try { const r = await bacaBerkasPdf(f); setBaru(b => b && b.f === f ? { ...b, ...r, baca: false } : b); }
    catch (er) { console.warn("bacaBerkasPdf", er); setBaru(null); toast("PDF tidak bisa dibaca. Pastikan berkasnya tidak rusak atau berkata sandi.", "err"); }
  };
  const unggah = async () => {
    const b = baru; if (!b || b.baca || b.jalan) return; const judul = (b.judul || "").trim(); if (!judul) return toast("Isi judul buku.", "err");
    setBaru({ ...b, jalan: true, p: 0 });
    try {
      const id = uid("bk");
      const url = await unggahBesar(`buku/${id}.pdf`, b.f, "application/pdf", p => setBaru(x => x && { ...x, p: p * 0.96 }));
      const sampul = await unggahBesar(`buku/${id}.jpg`, b.sampul, "image/jpeg");
      if (!(await simpanDaftar([...semuaBuku(), { id, menu, judul: judul.slice(0, 120), url, sampul, b: b.f.size, hal: b.hal, oleh: me().id, ts: Date.now() }]))) throw new Error("simpan");
      if (b.pratinjau) URL.revokeObjectURL(b.pratinjau);
      setBaru(null); toast("Buku ditambahkan untuk semua akun pondok");
    } catch (e) { setBaru(x => x && { ...x, jalan: false }); toast(pesanGagal(e), "err"); }
  };
  const ubah = async (b, perubahan) => { const l2 = semuaBuku().map(x => (x.id === b.id ? { ...x, ...perubahan } : x)); if (await simpanDaftar(l2)) { setAtur(null); toast("Tersimpan"); } };
  const geser = async (b, arah) => { // urutan hanya di antara buku menu yang sama
    const semua = semuaBuku(), sini = semua.filter(x => x.menu === menu), i = sini.findIndex(x => x.id === b.id), j = i + arah;
    if (i < 0 || j < 0 || j >= sini.length) return; [sini[i], sini[j]] = [sini[j], sini[i]];
    let k = 0; if (await simpanDaftar(semua.map(x => (x.menu === menu ? sini[k++] : x)))) setAtur(null);
  };
  const buang = async b => { if (await simpanDaftar(semuaBuku().filter(x => x.id !== b.id))) { hapusBerkas(b.url); hapusBerkas(b.sampul); setHapus(null); setAtur(null); toast("Buku dihapus"); } };
  return html`<section class="bp-rak">
    <div class="bp-kepala"><p class="tj-label">Buku PDF</p>${kelola ? html`<button type="button" class="bp-tambah" onClick=${() => inp.current && inp.current.click()}><${Icon} n="plus" s=${16} w=${2.6} />Tambah PDF</button>` : null}</div>
    ${l.length ? html`<div class="bp-daftar">${l.map((b, i) => html`<div class="bp-item" key=${b.id}>
        <button type="button" class="bp-buka" onClick=${() => nav.go("bacaPdf", { id: b.id })}>
          <span class="bp-sampul">${b.sampul ? html`<img src=${b.sampul} alt="" loading="lazy" decoding="async" />` : html`<${Icon} n="book" s=${22} />`}</span>
          <span class="bp-t"><b>${b.judul}</b><small>${b.hal ? b.hal + " halaman · " : ""}${mb(b.b || 0)}${tersimpan.get(b.url) ? html` · <em>Tersimpan di HP</em>` : ""}</small></span>
          <${Icon} n="right" s=${18} c="#9AB0A5" /></button>
        ${kelola ? html`<button type="button" class="bp-atur" aria-label=${"Atur " + b.judul} onClick=${() => setAtur({ ...b, i, n: l.length, judulBaru: b.judul })}><${Icon} n="dots" s=${20} /></button>` : null}
      </div>`)}</div>`
      : html`<div class="bp-kosong"><${Icon} n="book" s=${22} /><span>Belum ada PDF. Ketuk <b>Tambah PDF</b> untuk mengunggah buku apa adanya — hanya akun pondok yang bisa membukanya.</span></div>`}
    <input ref=${inp} type="file" accept="application/pdf,.pdf" hidden onChange=${pilihBerkas} />
    <${Sheet} open=${!!baru} title=${"Tambah PDF ke " + NAMA_MENU[menu]} onClose=${() => !(baru && baru.jalan) && setBaru(null)}>${baru ? html`<div class="bp-baru">
      <div class="bp-pratinjau">${baru.pratinjau ? html`<img src=${baru.pratinjau} alt="Halaman pertama" />` : html`<${Kerangka} n=${1} jenis="teks" />`}</div>
      <p class="small">${baru.f.name} · ${mb(baru.f.size)}${baru.hal ? " · " + baru.hal + " halaman" : ""}</p>
      <${Field} label="Judul buku"><input class="in" value=${baru.judul} maxlength="120" disabled=${baru.jalan} onInput=${e => setBaru({ ...baru, judul: e.target.value })} /></${Field}>
      ${baru.jalan ? html`<div class="bp-prog" role="progressbar" aria-valuenow=${Math.round((baru.p || 0) * 100)}><i style=${`transform:scaleX(${baru.p || 0})`}></i></div><p class="small">Mengunggah ${Math.round((baru.p || 0) * 100)}% — biarkan aplikasi tetap terbuka.</p>` : null}
      <${Btn} icon="upload" disabled=${baru.baca || baru.jalan} onClick=${unggah}>${baru.jalan ? "Mengunggah…" : "Unggah"}</${Btn}>
      <p class="small muted">PDF ditampilkan apa adanya. Hanya akun pondok (ustadz & wali) yang bisa membukanya.</p></div>` : null}</${Sheet}>
    <${Sheet} open=${!!atur} title="Atur buku" onClose=${() => setAtur(null)}>${atur ? html`<div class="bp-baru">
      <${Field} label="Judul buku"><input class="in" value=${atur.judulBaru} maxlength="120" onInput=${e => setAtur({ ...atur, judulBaru: e.target.value })} /></${Field}>
      <${Btn} disabled=${!atur.judulBaru.trim() || atur.judulBaru.trim() === atur.judul} onClick=${() => ubah(atur, { judul: atur.judulBaru.trim() })}>Simpan judul</${Btn}>
      <div class="bp-urut"><${Btn} kind="ghost" icon="up" disabled=${atur.i === 0} onClick=${() => geser(atur, -1)}>Naikkan</${Btn}><${Btn} kind="ghost" icon="down" disabled=${atur.i >= atur.n - 1} onClick=${() => geser(atur, 1)}>Turunkan</${Btn}></div>
      <${Btn} kind="danger" icon="trash" onClick=${() => setHapus(atur)}>Hapus buku</${Btn}></div>` : null}</${Sheet}>
    <${Confirm} open=${!!hapus} danger title="Hapus buku ini?" text=${hapus ? `"${hapus.judul}" hilang dari semua akun.` : ""} yes="Hapus" onYes=${() => buang(hapus)} onNo=${() => setHapus(null)} />
  </section>`;
}

// ---------- pembaca PDF ----------
async function unduh(url, kemajuan) {
  const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status);
  const n = +r.headers.get("content-length") || 0;
  if (!r.body || !r.body.getReader || !n) return new Uint8Array(await r.arrayBuffer());
  const rd = r.body.getReader(), bag = []; let t = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; bag.push(value); t += value.length; kemajuan(Math.min(1, t / n)); }
  const out = new Uint8Array(t); let o = 0; for (const x of bag) { out.set(x, o); o += x.length; }
  return out;
}
function HalPdf({ doc, n, aspek, zoom, onLihat }) {
  const ref = useRef(), cv = useRef(), [asp, setAsp] = useState(aspek);
  useEffect(() => {
    const el = ref.current; let tugas = null, tampil = false;
    const gambar = async () => {
      try {
        const pg = await doc.getPage(n), v = pg.getViewport({ scale: 1 }), w = el.clientWidth; if (!tampil || !w) return;
        setAsp(v.height / v.width);
        const vp = pg.getViewport({ scale: (w * Math.min(2, window.devicePixelRatio || 1)) / v.width }), c = cv.current; if (!c) return;
        if (tugas) tugas.cancel(); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
        tugas = pg.render({ canvasContext: c.getContext("2d"), viewport: vp }); await tugas.promise; tugas = null; el.classList.add("siap");
      } catch (e) { }
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!tampil) { tampil = true; gambar(); } }
      else if (tampil) { tampil = false; if (tugas) { tugas.cancel(); tugas = null; } const c = cv.current; if (c) { c.width = 0; c.height = 0; } el.classList.remove("siap"); }
    }, { rootMargin: "150% 50%" });
    const io2 = new IntersectionObserver(([e]) => { if (e.isIntersecting) onLihat(n); }, { rootMargin: "-48% 0px -48% 0px" });
    io.observe(el); io2.observe(el);
    return () => { io.disconnect(); io2.disconnect(); tampil = false; if (tugas) tugas.cancel(); };
  }, [doc, n, zoom]);
  return html`<div class="bp-hal" ref=${ref} data-n=${n} style=${`aspect-ratio:1 / ${asp}`}><canvas ref=${cv}></canvas></div>`;
}
const ZOOM = [1, 1.5, 2, 3];
export function BacaPdf({ id }) {
  useApp();
  const b = semuaBuku().find(x => x.id === id), kunci = "mq:pdf:" + id;
  const [muat, setMuat] = useState(0), [doc, setDoc] = useState(null), [err, setErr] = useState(null), [coba, setCoba] = useState(0);
  const [aspek, setAspek] = useState(1.414), [zoom, setZoom] = useState(1), [kini, setKini] = useState(1), [pergi, setPergi] = useState(null);
  useEffect(() => {
    if (!b) return; let batal = false, tugas = null; setErr(null); setMuat(0);
    (async () => {
      const data = await unduh(b.url, p => !batal && setMuat(p));
      const pdfjs = await muatPDF(); if (batal) return; tugas = pdfjs.getDocument({ data }); const d = await tugas.promise;
      const v = (await d.getPage(1)).getViewport({ scale: 1 }); if (batal) return;
      setAspek(v.height / v.width); setDoc(d);
    })().catch(e => { if (!batal) { console.warn("BacaPdf", e); setErr(e); } });
    return () => { batal = true; setDoc(null); try { if (tugas) tugas.destroy(); } catch (e) { } };
  }, [b && b.url, coba]);
  // buka lagi di halaman terakhir yang dibaca
  useEffect(() => { if (!doc) return; let n = 1; try { n = +localStorage.getItem(kunci) || 1; } catch (e) { }
    if (n > 1 && n <= doc.numPages) requestAnimationFrame(() => { const el = document.querySelector(`.bp-hal[data-n="${n}"]`); if (el) el.scrollIntoView({ block: "start" }); }); }, [doc]);
  useEffect(() => { if (doc) try { localStorage.setItem(kunci, String(kini)); } catch (e) { } }, [kini, doc]);
  const keHal = n => { const el = document.querySelector(`.bp-hal[data-n="${n}"]`); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); };
  const ubahZoom = arah => { const i = ZOOM.indexOf(zoom), z = ZOOM[Math.max(0, Math.min(ZOOM.length - 1, i + arah))]; if (z === zoom) return;
    const n = kini; setZoom(z); requestAnimationFrame(() => requestAnimationFrame(() => { const el = document.querySelector(`.bp-hal[data-n="${n}"]`); if (el) el.scrollIntoView({ block: "start" }); })); };
  if (!b) return html`<div><${SubHeader} title="Buku PDF" /><div class="wrap"><${Card}><p class="small" style="margin:0">Buku ini sudah tidak tersedia.</p></${Card}></div></div>`;
  const unduhBtn = html`<a class="bp-unduh" href=${b.url} target="_blank" rel="noopener" download=${b.judul + ".pdf"} aria-label="Unduh PDF"><${Icon} n="download" s=${21} /></a>`;
  return html`<div class="bp-baca">
    <${SubHeader} title=${b.judul} sub=${(doc ? doc.numPages : b.hal || "") + " halaman · " + NAMA_MENU[b.menu]} right=${unduhBtn} />
    ${err ? html`<div class="wrap"><${Card}><p style="margin:0 0 12px">${navigator.onLine === false ? "Tidak ada internet. Buku yang pernah dibuka bisa dibaca tanpa internet." : "Buku belum bisa dibuka. Periksa internet lalu coba lagi."}</p><${Btn} onClick=${() => setCoba(c => c + 1)}>Coba lagi</${Btn}></${Card}></div>`
      : !doc ? html`<div class="wrap"><${Card}><p style="margin:0 0 10px"><b>Membuka buku…</b> ${muat ? Math.round(muat * 100) + "%" : ""}</p><div class="bp-prog"><i style=${`transform:scaleX(${muat})`}></i></div><p class="small muted" style="margin:10px 0 0">Sekali dibuka, buku tersimpan di HP dan bisa dibaca tanpa internet.</p></${Card}></div>`
      : html`<div class="bp-gulir"><div class="bp-isi" style=${`width:${zoom * 100}%`}>${Array.from({ length: doc.numPages }, (_, i) => html`<${HalPdf} key=${i} doc=${doc} n=${i + 1} aspek=${aspek} zoom=${zoom} onLihat=${setKini} />`)}</div></div>
        <div class="bp-bar" role="toolbar" aria-label="Kendali halaman">
          <button type="button" aria-label="Perkecil" disabled=${zoom === 1} onClick=${() => ubahZoom(-1)}><${Icon} n="minus" s=${20} w=${2.4} /></button>
          <button type="button" class="bp-nomor" onClick=${() => setPergi(String(kini))}>${kini} / ${doc.numPages}</button>
          <button type="button" aria-label="Perbesar" disabled=${zoom === ZOOM[ZOOM.length - 1]} onClick=${() => ubahZoom(1)}><${Icon} n="plus" s=${20} w=${2.4} /></button></div>`}
    <${Sheet} open=${pergi != null} title="Pergi ke halaman" onClose=${() => setPergi(null)}>${pergi != null && doc ? html`<div class="bp-baru">
      <${Field} label=${"Halaman (1–" + doc.numPages + ")"}><input class="in" type="number" inputmode="numeric" min="1" max=${doc.numPages} value=${pergi} onInput=${e => setPergi(e.target.value)} /></${Field}>
      <${Btn} disabled=${!(+pergi >= 1 && +pergi <= doc.numPages)} onClick=${() => { const n = Math.round(+pergi); setPergi(null); setTimeout(() => keHal(n), 60); }}>Buka halaman</${Btn}></div>` : null}</${Sheet}>
  </div>`;
}
