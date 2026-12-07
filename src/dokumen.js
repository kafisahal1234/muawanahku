// v6.5 Arsip Dokumen Pondok (keputusan pengguna): semua ustadz/staf membaca semua dokumen; wali hanya dokumen "Untuk santri & wali"
// (mis. aturan santri) — SOP guru dll. tidak terlihat. Dikelola Admin & pimpinan (Mudir, para Wadir). Asisten AI ikut membaca isi teksnya.
// mk_dokumen/<id> { judul ≤150, kategori, untuk: "staf"|"semua", isi (teks ≤60000), namaFile?, ukuran?, oleh, ts }
// mk_dokumenFile/<id> { file: "data:application/pdf;base64,…" (≤ ±690 KB berkas), untuk } — diunduh hanya saat dibuka (tanpa Storage).
import { useState, useEffect } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Empty, Btn, Sheet, Field, SearchBox, Confirm } from "./ui.js";
import { S, all, get, put, del, toast, uid, bacaSekali, tulisLangsung, hapusLangsung } from "./store.js";
import { bacaBerkas } from "./berkas.js";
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

export function Dokumen() {
  useApp();
  const [q, setQ] = useState(""), [kat, setKat] = useState(""), [form, setForm] = useState(null), kelola = bolehKelola();
  const k = q.trim().toLowerCase(), semua = dokumenTerlihat();
  const l = semua.filter(d => (!kat || d.kategori === kat) && (!k || `${d.judul} ${d.kategori} ${d.isi || ""}`.toLowerCase().includes(k)));
  const ada = KATEGORI.filter(c => semua.some(d => d.kategori === c));
  return html`<${SubHeader} title="Dokumen Pondok" sub=${wali() ? "Aturan & informasi untuk santri dan wali" : `${semua.length} dokumen`} />
    <div class="wrap">
      ${kelola ? html`<${Btn} onClick=${() => setForm({ judul: "", kategori: KATEGORI[0], untuk: "staf", isi: "" })}><${Icon} n="plus" s=${18} /> Tambah dokumen</${Btn}>` : null}
      <${SearchBox} value=${q} onInput=${setQ} ph="Cari judul atau isi dokumen" />
      ${ada.length > 1 ? html`<div class="dk-kat" role="group" aria-label="Kategori"><button type="button" class=${!kat ? "on" : ""} onClick=${() => setKat("")}>Semua</button>${ada.map(c => html`<button type="button" class=${kat === c ? "on" : ""} onClick=${() => setKat(c)}>${c}</button>`)}</div>` : null}
      <${Card}>${l.length ? html`<div class="dk-list">${l.map(d => html`<button type="button" class="dk-row" key=${d.id} onClick=${() => nav.go("dokumenBaca", { id: d.id })}>
        <span class=${"dk-ic" + (d.namaFile ? " pdf" : "")}><${Icon} n="file" s=${20} /></span>
        <span class="dk-t"><b>${d.judul}</b><small>${d.kategori}${d.namaFile ? " · PDF" : ""}${!wali() ? (d.untuk === "semua" ? " · Untuk santri & wali" : " · Khusus ustadz") : ""}</small></span><${Icon} n="right" s=${18} /></button>`)}</div>`
        : html`<${Empty} t=${semua.length ? "Tidak ada dokumen yang cocok." : kelola ? "Belum ada dokumen. Tambahkan aturan santri, SOP, atau surat keputusan agar mudah dicari." : "Belum ada dokumen."} icon="file" />`}</${Card}>
      ${!wali() ? html`<p class="fab-note">Dokumen "Untuk santri & wali" juga terlihat di akun wali. Asisten AI bisa membaca isi teks dokumen.</p>` : null}</div>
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
  if (!d || (wali() && d.untuk !== "semua")) return html`<${SubHeader} title="Dokumen" /><div class="wrap"><${Card}><${Empty} t="Dokumen tidak ditemukan." icon="file" /></${Card}></div>`;
  const buka = async () => {
    setSibuk(true);
    try { const f = await bacaSekali("dokumenFile", d.id); if (!f || !f.file) throw new Error("Berkas belum bisa diunduh. Periksa sinyal lalu coba lagi.");
      const b = await (await fetch(f.file)).blob(), u = URL.createObjectURL(new Blob([b], { type: "application/pdf" }));
      const w = window.open(u, "_blank", "noopener"); if (!w) { const a = document.createElement("a"); a.href = u; a.download = d.namaFile || d.judul + ".pdf"; document.body.appendChild(a); a.click(); a.remove(); }
      setTimeout(() => URL.revokeObjectURL(u), 60000);
    } catch (e) { toast(e.message || "Berkas gagal dibuka.", "err"); }
    setSibuk(false);
  };
  return html`<${SubHeader} title=${d.judul} sub=${d.kategori} right=${kelola ? html`<button type="button" class="sub-tanya" aria-label="Ubah dokumen" onClick=${() => setUbah(true)}><${Icon} n="edit" s=${18} /></button>` : null} />
    <div class="wrap">
      ${d.namaFile ? html`<button type="button" class="dk-buka" disabled=${sibuk} onClick=${buka}><span class="dk-ic pdf"><${Icon} n="file" s=${20} /></span><span class="dk-t"><b>${sibuk ? "Mengunduh…" : "Buka berkas PDF"}</b><small>${d.namaFile}${d.ukuran ? " · " + ukuranTeks(d.ukuran) : ""}</small></span><${Icon} n="download" s=${18} /></button>` : null}
      ${d.isi ? html`<${Card}><div class="dk-isi">${d.isi}</div></${Card}>` : null}
      ${!wali() ? html`<p class="fab-note">${d.untuk === "semua" ? "Terlihat oleh ustadz, staf, dan wali santri." : "Khusus ustadz & staf, tidak terlihat oleh wali."}</p>` : null}
      ${kelola ? html`<button type="button" class="link dk-hapus" onClick=${() => setHapus(true)}>Hapus dokumen</button>` : null}</div>
    ${ubah ? html`<${FormDokumen} awal=${d} onClose=${() => setUbah(false)} />` : null}
    <${Confirm} open=${hapus} title="Hapus dokumen?" text=${d.judul} yes="Hapus" danger onYes=${async () => { setHapus(false); if (d.namaFile) { if (S.mode === "db") await hapusLangsung("dokumenFile", d.id); else await del("dokumenFile", d.id); } await del("dokumen", d.id); toast("Dokumen dihapus"); nav.back(); }} onNo=${() => setHapus(false)} />`;
}

// untuk Asisten AI: daftar & isi dokumen yang boleh dibaca akun ini
export function dokumenUntukAI(jenis, cari = "") {
  const k = String(cari || "").toLowerCase().split(/\s+/).filter(x => x.length > 2);
  const l = dokumenTerlihat(jenis).map(d => ({ d, skor: k.reduce((a, w) => a + (`${d.judul} ${d.kategori}`.toLowerCase().includes(w) ? 3 : 0) + ((d.isi || "").toLowerCase().includes(w) ? 1 : 0), 0) }))
    .sort((a, b) => b.skor - a.skor);
  const pilih = (k.length ? l.filter(x => x.skor > 0) : l).slice(0, 4);
  return { daftar: l.map(x => `${x.d.judul} (${x.d.kategori})`), dokumen: pilih.map(x => ({ judul: x.d.judul, kategori: x.d.kategori, isi: (x.d.isi || "").slice(0, pilih.length > 1 ? 6000 : 15000) })) };
}
