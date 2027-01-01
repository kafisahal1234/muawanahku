// v8.76 Admin → Poster Beranda Tamu (dulu "Tampilan Beranda", v5.77): poster/foto/video yang tampil di halaman tamu. Data tetap mk_slide.
import { useState } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Btn, Sheet, Field, Seg, Confirm } from "./ui.js";
import { put, del, toast, uid } from "./store.js";
import { unggahBerkas, hapusBerkas } from "./cloud.js";
import * as L from "./logic.js";
import { me, kelolaKonten } from "./common.js";
import { slideDb, statusSlide, fotoSlide, MAKS_SLIDE, linkAman } from "./beranda_geser.js";
import { PosterTamu, susunPoster, slideLama } from "./poster_tamu.js";
import { PSB } from "./psb_tamu.js";
import { selaraskanPublik } from "./publik.js";

const TIPE = [["foto", "Foto pondok"], ["poster", "Poster"], ["video", "Video"], ["polos", "Tulisan saja"]];
const NAMA_TIPE = { foto: "Foto pondok", poster: "Poster", video: "Video", polos: "Tulisan saja" };
const MAKS_VIDEO = 660000, MAKS_DETIK = 15; // MP4 ≤ ±650 KB (jadi ≤ ±880 KB sebagai teks; batas dokumen database 1 MB)
const KET_STATUS = { aktif: "Tampil", nonaktif: "Dimatikan", terjadwal: "Terjadwal", berakhir: "Sudah berakhir" };
// poster bawaan aplikasi yang ikut dilihat tamu
const BAWAAN = { gelombang: ["Spanduk gelombang pendaftaran", "Tampil paling depan selama gelombangnya dibuka, lalu hilang sendiri."], kenali: ["Gedung dan motto pondok", "Selalu tampil, di depan poster lainnya."], psb: ["Penerimaan Santri Baru " + PSB.tahun, "Diganti sendiri bila Anda menayangkan poster atau video PSB yang baru."], jadwal: ["Jadwal PSB " + PSB.tahun, "Gelombang dan sisa hari dihitung sendiri."] };
const SEBAB = { psb: "Poster PSB lama, sudah digantikan poster PSB bawaan. Nyalakan untuk memakainya lagi.", penuh: `Paling banyak ${MAKS_SLIDE} poster yang tampil.` };
const isAdmin = () => kelolaKonten();

// kecilkan foto/poster → JPEG lebar maks. 1080 px, ≤ ±460 KB (batas aturan database 600 KB)
async function kecilkan(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("Gambar tidak bisa dibaca.")); i.src = url; });
    let maks = 1080, q = .8, hasil = "";
    for (let k = 0; k < 6; k++) {
      const s = Math.min(1, maks / img.naturalWidth), c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      const x = c.getContext("2d"); x.fillStyle = "#0B5A3A"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      hasil = c.toDataURL("image/jpeg", q); if (hasil.length < 460000) break; q -= .08; maks -= 140;
    }
    return { url: hasil, rasio: img.naturalWidth / img.naturalHeight };
  } finally { URL.revokeObjectURL(url); }
}

// video: baca MP4 → teks data; periksa bisa diputar, durasi pendek, ukuran kecil
async function bacaVideo(file) {
  if (file.size > MAKS_VIDEO) throw new Error(`Video ${Math.round(file.size / 1024)} KB, terlalu besar. Maksimal sekitar ${Math.round(MAKS_VIDEO / 1024)} KB (±10 detik, tanpa suara). Kecilkan dulu.`);
  const url = URL.createObjectURL(file);
  try {
    const m = await new Promise((ok, no) => { const v = document.createElement("video"); v.preload = "metadata"; v.muted = true; v.onloadedmetadata = () => ok({ d: v.duration, w: v.videoWidth, h: v.videoHeight }); v.onerror = () => no(new Error("Video tidak bisa diputar. Gunakan MP4 (H.264).")); v.src = url; });
    if (m.d > MAKS_DETIK + .5) throw new Error(`Video ${Math.round(m.d)} detik, terlalu panjang. Maksimal ${MAKS_DETIK} detik.`);
    const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new Error("Video gagal dibaca.")); r.readAsDataURL(file); });
    return { url: "data:video/mp4;base64," + data.slice(data.indexOf(",") + 1), rasio: m.w / Math.max(1, m.h) };
  } finally { URL.revokeObjectURL(url); }
}

// v26.6: daftar ini memakai susunan yang sama dengan halaman tamu (susunPoster), jadi yang terlihat di sini = yang dilihat tamu
export function BerandaAtur() {
  useApp();
  const [form, setForm] = useState(null), [hapus, setHapus] = useState(null), db = slideDb(), isi = db.filter(s => !slideLama(s)), adm = isAdmin(), sid = me() && me().id;
  const { tampil, lewat } = susunPoster(db), tetangga = (n, arah) => { const t = tampil[n + arah]; return t && !t.bawaan ? t : null; };
  const geser = async (s, t) => { // tukar tempat; ts tidak diubah karena menentukan poster PSB mana yang lebih baru
    const l = db.slice(), a = l.findIndex(x => x.id === s.id), b = l.findIndex(x => x.id === t.id); [l[a], l[b]] = [l[b], l[a]];
    for (const [n, x] of l.entries()) if (x.urut !== n + 1) await put("slide", x.id, strip({ ...x, urut: n + 1, oleh: sid }));
    kirim();
  };
  const nyala = async (s, aktif) => { await put("slide", s.id, strip({ ...s, aktif, oleh: sid, ts: Date.now() })); kirim(); };
  const aksi = (s, n, on) => (adm ? html`<div class="ba-aksi">${n != null && (tetangga(n, -1) || tetangga(n, 1)) ? html`<button type="button" class="icon-btn" aria-label="Naikkan" disabled=${!tetangga(n, -1)} onClick=${() => geser(s, tetangga(n, -1))}><${Icon} n="up" s=${18} /></button>
      <button type="button" class="icon-btn" aria-label="Turunkan" disabled=${!tetangga(n, 1)} onClick=${() => geser(s, tetangga(n, 1))}><${Icon} n="down" s=${18} /></button>` : null}
    <button type="button" class="ba-sw" aria-pressed=${on} aria-label=${on ? "Matikan" : "Tayangkan"} onClick=${() => nyala(s, !on)}><i></i></button>
    <button type="button" class="icon-btn" aria-label="Ubah" onClick=${() => setForm({ ...s })}><${Icon} n="edit" s=${18} /></button></div>` : null);
  const ket = s => html`<small>${NAMA_TIPE[s.tipe]}${linkAman(s.link) ? " · ada tautan" : ""}${s.mulai || s.akhir ? ` · ${s.mulai ? L.fmtTgl(s.mulai, false) : "…"} – ${s.akhir ? L.fmtTgl(s.akhir, false) : "…"}` : ""}</small>`;
  return html`<${SubHeader} title="Poster Beranda Tamu" sub=${`${tampil.length} poster tampil`} />
    <div class="wrap">
      <${Card}><p class="small" style="margin:0">Daftar ini sama dengan yang dilihat <b>siapa saja tanpa akun</b> di login.muawanahqu.com, urut dari atas. Beranda ustadz dan wali tidak berubah.</p></${Card}>
      ${adm ? html`<div class="btn-row mt8 mb8">${isi.length >= MAKS_SLIDE ? html`<p class="small" style="margin:0 2px">Sudah ${MAKS_SLIDE} poster (batas). Hapus atau ubah salah satu untuk menggantinya.</p>` : html`<${Btn} icon="plus" onClick=${() => setForm({ tipe: "poster", kecil: "", arab: "", judul: "", ket: "", link: "", tombol: "", foto: "", mode: "pas", mulai: "", akhir: "", aktif: true, urut: Math.max(0, ...db.map(s => s.urut || 0)) + 1 })}>Tambah poster</${Btn}>`}</div>` : html`<p class="small">Hanya Admin yang bisa mengubah.</p>`}
      <h3 class="ba-h">Yang tampil sekarang</h3>
      <div class="ba-list">${tampil.map((s, n) => { const b = BAWAAN[s.bawaan]; return html`<${Card} key=${s.id}>
        <div class="pt ba-pt" inert><${PosterTamu} s=${s} foto=${s.foto} diam /></div>
        <div class="ba-tx"><b>${n + 1}. ${b ? b[0] : s.judul || s.kecil || NAMA_TIPE[s.tipe]}</b>${b ? html`<small>${b[1]}</small><i class="ba-st">Bawaan aplikasi</i>` : ket(s)}</div>
        ${b ? null : aksi(s, n, true)}</${Card}>`; })}</div>
      ${lewat.length ? html`<h3 class="ba-h">Tersimpan, tidak tampil</h3><div class="ba-list">${lewat.map(({ s, sebab }) => { const st = statusSlide(s), foto = fotoSlide(s.foto); return html`<${Card} key=${s.id}>
        <div class="ba-row"><span class="ba-th" style=${foto && s.tipe !== "video" ? `background-image:url(${foto})` : ""}>${s.tipe === "video" && foto ? html`<video src=${foto} muted playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover;border-radius:inherit"></video>` : foto ? "" : html`<b style="font-size:20px">Aa</b>`}</span>
          <div class="ba-tx"><b>${s.judul || s.kecil || NAMA_TIPE[s.tipe]}</b>${ket(s)}${sebab === "status" ? html`<i class=${"ba-st " + st}>${KET_STATUS[st]}</i>` : html`<small>${SEBAB[sebab]}</small>`}</div></div>
        ${aksi(s, null, sebab === "status" && !!s.aktif)}</${Card}>`; })}</div>` : null}
    </div>
    ${form ? html`<${FormSlide} f0=${form} sid=${sid} onClose=${() => setForm(null)} onHapus=${s => { setForm(null); setHapus(s); }} />` : null}
    <${Confirm} open=${!!hapus} danger title="Hapus poster?" text="Poster ini hilang dari halaman tamu." yes="Hapus" onYes=${async () => { const s = hapus; setHapus(null); await del("slide", s.id); hapusBerkas(s.foto); kirim(); toast("Dihapus"); }} onNo=${() => setHapus(null)} />`;
}
const kirim = () => { setTimeout(() => selaraskanPublik(true), 1200); }; // salinan untuk tamu langsung diperbarui
const strip = s => { const { id, ...d } = s; return d; };

function Pratinjau({ f }) { return html`<div class="pt ba-pt"><${PosterTamu} s=${f} foto=${f.foto} diam /></div>`; }
function FormSlide({ f0, sid, onClose, onHapus }) {
  const [f, setF] = useState(f0), [sibuk, setSibuk] = useState(false), set = (k, v) => setF(o => ({ ...o, [k]: v })), baru = !f0.id, [rasio, setRasio] = useState(null);
  const pilihFoto = async e => {
    const file = e.target.files && e.target.files[0]; e.target.value = ""; if (!file) return;
    setSibuk(true);
    try { const r = f.tipe === "video" ? await bacaVideo(file) : await kecilkan(file); set("foto", r.url); setRasio(r.rasio); if ((f.tipe === "poster" || f.tipe === "video") && Math.abs(r.rasio - 16 / 9) < .08) set("mode", "pas"); }
    catch (er) { toast(er.message || "Gambar gagal dibaca.", "err"); } finally { setSibuk(false); }
  };
  const simpan = async () => {
    if (f.tipe !== "polos" && !f.foto) return toast(f.tipe === "video" ? "Pilih video dulu." : "Pilih gambar dulu.", "err");
    if (f.tipe === "polos" && !(f.kecil || f.arab || f.judul || f.ket)) return toast("Isi tulisan dulu.", "err");
    if ((f.link || "").trim() && !linkAman(f.link)) return toast("Tautan harus diawali https://", "err");
    if (f.mulai && f.akhir && f.akhir < f.mulai) return toast("Tanggal akhir sebelum tanggal mulai.", "err");
    const d = { urut: f.urut || 1, tipe: f.tipe, kecil: (f.kecil || "").trim(), arab: (f.arab || "").trim(), link: (f.link || "").trim(), tombol: (f.tombol || "").trim(), judul: (f.judul || "").trim(), ket: (f.ket || "").trim(), foto: f.tipe === "polos" ? "" : f.foto, mode: f.mode === "potong" ? "potong" : "pas", mulai: f.mulai || "", akhir: f.akhir || "", aktif: !!f.aktif, oleh: sid, ts: Date.now() };
    setSibuk(true); const id = f.id || uid("sl");
    // Blaze: gambar/video baru diunggah ke Storage (dokumen hanya memuat alamat); gagal → tetap data URL seperti dulu
    if (L.blazeAktif() && d.foto && d.foto.startsWith("data:")) { const vid = d.tipe === "video", url = await unggahBerkas(`slide/${id}_${Date.now()}.${vid ? "mp4" : "jpg"}`, d.foto, vid ? "video/mp4" : "image/jpeg"); if (url) d.foto = url; }
    const ok = await put("slide", id, d); setSibuk(false);
    if (ok) { if (f0.foto && f0.foto !== d.foto) hapusBerkas(f0.foto); kirim(); toast(baru ? "Ditambahkan" : "Disimpan"); onClose(); }
  };
  const ganti = k => { set("tipe", k); if (k === "polos" || (k === "video") !== (f.tipe === "video")) { set("foto", ""); setRasio(null); } };
  const inp = (k, label, ph, mx) => html`<${Field} label=${label}><input class="in" value=${f[k] || ""} placeholder=${ph} maxlength=${mx} onInput=${e => set(k, e.target.value)} /></${Field}>`;
  const lebarBeda = rasio && Math.abs(rasio - 16 / 9) > .08;
  return html`<${Sheet} open=${true} title=${baru ? "Tambah poster" : "Ubah poster"} onClose=${onClose}>
    <${Pratinjau} f=${f} />
    <p class="small" style="margin:6px 2px 10px">Seperti ini poster terlihat di halaman tamu. Poster 16:9 tampil utuh, tidak tertutup apa pun.</p>
    <${Seg} items=${TIPE} value=${f.tipe} onChange=${ganti} small />
    ${f.tipe === "polos" ? null : html`<${Field} label=${f.tipe === "poster" ? "Poster" : f.tipe === "video" ? "Video" : "Foto"} hint=${f.tipe === "video" ? "MP4 16:9, maksimal 15 detik dan ±650 KB, tanpa suara. Berputar otomatis berulang." : "Poster 16:9 (1080×608) paling pas. JPG atau PNG. Otomatis dikecilkan."}>
      <label class="btn outline ba-up"><${Icon} n=${f.tipe === "video" ? "play" : "image"} s=${18} /> ${sibuk ? "Memproses…" : f.foto ? (f.tipe === "video" ? "Ganti video" : "Ganti gambar") : (f.tipe === "video" ? "Pilih video" : "Pilih gambar")}<input type="file" accept=${f.tipe === "video" ? "video/mp4" : "image/*"} hidden onChange=${pilihFoto} /></label></${Field}>`}
    ${f.tipe === "poster" || f.tipe === "video" ? html`<${Field} label="Cara menampilkan" hint=${lebarBeda ? "Ukuran poster bukan 16:9. Pilih cara yang paling baik di pratinjau." : ""}><${Seg} items=${[["pas", "Pas lebar"], ["potong", "Potong tengah"]]} value=${f.mode} onChange=${v => set("mode", v)} small /></${Field}>` : null}
    ${inp("kecil", "Baris kecil (opsional)", "Contoh: HR. Bukhari", 60)}
    <${Field} label="Teks Arab (opsional)" hint="Tampil di atas judul. Kosongkan bila tidak perlu."><textarea class="in ba-ar" dir="rtl" lang="ar" rows="2" maxlength="300" value=${f.arab || ""} onInput=${e => set("arab", e.target.value)}></textarea></${Field}>
    ${inp("judul", "Judul / arti (opsional)", "Tulisan utama", 120)}
    ${inp("ket", "Keterangan (opsional)", "Tulisan pendek di bawah judul", 120)}
    <${Field} label="Tautan (opsional)" hint="Misal formulir pendaftaran. Poster ini bisa diketuk untuk membuka tautan."><input class="in" type="url" inputmode="url" value=${f.link || ""} placeholder="https://…" maxlength="300" onInput=${e => set("link", e.target.value)} /></${Field}>
    <div class="btn-row"><${Field} label="Mulai tayang"><input class="in" type="date" value=${f.mulai || ""} onInput=${e => set("mulai", e.target.value)} /></${Field}><${Field} label="Berakhir"><input class="in" type="date" value=${f.akhir || ""} onInput=${e => set("akhir", e.target.value)} /></${Field}></div>
    <p class="small" style="margin:0 2px 10px">Tanggal boleh dikosongkan: tayang terus sampai dimatikan.</p>
    <${Btn} icon="check" onClick=${simpan} disabled=${sibuk}>Simpan</${Btn}>${baru ? null : html`<div class="mt8"><${Btn} kind="ghost" icon="trash" onClick=${() => onHapus(f0)}>Hapus poster</${Btn}></div>`}</${Sheet}>`;
}
