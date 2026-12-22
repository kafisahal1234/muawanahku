// v6.80–v6.82 Buku PDF asli — menu Tajwid & Buku Iqra (keputusan pengguna 15 Des 2026: "Asli PDF", "di buat menu saja, tinggal klik",
// "menu yang sebelumnya dihapus", "terhubung antara file satu dengan lainnya — bahas makhraj apa, dalilnya ada di kitab", "geser kanan kiri
// kaya Al-Qur'an, fitur-fiturnya kaya Al-Qur'an").
// • Berkas PDF TIDAK di repo/kode (repo publik). Disimpan di Cloud Storage buku/<id>.pdf|jpg, daftar di kalender/setelan.bukuPdf
//   [{id, kunci?, menu: "iqra"|"tajwid", judul, url, sampul, b, hal, oleh, ts}] — hanya akun pondok (staf & wali) yang bisa membuka; tamu tidak.
//   Diisi lewat workflow buku_masuk.yml (Drive pribadi → Storage) atau tombol "Tambah PDF" (Admin/pimpinan).
// • Peta isi tiap buku (bab, topik, rujukan silang) di buku_peta.js — dikenali lewat `kunci`.
// • Layar: menu (tajwid/iqra) = lanjutkan membaca + kotak buku + belajar per topik + penanda; bukuTopik = semua halaman tentang satu topik
//   dari semua buku; bacaPdf = pembaca geser kiri-kanan per halaman (pdf.js) + daftar isi, penanda, terkait (dalil/penjelasan/latihan),
//   perbesar (ketuk dua kali / cubit), mode malam, lompat halaman, ingat halaman terakhir, tersimpan di HP setelah sekali dibuka.
import { useState, useEffect, useRef, useLayoutEffect } from "preact/hooks";
import { html, nav, useApp, Icon, SubHeader, Card, Btn, Sheet, Field, Confirm, Kerangka, Seg } from "./ui.js";
import { S, put, toast, uid } from "./store.js";
import { me } from "./common.js";
import { unggahBesar, hapusBerkas } from "./cloud.js";
import { muatPDF } from "./berkas.js";
import { tambahXP, simpanSkor, diamkan, PetaMakhraj, VideoDaftar, subHuruf, KREDIT_PETA } from "./tajwid_alat.js";
import { PosisiHuruf } from "./tajwid_gambar.js";
import { BUKU, KUNCI_JUDUL, TEMA, GRUP, HURUF, PERAN_PENDEK, MAKHRAJ, WARNA_MAKHRAJ, temaById, temaHalaman, rujukanHalaman, babDari, rapiHalaman, kunciIqro } from "./buku_peta.js";

const PENGELOLA = ["admin", "mudir", "wadir_tahfidz", "wadir_kurikulum"];
const MAKS = 40 * 1024 * 1024;
const NAMA_MENU = { iqra: "Buku Iqra", tajwid: "Tajwid", fiqih: "Fiqih" };
export const bolehKelolaBuku = () => { const m = nav.user && nav.user.kind === "staff" && me(); return !!m && (m.roles || []).some(r => PENGELOLA.includes(r)); };
const setelanKal = () => (S.data.kalender || {}).setelan || {};
const semuaBuku = () => (Array.isArray(setelanKal().bukuPdf) ? setelanKal().bukuPdf : []);
export const kunciDari = b => (b && (b.kunci || KUNCI_JUDUL[b.judul] || (b.menu === "iqra" && kunciIqro(b.judul)))) || null;
const urutBuku = l => l.map((b, i) => [b, i]).sort((x, y) => ((BUKU[kunciDari(x[0])] || {}).urut || 99) - ((BUKU[kunciDari(y[0])] || {}).urut || 99) || x[1] - y[1]).map(x => x[0]);
export const daftarBuku = menu => urutBuku(semuaBuku().filter(b => b.menu === menu));
export const bukuKunci = k => semuaBuku().find(b => kunciDari(b) === k) || null;
const simpanDaftar = l => put("kalender", "setelan", { ...setelanKal(), bukuPdf: l });
const mb = b => (b >= 10485760 ? Math.round(b / 1048576) : (b / 1048576).toFixed(1).replace(".", ",")) + " MB";
const judulDari = f => (f.name || "Buku").replace(/\.pdf$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
const LS = { baca(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, tulis(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const pesanGagal = e => {
  const k = (e && (e.code || e.message)) || "";
  if (k === "offline") return "Tidak ada internet. Sambungkan internet lalu coba lagi.";
  if (k === "storage") return "Penyimpanan berkas belum aktif. Pastikan Fitur paket Blaze menyala (Akun → Notifikasi).";
  if (/unauthorized|permission/i.test(k)) return "Ditolak server. Aturan Storage terbaru belum di-Publish di Firebase Console.";
  return "Unggah gagal. Coba lagi saat sinyal lebih baik.";
};
// penanda & halaman terakhir (di HP saja)
const tandaSemua = () => LS.baca("mq:pdf-tanda", []);
const adaTanda = (id, hal) => tandaSemua().some(t => t.id === id && t.hal === hal);
const togTanda = (id, hal) => { const l = tandaSemua(), ada = l.some(t => t.id === id && t.hal === hal); LS.tulis("mq:pdf-tanda", ada ? l.filter(t => !(t.id === id && t.hal === hal)) : [{ id, hal, ts: Date.now() }, ...l].slice(0, 100)); return !ada; };
const ingatAkhir = (b, hal) => { LS.tulis("mq:pdf:" + b.id, hal); LS.tulis("mq:pdf-akhir:" + b.menu, { id: b.id, hal, ts: Date.now() }); };
// v6.87 topik yang sudah dipelajari (rujukannya pernah dibuka) — di HP saja
const sudahSemua = () => LS.baca("mq:bt-lihat", {});
export const sudah = id => !!sudahSemua()[id];
export const tandaiTopik = id => { const o = sudahSemua(); if (!o[id]) { o[id] = Date.now(); LS.tulis("mq:bt-lihat", o); } };
// buka halaman buku lain dari rujukan [kunci, hal, …]
export function bukaRujukan(r) {
  const b = bukuKunci(r[0]);
  if (!b) return toast("Buku ini belum tersedia di aplikasi.", "err");
  nav.go("bacaPdf", { id: b.id, hal: r[1] });
}
const labelRef = r => r[3] || babDari(r[0], r[1]) || (r[2] > r[1] ? `Hal. ${r[1]}–${r[2]}` : `Hal. ${r[1]}`);

// sampul (halaman 1) + jumlah halaman, dibaca di HP dari berkas yang dipilih (Tambah PDF)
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
const tersimpan = new Map(); // url → sudah ada di simpanan HP (service worker)
function useTersimpan(l) {
  const [, setV] = useState(0);
  useEffect(() => { if (!window.caches) return; let hidup = true;
    caches.open("mk-berkas-v1").then(c => Promise.all(l.map(b => c.match(b.url, { ignoreVary: true }).then(r => { const a = !!r; if (tersimpan.get(b.url) !== a) { tersimpan.set(b.url, a); return 1; } })))).then(r => { if (hidup && r.some(Boolean)) setV(v => v + 1); }).catch(() => { });
    return () => { hidup = false; }; }, [l.map(b => b.url).join()]);
}

// ---------- kotak buku (menu) + kelola untuk Admin/pimpinan ----------
export function RakPdf({ menu }) {
  const inp = useRef(), [baru, setBaru] = useState(null), [atur, setAtur] = useState(null), [hapus, setHapus] = useState(null);
  const l = daftarBuku(menu), kelola = bolehKelolaBuku();
  useTersimpan(l);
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
  const buang = async b => { if (await simpanDaftar(semuaBuku().filter(x => x.id !== b.id))) { hapusBerkas(b.url); hapusBerkas(b.sampul); setHapus(null); setAtur(null); toast("Buku dihapus"); } };
  if (!l.length && !kelola) return html`<div class="bp-kosong"><${Icon} n="book" s=${22} /><span>Buku sedang disiapkan. Coba buka lagi nanti.</span></div>`;
  return html`<section class="bp-rak">
    ${l.length ? html`<div class="bp-grid">${l.map(b => { const m = BUKU[kunciDari(b)] || {};
      return html`<div class="bp-kartu" key=${b.id}>
        <button type="button" class="bp-buka" onClick=${() => nav.go("bacaPdf", { id: b.id })}>
          <span class="bp-sampul"><${Sampul} b=${b} />${(() => { const h = LS.baca("mq:pdf:" + b.id, 0); return h > 1 && b.hal ? html`<i class="bp-maju" title=${"Terakhir dibaca halaman " + h}><i style=${`transform:scaleX(${Math.min(1, h / b.hal)})`}></i></i>` : null; })()}</span>
          <span class="bp-t">${m.peran ? html`<i class="bp-peran" style=${`--w:${m.warna || "#2E8B6E"}`}>${PENDEK(m.peran)}</i>` : null}<b>${b.judul}</b>
            ${m.ket ? html`<span class="bp-ket">${m.ket}</span>` : null}
            <small>${b.hal ? b.hal + " hal · " : ""}${mb(b.b || 0)}${tersimpan.get(b.url) ? html` · <em>di HP</em>` : ""}</small></span></button>
        ${kelola ? html`<button type="button" class="bp-atur" aria-label=${"Atur " + b.judul} onClick=${() => setAtur({ ...b, judulBaru: b.judul })}><${Icon} n="dots" s=${18} /></button>` : null}
      </div>`; })}</div>` : null}
    ${kelola ? html`<button type="button" class="bp-tambah" onClick=${() => inp.current && inp.current.click()}><${Icon} n="plus" s=${16} w=${2.6} />Tambah PDF</button>` : null}
    ${kelola && menu === "iqra" && !l.some(b => /^iqro-\d/.test(kunciDari(b) || "")) ? html`<p class="bp-saran">Buku Iqro' jilid 1–6 belum ada. Tambahkan PDF tiap jilid dengan judul <b>Iqro Jilid 1</b>, <b>Iqro Jilid 2</b>, dan seterusnya — otomatis tersambung ke materi tiap jilid.</p>` : null}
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
      <${Btn} kind="danger" icon="trash" onClick=${() => setHapus(atur)}>Hapus buku</${Btn}></div>` : null}</${Sheet}>
    <${Confirm} open=${!!hapus} danger title="Hapus buku ini?" text=${hapus ? `"${hapus.judul}" hilang dari semua akun.` : ""} yes="Hapus" onYes=${() => buang(hapus)} onNo=${() => setHapus(null)} />
  </section>`;
}

// ---------- sampul (halaman 1, ikut dirapikan bila buku punya potongan) ----------
function Sampul({ b }) {
  if (!b || !b.sampul) return html`<${Icon} n="book" s=${24} />`;
  const k = kunciDari(b), r = rapiHalaman(k, 1), uk = (BUKU[k] || {}).ukuran;
  if (!r || !uk || r.potong.join() === "0,0,1,1") return html`<img src=${b.sampul} alt="" loading="lazy" decoding="async" />`;
  const [x0, y0, x1, y1] = r.potong, rw = x1 - x0, rh = y1 - y0, asp = (uk[0] * rw) / (uk[1] * rh);
  return html`<span class=${"bp-kp " + (asp > 1.38 ? "lebar" : "tinggi")} style=${`aspect-ratio:${asp.toFixed(4)}`}>
    <img src=${b.sampul} alt="" loading="lazy" decoding="async" style=${`width:${(100 / rw).toFixed(3)}%;height:${(100 / rh).toFixed(3)}%;left:${(-x0 / rw * 100).toFixed(3)}%;top:${(-y0 / rh * 100).toFixed(3)}%`} /></span>`;
}

// ---------- layar menu: Tajwid / Buku Iqra ----------
const PENDEK = p => PERAN_PENDEK[p] || p || "";
export const namaPendek = n => n.split(" (")[0];
export const normal = t => (t || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ'’`ʼ\-]/g, "").replace(/\s+/g, " ").trim();
export const TAB = {
  tajwid: [["huruf", "Huruf"], ["makhraj", "Makhraj"], ["hukum", "Hukum"], ["dasar", "Dasar"]],
  iqra: [["jilid", "Jilid 1–6"], ["iqra", "Cara mengajar"], ["kait", "Kaitan tajwid"]],
};
export const PENGANTAR = {
  huruf: "Ketuk huruf untuk membuka kartu hurufnya, penjelasan makhraj, latihan lafal, dan dalilnya.",
  makhraj: "Lima tempat keluarnya huruf. Mulai dari sini bila baru belajar tajwid.",
  hukum: "Sifat huruf dan hukum bacaan, lengkap dengan dalilnya di Muqaddimah Al-Jazariyah.",
  dasar: "Pengertian tajwid, qiraah, kesalahan membaca, dan cara memulai bacaan.",
  jilid: "Materi tiap jilid dan cara menanamkan konsepnya, dengan contoh halaman.",
  iqra: "Langkah mengajar Iqro' di kelas, dari salam pembuka sampai doa penutup.",
  kait: "Hukum tajwid yang mulai dikenalkan di jilid Iqro', beserta dalilnya.",
};
export const KAIT_IQRA = ["qalqalah", "mad", "mim-sukun", "nun-sukun", "waqaf", "jalalah", "alif-lam"];
const WARNA_JILID = ["#2F8F86", "#E0913A", "#3E7CB1", "#8A5CC2", "#2E8B6E", "#C2553F"];
export const TemaBaris = ({ t, depan }) => html`<button type="button" class=${"bt-baris" + (sudah(t.id) ? " sudah" : "")} onClick=${() => nav.go("bukuTopik", { id: t.id })}>
  ${depan || (t.ar ? html`<span class="bt-ar" dir="rtl">${t.ar}</span>` : null)}<span class="bt-tx"><b>${t.judul}</b><small>${t.ket}</small></span>
  ${sudah(t.id) ? html`<span class="bt-cek" title="Sudah dipelajari"><${Icon} n="check" s=${13} w=${3} /></span>` : null}<${Icon} n="right" s=${17} c="#9AB0A5" /></button>`;
// topik di tiap tab (untuk hitungan "sudah dipelajari")
export const temaTab = tab => tab === "kait" ? KAIT_IQRA.map(id => temaById(id)).filter(Boolean) : tab === "makhraj" ? TEMA.filter(t => t.grup === "makhraj" && t.ar) : TEMA.filter(t => t.grup === tab);
const SATUAN = { huruf: "huruf", makhraj: "makhraj", hukum: "topik", dasar: "topik", jilid: "jilid", iqra: "topik", kait: "topik" };
export function Kemajuan({ tab }) {
  const l = temaTab(tab), n = l.filter(t => sudah(t.id)).length;
  if (!l.length) return null;
  return html`<div class="bt-maju"><span><b>${n}</b> dari ${l.length} ${SATUAN[tab] || "topik"} sudah dipelajari</span><i><i style=${`transform:scaleX(${n / l.length})`}></i></i></div>`;
}
export function Lanjutkan({ menu }) {
  const a = LS.baca("mq:pdf-akhir:" + menu, null), b = a && semuaBuku().find(x => x.id === a.id);
  if (!b) return null;
  const t = temaHalaman(kunciDari(b), a.hal)[0], n = b.hal || 0;
  return html`<button type="button" class="bt-lanjut" onClick=${() => nav.go("bacaPdf", { id: b.id, hal: a.hal })}>
    <span class="bt-lj-s"><${Sampul} b=${b} /></span>
    <span class="bt-tx"><small>Lanjutkan membaca</small><b>${b.judul}</b><small>Halaman ${a.hal}${n ? " dari " + n : ""}${t ? " · " + t.judul : ""}</small>
      ${n ? html`<i class="bt-lj-bar"><i style=${`transform:scaleX(${Math.min(1, a.hal / n)})`}></i></i>` : null}</span><${Icon} n="right" s=${18} /></button>`;
}
export function PenandaDaftar({ menu }) {
  const l = tandaSemua().map(t => ({ ...t, b: semuaBuku().find(x => x.id === t.id) })).filter(t => t.b && t.b.menu === menu);
  if (!l.length) return null;
  return html`<p class="bt-label">Penanda saya</p><div class="bt-kartu">${l.slice(0, 12).map(t => { const tm = temaHalaman(kunciDari(t.b), t.hal)[0];
    return html`<button type="button" class="bt-baris" onClick=${() => nav.go("bacaPdf", { id: t.id, hal: t.hal })}><span class="bt-tanda"><${Icon} n="bookmark2" s=${17} /></span>
      <span class="bt-tx"><b>${t.b.judul}</b><small>Halaman ${t.hal}${tm ? " · " + tm.judul : ""}</small></span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`; })}</div>`;
}
export function IsiTab({ tab }) {
  const grup = g => TEMA.filter(t => t.grup === g);
  if (tab === "huruf") return html`<div class="bt-huruf" dir="rtl">${HURUF.map(h => html`<button type="button" class=${sudah(h.id) ? "sudah" : ""} style=${`--w:${WARNA_MAKHRAJ[h.makhraj]}`} aria-label=${"Huruf " + h.nama} onClick=${() => nav.go("bukuTopik", { id: h.id })}><span>${h.ar}</span><small dir="ltr">${namaPendek(h.nama)}</small>${sudah(h.id) ? html`<em><${Icon} n="check" s=${10} w=${3.4} /></em>` : null}</button>`)}</div>
    <div class="bt-legenda">${Object.entries(MAKHRAJ).map(([k, m]) => html`<span style=${`--w:${WARNA_MAKHRAJ[k]}`}><i></i>${m[0]}</span>`)}</div>`;
  if (tab === "makhraj") return html`<div class="bt-kartu">${grup("makhraj").filter(t => t.ar).map(t => { const hs = t.id === "m-jauf" ? [{ ar: "ا" }, { ar: "و" }, { ar: "ي" }] : HURUF.filter(h => "m-" + h.makhraj === t.id);
      return html`<button type="button" class=${"bt-mk2" + (sudah(t.id) ? " sudah" : "")} style=${`--w:${WARNA_MAKHRAJ[t.id.slice(2)]}`} onClick=${() => nav.go("bukuTopik", { id: t.id })}><span class="bt-mk2-ar" dir="rtl">${t.ar}</span>
        <span class="bt-tx"><b>${t.judul}</b><small>${t.ket}</small>${hs.length ? html`<span class="bt-mk2-h" dir="rtl">${hs.map(h => h.ar).join(" ")}</span>` : null}</span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`; })}
    ${grup("makhraj").filter(t => !t.ar).map(t => html`<${TemaBaris} t=${t} depan=${html`<span class="bt-ic"><${Icon} n="layers" s=${18} /></span>`} />`)}</div>`;
  if (tab === "jilid") return html`<div class="bt-kartu">${grup("jilid").map((t, i) => html`<${TemaBaris} t=${t} depan=${html`<span class="bt-no" style=${`--w:${WARNA_JILID[i]}`}>${i + 1}</span>`} />`)}</div>`;
  if (tab === "kait") return html`<div class="bt-kartu">${KAIT_IQRA.map(id => temaById(id)).filter(Boolean).map(t => html`<${TemaBaris} t=${t} />`)}</div>`;
  return html`<div class="bt-kartu">${grup(tab).map(t => html`<${TemaBaris} t=${t} />`)}</div>`;
}
export function MenuBuku({ menu, tanam }) {
  useApp();
  const tamu = !nav.user || nav.user.kind === "tamu", l = daftarBuku(menu), tabs = TAB[menu];
  const [tab, setTab0] = useState(() => { const v = LS.baca("mq:bt-tab:" + menu, ""); return tabs.some(x => x[0] === v) ? v : tabs[0][0]; });
  const setTab = v => { setTab0(v); LS.tulis("mq:bt-tab:" + menu, v); };
  const [q, setQ] = useState("");
  const grupMenu = menu === "tajwid" ? ["huruf", "makhraj", "hukum", "dasar"] : ["jilid", "iqra"];
  const n = normal(q), hasil = n ? TEMA.filter(t => (grupMenu.includes(t.grup) || (menu === "iqra" && KAIT_IQRA.includes(t.id))) && (normal(t.judul + " " + t.ket).includes(n) || (t.ar && t.ar.includes(q.trim())))).slice(0, 30) : null;
  return html`<div class=${"bt" + (tanam ? " bt-tanam" : "")}>${tanam ? null : html`<${SubHeader} title=${NAMA_MENU[menu]} sub=${l.length ? `${l.length} buku · saling terhubung` : "Buku PDF pondok"} />`}
    <div class="wrap">
      ${tamu ? html`<div class="bp-kosong"><${Icon} n="lock" s=${22} /><span>Buku ${NAMA_MENU[menu]} khusus akun pondok. Masuk dengan akun ustadz atau wali untuk membaca.</span></div>` : html`
      <label class="bt-cari"><${Icon} n="search" s=${18} /><input type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder=${menu === "tajwid" ? "Cari huruf, makhraj, atau hukum bacaan" : "Cari jilid atau materi"} />
        ${q ? html`<button type="button" aria-label="Hapus pencarian" onClick=${() => setQ("")}><${Icon} n="x" s=${16} /></button>` : null}</label>
      ${hasil ? html`<p class="bt-label">${hasil.length ? `Hasil untuk "${q.trim()}"` : `Tidak ada topik "${q.trim()}". Coba kata lain, mis. "qalqalah" atau "mim".`}</p>
        ${hasil.length ? html`<div class="bt-kartu">${hasil.map(t => html`<${TemaBaris} t=${t} />`)}</div>` : null}` : html`
      <${Lanjutkan} menu=${menu} />
      <p class="bt-label">Buku <small>${l.length ? "geser untuk melihat semua" : ""}</small></p>
      <${RakPdf} menu=${menu} />
      <p class="bt-label">Belajar per topik</p>
      <div class="bt-tab"><${Seg} items=${tabs} value=${tab} onChange=${setTab} /></div>
      <p class="bt-pet">${PENGANTAR[tab]}</p>
      <${Kemajuan} tab=${tab} />
      <${IsiTab} tab=${tab} />
      <p class="bt-label">Latihan</p>
      <div class="bt-latih">${(LATIHAN[menu] || []).map(([mode, judul, ket, ic]) => { const r = LS.baca("mq:bt-skor:" + mode, null);
        return html`<button type="button" onClick=${() => nav.go("bukuLatihan", { mode })}><span class="bt-latih-ic">${ic}</span><span class="bt-tx"><b>${judul}</b><small>${ket}</small>
          ${r ? html`<small class="bt-latih-skor">Nilai terbaik ${r.best}/${r.n}</small>` : null}</span><${Icon} n="right" s=${17} c="#9AB0A5" /></button>`; })}</div>
      <${PenandaDaftar} menu=${menu} />
      <p class="bt-catat">Buku ditampilkan dari PDF aslinya. Sekali dibuka, buku tersimpan di HP dan bisa dibaca tanpa internet.</p>`}`}
    </div></div>`;
}
export const MenuTajwid = () => html`<${MenuBuku} menu="tajwid" />`;
export const MenuIqra = () => html`<${MenuBuku} menu="iqra" />`;

// ---------- v6.87 Latihan: Tebak makhraj & Kenali huruf (soal dari peta huruf sendiri, nilai terbaik disimpan di HP) ----------
const LATIHAN = {
  tajwid: [["makhraj", "Tebak makhraj", "Dari mana huruf ini keluar? 10 soal.", html`<span dir="rtl">مَخْرَج</span>`],
    ["huruf", "Kenali huruf", "Pilih nama huruf hijaiyah yang tampil. 10 soal.", html`<span dir="rtl">أ ب ت</span>`]],
  iqra: [["huruf", "Kenali huruf", "Latihan mengenal huruf hijaiyah — cocok untuk santri jilid 1. 10 soal.", html`<span dir="rtl">أ ب ت</span>`]],
};
const JUDUL_LATIH = { makhraj: "Tebak makhraj", huruf: "Kenali huruf" };
const acak = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MIRIP = { "h-ha": "h-haa", "h-haa": "h-ha" }; // ح & ه jangan jadi pilihan bersama (nama latinnya mirip)
function buatSoal(mode) {
  const pool = HURUF;
  return acak(pool).slice(0, 10).map(h => {
    if (mode === "makhraj") return { h, pilih: Object.keys(MAKHRAJ), benar: h.makhraj };
    const lain = acak(pool.filter(x => x.id !== h.id && x.id !== MIRIP[h.id])).slice(0, 3);
    return { h, pilih: acak([h, ...lain]).map(x => x.id), benar: h.id };
  });
}
const namaHuruf = id => { const h = HURUF.find(x => x.id === id); return h ? namaPendek(h.nama) + (id === "h-ha" ? " (ح)" : id === "h-haa" ? " (ه)" : "") : id; };
export function BukuLatihan({ mode }) {
  useApp();
  const md = mode === "makhraj" ? mode : "huruf";
  const [soal, setSoal] = useState(() => buatSoal(md)), [i, setI] = useState(0), [jawab, setJawab] = useState(null), [skor, setSkor] = useState(0), [salah, setSalah] = useState([]);
  const selesai = i >= soal.length, q = soal[i];
  const ulang = () => { setSoal(buatSoal(md)); setI(0); setJawab(null); setSkor(0); setSalah([]); };
  const pilih = v => { if (jawab) return; setJawab(v); const ok = v === q.benar;
    try { navigator.vibrate && navigator.vibrate(ok ? 12 : [30, 40, 30]); } catch (e) { }
    if (ok) { setSkor(n => n + 1); tambahXP(10); } else setSalah(l => [...l, q.h]); };
  const lanjut = () => { const n = i + 1; setJawab(null); setI(n);
    if (n >= soal.length) { simpanSkor(md, skor, soal.length); if (skor === soal.length) tambahXP(30); } };
  useEffect(() => () => diamkan(), []);
  const label = v => md === "makhraj" ? MAKHRAJ[v][0] : namaHuruf(v);
  return html`<div class="bt bl"><${SubHeader} title=${JUDUL_LATIH[md]} sub=${selesai ? "Hasil latihan" : `Soal ${i + 1} dari ${soal.length}`} />
    <div class="wrap">
      ${selesai ? html`<div class="bl-hasil">
          <div class="bl-skor"><b>${skor}</b><span>dari ${soal.length}</span></div>
          <p class="bl-pesan">${skor === soal.length ? "MasyaAllah, semua benar!" : skor >= 8 ? "Bagus sekali. Sedikit lagi sempurna." : skor >= 5 ? "Cukup baik. Pelajari lagi huruf yang salah." : "Tidak apa-apa. Pelajari dulu hurufnya, lalu coba lagi."}</p>
          ${salah.length ? html`<p class="bt-label">Pelajari lagi</p><div class="bt-chips">${salah.map(h => html`<button type="button" onClick=${() => nav.go("bukuTopik", { id: h.id })}><span dir="rtl">${h.ar}</span>${namaPendek(h.nama)}</button>`)}</div>` : null}
          <button type="button" class="bt-mulai" onClick=${ulang}><${Icon} n="undo" s=${18} />Ulangi dengan soal baru</button>
          <button type="button" class="bl-kembali" onClick=${() => nav.back()}>Kembali ke menu</button></div>`
      : html`<div class="bl-bar"><i style=${`transform:scaleX(${(i + (jawab ? 1 : 0)) / soal.length})`}></i></div>
        ${html`<div class="bl-tanya"><small>${md === "makhraj" ? "Huruf ini keluar dari mana?" : "Huruf apakah ini?"}</small><span dir="rtl">${q.h.ar}</span></div>`}
        <div class=${"bl-pilih" + (md === "makhraj" ? " mk" : "")}>${q.pilih.map(v => { const st = !jawab ? "" : v === q.benar ? " benar" : v === jawab ? " salah" : " redup";
          return html`<button type="button" class=${st} style=${md === "makhraj" ? `--w:${WARNA_MAKHRAJ[v]}` : ""} onClick=${() => pilih(v)}>
            ${md === "makhraj" ? html`<span class="bl-ar" dir="rtl">${MAKHRAJ[v][1]}</span>` : null}<b>${label(v)}</b>
            ${jawab && v === q.benar ? html`<${Icon} n="check" s=${18} w=${3} />` : jawab && v === jawab ? html`<${Icon} n="x" s=${18} w=${3} />` : null}</button>`; })}</div>
        ${jawab ? html`<div class=${"bl-umpan " + (jawab === q.benar ? "ok" : "no")}>
            <b>${jawab === q.benar ? "Benar" : "Belum tepat"}</b>
            <p>${md === "makhraj" ? html`Huruf <span dir="rtl" class="bl-ar-i">${q.h.ar}</span> (${namaPendek(q.h.nama)}) keluar dari <b>${MAKHRAJ[q.h.makhraj][0]}</b> (${MAKHRAJ[q.h.makhraj][2].split(" — ")[0].toLowerCase()}).`
              : html`Ini huruf <b>${namaHuruf(q.h.id)}</b> <span dir="rtl" class="bl-ar-i">${q.h.ar}</span>, keluar dari ${MAKHRAJ[q.h.makhraj][0]}.`}</p>
            <button type="button" class="bl-pelajari" onClick=${() => nav.go("bukuTopik", { id: q.h.id })}><${Icon} n="bookopen" s=${15} />Pelajari huruf ${namaPendek(q.h.nama)}</button></div>
          <button type="button" class="bt-mulai" onClick=${lanjut}>${i + 1 < soal.length ? "Soal berikutnya" : "Lihat hasil"}<${Icon} n="right" s=${18} /></button>` : null}`}
    </div></div>`;
}

// ---------- layar topik: semua halaman tentang satu topik, urut cara belajarnya ----------
export function BukuTopik({ id }) {
  useApp();
  const t = temaById(id);
  if (!t) return html`<div><${SubHeader} title="Topik" /><div class="wrap"><${Card}><p class="small" style="margin:0">Topik tidak ditemukan.</p></${Card}></div></div>`;
  const ke = (t.ke || []).map(temaById).filter(Boolean), sdr = TEMA.filter(x => x.grup === t.grup), i = sdr.indexOf(t);
  const sebelum = sdr[i - 1], sesudah = sdr[i + 1], ada = t.ref.filter(r => bukuKunci(r[0])), urut = ada.length > 1;
  const huruf = t.grup === "huruf" && HURUF.find(h => h.id === t.id), mk = huruf && temaById("m-" + huruf.makhraj);
  return html`<div class="bt"><${SubHeader} title=${t.judul} sub=${GRUP[t.grup] || ""} />
    <div class="wrap">
      <div class="bt-hero">${t.ar ? html`<span class="bt-hero-ar" dir="rtl">${t.ar}</span>` : null}<p>${t.ket}</p>
        ${mk ? html`<button type="button" class="bt-hero-mk" onClick=${() => nav.go("bukuTopik", { id: mk.id })}><span dir="rtl">${mk.ar}</span>Makhraj ${mk.judul}<${Icon} n="right" s=${14} /></button>` : null}</div>
      ${huruf ? html`<${PosisiHuruf} id=${huruf.id} />` : null}
      ${t.grup === "makhraj" && t.ar ? html`<div class="tjm-peta"><${PetaMakhraj} aktif=${t.id.slice(2)} /></div>` : null}
      ${ada.length ? html`<button type="button" class="bt-mulai" onClick=${() => { tandaiTopik(t.id); bukaRujukan(ada[0]); }}><${Icon} n="bookopen" s=${19} />Mulai belajar</button>` : null}
      <p class="bt-label" hidden=${!ada.length}>${urut ? "Urutan belajar" : "Dibahas di"}</p>
      ${ada.length || !nav.user || nav.user.kind === "tamu" ? null : html`<div class="bp-kosong"><${Icon} n="book" s=${22} /><span>Buku untuk topik ini sedang disiapkan.</span></div>`}
      <div class="bt-kartu" hidden=${!ada.length}>${ada.map((r, j) => { const m = BUKU[r[0]] || {}, b = bukuKunci(r[0]), n = Math.min(r[2], (b && b.hal) || r[2]) - r[1] + 1;
        return html`<button type="button" class=${"bt-ref" + (b ? "" : " mati")} onClick=${() => { tandaiTopik(t.id); bukaRujukan(r); }}>
          ${urut ? html`<span class="bt-no kecil" style=${`--w:${m.warna || "#2E8B6E"}`}>${j + 1}</span>` : null}
          <span class="bt-ref-s"><${Sampul} b=${b} /></span>
          <span class="bt-tx"><i class="bp-peran" style=${`--w:${m.warna || "#2E8B6E"}`}>${PENDEK(m.peran) || "Buku"}</i><b>${labelRef(r)}</b><small>${(b && b.judul) || m.judul || r[0]}${b ? "" : " · belum tersedia"}</small></span>
          <span class="bt-hal">hal. ${r[1]}${n > 1 ? html`<small>${n} hal</small>` : null}</span></button>`; })}</div>
      <${VideoDaftar} tema=${t.id} />
      ${ke.length ? html`<p class="bt-label">Topik terkait</p><div class="bt-chips">${ke.map(x => html`<button type="button" onClick=${() => nav.go("bukuTopik", { id: x.id })}>${x.ar ? html`<span dir="rtl">${x.ar}</span>` : null}${x.judul.replace(/^Huruf /, "")}</button>`)}</div>` : null}
      ${sebelum || sesudah ? html`<div class="bt-antar">
        ${sebelum ? html`<button type="button" onClick=${() => nav.replace("bukuTopik", { id: sebelum.id })}><${Icon} n="left" s=${16} /><span><small>Sebelumnya</small><b>${sebelum.judul.replace(/^Huruf /, "")}</b></span></button>` : html`<span></span>`}
        ${sesudah ? html`<button type="button" class="kn" onClick=${() => nav.replace("bukuTopik", { id: sesudah.id })}><span><small>Berikutnya</small><b>${sesudah.judul.replace(/^Huruf /, "")}</b></span><${Icon} n="right" s=${16} /></button>` : null}</div>` : null}
    </div></div>`;
}

// ---------- pembaca: geser kiri-kanan per halaman ----------
async function unduh(url, kemajuan) {
  const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status);
  const n = +r.headers.get("content-length") || 0;
  if (!r.body || !r.body.getReader || !n) return new Uint8Array(await r.arrayBuffer());
  const rd = r.body.getReader(), bag = []; let t = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; bag.push(value); t += value.length; kemajuan(Math.min(1, t / n)); }
  const out = new Uint8Array(t); let o = 0; for (let i = 0; i < bag.length; i++) { out.set(bag[i], o); o += bag[i].length; bag[i] = null; }
  return out;
}
const _docs = new Map(); // url → {doc, tugas} — buku yang baru dibuka tetap siap saat pindah antarbuku (maks. 2, hemat memori HP)
async function bukaDoc(url, kemajuan) {
  const ada = _docs.get(url); if (ada) { _docs.delete(url); _docs.set(url, ada); return ada.doc; }
  const data = await unduh(url, kemajuan), pdfjs = await muatPDF(), tugas = pdfjs.getDocument({ data }), doc = await tugas.promise;
  _docs.set(url, { doc, tugas });
  while (_docs.size > 2) { const [k, v] = _docs.entries().next().value; _docs.delete(k); try { v.tugas.destroy(); } catch (e) { } }
  return doc;
}
const _posisi = new Map(); // halaman terakhir per layar di tumpukan (kembali dari buku lain → tetap di halaman tadi)

// v6.85: url gambar halaman yang dirender server (tools/buku/halaman.mjs) — tanpa pdf.js, ringan untuk HP
export const urlHal = (b, n) => { if (b.gambar && b.gambar.dasar) return b.gambar.dasar + n + ".jpg"; const m = /\/v0\/b\/([^/]+)\//.exec(b.url || ""); return m && b.gambar ? `https://firebasestorage.googleapis.com/v0/b/${m[1]}/o/${encodeURIComponent(`buku/${b.id}/${n}.jpg`)}?alt=media&token=${b.gambar.tok}` : null; };
function Halaman({ doc, buku, kunci, n, aktif, kini, uk, malam, onTap, onZoom, sr }) {
  const gb = buku && buku.gambar && urlHal(buku, n);
  const box = useRef(), cv = useRef(), z = useRef({ s: 1, x: 0, y: 0, W: 0, H: 0 }), [mutu, setMutu] = useState(1);
  const terap = () => { const c = cv.current; if (c) c.style.transform = `translate(${z.current.x}px,${z.current.y}px) scale(${z.current.s})`; };
  const batas = () => { const q = z.current, bw = box.current ? box.current.clientWidth : q.W, bh = box.current ? box.current.clientHeight : q.H;
    const mx = Math.max(0, (q.W * q.s - bw) / 2), my = Math.max(0, (q.H * q.s - bh) / 2); q.x = Math.max(-mx, Math.min(mx, q.x)); q.y = Math.max(-my, Math.min(my, q.y)); };
  const setZ = (s, x, y, akhir) => { const q = z.current, lama = q.s > 1.01; q.s = Math.max(1, Math.min(4, s)); q.x = x; q.y = y; if (q.s <= 1.01) { q.s = 1; q.x = 0; q.y = 0; } batas(); terap();
    const baru = q.s > 1.01; if (baru !== lama) onZoom(baru); if (akhir) setMutu(q.s > 1.3 ? Math.min(3, Math.ceil(q.s * 2) / 2) : 1); };
  // gambar halaman (hanya yang dekat layar), muat pas di kotak; resolusi naik saat diperbesar
  // mode gambar: ukuran kotak dihitung dari ukuran halaman + bagian yang ditampilkan; gambar hanya dipasang untuk halaman dekat
  useLayoutEffect(() => {
    if (!gb || !aktif) return; const c = cv.current, el = box.current; if (!c || !el) return;
    const rp = rapiHalaman(kunci, n), [x0, y0, x1, y1] = rp ? rp.potong : [0, 0, 1, 1], cw = buku.gambar.w * (x1 - x0), ch = buku.gambar.h * (y1 - y0);
    const bw = el.clientWidth - 12, bh = el.clientHeight - 12; if (bw <= 0 || bh <= 0) return;
    const fit = Math.min(bw / cw, bh / ch), W = Math.floor(cw * fit), H = Math.floor(ch * fit);
    c.style.width = W + "px"; c.style.height = H + "px"; z.current.W = W; z.current.H = H;
  }, [gb, n, uk, aktif]);
  useEffect(() => {
    if (gb) return;
    const c = cv.current, el = box.current; if (!c || !el) return; let tugas = null, batal = false;
    // v6.84 hemat memori (iPhone memuat ulang aplikasi bila memori kanvas habis): halaman yang jauh dilepas + sumber dayanya dibersihkan
    if (!aktif) { const pernah = el.classList.contains("siap"); c.width = 0; c.height = 0; el.classList.remove("siap"); if (pernah) doc.getPage(n).then(p => p.cleanup()).catch(() => { }); return; }
    (async () => {
      try {
        const pg = await doc.getPage(n), v = pg.getViewport({ scale: 1 }), bw = el.clientWidth - 12, bh = el.clientHeight - 12; if (batal || bw <= 0 || bh <= 0) return;
        // v6.83: bagian halaman yang ditampilkan (kop/kaki berisi nama & alamat lembaga dipotong/ditutup — berkas asli tidak diubah)
        const rp = rapiHalaman(kunci, n), [x0, y0, x1, y1] = rp ? rp.potong : [0, 0, 1, 1], cw = v.width * (x1 - x0), ch = v.height * (y1 - y0);
        const fit = Math.min(bw / cw, bh / ch), W = Math.floor(cw * fit), H = Math.floor(ch * fit), dpr = Math.min(2, window.devicePixelRatio || 1);
        let q = Math.min(4, dpr * mutu); const maks = 6e6; if (W * H * q * q > maks) q = Math.sqrt(maks / (W * H));
        const vp = pg.getViewport({ scale: fit * q }), off = document.createElement("canvas"); off.width = Math.floor(cw * fit * q); off.height = Math.floor(ch * fit * q);
        const cx = off.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, off.width, off.height);
        tugas = pg.render({ canvasContext: cx, viewport: vp, transform: [1, 0, 0, 1, -x0 * vp.width, -y0 * vp.height] }); await tugas.promise; tugas = null; if (batal) return;
        if (rp) for (const [x, y, w, h, c] of rp.tutup) { cx.fillStyle = c; cx.fillRect((x - x0) * vp.width, (y - y0) * vp.height, w * vp.width, h * vp.height); }
        c.width = off.width; c.height = off.height; c.getContext("2d").drawImage(off, 0, 0); off.width = 0; off.height = 0; c.style.width = W + "px"; c.style.height = H + "px";
        z.current.W = W; z.current.H = H; el.classList.add("siap");
      } catch (e) { }
    })();
    return () => { batal = true; if (tugas) try { tugas.cancel(); } catch (e) { } };
  }, [doc, n, aktif, mutu, uk]);
  useEffect(() => () => { const c = cv.current; if (c && c.tagName === "CANVAS") { c.width = 0; c.height = 0; } }, []);
  // halaman berganti → kembalikan ukuran normal
  useEffect(() => { if (!kini && z.current.s > 1) { setZ(1, 0, 0, true); } }, [kini]);
  // v8.36 penanda dari menu Fiqih: bagian yang dibahas diperbesar otomatis agar langsung terbaca
  const sudahFokus = useRef(false);
  const fokus = () => { if (!sr || !kini || sudahFokus.current || !box.current) return; const q = z.current; if (!q.W) return; sudahFokus.current = true;
    const [x0, y0, x1, y1] = gabungKotak(sr), rp = rapiHalaman(kunci, n), [px0, py0, px1, py1] = rp ? rp.potong : [0, 0, 1, 1];
    const cx = ((x0 + x1) / 2 - px0) / (px1 - px0), cy = ((y0 + y1) / 2 - py0) / (py1 - py0), uw = (x1 - x0) / (px1 - px0), bw = box.current.clientWidth;
    const sk = Math.max(1.25, Math.min(2.6, (0.97 * bw) / (uw * q.W)));
    setTimeout(() => setZ(sk, -(cx - 0.5) * q.W * sk, -(cy - 0.5) * q.H * sk, true), 260); };
  useEffect(() => { if (!sr) sudahFokus.current = false; else if (kini && gb) fokus(); }, [sr, kini]);
  // gestur: ketuk = tampil/sembunyikan alat, ketuk dua kali = perbesar, cubit = perbesar, geser saat diperbesar = menggeser halaman
  const g = useRef({ pts: new Map(), cubit: null, geser: null, gerak: false, tapT: 0, tapXY: null, timer: 0 });
  const rel = (x, y) => { const r = box.current.getBoundingClientRect(); return [x - r.left - r.width / 2, y - r.top - r.height / 2]; };
  const turun = e => { if (!kini) return; const s = g.current; s.pts.set(e.pointerId, [e.clientX, e.clientY]); s.gerak = false;
    if (s.pts.size === 2) { const [a, b] = [...s.pts.values()], [cx, cy] = rel((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); s.cubit = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, s: z.current.s, x: z.current.x, y: z.current.y, cx, cy }; s.geser = null; }
    else if (z.current.s > 1) { s.geser = { x: e.clientX, y: e.clientY, ox: z.current.x, oy: z.current.y }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) { } }
    s.mulai = [e.clientX, e.clientY]; };
  const gerak = e => { const s = g.current; if (!s.pts.has(e.pointerId)) return; s.pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (s.mulai && Math.hypot(e.clientX - s.mulai[0], e.clientY - s.mulai[1]) > 8) s.gerak = true;
    if (s.cubit && s.pts.size === 2) { const [a, b] = [...s.pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), [cx, cy] = rel((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), k = d / s.cubit.d, ns = Math.max(1, Math.min(4, s.cubit.s * k)), r = ns / s.cubit.s;
      setZ(ns, s.cubit.cx + (s.cubit.x - s.cubit.cx) * r + (cx - s.cubit.cx), s.cubit.cy + (s.cubit.y - s.cubit.cy) * r + (cy - s.cubit.cy)); s.gerak = true; }
    else if (s.geser && z.current.s > 1) setZ(z.current.s, s.geser.ox + e.clientX - s.geser.x, s.geser.oy + e.clientY - s.geser.y); };
  const naik = e => { const s = g.current; if (!s.pts.has(e.pointerId)) return; s.pts.delete(e.pointerId);
    if (s.cubit && s.pts.size < 2) { s.cubit = null; setZ(z.current.s, z.current.x, z.current.y, true); s.gerak = true; }
    if (!s.pts.size) { s.geser = null;
      if (!s.gerak && e.type === "pointerup") { const t = Date.now();
        if (t - s.tapT < 300 && s.tapXY && Math.hypot(e.clientX - s.tapXY[0], e.clientY - s.tapXY[1]) < 30) { clearTimeout(s.timer); s.tapT = 0;
          if (z.current.s > 1) setZ(1, 0, 0, true); else { const [px, py] = rel(e.clientX, e.clientY), ns = 2.5; setZ(ns, px * (1 - ns), py * (1 - ns), true); } }
        else { s.tapT = t; s.tapXY = [e.clientX, e.clientY]; clearTimeout(s.timer); s.timer = setTimeout(onTap, 300); } }
      else if (s.gerak && z.current.s > 1) setZ(z.current.s, z.current.x, z.current.y, true); } };
  return html`<div class=${"bpv-hal" + (kini && z.current.s > 1 ? " zoom" : "")} ref=${box} data-n=${n} onPointerDown=${turun} onPointerMove=${gerak} onPointerUp=${naik} onPointerCancel=${naik}>
    ${gb ? (aktif ? html`<div ref=${cv} class=${"bpv-gb" + (malam ? " malam" : "")}><${GambarHal} src=${gb} rp=${rapiHalaman(kunci, n)} sr=${sr} onSiap=${() => { if (box.current) box.current.classList.add("siap"); fokus(); }} /></div>` : null)
      : html`<canvas ref=${cv} class=${malam ? "malam" : ""}></canvas>`}<span class="bpv-no">${n}</span></div>`;
}

// v8.36 kotak-kotak penanda [x, y, l, t] → satu kotak gabungan [x0, y0, x1, y1] (pecahan halaman), diberi sedikit ruang
export const gabungKotak = (r, ruang = 0.006) => [Math.max(0, Math.min(...r.map(k => k[0])) - ruang), Math.max(0, Math.min(...r.map(k => k[1])) - ruang),
  Math.min(1, Math.max(...r.map(k => k[0] + k[2])) + ruang), Math.min(1, Math.max(...r.map(k => k[1] + k[3])) + ruang)];
function GambarHal({ src, rp, onSiap, sr }) {
  const [x0, y0, x1, y1] = rp ? rp.potong : [0, 0, 1, 1], rw = x1 - x0, rh = y1 - y0, pc = v => (v * 100).toFixed(3) + "%";
  const g = sr && sr.length ? gabungKotak(sr) : null;
  return html`<img src=${src} alt="" decoding="async" draggable="false" onLoad=${onSiap} style=${`width:${pc(1 / rw)};height:${pc(1 / rh)};left:${pc(-x0 / rw)};top:${pc(-y0 / rh)}`} />
    ${rp ? rp.tutup.map(([x, y, w, h, c]) => html`<i style=${`left:${pc((x - x0) / rw)};top:${pc((y - y0) / rh)};width:${pc(w / rw)};height:${pc(h / rh)};background:${c}`}></i>`) : null}
    ${g ? html`<b class="bpv-spot" style=${`left:${pc((g[0] - x0) / rw)};top:${pc((g[1] - y0) / rh)};width:${pc((g[2] - g[0]) / rw)};height:${pc((g[3] - g[1]) / rh)}`}><em>Bagian yang dibahas</em></b>` : null}`;
}
export function BacaPdf({ id, hal, sorot }) {
  useApp();
  const [tanda, setTanda] = useState(() => !!(sorot && sorot.r && sorot.r.length)); // v8.36 penanda dari menu Fiqih
  const b = semuaBuku().find(x => x.id === id), k = kunciDari(b), meta = BUKU[k] || {}, kunciPos = nav.depth + ":" + id;
  const awal = useRef(_posisi.get(kunciPos) || hal || LS.baca("mq:pdf:" + id, 1) || 1).current;
  const [muat, setMuat] = useState(0), [doc, setDoc] = useState(null), [err, setErr] = useState(null), [coba, setCoba] = useState(0);
  const [kini, setKini] = useState(awal), [zoom, setZoom] = useState(false), [polos, setPolos] = useState(false), [malam, setMalam] = useState(() => !!LS.baca("mq:pdf.malam", false));
  const [lembar, setLembar] = useState(null), [geserNo, setGeserNo] = useState(null), [uk, setUk] = useState(""), [, segar] = useState(0), pager = useRef(), raf = useRef(0);
  const [petunjuk, setPetunjuk] = useState(() => !(sorot && sorot.r) && !LS.baca("mq:pdf-petunjuk", 0)); // dibuka dari penanda Fiqih: jangan tutupi bagian yang dibahas
  const gambar = !!(b && b.gambar && urlHal(b, 1));
  useEffect(() => { if (!b || gambar) return; let batal = false; setErr(null); setMuat(0);
    bukaDoc(b.url, p => !batal && setMuat(p)).then(d => { if (!batal) setDoc(d); }, e => { if (!batal) { console.warn("BacaPdf", e); setErr(e); } });
    return () => { batal = true; }; }, [b && b.url, coba]);
  const siap = gambar || !!doc; // mode gambar tidak menunggu pdf.js
  const n = gambar ? b.gambar.n || b.hal || 1 : doc ? doc.numPages : b ? b.hal || 1 : 1;
  // letakkan di halaman awal (tanpa animasi) begitu buku siap
  useLayoutEffect(() => { const p = pager.current; if (siap && p) p.scrollLeft = (Math.min(awal, n) - 1) * p.clientWidth; }, [siap]);
  // mode gambar: halaman ±2 diunduh lebih dulu (tersimpan di HP lewat service worker)
  useEffect(() => { if (!gambar) return; for (const d of [1, 2, -1]) { const h = kini + d; if (h >= 1 && h <= n) { const im = new Image(); im.decoding = "async"; im.src = urlHal(b, h); } } }, [kini, gambar]);
  useEffect(() => { if (!b || !siap) return; _posisi.set(kunciPos, kini); ingatAkhir(b, kini); if (petunjuk && kini !== awal) { setPetunjuk(false); LS.tulis("mq:pdf-petunjuk", 1); } }, [kini, siap]);
  useEffect(() => { const d = nav.depth; return () => { if (nav.depth < d) _posisi.delete(kunciPos); }; }, []); // ditutup (bukan ditimpa buku lain) → lupakan
  // ukuran layar berubah (putar HP, alat disembunyikan) → halaman digambar ulang pas layar, tetap di halaman yang sama
  const kiniRef = useRef(kini); kiniRef.current = kini;
  useEffect(() => { const p = pager.current; if (!p || !window.ResizeObserver) return; let t = 0;
    let akhir = p.clientWidth + "x" + p.clientHeight;
    const ro = new ResizeObserver(() => { const kk = p.clientWidth + "x" + p.clientHeight; if (kk === akhir) return; akhir = kk; p.scrollLeft = (kiniRef.current - 1) * p.clientWidth; clearTimeout(t); t = setTimeout(() => { p.scrollLeft = (kiniRef.current - 1) * p.clientWidth; setUk(akhir); }, 160); });
    ro.observe(p); return () => { ro.disconnect(); clearTimeout(t); }; }, [siap]);
  const onScroll = () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(() => { const p = pager.current; if (!p) return; const i = Math.min(n, Math.max(1, Math.round(p.scrollLeft / p.clientWidth) + 1)); if (i !== kini) setKini(i); }); };
  const ke = h => { const p = pager.current; if (!p) return; h = Math.max(1, Math.min(n, Math.round(h))); p.scrollTo({ left: (h - 1) * p.clientWidth, behavior: Math.abs(h - kini) > 2 ? "auto" : "smooth" }); if (Math.abs(h - kini) > 2) setKini(h); };
  useEffect(() => { const f = e => { if (lembar) return; if (e.key === "ArrowRight") ke(kini + 1); else if (e.key === "ArrowLeft") ke(kini - 1); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [kini, n, lembar]);
  if (!b) return html`<div><${SubHeader} title="Buku PDF" /><div class="wrap"><${Card}><p class="small" style="margin:0">Buku ini sudah tidak tersedia.</p></${Card}></div></div>`;
  const rujuk = siap ? rujukanHalaman(k, kini, 20).filter(r => bukuKunci(r.ref[0])).slice(0, 10) : [], tema = siap ? temaHalaman(k, kini) : [], ditanda = adaTanda(id, kini);
  const utama = rujuk.find(r => (BUKU[r.ref[0]] || {}).peran === "Dalil (nazham)") || rujuk[0];
  const babKini = (meta.bab || []).filter(x => x[1] <= kini).slice(-1)[0];
  return html`<div class=${"bpv" + (polos ? " polos" : "") + (malam ? " gelap" : "")}>
    <header class="bpv-top"><button type="button" class="bpv-ib" aria-label="Kembali" onClick=${() => nav.back()}><${Icon} n="left" s=${24} /></button>
      <div class="bpv-jd"><b>${b.judul}</b><small>${babKini ? babKini[0] : meta.peran || NAMA_MENU[b.menu]}</small></div>
      <button type="button" class="bpv-ib" aria-label="Daftar isi" onClick=${() => setLembar("isi")}><${Icon} n="list" s=${22} /></button>
      <button type="button" class=${"bpv-ib" + (ditanda ? " on" : "")} aria-label=${ditanda ? "Hapus penanda" : "Tandai halaman"} onClick=${() => { const a = togTanda(id, kini); segar(x => x + 1); toast(a ? `Halaman ${kini} ditandai` : "Penanda dihapus"); }}><${Icon} n=${ditanda ? "bookmark2" : "bookmark"} s=${21} /></button>
      <button type="button" class="bpv-ib" aria-label="Pilihan lain" onClick=${() => setLembar("lain")}><${Icon} n="dots" s=${22} /></button></header>
    ${err && !gambar ? html`<div class="bpv-pesan"><p>${navigator.onLine === false ? "Tidak ada internet. Buku yang pernah dibuka bisa dibaca tanpa internet." : "Buku belum bisa dibuka. Periksa internet lalu coba lagi."}</p><${Btn} full=${false} onClick=${() => setCoba(c => c + 1)}>Coba lagi</${Btn}></div>`
      : !siap ? html`<div class="bpv-pesan"><b>Membuka buku… ${muat ? Math.round(muat * 100) + "%" : ""}</b><div class="bp-prog"><i style=${`transform:scaleX(${muat})`}></i></div><small>Sekali dibuka, buku tersimpan di HP dan bisa dibaca tanpa internet.</small></div>`
      : html`<div class=${"bpv-pager" + (zoom ? " kunci" : "")} ref=${pager} onScroll=${onScroll}>${Array.from({ length: n }, (_, i) => html`<${Halaman} key=${i} doc=${doc} buku=${b} kunci=${k} n=${i + 1} aktif=${Math.abs(i + 1 - kini) <= 1} kini=${i + 1 === kini} uk=${uk} malam=${malam} onTap=${() => { if (tanda) setTanda(false); else setPolos(p => !p); }} onZoom=${setZoom} sr=${tanda && sorot && sorot.h === i + 1 ? sorot.r : null} />`)}</div>`}
    ${siap && petunjuk ? html`<div class="bpv-petunjuk" role="note"><b>Cara membaca</b>
      <p><${Icon} n="sliders" s=${16} />Geser ke kiri atau kanan untuk pindah halaman.</p>
      <p><${Icon} n="search" s=${16} />Ketuk dua kali atau cubit untuk memperbesar.</p>
      <p><${Icon} n="layers" s=${16} />Tombol di bawah membuka dalil dan pembahasan yang terkait.</p>
      <button type="button" onClick=${() => { setPetunjuk(false); LS.tulis("mq:pdf-petunjuk", 1); }}>Mengerti</button></div>` : null}
    ${siap ? html`<footer class="bpv-bawah">
      ${sorot && sorot.r ? (tanda && kini === sorot.h ? html`<div class="bpv-tanda"><i></i><span><b>Bagian yang dibahas diberi bingkai kuning</b><small>${sorot.ket || "Baca bagian yang terang"} · ketuk halaman untuk menutup tanda</small></span><button type="button" onClick=${() => setTanda(false)}>Tutup</button></div>`
        : html`<button type="button" class="bpv-tanda kembali" onClick=${() => { setTanda(true); ke(sorot.h); }}><i></i><span><b>Tampilkan lagi bagian yang dibahas</b><small>hal. ${sorot.h}${sorot.ket ? " · " + sorot.ket : ""}</small></span><${Icon} n="right" s=${16} /></button>`) : null}
      ${utama && !(sorot && tanda) ? html`<div class="bpv-rujuk"><button type="button" class="bpv-r1" onClick=${() => bukaRujukan(utama.ref)}><i class="bp-peran" style=${`--w:${(BUKU[utama.ref[0]] || {}).warna || "#2E8B6E"}`}>${PENDEK((BUKU[utama.ref[0]] || {}).peran)}</i><span><b>${labelRef(utama.ref)}</b><small>${(BUKU[utama.ref[0]] || {}).judul || ""} · hal. ${utama.ref[1]}</small></span><${Icon} n="right" s=${16} /></button>
        ${rujuk.length > 1 ? html`<button type="button" class="bpv-rn" onClick=${() => setLembar("terkait")}>+${rujuk.length - 1}<small>terkait</small></button>` : null}</div>` : null}
      <div class="bpv-nav"><button type="button" class="bpv-ib" aria-label="Halaman sebelumnya" disabled=${kini <= 1} onClick=${() => ke(kini - 1)}><${Icon} n="left" s=${20} /></button>
        <input type="range" min="1" max=${n} value=${geserNo || kini} aria-label="Geser ke halaman" onInput=${e => setGeserNo(+e.target.value)} onChange=${e => { setGeserNo(null); ke(+e.target.value); }} />
        <button type="button" class="bpv-hn" onClick=${() => setLembar("pergi")}>${geserNo || kini}<small>/ ${n}</small></button>
        <button type="button" class="bpv-ib" aria-label="Halaman berikutnya" disabled=${kini >= n} onClick=${() => ke(kini + 1)}><${Icon} n="right" s=${20} /></button></div>
    </footer>` : null}
    <${Sheet} open=${lembar === "isi"} title="Daftar isi" onClose=${() => setLembar(null)}>${lembar === "isi" ? html`<div class="bpv-isi" ref=${el => el && !el._g && (el._g = 1, setTimeout(() => { const o = el.querySelector(".on"); if (o) o.scrollIntoView({ block: "center" }); }, 60))}>
      ${(meta.bab || []).length ? meta.bab.map(([t, h], i) => { const nx = meta.bab[i + 1], on = kini >= h && (!nx || kini < nx[1]);
        return html`<button type="button" class=${on ? "on" : ""} onClick=${() => { setLembar(null); setTimeout(() => ke(h), 60); }}><span>${t}</span><small>hal. ${h}</small></button>`; }) : html`<p class="small muted">Belum ada daftar isi untuk buku ini.</p>`}
      ${tandaSemua().filter(t => t.id === id).length ? html`<h4>Penanda di buku ini</h4>${tandaSemua().filter(t => t.id === id).sort((a, c) => a.hal - c.hal).map(t => html`<button type="button" onClick=${() => { setLembar(null); setTimeout(() => ke(t.hal), 60); }}><span><${Icon} n="bookmark2" s=${15} /> Halaman ${t.hal}</span><small>${(temaHalaman(k, t.hal)[0] || {}).judul || ""}</small></button>`)}` : null}</div>` : null}</${Sheet}>
    <${Sheet} open=${lembar === "terkait"} title=${"Terkait halaman " + kini} onClose=${() => setLembar(null)}>${lembar === "terkait" ? html`<div class="bpv-terkait">
      ${tema.map(t => { const r = rujuk.filter(x => x.tema === t); if (!r.length) return null;
        return html`<h4><button type="button" onClick=${() => { setLembar(null); nav.go("bukuTopik", { id: t.id }); }}>${t.ar ? html`<span dir="rtl">${t.ar}</span>` : null}${t.judul}<${Icon} n="right" s=${14} /></button></h4>
          ${r.map(x => { const m = BUKU[x.ref[0]] || {}; return html`<button type="button" class="bt-ref" onClick=${() => { setLembar(null); bukaRujukan(x.ref); }}>
            <span class="bt-tx"><i class="bp-peran" style=${`--w:${m.warna || "#2E8B6E"}`}>${PENDEK(m.peran)}</i><b>${labelRef(x.ref)}</b><small>${m.judul || ""}</small></span><span class="bt-hal">hal. ${x.ref[1]}</span></button>`; })}`; })}</div>` : null}</${Sheet}>
    <${Sheet} open=${lembar === "pergi"} title="Pergi ke halaman" onClose=${() => setLembar(null)}>${lembar === "pergi" ? html`<${PergiHal} n=${n} kini=${kini} onPergi=${h => { setLembar(null); setTimeout(() => ke(h), 60); }} />` : null}</${Sheet}>
    <${Sheet} open=${lembar === "tentang"} title="Tentang buku ini" onClose=${() => setLembar(null)}>${lembar === "tentang" ? html`<div class="bpv-tentang">
      <div class="bpv-tt-atas"><span class="bp-sampul"><${Sampul} b=${b} /></span><div><i class="bp-peran" style=${`--w:${meta.warna || "#2E8B6E"}`}>${meta.peran || NAMA_MENU[b.menu]}</i><b>${b.judul}</b><small>${n} halaman · ${mb(b.b || 0)}</small></div></div>
      ${meta.ket ? html`<p>${meta.ket}</p>` : null}
      ${meta.sumber ? html`<div class="bpv-tt-baris"><small>Disusun oleh</small><b>${meta.sumber}</b></div>` : null}
      ${meta.rapi ? html`<p class="small muted">Agar rapi dibaca di HP, kop atau kaki halaman yang berisi nama, alamat, dan nomor lembaga penyusun disembunyikan. Isi pelajaran tidak diubah; versi lengkap ada di Unduh PDF.</p>` : null}</div>` : null}</${Sheet}>
    <${Sheet} open=${lembar === "lain"} title="Pilihan" onClose=${() => setLembar(null)}>${lembar === "lain" ? html`<div class="bpv-isi">
      <button type="button" onClick=${() => setLembar("tentang")}><span><${Icon} n="book" s=${17} /> Tentang buku ini</span><small>${meta.sumber ? "penyusun & isi" : "isi buku"}</small></button>
      <button type="button" onClick=${() => { const v = !malam; setMalam(v); LS.tulis("mq:pdf.malam", v); }}><span><${Icon} n="moon" s=${17} /> Mode malam</span><small>${malam ? "Nyala" : "Mati"}</small></button>
      <button type="button" onClick=${() => { setLembar(null); setPolos(true); }}><span><${Icon} n="eye" s=${17} /> Layar penuh</span><small>ketuk halaman untuk kembali</small></button>
      ${tema[0] ? html`<button type="button" onClick=${() => { setLembar(null); nav.go("bukuTopik", { id: tema[0].id }); }}><span><${Icon} n="layers" s=${17} /> Topik halaman ini</span><small>${tema[0].judul}</small></button>` : null}
      <a href=${b.url} target="_blank" rel="noopener" download=${b.judul + ".pdf"} onClick=${() => setLembar(null)}><span><${Icon} n="download" s=${17} /> Unduh PDF</span><small>${mb(b.b || 0)}</small></a>
      <p class="small muted" style="margin:10px 2px 0">Geser kiri-kanan untuk pindah halaman. Ketuk dua kali atau cubit untuk memperbesar. Ketuk sekali untuk menyembunyikan tombol.</p></div>` : null}</${Sheet}>
  </div>`;
}
function PergiHal({ n, kini, onPergi }) {
  const [v, setV] = useState(String(kini));
  return html`<div class="bp-baru"><${Field} label=${"Halaman (1–" + n + ")"}><input class="in" type="number" inputmode="numeric" min="1" max=${n} value=${v} onInput=${e => setV(e.target.value)} /></${Field}>
    <${Btn} disabled=${!(+v >= 1 && +v <= n)} onClick=${() => onPergi(+v)}>Buka halaman</${Btn}></div>`;
}
