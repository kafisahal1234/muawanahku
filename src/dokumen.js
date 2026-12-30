// v6.5 Arsip Dokumen Pondok (keputusan pengguna): semua ustadz/staf membaca semua dokumen; wali hanya dokumen "Untuk santri & wali"
// (mis. aturan santri) — SOP guru dll. tidak terlihat. Dikelola Admin & pimpinan (Mudir, para Wadir). Asisten AI ikut membaca isi teksnya.
// mk_dokumen/<id> { judul ≤150, kategori, untuk: "staf"|"semua", isi (teks ≤60000), namaFile?, ukuran?, oleh, ts }
// v24.10: dokumen baru disimpan sebagai EBOOK (teks saja, src/dok_ebook.js); dokumen PDF lama diubah sendiri saat dibuka. Berkas lamanya tidak dihapus.
// mk_dokumenFile/<id> (dokumen lama saja) { file: "data:application/pdf;base64,…" (≤ ±690 KB berkas), untuk } — diunduh hanya saat dibuka (tanpa Storage).
import { useState, useEffect, useRef, useMemo } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Btn, Sheet, Field, SearchBox, Confirm, Kerangka, TILE } from "./ui.js";
import { S, all, get, put, del, toast, uid, bacaSekali, tulisLangsung, hapusLangsung } from "./store.js";
import { muatPDF } from "./berkas.js";
import { berkasKeEbook, teksPdf, bagiIsi, susunBlok, daftarIsi, MAKS_ISI } from "./dok_ebook.js";
import { me } from "./common.js";

export const KATEGORI = ["AD/ART", "Aturan santri", "SOP & panduan ustadz", "Kurikulum", "Surat keputusan", "Formulir", "Lainnya"];
const PENGELOLA = ["admin", "mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"];
export const bolehKelola = () => { const m = nav.user && nav.user.kind === "staff" && me(); return !!m && (m.roles || []).some(r => PENGELOLA.includes(r)); };
const wali = () => nav.user && nav.user.kind === "wali";
// daftar dokumen yang boleh dibaca akun ini (wali: hanya "semua")
export const dokumenTerlihat = (jenis = wali() ? "wali" : "staff") => all("dokumen").filter(d => jenis !== "wali" || d.untuk === "semua").sort((a, b) => (b.ts || 0) - (a.ts || 0));

// v7.1 (keputusan pengguna): Dokumen Pondok dibaca langsung seperti halaman informasi — tanpa unduh berkas
const GAYA = { "AD/ART": ["bookopen", "emerald"], "Aturan santri": ["shield", "coral"], "SOP & panduan ustadz": ["clipboard", "blue"], Kurikulum: ["book", "emerald"], "Surat keputusan": ["pen", "gold"], Formulir: ["checksq", "teal"], Lainnya: ["bookopen", "slate"] };
const cuplik = d => { const t = (d.isi || "").replace(/^#+ /gm, "").replace(/\s+/g, " ").trim(); return t ? (t.length > 130 ? t.slice(0, 130).replace(/\s\S*$/, "") + "…" : t) : "Ketuk untuk membaca"; };
const tglTeks = ts => { try { return new Date(ts).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }); } catch (e) { return ""; } };

export function Dokumen() {
  useApp();
  const [q, setQ] = useState(""), [kat, setKat] = useState(""), [form, setForm] = useState(null), kelola = bolehKelola();
  useEffect(() => { if (kelola) ubahSemua(); }, [kelola, all("dokumen").length]);
  const k = q.trim().toLowerCase(), semua = dokumenTerlihat();
  const l = semua.filter(d => (!kat || d.kategori === kat) && (!k || `${d.judul} ${d.kategori} ${d.isi || ""}`.toLowerCase().includes(k)));
  const ada = KATEGORI.filter(c => semua.some(d => d.kategori === c));
  return html`<${SubHeader} title="Info Pondok" sub=${wali() ? "Aturan & informasi untuk santri dan wali" : "Aturan, SOP & informasi pondok"} />
    <div class="wrap">
      ${kelola ? html`<${Btn} onClick=${() => setForm({ judul: "", kategori: "Aturan santri", untuk: "staf", isi: "" })}><${Icon} n="plus" s=${18} /> Tambah dokumen</${Btn}><div class="mt12"></div>` : null}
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

// ---------- dokumen PDF lama → ebook, berjalan sendiri ----------
// Teksnya dibaca di HP; akun pengelola menyimpannya untuk semua (halaman hasil pindai disalin AI, hanya oleh akun pengelola).
const _ebook = new Map();
export function ebookDari(d) {
  const k = d.id + ":" + d.ts;
  if (!_ebook.has(k)) _ebook.set(k, (async () => {
    const kelola = bolehKelola(), r = await teksPdf(await dataPdf(d.id), { ai: kelola });
    if (!r.teks || r.kurang.length) return ""; // belum utuh: jangan disimpan, tampilkan halamannya
    const kini = get("dokumen", d.id);
    if (kelola && r.teks.length <= MAKS_ISI && kini && !(kini.isi || "").trim() && kini.ts === d.ts)
      await put("dokumen", d.id, { judul: d.judul, kategori: d.kategori, untuk: d.untuk, isi: r.teks, namaFile: d.namaFile, ukuran: d.ukuran || 0, oleh: me().id, ts: d.ts });
    return r.teks;
  })().catch(e => { console.warn("ebookDari", e); setTimeout(() => _ebook.delete(k), 60000); return ""; }));
  return _ebook.get(k);
}
let _jalan = false;
async function ubahSemua() {
  if (_jalan) return; _jalan = true;
  try { for (const d of all("dokumen").filter(x => x.namaFile && !(x.isi || "").trim())) await ebookDari(d); } finally { _jalan = false; }
}

function FormDokumen({ awal, onClose }) {
  const [f, setF] = useState(awal), [berkas, setBerkas] = useState(null), [sibuk, setSibuk] = useState(""), set = (k, v) => setF({ ...f, [k]: v });
  const pilihBerkas = async e => {
    const x = e.target.files && e.target.files[0]; e.target.value = ""; if (!x) return;
    setSibuk("Membaca berkas…");
    try {
      const r = await berkasKeEbook(x, setSibuk);
      if (!r.teks) throw new Error("Isi berkas tidak terbaca. Coba berkas Word aslinya, atau ketik isinya di kolom isi.");
      setBerkas({ nama: x.name, ...r });
      setF(v => ({ ...v, judul: v.judul || x.name.replace(/\.\w+$/, "").replace(/_+/g, " ").slice(0, 150), isi: r.teks, kategori: !v.id && /anggaran\s+(dasar|rumah\s+tangga)/i.test(r.teks.slice(0, 1500)) ? "AD/ART" : v.kategori }));
      if (r.kurang.length) toast(`Halaman ${r.kurang.join(", ")} berupa gambar dan belum terbaca. Lengkapi di kolom isi, atau pilih berkasnya lagi saat internet lancar.`, "err");
    } catch (er) { toast(er.message || "Berkas gagal dibaca.", "err"); }
    setSibuk("");
  };
  const simpan = async () => {
    const judul = (f.judul || "").trim().slice(0, 150), isi = (f.isi || "").trim();
    if (!judul) return toast("Isi judul dokumen.", "err"); if (!isi && !f.namaFile) return toast("Pilih berkas atau tulis isinya.", "err");
    setSibuk("Menyimpan…");
    try {
      const l = bagiIsi(isi), ts = Date.now(), untuk = f.untuk === "semua" ? "semua" : "staf"; let ok = true;
      for (let i = l.length - 1; i >= 0 && ok; i--) { // bagian 1 disimpan terakhir = paling atas di daftar
        const id = i === 0 && f.id ? f.id : uid("dk"), d = { judul: l.length > 1 ? `${judul.slice(0, 135)} (bagian ${i + 1})` : judul, kategori: f.kategori, untuk, isi: l[i], oleh: me().id, ts: ts + l.length - i };
        if (i === 0 && f.id && f.namaFile) { d.namaFile = f.namaFile; d.ukuran = f.ukuran || 0;
          if (untuk !== awal.untuk && S.mode === "db") { const lama = await bacaSekali("dokumenFile", id); if (lama) await tulisLangsung("dokumenFile", id, { file: lama.file, untuk }); } }
        ok = await put("dokumen", id, d);
      }
      if (ok) { toast(l.length > 1 ? `Tersimpan menjadi ${l.length} bagian` : "Dokumen disimpan"); onClose(); }
    } catch (er) { toast(er && er.code === "permission-denied" ? "Ditolak server. Pastikan aturan database terbaru sudah di-Publish." : (er.message || "Gagal menyimpan."), "err"); }
    setSibuk("");
  };
  const ket = berkas ? `Sudah menjadi ebook${berkas.pindai ? `. ${berkas.pindai} halaman hasil pindai disalin AI, periksa lagi isinya` : ""}` : "PDF atau Word, langsung diubah menjadi ebook";
  return html`<${Sheet} open=${true} title=${f.id ? "Ubah dokumen" : "Dokumen baru"} onClose=${onClose}>
    <label class="dk-unggah"><input type="file" accept=".pdf,.docx,.txt,application/pdf" onChange=${pilihBerkas} disabled=${!!sibuk} hidden /><${Icon} n="file" s=${20} /><span><b>${berkas ? berkas.nama : f.id ? "Ganti isi dari berkas" : "Pilih berkas"}</b><small role="status">${sibuk || ket}</small></span></label>
    <${Field} label="Judul"><input class="in" value=${f.judul} maxlength="150" placeholder="Mis. AD/ART Pondok, Tata Tertib Santri" onInput=${e => set("judul", e.target.value)} /></${Field}>
    <${Field} label="Kategori"><select class="in" value=${f.kategori} onChange=${e => set("kategori", e.target.value)}>${KATEGORI.map(c => html`<option value=${c}>${c}</option>`)}</select></${Field}>
    <${Field} label="Siapa yang bisa membaca"><select class="in" value=${f.untuk} onChange=${e => set("untuk", e.target.value)}><option value="staf">Khusus ustadz & staf</option><option value="semua">Ustadz, staf, santri & wali</option></select></${Field}>
    <${Field} label="Isi" hint="Bab dan Pasal di awal baris otomatis menjadi judul dan daftar isi."><textarea class="in" rows="8" value=${f.isi} onInput=${e => set("isi", e.target.value)}></textarea></${Field}>
    <${Btn} disabled=${!!sibuk} onClick=${simpan}>${sibuk || "Simpan"}</${Btn}></${Sheet}>`;
}

export function DokumenBaca({ id }) {
  useApp();
  const d = get("dokumen", id), [hapus, setHapus] = useState(false), [ubah, setUbah] = useState(false), kelola = bolehKelola();
  const [asli, setAsli] = useState(false), [baca, setBaca] = useState(null); // baca: null = sedang disiapkan
  const boleh = !!d && (!wali() || d.untuk === "semua"), adaTeks = boleh && !!(d.isi || "").trim(), adaHal = boleh && !!d.namaFile;
  useEffect(() => { if (adaTeks || !adaHal) return; let hidup = true; setBaca(null); ebookDari(d).then(t => { if (hidup) setBaca(t); }); return () => { hidup = false; }; }, [id, adaTeks, adaHal]);
  if (!boleh) return html`<${SubHeader} title="Informasi" /><div class="wrap"><${Card}><${Empty} t="Informasi tidak ditemukan." icon="bookopen" /></${Card}></div>`;
  const isi = adaTeks ? d.isi : baca;
  const kanan = kelola ? html`<button type="button" class="sub-tanya" aria-label="Ubah" onClick=${() => setUbah(true)}><${Icon} n="edit" s=${18} /></button>` : null;
  return html`<${SubHeader} title=${d.kategori} right=${kanan} />
    <div class="wrap dk2-baca">
      <h1 class="dk2-judul">${d.judul}</h1>
      <p class="dk2-meta">${d.ts ? "Diperbarui " + tglTeks(d.ts) : ""}${!wali() ? (d.untuk === "semua" ? " · Untuk ustadz, staf & wali" : " · Khusus ustadz & staf") : ""}</p>
      ${isi && !asli ? html`<${IsiEbook} t=${isi} />` : isi === null && adaHal ? html`<article class="dk2-isi" aria-busy="true"><p class="dk2-meta">Menyiapkan ebook…</p><${Kerangka} jenis="teks" n=${3} /></article>` : adaHal ? html`<${HalamanPdf} id=${d.id} />` : null}
      ${kelola && adaHal && isi ? html`<button type="button" class="link dk2-asli" onClick=${() => setAsli(!asli)}>${asli ? "Kembali ke ebook" : "Cocokkan dengan berkas asli"}</button>` : null}
      ${kelola ? html`<button type="button" class="link dk-hapus" onClick=${() => setHapus(true)}>Hapus</button>` : null}</div>
    ${ubah ? html`<${FormDokumen} awal=${{ ...d, isi: isi || "" }} onClose=${() => setUbah(false)} />` : null}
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

// ebook: daftar isi (bab & pasal) + bacaan. Susunannya dari dok_ebook.js, kata-katanya tidak diubah
function IsiEbook({ t }) {
  const [blok, isi] = useMemo(() => { const b = susunBlok(t); return [b, daftarIsi(b)]; }, [t]), el = useRef(null), [buka, setBuka] = useState(false);
  const ke = i => { const x = el.current && el.current.querySelector(`[data-i="${i}"]`); if (x) x.scrollIntoView({ block: "start" }); };
  const BLOK = { hm: "h2", h: "h3" };
  return html`<div ref=${el}>
    ${isi.length ? html`<section class=${"dk2-toc" + (buka ? " on" : "")}><button type="button" class="dk2-toc-k" aria-expanded=${buka} onClick=${() => setBuka(!buka)}><${Icon} n="list" s=${19} /><b>Daftar isi</b><small>${isi.length} judul</small><${Icon} n="right" s=${17} /></button>
      ${buka ? html`<div>${isi.map(x => html`<button type="button" key=${x.i} class=${x.utama ? "utama" : ""} onClick=${() => ke(x.i)}><b>${x.t}</b>${x.s ? html`<span>${x.s}</span>` : null}</button>`)}</div>` : null}</section>` : null}
    <article class="dk2-isi">${blok.map(([k, x, no], i) => BLOK[k] ? html`<${BLOK[k]} data-i=${i}>${x}</${BLOK[k]}>` : k === "js" ? html`<p class="dk2-js">${x}</p>` : k === "li" ? html`<p class="dk2-li">${x}</p>` : k === "ol" ? html`<p class=${"dk2-ol" + (no.length > 2 ? " lebar" : "")}><span>${no}</span>${x}</p>` : html`<p>${x}</p>`)}</article></div>`;
}

// untuk Asisten AI: daftar & isi dokumen yang boleh dibaca akun ini
export function dokumenUntukAI(jenis, cari = "") {
  const k = String(cari || "").toLowerCase().split(/\s+/).filter(x => x.length > 2);
  const l = dokumenTerlihat(jenis).map(d => ({ d, skor: k.reduce((a, w) => a + (`${d.judul} ${d.kategori}`.toLowerCase().includes(w) ? 3 : 0) + ((d.isi || "").toLowerCase().includes(w) ? 1 : 0), 0) }))
    .sort((a, b) => b.skor - a.skor);
  const pilih = (k.length ? l.filter(x => x.skor > 0) : l).slice(0, 4);
  return { daftar: l.map(x => `${x.d.judul} (${x.d.kategori})`), dokumen: pilih.map(x => ({ judul: x.d.judul, kategori: x.d.kategori, isi: (x.d.isi || "").slice(0, pilih.length > 1 ? 6000 : 15000) })) };
}
