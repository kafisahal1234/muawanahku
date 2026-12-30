// v6.5 Arsip Dokumen Pondok (keputusan pengguna): semua ustadz/staf membaca semua dokumen; wali hanya dokumen "Untuk santri & wali"
// (mis. aturan santri) — SOP guru dll. tidak terlihat. Dikelola Admin & pimpinan (Mudir, para Wadir). Asisten AI ikut membaca isi teksnya.
// mk_dokumen/<id> { judul ≤150, kategori, untuk: "staf"|"semua", isi (teks ≤60000), namaFile?, ukuran?, oleh, ts }
// mk_dokumenFile/<id> { file: "data:application/pdf;base64,…" (≤ ±690 KB berkas), untuk } — diunduh hanya saat dibuka (tanpa Storage).
import { useState, useEffect, useRef } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Btn, Sheet, Field, SearchBox, Confirm, Seg, Kerangka, TILE } from "./ui.js";
import { S, all, get, put, del, toast, uid, bacaSekali, tulisLangsung, hapusLangsung } from "./store.js";
import { bacaBerkas, muatPDF } from "./berkas.js";
import { me } from "./common.js";

export const KATEGORI = ["Aturan santri", "SOP & panduan ustadz", "Kurikulum", "Surat keputusan", "Formulir", "Lainnya"];
const PENGELOLA = ["admin", "mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"];
const MAKS_FILE = 690000; // byte berkas asli → ±920 KB base64 (batas dokumen database 1 MB)
export const bolehKelola = () => { const m = nav.user && nav.user.kind === "staff" && me(); return !!m && (m.roles || []).some(r => PENGELOLA.includes(r)); };
const wali = () => nav.user && nav.user.kind === "wali";
// daftar dokumen yang boleh dibaca akun ini (wali: hanya "semua")
export const dokumenTerlihat = (jenis = wali() ? "wali" : "staff") => all("dokumen").filter(d => jenis !== "wali" || d.untuk === "semua").sort((a, b) => (b.ts || 0) - (a.ts || 0));
const ukuranTeks = n => (n >= 1e6 ? (n / 1e6).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB");
const keDataUrl = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error("Berkas gagal dibaca.")); r.readAsDataURL(f); });

// v7.1 (keputusan pengguna): Dokumen Pondok dibaca langsung seperti halaman informasi — tanpa unduh berkas
const GAYA = { "Aturan santri": ["shield", "coral"], "SOP & panduan ustadz": ["clipboard", "blue"], Kurikulum: ["book", "emerald"], "Surat keputusan": ["pen", "gold"], Formulir: ["checksq", "teal"], Lainnya: ["bookopen", "slate"] };
const cuplik = d => { const t = (d.isi || "").replace(/\s+/g, " ").trim(); return t ? (t.length > 130 ? t.slice(0, 130).replace(/\s\S*$/, "") + "…" : t) : "Ketuk untuk membaca"; };
const tglTeks = ts => { try { return new Date(ts).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }); } catch (e) { return ""; } };

export function Dokumen() {
  useApp();
  const [q, setQ] = useState(""), [kat, setKat] = useState(""), [form, setForm] = useState(null), kelola = bolehKelola();
  const k = q.trim().toLowerCase(), semua = dokumenTerlihat();
  const l = semua.filter(d => (!kat || d.kategori === kat) && (!k || `${d.judul} ${d.kategori} ${d.isi || ""}`.toLowerCase().includes(k)));
  const ada = KATEGORI.filter(c => semua.some(d => d.kategori === c));
  return html`<${SubHeader} title="Info Pondok" sub=${wali() ? "Aturan & informasi untuk santri dan wali" : "Aturan, SOP & informasi pondok"} />
    <div class="wrap">
      ${kelola ? html`<${Btn} onClick=${() => setForm({ judul: "", kategori: KATEGORI[0], untuk: "staf", isi: "" })}><${Icon} n="plus" s=${18} /> Tambah dokumen</${Btn}><div class="mt12"></div>` : null}
      <${SearchBox} value=${q} onInput=${setQ} ph="Cari informasi pondok" />
      ${ada.length > 1 ? html`<div class="dk-kat" role="group" aria-label="Kategori"><button type="button" class=${!kat ? "on" : ""} onClick=${() => setKat("")}>Semua</button>${ada.map(c => html`<button type="button" class=${kat === c ? "on" : ""} onClick=${() => setKat(c)}>${c}</button>`)}</div>` : null}
      ${l.length ? html`<div class="dk2-list">${l.map(d => { const [ic, wr] = GAYA[d.kategori] || GAYA.Lainnya;
        return html`<button type="button" class="dk2" key=${d.id} onClick=${() => nav.go("dokumenBaca", { id: d.id })}>
          <span class="dk2-ic" style=${`--a:${TILE[wr][0]};--b:${TILE[wr][1]}`}><${Icon} n=${ic} s=${21} /></span>
          <span class="dk2-t"><small>${d.kategori}${!wali() && d.untuk === "semua" ? " · juga untuk wali" : ""}</small><b>${d.judul}</b><span class="dk2-cuplik">${cuplik(d)}</span></span>
          <${Icon} n="right" s=${18} /></button>`; })}</div>`
        : html`<${Card}><${Empty} t=${semua.length ? "Tidak ada informasi yang cocok." : kelola ? "Belum ada isi. Tambahkan aturan santri, SOP, atau informasi pondok lainnya." : "Belum ada informasi."} icon="bookopen" /></${Card}>`}
      ${!wali() ? html`<p class="fab-note">Yang bertanda "juga untuk wali" terlihat di akun wali. Asisten AI ikut membaca isinya.</p>` : null}</div>
    ${form ? html`<${FormDokumen} awal=${form} onClose=${() => setForm(null)} />` : null}`;
}

function FormDokumen({ awal, onClose }) {
  const [f, setF] = useState(awal), [berkas, setBerkas] = useState(null), [sibuk, setSibuk] = useState(""), set = (k, v) => setF({ ...f, [k]: v });
  const pilihBerkas = async e => {
    const x = e.target.files && e.target.files[0]; e.target.value = ""; if (!x) return;
    if (!/pdf$/i.test(x.name) && x.type !== "application/pdf") return toast("Pilih berkas PDF.", "err");
    if (x.size > MAKS_FILE) return toast(`Berkas ${ukuranTeks(x.size)}, maksimal ±${ukuranTeks(MAKS_FILE)}. Perkecil dulu PDF-nya (mis. lewat ilovepdf.com → Compress).`, "err");
    setSibuk("Membaca isi PDF…");
    try { const b = await bacaBerkas(x), teks = (b.teks || "").replace(/\n--- Halaman \d+ ---\n/g, "\n\n").trim().slice(0, 60000);
      setBerkas(x); setF(v => ({ ...v, judul: v.judul || x.name.replace(/\.pdf$/i, ""), isi: v.isi || teks }));
      if (!teks) toast("PDF berupa gambar (hasil pindai). Isi teks tidak terbaca, ketik ringkasannya di kolom isi agar bisa dicari & dibaca Asisten AI.");
    } catch (er) { toast(er.message || "PDF gagal dibaca.", "err"); }
    setSibuk("");
  };
  const simpan = async () => {
    const judul = (f.judul || "").trim().slice(0, 150), isi = (f.isi || "").slice(0, 60000);
    if (!judul) return toast("Isi judul dokumen.", "err"); if (!isi.trim() && !berkas && !f.namaFile) return toast("Isi teks dokumen atau pilih berkas PDF.", "err");
    setSibuk("Menyimpan…");
    try {
      const id = f.id || uid("dk"), d = { judul, kategori: f.kategori, untuk: f.untuk === "semua" ? "semua" : "staf", isi, oleh: me().id, ts: Date.now() };
      if (berkas) { d.namaFile = berkas.name.slice(0, 120); d.ukuran = berkas.size; const isiFile = { file: await keDataUrl(berkas), untuk: d.untuk };
        if (S.mode === "db") await tulisLangsung("dokumenFile", id, isiFile); else await put("dokumenFile", id, isiFile); }
      else if (f.namaFile) { d.namaFile = f.namaFile; d.ukuran = f.ukuran || 0;
        if (f.id && f.untuk !== awal.untuk && S.mode === "db") { const lama = await bacaSekali("dokumenFile", id); if (lama) await tulisLangsung("dokumenFile", id, { file: lama.file, untuk: d.untuk }); } }
      if (await put("dokumen", id, d)) { toast("Dokumen disimpan"); onClose(); }
    } catch (er) { toast(er && er.code === "permission-denied" ? "Ditolak server. Pastikan aturan database terbaru sudah di-Publish." : (er.message || "Gagal menyimpan."), "err"); }
    setSibuk("");
  };
  return html`<${Sheet} open=${true} title=${f.id ? "Ubah dokumen" : "Dokumen baru"} onClose=${onClose}>
    <label class="dk-unggah"><input type="file" accept="application/pdf,.pdf" onChange=${pilihBerkas} hidden /><${Icon} n="file" s=${20} /><span><b>${berkas ? berkas.name : f.namaFile ? f.namaFile : "Pilih berkas PDF (boleh kosong)"}</b><small>${berkas ? ukuranTeks(berkas.size) + " · isi teks dibaca otomatis" : `Maks. ±${ukuranTeks(MAKS_FILE)}`}</small></span></label>
    <${Field} label="Judul"><input value=${f.judul} maxlength="150" placeholder="Mis. Tata Tertib Santri 2026/2027" onInput=${e => set("judul", e.target.value)} /></${Field}>
    <${Field} label="Kategori"><select value=${f.kategori} onChange=${e => set("kategori", e.target.value)}>${KATEGORI.map(c => html`<option>${c}</option>`)}</select></${Field}>
    <${Field} label="Siapa yang bisa membaca"><select value=${f.untuk} onChange=${e => set("untuk", e.target.value)}><option value="staf">Khusus ustadz & staf</option><option value="semua">Ustadz, staf, santri & wali</option></select></${Field}>
    <${Field} label="Isi teks" hint="Dipakai untuk pencarian dan dibaca Asisten AI."><textarea rows="8" maxlength="60000" value=${f.isi} onInput=${e => set("isi", e.target.value)}></textarea></${Field}>
    <${Btn} disabled=${!!sibuk} onClick=${simpan}>${sibuk || "Simpan"}</${Btn}></${Sheet}>`;
}

export function DokumenBaca({ id }) {
  useApp();
  const d = get("dokumen", id), [hapus, setHapus] = useState(false), [ubah, setUbah] = useState(false), [sibuk, setSibuk] = useState(false), kelola = bolehKelola();
  const [mode, setMode] = useState("teks");
  if (!d || (wali() && d.untuk !== "semua")) return html`<${SubHeader} title="Informasi" /><div class="wrap"><${Card}><${Empty} t="Informasi tidak ditemukan." icon="bookopen" /></${Card}></div>`;
  const simpanPdf = async () => {
    setSibuk(true);
    try { const u8 = await dataPdf(d.id), u = URL.createObjectURL(new Blob([u8], { type: "application/pdf" }));
      const a = document.createElement("a"); a.href = u; a.download = d.namaFile || d.judul + ".pdf"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    } catch (e) { toast(e.message || "Berkas gagal disimpan.", "err"); }
    setSibuk(false);
  };
  // v10.1: bacaan teks dulu (ringan); berkas aslinya baru diunduh bila "Tampilan asli" dipilih
  const adaHal = !!d.namaFile, adaTeks = !!(d.isi || "").trim(), lihatHal = adaHal && (!adaTeks || mode === "hal");
  const kanan = [adaHal ? html`<button type="button" class="sub-tanya" aria-label="Simpan PDF ke HP" disabled=${sibuk} onClick=${simpanPdf}><${Icon} n="download" s=${18} /></button>` : null,
    kelola ? html`<button type="button" class="sub-tanya" aria-label="Ubah" onClick=${() => setUbah(true)}><${Icon} n="edit" s=${18} /></button>` : null].filter(Boolean);
  return html`<${SubHeader} title=${d.kategori} right=${kanan.length ? kanan : null} />
    <div class="wrap dk2-baca">
      <h1 class="dk2-judul">${d.judul}</h1>
      <p class="dk2-meta">${d.ts ? "Diperbarui " + tglTeks(d.ts) : ""}${!wali() ? (d.untuk === "semua" ? " · Untuk ustadz, staf & wali" : " · Khusus ustadz & staf") : ""}</p>
      ${adaHal && adaTeks ? html`<div class="dk2-seg"><${Seg} geser="induk" small items=${[["teks", "Bacaan"], ["hal", "Tampilan asli"]]} value=${mode} onChange=${setMode} /></div>` : null}
      ${lihatHal ? html`<${HalamanPdf} id=${d.id} />` : adaTeks ? html`<article class="dk2-isi"><${IsiRapi} t=${d.isi} /></article>` : null}
      ${kelola ? html`<button type="button" class="link dk-hapus" onClick=${() => setHapus(true)}>Hapus</button>` : null}</div>
    ${ubah ? html`<${FormDokumen} awal=${d} onClose=${() => setUbah(false)} />` : null}
    <${Confirm} open=${hapus} title="Hapus informasi ini?" text=${d.judul} yes="Hapus" danger onYes=${async () => { setHapus(false); if (d.namaFile) { if (S.mode === "db") await hapusLangsung("dokumenFile", d.id); else await del("dokumenFile", d.id); } await del("dokumen", d.id); toast("Dihapus"); nav.back(); }} onNo=${() => setHapus(false)} />`;
}

// isi PDF disimpan sementara di memori (3 terakhir) agar dibuka ulang tidak mengunduh lagi
const _pdf = new Map();
function dataPdf(id) {
  if (!_pdf.has(id)) {
    const p = (async () => { const f = await bacaSekali("dokumenFile", id); if (!f || !f.file) throw new Error("Isi belum bisa dimuat. Periksa sinyal lalu coba lagi.");
      return new Uint8Array(await (await fetch(f.file)).arrayBuffer()); })();
    p.catch(() => _pdf.delete(id)); _pdf.set(id, p); if (_pdf.size > 3) _pdf.delete(_pdf.keys().next().value);
  }
  return _pdf.get(id);
}
let _antre = Promise.resolve(); // halaman digambar satu per satu (hemat memori HP)
function HalamanPdf({ id }) {
  const [st, setSt] = useState({ muat: true }), doc = useRef(null);
  useEffect(() => { let batal = false, tugas = null;
    const lepas = () => { try { tugas && tugas.destroy(); } catch (e) { } };
    (async () => { try { const [pdfjs, u8] = await Promise.all([muatPDF(), dataPdf(id)]); tugas = pdfjs.getDocument({ data: u8.slice() }); const dk = await tugas.promise;
        if (batal) return lepas(); const v = (await dk.getPage(1)).getViewport({ scale: 1 }); doc.current = dk; setSt({ n: dk.numPages, r: v.height / v.width });
      } catch (e) { if (!batal) setSt({ err: e.message || "Isi gagal dimuat." }); } })();
    return () => { batal = true; doc.current = null; setTimeout(lepas, 400); }; }, [id]);
  if (st.err) return html`<${Card}><${Empty} t=${st.err} icon="wifioff" /></${Card}>`;
  if (st.muat) return html`<div class="dk2-hal"><div class="dk2-pg kosong" style="aspect-ratio:1/1.414"><${Kerangka} jenis="teks" n=${2} /></div></div>`;
  return html`<div class="dk2-hal">${Array.from({ length: st.n }, (_, i) => html`<${SatuHalaman} key=${i} doc=${doc} i=${i + 1} r=${st.r} n=${st.n} />`)}</div>`;
}
function SatuHalaman({ doc, i, r, n }) {
  const el = useRef(null), url = useRef(""), [src, setSrc] = useState(""), [rr, setRr] = useState(r);
  useEffect(() => { let kerja = false, mati = false;
    const gambar = () => { kerja = true; _antre = _antre.then(async () => { const dk = doc.current; if (mati || !dk || !el.current) return;
      try { const pg = await dk.getPage(i), v1 = pg.getViewport({ scale: 1 }), w = Math.min(1400, Math.round(el.current.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
        const v = pg.getViewport({ scale: w / v1.width }), c = document.createElement("canvas"); c.width = Math.round(v.width); c.height = Math.round(v.height);
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: x, viewport: v }).promise;
        const b = await new Promise(res => c.toBlob(res, "image/jpeg", .86)); c.width = c.height = 0; pg.cleanup();
        if (mati || !b) return; url.current = URL.createObjectURL(b); setRr(v1.height / v1.width); setSrc(url.current);
      } catch (e) { kerja = false; } }); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (url.current) setSrc(url.current); else if (!kerja) gambar(); } else if (url.current) setSrc(""); }, { rootMargin: "1400px 0px" });
    io.observe(el.current);
    return () => { mati = true; io.disconnect(); if (url.current) URL.revokeObjectURL(url.current); }; }, []);
  return html`<div ref=${el} class=${"dk2-pg" + (src ? "" : " kosong")} style=${`aspect-ratio:1/${rr}`}>${src ? html`<img src=${src} alt=${`Halaman ${i} dari ${n}`} decoding="async" />` : null}</div>`;
}

// teks dirapikan: judul, butir, nomor, paragraf (baris pecah dari PDF disambung)
function IsiRapi({ t }) {
  const blok = []; let para = null;
  const tutup = () => { if (para) { blok.push(["p", para]); para = null; } };
  for (const mentah of String(t).replace(/\r/g, "").split("\n")) {
    const b = mentah.trim();
    if (!b) { tutup(); continue; }
    let m;
    if ((m = b.match(/^[-•*●▪◦–]\s+(.*)/))) { tutup(); blok.push(["li", m[1]]); continue; }
    if ((m = b.match(/^(\d{1,2}|[a-zA-Z])[.)]\s+(.*)/)) && (/\d/.test(m[1]) || b.length < 200)) { tutup(); blok.push(["ol", m[2], m[1]]); continue; }
    const huruf = b.replace(/[^A-Za-z]/g, "");
    if (b.length <= 80 && !/[.,;]$/.test(b) && ((huruf.length >= 3 && huruf === huruf.toUpperCase()) || /:$/.test(b) || /^(BAB|Bab|Pasal|Bagian)\s+([IVXLC]+|\d+|[A-Z])\b/.test(b))) { tutup(); blok.push(["h", b.replace(/:$/, "")]); continue; }
    if (para && !/[.:;!?"”)]$/.test(para)) para += " " + b; else { tutup(); para = b; }
  }
  tutup();
  return blok.map(([k, x, no]) => k === "h" ? html`<h3>${x}</h3>` : k === "li" ? html`<p class="dk2-li">${x}</p>` : k === "ol" ? html`<p class="dk2-ol"><span>${no}.</span>${x}</p>` : html`<p>${x}</p>`);
}

// untuk Asisten AI: daftar & isi dokumen yang boleh dibaca akun ini
export function dokumenUntukAI(jenis, cari = "") {
  const k = String(cari || "").toLowerCase().split(/\s+/).filter(x => x.length > 2);
  const l = dokumenTerlihat(jenis).map(d => ({ d, skor: k.reduce((a, w) => a + (`${d.judul} ${d.kategori}`.toLowerCase().includes(w) ? 3 : 0) + ((d.isi || "").toLowerCase().includes(w) ? 1 : 0), 0) }))
    .sort((a, b) => b.skor - a.skor);
  const pilih = (k.length ? l.filter(x => x.skor > 0) : l).slice(0, 4);
  return { daftar: l.map(x => `${x.d.judul} (${x.d.kategori})`), dokumen: pilih.map(x => ({ judul: x.d.judul, kategori: x.d.kategori, isi: (x.d.isi || "").slice(0, pilih.length > 1 ? 6000 : 15000) })) };
}
